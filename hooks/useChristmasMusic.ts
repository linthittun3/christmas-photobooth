"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A tiny, original music-box waltz ("Our Christmas Waltz") synthesised with the
 * Web Audio API — no audio files to download, and it stays off until asked.
 */

const BPM = 82;
const BEAT = 60 / BPM;
const LOOP_BEATS = 24;

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  "D#": 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  "A#": 10,
  B: 11,
};

function noteToFrequency(note: string): number {
  const match = /^([A-G]#?)(-?\d)$/.exec(note);
  if (!match) return 440;
  const semitone = NOTE_INDEX[match[1]];
  const octave = Number(match[2]);
  const midi = 12 * (octave + 1) + semitone;
  return 440 * 2 ** ((midi - 69) / 12);
}

interface MelodyNote {
  note: string;
  /** Start position in beats from the beginning of the loop. */
  beat: number;
  /** How long the key is held, in beats. */
  length: number;
}

const MELODY: MelodyNote[] = [
  // Bar 1 — C
  { note: "E5", beat: 0, length: 1 },
  { note: "G5", beat: 1, length: 1 },
  { note: "C6", beat: 2, length: 1 },
  // Bar 2 — Am
  { note: "B5", beat: 3, length: 1.5 },
  { note: "A5", beat: 4.5, length: 0.5 },
  { note: "E5", beat: 5, length: 1 },
  // Bar 3 — F
  { note: "F5", beat: 6, length: 1 },
  { note: "A5", beat: 7, length: 1 },
  { note: "C6", beat: 8, length: 1 },
  // Bar 4 — G
  { note: "B5", beat: 9, length: 1 },
  { note: "D6", beat: 10, length: 1 },
  { note: "G5", beat: 11, length: 1 },
  // Bar 5 — C
  { note: "E5", beat: 12, length: 0.5 },
  { note: "G5", beat: 12.5, length: 0.5 },
  { note: "C6", beat: 13, length: 1 },
  { note: "E6", beat: 14, length: 1 },
  // Bar 6 — F
  { note: "F6", beat: 15, length: 1 },
  { note: "C6", beat: 16, length: 1 },
  { note: "A5", beat: 17, length: 1 },
  // Bar 7 — G
  { note: "D6", beat: 18, length: 1 },
  { note: "B5", beat: 19, length: 1 },
  { note: "G5", beat: 20, length: 1 },
  // Bar 8 — C
  { note: "C6", beat: 21, length: 2 },
  { note: "E6", beat: 21.02, length: 2 },
];

interface Bar {
  chord: string[];
  arpeggio: string[];
}

const BARS: Bar[] = [
  { chord: ["C4", "E4", "G4"], arpeggio: ["C4", "G4", "E4", "G4", "C5", "G4"] },
  { chord: ["A3", "C4", "E4"], arpeggio: ["A3", "E4", "C4", "E4", "A4", "E4"] },
  { chord: ["F3", "A3", "C4"], arpeggio: ["F3", "C4", "A3", "C4", "F4", "C4"] },
  { chord: ["G3", "B3", "D4"], arpeggio: ["G3", "D4", "B3", "D4", "G4", "D4"] },
  { chord: ["C4", "E4", "G4"], arpeggio: ["C4", "G4", "E4", "G4", "C5", "G4"] },
  { chord: ["F3", "A3", "C4"], arpeggio: ["F3", "C4", "A3", "C4", "F4", "C4"] },
  { chord: ["G3", "B3", "D4"], arpeggio: ["G3", "D4", "B3", "D4", "G4", "D4"] },
  { chord: ["C4", "E4", "G4"], arpeggio: ["C4", "G4", "E4", "G4", "C5", "E5"] },
];

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function scheduleMelodyNote(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  start: number,
  duration: number,
  peak: number,
): void {
  const release = Math.max(1.15, duration + 0.7);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, start + Math.min(0.35, duration));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + release);
  gain.connect(destination);

  const fundamental = ctx.createOscillator();
  fundamental.type = "sine";
  fundamental.frequency.setValueAtTime(frequency, start);
  fundamental.connect(gain);
  fundamental.start(start);
  fundamental.stop(start + release + 0.05);

  // A quiet octave partial gives the music-box "tine" shimmer.
  const tineGain = ctx.createGain();
  tineGain.gain.setValueAtTime(peak * 0.24, start);
  tineGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.min(0.6, release * 0.55));
  tineGain.connect(destination);

  const tine = ctx.createOscillator();
  tine.type = "triangle";
  tine.frequency.setValueAtTime(frequency * 2.002, start);
  tine.connect(tineGain);
  tine.start(start);
  tine.stop(start + release + 0.05);
}

