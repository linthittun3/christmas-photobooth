"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Heart,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import HollyMark from "./HollyMark";
import type { AuthStatus } from "@/hooks/useAuth";

interface LoginViewProps {
  status: AuthStatus;
  message: string | null;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onGoHome: () => void;
}

function SetupNotice({ onGoHome }: { onGoHome: () => void }) {
  return (
    <div className="relative mx-auto mt-10 max-w-2xl overflow-hidden rounded-[2rem] border border-gold/20 bg-cream/[0.045] px-6 py-12 text-center backdrop-blur-sm sm:px-12">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/35 bg-gold/10 text-gold-soft">
        <KeyRound size={22} aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-serif text-[2rem] font-semibold leading-tight text-cream">
        One tiny setup step{" "}
        <span className="font-script text-[1.1em] font-normal italic text-gold-soft">
          before your memories go to the cloud.
        </span>
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-cream/60">
        This build doesn’t have Supabase keys yet, so everything still works locally on this
        device. Add your project URL and anon key, then rebuild to switch the gallery on:
      </p>
      <pre className="mx-auto mt-5 max-w-lg overflow-x-auto rounded-2xl border border-gold/20 bg-[#061b15]/70 p-4 text-left text-[0.72rem] leading-relaxed text-gold-soft">
{`NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_OR_PUBLISHABLE_KEY`}
      </pre>
      <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-cream/45">
        Run <span className="font-semibold text-cream/70">supabase/schema.sql</span> in the
        Supabase SQL editor first, then follow the README for the two allowlisted accounts.
      </p>
      <button type="button" onClick={onGoHome} className="btn btn-gold btn-sm mt-6">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to the booth
      </button>
    </div>
  );
}

