"use client";

import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Download,
  Eye,
  Heart,
  Images,
  LoaderCircle,
  Sparkles,
  Trash2,
} from "lucide-react";
import ConfirmDialog from "./ConfirmDialog";
import FrameCanvas from "./FrameCanvas";
import Lightbox, { type LightboxTarget } from "./Lightbox";
import { FILTER_MAP } from "@/lib/filters";
import { FRAME_MAP } from "@/lib/frames";
import { exportSinglePng, exportStripPng } from "@/lib/download";
import type { Photo, StripGroup } from "@/lib/types";
import { formatShortDate, formatTime, pluralize } from "@/lib/utils";

interface GalleryViewProps {
  photos: Photo[];
  onGoStudio: () => void;
  onDeletePhoto: (photoId: string) => void;
  onDeleteStrip: (stripId: string) => void;
  onNotify: (message: string, tone?: "success" | "error") => void;
}

type ConfirmState =
  | { kind: "strip"; group: StripGroup }
  | { kind: "photo"; photo: Photo }
  | null;

export default function GalleryView({
  photos,
  onGoStudio,
  onDeletePhoto,
  onDeleteStrip,
  onNotify,
}: GalleryViewProps) {
  const [lightboxTarget, setLightboxTarget] = useState<LightboxTarget | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const stripGroups = useMemo<StripGroup[]>(() => {
    const byStrip = new Map<string, Photo[]>();
    for (const photo of photos) {
      if (photo.mode !== "strip") continue;
      const list = byStrip.get(photo.stripId);
      if (list) list.push(photo);
      else byStrip.set(photo.stripId, [photo]);
    }
    const groups: StripGroup[] = [];
    byStrip.forEach((list, stripId) => {
      if (list.length !== 4) return;
      // Keep capture order (array order) so retaken shots stay in their slot.
      const first = list[0];
      groups.push({
        stripId,
        photos: list,
        createdAt: first.createdAt,
        frameId: first.frameId,
        filterId: first.filterId,
        footer: first.footer,
      });
    });
    return groups.sort((a, b) => b.createdAt - a.createdAt);
  }, [photos]);

  const polaroids = useMemo(() => [...photos].sort((a, b) => b.createdAt - a.createdAt), [photos]);

  const shotNumberByPhotoId = useMemo(() => {
    const counts = new Map<string, number>();
    const result: Record<string, number> = {};
    for (const photo of photos) {
      if (photo.mode !== "strip") continue;
      const next = (counts.get(photo.stripId) ?? 0) + 1;
      counts.set(photo.stripId, next);
      result[photo.id] = next;
    }
    return result;
  }, [photos]);

  const handleDownloadStrip = useCallback(
    async (group: StripGroup) => {
      if (busyKey) return;
      setBusyKey(`strip:${group.stripId}`);
      try {
        await exportStripPng(
          group.photos.map((photo) => photo.dataUrl),
          {
            frameId: group.frameId,
            filterId: group.filterId,
            footer: group.footer,
            createdAt: group.createdAt,
          },
        );
        onNotify("Your strip PNG is ready — check your downloads.");
      } catch (error) {
        console.error("Strip download failed:", error);
        onNotify("We couldn't save that PNG just now. Please try again.", "error");
      } finally {
        setBusyKey(null);
      }
    },
    [busyKey, onNotify],
  );

  const handleDownloadPhoto = useCallback(
    async (photo: Photo) => {
      if (busyKey) return;
      setBusyKey(`photo:${photo.id}`);
      try {
        await exportSinglePng(photo.dataUrl, {
          frameId: photo.frameId,
          filterId: photo.filterId,
          footer: photo.footer,
          createdAt: photo.createdAt,
        });
        onNotify("Your polaroid PNG is ready — check your downloads.");
      } catch (error) {
        console.error("Photo download failed:", error);
        onNotify("We couldn't save that PNG just now. Please try again.", "error");
      } finally {
        setBusyKey(null);
      }
    },
    [busyKey, onNotify],
  );

  const confirmPhotoInStrip =
    confirm?.kind === "photo" && confirm.photo.mode === "strip"
      ? (stripGroups.find((group) => group.stripId === confirm.photo.stripId) ?? null)
      : null;

  const handleConfirmDelete = () => {
    if (!confirm) return;
    if (confirm.kind === "strip") onDeleteStrip(confirm.group.stripId);
    else onDeletePhoto(confirm.photo.id);
    setConfirm(null);
    setLightboxTarget(null);
  };

  const isEmpty = photos.length === 0;

  return (
    <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-20 pt-7 sm:px-6 lg:px-8 lg:pt-10">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow eyebrow-light">
            <Sparkles size={13} className="text-gold" aria-hidden="true" />
            Our little gallery
          </p>
          <h1 className="mt-2 font-serif text-[2.35rem] font-semibold leading-[0.95] tracking-tight text-cream sm:text-[3rem]">
            Our Christmas{" "}
            <span className="font-script text-[1.18em] font-normal italic text-gold-soft">keepsakes.</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-cream/60">
            Every photo you take lands here for this browser session — preview it, download it, or let it
            go. Nothing is ever uploaded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isEmpty && (
            <>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-cream/[0.05] px-3.5 py-2 text-xs font-semibold text-cream/75">
                <Images size={14} className="text-gold-soft" aria-hidden="true" />
                {stripGroups.length} {pluralize(stripGroups.length, "strip")}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-cream/[0.05] px-3.5 py-2 text-xs font-semibold text-cream/75">
                <Camera size={14} className="text-gold-soft" aria-hidden="true" />
                {polaroids.length} {pluralize(polaroids.length, "polaroid")}
              </span>
            </>
          )}
          <button type="button" onClick={onGoStudio} className="btn btn-primary btn-sm">
            <Camera size={16} aria-hidden="true" />
            {isEmpty ? "Open the photobooth" : "Take more photos"}
          </button>
        </div>
      </div>

      {/* Empty state */}
      {isEmpty ? (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-10 max-w-2xl overflow-hidden rounded-[2rem] border border-gold/20 bg-cream/[0.045] px-6 py-14 text-center backdrop-blur-sm sm:px-12 sm:py-16"
        >
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-64 w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(214,181,109,0.22),transparent_66%)] blur-2xl"
            aria-hidden="true"
          />
          <div className="relative mx-auto flex h-40 w-56 items-end justify-center" aria-hidden="true">
            <div className="absolute bottom-2 h-24 w-44 rounded-full bg-black/30 blur-xl" />
            <div className="relative -mr-5 flex h-32 w-24 -rotate-[9deg] flex-col rounded-lg border border-gold/30 bg-[linear-gradient(150deg,#fffaf2,#f3e3cb)] p-2 shadow-[0_20px_34px_-16px_rgba(0,0,0,0.8)]">
              <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[linear-gradient(140deg,#2d6b54,#123c2f)]">
                <Sparkles size={22} className="text-gold-soft" />
              </div>
              <span className="mt-1.5 block h-1 w-10 self-center rounded-full bg-forest/15" />
            </div>
            <div className="relative z-10 flex h-36 w-24 rotate-[3deg] flex-col rounded-lg border border-gold/35 bg-[linear-gradient(150deg,#fffaf2,#f6e7d1)] p-2 shadow-[0_24px_40px_-16px_rgba(0,0,0,0.85)]">
              <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[radial-gradient(circle_at_32%_28%,#d26a66,#b94b4b_52%,#843030)]">
                <Heart size={24} className="fill-cream text-cream" />
              </div>
              <span className="mt-1.5 block h-1 w-12 self-center rounded-full bg-berry/25" />
            </div>
            <div className="relative -ml-5 flex h-32 w-24 rotate-[10deg] flex-col rounded-lg border border-gold/30 bg-[linear-gradient(150deg,#fffaf2,#f3e3cb)] p-2 shadow-[0_20px_34px_-16px_rgba(0,0,0,0.8)]">
              <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[linear-gradient(140deg,#f8d9d5,#f4b6c2)]">
                <Heart size={20} className="fill-berry text-berry" />
              </div>
              <span className="mt-1.5 block h-1 w-10 self-center rounded-full bg-forest/15" />
            </div>
          </div>

          <h2 className="relative mt-7 font-serif text-[2rem] font-semibold leading-[1.02] text-cream sm:text-[2.4rem]">
            Your gallery is waiting for its{" "}
            <span className="font-script text-[1.1em] font-normal italic text-gold-soft">
              first little moment.
            </span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-cream/60">
            Snap a single polaroid or a classic four-photo strip, and your keepsakes will gather here —
            ready to preview, download and treasure.
          </p>
          <button type="button" onClick={onGoStudio} className="btn btn-primary relative mt-7 px-7">
            <Camera size={18} aria-hidden="true" />
            Let&apos;s Take Photos
          </button>
          <p className="relative mt-4 font-script text-xl text-gold-soft/70">
            it only takes a second to start something sweet
          </p>
        </motion.div>
      ) : (
        <div className="mt-10 space-y-14">
          {/* ----------------------------- Strips ----------------------------- */}
          {stripGroups.length > 0 && (
            <section aria-labelledby="gallery-strips-title">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="eyebrow eyebrow-light">
                    <span className="h-px w-5 bg-gold/50" aria-hidden="true" />
                    Keepsake strips
                  </p>
                  <h2
                    id="gallery-strips-title"
                    className="mt-2 font-serif text-[1.9rem] font-semibold leading-none text-cream sm:text-[2.2rem]"
                  >
                    Our photo strips
                    <span className="ml-2.5 align-middle font-sans text-xs font-bold tracking-[0.14em] text-gold-soft/70">
                      {stripGroups.length}
                    </span>
                  </h2>
                </div>
                <p className="text-xs text-cream/45">Tap a strip to preview it up close or download the PNG.</p>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(172px,1fr))] sm:gap-5">
                <AnimatePresence initial={false}>
                  {stripGroups.map((group) => {
                    const busy = busyKey === `strip:${group.stripId}`;
                    return (
                      <motion.article
                        key={group.stripId}
                        layout
                        initial={{ opacity: 0, y: 16, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="keepsake-card flex min-w-0 flex-col p-2.5 sm:p-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxTarget({ kind: "strip", stripId: group.stripId })}
                          className="group relative block w-full overflow-hidden rounded-[1rem] ring-1 ring-gold/20 focus-visible:ring-2 focus-visible:ring-gold"
                          aria-label={`Preview your four-photo strip from ${formatShortDate(group.createdAt)}`}
                        >
                          <FrameCanvas
                            kind="strip"
                            photos={group.photos.map((photo) => photo.dataUrl)}
                            frameId={group.frameId}
                            filterId={group.filterId}
                            footer={group.footer}
                            createdAt={group.createdAt}
                            scale={0.4}
                            alt={`Four-photo Christmas strip from ${formatShortDate(group.createdAt)} in the ${FRAME_MAP[group.frameId].name} frame`}
                          />
                          <span className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-[#03110d]/85 via-transparent to-transparent pb-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-[#071f18]/80 px-3.5 py-1.5 text-[0.68rem] font-bold text-cream backdrop-blur-md">
                              <Eye size={13} aria-hidden="true" />
                              Preview strip
                            </span>
                          </span>
                        </button>

                        <div className="mt-3 flex flex-col gap-2 px-0.5">
                          <div className="min-w-0">
                            <p className="truncate text-[0.74rem] font-bold text-cream/90">
                              {formatShortDate(group.createdAt)}
                            </p>
                            <p className="mt-0.5 truncate text-[0.64rem] font-medium text-cream/45">
                              {FRAME_MAP[group.frameId].shortName} · {FILTER_MAP[group.filterId].name}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDownloadStrip(group)}
                              disabled={busyKey !== null}
                              className="icon-btn icon-btn-sm"
                              aria-label={`Download strip from ${formatShortDate(group.createdAt)} as PNG`}
                              title="Download strip PNG"
                            >
                              {busy ? (
                                <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                              ) : (
                                <Download size={15} aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirm({ kind: "strip", group })}
                              disabled={busyKey !== null}
                              className="icon-btn icon-btn-sm icon-btn-danger"
                              aria-label={`Delete strip from ${formatShortDate(group.createdAt)}`}
                              title="Delete strip"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>
          )}

          {/* ---------------------------- Polaroids --------------------------- */}
          <section aria-labelledby="gallery-polaroids-title">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="eyebrow eyebrow-light">
                  <span className="h-px w-5 bg-gold/50" aria-hidden="true" />
                  One by one
                </p>
                <h2
                  id="gallery-polaroids-title"
                  className="mt-2 font-serif text-[1.9rem] font-semibold leading-none text-cream sm:text-[2.2rem]"
                >
                  Little polaroids
                  <span className="ml-2.5 align-middle font-sans text-xs font-bold tracking-[0.14em] text-gold-soft/70">
                    {polaroids.length}
                  </span>
                </h2>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-cream/45">
                {stripGroups.length > 0
                  ? "Every shot from your strips lives here too — ready for its own solo download."
                  : "Every snapshot you take appears here as its own framed polaroid."}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-5 xl:grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
              <AnimatePresence initial={false}>
                {polaroids.map((photo) => {
                  const busy = busyKey === `photo:${photo.id}`;
                  const shotNumber = shotNumberByPhotoId[photo.id];
                  const inCompleteStrip =
                    photo.mode === "strip" &&
                    stripGroups.some((group) => group.stripId === photo.stripId);
                  return (
                    <motion.article
                      key={photo.id}
                      layout
                      initial={{ opacity: 0, y: 16, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="keepsake-card flex min-w-0 flex-col p-2.5 sm:p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxTarget({ kind: "photo", photoId: photo.id })}
                        className="group relative block w-full overflow-hidden rounded-[1rem] ring-1 ring-gold/20 focus-visible:ring-2 focus-visible:ring-gold"
                        aria-label={`Preview your framed polaroid from ${formatShortDate(photo.createdAt)}`}
                      >
                        <FrameCanvas
                          kind="single"
                          photos={[photo.dataUrl]}
                          frameId={photo.frameId}
                          filterId={photo.filterId}
                          footer={photo.footer}
                          createdAt={photo.createdAt}
                          scale={0.5}
                          alt={`Framed Christmas polaroid from ${formatShortDate(photo.createdAt)} in the ${FRAME_MAP[photo.frameId].name} frame`}
                        />
                        {shotNumber && (
                          <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-gold/40 bg-[#071f18]/80 px-2.5 py-1 text-[0.58rem] font-bold uppercase tracking-[0.14em] text-gold-soft backdrop-blur-md">
                            <Images size={10} aria-hidden="true" />
                            {inCompleteStrip ? `Strip shot ${String(shotNumber).padStart(2, "0")}` : "Unfinished strip"}
                          </span>
                        )}
                        <span className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-[#03110d]/80 via-transparent to-transparent pb-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-[#071f18]/80 px-3.5 py-1.5 text-[0.68rem] font-bold text-cream backdrop-blur-md">
                            <Eye size={13} aria-hidden="true" />
                            Preview polaroid
                          </span>
                        </span>
                      </button>

                      <div className="mt-3 flex flex-col gap-2 px-0.5">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-baseline gap-x-1.5 text-[0.74rem] font-bold leading-snug text-cream/90">
                            <span>{formatShortDate(photo.createdAt)}</span>
                            <span className="font-medium text-cream/45">· {formatTime(photo.createdAt)}</span>
                          </p>
                          <p className="mt-0.5 truncate text-[0.64rem] font-medium text-cream/45">
                            {FRAME_MAP[photo.frameId].shortName} · {FILTER_MAP[photo.filterId].name}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDownloadPhoto(photo)}
                            disabled={busyKey !== null}
                            className="icon-btn icon-btn-sm"
                            aria-label={`Download polaroid from ${formatShortDate(photo.createdAt)} as PNG`}
                            title="Download photo PNG"
                          >
                            {busy ? (
                              <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <Download size={15} aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirm({ kind: "photo", photo })}
                            disabled={busyKey !== null}
                            className="icon-btn icon-btn-sm icon-btn-danger"
                            aria-label={`Delete polaroid from ${formatShortDate(photo.createdAt)}`}
                            title="Delete photo"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>

          <p className="pt-2 text-center font-script text-2xl text-gold-soft/70 sm:text-[1.7rem]">
            collect moments, not things.
          </p>
        </div>
      )}

      <Lightbox
        target={lightboxTarget}
        photos={photos}
        stripGroups={stripGroups}
        shotNumberByPhotoId={shotNumberByPhotoId}
        busyKey={busyKey}
        onClose={() => setLightboxTarget(null)}
        onDownloadPhoto={(photo) => void handleDownloadPhoto(photo)}
        onDownloadStrip={(group) => void handleDownloadStrip(group)}
        onRequestDeletePhoto={(photo) => setConfirm({ kind: "photo", photo })}
        onRequestDeleteStrip={(group) => setConfirm({ kind: "strip", group })}
        onShowPhoto={(photoId) => setLightboxTarget({ kind: "photo", photoId })}
        onShowStrip={(stripId) => setLightboxTarget({ kind: "strip", stripId })}
      />

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === "strip" ? "Let this strip go?" : "Let this photo go?"}
        message={
          confirm?.kind === "strip"
            ? "All four photos in this strip will be removed from your gallery. You won’t be able to get them back."
            : confirmPhotoInStrip
              ? "This shot is part of a photo strip. Deleting it removes the complete strip — the other three photos will stay in your gallery as individual polaroids."
              : "This polaroid will be removed from your gallery. You won’t be able to get it back."
        }
        confirmLabel={confirm?.kind === "strip" ? "Delete strip" : "Delete photo"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
