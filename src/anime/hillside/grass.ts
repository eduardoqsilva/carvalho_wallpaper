// Grass for the hillside: thousands of blades drawn every frame, bent by the shared wind field (wind.ts).
// Kinds: 0 thin blade, 1 wide leaf, 2 seed stalk, 3 flower. Long, wind-combed grass; a passing gust flattens the
// blades and shows a warm, pale sheen. Parallax per blade from its depth on the ground (par).
import {W, HOR, wind, ripple} from './wind';
import type {Season} from './sky';

type C2 = CanvasRenderingContext2D;
type RGB = [number, number, number];
const hx = (c: string): RGB => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lerpC = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type RGB01 = [number, number, number];
export type FlowerColorMode =
  | 'auto'
  | 'custom1'
  | 'custom2'
  | 'custom3'
  | 'sakura'
  | 'lavender'
  | 'blue'
  | 'red'
  | 'yellow'
  | 'white'
  | 'wildflower';

export type FlowerColorConfig = {
  mode: FlowerColorMode;
  color1: RGB01;
  color2: RGB01;
  color3: RGB01;
};

export const FLOWER_PRESETS: Record<Exclude<FlowerColorMode, 'auto' | 'custom1' | 'custom2' | 'custom3'>, string[]> = {
  sakura: ['#f7a8c4', '#fde8ef', '#f282aa'],
  lavender: ['#9d7fe8', '#c6b0f7', '#7b5cd6'],
  blue: ['#68a8f5', '#eef6ff', '#4b8ae6'],
  red: ['#e84545', '#f58442', '#d62839'],
  yellow: ['#f5c83c', '#ffe36e', '#e8a224'],
  white: ['#ffffff', '#f5efe0', '#e6eed8'],
  wildflower: ['#f4c84a', '#f6f3ea', '#f28fb3', '#8cb8f5', '#b58df2', '#f2854b'],
};

export function hexToRgb01(hex: string): RGB01 {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function parseWeColor(input: unknown, fallback: RGB01): RGB01 {
  if (typeof input !== 'string') return fallback;
  const s = input.trim();
  if (!s) return fallback;
  if (s.startsWith('#')) {
    let h = s.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (/^[0-9a-fA-F]{6}$/.test(h)) return hexToRgb01('#' + h);
    return fallback;
  }
  const parts = s.split(/[\s,]+/).map(Number);
  if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
    const scale = Math.max(parts[0], parts[1], parts[2]) > 1.001 ? 255 : 1;
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v / scale));
    return [clamp01(parts[0]), clamp01(parts[1]), clamp01(parts[2])];
  }
  return fallback;
}

export function resolveFlowerPalette(cfg: FlowerColorConfig): RGB01[] | null {
  switch (cfg.mode) {
    case 'auto': return null;
    case 'custom1': return [cfg.color1];
    case 'custom2': return [cfg.color1, cfg.color2];
    case 'custom3': return [cfg.color1, cfg.color2, cfg.color3];
    default: {
      const hexList = FLOWER_PRESETS[cfg.mode];
      return hexList ? hexList.map(hexToRgb01) : null;
    }
  }
}

export type Blade = {
  x: number; y: number; h: number; w: number; lean: number; flex: number;
  kind: number; c0: string; c1: string; t1: RGB; ph: number; par: number;
  c0Rgb?: RGB01; c1Rgb?: RGB01; headRgb?: RGB01;
  head?: string; fr?: number; hz?: number; hzc?: RGB01; rawHead?: RGB01;
};
export type GrassOpts = {
  seed: number; w: number; y0: number; y1: number; n: number; size0: number; size1: number;
  par: (y: number) => number; hz: number; hazeCol?: string; plain?: boolean; skip?: (x: number, y: number, r: number) => boolean;
  clumps?: number;   // tufts: blades gathered round this many centres instead of spread evenly
  season?: Season;
  gpuOnly?: boolean;
};
const DARK = ['#2c6a2e', '#357634', '#2a5f33', '#3f7e35', '#4a7a36'];
const TIP = ['#b2da74', '#cde58a', '#dcdc7a', '#a3d06a', '#e8da8a', '#c9c27a'];    // a little straw in the tips: late summer
const PDARK = ['#1d4426', '#22502a', '#1a3d25', '#28572c'], PTIP = ['#4f8f3a', '#3f7d34', '#5c9a40', '#477f36', '#6aa848'];