function scheduleSoftNote(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  start: number,
  duration: number,
  peak: number,
  type: OscillatorType = "sine",
): void {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  gain.connect(destination);

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  osc.connect(gain);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function schedulePadChord(
  ctx: AudioContext,
  destination: AudioNode,
  notes: string[],
  start: number,
  duration: number,
): void {
  const attack = 0.55;
  const release = 0.9;
  notes.forEach((note, index) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.02, start + attack);
    gain.gain.setValueAtTime(0.02, start + duration);
    gain.gain.linearRampToValueAtTime(0.0001, start + duration + release);
    gain.connect(destination);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(noteToFrequency(note), start);
    osc.detune.setValueAtTime(index === 1 ? 3 : -3, start);
    osc.connect(gain);
    osc.start(start);
    osc.stop(start + duration + release + 0.05);
  });
}

function scheduleLoop(ctx: AudioContext, destination: AudioNode, startTime: number): void {
  const loopLength = LOOP_BEATS * BEAT;

  BARS.forEach((bar, barIndex) => {
    const barStart = startTime + barIndex * 3 * BEAT;
    schedulePadChord(ctx, destination, bar.chord, barStart, 3 * BEAT);
    bar.arpeggio.forEach((note, noteIndex) => {
      const when = barStart + noteIndex * 0.5 * BEAT;
      scheduleSoftNote(
        ctx,
        destination,
        noteToFrequency(note),
        when,
        1.05,
        0.036,
        "sine",
      );
    });
  });

  MELODY.forEach((item) => {
    scheduleMelodyNote(
      ctx,
      destination,
      noteToFrequency(item.note),
      startTime + item.beat * BEAT,
      item.length * BEAT,
      0.115,
    );
  });

  // A gentle chime to mark each new verse.
  scheduleMelodyNote(ctx, destination, noteToFrequency("C7"), startTime + 0.005, 0.4, 0.025);
  scheduleMelodyNote(ctx, destination, noteToFrequency("G6"), startTime + loopLength - 0.5 * BEAT, 0.4, 0.02);
}

export interface ChristmasMusicControls {
  isPlaying: boolean;
  toggle: () => void;
}

export function useChristmasMusic(): ChristmasMusicControls {
  const [isPlaying, setIsPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const nextLoopStartRef = useRef(0);
  const playingRef = useRef(false);

  const stop = useCallback(() => {
    playingRef.current = false;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const ctx = ctxRef.current;
    const master = masterRef.current;
    ctxRef.current = null;
    masterRef.current = null;
    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      } catch {
        // Ignore automation edge cases and close anyway.
      }
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 340);
    } else if (ctx) {
      void ctx.close().catch(() => undefined);
    }
    setIsPlaying(false);
  }, []);

  const start = useCallback(() => {
    const AudioCtor = getAudioContextConstructor();
    if (!AudioCtor) return;
    try {
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.01;
      compressor.release.value = 0.25;
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(compressor);
      compressor.connect(ctx.destination);

      ctxRef.current = ctx;
      masterRef.current = master;
      playingRef.current = true;

      void ctx.resume().catch(() => undefined);
      master.gain.exponentialRampToValueAtTime(0.82, ctx.currentTime + 0.7);

      const firstStart = ctx.currentTime + 0.15;
      nextLoopStartRef.current = firstStart;
      scheduleLoop(ctx, master, firstStart);

      const loopMs = LOOP_BEATS * BEAT * 1000;
      const scheduleNext = (scheduledStart: number) => {
        timerRef.current = window.setTimeout(() => {
          if (!playingRef.current || ctxRef.current !== ctx) return;
          const nextStart = scheduledStart + LOOP_BEATS * BEAT;
          nextLoopStartRef.current = nextStart;
          scheduleLoop(ctx, master, nextStart);
          scheduleNext(nextStart);
        }, Math.max(250, loopMs - 280));
      };
      scheduleNext(firstStart);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const toggle = useCallback(() => {
    if (playingRef.current) stop();
    else start();
  }, [start, stop]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    };
  }, []);

  return { isPlaying, toggle };
}
