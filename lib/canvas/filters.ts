import type { FilterId } from "../types";
import { TAU, clamp, seededRandom } from "./draw";

/**
 * Pixel-level film filters. Applied to an offscreen canvas at the photo's
 * target resolution, so exports stay crisp and every browser matches.
 */
export function applyPixelFilter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  filterId: FilterId,
): void {
  if (filterId === "natural" || width < 2 || height < 2) return;

  let image: ImageData;
  try {
    image = ctx.getImageData(0, 0, width, height);
  } catch {
    // Extremely defensive: if a browser refuses pixel access, skip the effect.
    return;
  }
  const data = image.data;
  const length = data.length;

  for (let i = 0; i < length; i += 4) {
    let r = data[i] / 255;
    let g = data[i + 1] / 255;
    let b = data[i + 2] / 255;
    let lum: number;

    switch (filterId) {
      case "warm": {
        // Faded golden nostalgia with a soft sepia blend.
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r += (sr - r) * 0.27;
        g += (sg - g) * 0.27;
        b += (sb - b) * 0.27;

        r = (r - 0.5) * 1.06 + 0.5;
        g = (g - 0.5) * 1.06 + 0.5;
        b = (b - 0.5) * 1.06 + 0.5;

        r = r * 1.02 + 0.035;
        g = g * 1.02 + 0.012;
        b = b * 1.02 - 0.028;

        r = r * 0.97 + 0.03;
        g = g * 0.97 + 0.024;
        b = b * 0.97 + 0.032;
        break;
      }

      case "glow": {
        // Luminous, lifted shadows and a rosy warmth.
        r += (1 - r) * 0.1;
        g += (1 - g) * 0.1;
        b += (1 - b) * 0.1;

        r = (r - 0.5) * 0.94 + 0.5 + 0.03;
        g = (g - 0.5) * 0.94 + 0.5 + 0.02;
        b = (b - 0.5) * 0.94 + 0.5 + 0.022;

        lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * 1.07;
        g = lum + (g - lum) * 1.07;
        b = lum + (b - lum) * 1.07;

        r += 0.028;
        g += 0.012;
        b += 0.02;
        break;
      }

      case "snowy": {
        // Cool, airy, gently desaturated winter light.
        lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * 0.72;
        g = lum + (g - lum) * 0.72;
        b = lum + (b - lum) * 0.72;

        r = (r - 0.5) * 0.95 + 0.5;
        g = (g - 0.5) * 0.95 + 0.5;
        b = (b - 0.5) * 0.95 + 0.5;

        r = r * 0.97 + 0.035;
        g = g * 0.97 + 0.05;
        b = b * 0.97 + 0.072;
        break;
      }

      case "retro": {
        // Rich contrast, muted colour, warm highlights and teal shadows.
        r = (r - 0.5) * 1.15 + 0.5;
        g = (g - 0.5) * 1.15 + 0.5;
        b = (b - 0.5) * 1.15 + 0.5;

        lum = clamp(0.299 * r + 0.587 * g + 0.114 * b, 0, 1);
        r = lum + (r - lum) * 0.82;
        g = lum + (g - lum) * 0.82;
        b = lum + (b - lum) * 0.82;

        r += 0.036 * lum - 0.012 * (1 - lum);
        g += 0.012 * lum + 0.008 * (1 - lum);
        b += -0.04 * lum + 0.024 * (1 - lum);

        r = r * 0.94 + 0.045;
        g = g * 0.94 + 0.042;
        b = b * 0.94 + 0.05;
        break;
      }

      default:
        break;
    }

    data[i] = clamp(r, 0, 1) * 255;
    data[i + 1] = clamp(g, 0, 1) * 255;
    data[i + 2] = clamp(b, 0, 1) * 255;
  }

  ctx.putImageData(image, 0, 0);
}

export interface PhotoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Atmospheric overlays (light leaks, bokeh snow, film grain, vignette) that
 * are painted on top of the filtered photo, clipped to the photo rectangle.
 */
