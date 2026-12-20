import type { FilterId } from "./types";

export interface FilterOption {
  id: FilterId;
  name: string;
  description: string;
  /** Approximation used for the live camera preview. Export uses exact pixel filters. */
  cssFilter: string;
  swatch: string;
}

export const FILTERS: FilterOption[] = [
  {
    id: "natural",
    name: "Natural",
    description: "True-to-life and fresh",
    cssFilter: "none",
    swatch: "linear-gradient(135deg, #f5dfc8, #b7d2c4 55%, #6f9f91)",
  },
  {
    id: "warm",
    name: "Warm Vintage",
    description: "Golden, faded nostalgia",
    cssFilter: "sepia(0.24) saturate(0.9) contrast(1.05) brightness(1.02)",
    swatch: "linear-gradient(135deg, #f2d3a0, #c98d5a 55%, #7a4a2e)",
  },
  {
    id: "glow",
    name: "Soft Glow",
    description: "Dreamy, luminous skin tones",
    cssFilter: "brightness(1.1) contrast(0.94) saturate(1.06)",
    swatch: "linear-gradient(135deg, #ffe9dc, #f6bfc1 55%, #e39ca9)",
  },
  {
    id: "snowy",
    name: "Snowy",
    description: "Cool, airy winter light",
    cssFilter: "saturate(0.74) brightness(1.07) contrast(0.95) hue-rotate(-5deg)",
    swatch: "linear-gradient(135deg, #f6fbff, #c7dcec 55%, #8eafc8)",
  },
  {
    id: "retro",
    name: "Retro Film",
    description: "Rich contrast & fine grain",
    cssFilter: "contrast(1.15) saturate(0.82) sepia(0.14) brightness(0.99)",
    swatch: "linear-gradient(135deg, #e7c88d, #9d7a51 55%, #344f4d)",
  },
];

export const FILTER_MAP: Record<FilterId, FilterOption> = FILTERS.reduce(
  (acc, filter) => {
    acc[filter.id] = filter;
    return acc;
  },
  {} as Record<FilterId, FilterOption>,
);
