import type { FrameId } from "./types";

export interface FrameOption {
  id: FrameId;
  name: string;
  shortName: string;
  tagline: string;
  swatch: [string, string, string];
}

export const FRAMES: FrameOption[] = [
  {
    id: "classic",
    name: "Classic Christmas",
    shortName: "Classic",
    tagline: "Evergreen, berries & gold",
    swatch: ["#123C2F", "#B94B4B", "#D6B56D"],
  },
  {
    id: "snowy",
    name: "Snowy Romance",
    shortName: "Snowy",
    tagline: "Soft snow & silver frost",
    swatch: ["#FFFFFF", "#DCE8F0", "#8FA6B8"],
  },
  {
    id: "bright",
    name: "Merry & Bright",
    shortName: "Bright",
    tagline: "Glowing lights & confetti",
    swatch: ["#103B2F", "#E4572E", "#F2C14E"],
  },
  {
    id: "vintage",
    name: "Vintage Christmas",
    shortName: "Vintage",
    tagline: "A warm little postcard",
    swatch: ["#E9D6B6", "#8C3B32", "#6B4030"],
  },
  {
    id: "sweet",
    name: "Sweet Couple",
    shortName: "Sweet",
    tagline: "Blush, ribbons & hearts",
    swatch: ["#FFE7E1", "#F4B6C2", "#B94B4B"],
  },
];

export const FRAME_MAP: Record<FrameId, FrameOption> = FRAMES.reduce(
  (acc, frame) => {
    acc[frame.id] = frame;
    return acc;
  },
  {} as Record<FrameId, FrameOption>,
);
