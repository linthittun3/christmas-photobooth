"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Sparkles } from "lucide-react";

interface GiftBoxProps {
  onOpen: () => void;
}

const BURST = [
  { x: -34, y: -74, delay: 0, size: 15, rotate: -18 },
  { x: 20, y: -92, delay: 0.1, size: 19, rotate: 12 },
  { x: 48, y: -62, delay: 0.2, size: 12, rotate: 24 },
  { x: -8, y: -104, delay: 0.3, size: 11, rotate: -8 },
  { x: -54, y: -50, delay: 0.16, size: 10, rotate: -28 },
];

/**
 * A wrapped present that pops its lid, sends up a few hearts, then reveals
 * the secret note after a beat.
 */
export default function GiftBox({ onOpen }: GiftBoxProps) {
  const [opened, setOpened] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    };
  }, []);

  const handleClick = () => {
    if (opened) return;
    setOpened(true);
    setBurstKey((key) => key + 1);
    timers.current.push(window.setTimeout(() => onOpen(), 560));
    timers.current.push(window.setTimeout(() => setOpened(false), 1800));
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      className="group relative block w-full select-none rounded-2xl focus-visible:outline-offset-8"
      aria-label="Open the little gift for a secret note"
      whileHover={{ scale: 1.035, rotate: -1.5 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 340, damping: 20 }}
    >
      <span className="relative block">
        <svg
          viewBox="0 0 200 208"
          className="h-auto w-full overflow-visible drop-shadow-[0_22px_26px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="giftBody" x1="38" y1="98" x2="164" y2="188" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#D26A66" />
              <stop offset="0.5" stopColor="#B94B4B" />
              <stop offset="1" stopColor="#8E3535" />
            </linearGradient>
            <linearGradient id="giftLid" x1="28" y1="74" x2="172" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#DC7470" />
              <stop offset="0.55" stopColor="#BE5050" />
              <stop offset="1" stopColor="#973939" />
            </linearGradient>
            <linearGradient id="giftRibbon" x1="88" y1="70" x2="112" y2="188" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#F4E2B4" />
              <stop offset="0.45" stopColor="#D6B56D" />
              <stop offset="1" stopColor="#B48F4A" />
            </linearGradient>
            <linearGradient id="giftBow" x1="52" y1="48" x2="148" y2="86" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#F7E7BD" />
              <stop offset="0.5" stopColor="#D6B56D" />
              <stop offset="1" stopColor="#B28B45" />
            </linearGradient>
            <clipPath id="giftBodyClip">
              <rect x="38" y="98" width="124" height="88" rx="10" />
            </clipPath>
          </defs>

          {/* Ground shadow */}
          <ellipse cx="100" cy="191" rx="66" ry="8" fill="rgba(0,0,0,0.35)" />

          {/* Box body */}
          <rect x="38" y="98" width="124" height="88" rx="10" fill="url(#giftBody)" />
          <g clipPath="url(#giftBodyClip)" opacity="0.5">
            {[0, 1, 2, 3, 4, 5, 6].map((row) =>
              [0, 1, 2, 3, 4, 5, 6].map((col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={50 + col * 20 + (row % 2) * 10}
                  cy={112 + row * 14}
                  r="2.2"
                  fill="rgba(255,255,255,0.24)"
                />
              )),
            )}
          </g>
          <rect x="89" y="98" width="22" height="88" fill="url(#giftRibbon)" />
          <rect x="93" y="98" width="4" height="88" fill="rgba(255,255,255,0.28)" />
          <rect x="42" y="104" width="5" height="76" rx="2.5" fill="rgba(255,255,255,0.13)" />

          {/* Lid + bow lift together when opened */}
          <motion.g
            animate={opened ? { y: -30, rotate: -11 } : { y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 13 }}
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          >
            {/* Ribbon tails */}
            <path d="M97 80 C 86 90, 78 104, 72 120 L 88 112 C 92 100, 98 90, 102 82 Z" fill="#C39E55" />
            <path d="M103 80 C 114 90, 122 104, 128 120 L 112 112 C 108 100, 102 90, 98 82 Z" fill="#B48F4A" />

            {/* Bow loops */}
            <path
              d="M100 78 C 84 50, 52 48, 56 70 C 59 88, 86 88, 100 80 Z"
              fill="url(#giftBow)"
            />
            <path
              d="M100 78 C 116 50, 148 48, 144 70 C 141 88, 114 88, 100 80 Z"
              fill="url(#giftBow)"
            />
            <path
              d="M64 68 C 72 60, 86 64, 94 74"
              fill="none"
              stroke="#A57F3B"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.75"
            />
            <path
              d="M136 68 C 128 60, 114 64, 106 74"
              fill="none"
              stroke="#A57F3B"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.75"
            />

            {/* Lid */}
            <rect x="28" y="76" width="144" height="31" rx="9" fill="url(#giftLid)" />
            <rect x="88" y="76" width="24" height="31" fill="url(#giftRibbon)" />
            <rect x="93" y="76" width="4" height="31" fill="rgba(255,255,255,0.3)" />
            <rect x="35" y="80" width="130" height="5" rx="2.5" fill="rgba(255,255,255,0.17)" />
            <rect x="28" y="103" width="144" height="4" rx="2" fill="rgba(0,0,0,0.14)" />

            {/* Knot */}
            <rect x="90" y="68" width="20" height="22" rx="8" fill="#C39E55" />
            <rect x="93" y="70" width="14" height="16" rx="6" fill="#E3C686" />
          </motion.g>

          {/* Twinkles */}
          <g className="animate-twinkle" style={{ transformOrigin: "168px 62px" }}>
            <path d="M168 52 L170 60 L178 62 L170 64 L168 72 L166 64 L158 62 L166 60 Z" fill="#EAD6A8" />
          </g>
          <g className="animate-twinkle" style={{ animationDelay: "-1.2s", transformOrigin: "28px 92px" }}>
            <path d="M28 85 L29.6 90.4 L35 92 L29.6 93.6 L28 99 L26.4 93.6 L21 92 L26.4 90.4 Z" fill="#D6B56D" />
          </g>
        </svg>

        {/* Hearts rising from the open box */}
        <AnimatePresence>
          {opened && (
            <motion.span
              key={burstKey}
              className="pointer-events-none absolute inset-0 z-20 block"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {BURST.map((heart, index) => (
                <motion.span
                  key={index}
                  className="absolute left-1/2 top-[44%] text-[#F4B6C2]"
                  style={{ marginLeft: heart.x }}
                  initial={{ opacity: 0, y: 10, scale: 0.3, rotate: 0 }}
                  animate={{
                    opacity: [0, 1, 0.9, 0],
                    y: heart.y,
                    scale: [0.3, 1.05, 1, 0.8],
                    rotate: heart.rotate,
                  }}
                  transition={{ duration: 1.5, delay: heart.delay, ease: "easeOut" }}
                >
                  <Heart
                    size={heart.size}
                    className="fill-current drop-shadow-[0_4px_8px_rgba(185,75,75,0.45)]"
                    aria-hidden="true"
                  />
                </motion.span>
              ))}
              <Sparkles
                size={16}
                className="absolute left-[22%] top-[20%] text-gold-soft"
                aria-hidden="true"
              />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      <span className="mt-0.5 flex items-center justify-center gap-1.5 font-script text-[1.3rem] leading-none text-gold-soft transition-colors duration-300 group-hover:text-gold">
        {opened ? "for you ♡" : "tap the gift"}
      </span>
    </motion.button>
  );
}
