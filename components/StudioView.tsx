"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Check,
  Images,
  Palette,
  PencilLine,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import CameraStage, { type RetakeTarget } from "./CameraStage";
import { FILTERS } from "@/lib/filters";
import { FRAMES } from "@/lib/frames";
import { MAX_FOOTER_LENGTH, type FilterId, type FrameId, type Photo, type ShootMode } from "@/lib/types";
import type { UseCameraResult } from "@/hooks/useCamera";
import { cn } from "@/lib/utils";

export interface ShotProgress {
  current: number;
  total: number;
}

interface StudioViewProps {
  mode: ShootMode;
  onModeChange: (mode: ShootMode) => void;
  frameId: FrameId;
  onFrameChange: (frameId: FrameId) => void;
  filterId: FilterId;
  onFilterChange: (filterId: FilterId) => void;
  footer: string;
  onFooterChange: (value: string) => void;
  onFooterReset: () => void;
  camera: UseCameraResult;
  isReview: boolean;
  activeStripPhotos: Photo[];
  activeSinglePhoto: Photo | null;
  retakeTarget: RetakeTarget | null;
  countdown: number | null;
  isCapturing: boolean;
  shotProgress: ShotProgress | null;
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

function SectionTitle({
  icon: Icon,
  step,
  title,
  hint,
}: {
  icon: typeof Camera;
  step: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-forest/12 bg-white/70 text-forest">
        <Icon size={15} strokeWidth={2} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-berry/75">Step {step}</p>
        <h3 className="font-serif text-[1.3rem] font-semibold leading-tight text-[#123c2f]">{title}</h3>
      </div>
      {hint && <span className="ml-auto hidden text-[0.68rem] font-medium text-forest/45 sm:block">{hint}</span>}
    </div>
  );
}

export default function StudioView({
  mode,
  onModeChange,
  frameId,
  onFrameChange,
  filterId,
  onFilterChange,
  footer,
  onFooterChange,
  onFooterReset,
  camera,
  isReview,
  activeStripPhotos,
  activeSinglePhoto,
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
}: StudioViewProps) {
  const settingsLocked = isCapturing || isDownloading || isSaving;
  const footerLength = footer.length;
  const isDefaultFooter = footer === "OUR LITTLE CHRISTMAS MOMENT ♡";

  return (
    <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pb-20 lg:pt-7">
      {/* Intro row */}
      <div className="mb-5 flex flex-col gap-2.5 sm:mb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <p className="eyebrow eyebrow-light">
            <Sparkles size={13} className="text-gold" aria-hidden="true" />
            The photobooth
          </p>
          <h1 className="mt-1.5 font-serif text-[2.1rem] font-semibold leading-[0.95] tracking-tight text-cream sm:text-[2.75rem]">
            Strike a pose,{" "}
            <span className="font-script text-[1.18em] font-normal italic text-gold-soft">you two.</span>
          </h1>
        </div>
        <div className="flex flex-col gap-2 lg:items-end lg:pb-1.5 lg:text-right">
          <p className="max-w-xl text-sm leading-relaxed text-cream/60">
            Pick a single polaroid or a four-photo strip, then dress it up in frames, filters and your
            own little caption.
          </p>
          <div className="hidden w-fit shrink-0 items-center gap-2 rounded-full border border-gold/20 bg-cream/[0.04] px-3.5 py-1.5 text-[0.66rem] font-semibold text-cream/60 backdrop-blur-sm md:inline-flex">
            <ShieldCheck size={13} className="text-gold-soft" aria-hidden="true" />
            Private by default — saving to Our Memories is your choice
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.82fr)] xl:gap-8">
        {/* Left: camera stage */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0"
        >
          <CameraStage
            mode={mode}
            camera={camera}
            isReview={isReview}
            activeStripPhotos={activeStripPhotos}
            activeSinglePhoto={activeSinglePhoto}
            frameId={frameId}
            filterId={filterId}
            footer={footer}
            retakeTarget={retakeTarget}
            countdown={countdown}
            isCapturing={isCapturing}
            shotProgress={shotProgress}
            flashKey={flashKey}
            heartsKey={heartsKey}
            isDownloading={isDownloading}
            isSaving={isSaving}
            saveProgress={saveProgress}
            saved={saved}
            cloudReady={cloudReady}
            onCapture={onCapture}
            onCancelRun={onCancelRun}
            onRetakeOne={onRetakeOne}
            onCancelRetake={onCancelRetake}
            onRetakeAll={onRetakeAll}
            onTakeAnotherStrip={onTakeAnotherStrip}
            onRetakeSingle={onRetakeSingle}
            onTakeAnotherSingle={onTakeAnotherSingle}
            onDownload={onDownload}
            onSave={onSave}
          />

          {/* Little reassurance strip under the stage */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2 text-center text-[0.7rem] font-medium text-cream/45 sm:justify-between sm:text-left">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-gold-soft/75" aria-hidden="true" />
              Photos stay on this device until you press “Save to Our Memories.” Leaving the booth switches the camera off.
            </span>
            <span className="hidden font-script text-lg leading-none text-gold-soft/65 sm:inline">
              made with love, just for two
            </span>
          </div>
        </motion.div>

        {/* Right: settings */}
        <motion.aside
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="paper-card min-w-0 rounded-[1.9rem] p-4 sm:p-6 lg:sticky lg:top-[88px]"
          aria-label="Photobooth settings"
        >
          <div className="relative z-10 space-y-6">
            {/* Mode */}
            <section>
              <SectionTitle icon={Camera} step="01" title="Choose your moment" />
              <div className="segmented mt-3.5" role="group" aria-label="Photo mode">
                <button
                  type="button"
                  data-active={mode === "single"}
                  aria-pressed={mode === "single"}
                  disabled={settingsLocked || Boolean(retakeTarget)}
                  onClick={() => onModeChange("single")}
                >
                  <Camera size={16} aria-hidden="true" />
                  Single photo
                </button>
                <button
                  type="button"
                  data-active={mode === "strip"}
                  aria-pressed={mode === "strip"}
                  disabled={settingsLocked || Boolean(retakeTarget)}
                  onClick={() => onModeChange("strip")}
                >
                  <Images size={16} aria-hidden="true" />
                  4-photo strip
                </button>
              </div>
              <AnimatePresence initial={false} mode="wait">
                <motion.p
                  key={mode}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                  className="mt-2.5 text-[0.74rem] leading-relaxed text-forest/60"
                >
                  {mode === "single"
                    ? "One big, beautiful polaroid — perfect for a favorite moment."
                    : "Four snaps in a row, printed together on one long keepsake strip."}
                </motion.p>
              </AnimatePresence>
            </section>

            <div className="dotted-rule opacity-60" aria-hidden="true" />

            {/* Frames */}
            <section>
              <SectionTitle icon={Sparkles} step="02" title="Pick a frame" />
              <div className="mt-3.5 grid grid-cols-2 gap-2">
                {FRAMES.map((frame) => {
                  const active = frame.id === frameId;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      className="frame-tile"
                      data-active={active}
                      aria-pressed={active}
                      disabled={settingsLocked}
                      onClick={() => onFrameChange(frame.id)}
                      title={frame.tagline}
                    >
                      <span className={cn("frame-thumb", `frame-thumb--${frame.id}`)} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.74rem] font-bold leading-tight text-[#123c2f]">
                          {frame.name}
                        </span>
                        <span className="mt-0.5 hidden text-[0.6rem] leading-snug text-forest/50 sm:block">
                          {frame.tagline}
                        </span>
                      </span>
                      {active && (
                        <span
                          className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-berry text-cream"
                          aria-hidden="true"
                        >
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
                {/* A tiny handwritten nudge fills the sixth cell */}
                <div className="hidden flex-col items-center justify-center rounded-[1rem] border border-dashed border-gold/50 bg-gold/[0.07] px-2 py-2 text-center sm:flex">
                  <span className="font-script text-[1.15rem] leading-none text-berry/85">so pretty!</span>
                  <span className="mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-forest/45">
                    five festive looks
                  </span>
                </div>
              </div>
            </section>

            <div className="dotted-rule opacity-60" aria-hidden="true" />

            {/* Filters */}
            <section>
              <SectionTitle icon={Palette} step="03" title="Choose a filter" />
              <div className="mt-3.5 flex flex-wrap gap-2" role="group" aria-label="Photo filter">
                {FILTERS.map((filter) => {
                  const active = filter.id === filterId;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      className="filter-pill"
                      data-active={active}
                      aria-pressed={active}
                      disabled={settingsLocked}
                      onClick={() => onFilterChange(filter.id)}
                      title={filter.description}
                    >
                      <span
                        className="filter-swatch"
                        style={{ backgroundImage: filter.swatch }}
                        aria-hidden="true"
                      />
                      {filter.name}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[0.74rem] leading-relaxed text-forest/60">
                {FILTERS.find((filter) => filter.id === filterId)?.description}. Filters are applied when
                your keepsake is painted, so you can always try another.
              </p>
            </section>

            <div className="dotted-rule opacity-60" aria-hidden="true" />

            {/* Footer */}
            <section>
              <SectionTitle icon={PencilLine} step="04" title="Your little caption" />
              <div className="relative mt-3.5">
                <label htmlFor="footer-caption" className="sr-only">
                  Caption printed on your keepsake
                </label>
                <input
                  id="footer-caption"
                  type="text"
                  value={footer}
                  maxLength={MAX_FOOTER_LENGTH}
                  disabled={settingsLocked}
                  onChange={(event) => onFooterChange(event.target.value)}
                  placeholder="OUR LITTLE CHRISTMAS MOMENT ♡"
                  className="input-field font-semibold tracking-[0.06em]"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={onFooterReset}
                  disabled={settingsLocked || isDefaultFooter}
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-forest/55 transition-colors hover:bg-berry/10 hover:text-berry disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-forest/55"
                  aria-label="Reset caption to the default"
                  title="Reset to default caption"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[0.68rem] text-forest/50">
                <span>
                  {footer.trim()
                    ? "Printed along the bottom of your keepsake."
                    : "Leave it blank and we’ll use the default."}
                </span>
                <span
                  className={cn(
                    "shrink-0 font-bold tabular-nums",
                    footerLength >= MAX_FOOTER_LENGTH ? "text-berry" : "text-forest/45",
                  )}
                  aria-label={`${footerLength} of ${MAX_FOOTER_LENGTH} characters`}
                >
                  {footerLength}/{MAX_FOOTER_LENGTH}
                </span>
              </div>
            </section>

            {/* Review status note */}
            <AnimatePresence initial={false}>
              {isReview && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-start gap-2 rounded-2xl border border-gold/45 bg-gold/[0.12] px-3.5 py-3 text-[0.74rem] font-medium leading-relaxed text-[#123c2f]"
                >
                  <Sparkles size={15} className="mt-0.5 shrink-0 text-berry" aria-hidden="true" />
                  Your keepsake is ready! Any frame, filter or caption change you make here updates it
                  straight away. The camera is resting until you retake or start a new one.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
