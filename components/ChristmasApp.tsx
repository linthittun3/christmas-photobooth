"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Footer from "./Footer";
import GalleryView from "./GalleryView";
import Header from "./Header";
import HomeView from "./HomeView";
import LoginView from "./LoginView";
import SecretNoteModal from "./SecretNoteModal";
import Snowfall from "./Snowfall";
import StudioView, { type ShotProgress } from "./StudioView";
import Toast, { type ToastMessage } from "./Toast";
import type { RetakeTarget } from "./CameraStage";
import { useAuth } from "@/hooks/useAuth";
import { useCamera } from "@/hooks/useCamera";
import { useChristmasMusic } from "@/hooks/useChristmasMusic";
import { useMemories } from "@/hooks/useMemories";
import { captureFrameFromVideo } from "@/lib/capture";
import { exportSinglePng, exportStripPng } from "@/lib/download";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { deleteMemory, saveMemory } from "@/lib/supabase/memories";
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

  /* ------------------------------ Cloud state ------------------------------ */
  const auth = useAuth();
  const memories = useMemories(auth.status === "member", auth.space);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<number | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, true>>({});
  const [loginReturn, setLoginReturn] = useState<View>("gallery");
  const saveLockRef = useRef(false);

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

  // A different account (or gallery space) has its own saved-keepsake state.
  useEffect(() => {
    setSavedKeys({});
  }, [auth.userId, auth.space]);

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

  /* ---------------------------- Cloud gallery view -------------------------- */
  // Until Supabase keys are added, the gallery keeps its original local-only
  // behaviour so the booth never breaks mid-setup.
  const localGalleryMode = auth.status === "unconfigured";
  const galleryPhotos = localGalleryMode ? photos : memories.photos;
  const galleryStatus = localGalleryMode
    ? ("ready" as const)
    : memories.status === "idle"
      ? ("loading" as const)
      : memories.status;
  const galleryError = localGalleryMode ? null : memories.error;
  const galleryLocked = !localGalleryMode && auth.status !== "member";

  const currentSaveKey = stripReview
    ? `strip:${activeStripPhotos[0].stripId}:${activeStripPhotos.map((photo) => photo.createdAt).join("|")}`
    : singleReview && activeSinglePhoto
      ? `single:${activeSinglePhoto.id}:${activeSinglePhoto.createdAt}`
      : null;
  const isKeepsakeSaved = currentSaveKey ? Boolean(savedKeys[currentSaveKey]) : false;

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

  // Once the session is verified, a login page opened from "Save" or the
  // header sends you back to where you were.
  useEffect(() => {
    if (view === "login" && auth.status === "member") {
      navigate(loginReturn);
    }
  }, [view, auth.status, loginReturn, navigate]);

  const handleModeChange = useCallback(
    (next: ShootMode) => {
      if (isCapturing || isDownloading || isSaving || retakeTarget) return;
      setMode(next);
    },
    [isCapturing, isDownloading, isSaving, retakeTarget],
  );

  /* -------------------------------- Capture -------------------------------- */
  const startCapture = useCallback(() => {
    if (isCapturing || isDownloading || isSaving) return;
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
    isSaving,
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
      if (!photo || isCapturing || isDownloading || isSaving) return;
      cancelRun();
      setRetakeTarget({ index, photoId: photo.id });
    },
    [activeStripPhotos, isCapturing, isDownloading, isSaving, cancelRun],
  );

  const handleCancelRetake = useCallback(() => {
    cancelRun();
    setRetakeTarget(null);
  }, [cancelRun]);

  const handleRetakeAll = useCallback(() => {
    if (!activeStripId || isCapturing || isDownloading || isSaving) return;
    cancelRun();
    setRetakeTarget(null);
    const stripId = activeStripId;
    setPhotos((prev) =>
      prev.filter((photo) => !(photo.mode === "strip" && photo.stripId === stripId)),
    );
    setActiveStripId(null);
  }, [activeStripId, isCapturing, isDownloading, isSaving, cancelRun]);

  const handleTakeAnotherStrip = useCallback(() => {
    if (isCapturing || isDownloading || isSaving) return;
    cancelRun();
    setRetakeTarget(null);
    setActiveStripId(null);
  }, [isCapturing, isDownloading, isSaving, cancelRun]);

  const handleRetakeSingle = useCallback(() => {
    if (!activeSingleId || isCapturing || isDownloading || isSaving) return;
    cancelRun();
    const id = activeSingleId;
    setPhotos((prev) => prev.filter((photo) => photo.id !== id));
    setActiveSingleId(null);
  }, [activeSingleId, isCapturing, isDownloading, isSaving, cancelRun]);

  const handleTakeAnotherSingle = useCallback(() => {
    if (isCapturing || isDownloading || isSaving) return;
    cancelRun();
    setActiveSingleId(null);
  }, [isCapturing, isDownloading, isSaving, cancelRun]);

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

  /* ------------------------------- Cloud save ------------------------------ */
  const handleSaveMemory = useCallback(async () => {
    if (isSaving || saveLockRef.current) return;

    const stripKeepsake =
      mode === "strip" && activeStripPhotos.length === 4 && retakeTarget === null;
    const singleKeepsake = mode === "single" ? activeSinglePhoto : null;
    if (!stripKeepsake && !singleKeepsake) return;

    if (!isSupabaseConfigured) {
      notify("Cloud saving isn’t set up yet. Add your Supabase keys and rebuild.", "error");
      return;
    }

    if (auth.status !== "member" || !auth.userId || !auth.space) {
      setLoginReturn("studio");
      navigate("login");
      notify("Sign in to save this keepsake to Our Memories.");
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      notify("Cloud saving isn’t available right now. Please try again.", "error");
      return;
    }

    const space = auth.space;
    const userId = auth.userId;

    const key = stripKeepsake
      ? `strip:${activeStripPhotos[0].stripId}:${activeStripPhotos.map((photo) => photo.createdAt).join("|")}`
      : `single:${singleKeepsake!.id}:${singleKeepsake!.createdAt}`;

    if (savedKeys[key]) {
      notify("This keepsake is already saved to Our Memories.");
      return;
    }

    const frame = stripKeepsake ? activeStripPhotos[0].frameId : singleKeepsake!.frameId;
    const filter = stripKeepsake ? activeStripPhotos[0].filterId : singleKeepsake!.filterId;
    const caption = stripKeepsake ? activeStripPhotos[0].footer : singleKeepsake!.footer;
    const createdAt = stripKeepsake ? activeStripPhotos[0].createdAt : singleKeepsake!.createdAt;

    saveLockRef.current = true;
    setIsSaving(true);
    setSaveProgress(0);

    try {
      await saveMemory(supabase, {
        kind: stripKeepsake ? "strip" : "single",
        originals: stripKeepsake
          ? activeStripPhotos.map((photo) => photo.dataUrl)
          : [singleKeepsake!.dataUrl],
        frameId: frame,
        filterId: filter,
        footer: caption,
        createdAt,
        userId,
        space,
        onProgress: (progress) => setSaveProgress(progress),
      });

      setSavedKeys((previous) => ({ ...previous, [key]: true }));
      notify("Saved to Our Memories — it’s waiting in your cloud gallery.");
      void memories.reload({ quiet: true });
    } catch (error) {
      console.error("Saving keepsake failed:", error);
      notify(
        error instanceof Error
          ? error.message
          : "We couldn’t save that keepsake. It’s still safe on this device — please try again.",
        "error",
      );
    } finally {
      saveLockRef.current = false;
      setIsSaving(false);
      setSaveProgress(null);
    }
  }, [
    isSaving,
    mode,
    activeStripPhotos,
    retakeTarget,
    activeSinglePhoto,
    auth.status,
    auth.userId,
    auth.space,
    navigate,
    notify,
    savedKeys,
    memories.reload,
  ]);

  /* ------------------------------ Gallery actions -------------------------- */
  const removeCloudMemory = useCallback(
    async (memoryId: string) => {
      const row = memories.rows.find((item) => item.id === memoryId);
      const supabase = getSupabase();
      if (!row || !supabase) {
        notify("That memory is no longer available.", "error");
        return;
      }

      try {
        await deleteMemory(supabase, row);
        await memories.reload({ quiet: true });
        notify("Memory deleted from Our Memories.");
      } catch (error) {
        console.error("Deleting memory failed:", error);
        notify(
          error instanceof Error
            ? error.message
            : "We couldn’t delete that memory. Please try again.",
          "error",
        );
      }
    },
    [memories.rows, memories.reload, notify],
  );

  const handleDeletePhoto = useCallback(
    async (photoId: string) => {
      const cloudPhoto = memories.photos.find((photo) => photo.id === photoId);
      if (cloudPhoto?.memoryId) {
        await removeCloudMemory(cloudPhoto.memoryId);
        return;
      }
      if (!localGalleryMode) {
        notify("That memory is no longer in Our Memories. Try refreshing the gallery.", "error");
        return;
      }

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
    [localGalleryMode, memories.photos, photos, activeSingleId, activeStripId, retakeTarget, notify, removeCloudMemory],
  );

  const handleDeleteStrip = useCallback(
    async (stripId: string) => {
      const cloudRow = memories.rows.find((row) => row.id === stripId);
      if (cloudRow) {
        await removeCloudMemory(stripId);
        return;
      }
      if (!localGalleryMode) {
        notify("That memory is no longer in Our Memories. Try refreshing the gallery.", "error");
        return;
      }

      setPhotos((prev) =>
        prev.filter((photo) => !(photo.mode === "strip" && photo.stripId === stripId)),
      );
      if (activeStripId === stripId) {
        setActiveStripId(null);
        setRetakeTarget(null);
      }
      notify("Photo strip removed from your gallery.");
    },
    [localGalleryMode, memories.rows, activeStripId, notify, removeCloudMemory],
  );

  const handleSignOut = useCallback(async () => {
    await auth.signOut();
    setSavedKeys({});
    setLoginReturn("gallery");
    navigate("home");
    notify("Signed out. Your memories are waiting safely in the cloud.");
  }, [auth.signOut, navigate, notify]);

  const handleHeaderNavigate = useCallback(
    (next: View) => {
      // A fresh sign-in from the header always lands in the gallery.
      if (next === "login") setLoginReturn("gallery");
      navigate(next);
    },
    [navigate],
  );

  /* --------------------------------- Render -------------------------------- */
  return (
    <div className="site-bg flex min-h-svh flex-col">
      <Snowfall />

      <Header
        view={view}
        galleryCount={galleryPhotos.length}
        music={music}
        authStatus={auth.status}
        email={auth.email}
        onNavigate={handleHeaderNavigate}
        onOpenGift={() => setGiftOpen(true)}
        onSignOut={() => void handleSignOut()}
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
              galleryCount={galleryPhotos.length}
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
              isSaving={isSaving}
              saveProgress={saveProgress}
              saved={isKeepsakeSaved}
              cloudReady={isSupabaseConfigured}
              onCapture={startCapture}
              onCancelRun={handleCancelRun}
              onRetakeOne={handleRetakeOne}
              onCancelRetake={handleCancelRetake}
              onRetakeAll={handleRetakeAll}
              onTakeAnotherStrip={handleTakeAnotherStrip}
              onRetakeSingle={handleRetakeSingle}
              onTakeAnotherSingle={handleTakeAnotherSingle}
              onDownload={() => void handleDownloadKeepsake()}
              onSave={() => void handleSaveMemory()}
            />
          )}

          {view === "gallery" &&
            (galleryLocked ? (
              <LoginView
                status={auth.status}
                message={auth.message}
                onSignIn={auth.signIn}
                onGoHome={() => navigate("home")}
              />
            ) : (
              <GalleryView
                photos={galleryPhotos}
                status={galleryStatus}
                error={galleryError}
                onRefresh={() => {
                  if (localGalleryMode) return;
                  void memories.reload();
                }}
                onGoStudio={() => navigate("studio")}
                onDeletePhoto={handleDeletePhoto}
                onDeleteStrip={handleDeleteStrip}
                onNotify={notify}
              />
            ))}

          {view === "login" && (
            <LoginView
              status={auth.status}
              message={auth.message}
              onSignIn={auth.signIn}
              onGoHome={() => navigate("home")}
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
