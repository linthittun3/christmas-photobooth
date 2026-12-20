"use client";

import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";
import GiftBox from "./GiftBox";
import HollyMark from "./HollyMark";

interface HeroArtProps {
  onOpenGift: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.11, delayChildren: 0.08 } },
};

const rise = {
  hidden: { opacity: 0, y: 26, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.75, ease: EASE },
  },
};

const STARS = [
  { x: 34, y: 52, r: 1.5, delay: 0, dur: 3.1 },
  { x: 68, y: 28, r: 1.1, delay: 0.8, dur: 2.6 },
  { x: 104, y: 68, r: 1.8, delay: 1.4, dur: 3.6 },
  { x: 142, y: 34, r: 1.1, delay: 0.4, dur: 2.9 },
  { x: 196, y: 58, r: 1.5, delay: 1.1, dur: 3.3 },
  { x: 232, y: 30, r: 1.2, delay: 0.2, dur: 2.5 },
  { x: 312, y: 48, r: 1.6, delay: 0.9, dur: 3.4 },
  { x: 338, y: 122, r: 1.2, delay: 1.6, dur: 2.8 },
  { x: 28, y: 136, r: 1.3, delay: 0.6, dur: 3.2 },
  { x: 62, y: 196, r: 1.7, delay: 1.9, dur: 3.8 },
  { x: 326, y: 214, r: 1.4, delay: 0.3, dur: 2.7 },
  { x: 42, y: 286, r: 1.2, delay: 1.2, dur: 3.5 },
  { x: 318, y: 302, r: 1.5, delay: 0.7, dur: 3.0 },
  { x: 86, y: 340, r: 1.1, delay: 2.1, dur: 2.9 },
  { x: 292, y: 356, r: 1.3, delay: 1.5, dur: 3.3 },
  { x: 214, y: 326, r: 1.0, delay: 0.5, dur: 2.6 },
];

const BULBS = [
  // [x, y, color, delay]
  [126, 344, "#F2C14E", 0.0],
  [150, 350, "#E4572E", 0.45],
  [180, 352, "#FFF8ED", 0.9],
  [210, 350, "#F28CA5", 0.25],
  [234, 344, "#4FB3A9", 0.7],
  [144, 287, "#F28CA5", 0.35],
  [168, 293, "#F2C14E", 0.8],
  [192, 293, "#4FB3A9", 0.1],
  [216, 287, "#FFF8ED", 0.6],
  [156, 234, "#E4572E", 0.55],
  [180, 238, "#F2C14E", 0.15],
  [204, 234, "#FFF8ED", 0.95],
  [168, 177, "#F28CA5", 0.3],
  [180, 180, "#4FB3A9", 0.75],
  [192, 177, "#F2C14E", 0.05],
] as const;

const ORNAMENTS = [
  [138, 318, 7, "#C95757"],
  [226, 306, 6.5, "#EAD6A8"],
  [160, 272, 6, "#FFF8ED"],
  [208, 260, 7, "#C95757"],
  [146, 212, 5.5, "#EAD6A8"],
  [202, 194, 5, "#4FB3A9"],
  [114, 350, 5, "#EAD6A8"],
  [246, 350, 5.5, "#C95757"],
] as const;

function StarBurst({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <path d="M12 0c.7 7 5 11.3 12 12-7 .7-11.3 5-12 12-.7-7-5-11.3-12-12C7 11.3 11.3 7 12 0Z" />
    </svg>
  );
}

