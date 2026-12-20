"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Footer from "./Footer";
import GalleryView from "./GalleryView";
import Header from "./Header";
import HomeView from "./HomeView";
import SecretNoteModal from "./SecretNoteModal";
import Snowfall from "./Snowfall";
import StudioView, { type ShotProgress } from "./StudioView";
import Toast, { type ToastMessage } from "./Toast";
import type { RetakeTarget } from "./CameraStage";
import { useCamera } from "@/hooks/useCamera";
import { useChristmasMusic } from "@/hooks/useChristmasMusic";
import { captureFrameFromVideo } from "@/lib/capture";
import { exportSinglePng, exportStripPng } from "@/lib/download";
import {
  DEFAULT_FOOTER,
  MAX_FOOTER_LENGTH,
  type FilterId,
  type FrameId,
  type Photo,
  type ShootMode,
  type StripGroup,
  type View,
} from "@/lib/types";
import { makeId, sleep } from "@/lib/utils";

const COUNTDOWN_STEP_MS = 720;
const SHOT_GAP_MS = 980;
const REVIEW_BEAT_MS = 300;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export default function ChristmasApp() {
  /* ------------------------------- Navigation ------------------------------ */
  const [view, setView] = useState<View>("home");

  /* ------------------------------ Gallery state ---------------------------- */
  const [photos, setPhotos] = useState<Photo[]>([]);

  /* ------------------------------ Studio state ----------------------------- */
  const [mode, setMode] = useState<ShootMode>("strip");
  const [frameId, setFrameId] = useState<FrameId>("classic");
  const [filterId, setFilterId] = useState<FilterId>("natural");
  const [footer, setFooter] = useState(DEFAULT_FOOTER);
  const [activeStripId, setActiveStripId] = useState<string | null>(null);
  const [activeSingleId, setActiveSingleId] = useState<string | null>(null);
  const [retakeTarget, setRetakeTarget] = useState<RetakeTarget | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [shotProgress, setShotProgress] = useState<ShotProgress | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [heartsKey, setHeartsKey] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  /* ------------------------------ Overlay state ---------------------------- */
  const [giftOpen, setGiftOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastIdRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const runRef = useRef<{ cancelled: boolean } | null>(null);

  const music = useChristmasMusic();

  /* --------------------------------- Toast --------------------------------- */
  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message, tone });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (runRef.current) runRef.current.cancelled = true;
    };
  }, []);

  /* ----------------------------- Derived photos ---------------------------- */
  const activeStripPhotos = useMemo(
    () =>
      activeStripId
        ? photos.filter((photo) => photo.mode === "strip" && photo.stripId === activeStripId)
        : [],
    [photos, activeStripId],
  );

  const activeSinglePhoto = useMemo(
    () => (activeSingleId ? (photos.find((photo) => photo.id === activeSingleId) ?? null) : null),
    [photos, activeSingleId],
  );

  const stripReview = mode === "strip" && activeStripPhotos.length === 4 && retakeTarget === null;
  const singleReview = mode === "single" && activeSinglePhoto !== null;
  const isReview = stripReview || singleReview;

  // The camera only runs while the studio is open, the view is live, and we're
  // not reviewing a finished keepsake. Leaving the studio always releases it.
  const camera = useCamera(view === "studio" && !isReview);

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

  /* ---------------------------- Settings handlers -------------------------- */
  const applyMetaToActive = useCallback(
    (patch: Partial<Pick<Photo, "frameId" | "filterId" | "footer">>) => {
      setPhotos((prev) =>
        prev.map((photo) => {
          const isActive =
            (activeStripId !== null && photo.mode === "strip" && photo.stripId === activeStripId) ||
            (activeSingleId !== null && photo.id === activeSingleId);
          if (!isActive) return photo;
          let changed = false;
          if (patch.frameId !== undefined && photo.frameId !== patch.frameId) changed = true;
          if (patch.filterId !== undefined && photo.filterId !== patch.filterId) changed = true;
          if (patch.footer !== undefined && photo.footer !== patch.footer) changed = true;
          return changed ? { ...photo, ...patch } : photo;
        }),
      );
    },
    [activeStripId, activeSingleId],
  );

  const handleFrameChange = useCallback(
    (next: FrameId) => {
      setFrameId(next);
      applyMetaToActive({ frameId: next });
    },
    [applyMetaToActive],
  );

  const handleFilterChange = useCallback(
    (next: FilterId) => {
      setFilterId(next);
      applyMetaToActive({ filterId: next });
    },
    [applyMetaToActive],
  );

  const handleFooterChange = useCallback(
    (value: string) => {
      const next = value.toUpperCase().slice(0, MAX_FOOTER_LENGTH);
      setFooter(next);
      applyMetaToActive({ footer: next });
    },
    [applyMetaToActive],
  );

  const handleFooterReset = useCallback(() => {
    setFooter(DEFAULT_FOOTER);
    applyMetaToActive({ footer: DEFAULT_FOOTER });
  }, [applyMetaToActive]);

  /* ----------------------------- Run management ---------------------------- */
  const cancelRun = useCallback(() => {
    if (runRef.current) runRef.current.cancelled = true;
  }, []);

  const navigate = useCallback(
    (next: View) => {
      if (next !== "studio") {
        cancelRun();
        setRetakeTarget(null);
      }
      setView(next);
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    },
    [cancelRun],
  );

  const handleModeChange = useCallback(
    (next: ShootMode) => {
      if (isCapturing || isDownloading || retakeTarget) return;
      setMode(next);
    },
    [isCapturing, isDownloading, retakeTarget],
  );

  /* -------------------------------- Capture -------------------------------- */
  const startCapture = useCallback(() => {
    if (isCapturing || isDownloading) return;
    if (camera.status !== "ready") return;

    // Cancel any lingering run and start a fresh one.
    if (runRef.current) runRef.current.cancelled = true;
    const token = { cancelled: false };
    runRef.current = token;
    setIsCapturing(true);

    const target = retakeTarget;
    const runMode: ShootMode = mode;
    const currentFrame = frameId;
    const currentFilter = filterId;
    const currentFooter = footer;
    const existingStripId = activeStripId;
    const existingStripCount = activeStripPhotos.length;
    const videoRef = camera.videoRef;
    const mirrored = camera.isMirrored;

    const grabFrame = (): string | null => {
      const video = videoRef.current;
      if (!video) return null;
      return captureFrameFromVideo(video, mirrored);
    };

    const run = async () => {
      try {
        /* -------- Retake a single shot inside the active strip -------- */
        if (target) {
          setShotProgress({ current: target.index + 1, total: 4 });
          let proceed = true;
          for (let n = 3; n >= 1; n--) {
            if (token.cancelled) {
              proceed = false;
              break;
            }
            setCountdown(n);
            const alive = await sleep(COUNTDOWN_STEP_MS, token);
            if (!alive) {
              proceed = false;
              break;
            }
          }
          if (!proceed) return;
          setCountdown(null);
          if (token.cancelled) return;

          const dataUrl = grabFrame();
          if (!dataUrl) {
            notify("The camera didn’t share a frame in time. Give it another try.", "error");
            return;
          }

          const now = Date.now();
          setPhotos((prev) =>
            prev.map((photo) =>
              photo.id === target.photoId
                ? {
                    ...photo,
                    dataUrl,
                    createdAt: now,
                    frameId: currentFrame,
                    filterId: currentFilter,
                    footer: currentFooter,
                  }
                : photo,
            ),
          );
          setFlashKey((key) => key + 1);
          setHeartsKey((key) => key + 1);

          // Let the flash and hearts breathe, then return to the review card.
          await sleep(REVIEW_BEAT_MS);
          setRetakeTarget(null);
          return;
        }

        /* ------------------- New single or 4-photo strip ------------------ */
        const isStrip = runMode === "strip";
        let stripId = "";
        let alreadyCaptured = 0;

        if (isStrip) {
          if (existingStripId && existingStripCount > 0 && existingStripCount < 4) {
            stripId = existingStripId;
            alreadyCaptured = existingStripCount;
          } else {
            stripId = makeId("strip");
            alreadyCaptured = 0;
          }
        }

        const totalShots = isStrip ? 4 - alreadyCaptured : 1;

        for (let shot = 0; shot < totalShots; shot++) {
          const photoNumber = isStrip ? alreadyCaptured + shot + 1 : 1;
          setShotProgress(isStrip ? { current: photoNumber, total: 4 } : null);

          let proceed = true;
          for (let n = 3; n >= 1; n--) {
            if (token.cancelled) {
              proceed = false;
              break;
            }
            setCountdown(n);
            const alive = await sleep(COUNTDOWN_STEP_MS, token);
            if (!alive) {
              proceed = false;
              break;
            }
          }
          if (!proceed) break;
          setCountdown(null);
          if (token.cancelled) break;

          const dataUrl = grabFrame();
          if (!dataUrl) {
            notify("The camera didn’t share a frame in time. Give it another try.", "error");
            break;
          }

          const now = Date.now();

          if (isStrip) {
            const photo: Photo = {
              id: makeId("photo"),
              dataUrl,
              createdAt: now,
              mode: "strip",
              stripId,
              frameId: currentFrame,
              filterId: currentFilter,
              footer: currentFooter,
            };
            setPhotos((prev) => [...prev, photo]);
            if (shot === 0) setActiveStripId(stripId);
            setFlashKey((key) => key + 1);
            setHeartsKey((key) => key + 1);

            if (shot < totalShots - 1) {
              const alive = await sleep(SHOT_GAP_MS, token);
              if (!alive) break;
            }
          } else {
            const photo: Photo = {
              id: makeId("photo"),
              dataUrl,
              createdAt: now,
              mode: "single",
              stripId: makeId("single"),
              frameId: currentFrame,
              filterId: currentFilter,
              footer: currentFooter,
            };
            setPhotos((prev) => [...prev, photo]);
            setActiveSingleId(photo.id);
            setFlashKey((key) => key + 1);
            setHeartsKey((key) => key + 1);
          }
        }
      } finally {
        if (runRef.current === token) {
          runRef.current = null;
          setIsCapturing(false);
          setCountdown(null);
          setShotProgress(null);
        }
      }
    };

    void run();
  }, [
    isCapturing,
    isDownloading,
    camera.status,
    camera.videoRef,
    camera.isMirrored,
    retakeTarget,
    mode,
    frameId,
    filterId,
    footer,
    activeStripId,
    activeStripPhotos.length,
    notify,
  ]);

  const handleCancelRun = useCallback(() => {
    cancelRun();
  }, [cancelRun]);

  /* ------------------------------ Retake / new ----------------------------- */
  const handleRetakeOne = useCallback(
    (index: number) => {
      const photo = activeStripPhotos[index];
      if (!photo || isCapturing || isDownloading) return;
      cancelRun();
      setRetakeTarget({ index, photoId: photo.id });
    },
    [activeStripPhotos, isCapturing, isDownloading, cancelRun],
  );

  const handleCancelRetake = useCallback(() => {
    cancelRun();
    setRetakeTarget(null);
  }, [cancelRun]);

  const handleRetakeAll = useCallback(() => {
    if (!activeStripId || isCapturing || isDownloading) return;
    cancelRun();
    setRetakeTarget(null);
    const stripId = activeStripId;
    setPhotos((prev) =>
      prev.filter((photo) => !(photo.mode === "strip" && photo.stripId === stripId)),
    );
    setActiveStripId(null);
  }, [activeStripId, isCapturing, isDownloading, cancelRun]);

  const handleTakeAnotherStrip = useCallback(() => {
    if (isCapturing || isDownloading) return;
    cancelRun();
    setRetakeTarget(null);
    setActiveStripId(null);
  }, [isCapturing, isDownloading, cancelRun]);

  const handleRetakeSingle = useCallback(() => {
    if (!activeSingleId || isCapturing || isDownloading) return;
    cancelRun();
    const id = activeSingleId;
    setPhotos((prev) => prev.filter((photo) => photo.id !== id));
    setActiveSingleId(null);
  }, [activeSingleId, isCapturing, isDownloading, cancelRun]);

  const handleTakeAnotherSingle = useCallback(() => {
    if (isCapturing || isDownloading) return;
    cancelRun();
    setActiveSingleId(null);
  }, [isCapturing, isDownloading, cancelRun]);

  /* ------------------------------ Studio export ---------------------------- */
  const handleDownloadKeepsake = useCallback(async () => {
    if (isDownloading) return;
    const isStripKeepsake = mode === "strip" && activeStripPhotos.length === 4 && !retakeTarget;
    const singleKeepsake = mode === "single" ? activeSinglePhoto : null;

    if (isStripKeepsake) {
      const first = activeStripPhotos[0];
      setIsDownloading(true);
      try {
        await exportStripPng(
          activeStripPhotos.map((photo) => photo.dataUrl),
          {
            frameId: first.frameId,
            filterId: first.filterId,
            footer: first.footer,
            createdAt: first.createdAt,
          },
        );
        notify("Your strip PNG is ready — check your downloads.");
      } catch (error) {
        console.error("Strip download failed:", error);
        notify("We couldn’t save that PNG just now. Please try again.", "error");
      } finally {
        setIsDownloading(false);
      }
      return;
    }

    if (singleKeepsake) {
      setIsDownloading(true);
      try {
        await exportSinglePng(singleKeepsake.dataUrl, {
          frameId: singleKeepsake.frameId,
          filterId: singleKeepsake.filterId,
          footer: singleKeepsake.footer,
          createdAt: singleKeepsake.createdAt,
        });
        notify("Your polaroid PNG is ready — check your downloads.");
      } catch (error) {
        console.error("Photo download failed:", error);
        notify("We couldn’t save that PNG just now. Please try again.", "error");
      } finally {
        setIsDownloading(false);
      }
    }
  }, [isDownloading, mode, activeStripPhotos, retakeTarget, activeSinglePhoto, notify]);

  /* ------------------------------ Gallery actions -------------------------- */
  const handleDeletePhoto = useCallback(
    (photoId: string) => {
      const target = photos.find((photo) => photo.id === photoId);
      if (!target) return;

      setPhotos((prev) => prev.filter((photo) => photo.id !== photoId));

      if (activeSingleId === photoId) setActiveSingleId(null);
      if (retakeTarget?.photoId === photoId) setRetakeTarget(null);

      if (activeStripId && target.mode === "strip" && target.stripId === activeStripId) {
        const remaining = photos.filter(
          (photo) =>
            photo.mode === "strip" && photo.stripId === activeStripId && photo.id !== photoId,
        );
        if (remaining.length < 4) setActiveStripId(null);
      }

      notify("Photo removed from your gallery.");
    },
    [photos, activeSingleId, activeStripId, retakeTarget, notify],
  );

  const handleDeleteStrip = useCallback(
    (stripId: string) => {
      setPhotos((prev) =>
        prev.filter((photo) => !(photo.mode === "strip" && photo.stripId === stripId)),
      );
      if (activeStripId === stripId) {
        setActiveStripId(null);
        setRetakeTarget(null);
      }
      notify("Photo strip removed from your gallery.");
    },
    [activeStripId, notify],
  );

  /* --------------------------------- Render -------------------------------- */
  return (
    <div className="site-bg flex min-h-svh flex-col">
      <Snowfall />

      <Header
        view={view}
        galleryCount={photos.length}
        music={music}
        onNavigate={navigate}
        onOpenGift={() => setGiftOpen(true)}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={view}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.32, ease: EASE_OUT }}
          className="relative z-10 flex-1"
        >
          {view === "home" && (
            <HomeView
              galleryCount={photos.length}
              onStart={() => navigate("studio")}
              onGallery={() => navigate("gallery")}
              onOpenGift={() => setGiftOpen(true)}
            />
          )}

          {view === "studio" && (
            <StudioView
              mode={mode}
              onModeChange={handleModeChange}
              frameId={frameId}
              onFrameChange={handleFrameChange}
              filterId={filterId}
              onFilterChange={handleFilterChange}
              footer={footer}
              onFooterChange={handleFooterChange}
              onFooterReset={handleFooterReset}
              camera={camera}
              isReview={isReview}
              activeStripPhotos={activeStripPhotos}
              activeSinglePhoto={activeSinglePhoto}
              retakeTarget={retakeTarget}
              countdown={countdown}
              isCapturing={isCapturing}
              shotProgress={shotProgress}
              flashKey={flashKey}
              heartsKey={heartsKey}
              isDownloading={isDownloading}
              onCapture={startCapture}
              onCancelRun={handleCancelRun}
              onRetakeOne={handleRetakeOne}
              onCancelRetake={handleCancelRetake}
              onRetakeAll={handleRetakeAll}
              onTakeAnotherStrip={handleTakeAnotherStrip}
              onRetakeSingle={handleRetakeSingle}
              onTakeAnotherSingle={handleTakeAnotherSingle}
              onDownload={() => void handleDownloadKeepsake()}
            />
          )}

          {view === "gallery" && (
            <GalleryView
              photos={photos}
              onGoStudio={() => navigate("studio")}
              onDeletePhoto={handleDeletePhoto}
              onDeleteStrip={handleDeleteStrip}
              onNotify={notify}
            />
          )}
        </motion.main>
      </AnimatePresence>

      <Footer />

      <div className="grain-layer" aria-hidden="true" />

      <SecretNoteModal open={giftOpen} onClose={() => setGiftOpen(false)} />
      <Toast toast={toast} />
    </div>
  );
}
