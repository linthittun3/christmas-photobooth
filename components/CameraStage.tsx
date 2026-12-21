"use client";

import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Check,
  CircleAlert,
  Download,
  Heart,
  Info,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  VideoOff,
  X,
} from "lucide-react";
import FrameCanvas from "./FrameCanvas";
import { FILTER_MAP } from "@/lib/filters";
import type { CameraStatus, UseCameraResult } from "@/hooks/useCamera";
import type { FilterId, FrameId, Photo, ShootMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface RetakeTarget {
  index: number;
  photoId: string;
}

interface CameraStageProps {
  mode: ShootMode;
  camera: UseCameraResult;
  isReview: boolean;
  activeStripPhotos: Photo[];
  activeSinglePhoto: Photo | null;
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
  retakeTarget: RetakeTarget | null;
  countdown: number | null;
  isCapturing: boolean;
  shotProgress: { current: number; total: number } | null;
  flashKey: number;
  heartsKey: number;
  isDownloading: boolean;
  isSaving: boolean;
  saveProgress: number | null;
  saved: boolean;
  cloudReady: boolean;
  onCapture: () => void;
  onCancelRun: () => void;
  onRetakeOne: (index: number) => void;
  onCancelRetake: () => void;
  onRetakeAll: () => void;
  onTakeAnotherStrip: () => void;
  onRetakeSingle: () => void;
  onTakeAnotherSingle: () => void;
  onDownload: () => void;
  onSave: () => void;
}

const ERROR_STATUSES: CameraStatus[] = ["denied", "unavailable", "busy", "unsupported", "error"];

const HEARTS = [
  { left: "40%", top: "56%", size: 26, delay: 0, drift: "-34px", duration: 1.5 },
  { left: "54%", top: "48%", size: 20, delay: 0.08, drift: "26px", duration: 1.45 },
  { left: "47%", top: "62%", size: 16, delay: 0.16, drift: "-12px", duration: 1.6 },
  { left: "60%", top: "58%", size: 22, delay: 0.05, drift: "38px", duration: 1.55 },
  { left: "35%", top: "48%", size: 15, delay: 0.2, drift: "-46px", duration: 1.5 },
  { left: "50%", top: "42%", size: 14, delay: 0.24, drift: "10px", duration: 1.65 },
  { left: "64%", top: "46%", size: 13, delay: 0.12, drift: "48px", duration: 1.4 },
];

function HeartBurst() {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
      {HEARTS.map((heart, index) => (
        <Heart
          key={index}
          size={heart.size}
          className="heart-particle fill-current"
          style={
            {
              left: heart.left,
              top: heart.top,
              animationDelay: `${heart.delay}s`,
              animationDuration: `${heart.duration}s`,
              "--drift": heart.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function ErrorIcon({ status }: { status: CameraStatus }) {
  const iconProps = { size: 24, strokeWidth: 1.8, "aria-hidden": true } as const;
  if (status === "denied") return <LockKeyhole {...iconProps} />;
  if (status === "unavailable") return <VideoOff {...iconProps} />;
  if (status === "busy") return <CameraOff {...iconProps} />;
  if (status === "unsupported") return <CameraOff {...iconProps} />;
  return <CircleAlert {...iconProps} />;
}

function StageButton({
  children,
  onClick,
  variant = "ghost",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "gold" | "ghost" | "berry";
  disabled?: boolean;
  className?: string;
}) {
  const styles =
    variant === "gold"
      ? "btn-gold"
      : variant === "berry"
        ? "border-[#e7a3a3]/35 bg-[#b94b4b]/20 text-[#ffd9d9] hover:border-[#e7a3a3]/60 hover:bg-[#b94b4b]/30"
        : "btn-ghost-light";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cn("btn btn-sm", styles, className)}>
      {children}
    </button>
  );
}

function SaveMemoryButton({
  onSave,
  isSaving,
  saveProgress,
  saved,
  cloudReady,
  disabled,
}: {
  onSave: () => void;
  isSaving: boolean;
  saveProgress: number | null;
  saved: boolean;
  cloudReady: boolean;
  disabled: boolean;
}) {
  const label = !cloudReady
    ? "Cloud saving not set up"
    : isSaving
      ? `Saving… ${saveProgress ?? 0}%`
      : saved
        ? "Saved to Our Memories"
        : "Save to Our Memories";

  return (
    <>
      <button
        type="button"
        onClick={onSave}
        disabled={disabled || isSaving || saved || !cloudReady}
        className={cn(
          "btn btn-sm w-full sm:w-auto",
          saved
            ? "border-gold/40 bg-gold/12 text-gold-soft"
            : "border-gold/50 bg-gold/[0.08] text-gold-soft hover:border-gold/80 hover:bg-gold/[0.16]",
        )}
        title={
          !cloudReady
            ? "Add your Supabase URL and anon key to enable cloud saving"
            : saved
              ? "This keepsake is already in Our Memories"
              : "Save this keepsake to Our Memories so you can see it on any device"
        }
      >
        {isSaving ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : saved ? (
          <Check size={16} aria-hidden="true" />
        ) : (
          <Heart size={16} aria-hidden="true" />
        )}
        {label}
      </button>
      {isSaving && (
        <div className="w-full min-w-0 sm:basis-full">
          <div
            className="h-1.5 overflow-hidden rounded-full bg-cream/10"
            role="progressbar"
            aria-label="Uploading keepsake to Our Memories"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={saveProgress ?? 0}
          >
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-300"
              style={{ width: `${Math.max(4, saveProgress ?? 0)}%` }}
            />
          </div>
          <p className="mt-1.5 text-center text-[0.66rem] font-medium text-cream/50 sm:text-left">
            Uploading your photos and finished keepsake — keep this tab open for a moment.
          </p>
        </div>
      )}
    </>
  );
}

export default function CameraStage({
  mode,
  camera,
  isReview,
  activeStripPhotos,
  activeSinglePhoto,
  frameId,
  filterId,
  footer,
  retakeTarget,
  countdown,
  isCapturing,
  shotProgress,
  flashKey,
  heartsKey,
  isDownloading,
  isSaving,
  saveProgress,
  saved,
  cloudReady,
  onCapture,
  onCancelRun,
  onRetakeOne,
  onCancelRetake,
  onRetakeAll,
  onTakeAnotherStrip,
  onRetakeSingle,
  onTakeAnotherSingle,
  onDownload,
  onSave,
}: CameraStageProps) {
  const isError = ERROR_STATUSES.includes(camera.status);
  const isBusy = isCapturing || countdown !== null;
  const liveFilter = FILTER_MAP[filterId].cssFilter;

  /* ----------------------------- Review: strip ---------------------------- */
  if (isReview && mode === "strip" && activeStripPhotos.length === 4) {
    const createdAt = activeStripPhotos[0].createdAt;
    return (
      <div className="stage-shell p-3 sm:p-5 lg:p-6">
        <div className="relative z-10 rounded-[1.35rem] border border-gold/15 bg-[#071f18]/45 p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold-soft">
                <Sparkles size={12} aria-hidden="true" />
                Your strip is ready
              </span>
              <span className="hidden font-script text-2xl text-cream/80 sm:inline">Oh, look at you two.</span>
            </div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-cream/40">
              Four little moments · one keepsake
            </p>
          </div>

          <div className="mt-5 grid items-start gap-6 md:grid-cols-[minmax(0,236px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,252px)_minmax(0,1fr)]">
            {/* Full strip preview */}
            <div className="mx-auto w-full max-w-[204px] sm:max-w-[228px] md:max-w-none">
              <div className="relative">
                <div
                  className="absolute -inset-2 rounded-[1.5rem] bg-[#020d0a]/60 blur-xl"
                  aria-hidden="true"
                />
                <FrameCanvas
                  kind="strip"
                  photos={activeStripPhotos.map((photo) => photo.dataUrl)}
                  frameId={frameId}
                  filterId={filterId}
                  footer={footer}
                  createdAt={createdAt}
                  scale={0.46}
                  eager
                  alt="Preview of your four-photo Christmas photo strip"
                  className="relative rounded-[0.9rem] shadow-[0_32px_60px_-26px_rgba(0,0,0,0.95)] ring-1 ring-gold/25"
                />
              </div>
            </div>

            {/* Individual shots with retake controls */}
            <div className="min-w-0">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h3 className="font-serif text-2xl font-semibold leading-none text-cream sm:text-[1.7rem]">
                    Four little moments
                  </h3>
                  <p className="mt-1.5 text-xs text-cream/50">Not feeling one? Retake just that shot.</p>
                </div>
                <span className="hidden shrink-0 rounded-full border border-cream/10 bg-cream/[0.04] px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-cream/45 lg:inline">
                  01 — 04
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {activeStripPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="rounded-[1.05rem] border border-gold/18 bg-white/[0.045] p-1.5 transition-colors duration-300 hover:border-gold/40"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[0.75rem] bg-black/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.dataUrl}
                        alt={`Snapshot ${index + 1} from your strip`}
                        className="h-full w-full object-cover"
                        style={{ filter: liveFilter === "none" ? undefined : liveFilter }}
                        draggable={false}
                      />
                      <span className="absolute left-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-cream/20 bg-[#061b15]/70 px-1.5 text-[0.62rem] font-bold text-cream backdrop-blur-sm">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRetakeOne(index)}
                      disabled={isDownloading || isSaving}
                      className="mt-1.5 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[0.7rem] font-bold text-gold-soft/90 transition-colors hover:bg-gold/10 hover:text-gold disabled:opacity-50"
                    >
                      <RotateCcw size={12} aria-hidden="true" />
                      Retake photo {index + 1}
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-4 flex items-start gap-2 rounded-xl border border-cream/8 bg-cream/[0.035] px-3 py-2.5 text-[0.72rem] leading-relaxed text-cream/55">
                <Info size={14} className="mt-0.5 shrink-0 text-gold/80" aria-hidden="true" />
                Change the frame, filter or footer on the right — your strip updates instantly.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-2.5 border-t border-gold/12 pt-5 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onDownload}
              disabled={isDownloading}
              className="btn btn-gold w-full px-6 sm:w-auto"
            >
              {isDownloading ? (
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <Download size={18} aria-hidden="true" />
              )}
              {isDownloading ? "Painting your PNG…" : "Download strip PNG"}
            </button>
            <SaveMemoryButton
              onSave={onSave}
              isSaving={isSaving}
              saveProgress={saveProgress}
              saved={saved}
              cloudReady={cloudReady}
              disabled={isDownloading}
            />
            <StageButton onClick={onRetakeAll} disabled={isDownloading || isSaving} className="w-full sm:w-auto">
              <RefreshCw size={15} aria-hidden="true" />
              Retake all
            </StageButton>
            <StageButton onClick={onTakeAnotherStrip} disabled={isDownloading || isSaving} className="w-full sm:w-auto">
              <Plus size={16} aria-hidden="true" />
              Take another strip
            </StageButton>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------- Review: single --------------------------- */
  if (isReview && mode === "single" && activeSinglePhoto) {
    return (
      <div className="stage-shell p-3 sm:p-5 lg:p-6">
        <div className="relative z-10 rounded-[1.35rem] border border-gold/15 bg-[#071f18]/45 p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold-soft">
              <Sparkles size={12} aria-hidden="true" />
              Your photo is ready
            </span>
            <span className="font-script text-2xl text-cream/80">Oh, that&apos;s a good one.</span>
          </div>

          <div className="mt-5 flex justify-center">
            <div className="relative w-full max-w-[300px] sm:max-w-[360px]">
              <div className="absolute -inset-2 rounded-[1.6rem] bg-[#020d0a]/60 blur-xl" aria-hidden="true" />
              <FrameCanvas
                kind="single"
                photos={[activeSinglePhoto.dataUrl]}
                frameId={frameId}
                filterId={filterId}
                footer={footer}
                createdAt={activeSinglePhoto.createdAt}
                scale={0.62}
                eager
                alt="Preview of your framed Christmas polaroid"
                className="relative rounded-[1rem] shadow-[0_32px_60px_-26px_rgba(0,0,0,0.95)] ring-1 ring-gold/25"
              />
            </div>
          </div>

          <p className="mx-auto mt-5 flex max-w-md items-start justify-center gap-2 text-center text-[0.72rem] leading-relaxed text-cream/55">
            <Info size={14} className="mt-0.5 shrink-0 text-gold/80" aria-hidden="true" />
            Try on a different frame or filter on the right — this polaroid updates as you play.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 border-t border-gold/12 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
            <button
              type="button"
              onClick={onDownload}
              disabled={isDownloading}
              className="btn btn-gold w-full px-6 sm:w-auto"
            >
              {isDownloading ? (
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <Download size={18} aria-hidden="true" />
              )}
              {isDownloading ? "Painting your PNG…" : "Download photo PNG"}
            </button>
            <SaveMemoryButton
              onSave={onSave}
              isSaving={isSaving}
              saveProgress={saveProgress}
              saved={saved}
              cloudReady={cloudReady}
              disabled={isDownloading}
            />
            <StageButton onClick={onRetakeSingle} disabled={isDownloading || isSaving} className="w-full sm:w-auto">
              <RotateCcw size={15} aria-hidden="true" />
              Retake
            </StageButton>
            <StageButton onClick={onTakeAnotherSingle} disabled={isDownloading || isSaving} className="w-full sm:w-auto">
              <Plus size={16} aria-hidden="true" />
              Take another
            </StageButton>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------- Live view ------------------------------ */
  return (
    <div className="stage-shell p-3 sm:p-5 lg:p-6">
      <div className="camera-viewport">
        {/* Always mounted so the camera hook can attach the stream as soon as it's ready */}
        <video
          ref={camera.attachVideo}
          autoPlay
          playsInline
          muted
          aria-label="Live camera preview"
          className={cn(
            "transition-opacity duration-500",
            camera.status === "ready" ? "opacity-100" : "opacity-0",
          )}
          style={{
            transform: camera.isMirrored ? "scaleX(-1)" : undefined,
            filter: liveFilter === "none" ? undefined : liveFilter,
          }}
        />

        {/* Viewfinder corners */}
        {camera.status === "ready" && (
          <>
            <span className="camera-corner tl" aria-hidden="true" />
            <span className="camera-corner tr" aria-hidden="true" />
            <span className="camera-corner bl" aria-hidden="true" />
            <span className="camera-corner br" aria-hidden="true" />
          </>
        )}

        {/* Top bar */}
        {camera.status === "ready" && !isError && (
          <>
            <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-cream/12 bg-[#061b15]/65 px-3 py-1.5 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-cream/90 backdrop-blur-md">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full animate-blink",
                    isCapturing || countdown !== null ? "bg-gold" : "bg-[#f08080]",
                  )}
                  aria-hidden="true"
                />
                {retakeTarget
                  ? `Retaking ${retakeTarget.index + 1} of 4`
                  : mode === "strip"
                    ? "Live · 4-photo strip"
                    : "Live · single photo"}
              </span>
            </div>

            {camera.canSwitch && (
              <button
                type="button"
                onClick={() => void camera.switchCamera()}
                disabled={isBusy}
                className="icon-btn absolute right-4 top-4 z-10 border-cream/15 bg-[#061b15]/65 backdrop-blur-md disabled:opacity-40"
                aria-label="Switch camera"
                title="Switch between front and back cameras"
              >
                <SwitchCamera size={18} aria-hidden="true" />
              </button>
            )}

            {!isCapturing && countdown === null && !retakeTarget && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 hidden justify-center sm:flex">
                <span className="rounded-full border border-cream/10 bg-[#061b15]/55 px-3.5 py-1.5 text-[0.68rem] font-medium text-cream/75 backdrop-blur-md">
                  Find your light, get close, look cute.
                </span>
              </div>
            )}
          </>
        )}

        {/* Loading */}
        {(camera.status === "idle" || camera.status === "requesting") && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <span className="absolute inset-0 rounded-full border-2 border-gold/20" aria-hidden="true" />
              <span
                className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-gold"
                aria-hidden="true"
              />
              <Camera size={22} className="text-gold-soft" aria-hidden="true" />
            </div>
            <p className="mt-4 font-serif text-2xl font-medium text-cream sm:text-[1.7rem]">
              Waking up the camera…
            </p>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-cream/55">
              Your browser may ask for permission — say yes, and we&apos;ll be ready in a twinkle.
            </p>
          </div>
        )}

        {/* Permission / hardware errors */}
        {isError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0a261e]/94 px-5 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold-soft">
              <ErrorIcon status={camera.status} />
            </span>
            <h3 className="mt-4 font-serif text-2xl font-semibold leading-tight text-cream sm:text-[1.7rem]">
              {camera.error?.title ?? "The camera needs a little moment"}
            </h3>
            <p className="mt-2 max-w-md text-[0.82rem] leading-relaxed text-cream/65">
              {camera.error?.message ??
                "Something got in the way of the camera. Give it another try in a moment."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void camera.retry()}
                className="btn btn-gold btn-sm"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Try again
              </button>
              {retakeTarget && (
                <button type="button" onClick={onCancelRetake} className="btn btn-ghost-light btn-sm">
                  Back to my strip
                </button>
              )}
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[0.64rem] text-cream/40">
              <LockKeyhole size={11} aria-hidden="true" />
              Camera access stays between you and your browser.
            </p>
          </div>
        )}

        {/* Countdown */}
        {countdown !== null && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#061b15]/45 backdrop-blur-[1.5px]">
            <p className="font-script text-2xl leading-none text-gold-soft sm:text-3xl">
              {countdown === 1 ? "say cheese!" : countdown === 2 ? "get cozy…" : "find your light…"}
            </p>
            <div className="relative mt-1 flex h-40 w-40 items-center justify-center sm:h-52 sm:w-52">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,248,237,0.18)" strokeWidth="2.4" />
                <motion.circle
                  key={countdown}
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="#EAD6A8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.68, ease: "linear" }}
                />
              </svg>
              <motion.span
                key={`count-${countdown}`}
                initial={{ scale: 0.35, opacity: 0, y: 14 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="relative font-serif text-[7.5rem] font-semibold leading-none text-cream drop-shadow-[0_12px_30px_rgba(0,0,0,0.55)] sm:text-[9rem]"
              >
                {countdown}
              </motion.span>
            </div>
            {shotProgress && (
              <p className="mt-1 rounded-full border border-gold/25 bg-[#071f18]/60 px-3.5 py-1.5 text-[0.62rem] font-bold uppercase tracking-[0.22em] text-cream/85">
                Photo {shotProgress.current} of {shotProgress.total}
              </p>
            )}
          </div>
        )}

        {/* Flash */}
        {flashKey > 0 && (
          <motion.div
            key={`flash-${flashKey}`}
            className="pointer-events-none absolute inset-0 z-40 bg-white"
            initial={{ opacity: 0.92 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            aria-hidden="true"
          />
        )}

        {/* Hearts */}
        {heartsKey > 0 && <HeartBurst key={`hearts-${heartsKey}`} />}
      </div>

      {/* Controls */}
      <div className="relative z-10 mt-5 flex flex-col items-center gap-3 sm:mt-6">
        {isError ? (
          <p className="py-2 text-center text-xs text-cream/45">
            The camera is taking a little breather — try again above, or head to the gallery.
          </p>
        ) : isCapturing ? (
          <>
            <button type="button" onClick={onCancelRun} className="btn btn-ghost-light btn-sm min-w-[11.5rem]">
              <X size={15} aria-hidden="true" />
              Stop capturing
            </button>
            <p className="text-xs text-cream/55">
              {shotProgress
                ? `Photo ${shotProgress.current} of ${shotProgress.total} · keep smiling`
                : "Hold that pose…"}
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onCapture}
              disabled={camera.status !== "ready"}
              className="shutter-btn"
              aria-label={
                retakeTarget
                  ? `Retake photo ${retakeTarget.index + 1}`
                  : mode === "strip"
                    ? "Start the four-photo strip"
                    : "Take a photo"
              }
            >
              <Camera size={26} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <div className="text-center">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-gold-soft">
                {retakeTarget
                  ? `Retake photo ${retakeTarget.index + 1}`
                  : mode === "strip"
                    ? "Start 4-Photo Strip"
                    : "Take Photo"}
              </p>
              <p className="mt-1 text-xs text-cream/50">
                {camera.status === "ready"
                  ? retakeTarget
                    ? "A fresh 3·2·1 countdown, then it swaps right in."
                    : mode === "strip"
                      ? "Four poses, three seconds of warning each."
                      : "One perfect frame, coming right up."
                  : "Waiting for the camera…"}
              </p>
            </div>
            {retakeTarget && (
              <button
                type="button"
                onClick={onCancelRetake}
                className="text-xs font-semibold text-cream/55 underline decoration-gold/40 underline-offset-4 transition-colors hover:text-gold-soft"
              >
                Back to my strip
              </button>
            )}
            {!retakeTarget && mode === "strip" && activeStripPhotos.length > 0 && activeStripPhotos.length < 4 && (
              <div className="flex items-center gap-2.5 rounded-full border border-gold/15 bg-cream/[0.04] px-3.5 py-2 text-xs text-cream/65">
                <span className="flex gap-1.5" aria-hidden="true">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <span
                      key={index}
                      className={cn(
                        "h-1.5 w-5 rounded-full",
                        index < activeStripPhotos.length ? "bg-gold" : "bg-cream/15",
                      )}
                    />
                  ))}
                </span>
                {activeStripPhotos.length} of 4 snapped
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
