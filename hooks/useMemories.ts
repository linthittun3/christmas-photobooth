"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CloudMemoryRow, Photo } from "@/lib/types";
import { getSupabase } from "@/lib/supabase/client";
import {
  createSignedUrlMap,
  listMemories,
  memoriesToPhotos,
} from "@/lib/supabase/memories";

export type GalleryStatus = "idle" | "loading" | "ready" | "error";

export interface UseMemoriesResult {
  rows: CloudMemoryRow[];
  photos: Photo[];
  status: GalleryStatus;
  error: string | null;
  reload: (options?: { quiet?: boolean }) => Promise<void>;
}

/**
 * Loads the shared couple collection from Supabase. Every load re-signs the
 * private object URLs, so the gallery keeps working after the previous URLs
 * expire. Only enabled once the signed-in account is on the allowlist.
 */
export function useMemories(enabled: boolean): UseMemoriesResult {
  const [rows, setRows] = useState<CloudMemoryRow[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [status, setStatus] = useState<GalleryStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const reload = useCallback(
    async (options?: { quiet?: boolean }) => {
      const supabase = getSupabase();
      if (!supabase || !enabled) {
        setRows([]);
        setPhotos([]);
        setStatus("idle");
        setError(null);
        return;
      }

      const requestId = requestRef.current + 1;
      requestRef.current = requestId;
      if (!options?.quiet) setStatus("loading");
      setError(null);

      try {
        const nextRows = await listMemories(supabase);
        const paths = nextRows.flatMap((row) => [
          row.storage_path,
          ...(row.original_paths ?? []),
        ]);
        const urls = await createSignedUrlMap(supabase, paths);
        if (requestRef.current !== requestId) return;

        setRows(nextRows);
        setPhotos(memoriesToPhotos(nextRows, urls));
        setStatus("ready");
      } catch (loadError) {
        if (requestRef.current !== requestId) return;
        console.error("Gallery load failed:", loadError);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "We couldn’t reach your memories just now. Please try again.",
        );
        setStatus("error");
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) {
      requestRef.current += 1;
      setRows([]);
      setPhotos([]);
      setStatus("idle");
      setError(null);
      return;
    }
    void reload();
  }, [enabled, reload]);

  return { rows, photos, status, error, reload };
}
