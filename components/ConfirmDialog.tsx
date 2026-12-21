"use client";

import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  note?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Yes, delete it",
  cancelLabel = "Keep it",
  note = "This only removes it from this browser tab.",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useLockBodyScroll(open);
  useEscapeKey(open, onCancel);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop !z-[110]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancel();
          }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="paper-card relative w-full max-w-[26rem] rounded-[1.8rem] px-6 pb-7 pt-8 text-center sm:px-8"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-berry/25 bg-berry/10 text-berry">
              <Trash2 size={22} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <h2
              id="confirm-title"
              className="mt-4 font-serif text-[1.75rem] font-semibold leading-tight text-[#123c2f]"
            >
              {title}
            </h2>
            <p id="confirm-message" className="mx-auto mt-2.5 max-w-xs text-sm leading-relaxed text-[#234a3d]/75">
              {message}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 min-[380px]:flex-row min-[380px]:justify-center">
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-outline-green btn-sm min-w-[7.5rem]"
                autoFocus
              >
                {cancelLabel}
              </button>
              <button type="button" onClick={onConfirm} className="btn btn-primary btn-sm min-w-[7.5rem]">
                <Trash2 size={14} aria-hidden="true" />
                {confirmLabel}
              </button>
            </div>
            <p className="mt-4 text-[0.64rem] font-medium text-forest/45">{note}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