const DARK_AUTUMN = ['#474f2b', '#56542c', '#3d482b', '#63562d', '#58482c'];
const TIP_AUTUMN = ['#c8b062', '#d9b55c', '#c68a48', '#b89a56', '#e0c678', '#b47442'];
const PDARK_AUTUMN = ['#303622', '#3c3a22', '#2b3220', '#453b22'], PTIP_AUTUMN = ['#867d3d', '#967b3c', '#7c6a38', '#a68846', '#726e3a'];

const DARK_WINTER = ['#5e727e', '#687982', '#536672', '#6f7a80', '#5c6f7a'];
const TIP_WINTER = ['#dce6f0', '#e8f0f8', '#ccd8e4', '#d8d4c8', '#eef5fc', '#c2d2e0'];
const PDARK_WINTER = ['#3e4e5c', '#485866', '#384754', '#505e6a'], PTIP_WINTER = ['#a8bccd', '#bdd0df', '#9ab0c2', '#cedee9', '#b6c6d4'];

export function makeBlades(o: GrassOpts): Blade[] {
  const r = rng(o.seed), B: Blade[] = [], hzc = hx(o.hazeCol ?? '#cfe3e6');
  const season = o.season ?? 'summer';
  const winter = season === 'winter' || season === 'christmas';
  const autumn = season === 'autumn' || season === 'halloween';
  const dark = o.plain
    ? (winter ? PDARK_WINTER : autumn ? PDARK_AUTUMN : PDARK)
    : (winter ? DARK_WINTER : autumn ? DARK_AUTUMN : DARK);
  const tip = o.plain
    ? (winter ? PTIP_WINTER : autumn ? PTIP_AUTUMN : PTIP)
    : (winter ? TIP_WINTER : autumn ? TIP_AUTUMN : TIP);
  const hzc01: RGB01 = [hzc[0] / 255, hzc[1] / 255, hzc[2] / 255];
  const colorCache = new Map<string, {css: string; rgb: RGB; rgb01: RGB01}>();
  const gpuOnly = Boolean(o.gpuOnly);
  const resolveCol = (c: string) => {
    let hit = colorCache.get(c);
    if (!hit) {
      const rgb = lerpC(hx(c), hzc, o.hz);
      hit = {css: gpuOnly ? '' : css(rgb), rgb, rgb01: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255]};
      colorCache.set(c, hit);
    }
    return hit;
  };
  for (let i = 0; i < o.n; i++) {
    let d = Math.pow(r(), 0.8), x = r() * o.w;
    if (o.clumps) {                                               // a tuft: round a seeded centre, wider than tall
      const c = (r() * o.clumps) | 0, cr = rng(o.seed * 977 + c), cx = cr() * o.w, cd = cr();
      const sp = (o.size0 + (o.size1 - o.size0) * cd) * (1.2 + cr() * 1.6);
      x = cx + (r() + r() + r() - 1.5) * sp * 1.3; d = Math.max(0, Math.min(1, cd + (r() - 0.5) * sp * 0.5 / Math.max(1, o.y1 - o.y0)));
    }
    const y = o.y0 + (o.y1 - o.y0) * d, sz = o.size0 + (o.size1 - o.size0) * d;
    const clump = 0.55 + 0.45 * Math.abs(Math.sin(x * 0.014 + o.seed));
    if (o.skip && o.skip(x, y, r())) continue;
    const q = r();
    const kind = o.plain ? (q < 0.6 ? 0 : 1)
      : winter ? (q < 0.72 ? 0 : q < 0.89 ? 1 : 2)
      : autumn ? (q < 0.72 ? 0 : q < 0.89 ? 1 : q < 0.978 ? 2 : 3)
      : (q < 0.74 ? 0 : q < 0.9 ? 1 : q < 0.965 ? 2 : 3);
    const h = sz * (kind === 1 ? 0.7 : kind >= 2 ? 1.5 : 1) * (0.55 + r() * 0.75) * clump * (o.plain ? 1 : 1.3);
    const tc = tip[(r() * tip.length) | 0];
    const fr = kind === 3 ? r() : undefined;
    const rawHex = kind === 3
      ? (autumn ? (fr! < 0.65 ? '#e89c32' : '#f2e2be') : (fr! < 0.6 ? '#f4c84a' : '#f6f3ea'))
      : undefined;
    const headInfo = kind === 3
      ? resolveCol(rawHex!)
      : kind === 2 ? resolveCol(winter ? '#dce4ec' : autumn ? '#d4bc88' : '#dcd5a2') : undefined;
    const c0Info = resolveCol(dark[(r() * dark.length) | 0]);
    const c1Info = resolveCol(tc);
    B.push({x, y, h, w: Math.max(0.7, sz * (kind === 1 ? 0.14 : 0.06) * (0.7 + r() * 0.6)), lean: (r() - 0.5) * 0.3, flex: 0.2 + r() * 0.25,
      kind, c0: c0Info.css, c1: c1Info.css, t1: c1Info.rgb, c0Rgb: c0Info.rgb01, c1Rgb: c1Info.rgb01,
      ph: r() * 6.28, par: o.par(y),
      head: gpuOnly ? undefined : headInfo?.css, headRgb: headInfo?.rgb01, fr, hz: kind === 3 ? o.hz : undefined, hzc: kind === 3 ? hzc01 : undefined,
      rawHead: rawHex ? hexToRgb01(rawHex) : undefined});
  }
  return B.sort((a, b) => a.y - b.y);
}

