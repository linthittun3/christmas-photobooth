"use client";

import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  sway: number;
  phase: number;
  alpha: number;
  soft: boolean;
}

/**
 * A lightweight full-screen snowfall painted on one canvas.
 * Density adapts to viewport size, DPR is capped at 2, and reduced-motion
 * visitors get a calm, static flurry.
 */
export default function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let rafId = 0;
    let lastTime = 0;

    const createFlakes = () => {
      const count = Math.round(Math.min(92, Math.max(34, (width * height) / 19000)));
      const random = () => Math.random();
      flakes = Array.from({ length: count }, () => {
        const radius = 0.8 + random() * 2.5;
        return {
          x: random() * width,
          y: random() * height,
          radius,
          speed: 12 + random() * 34 + radius * 4,
          drift: (random() - 0.5) * 14,
          sway: 8 + random() * 22,
          phase: random() * Math.PI * 2,
          alpha: 0.28 + random() * 0.55,
          soft: radius > 2.4,
        };
      });
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createFlakes();
      if (reducedMotion) draw(0);
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (dt > 0) {
          flake.y += flake.speed * dt;
          flake.phase += dt * 0.7;
          flake.x += (flake.drift + Math.sin(flake.phase) * flake.sway) * dt;
          if (flake.y > height + 12) {
            flake.y = -12;
            flake.x = Math.random() * width;
          }
          if (flake.x < -16) flake.x = width + 14;
          if (flake.x > width + 16) flake.x = -14;
        }

        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 248, 237, ${flake.alpha * (flake.soft ? 0.55 : 1)})`;
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      if (!lastTime) lastTime = time;
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      draw(dt);
      rafId = window.requestAnimationFrame(loop);
    };

    resize();
    if (!reducedMotion) rafId = window.requestAnimationFrame(loop);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />;
}
