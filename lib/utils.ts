import { clsx, type ClassValue } from "./clsx";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function makeId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

const MONTHS = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

/** e.g. "DECEMBER 20, 2026" — used on the printed keepsakes. */
export function formatPrintDate(timestamp: number): string {
  const d = new Date(timestamp);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** e.g. "Dec 20, 2026" — used in the interface. */
export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp);
  const month = MONTHS[d.getMonth()].slice(0, 1) + MONTHS[d.getMonth()].slice(1, 3).toLowerCase();
  return `${month} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function sleep(ms: number, signal?: { cancelled: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (signal?.cancelled) {
        resolve(false);
        return;
      }
      const remaining = ms - (Date.now() - started);
      if (remaining <= 0) {
        resolve(true);
        return;
      }
      setTimeout(tick, Math.min(remaining, 60));
    };
    tick();
  });
}
