import { DEFAULT_FOOTER, type FilterId, type FrameId } from "../types";
import { formatPrintDate } from "../utils";
import {
  TAU,
  clamp,
  drawBow,
  drawCornerFlourish,
  drawDiamond,
  drawFittedText,
  drawGiftBox,
  drawHeart,
  drawHolly,
  drawPostmark,
  drawSnowflake,
  drawSparkle,
  drawStar,
  drawStringLights,
  ensureCanvasFonts,
  fillRoundRect,
  getCanvasFonts,
  hexToRgba,
  measureSpacedText,
  roundRectPath,
  seededRandom,
  setFont,
  strokeRoundRect,
  drawSpacedText,
  type Ctx,
} from "./draw";
import { applyPixelFilter, drawFilterOverlays } from "./filters";

/* -------------------------------------------------------------------------- */
/*  Geometry                                                                  */
/* -------------------------------------------------------------------------- */

export interface Slot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  kind: "strip" | "single";
  W: number;
  H: number;
  photoW: number;
  photoH: number;
  slots: Slot[];
  headerH: number;
  footerY: number;
  titleY: number;
  subtitleY: number;
  dividerY: number;
  footerTitleY: number;
  footerSubY: number;
  footerOrnamentY: number;
}

const STRIP_PHOTO_W = 1280;
const STRIP_PHOTO_H = 960;
const STRIP_SLOT_Y = [324, 1328, 2332, 3336];

export const STRIP_LAYOUT: Layout = {
  kind: "strip",
  W: 1600,
  H: 4700,
  photoW: STRIP_PHOTO_W,
  photoH: STRIP_PHOTO_H,
  slots: STRIP_SLOT_Y.map((y) => ({ x: 160, y, w: STRIP_PHOTO_W, h: STRIP_PHOTO_H })),
  headerH: 324,
  footerY: 4296,
  titleY: 158,
  subtitleY: 238,
  dividerY: 4354,
  footerTitleY: 4468,
  footerSubY: 4546,
  footerOrnamentY: 4616,
};

export const SINGLE_LAYOUT: Layout = {
  kind: "single",
  W: 1400,
  H: 1600,
  photoW: 1200,
  photoH: 900,
  slots: [{ x: 100, y: 150, w: 1200, h: 900 }],
  headerH: 150,
  footerY: 1050,
  titleY: 96,
  subtitleY: 131,
  dividerY: 1126,
  footerTitleY: 1306,
  footerSubY: 1394,
  footerOrnamentY: 1494,
};

export const STRIP_DIMENSIONS = { width: STRIP_LAYOUT.W, height: STRIP_LAYOUT.H };
export const SINGLE_DIMENSIONS = { width: SINGLE_LAYOUT.W, height: SINGLE_LAYOUT.H };

export interface KeepsakeOptions {
  frameId: FrameId;
  filterId: FilterId;
  footer: string;
  /** Unix timestamp in ms. */
  createdAt: number;
  /** Render scale relative to full print resolution. Defaults to 1. */
  scale?: number;
}

/* -------------------------------------------------------------------------- */
/*  Palette                                                                   */
/* -------------------------------------------------------------------------- */

const PALETTE = {
  forest: "#123C2F",
  forestDeep: "#0A241C",
  forestMid: "#1A4D3D",
  forestLight: "#2E6B52",
  cream: "#FFF8ED",
  creamWarm: "#F4E8D2",
  berry: "#B94B4B",
  berryDark: "#8F3535",
  gold: "#D6B56D",
  goldLight: "#EAD6A8",
  white: "#FFFFFF",
  snowyInk: "#3F566B",
  snowyMuted: "#7C90A4",
  vintageInk: "#5A3327",
  vintageRed: "#7C2F2A",
  vintageBrown: "#5C3A2A",
  vintageGold: "#B98A4C",
  sweetRed: "#B94B4B",
  sweetPink: "#F4B6C2",
  sweetRose: "#C17B86",
};

const BRIGHT_COLORS = ["#F2C14E", "#E4572E", "#4FB3A9", "#F28CA5", "#FFF8ED", "#D6B56D"];
const SWEET_COLORS = ["#F4B6C2", "#E8A5B1", "#C95E6D", "#F8D7D3", "#D6B56D"];

/* -------------------------------------------------------------------------- */
/*  Shared helpers                                                            */
/* -------------------------------------------------------------------------- */

function matPadding(frameId: FrameId): number {
  switch (frameId) {
    case "classic":
      return 14;
    case "snowy":
      return 16;
    case "bright":
      return 14;
    case "vintage":
      return 16;
    case "sweet":
      return 16;
  }
}

function photoRadius(frameId: FrameId): number {
  switch (frameId) {
    case "classic":
      return 6;
    case "snowy":
      return 12;
    case "bright":
      return 12;
    case "vintage":
      return 3;
    case "sweet":
      return 14;
  }
}

function safeFooter(footer: string): string {
  return footer.trim() || DEFAULT_FOOTER;
}

function cleanDate(createdAt: number): string {
  return formatPrintDate(Number.isFinite(createdAt) ? createdAt : Date.now());
}

/** Draws a flipped (mirrored horizontally around `axisX`) ornament. */
function mirrored(ctx: Ctx, axisX: number, fn: () => void): void {
  ctx.save();
  ctx.translate(axisX * 2, 0);
  ctx.scale(-1, 1);
  fn();
  ctx.restore();
}