export function drawFilterOverlays(
  ctx: CanvasRenderingContext2D,
  rect: PhotoRect,
  filterId: FilterId,
  seed = 7,
): void {
  const { x, y, w, h } = rect;
  const random = seededRandom(seed * 9973 + 17);

  ctx.save();

  // Universal gentle vignette to seat the photo in its frame.
  const vignette = (strength: number, color = "20, 14, 8") => {
    const grad = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.46,
      Math.min(w, h) * 0.28,
      x + w * 0.5,
      y + h * 0.5,
      Math.max(w, h) * 0.74,
    );
    grad.addColorStop(0, `rgba(${color}, 0)`);
    grad.addColorStop(1, `rgba(${color}, ${strength})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  };

  switch (filterId) {
    case "natural": {
      vignette(0.08);
      break;
    }

    case "warm": {
      const light = ctx.createRadialGradient(
        x + w * 0.26,
        y + h * 0.18,
        w * 0.02,
        x + w * 0.26,
        y + h * 0.18,
        w * 0.72,
      );
      light.addColorStop(0, "rgba(255, 205, 140, 0.2)");
      light.addColorStop(0.55, "rgba(255, 190, 120, 0.05)");
      light.addColorStop(1, "rgba(255, 190, 120, 0)");
      ctx.fillStyle = light;
      ctx.fillRect(x, y, w, h);
      vignette(0.34, "34, 18, 8");
      break;
    }

    case "glow": {
      const bloom = ctx.createRadialGradient(
        x + w * 0.32,
        y + h * 0.24,
        w * 0.02,
        x + w * 0.32,
        y + h * 0.24,
        w * 0.78,
      );
      bloom.addColorStop(0, "rgba(255, 240, 226, 0.3)");
      bloom.addColorStop(0.42, "rgba(255, 220, 210, 0.1)");
      bloom.addColorStop(1, "rgba(255, 220, 210, 0)");
      ctx.fillStyle = bloom;
      ctx.fillRect(x, y, w, h);

      const leak = ctx.createRadialGradient(
        x + w * 0.98,
        y + h * 0.5,
        w * 0.02,
        x + w * 0.98,
        y + h * 0.5,
        w * 0.48,
      );
      leak.addColorStop(0, "rgba(255, 170, 180, 0.18)");
      leak.addColorStop(1, "rgba(255, 170, 180, 0)");
      ctx.fillStyle = leak;
      ctx.fillRect(x, y, w, h);
      vignette(0.12, "60, 30, 30");
      break;
    }

    case "snowy": {
      // Soft bokeh + tiny drifting flakes caught in the light.
      for (let i = 0; i < 26; i += 1) {
        const bx = x + random() * w;
        const by = y + random() * h;
        const radius = w * (0.012 + random() * 0.045);
        const alpha = 0.07 + random() * 0.14;
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(0.6, `rgba(240, 248, 255, ${alpha * 0.55})`);
        grad.addColorStop(1, "rgba(240, 248, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, radius, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let i = 0; i < 54; i += 1) {
        const fx = x + random() * w;
        const fy = y + random() * h;
        const fr = 1.1 + random() * 2.3;
        ctx.globalAlpha = 0.25 + random() * 0.45;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      vignette(0.22, "24, 52, 82");
      break;
    }

    case "retro": {
      // A warm light leak in the top-right corner.
      const leak = ctx.createRadialGradient(
        x + w * 0.94,
        y + h * 0.08,
        w * 0.01,
        x + w * 0.94,
        y + h * 0.08,
        w * 0.58,
      );
      leak.addColorStop(0, "rgba(255, 168, 88, 0.24)");
      leak.addColorStop(0.5, "rgba(255, 150, 70, 0.06)");
      leak.addColorStop(1, "rgba(255, 150, 70, 0)");
      ctx.fillStyle = leak;
      ctx.fillRect(x, y, w, h);

      // Fine film grain.
      const grainRandom = seededRandom(seed * 131 + 5);
      const count = Math.round((w * h) / 720);
      for (let i = 0; i < count; i += 1) {
        const gx = x + grainRandom() * w;
        const gy = y + grainRandom() * h;
        const size = 1.2 + grainRandom() * 2.2;
        const bright = grainRandom() > 0.5;
        ctx.fillStyle = bright
          ? `rgba(255, 246, 228, ${0.035 + grainRandom() * 0.055})`
          : `rgba(20, 14, 10, ${0.03 + grainRandom() * 0.055})`;
        ctx.fillRect(gx, gy, size, size);
      }
      vignette(0.3, "26, 16, 8");
      break;
    }

    default:
      break;
  }

  ctx.restore();
}
