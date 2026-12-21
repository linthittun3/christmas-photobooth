"use client";

import {
  Camera,
  Gift,
  Images,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Music,
  Music2,
} from "lucide-react";
import HollyMark from "./HollyMark";
import type { ChristmasMusicControls } from "@/hooks/useChristmasMusic";
import type { AuthStatus } from "@/hooks/useAuth";
import type { View } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HeaderProps {
  view: View;
  galleryCount: number;
  music: ChristmasMusicControls;
  authStatus: AuthStatus;
  email: string | null;
  onNavigate: (view: View) => void;
  onOpenGift: () => void;
  onSignOut: () => void;
}

export default function Header({
  view,
  galleryCount,
  music,
  authStatus,
  email,
  onNavigate,
  onOpenGift,
  onSignOut,
}: HeaderProps) {
  const isMember = authStatus === "member";

  return (
    <header className="site-header">
      <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate("home")}
          className="group flex shrink-0 items-center gap-2 rounded-full py-1.5 pr-1 text-left sm:gap-2.5"
          aria-label="Christmas Together — back to the welcome page"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/45 bg-forest/70 shadow-[0_8px_22px_-10px_rgba(214,181,109,0.65)] transition-colors duration-300 group-hover:border-gold/80 sm:h-10 sm:w-10">
            <HollyMark className="h-6 w-6 sm:h-7 sm:w-7" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-script text-[1.35rem] leading-none text-cream transition-colors duration-300 group-hover:text-gold-soft sm:text-[1.6rem]">
              Together
            </span>
            <span className="mt-0.5 hidden text-[0.5rem] font-bold uppercase tracking-[0.3em] text-gold/80 sm:block">
              Christmas photobooth
            </span>
          </span>
        </button>

        <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Main navigation">
          <button
            type="button"
            className="nav-pill"
            data-active={view === "studio"}
            aria-current={view === "studio" ? "page" : undefined}
            onClick={() => onNavigate("studio")}
            title="The Photobooth"
          >
            <Camera size={16} strokeWidth={2.2} aria-hidden="true" />
            <span className="hidden md:inline">The Booth</span>
            <span className="sr-only md:hidden">The Booth</span>
          </button>

          <button
            type="button"
            className="nav-pill"
            data-active={view === "gallery" || view === "login"}
            aria-current={view === "gallery" ? "page" : undefined}
            onClick={() => onNavigate("gallery")}
            title={isMember ? "Our Christmas Gallery" : "Sign in to Our Memories"}
          >
            <Images size={16} strokeWidth={2.2} aria-hidden="true" />
            <span className="hidden md:inline">Gallery</span>
            <span className="sr-only md:hidden">Gallery</span>
            {galleryCount > 0 && isMember && (
              <span
                className={cn(
                  "inline-flex min-w-[1.15rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold leading-none",
                  view === "gallery"
                    ? "bg-berry text-cream"
                    : "bg-gold/20 text-gold-soft",
                )}
                aria-label={`${galleryCount} ${galleryCount === 1 ? "photo" : "photos"} saved`}
              >
                {galleryCount > 99 ? "99+" : galleryCount}
              </span>
            )}
          </button>

          <span className="mx-0.5 hidden h-6 w-px bg-gold/20 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenGift}
            className="icon-btn relative"
            aria-label="Open your little surprise"
            title="A little surprise for you"
          >
            <Gift size={18} strokeWidth={2} aria-hidden="true" />
            <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-berry shadow-[0_0_8px_rgba(185,75,75,0.9)] animate-soft-pulse" />
          </button>

          <button
            type="button"
            onClick={music.toggle}
            className={cn(
              "inline-flex h-11 items-center justify-center gap-2 rounded-full border px-3 text-xs font-bold transition-all duration-300",
              music.isPlaying
                ? "border-gold/65 bg-gold/15 text-gold-soft shadow-[0_0_24px_-8px_rgba(214,181,109,0.75)]"
                : "border-gold/25 bg-cream/[0.06] text-cream hover:border-gold/55 hover:bg-cream/[0.12] hover:text-gold-soft",
            )}
            aria-label={music.isPlaying ? "Turn Christmas music off" : "Turn Christmas music on"}
            aria-pressed={music.isPlaying}
            title={music.isPlaying ? "Music on — Our Christmas Waltz" : "Play a little Christmas music"}
          >
            {music.isPlaying ? (
              <Music2 size={17} strokeWidth={2.1} aria-hidden="true" />
            ) : (
              <Music size={17} strokeWidth={2.1} aria-hidden="true" />
            )}
            {music.isPlaying ? (
              <span className="music-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            ) : (
              <span className="hidden text-[0.65rem] uppercase tracking-[0.16em] lg:inline">Music</span>
            )}
            <span className="sr-only">{music.isPlaying ? "Music is playing" : "Music is off"}</span>
          </button>

          {authStatus === "member" && (
            <button
              type="button"
              onClick={onSignOut}
              className="nav-pill"
              aria-label={`Sign out${email ? ` of ${email}` : ""}`}
              title={`Signed in${email ? ` as ${email}` : ""} — sign out`}
            >
              <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className="hidden lg:inline">Sign out</span>
            </button>
          )}

          {(authStatus === "signedOut" || authStatus === "unauthorized") && (
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="nav-pill"
              aria-label="Sign in to Our Memories"
              title="Sign in to Our Memories"
            >
              <LockKeyhole size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className="hidden lg:inline">Sign in</span>
            </button>
          )}

          {authStatus === "loading" && (
            <span
              className="inline-flex h-11 w-11 items-center justify-center text-cream/50"
              aria-label="Checking your session"
              title="Checking your session…"
            >
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