// pace: the whip is ~6 rad/s, trees are matched to this (never faster)
export function drawBlades(g: C2, B: Blade[], t: number, p: number, pan: number) {
  g.lineCap = 'round';
  for (const b of B) {
    const x = b.x - pan * b.par * p;
    if (x < -60 || x > W + 60) continue;
    const wv = wind(x, t) + 0.55 * Math.max(-0.3, ripple(x, b.y, t, HOR)), gk = Math.max(0, wv - 0.3);
    const a = Math.max(-0.35, Math.min(1.3, b.lean + 0.18 + (wv * 0.8 + (0.18 + 0.25 * gk) * Math.sin(t * 5.6 + b.ph + b.x * 0.03)) * b.flex * 2.2));
    const tx = x + Math.sin(a) * b.h * 0.95, ty = b.y - Math.cos(a) * b.h * 0.95;
    const cx = x + Math.sin(a * 0.35) * b.h * 0.55, cy = b.y - Math.cos(a * 0.35) * b.h * 0.55;
    const c1 = gk > 0.05 ? css(lerpC(b.t1, [246, 234, 172], Math.min(0.5, gk * 0.45))) : b.c1;
    if (b.h < 9 && b.kind !== 3) {                              // tiny far blades: one flat colour (cheap)
      g.strokeStyle = c1; g.lineWidth = Math.max(0.8, b.w * (b.kind === 1 ? 2 : 1));
      g.beginPath(); g.moveTo(x, b.y); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke(); continue;
    }
    const gr = g.createLinearGradient(x, b.y, tx, ty); gr.addColorStop(0, b.c0); gr.addColorStop(1, c1);
    if (b.kind === 1) {
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - b.w, b.y); g.quadraticCurveTo(cx - b.w * 0.8, cy, tx, ty); g.quadraticCurveTo(cx + b.w * 1.1, cy, x + b.w, b.y); g.closePath(); g.fill();
      continue;
    }
    g.strokeStyle = gr; g.lineWidth = b.w;
    g.beginPath(); g.moveTo(x, b.y); g.quadraticCurveTo(cx, cy, tx, ty); g.stroke();
    if (b.kind === 2) { g.fillStyle = b.head!; g.beginPath(); g.ellipse(tx, ty, b.w * 1.1, b.w * 3, Math.atan2(ty - cy, tx - cx) + Math.PI / 2, 0, Math.PI * 2); g.fill(); }
    if (b.kind === 3) {
      const s = Math.max(1.4, b.w * 2.6);
      g.fillStyle = b.head!;
      for (let k = 0; k < 5; k++) { const an = k * 1.2566 + b.ph; g.beginPath(); g.ellipse(tx + Math.cos(an) * s * 0.8, ty + Math.sin(an) * s * 0.55, s * 0.62, s * 0.42, an, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#d9822b'; g.beginPath(); g.arc(tx, ty, s * 0.4, 0, Math.PI * 2); g.fill();
    }
  }
}
