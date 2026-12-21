import type { SupabaseClient } from "@supabase/supabase-js";
import { renderSinglePngBlob, renderStripPngBlob, type ExportMeta } from "../download";
import { FILTERS, FILTER_MAP } from "../filters";
import { FRAMES, FRAME_MAP } from "../frames";
import {
  DEFAULT_FOOTER,
  type CloudMemoryRow,
  type FilterId,
  type FrameId,
  type Photo,
  type PhotoType,
} from "../types";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  MEMORIES_BUCKET,
  ORIGINALS_FOLDER,
  PRINTS_FOLDER,
  SIGNED_URL_TTL_SECONDS,
} from "./config";

/** A human-readable failure that is safe to show in a toast. */
export class MemoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemoryError";
  }
}

export interface SaveMemoryInput {
  kind: PhotoType;
  /** Raw, unfiltered captures (JPEG data URLs) in strip order. */
  originals: string[];
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
  createdAt: number;
  userId: string;
  /** Gallery scope of the signed-in account; the DB enforces it again via RLS. */
  space: string;
  onProgress?: (progress: number) => void;
}

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) throw new MemoryError("One of the photos couldn’t be prepared. Please try again.");

  const header = dataUrl.slice(0, comma);
  const payload = dataUrl.slice(comma + 1);
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? "image/jpeg";

  let binary: string;
  try {
    binary = header.includes(";base64") ? atob(payload) : decodeURIComponent(payload);
  } catch {
    throw new MemoryError("One of the photos couldn’t be prepared. Please try again.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function assertValidImage(blob: Blob, label: string): void {
  const type = blob.type.toLowerCase();
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type)) {
    throw new MemoryError(`${label} must be a PNG or JPEG image.`);
  }
  if (blob.size <= 0) {
    throw new MemoryError(`${label} came out empty. Please try again.`);
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    const limitMb = Math.round(MAX_UPLOAD_BYTES / (1024 * 1024));
    throw new MemoryError(`${label} is larger than ${limitMb} MB. Try a smaller capture.`);
  }
}

async function uploadBlob(
  supabase: SupabaseClient,
  path: string,
  blob: Blob,
  contentType: string,
): Promise<void> {
  const { error } = await supabase.storage.from(MEMORIES_BUCKET).upload(path, blob, {
    contentType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    throw new MemoryError(
      error.message.toLowerCase().includes("row-level security")
        ? "Your account isn’t allowed to save photos yet. Check the couple allowlist in Supabase."
        : `The upload didn’t finish: ${error.message}`,
    );
  }
}

/**
 * Uploads the untouched captures plus the finished keepsake, then records the
 * metadata. Files are removed again if anything later fails, so a half-saved
 * memory never appears in the gallery.
 */
export async function saveMemory(
  supabase: SupabaseClient,
  input: SaveMemoryInput,
): Promise<CloudMemoryRow> {
  const progress = input.onProgress ?? (() => {});
  progress(5);

  if (input.originals.length === 0) {
    throw new MemoryError("There aren’t any photos to save yet.");
  }

  const originals = input.originals.map(dataUrlToBlob);
  originals.forEach((blob, index) => assertValidImage(blob, `Photo ${index + 1}`));

  const meta: ExportMeta = {
    frameId: input.frameId,
    filterId: input.filterId,
    footer: input.footer,
    createdAt: input.createdAt,
  };

  progress(18);
  const printBlob =
    input.kind === "strip"
      ? await renderStripPngBlob(input.originals, meta)
      : await renderSinglePngBlob(input.originals[0], meta);
  assertValidImage(printBlob, "The finished keepsake");

  const stamp = `${Date.now()}-${randomId()}`;
  const originalPaths = originals.map(
    (_, index) => `${ORIGINALS_FOLDER}/${input.userId}/${stamp}-${index + 1}.jpg`,
  );
  const printPath = `${PRINTS_FOLDER}/${input.userId}/${stamp}.png`;
  const uploaded: string[] = [];

  try {
    for (let index = 0; index < originals.length; index += 1) {
      progress(25 + Math.round((index / originals.length) * 30));
      await uploadBlob(supabase, originalPaths[index], originals[index], "image/jpeg");
      uploaded.push(originalPaths[index]);
    }

    progress(62);
    await uploadBlob(supabase, printPath, printBlob, "image/png");
    uploaded.push(printPath);

    progress(86);
    const { data, error } = await supabase
      .from("photos")
      .insert({
        storage_path: printPath,
        original_paths: originalPaths,
        photo_type: input.kind,
        frame_id: input.frameId,
        frame_name: FRAME_MAP[input.frameId].name,
        filter_id: input.filterId,
        filter_name: FILTER_MAP[input.filterId].name,
        caption: input.footer.trim() || null,
        space: input.space,
        user_id: input.userId,
        created_at: new Date(input.createdAt).toISOString(),
      })
      .select("*")
      .single();

    if (error) {
      throw new MemoryError(
        error.message.toLowerCase().includes("row-level security")
          ? "Your account isn’t allowed to save to the shared collection yet."
          : `The memory couldn’t be recorded: ${error.message}`,
      );
    }

    progress(100);
    return data as CloudMemoryRow;
  } catch (error) {
    if (uploaded.length > 0) {
      await supabase.storage
        .from(MEMORIES_BUCKET)
        .remove(uploaded)
        .catch(() => undefined);
    }
    throw error;
  }
}

/** Newest memories first, scoped to the signed-in member's gallery space. */
export async function listMemories(
  supabase: SupabaseClient,
  space: string,
): Promise<CloudMemoryRow[]> {
  const { data, error } = await supabase
    .from("photos")
    .select("*")
    .eq("space", space)
    .order("created_at", { ascending: false });

  if (error) {
    throw new MemoryError(
      error.message.toLowerCase().includes("row-level security")
        ? "This account isn’t allowed to read the couple gallery."
        : `We couldn’t load your memories: ${error.message}`,
    );
  }

  return (data ?? []) as CloudMemoryRow[];
}

/** Creates short-lived signed URLs for private objects, batched for large galleries. */
export async function createSignedUrlMap(
  supabase: SupabaseClient,
  paths: string[],
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  const map = new Map<string, string>();
  const chunkSize = 100;

  for (let start = 0; start < unique.length; start += chunkSize) {
    const chunk = unique.slice(start, start + chunkSize);
    const { data, error } = await supabase.storage
      .from(MEMORIES_BUCKET)
      .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);

    if (error) {
      throw new MemoryError(`We couldn’t unlock your photos: ${error.message}`);
    }

    for (const item of data ?? []) {
      if (item.signedUrl && item.path) map.set(item.path, item.signedUrl);
    }
  }

  return map;
}

