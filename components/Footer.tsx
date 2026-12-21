import { Heart, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="relative z-10 mt-auto border-t border-gold/10">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center gap-2.5 px-5 py-6 text-center lg:px-8">
        <div className="flex w-full flex-col items-center justify-between gap-2.5 sm:flex-row sm:text-left">
          <p className="flex items-center gap-2 text-xs font-medium text-cream/55">
            <Heart size={12} className="fill-berry text-berry" aria-hidden="true" />
            Made with love, just for two.
          </p>
          <p className="flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold/50">
            <ShieldCheck size={13} aria-hidden="true" />
            Private by design · Merry &amp; bright
          </p>
        </div>
        <p className="text-[0.68rem] font-medium tracking-[0.08em] text-cream/45">
          Crafted with <span aria-hidden="true">❤️</span>
          <span className="sr-only">love</span> by mika
        </p>
      </div>
    </footer>
  );
}
