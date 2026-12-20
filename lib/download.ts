import { renderSingleToCanvas, renderStripToCanvas, type KeepsakeOptions } from "./canvas/render";

export type ExportMeta = Omit<KeepsakeOptions, "scale">;

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Your browser couldn't prepare the PNG. Please try again."));
    }, "image/png");
  });
}

function fileStamp(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Renders a full-resolution framed polaroid and downloads it as a PNG. */
export async function exportSinglePng(photoDataUrl: string, meta: ExportMeta): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderSingleToCanvas(canvas, photoDataUrl, { ...meta, scale: 1 });
  const blob = await canvasToBlob(canvas);
  triggerDownload(blob, `christmas-together-photo-${fileStamp(meta.createdAt)}.png`);
}

/** Renders a full-resolution 1600 × 4700 photo strip and downloads it as a PNG. */
export async function exportStripPng(photoDataUrls: string[], meta: ExportMeta): Promise<void> {
  const canvas = document.createElement("canvas");
  await renderStripToCanvas(canvas, photoDataUrls, { ...meta, scale: 1 });
  const blob = await canvasToBlob(canvas);
  triggerDownload(blob, `christmas-together-strip-${fileStamp(meta.createdAt)}.png`);
}
