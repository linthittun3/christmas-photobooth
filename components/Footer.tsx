import { Heart, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="relative z-10 mt-auto border-t border-gold/10">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-2.5 px-5 py-6 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <p className="flex items-center gap-2 text-xs font-medium text-cream/55">
          <Heart size={12} className="fill-berry text-berry" aria-hidden="true" />
          Made with love, just for two.
        </p>
        <p className="flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold/50">
          <ShieldCheck size={13} aria-hidden="true" />
          Photos stay on your device · Merry &amp; bright
        </p>
      </div>
    </footer>
  );
}
