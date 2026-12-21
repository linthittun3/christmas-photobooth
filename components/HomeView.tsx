"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Download,
  Heart,
  Images,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import HeroArt from "./HeroArt";

interface HomeViewProps {
  galleryCount: number;
  onStart: () => void;
  onGallery: () => void;
  onOpenGift: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.06 } },
};

const rise = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const STEPS = [
  {
    number: "01",
    title: "Snap something sweet",
    description:
      "Take one polaroid or a classic four-photo strip, with a gentle 3·2·1 countdown before every shot.",
    icon: Camera,
  },
  {
    number: "02",
    title: "Dress it in Christmas",
    description:
      "Choose from five illustrated frames and five dreamy film filters, then add your own little footer note.",
    icon: Sparkles,
  },
  {
    number: "03",
    title: "Keep it forever",
    description:
      "Download crisp, high-resolution PNG keepsakes straight to your device — or save them to Our Memories to revisit together on any device.",
    icon: Download,
  },
];

export default function HomeView({ galleryCount, onStart, onGallery, onOpenGift }: HomeViewProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative overflow-hidden">
      {/* Soft decorative glow behind the hero */}
      <div
        className="pointer-events-none absolute -right-40 top-[-12rem] h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(214,181,109,0.16)_0%,transparent_68%)] blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-52 top-[28rem] h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgba(185,75,75,0.13)_0%,transparent_68%)] blur-2xl"
        aria-hidden="true"
      />

      <section className="relative mx-auto flex min-h-[calc(100svh-68px)] w-full max-w-[1320px] items-center px-5 pb-14 pt-10 sm:px-6 lg:px-8 lg:pb-20 lg:pt-12">
        <div className="grid w-full items-center gap-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 xl:gap-12">
          {/* Copy */}
          <motion.div
            className="relative z-10 text-center lg:text-left"
            variants={container}
            initial={reduceMotion ? false : "hidden"}
            animate="show"
          >
            <motion.div variants={rise} className="flex justify-center lg:justify-start">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-cream/[0.055] px-3.5 py-2 text-[0.6rem] font-bold uppercase tracking-[0.22em] text-gold-soft shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm sm:text-[0.65rem] sm:tracking-[0.24em]">
                <Sparkles size={13} className="text-gold" aria-hidden="true" />
                A little Christmas photobooth · for two
              </span>
            </motion.div>

            <motion.h1
              variants={rise}
              className="text-shadow-deep mx-auto mt-6 max-w-[13ch] font-serif text-[clamp(3.15rem,8.2vw,6.5rem)] font-semibold leading-[0.88] tracking-[-0.03em] text-cream lg:mx-0 lg:max-w-none"
            >
              <span className="block">Christmas is</span>
              <span className="block">Better</span>
              <span className="relative inline-block pb-1 pr-2 italic">
                <span className="shimmer-text">With You.</span>
                <svg
                  className="absolute -bottom-1 left-0 h-3 w-full sm:-bottom-2 sm:h-4"
                  viewBox="0 0 300 16"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10C58 3 120 14 180 7C222 2 262 9 296 5"
                    stroke="#B94B4B"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
                <Heart
                  className="absolute -right-5 top-1 hidden h-6 w-6 rotate-12 fill-berry text-berry drop-shadow-[0_6px_10px_rgba(185,75,75,0.4)] sm:block lg:-right-8 lg:h-7 lg:w-7"
                  aria-hidden="true"
                />
              </span>
            </motion.h1>

            <motion.p
              variants={rise}
              className="mx-auto mt-7 max-w-[30rem] text-[1.02rem] leading-relaxed text-cream/75 sm:text-lg lg:mx-0"
            >
              A little Christmas photobooth, made just for us.{" "}
              <span className="whitespace-nowrap">❤️</span>
            </motion.p>

            <motion.div
              variants={rise}
              className="mt-8 flex flex-col items-stretch justify-center gap-3 min-[430px]:flex-row min-[430px]:items-center lg:justify-start"
            >
              <button type="button" onClick={onStart} className="btn btn-primary group px-7 py-4 text-[0.98rem]">
                <Camera size={19} strokeWidth={2.2} aria-hidden="true" />
                Let&apos;s Take Photos
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </button>
              <button type="button" onClick={onGallery} className="btn btn-ghost-light group px-6 py-4">
                <Images size={18} strokeWidth={2} aria-hidden="true" />
                Our gallery
                {galleryCount > 0 && (
                  <span className="ml-0.5 inline-flex min-w-[1.35rem] items-center justify-center rounded-full bg-gold px-1.5 py-0.5 text-[0.68rem] font-bold leading-none text-forest">
                    {galleryCount}
                  </span>
                )}
              </button>
            </motion.div>

            <motion.div
              variants={rise}
              className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs font-medium text-cream/55 lg:justify-start"
            >
              <span className="inline-flex items-center gap-1.5">
                <Heart size={13} className="fill-berry text-berry" aria-hidden="true" />
                Made with love, just for two.
              </span>
              <span className="hidden h-3 w-px bg-gold/25 sm:block" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-gold-soft/80" aria-hidden="true" />
                No sign-up · photos stay on your device
              </span>
            </motion.div>
          </motion.div>

          {/* Illustration */}
          <div className="relative z-0">
            <HeroArt onOpenGift={onOpenGift} />
          </div>
        </div>
      </section>

      {/* Three little steps */}
      <section className="relative mx-auto w-full max-w-[1320px] px-5 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="dotted-rule" aria-hidden="true" />
        <motion.div
          className="mt-10 grid gap-4 md:grid-cols-3 lg:gap-5"
          variants={container}
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.number}
                variants={rise}
                className="group relative overflow-hidden rounded-[1.6rem] border border-gold/15 bg-cream/[0.045] p-5 backdrop-blur-sm transition-all duration-500 hover:-translate-y-1 hover:border-gold/35 hover:bg-cream/[0.07] sm:p-6"
              >
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(214,181,109,0.16),transparent_68%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/35 bg-forest/60 text-gold-soft transition-colors duration-300 group-hover:border-gold/70 group-hover:text-gold">
                    <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="font-serif text-2xl italic text-gold/45">{step.number}</span>
                </div>
                <h2 className="mt-5 font-serif text-[1.6rem] font-semibold leading-tight text-cream">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-cream/60">{step.description}</p>
              </motion.article>
            );
          })}
        </motion.div>

        <p className="mt-9 text-center font-script text-2xl text-gold-soft/75 sm:text-[1.7rem]">
          Stay cozy, look cute, and don&apos;t forget the mistletoe.
        </p>
      </section>
    </div>
  );
}
