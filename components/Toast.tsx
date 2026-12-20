"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck } from "lucide-react";

export interface ToastMessage {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface ToastProps {
  toast: ToastMessage | null;
}

export default function Toast({ toast }: ToastProps) {
  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-5 z-[120] flex justify-center sm:bottom-7"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-w-md items-center gap-2.5 rounded-full border border-gold/35 bg-[#0d2f25]/95 px-4 py-3 text-sm font-semibold text-cream shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            {toast.tone === "success" ? (
              <CircleCheck size={18} className="shrink-0 text-gold-soft" aria-hidden="true" />
            ) : (
              <CircleAlert size={18} className="shrink-0 text-[#f0a3a3]" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