function resolveFrameId(id: string | null, name: string | null): FrameId {
  if (id && id in FRAME_MAP) return id as FrameId;
  return FRAMES.find((frame) => frame.name === name)?.id ?? "classic";
}

function resolveFilterId(id: string | null, name: string | null): FilterId {
  if (id && id in FILTER_MAP) return id as FilterId;
  return FILTERS.find((filter) => filter.name === name)?.id ?? "natural";
}

/**
 * Converts database rows into the `Photo` shape the existing gallery and
 * canvas renderer already understand. A strip becomes four linked photos so
 * the current strip grouping, preview and download flows keep working.
 */
export function memoriesToPhotos(
  rows: CloudMemoryRow[],
  urls: Map<string, string>,
): Photo[] {
  const photos: Photo[] = [];

  for (const row of rows) {
    const createdAt = new Date(row.created_at).getTime();
    const frameId = resolveFrameId(row.frame_id, row.frame_name);
    const filterId = resolveFilterId(row.filter_id, row.filter_name);
    const footer = row.caption?.trim() || DEFAULT_FOOTER;
    const originals = (row.original_paths ?? []).filter(Boolean);

    if (row.photo_type === "strip" && originals.length > 0) {
      originals.forEach((path, index) => {
        const dataUrl = urls.get(path);
        if (!dataUrl) return;
        photos.push({
          id: `${row.id}:${index}`,
          memoryId: row.id,
          dataUrl,
          createdAt,
          mode: "strip",
          stripId: row.id,
          frameId,
          filterId,
          footer,
          remote: true,
        });
      });
      continue;
    }

    const fallbackPath = originals[0] ?? row.storage_path;
    const dataUrl = urls.get(fallbackPath);
    if (!dataUrl) continue;
    photos.push({
      id: row.id,
      memoryId: row.id,
      dataUrl,
      createdAt,
      mode: "single",
      stripId: row.id,
      frameId,
      filterId,
      footer,
      remote: true,
    });
  }

  return photos;
}

/** Removes the metadata row first, then the private files. */
export async function deleteMemory(
  supabase: SupabaseClient,
  row: CloudMemoryRow,
): Promise<void> {
  const { error } = await supabase.from("photos").delete().eq("id", row.id);
  if (error) {
    throw new MemoryError(`We couldn’t delete that memory: ${error.message}`);
  }

  const paths = [row.storage_path, ...(row.original_paths ?? [])].filter(Boolean);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(MEMORIES_BUCKET)
      .remove(paths);
    if (storageError) {
      // The gallery entry is already gone; orphaned private files are harmless
      // and can be cleaned up from the Supabase dashboard.
      console.warn("Memory files could not be removed:", storageError.message);
    }
  }
}
