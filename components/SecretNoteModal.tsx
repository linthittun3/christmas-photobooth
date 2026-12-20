"use client";

import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, X } from "lucide-react";
import HollyMark from "./HollyMark";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";

interface SecretNoteModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SecretNoteModal({ open, onClose }: SecretNoteModalProps) {
  useLockBodyScroll(open);
  useEscapeKey(open, onClose);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="secret-note-title"
            initial={{ opacity: 0, y: 26, scale: 0.94, rotate: -1.2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, y: 18, scale: 0.95, rotate: 0.8 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative w-full max-w-[30rem] rounded-[2rem] px-6 pb-8 pt-12 text-center sm:px-10 sm:pb-10 sm:pt-14"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-forest/10 bg-white/70 text-forest/70 transition-colors hover:bg-forest hover:text-cream"
              aria-label="Close the secret note"
              autoFocus
            >
              <X size={18} aria-hidden="true" />
            </button>

            {/* Wax-seal style holly */}
            <div className="absolute left-1/2 top-0 flex h-[4.6rem] w-[4.6rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gold/70 bg-[#143b2f] shadow-[0_16px_30px_-12px_rgba(0,0,0,0.65)]">
              <div className="flex h-[3.6rem] w-[3.6rem] items-center justify-center rounded-full border border-dashed border-gold/45">
                <HollyMark className="h-9 w-9" />
              </div>
            </div>

            <p className="eyebrow eyebrow-dark justify-center">
              <span className="h-px w-5 bg-berry/50" aria-hidden="true" />
              A little note, just for you
              <span className="h-px w-5 bg-berry/50" aria-hidden="true" />
            </p>

            <p className="mt-4 font-script text-3xl leading-none text-berry">My favorite gift</p>
            <h2
              id="secret-note-title"
              className="mt-1.5 font-serif text-[2.15rem] font-semibold leading-[1.05] tracking-tight text-[#123c2f] sm:text-[2.6rem]"
            >
              is doing life with you.
            </h2>

            <div className="mx-auto mt-5 flex items-center justify-center gap-2 text-gold" aria-hidden="true">
              <span className="h-px w-12 bg-gold/60" />
              <Heart size={13} className="fill-berry text-berry" />
              <span className="h-px w-12 bg-gold/60" />
            </div>

            <p className="mx-auto mt-5 max-w-sm text-[0.94rem] leading-relaxed text-[#234a3d]/85">
              Of all the gifts under the tree, you are still my favorite one. Thank you for
              filling ordinary days with warmth, laughter, and a little extra magic.
            </p>
            <p className="mx-auto mt-3 max-w-sm text-[0.94rem] leading-relaxed text-[#234a3d]/85">
              Here&apos;s to mistletoe kisses, midnight cocoa, and a thousand more Christmases
              together.
            </p>

            <p className="mt-6 font-script text-[1.9rem] leading-none text-berry">Always yours ♡</p>
            <p className="mt-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-forest/45">
              P.S. You still owe me a dance by the tree.
            </p>

            <button type="button" onClick={onClose} className="btn btn-primary btn-sm mt-7">
              Keep this little note
              <Heart size={14} className="fill-cream/80" aria-hidden="true" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
