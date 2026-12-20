/**
 * Low-level Canvas 2D drawing helpers used by the keepsake renderer.
 * Everything here is framework-agnostic and runs only in the browser.
 */

export type Ctx = CanvasRenderingContext2D;
export type FontFamily = "serif" | "sans" | "script";

export const TAU = Math.PI * 2;

export interface CanvasFonts {
  serif: string;
  sans: string;
  script: string;
}

let fontsCache: CanvasFonts | null = null;

export function getCanvasFonts(): CanvasFonts {
  if (typeof window === "undefined") {
    return {
      serif: "'Cormorant Garamond', Georgia, serif",
      sans: "'Manrope', system-ui, sans-serif",
      script: "'Parisienne', cursive",
    };
  }
  if (fontsCache) return fontsCache;

  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => {
    const value = styles.getPropertyValue(name).trim();
    return value ? `${value}, ${fallback}` : fallback;
  };

  fontsCache = {
    serif: read("--font-cormorant", "'Cormorant Garamond', Georgia, serif"),
    sans: read("--font-manrope", "'Manrope', system-ui, sans-serif"),
    script: read("--font-parisienne", "'Parisienne', cursive"),
  };
  return fontsCache;
}

/** Make sure the self-hosted web fonts are ready before painting canvas text. */
export async function ensureCanvasFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await document.fonts.ready;
    const fonts = getCanvasFonts();
    await Promise.allSettled([
      document.fonts.load(`600 48px ${fonts.serif}`),
      document.fonts.load(`italic 500 48px ${fonts.serif}`),
      document.fonts.load(`700 48px ${fonts.sans}`),
      document.fonts.load(`400 48px ${fonts.script}`),
    ]);
  } catch {
    // Fallback fonts still produce a lovely result.
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Small deterministic PRNG so every re-render of a keepsake is identical. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgba(hex: string, alpha = 1): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function mixHex(a: string, b: string, amount: number): string {
  const parse = (hex: string) => {
    const clean = hex.replace("#", "");
    const full =
      clean.length === 3
        ? clean
            .split("")
            .map((c) => c + c)
            .join("")
        : clean;
    const num = parseInt(full, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const toHex = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return `#${toHex(lerp(r1, r2, amount))}${toHex(lerp(g1, g2, amount))}${toHex(lerp(b1, b2, amount))}`;
}

export function lighten(hex: string, amount = 0.25): string {
  return mixHex(hex, "#ffffff", amount);
}

export function darken(hex: string, amount = 0.25): string {
  return mixHex(hex, "#000000", amount);
}

/* -------------------------------------------------------------------------- */
/*  Paths                                                                     */
/* -------------------------------------------------------------------------- */

export function roundRectPath(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(Math.abs(radius), Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function fillRoundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string | CanvasGradient,
): void {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  stroke: string | CanvasGradient,
  lineWidth = 2,
): void {
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

/* -------------------------------------------------------------------------- */
/*  Text                                                                      */
/* -------------------------------------------------------------------------- */

export interface FontOptions {
  size: number;
  weight?: number;
  family?: FontFamily;
  italic?: boolean;
}

export function fontString({ size, weight = 400, family = "serif", italic = false }: FontOptions): string {
  return `${italic ? "italic " : ""}${weight} ${size}px ${getCanvasFonts()[family]}`;
}

export function setFont(ctx: Ctx, options: FontOptions): void {
  ctx.font = fontString(options);
}

export function measureSpacedText(ctx: Ctx, text: string, spacing: number): number {
  const chars = Array.from(text);
  let width = 0;
  for (const ch of chars) width += ctx.measureText(ch).width + spacing;
  return Math.max(0, width - spacing);
}

export interface DrawSpacedOptions {
  spacing?: number;
  align?: "left" | "center" | "right";
}

/** Draws letter-spaced text (canvas letterSpacing isn't universal yet). */
export function drawSpacedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  { spacing = 0, align = "center" }: DrawSpacedOptions = {},
): number {
  const total = measureSpacedText(ctx, text, spacing);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const previousAlign = ctx.textAlign;
  const previousBaseline = ctx.textBaseline;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const ch of Array.from(text)) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = previousAlign;
  ctx.textBaseline = previousBaseline;
  return total;
}

export interface FittedTextOptions {
  size: number;
  minSize?: number;
  weight?: number;
  family?: FontFamily;
  italic?: boolean;
  /** Letter spacing; set `spaced: false` for regular kerning. */
  spacing?: number;
  spaced?: boolean;
  align?: "left" | "center" | "right";
  maxWidth: number;
}

export function fitTextSize(ctx: Ctx, text: string, options: FittedTextOptions): number {
  const {
    size,
    minSize = Math.max(18, Math.round(size * 0.5)),
    weight = 600,
    family = "serif",
    italic = false,
    spacing = 0,
    spaced = true,
    maxWidth,
  } = options;
  let current = size;
  while (current > minSize) {
    setFont(ctx, { size: current, weight, family, italic });
    const width = spaced
      ? measureSpacedText(ctx, text, spacing)
      : ctx.measureText(text).width;
    if (width <= maxWidth) break;
    current -= 1;
  }
  return current;
}

/** Fits text inside `maxWidth` (shrinking font size) and paints it. Returns the final size. */
export function drawFittedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  options: FittedTextOptions,
): number {
  const { weight = 600, family = "serif", italic = false, spacing = 0, spaced = true, align = "center" } = options;
  const size = fitTextSize(ctx, text, options);
  setFont(ctx, { size, weight, family, italic });
  if (spaced) {
    drawSpacedText(ctx, text, x, y, { spacing, align });
  } else {
    const previousAlign = ctx.textAlign;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, x, y);
    ctx.textAlign = previousAlign;
  }
  return size;
}

/* -------------------------------------------------------------------------- */
/*  Ornaments                                                                 */
/* -------------------------------------------------------------------------- */

export function drawStar(
  ctx: Ctx,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points = 5,
  rotation = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / points;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** A four-pointed, gently curved sparkle. */
export function drawSparkle(ctx: Ctx, cx: number, cy: number, radius: number): void {
  const pinch = radius * 0.12;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.quadraticCurveTo(cx + pinch, cy - pinch, cx + radius, cy);
  ctx.quadraticCurveTo(cx + pinch, cy + pinch, cx, cy + radius);
  ctx.quadraticCurveTo(cx - pinch, cy + pinch, cx - radius, cy);
  ctx.quadraticCurveTo(cx - pinch, cy - pinch, cx, cy - radius);
  ctx.closePath();
}

export function drawDiamond(ctx: Ctx, cx: number, cy: number, radius: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.72, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius * 0.72, cy);
  ctx.closePath();
}

export function drawHeart(
  ctx: Ctx,
  cx: number,
  cy: number,
  size: number,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.92);
  ctx.bezierCurveTo(-size * 1.22, size * 0.18, -size * 1.04, -size * 0.72, -size * 0.38, -size * 0.6);
  ctx.bezierCurveTo(-size * 0.13, -size * 0.55, 0, -size * 0.34, 0, -size * 0.2);
  ctx.bezierCurveTo(0, -size * 0.34, size * 0.13, -size * 0.55, size * 0.38, -size * 0.6);
  ctx.bezierCurveTo(size * 1.04, -size * 0.72, size * 1.22, size * 0.18, 0, size * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export interface SnowflakeOptions {
  color: string;
  lineWidth?: number;
  alpha?: number;
  rotation?: number;
  branches?: boolean;
}

export function drawSnowflake(
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  { color, lineWidth = 3, alpha = 1, rotation = 0, branches = true }: SnowflakeOptions,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    if (branches) {
      const branch = (distance: number, length: number) => {
        const y = -radius * distance;
        ctx.moveTo(0, y);
        ctx.lineTo(length, y - length * 0.92);
        ctx.moveTo(0, y);
        ctx.lineTo(-length, y - length * 0.92);
      };
      branch(0.54, radius * 0.24);
      branch(0.8, radius * 0.16);
    }
    ctx.stroke();
    ctx.restore();
  }

  // A tiny faceted centre.
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i * Math.PI) / 3 - Math.PI / 2;
    const px = Math.cos(angle) * radius * 0.16;
    const py = Math.sin(angle) * radius * 0.16;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export interface HollyOptions {
  leaf?: string;
  leafDark?: string;
  leafLight?: string;
  berry?: string;
  rotation?: number;
}

/** A little cluster of three holly leaves and three berries. `size` ≈ overall width. */
export function drawHolly(
  ctx: Ctx,
  cx: number,
  cy: number,
  size: number,
  {
    leaf = "#2E6B52",
    leafDark = "#174333",
    leafLight = "#3F8064",
    berry = "#C24E4E",
    rotation = 0,
  }: HollyOptions = {},
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const s = size / 110;
  ctx.scale(s, s);
  ctx.translate(-40, -6);

  const leaves = [
    { angle: -0.72, length: 88, color: leafDark },
    { angle: 0.72, length: 88, color: leaf },
    { angle: 0, length: 108, color: leafLight },
  ];

  for (const item of leaves) {
    ctx.save();
    ctx.translate(0, 8);
    ctx.rotate(item.angle);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(item.length * 0.28, -item.length * 0.42, item.length * 0.78, -item.length * 0.36, item.length, 0);
    ctx.bezierCurveTo(item.length * 0.78, item.length * 0.36, item.length * 0.28, item.length * 0.42, 0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hexToRgba(leafDark, 0.55);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(item.length * 0.82, 0);
    ctx.stroke();
    for (let k = 1; k <= 3; k += 1) {
      const vx = item.length * (0.18 + k * 0.16);
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.lineTo(vx + item.length * 0.12, -item.length * 0.13);
      ctx.moveTo(vx, 0);
      ctx.lineTo(vx + item.length * 0.12, item.length * 0.13);
      ctx.stroke();
    }
    ctx.restore();
  }

  const berries = [
    { x: 4, y: 16, r: 14 },
    { x: 26, y: 24, r: 12.5 },
    { x: 10, y: 34, r: 11.5 },
  ];
  for (const b of berries) {
    const grad = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
    grad.addColorStop(0, lighten(berry, 0.35));
    grad.addColorStop(0.55, berry);
    grad.addColorStop(1, darken(berry, 0.28));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export interface BowOptions {
  color: string;
  dark: string;
  light?: string;
}

/** A ribbon bow. `size` ≈ overall width in design pixels. */
export function drawBow(ctx: Ctx, cx: number, cy: number, size: number, { color, dark, light }: BowOptions): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 100;
  ctx.scale(s, s);

  // Tails
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.bezierCurveTo(-34, 36, -58, 64, -72, 96);
  ctx.lineTo(-36, 82);
  ctx.bezierCurveTo(-26, 54, -10, 30, 4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, 8);
  ctx.bezierCurveTo(34, 36, 58, 64, 72, 96);
  ctx.lineTo(36, 82);
  ctx.bezierCurveTo(26, 54, 10, 30, -4, 12);
  ctx.closePath();
  ctx.fill();

  // Loops
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.bezierCurveTo(-42, -60, -104, -62, -100, -10);
  ctx.bezierCurveTo(-98, 38, -44, 40, -4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.bezierCurveTo(42, -60, 104, -62, 100, -10);
  ctx.bezierCurveTo(98, 38, 44, 40, 4, 8);
  ctx.closePath();
  ctx.fill();

  // Creases
  ctx.strokeStyle = dark;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.bezierCurveTo(-42, -12, -62, -14, -78, -10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.bezierCurveTo(42, -12, 62, -14, 78, -10);
  ctx.stroke();

  // Highlights
  ctx.strokeStyle = light ?? lighten(color, 0.35);
  ctx.globalAlpha *= 0.65;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, -10);
  ctx.bezierCurveTo(-46, -36, -72, -40, -86, -32);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(26, -10);
  ctx.bezierCurveTo(46, -36, 72, -40, 86, -32);
  ctx.stroke();
  ctx.globalAlpha /= 0.65;

  // Knot
  ctx.fillStyle = dark;
  roundRectPath(ctx, -19, -21, 38, 44, 12);
  ctx.fill();
  ctx.fillStyle = color;
  roundRectPath(ctx, -13, -16, 26, 33, 9);
  ctx.fill();
  ctx.restore();
}

export interface GiftOptions {
  color: string;
  dark: string;
  ribbon: string;
  ribbonDark: string;
  /** Optional subtle pattern ("dots" | "stripes"). */
  pattern?: "dots" | "stripes";
}

/** A wrapped gift box resting on `bottomY`. `width` is the box width. */
export function drawGiftBox(
  ctx: Ctx,
  cx: number,
  bottomY: number,
  width: number,
  { color, dark, ribbon, ribbonDark, pattern }: GiftOptions,
): void {
  const bodyH = width * 0.72;
  const lidW = width * 1.1;
  const lidH = width * 0.2;
  const bodyX = cx - width / 2;
  const bodyY = bottomY - bodyH;
  const lidX = cx - lidW / 2;
  const lidY = bodyY - lidH + width * 0.03;

  // Soft ground shadow
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + width * 0.035, width * 0.64, width * 0.07, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Box body
  const bodyGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + width, bottomY);
  bodyGrad.addColorStop(0, lighten(color, 0.1));
  bodyGrad.addColorStop(0.55, color);
  bodyGrad.addColorStop(1, dark);
  fillRoundRect(ctx, bodyX, bodyY, width, bodyH, width * 0.06, bodyGrad);

  if (pattern === "stripes") {
    ctx.save();
    roundRectPath(ctx, bodyX, bodyY, width, bodyH, width * 0.06);
    ctx.clip();
    ctx.strokeStyle = hexToRgba("#ffffff", 0.17);
    ctx.lineWidth = width * 0.045;
    for (let x = bodyX - bodyH; x < bodyX + width + bodyH; x += width * 0.15) {
      ctx.beginPath();
      ctx.moveTo(x, bottomY);
      ctx.lineTo(x + bodyH, bodyY);
      ctx.stroke();
    }
    ctx.restore();
  } else if (pattern === "dots") {
    ctx.save();
    roundRectPath(ctx, bodyX, bodyY, width, bodyH, width * 0.06);
    ctx.clip();
    ctx.fillStyle = hexToRgba("#ffffff", 0.2);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        ctx.beginPath();
        ctx.arc(
          bodyX + width * (0.1 + col * 0.2) + (row % 2) * width * 0.08,
          bodyY + bodyH * (0.14 + row * 0.24),
          width * 0.022,
          0,
          TAU,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Body ribbon
  ctx.fillStyle = ribbon;
  ctx.fillRect(cx - width * 0.08, bodyY, width * 0.16, bodyH);
  ctx.fillStyle = hexToRgba("#ffffff", 0.2);
  ctx.fillRect(cx - width * 0.08, bodyY, width * 0.035, bodyH);

  // Lid
  const lidGrad = ctx.createLinearGradient(lidX, lidY, lidX + lidW, lidY + lidH);
  lidGrad.addColorStop(0, lighten(color, 0.16));
  lidGrad.addColorStop(0.6, color);
  lidGrad.addColorStop(1, dark);
  fillRoundRect(ctx, lidX, lidY, lidW, lidH, width * 0.06, lidGrad);
  ctx.fillStyle = ribbon;
  ctx.fillRect(cx - width * 0.085, lidY, width * 0.17, lidH);
  ctx.fillStyle = hexToRgba("#000000", 0.1);
  ctx.fillRect(lidX, lidY + lidH - width * 0.025, lidW, width * 0.025);

  // Bow
  drawBow(ctx, cx, lidY + width * 0.01, width * 0.48, {
    color: ribbon,
    dark: ribbonDark,
    light: lighten(ribbon, 0.4),
  });
}

export interface StringLightsOptions {
  colors: string[];
  sag: number;
  bulbRadius: number;
  wireColor?: string;
  glow?: boolean;
  /** Skip this fraction at each end so the first/last bulbs aren't glued to the wall. */
  inset?: number;
}

/** A gently sagging garland with glowing bulbs. */
export function drawStringLights(
  ctx: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  count: number,
  { colors, sag, bulbRadius, wireColor = "#1B2A24", glow = true, inset = 0.5 }: StringLightsOptions,
): void {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + sag * 2;
  const pointAt = (t: number) => {
    const mt = 1 - t;
    return {
      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
    };
  };
  const tangentAt = (t: number) => {
    const dx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
    const dy = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  };

  // Wire
  ctx.save();
  ctx.strokeStyle = wireColor;
  ctx.lineWidth = Math.max(2, bulbRadius * 0.2);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();

  // A tiny highlight on the wire
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = Math.max(1, bulbRadius * 0.08);
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 1.5);
  ctx.quadraticCurveTo(cx, cy - 1.5, x2, y2 - 1.5);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < count; i += 1) {
    const t = inset + ((1 - inset * 2) * (i + 0.5)) / count;
    const p = pointAt(t);
    const tangent = tangentAt(t);
    const angle = Math.atan2(tangent.y, tangent.x);
    // Downward normal
    const nx = -Math.sin(angle) * -1;
    const ny = Math.cos(angle) * -1;
    // For a left→right wire, (sin, -cos) points down. Fall back to straight down when flipped.
    const downX = nx;
    const downY = ny;
    const sign = downY < 0 ? -1 : 1;

    const color = colors[i % colors.length];
    const bx = p.x + downX * sign * bulbRadius * 0.95;
    const by = p.y + downY * sign * bulbRadius * 0.95;

    // Socket
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);
    ctx.fillStyle = "#26352F";
    roundRectPath(ctx, -bulbRadius * 0.34, -bulbRadius * 0.08, bulbRadius * 0.68, bulbRadius * 0.42, bulbRadius * 0.1);
    ctx.fill();
    ctx.fillStyle = "#C9A961";
    ctx.fillRect(-bulbRadius * 0.26, bulbRadius * 0.2, bulbRadius * 0.52, bulbRadius * 0.16);
    ctx.restore();

    // Bulb
    ctx.save();
    if (glow) {
      ctx.shadowColor = hexToRgba(color, 0.85);
      ctx.shadowBlur = bulbRadius * 2.2;
    }
    const grad = ctx.createRadialGradient(
      bx - bulbRadius * 0.28,
      by - bulbRadius * 0.32,
      bulbRadius * 0.08,
      bx,
      by,
      bulbRadius * 1.15,
    );
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(0.28, lighten(color, 0.45));
    grad.addColorStop(0.7, color);
    grad.addColorStop(1, darken(color, 0.18));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, bulbRadius * 0.8, bulbRadius, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Glass highlight
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(bx - bulbRadius * 0.25, by - bulbRadius * 0.34, bulbRadius * 0.16, bulbRadius * 0.27, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** A corner flourish that curls inward. `flipX`/`flipY` mirror it for each corner. */
export function drawCornerFlourish(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  flipX: number,
  flipY: number,
  color: string,
  lineWidth = 3,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX * (size / 100), flipY * (size / 100));
  ctx.strokeStyle = color;
  ctx.lineWidth = (lineWidth * 100) / size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(2, 102);
  ctx.bezierCurveTo(5, 58, 28, 20, 92, 6);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(20, 62);
  ctx.bezierCurveTo(22, 40, 42, 24, 64, 22);
  ctx.bezierCurveTo(50, 28, 42, 40, 46, 48);
  ctx.bezierCurveTo(50, 56, 62, 52, 60, 42);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(22, 76, 4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(76, 22, 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A small postmark made of concentric rings, used on the vintage frame. */
export function drawPostmark(
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha = 0.6,
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = radius * 0.055;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.74, 0, TAU);
  ctx.stroke();

  // Wavy cancellation lines
  ctx.lineWidth = radius * 0.045;
  ctx.lineCap = "round";
  for (let line = 0; line < 3; line += 1) {
    const y = cy - radius * 0.36 + line * radius * 0.36;
    ctx.beginPath();
    for (let i = 0; i <= 26; i += 1) {
      const px = cx + radius * 1.08 + (i / 26) * radius * 1.7;
      const py = y + Math.sin((i / 26) * Math.PI * 4 + line * 0.8) * radius * 0.09;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}