export default function HeroArt({ onOpenGift }: HeroArtProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="relative mx-auto aspect-square w-full max-w-[560px]"
      variants={container}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
    >
      {/* Warm glow behind the little window */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-[72%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(214,181,109,0.32)_0%,rgba(214,181,109,0.08)_48%,transparent_72%)] blur-2xl"
        aria-hidden="true"
      />

      {/* Slowly spinning circular greeting */}
      <motion.svg
        viewBox="0 0 600 600"
        className="pointer-events-none absolute inset-0 h-full w-full animate-spin-slow"
        aria-hidden="true"
        variants={rise}
      >
        <defs>
          <path
            id="heroCirclePath"
            d="M300,300 m-252,0 a252,252 0 1,1 504,0 a252,252 0 1,1 -504,0"
          />
        </defs>
        <circle cx="300" cy="300" r="286" fill="none" stroke="rgba(214,181,109,0.2)" strokeWidth="1.2" />
        <circle
          cx="300"
          cy="300"
          r="218"
          fill="none"
          stroke="rgba(214,181,109,0.2)"
          strokeWidth="1.2"
          strokeDasharray="3 9"
        />
        <text
          fill="#D6B56D"
          fillOpacity="0.82"
          style={{ fontFamily: "var(--font-manrope), sans-serif", fontSize: "14.5px", fontWeight: 700 }}
          letterSpacing="4"
        >
          <textPath href="#heroCirclePath" startOffset="0" textLength="1580" lengthAdjust="spacing">
            MERRY CHRISTMAS · HAPPY NEW YEAR · MADE WITH LOVE · JUST FOR TWO ·
          </textPath>
        </text>
      </motion.svg>

      {/* The little arched window with a cozy Christmas scene */}
      <motion.div
        className="absolute left-1/2 top-1/2 z-10 aspect-[4/5] w-[67%] -translate-x-1/2 -translate-y-1/2"
        variants={rise}
      >
        <div className="relative h-full w-full overflow-hidden rounded-t-full rounded-b-[2.2rem] border-[5px] border-[#EAD6A8]/90 bg-[#0B2A22] shadow-[0_46px_80px_-34px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,248,237,0.25),inset_0_0_36px_rgba(0,0,0,0.35)] sm:border-[6px]">
          <svg
            viewBox="0 0 360 450"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full"
            role="img"
            aria-label="A cozy illustrated Christmas scene with a decorated tree, crescent moon, and wrapped gifts in the snow."
          >
            <defs>
              <linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="450" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#071F1A" />
                <stop offset="0.45" stopColor="#103C30" />
                <stop offset="1" stopColor="#1E5947" />
              </linearGradient>
              <radialGradient id="heroMoonGlow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#F0DCAE" stopOpacity="0.42" />
                <stop offset="0.5" stopColor="#F0DCAE" stopOpacity="0.12" />
                <stop offset="1" stopColor="#F0DCAE" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heroStarGlow" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="#F7E7BD" stopOpacity="0.85" />
                <stop offset="0.45" stopColor="#D6B56D" stopOpacity="0.32" />
                <stop offset="1" stopColor="#D6B56D" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="heroStar" x1="160" y1="62" x2="196" y2="96" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#FFF3D0" />
                <stop offset="0.5" stopColor="#E7C67F" />
                <stop offset="1" stopColor="#BE9850" />
              </linearGradient>
              <linearGradient id="heroTreeDark" x1="100" y1="240" x2="262" y2="380" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#226049" />
                <stop offset="1" stopColor="#0E3327" />
              </linearGradient>
              <linearGradient id="heroTreeMid" x1="112" y1="190" x2="250" y2="326" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#2B6D54" />
                <stop offset="1" stopColor="#144234" />
              </linearGradient>
              <linearGradient id="heroTreeLight" x1="128" y1="146" x2="236" y2="260" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#357A60" />
                <stop offset="1" stopColor="#1C5240" />
              </linearGradient>
              <linearGradient id="heroTreeTop" x1="148" y1="106" x2="214" y2="194" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#438A6E" />
                <stop offset="1" stopColor="#256049" />
              </linearGradient>
              <linearGradient id="heroSnow" x1="0" y1="382" x2="0" y2="450" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#FFF8ED" />
                <stop offset="1" stopColor="#E3D6C2" />
              </linearGradient>
              <linearGradient id="heroRibbon" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#F4E2B4" />
                <stop offset="1" stopColor="#C7A258" />
              </linearGradient>
              <mask id="heroMoonMask" maskUnits="userSpaceOnUse" x="250" y="50" width="70" height="70">
                <rect x="250" y="50" width="70" height="70" fill="white" />
                <circle cx="274" cy="79" r="24" fill="black" />
              </mask>
            </defs>

            {/* Night sky */}
            <rect width="360" height="450" fill="url(#heroSky)" />

            {/* Stars */}
            {STARS.map((star, index) => (
              <circle
                key={index}
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill="#FFF8ED"
                className="animate-twinkle"
                style={{
                  animationDelay: `-${star.delay}s`,
                  animationDuration: `${star.dur}s`,
                  transformBox: "fill-box",
                  transformOrigin: "center",
                }}
              />
            ))}
            <g className="animate-twinkle" style={{ animationDuration: "4.2s", transformBox: "fill-box", transformOrigin: "center" }}>
              <path d="M118 118 L120.4 125.6 L128 128 L120.4 130.4 L118 138 L115.6 130.4 L108 128 L115.6 125.6 Z" fill="#EAD6A8" />
            </g>
            <g className="animate-twinkle" style={{ animationDuration: "3.6s", animationDelay: "-1.4s", transformBox: "fill-box", transformOrigin: "center" }}>
              <path d="M62 250 L63.7 255.3 L69 257 L63.7 258.7 L62 264 L60.3 258.7 L55 257 L60.3 255.3 Z" fill="#D6B56D" />
            </g>

            {/* Crescent moon */}
            <circle cx="288" cy="88" r="58" fill="url(#heroMoonGlow)" />
            <circle cx="288" cy="88" r="27" fill="#F1DDAF" mask="url(#heroMoonMask)" />

            {/* Distant pines */}
            <g fill="#0F362B" opacity="0.8">
              <path d="M44 372 L58 330 L72 372 Z" />
              <path d="M66 382 L82 338 L98 382 Z" />
              <path d="M292 374 L306 336 L320 374 Z" />
              <path d="M316 388 L332 348 L348 388 Z" />
            </g>

            {/* Soft back snow bank */}
            <path
              d="M0 396 C 46 378, 96 386, 144 394 C 204 404, 262 376, 360 392 L360 450 L0 450 Z"
              fill="#D9E5DF"
              opacity="0.45"
            />

            {/* Main tree */}
            <g>
              <rect x="171" y="356" width="18" height="46" rx="4" fill="#5B3A2B" />
              <rect x="174" y="356" width="5" height="46" rx="2.5" fill="#7A4F39" opacity="0.7" />

              {/* Bottom tier */}
              <path
                d="M180 234 C 204 262, 238 318, 270 362 C 248 380, 208 378, 180 366 C 152 378, 112 380, 90 362 C 122 318, 156 262, 180 234 Z"
                fill="url(#heroTreeDark)"
              />
              {/* Second tier */}
              <path
                d="M180 184 C 202 214, 232 272, 254 310 C 232 326, 204 322, 180 312 C 156 322, 128 326, 106 310 C 128 272, 158 214, 180 184 Z"
                fill="url(#heroTreeMid)"
              />
              {/* Third tier */}
              <path
                d="M180 140 C 196 164, 222 218, 238 252 C 222 264, 198 262, 180 254 C 162 262, 138 264, 122 252 C 138 218, 164 164, 180 140 Z"
                fill="url(#heroTreeLight)"
              />
              {/* Top tier */}
              <path
                d="M180 102 C 190 122, 206 162, 216 190 C 204 199, 190 197, 180 191 C 170 197, 156 199, 144 190 C 154 162, 170 122, 180 102 Z"
                fill="url(#heroTreeTop)"
              />

              {/* Light dusting of snow on the boughs */}
              <g fill="none" stroke="#FFF8ED" strokeOpacity="0.42" strokeLinecap="round">
                <path d="M104 360 C 128 372, 156 374, 176 367" strokeWidth="2.6" />
                <path d="M256 360 C 234 370, 210 372, 190 367" strokeWidth="2.2" />
                <path d="M118 309 C 138 320, 160 322, 178 314" strokeWidth="2.2" />
                <path d="M242 309 C 224 318, 202 320, 186 315" strokeWidth="1.8" />
                <path d="M134 251 C 148 259, 166 261, 179 255" strokeWidth="1.8" />
              </g>

              {/* Light garlands */}
              <g fill="none" stroke="#D6B56D" strokeOpacity="0.72" strokeWidth="2.2" strokeLinecap="round">
                <path d="M114 338 C 142 358, 218 358, 246 338" />
                <path d="M132 281 C 156 296, 204 296, 228 281" />
                <path d="M146 229 C 164 240, 196 240, 214 229" />
                <path d="M158 173 C 170 180, 190 180, 202 173" />
              </g>

              {/* Glowing bulbs */}
              {BULBS.map(([x, y, color, delay], index) => (
                <g
                  key={index}
                  className="animate-twinkle"
                  style={{
                    animationDelay: `-${delay}s`,
                    animationDuration: "2.4s",
                    transformBox: "fill-box",
                    transformOrigin: "center",
                  }}
                >
                  <circle cx={x} cy={y} r="6.5" fill={color} opacity="0.22" />
                  <circle cx={x} cy={y} r="3.8" fill={color} />
                  <circle cx={x - 1.1} cy={y - 1.2} r="1.1" fill="#FFFFFF" opacity="0.8" />
                </g>
              ))}

              {/* Baubles */}
              {ORNAMENTS.map(([x, y, r, color], index) => (
                <g key={index}>
                  <circle cx={x} cy={y} r={r} fill={color} />
                  <circle cx={x - r * 0.32} cy={y - r * 0.34} r={r * 0.28} fill="#FFFFFF" opacity="0.55" />
                </g>
              ))}

              {/* Star topper */}
              <circle cx="180" cy="86" r="34" fill="url(#heroStarGlow)" />
              <g
                className="animate-sway"
                style={{ transformBox: "fill-box", transformOrigin: "50% 90%" }}
              >
                <path
                  d="M180 62 L185.6 77.6 L202 78.2 L189.2 88.6 L193.6 94.4 L180 96.2 L166.4 94.4 L170.8 88.6 L158 78.2 L174.4 77.6 Z"
                  fill="url(#heroStar)"
                  stroke="#FFF3D0"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </g>
            </g>

            {/* Gifts nestled under the tree */}
            <g>
              {/* Red gift */}
              <rect x="112" y="368" width="38" height="32" rx="4" fill="#B94B4B" />
              <rect x="109" y="362" width="44" height="11" rx="3" fill="#D26A66" />
              <rect x="128" y="362" width="6" height="38" fill="url(#heroRibbon)" />
              <rect x="128" y="374" width="38" height="5" fill="#EAD6A8" opacity="0.85" />
              <path d="M131 362 C 122 352, 114 354, 117 362 C 120 367, 127 365, 131 362 Z" fill="#EAD6A8" />
              <path d="M131 362 C 140 352, 148 354, 145 362 C 142 367, 135 365, 131 362 Z" fill="#D6B56D" />
              {/* Cream gift */}
              <rect x="208" y="374" width="42" height="28" rx="4" fill="#EAD6A8" />
              <rect x="205" y="368" width="48" height="11" rx="3" fill="#F6E8C9" />
              <rect x="226" y="368" width="6" height="34" fill="#B94B4B" />
              <path d="M229 368 C 220 358, 212 360, 215 368 C 218 373, 225 371, 229 368 Z" fill="#C95757" />
              <path d="M229 368 C 238 358, 246 360, 243 368 C 240 373, 233 371, 229 368 Z" fill="#B94B4B" />
              {/* Green gift */}
              <rect x="169" y="384" width="28" height="20" rx="3" fill="#2E6B52" />
              <rect x="166" y="380" width="34" height="8" rx="2.5" fill="#3F8064" />
              <rect x="181" y="380" width="5" height="24" fill="#EAD6A8" />
            </g>

            {/* Front snow bank */}
            <path
              d="M0 414 C 58 390, 118 404, 180 404 C 242 404, 302 388, 360 402 L360 450 L0 450 Z"
              fill="url(#heroSnow)"
            />
            <path
              d="M0 414 C 58 390, 118 404, 180 404 C 242 404, 302 388, 360 402"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.65"
              strokeWidth="2"
            />
            {/* Little snow sparkles */}
            <g fill="#FFFFFF" opacity="0.8">
              <circle cx="86" cy="424" r="1.8" />
              <circle cx="148" cy="430" r="1.4" />
              <circle cx="274" cy="422" r="1.8" />
              <circle cx="312" cy="430" r="1.3" />
              <circle cx="222" cy="434" r="1.2" />
            </g>

            {/* Inner vignette */}
            <rect width="360" height="450" fill="url(#heroInnerVignette)" />
            <defs>
              <radialGradient id="heroInnerVignette" cx="0.5" cy="0.46" r="0.72">
                <stop offset="0.62" stopColor="#000000" stopOpacity="0" />
                <stop offset="1" stopColor="#000000" stopOpacity="0.42" />
              </radialGradient>
            </defs>
          </svg>
        </div>

        {/* Holly at the crown of the arch */}
        <div className="absolute left-1/2 top-0 z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gold/60 bg-[#0f3429] shadow-[0_12px_24px_-10px_rgba(0,0,0,0.7)]">
          <HollyMark className="h-10 w-10" />
        </div>
      </motion.div>

      {/* Hanging bauble */}
      <motion.div
        className="absolute right-[13%] top-0 z-20 hidden flex-col items-center sm:flex"
        variants={rise}
        aria-hidden="true"
      >
        <div className="h-9 w-px bg-gold/60" />
        <div className="animate-sway" style={{ transformOrigin: "50% 0%" }}>
          <div className="relative h-9 w-9 rounded-full border border-gold/60 bg-[radial-gradient(circle_at_32%_28%,#e8918a_0%,#c45757_45%,#7f2f2f_100%)] shadow-[0_10px_20px_-8px_rgba(0,0,0,0.7)]">
            <span className="absolute left-2 top-1.5 h-2.5 w-1.5 -rotate-[28deg] rounded-full bg-white/65" />
            <span className="absolute left-1/2 top-[-5px] h-2.5 w-2.5 -translate-x-1/2 rounded-sm bg-gold" />
          </div>
        </div>
      </motion.div>

      {/* Date stamp */}
      <motion.div
        className="absolute left-[1%] top-[9%] z-20 sm:left-[3%]"
        variants={rise}
        aria-hidden="true"
      >
        <div
          className="animate-float-soft flex h-[76px] w-[76px] -rotate-[9deg] flex-col items-center justify-center rounded-full border-2 border-[#123c2f]/15 bg-cream text-[#123c2f] shadow-[0_18px_34px_-16px_rgba(0,0,0,0.75)] sm:h-[92px] sm:w-[92px]"
          style={{ "--tilt": "-9deg" } as CSSProperties}
        >
          <span className="text-[0.48rem] font-bold uppercase tracking-[0.24em] text-berry sm:text-[0.56rem]">
            Dec
          </span>
          <span className="font-serif text-[2rem] font-bold leading-none sm:text-[2.5rem]">25</span>
          <span className="mt-0.5 h-px w-6 bg-gold sm:w-8" />
          <span className="mt-1 text-[0.42rem] font-bold uppercase tracking-[0.2em] text-forest/60 sm:text-[0.5rem]">
            For two
          </span>
        </div>
      </motion.div>

      {/* You + Me tag */}
      <motion.div
        className="absolute right-[-1%] top-[19%] z-20 sm:right-[1%]"
        variants={rise}
        aria-hidden="true"
      >
        <div
          className="animate-float-soft flex rotate-[7deg] items-center gap-1.5 rounded-xl border border-gold/45 bg-berry px-3 py-1.5 font-script text-xl leading-none text-cream shadow-[0_16px_30px_-14px_rgba(0,0,0,0.7)] sm:gap-2 sm:px-4 sm:py-2 sm:text-2xl"
          style={{ "--tilt": "7deg", animationDelay: "-2.2s" } as CSSProperties}
        >
          <Sparkles size={14} className="text-gold-soft" />
          You + Me
        </div>
      </motion.div>

      {/* Little keepsake polaroid */}
      <motion.div
        className="absolute bottom-[10%] left-[-1%] z-20 w-[112px] sm:bottom-[9%] sm:left-[1%] sm:w-[144px]"
        variants={rise}
        aria-hidden="true"
      >
        <div
          className="animate-float-soft -rotate-[8deg]"
          style={{ "--tilt": "-8deg", animationDelay: "-1.1s" } as CSSProperties}
        >
          <div className="rounded-[6px] border border-[#e7d8bf] bg-cream p-2 pb-2.5 shadow-[0_24px_44px_-20px_rgba(0,0,0,0.8)] sm:p-2.5 sm:pb-3">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[3px] bg-[radial-gradient(circle_at_30%_25%,#d26a66_0%,#b94b4b_48%,#843030_100%)]">
              <span className="absolute left-2 top-2 h-1.5 w-1.5 rounded-full bg-gold-soft/80" />
              <span className="absolute bottom-2 right-2 h-1 w-1 rounded-full bg-cream/60" />
              <Heart className="h-8 w-8 fill-cream text-cream drop-shadow-[0_5px_8px_rgba(0,0,0,0.25)] sm:h-11 sm:w-11" />
              <span className="absolute bottom-1.5 font-script text-lg text-cream/90 sm:text-2xl">us</span>
            </div>
            <p className="mt-1.5 text-center font-script text-base leading-none text-[#123c2f]/85 sm:mt-2 sm:text-xl">
              my favorite person
            </p>
          </div>
        </div>
      </motion.div>

      {/* The interactive gift */}
      <motion.div
        className="absolute bottom-[1%] right-[-2%] z-30 w-[124px] sm:bottom-[0%] sm:right-[0%] sm:w-[164px]"
        variants={rise}
      >
        <GiftBox onOpen={onOpenGift} />
      </motion.div>

      {/* Loose sparkles */}
      <motion.div className="pointer-events-none absolute inset-0 z-0" variants={rise} aria-hidden="true">
        <StarBurst className="animate-twinkle absolute left-[6%] top-[42%] h-4 w-4 text-gold-soft" />
        <StarBurst
          className="animate-twinkle absolute right-[6%] top-[54%] h-5 w-5 text-gold"
          style={{ animationDelay: "-1.2s" }}
        />
        <StarBurst
          className="animate-twinkle absolute bottom-[24%] left-[23%] h-3 w-3 text-cream/80"
          style={{ animationDelay: "-0.6s" }}
        />
        <span className="absolute right-[25%] top-[12%] h-1.5 w-1.5 rounded-full bg-berry shadow-[0_0_10px_rgba(185,75,75,0.8)]" />
        <span className="absolute left-[20%] top-[27%] h-1 w-1 rounded-full bg-gold" />
      </motion.div>
    </motion.div>
  );
}
