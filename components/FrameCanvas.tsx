"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { FilterId, FrameId } from "@/lib/types";
import {
  SINGLE_DIMENSIONS,
  STRIP_DIMENSIONS,
  renderSingleToCanvas,
  renderStripToCanvas,
} from "@/lib/canvas/render";
import { cn } from "@/lib/utils";

interface FrameCanvasProps {
  kind: "single" | "strip";
  photos: string[];
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
  createdAt: number;
  /** Render scale relative to the full-resolution print (defaults to 0.5). */
  scale?: number;
  /** Render immediately instead of waiting for the canvas to scroll into view. */
  eager?: boolean;
  className?: string;
  canvasClassName?: string;
  alt: string;
  onReady?: () => void;
}

function FrameCanvasImpl({
  kind,
  photos,
  frameId,
  filterId,
  footer,
  createdAt,
  scale = 0.5,
  eager = false,
  className,
  canvasClassName,
  alt,
  onReady,
}: FrameCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(eager);
  const [status, setStatus] = useState<"idle" | "painting" | "ready" | "error">("idle");

  const dims = kind === "strip" ? STRIP_DIMENSIONS : SINGLE_DIMENSIONS;
  const photosKey = useMemo(() => photos.join("|"), [photos]);

  // Lazy-paint gallery cards only when they approach the viewport.
  useEffect(() => {
    if (eager || visible) return;
    const node = wrapRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, visible]);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (photos.length === 0) return;

    let cancelled = false;
    setStatus("painting");

    const run = async () => {
      try {
        const options = { frameId, filterId, footer, createdAt, scale };
        if (kind === "strip") {
          await renderStripToCanvas(canvas, photos, options);
        } else {
          await renderSingleToCanvas(canvas, photos[0], options);
        }
        if (cancelled) return;
        setStatus("ready");
        onReady?.();
      } catch (error) {
        if (cancelled) return;
        console.error("Keepsake render failed:", error);
        setStatus("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
    // `photosKey` captures the photo contents; onReady is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, kind, photosKey, frameId, filterId, footer, createdAt, scale]);

  return (
    <div
      ref={wrapRef}
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
      aria-busy={status === "painting" || status === "idle"}
    >
      {status !== "ready" && status !== "error" && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#f3e7d2]/90 via-[#e7d6bc]/80 to-[#cdb896]/70" />
      )}
      {status === "error" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#f3e7d2] p-4 text-center text-[#7a3a32]">
          <span className="font-serif text-lg font-semibold">Oops, a little smudge.</span>
          <span className="text-xs opacity-80">This keepsake couldn&apos;t be painted. Try reopening it.</span>
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={alt}
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-500",
            status === "ready" ? "opacity-100" : "opacity-0",
            canvasClassName,
          )}
        >
          {alt}
        </canvas>
      )}
    </div>
  );
}

const FrameCanvas = memo(FrameCanvasImpl);
export default FrameCanvas;