function drawConfettiPiece(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  color: string,
  shape: number,
  rotation: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  switch (shape % 4) {
    case 0: {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.42, 0, TAU);
      ctx.fill();
      break;
    }
    case 1: {
      fillRoundRect(ctx, -size * 0.5, -size * 0.26, size, size * 0.52, size * 0.16, color);
      break;
    }
    case 2: {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.52);
      ctx.lineTo(size * 0.5, size * 0.38);
      ctx.lineTo(-size * 0.5, size * 0.38);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      drawSparkle(ctx, 0, 0, size * 0.66);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawMiniTree(ctx: Ctx, cx: number, baseY: number, height: number): void {
  const width = height * 0.62;
  ctx.save();
  // Trunk
  ctx.fillStyle = "#6B4030";
  ctx.fillRect(cx - width * 0.07, baseY - height * 0.16, width * 0.14, height * 0.16);

  // Tiers
  const tiers = [
    { y: baseY - height * 0.12, w: width, h: height * 0.34, color: "#245C46" },
    { y: baseY - height * 0.36, w: width * 0.78, h: height * 0.32, color: "#2E6B52" },
    { y: baseY - height * 0.58, w: width * 0.56, h: height * 0.3, color: "#3A7C61" },
  ];
  for (const tier of tiers) {
    ctx.fillStyle = tier.color;
    ctx.beginPath();
    ctx.moveTo(cx, tier.y - tier.h);
    ctx.quadraticCurveTo(cx + tier.w * 0.26, tier.y - tier.h * 0.36, cx + tier.w * 0.5, tier.y);
    ctx.quadraticCurveTo(cx, tier.y - tier.h * 0.1, cx - tier.w * 0.5, tier.y);
    ctx.quadraticCurveTo(cx - tier.w * 0.26, tier.y - tier.h * 0.36, cx, tier.y - tier.h);
    ctx.closePath();
    ctx.fill();
  }

  // Tiny ornaments
  ctx.fillStyle = "#C24E4E";
  ctx.beginPath();
  ctx.arc(cx - width * 0.1, baseY - height * 0.3, width * 0.045, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#D6B56D";
  ctx.beginPath();
  ctx.arc(cx + width * 0.08, baseY - height * 0.46, width * 0.04, 0, TAU);
  ctx.fill();

  // Star
  ctx.fillStyle = "#D6B56D";
  drawStar(ctx, cx, baseY - height * 0.88, height * 0.085, height * 0.036);
  ctx.fill();
  ctx.restore();
}

function drawPostageStamp(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.shadowColor = "rgba(50, 28, 16, 0.28)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  const r = Math.min(w, h) * 0.058;
  const step = r * 1.72;
  ctx.fillStyle = "#F5E8D2";
  const dot = (px: number, py: number) => {
    ctx.beginPath();
    ctx.arc(px, py, r, 0, TAU);
    ctx.fill();
  };
  for (let px = x; px <= x + w + 0.5; px += step) {
    dot(px, y);
    dot(px, y + h);
  }
  for (let py = y; py <= y + h + 0.5; py += step) {
    dot(x, py);
    dot(x + w, py);
  }
  ctx.fillRect(x + r * 0.55, y + r * 0.55, w - r * 1.1, h - r * 1.1);
  ctx.restore();

  // Inner linework
  ctx.save();
  ctx.strokeStyle = PALETTE.vintageRed;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + r * 1.75, y + r * 1.75, w - r * 3.5, h - r * 3.5);

  ctx.fillStyle = PALETTE.vintageRed;
  setFont(ctx, { size: h * 0.095, weight: 700, family: "sans" });
  drawSpacedText(ctx, "DEC 25", x + w / 2, y + h * 0.2, { spacing: h * 0.014 });
  setFont(ctx, { size: h * 0.068, weight: 700, family: "sans" });
  ctx.fillStyle = hexToRgba(PALETTE.vintageInk, 0.78);
  drawSpacedText(ctx, "POSTAGE", x + w / 2, y + h * 0.315, { spacing: h * 0.012 });

  drawMiniTree(ctx, x + w / 2, y + h - r * 2.3, h * 0.48);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*  Backgrounds                                                               */
/* -------------------------------------------------------------------------- */

function drawClassicBackground(ctx: Ctx, layout: Layout): void {
  const { W, H } = layout;
  const grad = ctx.createRadialGradient(W / 2, H * 0.4, H * 0.04, W / 2, H * 0.48, H * 0.72);
  grad.addColorStop(0, "#1D5744");
  grad.addColorStop(0.5, PALETTE.forest);
  grad.addColorStop(1, "#0A271F");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Quiet diamond lattice
  ctx.save();
  ctx.strokeStyle = "rgba(214, 181, 109, 0.075)";
  ctx.lineWidth = 1.5;
  const step = 86;
  for (let row = 0; row <= Math.ceil(H / step); row += 1) {
    for (let col = 0; col <= Math.ceil(W / step); col += 1) {
      drawDiamond(ctx, col * step + (row % 2) * (step / 2), row * step, 15);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Border: berry band, gold rule, fine inner line
  ctx.strokeStyle = PALETTE.berry;
  ctx.lineWidth = 24;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = hexToRgba(PALETTE.berryDark, 0.65);
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.strokeStyle = "rgba(255, 248, 237, 0.32)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(49, 49, W - 98, H - 98);
}

function drawSnowyBackground(ctx: Ctx, layout: Layout): void {
  const { W, H } = layout;
  const grad = ctx.createLinearGradient(0, 0, W * 0.35, H);
  grad.addColorStop(0, "#FFFFFF");
  grad.addColorStop(0.45, "#F7FAFC");
  grad.addColorStop(1, "#E4EDF3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.18, H * 0.1, 20, W * 0.18, H * 0.1, H * 0.5);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  glow.addColorStop(0.45, "rgba(255, 255, 255, 0.3)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const frost = ctx.createRadialGradient(W * 0.9, H * 0.92, 30, W * 0.9, H * 0.92, H * 0.48);
  frost.addColorStop(0, "rgba(190, 214, 232, 0.45)");
  frost.addColorStop(1, "rgba(190, 214, 232, 0)");
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, W, H);

  // Tiny icy speckles
  const random = seededRandom(1203);
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  for (let i = 0; i < 150; i += 1) {
    ctx.globalAlpha = 0.2 + random() * 0.55;
    ctx.beginPath();
    ctx.arc(random() * W, random() * H, 1 + random() * 3.4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Soft silver borders
  ctx.strokeStyle = "#C3D1DC";
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 3;
  ctx.strokeRect(29, 29, W - 58, H - 58);
  ctx.strokeStyle = "#C9D6E0";
  ctx.lineWidth = 2;
  ctx.strokeRect(43, 43, W - 86, H - 86);
}

function drawBrightBackground(ctx: Ctx, layout: Layout): void {
  const { W, H } = layout;
  const grad = ctx.createRadialGradient(W / 2, H * 0.34, H * 0.04, W / 2, H * 0.48, H * 0.74);
  grad.addColorStop(0, "#195342");
  grad.addColorStop(0.5, "#103B2F");
  grad.addColorStop(1, "#09261E");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Confetti in the margins and header/footer — never over the faces.
  const random = seededRandom(4411);
  const sides = layout.kind === "strip" ? layout.footerY - 280 : 400;
  for (let i = 0; i < 64; i += 1) {
    const left = i % 2 === 0;
    const x = left ? 64 + random() * 54 : W - 64 - random() * 54;
    const y = 300 + random() * sides;
    const size = 11 + random() * 14;
    drawConfettiPiece(
      ctx,
      x,
      y,
      size,
      BRIGHT_COLORS[Math.floor(random() * BRIGHT_COLORS.length)],
      Math.floor(random() * 4),
      random() * TAU,
    );
  }
  // Header confetti at the outer corners
  for (let i = 0; i < 16; i += 1) {
    const left = i % 2 === 0;
    const x = left ? 74 + random() * 90 : W - 74 - random() * 90;
    const y = 96 + random() * 160;
    drawConfettiPiece(
      ctx,
      x,
      y,
      10 + random() * 12,
      BRIGHT_COLORS[Math.floor(random() * BRIGHT_COLORS.length)],
      Math.floor(random() * 4),
      random() * TAU,
    );
  }
  // Footer confetti hugging the outer margins so it never fights the caption
  for (let i = 0; i < 26; i += 1) {
    const left = i % 2 === 0;
    const x = left ? 66 + random() * 62 : W - 66 - random() * 62;
    const y = layout.dividerY + 20 + random() * (H - layout.dividerY - 130);
    drawConfettiPiece(
      ctx,
      x,
      y,
      10 + random() * 13,
      BRIGHT_COLORS[Math.floor(random() * BRIGHT_COLORS.length)],
      Math.floor(random() * 4),
      random() * TAU,
    );
  }

  // Gold keyline + multicolour marquee dots
  ctx.strokeStyle = hexToRgba(PALETTE.gold, 0.9);
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  const spacing = 62;
  const inset = 45;
  let index = 0;
  const dot = (x: number, y: number) => {
    ctx.fillStyle = BRIGHT_COLORS[index % BRIGHT_COLORS.length];
    ctx.beginPath();
    ctx.arc(x, y, 6.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(x - 1.8, y - 1.8, 1.8, 0, TAU);
    ctx.fill();
    index += 1;
  };
  for (let x = inset; x <= W - inset + 0.5; x += spacing) {
    dot(x, inset);
    dot(x, H - inset);
  }
  for (let y = inset + spacing; y <= H - inset - spacing + 0.5; y += spacing) {
    dot(inset, y);
    dot(W - inset, y);
  }
}

function drawVintageBackground(ctx: Ctx, layout: Layout): void {
  const { W, H } = layout;
  const grad = ctx.createLinearGradient(0, 0, W * 0.3, H);
  grad.addColorStop(0, "#F1E2C8");
  grad.addColorStop(0.5, "#E8D2AF");
  grad.addColorStop(1, "#DCC19A");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const light = ctx.createRadialGradient(W * 0.5, H * 0.42, H * 0.08, W * 0.5, H * 0.48, H * 0.72);
  light.addColorStop(0, "rgba(255, 246, 228, 0.55)");
  light.addColorStop(0.55, "rgba(255, 240, 215, 0.1)");
  light.addColorStop(1, "rgba(86, 48, 28, 0.32)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, W, H);

  // Aged paper speckles & fibres
  const random = seededRandom(1957);
  for (let i = 0; i < 900; i += 1) {
    const dark = random() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(96, 60, 34, ${0.03 + random() * 0.06})`
      : `rgba(255, 248, 232, ${0.04 + random() * 0.07})`;
    const size = 1 + random() * 3.2;
    ctx.fillRect(random() * W, random() * H, size, size);
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 120; i += 1) {
    const x = random() * W;
    const y = random() * H;
    ctx.strokeStyle = `rgba(98, 62, 38, ${0.03 + random() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10 + random() * 26, y + (random() - 0.5) * 5);
    ctx.stroke();
  }

  // Letterpress border
  ctx.strokeStyle = PALETTE.vintageBrown;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.strokeStyle = "#8C3B32";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = hexToRgba(PALETTE.vintageGold, 0.9);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(46, 46, W - 92, H - 92);
}

function drawSweetBackground(ctx: Ctx, layout: Layout): void {
  const { W, H } = layout;
  const grad = ctx.createLinearGradient(0, 0, W * 0.4, H);
  grad.addColorStop(0, "#FFF9F3");
  grad.addColorStop(0.5, "#FFF1E9");
  grad.addColorStop(1, "#FFE4DF");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const blush = ctx.createRadialGradient(W * 0.86, H * 0.08, 20, W * 0.86, H * 0.08, H * 0.5);
  blush.addColorStop(0, "rgba(244, 182, 194, 0.4)");
  blush.addColorStop(1, "rgba(244, 182, 194, 0)");
  ctx.fillStyle = blush;
  ctx.fillRect(0, 0, W, H);

  const cream = ctx.createRadialGradient(W * 0.1, H * 0.94, 20, W * 0.1, H * 0.94, H * 0.42);
  cream.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  cream.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);

  // Vertical blush ribbons along the side margins
  ctx.save();
  ctx.fillStyle = "rgba(244, 182, 194, 0.2)";
  const bands = [62, 80, 90, 112];
  for (const bandX of bands) {
    ctx.fillRect(bandX, 46, 8, H - 92);
    ctx.fillRect(W - bandX - 8, 46, 8, H - 92);
  }
  ctx.restore();

  // Scattered little hearts and dots
  const random = seededRandom(2025);
  const marginOnly = layout.kind === "strip";
  for (let i = 0; i < 70; i += 1) {
    let x: number;
    let y: number;
    if (marginOnly) {
      if (i < 40) {
        x = i % 2 === 0 ? 68 + random() * 42 : W - 68 - random() * 42;
        y = 320 + random() * (layout.footerY - 380);
      } else {
        x = 90 + random() * (W - 180);
        y = random() > 0.5 ? 70 + random() * 200 : layout.footerY + 40 + random() * (H - layout.footerY - 90);
      }
    } else {
      x = 64 + random() * (W - 128);
      y = random() > 0.5 ? 46 + random() * 82 : layout.footerY + 110 + random() * 430;
      if (x > 160 && x < W - 160 && y < 132) x = x < W / 2 ? 72 : W - 72;
    }
    const color = SWEET_COLORS[Math.floor(random() * SWEET_COLORS.length)];
    ctx.save();
    ctx.globalAlpha = 0.25 + random() * 0.32;
    ctx.fillStyle = color;
    if (random() > 0.4) {
      drawHeart(ctx, x, y, 7 + random() * 7, (random() - 0.5) * 0.6);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + random() * 2.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Borders: blush band, cream line, berry keyline
  ctx.strokeStyle = PALETTE.sweetPink;
  ctx.lineWidth = 22;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.strokeStyle = "#FFF9F3";
  ctx.lineWidth = 3;
  ctx.strokeRect(27, 27, W - 54, H - 54);
  ctx.strokeStyle = hexToRgba("#C64B5A", 0.9);
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);
}

function drawBackground(ctx: Ctx, layout: Layout, frameId: FrameId): void {
  switch (frameId) {
    case "classic":
      drawClassicBackground(ctx, layout);
      break;
    case "snowy":
      drawSnowyBackground(ctx, layout);
      break;
    case "bright":
      drawBrightBackground(ctx, layout);
      break;
    case "vintage":
      drawVintageBackground(ctx, layout);
      break;
    case "sweet":
      drawSweetBackground(ctx, layout);
      break;
  }
}

/* -------------------------------------------------------------------------- */
/*  Photo mats (before the photo)                                             */
/* -------------------------------------------------------------------------- */

function drawPhotoMat(ctx: Ctx, layout: Layout, frameId: FrameId, slot: Slot): void {
  const pad = matPadding(frameId);
  const mx = slot.x - pad;
  const my = slot.y - pad;
  const mw = slot.w + pad * 2;
  const mh = slot.h + pad * 2;

  ctx.save();
  switch (frameId) {
    case "classic": {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 11;
      fillRoundRect(ctx, mx, my, mw, mh, 16, PALETTE.cream);
      ctx.restore();
      strokeRoundRect(ctx, mx, my, mw, mh, 16, PALETTE.berry, 5);
      strokeRoundRect(ctx, mx + 9, my + 9, mw - 18, mh - 18, 9, PALETTE.gold, 2);
      break;
    }

    case "snowy": {
      ctx.save();
      ctx.shadowColor = "rgba(64, 94, 120, 0.24)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      fillRoundRect(ctx, mx, my, mw, mh, 24, "#FFFFFF");
      ctx.restore();
      strokeRoundRect(ctx, mx, my, mw, mh, 24, "#D6E1EA", 2.5);
      break;
    }

    case "bright": {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 11;
      fillRoundRect(ctx, mx, my, mw, mh, 22, PALETTE.cream);
      ctx.restore();
      const border = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
      border.addColorStop(0, "#F2C14E");
      border.addColorStop(0.35, "#E4572E");
      border.addColorStop(0.65, "#F28CA5");
      border.addColorStop(1, "#4FB3A9");
      strokeRoundRect(ctx, mx, my, mw, mh, 22, border, 5.5);
      strokeRoundRect(ctx, mx + 9, my + 9, mw - 18, mh - 18, 14, "rgba(18, 60, 47, 0.14)", 1.5);
      break;
    }

    case "vintage": {
      ctx.save();
      ctx.shadowColor = "rgba(50, 28, 16, 0.34)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 9;
      fillRoundRect(ctx, mx, my, mw, mh, 6, "#F4E8D2");
      ctx.restore();
      strokeRoundRect(ctx, mx, my, mw, mh, 6, "#7A4B36", 2.2);
      strokeRoundRect(ctx, mx + 8, my + 8, mw - 16, mh - 16, 3, "rgba(185, 138, 76, 0.75)", 1.5);
      break;
    }

    case "sweet": {
      ctx.save();
      ctx.shadowColor = "rgba(150, 62, 82, 0.24)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 11;
      fillRoundRect(ctx, mx, my, mw, mh, 24, "#FFFFFF");
      ctx.restore();
      strokeRoundRect(ctx, mx, my, mw, mh, 24, PALETTE.sweetPink, 5);
      strokeRoundRect(ctx, mx + 9, my + 9, mw - 18, mh - 18, 15, "rgba(185, 75, 75, 0.32)", 1.5);
      break;
    }
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*  Photo painting                                                            */
/* -------------------------------------------------------------------------- */

function drawPhoto(
  ctx: Ctx,
  layout: Layout,
  frameId: FrameId,
  slot: Slot,
  image: HTMLImageElement,
  filterId: FilterId,
  index: number,
  scale: number,
): void {
  const radius = photoRadius(frameId);
  const offW = Math.max(2, Math.round(slot.w * scale));
  const offH = Math.max(2, Math.round(slot.h * scale));
  const offscreen = document.createElement("canvas");
  offscreen.width = offW;
  offscreen.height = offH;
  const octx = offscreen.getContext("2d", { willReadFrequently: true });
  if (!octx) return;

  // Cover-crop the 4:3 capture into the slot
  const imgW = image.naturalWidth || image.width;
  const imgH = image.naturalHeight || image.height;
  const cover = Math.max(offW / imgW, offH / imgH);
  const sourceW = offW / cover;
  const sourceH = offH / cover;
  const sourceX = (imgW - sourceW) / 2;
  const sourceY = (imgH - sourceH) / 2;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(image, sourceX, sourceY, sourceW, sourceH, 0, 0, offW, offH);

  applyPixelFilter(octx, offW, offH, filterId);

  ctx.save();
  roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(offscreen, slot.x, slot.y, slot.w, slot.h);

  drawFilterOverlays(ctx, slot, filterId, index + 3);

  // Hairline inner rim
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 2;
  roundRectPath(ctx, slot.x + 1, slot.y + 1, slot.w - 2, slot.h - 2, Math.max(0, radius - 1));
  ctx.stroke();
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*  Photo accents (after the photo)                                           */
/* -------------------------------------------------------------------------- */

function drawWashiTape(
  ctx: Ctx,
  cx: number,
  cy: number,
  width: number,
  height: number,
  angle: number,
  fill: string,
  pattern: "stripes" | "dots" | "hearts",
  accent = "rgba(255, 255, 255, 0.55)",
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = "rgba(30, 40, 50, 0.16)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  fillRoundRect(ctx, -width / 2, -height / 2, width, height, 3, fill);
  ctx.shadowColor = "transparent";

  ctx.save();
  roundRectPath(ctx, -width / 2, -height / 2, width, height, 3);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  if (pattern === "stripes") {
    ctx.lineWidth = 4;
    for (let x = -width / 2 - height; x < width / 2 + height; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, height / 2);
      ctx.lineTo(x + height, -height / 2);
      ctx.stroke();
    }
  } else if (pattern === "dots") {
    const stepX = 20;
    for (let row = 0; row < 2; row += 1) {
      for (let x = -width / 2 + 10 + row * 10; x < width / 2; x += stepX) {
        ctx.beginPath();
        ctx.arc(x, row === 0 ? -height * 0.18 : height * 0.2, 3.2, 0, TAU);
        ctx.fill();
      }
    }
  } else {
    for (let x = -width / 2 + 16; x < width / 2; x += 26) {
      drawHeart(ctx, x, 0, height * 0.2, 0);
    }
  }
  ctx.restore();
  ctx.restore();
}

function drawPhotoAccents(
  ctx: Ctx,
  layout: Layout,
  frameId: FrameId,
  slot: Slot,
  index: number,
): void {
  const pad = matPadding(frameId);
  const mx = slot.x - pad;
  const my = slot.y - pad;
  const mw = slot.w + pad * 2;
  const mh = slot.h + pad * 2;
  const isStrip = layout.kind === "strip";

  switch (frameId) {
    case "classic": {
      ctx.save();
      ctx.fillStyle = PALETTE.gold;
      drawSparkle(ctx, mx + 2, my + 2, isStrip ? 15 : 17);
      ctx.fill();
      ctx.fillStyle = PALETTE.goldLight;
      drawSparkle(ctx, mx + mw - 2, my + mh - 2, isStrip ? 9 : 11);
      ctx.fill();
      ctx.fillStyle = "rgba(18, 60, 47, 0.4)";
      roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, photoRadius(frameId));
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case "snowy": {
      // Frosted washi tape at the top of every print
      drawWashiTape(
        ctx,
        slot.x + slot.w / 2,
        my + 3,
        isStrip ? 140 : 184,
        isStrip ? 34 : 42,
        -0.05,
        "rgba(176, 204, 224, 0.62)",
        "stripes",
        "rgba(255, 255, 255, 0.42)",
      );
      // Snowflake sticker on the bottom-right corner
      const sx = mx + mw - 3;
      const sy = my + mh - 3;
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(70, 100, 125, 0.25)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, isStrip ? 20 : 23, 0, TAU);
      ctx.fill();
      ctx.restore();
      drawSnowflake(ctx, sx, sy, isStrip ? 14 : 16, {
        color: "#7E9BB1",
        lineWidth: 2.4,
        rotation: index * 0.35 + 0.2,
      });
      break;
    }

    case "bright": {
      const colors = ["#F2C14E", "#F28CA5", "#4FB3A9", "#E4572E"];
      const corners: Array<[number, number, string]> = [
        [mx + 2, my + 2, colors[index % colors.length]],
        [mx + mw - 2, my + mh - 2, colors[(index + 1) % colors.length]],
      ];
      for (const [bx, by, color] of corners) {
        ctx.save();
        ctx.shadowColor = hexToRgba(color, 0.8);
        ctx.shadowBlur = 14;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(bx, by, isStrip ? 10 : 12, 0, TAU);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(bx - 3, by - 3, isStrip ? 3 : 3.6, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(10, 36, 28, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, isStrip ? 10 : 12, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255, 248, 237, 0.85)";
      drawSparkle(ctx, mx + mw - 6, my + 6, isStrip ? 9 : 11);
      ctx.fill();
      break;
    }

    case "vintage": {
      const c = isStrip ? 54 : 64;
      const corner = (points: Array<[number, number]>) => {
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
        ctx.closePath();
        ctx.fillStyle = "#6B4030";
        ctx.fill();
        ctx.strokeStyle = "rgba(214, 181, 109, 0.5)";
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      corner([
        [slot.x - 3, slot.y - 3],
        [slot.x + c, slot.y - 3],
        [slot.x - 3, slot.y + c],
      ]);
      corner([
        [slot.x + slot.w + 3, slot.y - 3],
        [slot.x + slot.w + 3 - c, slot.y - 3],
        [slot.x + slot.w + 3, slot.y + c],
      ]);
      corner([
        [slot.x - 3, slot.y + slot.h + 3],
        [slot.x + c, slot.y + slot.h + 3],
        [slot.x - 3, slot.y + slot.h + 3 - c],
      ]);
      corner([
        [slot.x + slot.w + 3, slot.y + slot.h + 3],
        [slot.x + slot.w + 3 - c, slot.y + slot.h + 3],
        [slot.x + slot.w + 3, slot.y + slot.h + 3 - c],
      ]);

      ctx.strokeStyle = "rgba(72, 42, 28, 0.4)";
      ctx.lineWidth = 2;
      roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, photoRadius(frameId));
      ctx.stroke();
      break;
    }

    case "sweet": {
      const tapeW = isStrip ? 104 : 124;
      const tapeH = isStrip ? 28 : 34;
      drawWashiTape(
        ctx,
        mx + 20,
        my + 18,
        tapeW,
        tapeH,
        -Math.PI / 4,
        "rgba(244, 182, 194, 0.86)",
        "hearts",
        "rgba(255, 255, 255, 0.8)",
      );
      drawWashiTape(
        ctx,
        mx + mw - 20,
        my + 18,
        tapeW,
        tapeH,
        Math.PI / 4,
        "rgba(244, 182, 194, 0.86)",
        "hearts",
        "rgba(255, 255, 255, 0.8)",
      );

      // Little heart seal at the bottom-right
      const hx = mx + mw - 3;
      const hy = my + mh - 3;
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(150, 62, 82, 0.22)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.arc(hx, hy, isStrip ? 20 : 23, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.berry;
      drawHeart(ctx, hx, hy + 1, isStrip ? 11 : 13);
      break;
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Foreground — Classic Christmas                                            */
/* -------------------------------------------------------------------------- */

function foregroundClassic(ctx: Ctx, layout: Layout, footer: string, date: string): void {
  const { W, H, kind } = layout;
  const isStrip = kind === "strip";

  // Header
  if (isStrip) {
    ctx.fillStyle = "rgba(234, 214, 168, 0.92)";
    setFont(ctx, { size: 23, weight: 700, family: "sans" });
    drawSpacedText(ctx, "OUR LITTLE", W / 2, 66, { spacing: 9.5 });

    ctx.strokeStyle = "rgba(214, 181, 109, 0.55)";
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      const x1 = W / 2 + dir * 190;
      const x2 = W / 2 + dir * 330;
      ctx.beginPath();
      ctx.moveTo(x1, 58);
      ctx.lineTo(x2, 58);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      drawSparkle(ctx, x2 + dir * 16, 58, 9);
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.cream;
    drawFittedText(ctx, "MERRY CHRISTMAS", W / 2, 152, {
      size: 94,
      minSize: 64,
      weight: 700,
      family: "serif",
      spacing: 6,
      maxWidth: 1180,
    });

    ctx.fillStyle = PALETTE.goldLight;
    setFont(ctx, { size: 64, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("together", W / 2, 244);
  } else {
    ctx.fillStyle = PALETTE.cream;
    drawFittedText(ctx, "MERRY CHRISTMAS", W / 2, 94, {
      size: 58,
      minSize: 42,
      weight: 700,
      family: "serif",
      spacing: 4.6,
      maxWidth: 1000,
    });
    drawHolly(ctx, 104, 70, 68, { rotation: 0.15 });
    mirrored(ctx, W / 2, () => drawHolly(ctx, 104, 70, 68, { rotation: 0.15 }));
  }

  // Strip top-corner holly
  if (isStrip) {
    drawHolly(ctx, 96, 84, 80, { rotation: 0.18 });
    mirrored(ctx, W / 2, () => drawHolly(ctx, 96, 84, 80, { rotation: 0.18 }));
  }

  // Side stars in the green margins
  const sideCount = isStrip ? 4 : 2;
  for (let i = 0; i < sideCount; i += 1) {
    const y = isStrip ? 760 + i * 1060 : 700 + i * 300;
    for (const side of [0, 1]) {
      const x = side === 0 ? 74 : W - 74;
      ctx.save();
      ctx.fillStyle = hexToRgba(PALETTE.gold, 0.85);
      drawStar(ctx, x, y, 13, 5.5, 5, -Math.PI / 2 + i * 0.4);
      ctx.fill();
      ctx.fillStyle = hexToRgba(PALETTE.goldLight, 0.7);
      drawSparkle(ctx, x + (side === 0 ? 18 : -18), y + 28, 7);
      ctx.fill();
      ctx.fillStyle = hexToRgba(PALETTE.berry, 0.9);
      ctx.beginPath();
      ctx.arc(x - (side === 0 ? 10 : -10), y - 26, 4.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  // Footer divider with holly
  const divY = layout.dividerY;
  ctx.save();
  ctx.strokeStyle = "rgba(214, 181, 109, 0.55)";
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * 70, divY);
    ctx.lineTo(W / 2 + dir * 330, divY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    drawSparkle(ctx, W / 2 + dir * 346, divY, 8);
    ctx.fill();
  }
  ctx.restore();
  drawHolly(ctx, W / 2, divY - 6, isStrip ? 72 : 66, { rotation: -0.05 });

  // Message
  ctx.fillStyle = PALETTE.cream;
  drawFittedText(ctx, footer, W / 2, layout.footerTitleY, {
    size: isStrip ? 54 : 52,
    minSize: 30,
    weight: 600,
    family: "serif",
    spacing: isStrip ? 3.4 : 2.8,
    maxWidth: isStrip ? 1300 : 1150,
  });

  // Date
  ctx.fillStyle = PALETTE.goldLight;
  setFont(ctx, { size: 23, weight: 700, family: "sans" });
  const dateWidth = drawSpacedText(ctx, date, W / 2, layout.footerSubY, { spacing: 8 });
  for (const dir of [-1, 1]) {
    ctx.fillStyle = PALETTE.berry;
    ctx.beginPath();
    ctx.arc(W / 2 + dir * (dateWidth / 2 + 34), layout.footerSubY - 8, 5.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(234, 214, 168, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * (dateWidth / 2 + 52), layout.footerSubY - 8);
    ctx.lineTo(W / 2 + dir * (dateWidth / 2 + 112), layout.footerSubY - 8);
    ctx.stroke();
  }

  // Bow & stars
  const bowY = layout.footerOrnamentY - 6;
  drawBow(ctx, W / 2, bowY, isStrip ? 58 : 54, {
    color: PALETTE.berry,
    dark: PALETTE.berryDark,
    light: "#E08A80",
  });
  for (const dir of [-1, 1]) {
    ctx.fillStyle = PALETTE.gold;
    drawStar(ctx, W / 2 + dir * 112, bowY + 8, 11, 4.8, 5, -Math.PI / 2 + dir * 0.2);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldLight;
    drawSparkle(ctx, W / 2 + dir * 146, bowY - 6, 7);
    ctx.fill();
  }

  // Fine gold corner dots
  for (const [cx, cy] of [
    [58, 58],
    [W - 58, 58],
    [58, H - 58],
    [W - 58, H - 58],
  ]) {
    ctx.fillStyle = PALETTE.gold;
    drawDiamond(ctx, cx, cy, 9);
    ctx.fill();
  }
}

/* -------------------------------------------------------------------------- */
/*  Foreground — Snowy Romance                                                */
/* -------------------------------------------------------------------------- */

function foregroundSnowy(ctx: Ctx, layout: Layout, footer: string, date: string): void {
  const { W, H, kind } = layout;
  const isStrip = kind === "strip";
  const flake = "#9DB5C8";
  const flakeSoft = "#B9CCDA";

  // Snowflakes in the header corners
  drawSnowflake(ctx, isStrip ? 108 : 128, isStrip ? 112 : 74, isStrip ? 36 : 26, {
    color: flake,
    lineWidth: 3,
    alpha: 0.62,
    rotation: 0.2,
  });
  mirrored(ctx, W / 2, () =>
    drawSnowflake(ctx, isStrip ? 108 : 128, isStrip ? 112 : 74, isStrip ? 36 : 26, {
      color: flake,
      lineWidth: 3,
      alpha: 0.62,
      rotation: 0.2,
    }),
  );

  if (isStrip) {
    drawSnowflake(ctx, 200, 220, 17, { color: flakeSoft, lineWidth: 2.4, alpha: 0.8, rotation: 0.5 });
    mirrored(ctx, W / 2, () =>
      drawSnowflake(ctx, 200, 220, 17, { color: flakeSoft, lineWidth: 2.4, alpha: 0.8, rotation: 0.5 }),
    );

    ctx.fillStyle = PALETTE.snowyInk;
    setFont(ctx, { size: 122, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Let it snow", W / 2, 176);

    ctx.fillStyle = PALETTE.snowyMuted;
    setFont(ctx, { size: 23, weight: 700, family: "sans" });
    const subWidth = drawSpacedText(ctx, "A COZY WINTER STORY", W / 2, 244, { spacing: 8.5 });
    for (const dir of [-1, 1]) {
      drawSnowflake(ctx, W / 2 + dir * (subWidth / 2 + 40), 236, 13, {
        color: flake,
        lineWidth: 2.4,
        alpha: 0.85,
        rotation: 0.3,
      });
    }
  } else {
    ctx.fillStyle = PALETTE.snowyInk;
    setFont(ctx, { size: 82, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Let it snow", W / 2, 102);
  }

  // Snowflakes down the side margins
  const sideCount = isStrip ? 4 : 2;
  for (let i = 0; i < sideCount; i += 1) {
    const y = isStrip ? 780 + i * 1040 : 700 + i * 300;
    drawSnowflake(ctx, 76, y, isStrip ? 24 : 20, {
      color: flake,
      lineWidth: 2.6,
      alpha: 0.6,
      rotation: i * 0.4,
    });
    drawSnowflake(ctx, W - 76, y + 42, isStrip ? 18 : 15, {
      color: flakeSoft,
      lineWidth: 2.3,
      alpha: 0.85,
      rotation: i * 0.3,
    });
    ctx.fillStyle = "rgba(157, 181, 200, 0.55)";
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      ctx.arc(64 + k * 12, y + 52 + k * 10, 2.6, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - 64 - k * 12, y - 36 - k * 10, 2.6, 0, TAU);
      ctx.fill();
    }
  }

  // Footer snowdrift
  ctx.save();
  const driftY = H - 52;
  const drift = ctx.createLinearGradient(0, driftY - 70, 0, driftY + 10);
  drift.addColorStop(0, "rgba(255, 255, 255, 0)");
  drift.addColorStop(1, "rgba(255, 255, 255, 0.95)");
  ctx.fillStyle = drift;
  ctx.beginPath();
  ctx.moveTo(52, H - 46);
  ctx.lineTo(52, driftY - 6);
  ctx.bezierCurveTo(W * 0.24, driftY - 34, W * 0.34, driftY + 12, W * 0.5, driftY - 4);
  ctx.bezierCurveTo(W * 0.66, driftY - 20, W * 0.78, driftY - 32, W - 52, driftY - 2);
  ctx.lineTo(W - 52, H - 46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Divider
  const divY = layout.dividerY;
  ctx.save();
  ctx.strokeStyle = "rgba(140, 165, 185, 0.5)";
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * 44, divY);
    ctx.lineTo(W / 2 + dir * 300, divY);
    ctx.stroke();
    ctx.fillStyle = "rgba(140, 165, 185, 0.7)";
    ctx.beginPath();
    ctx.arc(W / 2 + dir * 316, divY, 4.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  drawSnowflake(ctx, W / 2, divY, isStrip ? 28 : 26, {
    color: "#8FAAC0",
    lineWidth: 3,
    rotation: Math.PI / 6,
  });

  // Message
  ctx.fillStyle = PALETTE.snowyInk;
  drawFittedText(ctx, footer, W / 2, layout.footerTitleY, {
    size: isStrip ? 54 : 52,
    minSize: 30,
    weight: 600,
    family: "serif",
    spacing: isStrip ? 3.2 : 2.8,
    maxWidth: isStrip ? 1280 : 1140,
  });

  // Date
  ctx.fillStyle = PALETTE.snowyMuted;
  setFont(ctx, { size: 22, weight: 700, family: "sans" });
  const dateWidth = drawSpacedText(ctx, date, W / 2, layout.footerSubY, { spacing: 8.5 });
  for (const dir of [-1, 1]) {
    drawSnowflake(ctx, W / 2 + dir * (dateWidth / 2 + 34), layout.footerSubY - 8, 10, {
      color: "#9DB5C8",
      lineWidth: 2.1,
      alpha: 0.9,
      rotation: 0.25,
    });
  }

  // Snowflake cluster
  const ornY = layout.footerOrnamentY;
  drawSnowflake(ctx, W / 2 - (isStrip ? 68 : 62), ornY + 6, isStrip ? 20 : 18, {
    color: flakeSoft,
    lineWidth: 2.8,
    alpha: 0.95,
    rotation: 0.3,
  });
  drawSnowflake(ctx, W / 2 + (isStrip ? 68 : 62), ornY + 6, isStrip ? 20 : 18, {
    color: flakeSoft,
    lineWidth: 2.8,
    alpha: 0.95,
    rotation: 0.6,
  });
  drawSnowflake(ctx, W / 2, ornY, isStrip ? 31 : 28, {
    color: "#86A3BA",
    lineWidth: 3.2,
    rotation: Math.PI / 6,
  });

  // Tiny corner sparkles
  ctx.fillStyle = "#A9BECE";
  for (const [cx, cy, r] of [
    [62, 64, 8],
    [W - 62, 64, 8],
    [62, H - 66, 8],
    [W - 62, H - 66, 8],
  ]) {
    drawSparkle(ctx, cx, cy, r);
    ctx.fill();
  }
}

/* -------------------------------------------------------------------------- */
/*  Foreground — Merry & Bright                                               */
/* -------------------------------------------------------------------------- */

function drawBrightTitle(ctx: Ctx, layout: Layout): void {
  const { W, kind } = layout;
  const isStrip = kind === "strip";
  const size = isStrip ? 92 : 58;
  const spacing = isStrip ? 6 : 4;
  const gap = isStrip ? 26 : 16;
  const baseline = isStrip ? 164 : 100;

  const parts = [
    { text: "MERRY", color: PALETTE.cream },
    { text: "&", color: "#F2C14E" },
    { text: "BRIGHT", color: PALETTE.cream },
  ];

  setFont(ctx, { size, weight: 700, family: "serif" });
  const widths = parts.map((part) => measureSpacedText(ctx, part.text, spacing));
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * (parts.length - 1);
  let cursor = W / 2 - total / 2;

  // Berry drop-shadow for a marquee feel
  ctx.save();
  ctx.fillStyle = hexToRgba(PALETTE.berry, 0.9);
  let shadowCursor = cursor + (isStrip ? 4 : 3);
  parts.forEach((part, i) => {
    drawSpacedText(ctx, part.text, shadowCursor, baseline + (isStrip ? 5 : 3.5), {
      spacing,
      align: "left",
    });
    shadowCursor += widths[i] + gap;
  });
  ctx.restore();

  ctx.fillStyle = PALETTE.cream;
  parts.forEach((part, i) => {
    ctx.fillStyle = part.color;
    drawSpacedText(ctx, part.text, cursor, baseline, { spacing, align: "left" });
    cursor += widths[i] + gap;
  });

  if (isStrip) {
    ctx.fillStyle = PALETTE.goldLight;
    setFont(ctx, { size: 60, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("let's glow together", W / 2, 248);
    ctx.fillStyle = "#F2C14E";
    drawSparkle(ctx, W / 2 - 218, 228, 11);
    ctx.fill();
    ctx.fillStyle = "#F28CA5";
    drawSparkle(ctx, W / 2 + 218, 228, 11);
    ctx.fill();
  }
}

function foregroundBright(ctx: Ctx, layout: Layout, footer: string, date: string): void {
  const { W, H, kind } = layout;
  const isStrip = kind === "strip";

  // Top garland of lights
  if (isStrip) {
    drawStringLights(ctx, 26, -8, W - 26, -8, 16, {
      colors: BRIGHT_COLORS,
      sag: 48,
      bulbRadius: 18,
      wireColor: "#081F18",
    });
  } else {
    drawStringLights(ctx, 24, -8, W - 24, -8, 11, {
      colors: BRIGHT_COLORS,
      sag: 25,
      bulbRadius: 12.5,
      wireColor: "#081F18",
    });
  }

  drawBrightTitle(ctx, layout);

  // Footer garland
  if (isStrip) {
    drawStringLights(ctx, 78, layout.footerY + 38, W - 78, layout.footerY + 38, 15, {
      colors: BRIGHT_COLORS,
      sag: 20,
      bulbRadius: 11,
      wireColor: "#081F18",
    });
  } else {
    drawStringLights(ctx, 78, layout.dividerY - 26, W - 78, layout.dividerY - 26, 13, {
      colors: BRIGHT_COLORS,
      sag: 20,
      bulbRadius: 10,
      wireColor: "#081F18",
    });
  }

  // Message
  ctx.fillStyle = PALETTE.cream;
  drawFittedText(ctx, footer, W / 2, layout.footerTitleY, {
    size: isStrip ? 54 : 52,
    minSize: 30,
    weight: 600,
    family: "serif",
    spacing: isStrip ? 3.2 : 2.8,
    maxWidth: isStrip ? 1300 : 1140,
  });

  // Date
  ctx.fillStyle = PALETTE.goldLight;
  setFont(ctx, { size: 23, weight: 700, family: "sans" });
  const dateWidth = drawSpacedText(ctx, date, W / 2, layout.footerSubY, { spacing: 8.2 });
  const dateDots = ["#F2C14E", "#F28CA5"];
  for (const dir of [-1, 1]) {
    ctx.fillStyle = dateDots[dir === -1 ? 0 : 1];
    ctx.beginPath();
    ctx.arc(W / 2 + dir * (dateWidth / 2 + 32), layout.footerSubY - 8, 6, 0, TAU);
    ctx.fill();
  }

  // Gift box & sparkles
  const ornY = layout.footerOrnamentY;
  drawGiftBox(ctx, W / 2, ornY + 22, isStrip ? 66 : 62, {
    color: PALETTE.berry,
    dark: PALETTE.berryDark,
    ribbon: "#F2C14E",
    ribbonDark: "#C29A3E",
    pattern: "dots",
  });
  for (const [dx, dy, size, color, shape] of [
    [-128, 6, 20, "#F2C14E", 3],
    [128, 6, 20, "#4FB3A9", 3],
    [-168, -8, 13, "#F28CA5", 0],
    [168, -8, 13, "#E4572E", 0],
    [-92, 20, 12, "#4FB3A9", 1],
    [92, 20, 12, "#F2C14E", 1],
  ] as Array<[number, number, number, string, number]>) {
    drawConfettiPiece(ctx, W / 2 + dx, ornY + dy, size, color, shape, dx * 0.02);
  }

  // Extra sparkles near the header text
  ctx.fillStyle = "#F2C14E";
  drawSparkle(ctx, 136, isStrip ? 150 : 104, 13);
  ctx.fill();
  ctx.fillStyle = "#F28CA5";
  drawSparkle(ctx, W - 136, isStrip ? 150 : 104, 13);
  ctx.fill();
}

/* -------------------------------------------------------------------------- */
/*  Foreground — Vintage Christmas                                            */
/* -------------------------------------------------------------------------- */

function foregroundVintage(ctx: Ctx, layout: Layout, footer: string, date: string): void {
  const { W, H, kind } = layout;
  const isStrip = kind === "strip";

  // Bottom corner flourishes
  drawCornerFlourish(ctx, 58, H - 58, 104, 1, -1, hexToRgba("#8A5A3E", 0.72), 2.4);
  drawCornerFlourish(ctx, W - 58, H - 58, 104, -1, -1, hexToRgba("#8A5A3E", 0.72), 2.4);
  if (!isStrip) {
    drawCornerFlourish(ctx, 58, 58, 76, 1, 1, hexToRgba("#8A5A3E", 0.68), 2.2);
    drawCornerFlourish(ctx, W - 58, 58, 76, -1, 1, hexToRgba("#8A5A3E", 0.68), 2.2);
  }

  // Header
  if (isStrip) {
    drawPostmark(ctx, W - 272, 106, 40, PALETTE.vintageInk, 0.5);
    drawPostageStamp(ctx, W - 190, 48, 114, 138);

    ctx.fillStyle = PALETTE.vintageInk;
    setFont(ctx, { size: 20, weight: 700, family: "sans" });
    drawSpacedText(ctx, "CHRISTMAS POSTCARD", 112, 84, { spacing: 5, align: "left" });
    ctx.strokeStyle = hexToRgba(PALETTE.vintageInk, 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(112, 98);
    ctx.lineTo(338, 98);
    ctx.stroke();
    ctx.fillStyle = hexToRgba(PALETTE.vintageRed, 0.85);
    drawDiamond(ctx, 120, 116, 6);
    ctx.fill();
    ctx.fillStyle = hexToRgba(PALETTE.vintageInk, 0.75);
    setFont(ctx, { size: 17, weight: 700, family: "sans" });
    drawSpacedText(ctx, "EST. TOGETHER", 136, 121, { spacing: 4, align: "left" });

    ctx.fillStyle = hexToRgba(PALETTE.vintageInk, 0.72);
    setFont(ctx, { size: 18, weight: 700, family: "sans" });
    drawSpacedText(ctx, "EST. WITH LOVE", W / 2, 76, { spacing: 7 });

    // Title is narrowed in strip mode so it clears the postcard text and postmark.
    ctx.fillStyle = PALETTE.vintageRed;
    drawFittedText(ctx, "A MERRY LITTLE CHRISTMAS", W / 2, 180, {
      size: 70,
      minSize: 48,
      weight: 700,
      family: "serif",
      spacing: 4,
      maxWidth: 900,
    });

    ctx.fillStyle = PALETTE.vintageInk;
    setFont(ctx, { size: 56, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("warm wishes & cozy kisses", W / 2, 252);
  } else {
    ctx.fillStyle = PALETTE.vintageRed;
    drawFittedText(ctx, "A MERRY LITTLE CHRISTMAS", W / 2, 96, {
      size: 58,
      minSize: 40,
      weight: 700,
      family: "serif",
      spacing: 2.8,
      maxWidth: 980,
    });
    for (const dir of [-1, 1]) {
      ctx.fillStyle = hexToRgba(PALETTE.vintageGold, 0.9);
      drawDiamond(ctx, W / 2 + dir * 524, 82, 9);
      ctx.fill();
    }
  }

  // Side ornaments in the margins
  const sideCount = isStrip ? 4 : 2;
  for (let i = 0; i < sideCount; i += 1) {
    const y = isStrip ? 790 + i * 1050 : 700 + i * 300;
    for (const side of [0, 1]) {
      const x = side === 0 ? 78 : W - 78;
      ctx.save();
      ctx.strokeStyle = hexToRgba(PALETTE.vintageGold, 0.8);
      ctx.fillStyle = hexToRgba(PALETTE.vintageRed, 0.78);
      drawDiamond(ctx, x, y, 11);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(PALETTE.vintageInk, 0.45);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y - 30);
      ctx.lineTo(x, y - 18);
      ctx.moveTo(x, y + 18);
      ctx.lineTo(x, y + 30);
      ctx.stroke();
      ctx.fillStyle = hexToRgba(PALETTE.vintageGold, 0.85);
      drawStar(ctx, x, y + 48, 9, 4, 5, -Math.PI / 2 + i);
      ctx.fill();
      ctx.restore();
    }
  }

  // Divider
  const divY = layout.dividerY;
  ctx.save();
  ctx.strokeStyle = hexToRgba("#8A5A3E", 0.65);
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * 48, divY);
    ctx.lineTo(W / 2 + dir * 360, divY);
    ctx.stroke();
    ctx.fillStyle = hexToRgba(PALETTE.vintageGold, 0.95);
    drawDiamond(ctx, W / 2 + dir * 374, divY, 7);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.vintageRed;
  drawDiamond(ctx, W / 2, divY, 13);
  ctx.fill();
  ctx.fillStyle = PALETTE.creamWarm;
  drawDiamond(ctx, W / 2, divY, 5);
  ctx.fill();

  // Message
  ctx.fillStyle = PALETTE.vintageInk;
  drawFittedText(ctx, footer, W / 2, layout.footerTitleY, {
    size: isStrip ? 54 : 52,
    minSize: 30,
    weight: 700,
    family: "serif",
    spacing: isStrip ? 3 : 2.6,
    maxWidth: isStrip ? 1280 : 1140,
  });

  // Date
  ctx.fillStyle = PALETTE.vintageRed;
  setFont(ctx, { size: 22, weight: 700, family: "sans" });
  const dateWidth = drawSpacedText(ctx, date, W / 2, layout.footerSubY, { spacing: 8.4 });
  for (const dir of [-1, 1]) {
    ctx.fillStyle = PALETTE.vintageRed;
    drawDiamond(ctx, W / 2 + dir * (dateWidth / 2 + 34), layout.footerSubY - 8, 8);
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#8A5A3E", 0.5);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * (dateWidth / 2 + 52), layout.footerSubY - 8);
    ctx.lineTo(W / 2 + dir * (dateWidth / 2 + 110), layout.footerSubY - 8);
    ctx.stroke();
  }

  // Ornament: muted vintage bow + holly (lifted slightly on strips to clear the border)
  const ornY = layout.footerOrnamentY - (isStrip ? 16 : 0);
  drawHolly(ctx, W / 2 - 66, ornY + 8, isStrip ? 58 : 54, {
    leaf: "#56766A",
    leafLight: "#6E8E80",
    leafDark: "#3B564C",
    berry: "#8C3B32",
    rotation: 0.25,
  });
  mirrored(ctx, W / 2, () =>
    drawHolly(ctx, W / 2 - 66, ornY + 8, isStrip ? 58 : 54, {
      leaf: "#56766A",
      leafLight: "#6E8E80",
      leafDark: "#3B564C",
      berry: "#8C3B32",
      rotation: 0.25,
    }),
  );
  drawBow(ctx, W / 2, ornY - 6, isStrip ? 60 : 56, {
    color: "#8C3B32",
    dark: "#632823",
    light: "#C6806B",
  });

  // A tiny postage stamp in the single print's footer
  if (!isStrip) {
    drawPostmark(ctx, W - 214, 1466, 28, PALETTE.vintageInk, 0.42);
    drawPostageStamp(ctx, W - 170, 1422, 88, 108);
  }
}

/* -------------------------------------------------------------------------- */
/*  Foreground — Sweet Couple                                                 */
/* -------------------------------------------------------------------------- */

function foregroundSweet(ctx: Ctx, layout: Layout, footer: string, date: string): void {
  const { W, H, kind } = layout;
  const isStrip = kind === "strip";

  // Header
  if (isStrip) {
    drawBow(ctx, W / 2, 44, 52, {
      color: "#DB7F8D",
      dark: "#B94B4B",
      light: "#F8CDD4",
    });

    ctx.fillStyle = PALETTE.sweetRed;
    setFont(ctx, { size: 118, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Sweet Holidays", W / 2, 184);

    ctx.fillStyle = PALETTE.sweetRose;
    setFont(ctx, { size: 23, weight: 700, family: "sans" });
    const subWidth = drawSpacedText(ctx, "MADE WITH LOVE, JUST FOR TWO", W / 2, 248, { spacing: 8 });
    for (const dir of [-1, 1]) {
      ctx.fillStyle = PALETTE.sweetPink;
      drawHeart(ctx, W / 2 + dir * (subWidth / 2 + 34), 240, 10);
      ctx.fillStyle = "#E7A5B0";
      drawHeart(ctx, W / 2 + dir * (subWidth / 2 + 56), 240, 6.5);
    }
  } else {
    ctx.fillStyle = PALETTE.sweetRed;
    setFont(ctx, { size: 84, weight: 400, family: "script" });
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Sweet Holidays", W / 2, 100);
    const titleWidth = ctx.measureText("Sweet Holidays").width;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = PALETTE.sweetPink;
      drawHeart(ctx, W / 2 + dir * (titleWidth / 2 + 38), 82, 12);
      ctx.fillStyle = "#E7A5B0";
      drawHeart(ctx, W / 2 + dir * (titleWidth / 2 + 64), 70, 7.5);
    }
  }

  // Side hearts & sparkles
  const sideCount = isStrip ? 4 : 2;
  for (let i = 0; i < sideCount; i += 1) {
    const y = isStrip ? 760 + i * 1050 : 680 + i * 300;
    for (const side of [0, 1]) {
      const x = side === 0 ? 78 : W - 78;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? "rgba(219, 127, 141, 0.85)" : "rgba(244, 182, 194, 0.95)";
      drawHeart(ctx, x, y, 14, side === 0 ? -0.22 : 0.22);
      ctx.fillStyle = "rgba(185, 75, 75, 0.7)";
      drawHeart(ctx, x + (side === 0 ? 16 : -16), y + 34, 7.5, 0.1);
      ctx.fillStyle = "rgba(214, 181, 109, 0.9)";
      drawSparkle(ctx, x - (side === 0 ? 12 : -12), y - 26, 9);
      ctx.fill();
      ctx.restore();
    }
  }

  // Top corner hearts
  ctx.fillStyle = "rgba(244, 182, 194, 0.9)";
  drawHeart(ctx, 92, 96, 18, -0.25);
  drawHeart(ctx, W - 92, 96, 18, 0.25);
  ctx.fillStyle = "rgba(214, 181, 109, 0.95)";
  drawSparkle(ctx, 126, 122, 11);
  ctx.fill();
  drawSparkle(ctx, W - 126, 122, 11);
  ctx.fill();

  // Divider
  const divY = layout.dividerY;
  ctx.save();
  ctx.strokeStyle = "rgba(231, 165, 176, 0.85)";
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dir * 42, divY);
    ctx.lineTo(W / 2 + dir * 330, divY);
    ctx.stroke();
    ctx.fillStyle = "rgba(231, 165, 176, 0.95)";
    drawHeart(ctx, W / 2 + dir * 346, divY, 7.5);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.sweetRed;
  drawHeart(ctx, W / 2, divY, isStrip ? 15 : 14);
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  drawHeart(ctx, W / 2 - 3, divY - 3, 4, -0.3);

  // Message
  ctx.fillStyle = PALETTE.sweetRed;
  drawFittedText(ctx, footer, W / 2, layout.footerTitleY, {
    size: isStrip ? 56 : 54,
    minSize: 30,
    weight: 600,
    family: "serif",
    spacing: isStrip ? 2.8 : 2.4,
    maxWidth: isStrip ? 1300 : 1140,
  });

  // Date
  ctx.fillStyle = PALETTE.sweetRose;
  setFont(ctx, { size: 22, weight: 700, family: "sans" });
  const dateWidth = drawSpacedText(ctx, date, W / 2, layout.footerSubY, { spacing: 8.5 });
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#E7A5B0";
    drawHeart(ctx, W / 2 + dir * (dateWidth / 2 + 30), layout.footerSubY - 8, 9);
    ctx.fillStyle = "#F4B6C2";
    drawHeart(ctx, W / 2 + dir * (dateWidth / 2 + 50), layout.footerSubY - 8, 5.5);
  }

  // Bow & hearts
  const ornY = layout.footerOrnamentY - 6;
  for (const [dx, dy, size, color] of [
    [-118, 8, 12, "#E7A5B0"],
    [118, 8, 12, "#E7A5B0"],
    [-148, -8, 7.5, "#F4B6C2"],
    [148, -8, 7.5, "#F4B6C2"],
  ] as Array<[number, number, number, string]>) {
    ctx.fillStyle = color;
    drawHeart(ctx, W / 2 + dx, ornY + dy, size, dx * 0.001);
  }
  drawBow(ctx, W / 2, ornY, isStrip ? 62 : 58, {
    color: "#DB7F8D",
    dark: "#B94B4B",
    light: "#F8CDD4",
  });
}

/* -------------------------------------------------------------------------- */
/*  Vintage paper grain overlay                                               */
/* -------------------------------------------------------------------------- */

function drawVintagePrintGrain(ctx: Ctx, W: number, H: number): void {
  const random = seededRandom(31415);
  ctx.save();
  for (let i = 0; i < 1500; i += 1) {
    const bright = random() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(255, 248, 232, ${0.025 + random() * 0.05})`
      : `rgba(82, 50, 30, ${0.02 + random() * 0.045})`;
    const size = 1 + random() * 2.8;
    ctx.fillRect(random() * W, random() * H, size, size);
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/*  Orchestration                                                             */
/* -------------------------------------------------------------------------- */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    // Signed Supabase URLs are cross-origin; asking for CORS keeps the canvas
    // untainted so pixel filters and PNG exports keep working.
    if (/^https?:/i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("We couldn't load one of the photos."));
    image.src = src;
  });
}

async function paintKeepsake(
  canvas: HTMLCanvasElement,
  layout: Layout,
  images: HTMLImageElement[],
  options: KeepsakeOptions,
): Promise<void> {
  await ensureCanvasFonts();

  const scale = clamp(options.scale ?? 1, 0.2, 2);
  const width = Math.round(layout.W * scale);
  const height = Math.round(layout.H * scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const footer = safeFooter(options.footer);
  const date = cleanDate(options.createdAt);

  drawBackground(ctx, layout, options.frameId);

  for (const slot of layout.slots) {
    drawPhotoMat(ctx, layout, options.frameId, slot);
  }

  for (let i = 0; i < layout.slots.length; i += 1) {
    const image = images[i];
    if (!image) continue;
    drawPhoto(ctx, layout, options.frameId, layout.slots[i], image, options.filterId, i, scale);
  }

  for (let i = 0; i < layout.slots.length; i += 1) {
    drawPhotoAccents(ctx, layout, options.frameId, layout.slots[i], i);
  }

  switch (options.frameId) {
    case "classic":
      foregroundClassic(ctx, layout, footer, date);
      break;
    case "snowy":
      foregroundSnowy(ctx, layout, footer, date);
      break;
    case "bright":
      foregroundBright(ctx, layout, footer, date);
      break;
    case "vintage":
      foregroundVintage(ctx, layout, footer, date);
      drawVintagePrintGrain(ctx, layout.W, layout.H);
      break;
    case "sweet":
      foregroundSweet(ctx, layout, footer, date);
      break;
  }
}

/**
 * Paints a single polaroid-style keepsake onto `canvas`.
 * `scale` = 1 produces a 1400 × 1600 PNG-ready print.
 */
export async function renderSingleToCanvas(
  canvas: HTMLCanvasElement,
  photoDataUrl: string,
  options: KeepsakeOptions,
): Promise<void> {
  const image = await loadImage(photoDataUrl);
  await paintKeepsake(canvas, SINGLE_LAYOUT, [image], options);
}

/**
 * Paints a complete 4-photo strip onto `canvas`.
 * `scale` = 1 produces a 1600 × 4700 PNG-ready print.
 */
export async function renderStripToCanvas(
  canvas: HTMLCanvasElement,
  photoDataUrls: string[],
  options: KeepsakeOptions,
): Promise<void> {
  const images = await Promise.all(photoDataUrls.slice(0, 4).map(loadImage));
  await paintKeepsake(canvas, STRIP_LAYOUT, images, options);
}

/** Exposed for tests / diagnostics. */
export function getCanvasFontDebug(): string[] {
  const fonts = getCanvasFonts();
  return [fonts.serif, fonts.sans, fonts.script];
}

// Re-exported so UI components can size their wrappers without importing the geometry module twice.
export { drawPostageStamp };
