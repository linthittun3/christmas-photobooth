export type View = "home" | "studio" | "gallery";

export type ShootMode = "single" | "strip";

export type FrameId = "classic" | "snowy" | "bright" | "vintage" | "sweet";

export type FilterId = "natural" | "warm" | "glow" | "snowy" | "retro";

export interface Photo {
  id: string;
  /** Unfiltered, already-mirrored 4:3 capture stored locally as a JPEG data URL. */
  dataUrl: string;
  createdAt: number;
  mode: ShootMode;
  /** Photos captured together in a 4-photo session share a stripId. */
  stripId: string;
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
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
