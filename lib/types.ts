export type View = "home" | "studio" | "gallery" | "login";

export type ShootMode = "single" | "strip";

/** How a memory is stored in Supabase (`photos.photo_type`). */
export type PhotoType = "single" | "strip";

export type FrameId = "classic" | "snowy" | "bright" | "vintage" | "sweet";

export type FilterId = "natural" | "warm" | "glow" | "snowy" | "retro";

export interface Photo {
  id: string;
  /**
   * Unfiltered, already-mirrored 4:3 capture. Locally captured photos use a
   * JPEG data URL; photos loaded from Supabase use a short-lived signed URL.
   */
  dataUrl: string;
  createdAt: number;
  mode: ShootMode;
  /** Photos captured together in a 4-photo session share a stripId. */
  stripId: string;
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
  /** Supabase `photos.id` when this photo belongs to the shared cloud gallery. */
  memoryId?: string;
  /** True when `dataUrl` points at remote storage instead of an inline data URL. */
  remote?: boolean;
}

/** A row from the `public.photos` table (one row per saved keepsake). */
export interface CloudMemoryRow {
  id: string;
  /** Path of the rendered PNG keepsake inside the `couple-memories` bucket. */
  storage_path: string;
  /** Paths of the untouched camera captures used to paint the keepsake. */
  original_paths: string[] | null;
  photo_type: PhotoType;
  frame_id: string | null;
  frame_name: string | null;
  filter_id: string | null;
  filter_name: string | null;
  caption: string | null;
  /** Shared gallery scope: members with the same space see the same photos. */
  space: string;
  user_id: string;
  created_at: string;
}

export interface StripGroup {
  stripId: string;
  photos: Photo[];
  createdAt: number;
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
}

export const DEFAULT_FOOTER = "OUR LITTLE CHRISTMAS MOMENT ♡";
export const MAX_FOOTER_LENGTH = 48;
