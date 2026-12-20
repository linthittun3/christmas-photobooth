"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Download,
  Frame,
  Images,
  LoaderCircle,
  Palette,
  PencilLine,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import FrameCanvas from "./FrameCanvas";
import { FILTER_MAP } from "@/lib/filters";
import { FRAME_MAP } from "@/lib/frames";
import type { Photo, StripGroup } from "@/lib/types";
import { DEFAULT_FOOTER } from "@/lib/types";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";
import { cn, formatShortDate, formatTime } from "@/lib/utils";

export type LightboxTarget =
  | { kind: "strip"; stripId: string }
  | { kind: "photo"; photoId: string };

interface LightboxProps {
  target: LightboxTarget | null;
  photos: Photo[];
  stripGroups: StripGroup[];
  shotNumberByPhotoId: Record<string, number>;
  busyKey: string | null;
  onClose: () => void;
  onDownloadPhoto: (photo: Photo) => void;
  onDownloadStrip: (group: StripGroup) => void;
  onRequestDeletePhoto: (photo: Photo) => void;
  onRequestDeleteStrip: (group: StripGroup) => void;
  onShowPhoto: (photoId: string) => void;
  onShowStrip: (stripId: string) => void;
}

function MetaRow({ icon: Icon, label, children }: { icon: typeof Clock; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-b border-cream/8 pb-3 last:border-b-0 last:pb-0">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-gold-soft">
        <Icon size={13} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[0.58rem] font-bold uppercase tracking-[0.2em] text-cream/40">{label}</p>
        <div className="mt-0.5 break-words text-[0.86rem] font-semibold leading-snug text-cream/90">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Lightbox({
  target,
  photos,
  stripGroups,
  shotNumberByPhotoId,
  busyKey,
  onClose,
  onDownloadPhoto,
  onDownloadStrip,
  onRequestDeletePhoto,
  onRequestDeleteStrip,
  onShowPhoto,
  onShowStrip,
}: LightboxProps) {
  const group =
    target?.kind === "strip" ? (stripGroups.find((item) => item.stripId === target.stripId) ?? null) : null;
  const photo =
    target?.kind === "photo" ? (photos.find((item) => item.id === target.photoId) ?? null) : null;
  const open = Boolean(group || photo);

  const photoStripGroup =
    photo && photo.mode === "strip"
      ? (stripGroups.find((item) => item.stripId === photo.stripId) ?? null)
      : null;
  const shotNumber = photo ? shotNumberByPhotoId[photo.id] : undefined;

  useLockBodyScroll(open);
  useEscapeKey(open, onClose);

  // If the underlying keepsake disappears (deleted elsewhere), close gracefully.
  useEffect(() => {
    if (target && !group && !photo) onClose();
  }, [target, group, photo, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (group || photo) && (
        <motion.div
          className="modal-backdrop !p-2 sm:!p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={group ? "Photo strip preview" : "Polaroid preview"}
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex max-h-[94svh] w-full max-w-[980px] flex-col overflow-y-auto overscroll-contain rounded-[1.6rem] border border-gold/30 bg-[linear-gradient(160deg,#123f32_0%,#0d3027_50%,#082219_100%)] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)] md:flex-row md:overflow-hidden"
          >
            <button
              type="button"
              onClick={onClose}
              className="icon-btn icon-btn-sm absolute right-3 top-3 z-30 border-cream/20 bg-[#071f18]/75 backdrop-blur-md"
              aria-label="Close preview"
              title="Close (Esc)"
            >
              <X size={17} aria-hidden="true" />
            </button>

            {/* ------------------------------ Strip view ----------------------------- */}
            {group && (
              <>
                <div className="flex shrink-0 items-center justify-center bg-[radial-gradient(circle_at_50%_35%,rgba(214,181,109,0.14),transparent_62%),rgba(3,15,11,0.55)] p-5 sm:p-8 md:w-[54%]">
                  <div
                    className="h-[56svh] max-h-[760px] w-auto sm:h-[68svh] md:h-[80svh]"
                    style={{ aspectRatio: "1600 / 4700" }}
                  >
                    <FrameCanvas
                      kind="strip"
                      photos={group.photos.map((item) => item.dataUrl)}
                      frameId={group.frameId}
                      filterId={group.filterId}
                      footer={group.footer}
                      createdAt={group.createdAt}
                      scale={0.55}
                      eager
                      alt={`Your four-photo Christmas strip from ${formatShortDate(group.createdAt)}`}
                      className="h-full w-full rounded-[0.9rem] shadow-[0_36px_70px_-28px_rgba(0,0,0,0.95)] ring-1 ring-gold/25"
                    />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-5 p-5 pt-4 sm:p-7 md:overflow-y-auto md:pt-7">
                  <div>
                    <p className="eyebrow eyebrow-light">
                      <Sparkles size={12} className="text-gold" aria-hidden="true" />
                      Photo strip
                    </p>
                    <h2 className="mt-2 font-serif text-[2rem] font-semibold leading-[0.98] text-cream">
                      Four little moments,{" "}
                      <span className="font-script text-[1.1em] font-normal italic text-gold-soft">
                        one keepsake.
                      </span>
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-cream/50">
                      Saved {formatShortDate(group.createdAt)} at {formatTime(group.createdAt)} · full
                      resolution 1600 × 4700 PNG.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <MetaRow icon={Frame} label="Frame">
                      {FRAME_MAP[group.frameId].name}
                    </MetaRow>
                    <MetaRow icon={Palette} label="Filter">
                      {FILTER_MAP[group.filterId].name}
                    </MetaRow>
                    <MetaRow icon={PencilLine} label="Caption">
                      {group.footer.trim() || DEFAULT_FOOTER}
                    </MetaRow>
                  </div>

                  <div>
                    <p className="mb-2 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-cream/40">
                      The four shots — tap one to see it up close
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {group.photos.map((item, index) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onShowPhoto(item.id)}
                          className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-gold/25 bg-black/30 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/70"
                          aria-label={`View photo ${index + 1} on its own`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.dataUrl}
                            alt={`Snapshot ${index + 1} from this strip`}
                            className="h-full w-full object-cover"
                            style={{
                              filter:
                                FILTER_MAP[item.filterId].cssFilter === "none"
                                  ? undefined
                                  : FILTER_MAP[item.filterId].cssFilter,
                            }}
                            draggable={false}
                          />
                          <span className="absolute left-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#061b15]/80 px-1 text-[0.55rem] font-bold text-cream">
                            {index + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto flex flex-col gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onDownloadStrip(group)}
                      disabled={busyKey !== null}
                      className="btn btn-gold w-full"
                    >
                      {busyKey === `strip:${group.stripId}` ? (
                        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Download size={17} aria-hidden="true" />
                      )}
                      {busyKey === `strip:${group.stripId}` ? "Painting your PNG…" : "Download strip PNG"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteStrip(group)}
                      disabled={busyKey !== null}
                      className="btn btn-sm w-full border-[#e7a3a3]/45 bg-[#b94b4b]/28 text-[#ffe1e1] hover:border-[#e7a3a3]/75 hover:bg-[#b94b4b]/42"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Delete this strip
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* ------------------------------ Photo view ----------------------------- */}
            {!group && photo && (
              <>
                <div className="flex shrink-0 items-center justify-center bg-[radial-gradient(circle_at_50%_35%,rgba(214,181,109,0.14),transparent_62%),rgba(3,15,11,0.55)] p-5 pt-10 sm:p-8 sm:pt-10 md:w-[54%]">
                  <div className="w-full max-w-[260px] sm:max-w-[330px] md:max-w-[350px]">
                    <FrameCanvas
                      kind="single"
                      photos={[photo.dataUrl]}
                      frameId={photo.frameId}
                      filterId={photo.filterId}
                      footer={photo.footer}
                      createdAt={photo.createdAt}
                      scale={0.6}
                      eager
                      alt={`Your framed Christmas polaroid from ${formatShortDate(photo.createdAt)}`}
                      className="rounded-[1rem] shadow-[0_36px_70px_-28px_rgba(0,0,0,0.95)] ring-1 ring-gold/25"
                    />
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-5 p-5 pt-4 sm:p-7 md:overflow-y-auto md:pt-7">
                  <div>
                    <p className="eyebrow eyebrow-light">
                      <Sparkles size={12} className="text-gold" aria-hidden="true" />
                      {photoStripGroup && shotNumber
                        ? `Strip shot ${String(shotNumber).padStart(2, "0")}`
                        : "Little polaroid"}
                    </p>
                    <h2 className="mt-2 font-serif text-[2rem] font-semibold leading-[0.98] text-cream">
                      {photoStripGroup ? "A closer look" : "A moment worth"}{" "}
                      <span className="font-script text-[1.1em] font-normal italic text-gold-soft">
                        {photoStripGroup ? "at this one." : "keeping."}
                      </span>
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-cream/50">
                      Saved {formatShortDate(photo.createdAt)} at {formatTime(photo.createdAt)} · full
                      resolution 1400 × 1600 PNG.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <MetaRow icon={Frame} label="Frame">
                      {FRAME_MAP[photo.frameId].name}
                    </MetaRow>
                    <MetaRow icon={Palette} label="Filter">
                      {FILTER_MAP[photo.filterId].name}
                    </MetaRow>
                    <MetaRow icon={PencilLine} label="Caption">
                      {photo.footer.trim() || DEFAULT_FOOTER}
                    </MetaRow>
                  </div>

                  {photoStripGroup && (
                    <button
                      type="button"
                      onClick={() => onShowStrip(photoStripGroup.stripId)}
                      className={cn(
                        "btn btn-ghost-light btn-sm w-full",
                        "justify-between",
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Images size={15} aria-hidden="true" />
                        See the whole strip
                      </span>
                      <span className="font-script text-lg leading-none text-gold-soft">4 photos</span>
                    </button>
                  )}

                  <div className="mt-auto flex flex-col gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onDownloadPhoto(photo)}
                      disabled={busyKey !== null}
                      className="btn btn-gold w-full"
                    >
                      {busyKey === `photo:${photo.id}` ? (
                        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Download size={17} aria-hidden="true" />
                      )}
                      {busyKey === `photo:${photo.id}` ? "Painting your PNG…" : "Download photo PNG"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeletePhoto(photo)}
                      disabled={busyKey !== null}
                      className="btn btn-sm w-full border-[#e7a3a3]/45 bg-[#b94b4b]/28 text-[#ffe1e1] hover:border-[#e7a3a3]/75 hover:bg-[#b94b4b]/42"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Delete this photo
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