export default function LoginView({ status, message, onSignIn, onGoHome }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (!email.trim() || !password) {
      setError("Add your email and password to open the gallery.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSignIn(email, password);
      if (result.error) setError(result.error);
      else setPassword("");
    } catch (signInError) {
      console.error("Sign-in failed:", signInError);
      setError("We couldn’t sign you in just now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error ?? message;

  return (
    <div className="relative mx-auto w-full max-w-[1320px] px-4 pb-20 pt-7 sm:px-6 lg:px-8 lg:pt-10">
      {/* Header */}
      <div>
        <p className="eyebrow eyebrow-light">
          <Sparkles size={13} className="text-gold" aria-hidden="true" />
          Our private gallery
        </p>
        <h1 className="mt-2 font-serif text-[2.35rem] font-semibold leading-[0.95] tracking-tight text-cream sm:text-[3rem]">
          Just the{" "}
          <span className="font-script text-[1.18em] font-normal italic text-gold-soft">two of us.</span>
        </h1>
      </div>

      {status === "unconfigured" ? (
        <SetupNotice onGoHome={onGoHome} />
      ) : (
        <div className="mt-8 grid max-w-4xl items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-10">
          {/* Intro */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <div className="relative mx-auto flex h-36 w-56 items-end justify-center sm:mx-0" aria-hidden="true">
              <div className="absolute bottom-2 h-20 w-44 rounded-full bg-black/30 blur-xl" />
              <div className="relative -mr-5 flex h-28 w-20 -rotate-[9deg] flex-col rounded-lg border border-gold/30 bg-[linear-gradient(150deg,#fffaf2,#f3e3cb)] p-2 shadow-[0_20px_34px_-16px_rgba(0,0,0,0.8)]">
                <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[linear-gradient(140deg,#2d6b54,#123c2f)]">
                  <Sparkles size={20} className="text-gold-soft" />
                </div>
                <span className="mt-1.5 block h-1 w-8 self-center rounded-full bg-forest/15" />
              </div>
              <div className="relative z-10 flex h-32 w-20 rotate-[3deg] flex-col rounded-lg border border-gold/35 bg-[linear-gradient(150deg,#fffaf2,#f6e7d1)] p-2 shadow-[0_24px_40px_-16px_rgba(0,0,0,0.85)]">
                <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[radial-gradient(circle_at_32%_28%,#d26a66,#b94b4b_52%,#843030)]">
                  <Heart size={22} className="fill-cream text-cream" />
                </div>
                <span className="mt-1.5 block h-1 w-10 self-center rounded-full bg-berry/25" />
              </div>
              <div className="relative -ml-5 flex h-28 w-20 rotate-[10deg] flex-col rounded-lg border border-gold/30 bg-[linear-gradient(150deg,#fffaf2,#f3e3cb)] p-2 shadow-[0_20px_34px_-16px_rgba(0,0,0,0.8)]">
                <div className="flex flex-1 items-center justify-center rounded-[3px] bg-[linear-gradient(140deg,#f8d9d5,#f4b6c2)]">
                  <Heart size={18} className="fill-berry text-berry" />
                </div>
                <span className="mt-1.5 block h-1 w-8 self-center rounded-full bg-forest/15" />
              </div>
            </div>

            <h2 className="mt-7 font-serif text-[2rem] font-semibold leading-[1.02] text-cream sm:text-[2.35rem]">
              Welcome back to{" "}
              <span className="font-script text-[1.1em] font-normal italic text-gold-soft">
                our little Christmas.
              </span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-cream/60">
              Sign in with your shared couple account to save keepsakes to Our Memories and
              revisit them from any phone, laptop or browser.
            </p>

            <ul className="mt-6 space-y-3 text-[0.82rem] text-cream/70">
              <li className="flex items-start gap-2.5">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-gold-soft" aria-hidden="true" />
                A private storage bucket — links expire after an hour and are only made for the two of you.
              </li>
              <li className="flex items-start gap-2.5">
                <LockKeyhole size={16} className="mt-0.5 shrink-0 text-gold-soft" aria-hidden="true" />
                Only the two allowlisted accounts can ever read, save or delete a memory.
              </li>
              <li className="flex items-start gap-2.5">
                <Heart size={16} className="mt-0.5 shrink-0 text-gold-soft" aria-hidden="true" />
                You’re never forced to upload — saving is always a button you choose to press.
              </li>
            </ul>

            <p className="mt-6 font-script text-2xl text-gold-soft/70">
              a little sign-in, then all our moments.
            </p>
          </motion.div>

          {/* Form card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card w-full rounded-[1.9rem] p-6 sm:p-8"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-forest/5">
                  <HollyMark className="h-7 w-7" />
                </span>
                <div>
                  <p className="text-[0.6rem] font-bold uppercase tracking-[0.22em] text-berry/75">
                    Private entrance
                  </p>
                  <h2 className="font-serif text-[1.65rem] font-semibold leading-tight text-[#123c2f]">
                    Sign in to Our Memories
                  </h2>
                </div>
              </div>

              {status === "loading" && !submitting && (
                <p className="mt-5 flex items-center gap-2 rounded-2xl border border-forest/10 bg-forest/[0.04] px-3.5 py-2.5 text-[0.72rem] font-semibold text-forest/65">
                  <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                  Checking your saved session…
                </p>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.16em] text-forest/60"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-forest/40"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      disabled={submitting}
                      className="input-field !pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.16em] text-forest/60"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-forest/40"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Your secret password"
                      disabled={submitting}
                      className="input-field !pl-10 !pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-forest/50 transition-colors hover:bg-berry/10 hover:text-berry"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff size={15} aria-hidden="true" />
                      ) : (
                        <Eye size={15} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {displayError && (
                  <p
                    role="alert"
                    className="rounded-2xl border border-berry/30 bg-berry/[0.08] px-3.5 py-3 text-[0.76rem] font-semibold leading-relaxed text-[#7a2f2f]"
                  >
                    {displayError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary w-full !py-3.5"
                >
                  {submitting ? (
                    <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Heart size={17} aria-hidden="true" />
                  )}
                  {submitting ? "Opening the gallery…" : "Sign in"}
                </button>
              </form>

              <div className="mt-5 flex items-start gap-2 rounded-2xl border border-gold/50 bg-gold/[0.1] px-3.5 py-3 text-[0.72rem] leading-relaxed text-[#123c2f]/80">
                <ShieldCheck size={15} className="mt-0.5 shrink-0 text-berry" aria-hidden="true" />
                <span>
                  The booth is private to the two of you. Your session stays signed in on this
                  device until you sign out.
                </span>
              </div>

              <button
                type="button"
                onClick={onGoHome}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 text-xs font-semibold text-forest/55 transition-colors hover:text-berry"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Back to the booth without signing in
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
