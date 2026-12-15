import {W, H, HOR, LOOP, wind, windLag, noise1, windInt, ripple, WRESP, WClass} from '../anime/hillside/wind';
import {WMASK} from '../anime/hillside/trees';
import {PAN, SUN, parY, pathX, pathHW, camera, ChristmasLight, ChristmasStar, Pumpkin} from '../anime/hillside/oneOak';
import {rng, FlowerColorConfig, FlowerColorMode, RGB01, resolveFlowerPalette} from '../anime/hillside/grass';
import {timeOfDay, TOD, isSouth, hasFogOverride, isWinterLike, isNewYearMidnightWindow, Season} from '../anime/hillside/sky';
import {weatherAt, WeatherState} from '../anime/hillside/weather';
import {cropCanvasAlpha, releaseCanvas} from '../anime/tree/paintTree2';

const TB = {x: 337, y: 1066};
const SUNR = 520, MR = 88;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const modT = (t: number) => ((t % LOOP) + LOOP) % LOOP;
const sstep = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

type RGBA = [number, number, number, number];
function parseColor(s: string): RGBA {
  if (!s) return [1, 1, 1, 1];
  if (s.charCodeAt(0) === 35) {
    let hex = s.slice(1);
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    const n = parseInt(hex.slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((v) => parseFloat(v));
    return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] === undefined ? 1 : p[3]];
  }
  return [1, 1, 1, 1];
}

const COMMON = `
struct U {
  a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f, g: vec4f, h: vec4f, i: vec4f, j: vec4f,
  lookP: array<vec4f, 5>,
  lookC: array<vec4f, 5>,
};
@group(0) @binding(0) var<uniform> U0: U;
// time-of-day grade: g.xyz tint, g.w desaturation, h.xyz ambient lift, h.w night, i.x lightning flash, j.y golden hour
fn grade(c: vec3f) -> vec3f {
  let l = dot(c, vec3f(0.299, 0.587, 0.114));
  var out = mix(c, vec3f(l), U0.g.w) * U0.g.xyz + U0.h.xyz;
  let gld = U0.j.y;
  if (gld > 0.001) {
    let hi = smoothstep(0.18, 0.88, l);
    out = out + vec3f(0.065, 0.038, -0.008) * gld * hi;
    let ol = dot(out, vec3f(0.299, 0.587, 0.114));
    out = mix(vec3f(ol), out, 1.0 + 0.12 * gld);
  }
  let fl = U0.i.x;
  if (fl > 0.001) {
    out = out * (1.0 + fl * 0.85) + vec3f(0.07, 0.10, 0.17) * fl;
  }
  return out;
}
`;

const SPRITE_WGSL = COMMON + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var tex: texture_2d<f32>;
struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) tint: vec4f, @location(2) em: f32, @location(3) lookIdx: f32 };
@vertex fn vs(
  @builtin(vertex_index) vi: u32,
  @location(0) abcd: vec4f,
  @location(1) efuv: vec4f,
  @location(2) uvt: vec4f,
  @location(3) tb: vec4f,
) -> VOut {
  var corners = array<vec2f,6>(
    vec2f(0.0,0.0), vec2f(1.0,0.0), vec2f(0.0,1.0),
    vec2f(1.0,0.0), vec2f(1.0,1.0), vec2f(0.0,1.0)
  );
  let cor = corners[vi];
  let uv = vec2f(mix(efuv.z, uvt.x, cor.x), mix(efuv.w, uvt.y, cor.y));
  var px = vec2f(abcd.x*cor.x + abcd.y*cor.y + efuv.x, abcd.z*cor.x + abcd.w*cor.y + efuv.y);
  let cc = vec2f(U0.a.z, U0.a.w);
  let z = U0.b.x;
  px = (px - cc)*z + cc;
  let W = U0.a.x; let H = U0.a.y;
  var o: VOut;
  o.pos = vec4f(px.x/W*2.0-1.0, 1.0 - px.y/H*2.0, 0.0, 1.0);
  o.uv = uv;
  o.tint = vec4f(uvt.z, uvt.w, tb.x, tb.y);
  o.em = tb.z;
  o.lookIdx = tb.w;
  return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
  let c = textureSample(tex, samp, i.uv);
  var rgb = c.rgb * i.tint.rgb;
  if (i.lookIdx > 0.5) {
    let li = u32(i.lookIdx + 0.5);
    let lp = U0.lookP[li];
    let hc = U0.lookC[li].rgb;
    rgb = rgb * lp.x;
    let lum = dot(rgb, vec3f(0.2126, 0.7152, 0.0722));
    rgb = mix(vec3f(lum), rgb, lp.y);
    rgb = mix(rgb, hc, lp.z);
  }
  if (i.em < 0.5) { rgb = grade(rgb); }
  return vec4f(rgb, c.a * i.tint.a);
}
`;

const GRASS_WGSL = COMMON + `
const LOOPF: f32 = 24.0;
fn hash(n: f32) -> f32 { let s = sin(n*127.1+311.7)*43758.5453; return (s-floor(s))*2.0-1.0; }
fn noise1(x: f32) -> f32 { let i = floor(x); let f = x - i; let u = f*f*(3.0-2.0*f); return hash(i)*(1.0-u)+hash(i+1.0)*u; }
fn wrapT(t: f32) -> f32 { return ((t % LOOPF) + LOOPF) % LOOPF; }
fn gust(x: f32, t: f32, lagA: f32, lagD: f32) -> f32 {
  let W = U0.a.x;
  let tt = wrapT(t - (x/W)*0.8);
  let GS = array<vec4f,11>(
    vec4f(1.6,0.08,0.6,1.2),
    vec4f(4.1,0.75,0.45,1.3), vec4f(5.7,1.05,0.4,1.4), vec4f(7.5,1.2,0.35,1.5), vec4f(9.3,0.95,0.4,1.4), vec4f(10.9,0.7,0.5,1.3),
    vec4f(12.8,0.45,0.6,1.4), vec4f(14.6,0.55,0.55,1.5), vec4f(16.6,0.45,0.6,1.5),
    vec4f(18.8,0.26,0.7,1.2), vec4f(21.0,0.1,0.8,0.9)
  );
  var g = 0.0;
  for (var i = 0; i < 11; i = i + 1) {
    let e = GS[i];
    let uu = tt - e.x; let at = e.z + lagA; let dc = e.w + lagD;
    if (uu < 0.0 || uu > at + dc*6.0) { continue; }
    if (uu < at) { let s = uu/at; g = g + e.y*(s*s*(3.0-2.0*s)); }
    else { g = g + e.y*exp(-(uu-at)/dc); }
  }
  return g;
}
fn baseW(x: f32, t: f32) -> f32 { return 0.22 + 0.04*sin(t*0.7 - x*0.002); }
fn wind(x: f32, t: f32) -> f32 { return (baseW(x,t)+gust(x,t,0.0,0.0))*(1.0+0.12*noise1(t*2.2+x*0.006)); }
fn rippleEnvF(t: f32) -> f32 { let u = wrapT(t); return max(0.0,min(1.0,(u-3.8)))*max(0.0,min(1.0,(12.8-u)/1.6)); }
fn ripple(x: f32, y: f32, t: f32, hor: f32) -> f32 {
  let ut = wrapT(t); let e = rippleEnvF(ut); if (e <= 0.0) { return 0.0; }
  let s = x + (y-hor)*0.9; let w = 110.0 + (y-hor)*0.55;
  var v = 0.0;
  let R = array<f32,5>(4.0,5.6,7.3,9.1,10.7);
  for (var i = 0; i < 5; i = i + 1) {
    let c = -500.0 + 420.0*(ut - R[i]);
    if (c < -900.0 || c > 3120.0) { continue; }
    let d = (s-c)/w;
    v = v + exp(-d*d) - 0.55*exp(-(d+1.7)*(d+1.7));
  }
  return v*e;
}
struct GOut { @builtin(position) pos: vec4f, @location(0) col: vec4f };
@vertex fn vs(
  @location(0) ts: vec2f,
  @location(1) base: vec2f,
  @location(2) shape: vec4f,
  @location(3) misc: vec4f,
  @location(4) c0: vec4f,
  @location(5) c1: vec4f,
  @location(6) t1: vec4f,
) -> GOut {
  let t = U0.b.y;
  let pan = U0.b.z;
  let p = U0.b.w;
  let hor = U0.c.x;
  let sx = base.x - pan*misc.z*p;
  let ws = U0.j.x;
  let cK = min(1.0, ws);
  let wv = (wind(sx,t) + 0.55*max(-0.3, ripple(sx, base.y, t, hor))) * ws + U0.i.y * 0.25;
  let gk = max(0.0, wv-0.3);
  var ang = shape.z + 0.18 + (wv*0.8 + (0.18*(0.3 + 0.7*cK)+0.25*gk)*sin(t*5.6 + misc.y + base.x*0.03))*shape.w*2.2;
  ang = clamp(ang, -0.35, 1.3);
  let h = shape.x;
  let P0 = vec2f(sx, base.y);
  let P1 = vec2f(sx + sin(ang*0.35)*h*0.55, base.y - cos(ang*0.35)*h*0.55);
  let P2 = vec2f(sx + sin(ang)*h*0.95, base.y - cos(ang)*h*0.95);
  let pr = ts.x;
  let om = 1.0 - pr;
  let pos0 = om*om*P0 + 2.0*om*pr*P1 + pr*pr*P2;
  let tanv = 2.0*om*(P1-P0) + 2.0*pr*(P2-P1);
  var nrm = vec2f(-tanv.y, tanv.x);
  nrm = nrm / max(0.0001, length(nrm));
  var ww = shape.y;
  if (misc.x > 0.5 && misc.x < 1.5) { ww = ww*2.0; }
  let halfw = ww*0.5*(1.0 - 0.55*pr);
  var pt = pos0 + nrm*ts.y*halfw;
  let cc = vec2f(U0.a.z, U0.a.w);
  let z = U0.b.x;
  pt = (pt - cc)*z + cc;
  let W = U0.a.x; let H = U0.a.y;
  var tip = c1.rgb;
  if (gk > 0.05) {
    let clearSheen = mix(vec3f(246.0,234.0,172.0)/255.0, vec3f(1.0, 0.86, 0.44), U0.j.y);
    let sheen = mix(clearSheen, vec3f(192.0,210.0,224.0)/255.0, clamp(max(U0.i.z, U0.i.w), 0.0, 1.0));
    tip = mix(t1.rgb, sheen, min(0.5, gk*0.45));
  }
  let col = mix(c0.rgb, tip, pr);
  var o: GOut;
  o.pos = vec4f(pt.x/W*2.0-1.0, 1.0 - pt.y/H*2.0, 0.0, 1.0);
  o.col = vec4f(col, 1.0);
  return o;
}
@fragment fn fs(i: GOut) -> @location(0) vec4f { return vec4f(grade(i.col.rgb), 1.0); }
`;

const FULLSCREEN = `
struct FOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> FOut {
  var pts = array<vec2f,3>(vec2f(-1.0,-1.0), vec2f(3.0,-1.0), vec2f(-1.0,3.0));
  let p = pts[vi];
  var o: FOut;
  o.pos = vec4f(p,0.0,1.0);
  o.uv = p*vec2f(0.5,-0.5)+vec2f(0.5,0.5);
  return o;
}
`;

const BRIGHT_WGSL = COMMON + FULLSCREEN + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var src: texture_2d<f32>;
@fragment fn fs(i: FOut) -> @location(0) vec4f {
  let c = textureSample(src, samp, i.uv).rgb * 1.05;
  let cc = (c - vec3f(0.5)) * 2.2 + vec3f(0.5);
  return vec4f(clamp(cc, vec3f(0.0), vec3f(1.5)), 1.0);
}
`;

const BLUR_WGSL = COMMON + FULLSCREEN + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var src: texture_2d<f32>;
@fragment fn fsH(i: FOut) -> @location(0) vec4f {
  let dx = 1.25 / U0.d.y;
  var c = vec3f(0.0); var wsum = 0.0;
  for (var xx = -4; xx <= 4; xx = xx + 1) {
    let w = exp(-(f32(xx * xx)) * 0.09);
    c = c + textureSample(src, samp, i.uv + vec2f(f32(xx) * dx, 0.0)).rgb * w;
    wsum = wsum + w;
  }
  return vec4f(c / wsum, 1.0);
}
@fragment fn fsV(i: FOut) -> @location(0) vec4f {
  let dy = 1.25 / U0.d.z;
  var c = vec3f(0.0); var wsum = 0.0;
  for (var yy = -4; yy <= 4; yy = yy + 1) {
    let w = exp(-(f32(yy * yy)) * 0.09);
    c = c + textureSample(src, samp, i.uv + vec2f(0.0, f32(yy) * dy)).rgb * w;
    wsum = wsum + w;
  }
  return vec4f(c / wsum, 1.0);
}
`;

const DOF_WGSL = COMMON + FULLSCREEN + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var src: texture_2d<f32>;
@fragment fn fsH(i: FOut) -> @location(0) vec4f {
  let dx = 2.2 / U0.d.w;
  let baseUv = vec2f(i.uv.x, 0.80 + i.uv.y * 0.20);
  var c = vec3f(0.0); var wsum = 0.0;
  for (var xx = -2; xx <= 2; xx = xx + 1) {
    let w = exp(-(f32(xx * xx)) * 0.4);
    c = c + textureSample(src, samp, baseUv + vec2f(f32(xx) * dx, 0.0)).rgb * w;
    wsum = wsum + w;
  }
  return vec4f(c / wsum, 1.0);
}
@fragment fn fsV(i: FOut) -> @location(0) vec4f {
  let dy = 2.2 / U0.e.x;
  var c = vec3f(0.0); var wsum = 0.0;
  for (var yy = -2; yy <= 2; yy = yy + 1) {
    let w = exp(-(f32(yy * yy)) * 0.4);
    c = c + textureSample(src, samp, i.uv + vec2f(0.0, f32(yy) * dy)).rgb * w;
    wsum = wsum + w;
  }
  return vec4f(c / wsum, 1.0);
}
`;

const FINAL_WGSL = COMMON + FULLSCREEN + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var sceneTex: texture_2d<f32>;
@group(1) @binding(2) var bloomTex: texture_2d<f32>;
@group(1) @binding(3) var dofTex: texture_2d<f32>;
fn lobe(px: f32, py: f32, cx: f32, wd: f32, al: f32, rot: f32, H: f32) -> f32 {
  let dx = px - cx; let dy = py - H*0.6;
  let c = cos(-rot); let s = sin(-rot);
  let lx = (dx*c - dy*s)/(wd*0.5);
  let tt = (lx+1.0)*0.5;
  var g = 0.0;
  if (tt > 0.0 && tt < 1.0) { g = smoothstep(0.0,0.3,tt)*(1.0-smoothstep(0.68,1.0,tt)); }
  return al*g;
}
const LOOPF: f32 = 24.0;
fn hash(n: f32) -> f32 { let s = sin(n*127.1+311.7)*43758.5453; return (s-floor(s))*2.0-1.0; }
fn noise1(x: f32) -> f32 { let i = floor(x); let f = x - i; let u = f*f*(3.0-2.0*f); return hash(i)*(1.0-u)+hash(i+1.0)*u; }
fn wrapT(t: f32) -> f32 { return ((t % LOOPF) + LOOPF) % LOOPF; }
fn rippleEnvF(t: f32) -> f32 { let u = wrapT(t); return max(0.0,min(1.0,(u-3.8)))*max(0.0,min(1.0,(12.8-u)/1.6)); }
fn ripple(x: f32, y: f32, t: f32, hor: f32) -> f32 {
  let ut = wrapT(t); let e = rippleEnvF(ut); if (e <= 0.0) { return 0.0; }
  let s = x + (y-hor)*0.9; let w = 110.0 + (y-hor)*0.55;
  var v = 0.0;
  let R = array<f32,5>(4.0,5.6,7.3,9.1,10.7);
  for (var i = 0; i < 5; i = i + 1) {
    let c = -500.0 + 420.0*(ut - R[i]);
    if (c < -900.0 || c > 3120.0) { continue; }
    let d = (s-c)/w;
    v = v + exp(-d*d) - 0.55*exp(-(d+1.7)*(d+1.7));
  }
  return v*e;
}
@fragment fn fs(i: FOut) -> @location(0) vec4f {
  let W = U0.a.x; let H = U0.a.y;
  let uv = i.uv;
  let px = uv.x*W; let py = uv.y*H;
  var c = textureSample(sceneTex, samp, uv).rgb;
  let dofUv = vec2f(uv.x, clamp((uv.y - 0.80) / 0.20, 0.0, 1.0));
  let dcv = textureSample(dofTex, samp, dofUv).rgb;
  if (U0.e.w > 0.5) { return vec4f(c, 1.0); }
  let dm = smoothstep(H*0.85, H*0.97, py);
  c = mix(c, dcv, dm);
  let gld = U0.j.y;
  let bl = textureSample(bloomTex, samp, uv).rgb;
  let bloomTint = mix(vec3f(1.0), vec3f(1.10, 0.88, 0.56), gld);
  c = c + bl*U0.e.y*(1.0 + 0.45*gld)*bloomTint*(1.0-c);
  let sunX = U0.c.y; let sunY = U0.c.z;
  let dg = length(vec2f(px-sunX, py-sunY))/420.0;
  let glow = max(0.0, 1.0 - dg)*U0.e.z*U0.f.y*(1.0 - U0.i.z * 0.85);
  let glowCol = mix(mix(vec3f(1.0,0.957,0.804), vec3f(1.0,0.6,0.34), U0.f.w), vec3f(1.0, 0.78, 0.38), gld * 0.65);
  c = c + glowCol*glow*(1.0-c);
  if (gld > 0.001) {
    let wxMask = 1.0 - U0.i.z * 0.85;
    let dWide = length(vec2f((px - sunX) * 0.52, py - sunY)) / 760.0;
    let sunWash = pow(max(0.0, 1.0 - dWide), 1.65) * 0.24 * gld * U0.f.y * wxMask;
    let horWash = exp(-abs(py - U0.c.x) / 280.0) * 0.11 * gld * wxMask;
    c = c + (vec3f(1.0, 0.78, 0.38) * sunWash + vec3f(1.0, 0.74, 0.34) * horWash) * (1.0 - c);
  }
  let hor = U0.c.x;
  let ba = U0.d.x;
  if (ba > 0.0) {
    let cx = U0.c.w;
    var a = max(lobe(px,py,cx,820.0,0.52,0.42,H), lobe(px,py,cx-180.0,520.0,0.22,0.5,H));
    a = max(a, lobe(px,py,cx+230.0,420.0,0.18,0.36,H));
    a = clamp(a*ba, 0.0, 1.0)*smoothstep(hor-120.0, hor-40.0, py);
    let shCol = mix(vec3f(84.0,100.0,148.0)/255.0, vec3f(112.0,88.0,122.0)/255.0, gld);
    c = mix(c, c*shCol, a);
  }
  let t = U0.b.y;
  let e = rippleEnvF(t);
  if (U0.f.x > 0.5 && e > 0.0 && py > hor) {
    let v = ripple(px,py,t,hor);
    let k = clamp((py-hor)/(H-hor),0.0,1.0);
    let A = e*(0.16+0.2*k)*U0.f.z*(1.0 - U0.i.z * 0.82)*clamp(U0.j.x, 0.15, 1.4);
    if (v != 0.0) {
      let light = mix(vec3f(1.0,250.0/255.0,205.0/255.0), vec3f(1.0, 0.87, 0.48), gld);
      let dark = vec3f(20.0,50.0,40.0)/255.0;
      if (v > 0.0) { c = c + (light-c)*min(1.0,v)*A*0.5; }
      else { c = c + (dark-c)*min(1.0,-v)*A*0.5; }
    }
  }
  let nv = U0.h.w;
  if (nv > 0.0) {
    let q = (uv - vec2f(0.5, 0.45))*vec2f(1.0, 0.8);
    c = c*(1.0 - nv*0.13*smoothstep(0.22, 0.78, dot(q, q)*2.0));
  }
  if (U0.i.x > 0.001) {
    c = c + vec3f(0.16, 0.22, 0.36) * U0.i.x * (1.0 - c);
  }
  return vec4f(clamp(c, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;

type Tex = {tex: GPUTexture; view: GPUTextureView; bg: GPUBindGroup; w: number; h: number};
type GrassLayer = {buf: GPUBuffer; count: number};

type Cmd =
  | {type: 'sprite'; tex: Tex; first: number; count: number; add: boolean}
  | {type: 'grass'; layer: GrassLayer};

class Batcher {
  data: Float32Array;
  n = 0;
  em = 0;   // 1 = emissive: skips the time-of-day grade (sky, stars, moon, sun, fireflies)
  look = 0; // 0 = none, 1..4 = tree layer look index
  constructor(cap: number) { this.data = new Float32Array(cap * 16); }
  ensure() {
    if ((this.n + 1) * 16 > this.data.length) {
      const curInst = this.data.length / 16;
      const nextInst = Math.max(this.n + 1, Math.ceil(curInst * 1.5));
      const nd = new Float32Array(nextInst * 16);
      nd.set(this.data);
      this.data = nd;
    }
  }
  pushPivot(px: number, py: number, cs: number, sn: number, lx: number, ly: number, w: number, h: number,
            u0: number, v0: number, u1: number, v1: number, r: number, g: number, b: number, a: number) {
    this.ensure();
    const o = this.n * 16, d = this.data;
    d[o] = cs * w; d[o + 1] = -sn * h; d[o + 2] = sn * w; d[o + 3] = cs * h;
    d[o + 4] = px + cs * lx - sn * ly;
    d[o + 5] = py + sn * lx + cs * ly;
    d[o + 6] = u0; d[o + 7] = v0; d[o + 8] = u1; d[o + 9] = v1;
    d[o + 10] = r; d[o + 11] = g; d[o + 12] = b; d[o + 13] = a; d[o + 14] = this.em; d[o + 15] = this.look;
    this.n++;
  }
  pushRect(x: number, y: number, w: number, h: number, u0: number, v0: number, u1: number, v1: number,
           r: number, g: number, b: number, a: number) {
    this.pushPivot(x, y, 1, 0, 0, 0, w, h, u0, v0, u1, v1, r, g, b, a);
  }
  pushRot(cx: number, cy: number, ang: number, w: number, h: number,
          u0: number, v0: number, u1: number, v1: number, r: number, g: number, b: number, a: number) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    this.pushPivot(cx, cy, cs, sn, -w * 0.5, -h * 0.5, w, h, u0, v0, u1, v1, r, g, b, a);
  }
}

export type Renderer = {
  render: (t: number) => void;
  ready: () => Promise<void>;
  setBloom: (v: number) => void;
  setFlowerColors: (cfg: FlowerColorConfig) => void;
  setWildlife: (enabled: boolean) => void;
  destroy: (keepCore?: boolean) => void;
};

export type GpuCore = Awaited<ReturnType<typeof initGpuCore>>;

export async function initGpuCore(canvas: HTMLCanvasElement) {
  if (!navigator.gpu) throw new Error('WebGPU nao disponivel neste navegador');
  const adapter = await navigator.gpu.requestAdapter({powerPreference: 'high-performance'});
  if (!adapter) throw new Error('nenhum adaptador WebGPU');
  const device = await adapter.requestDevice();
  device.lost.then((info) => { if (info.reason !== 'destroyed') console.error('WebGPU device lost', info.message); });
  device.addEventListener('uncapturederror', (e: any) => console.error('GPU-ERROR:', e.error && e.error.message));
  const mod = (name: string, code: string) => {
    const m = device.createShaderModule({code});
    m.getCompilationInfo().then((ci: any) => {
      for (const msg of ci.messages) console.error('SHADER', name, msg.type, msg.lineNum + ':' + msg.linePos, msg.message);
    });
    return m;
  };

  const ctx = canvas.getContext('webgpu') as GPUCanvasContext;
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({device, format, alphaMode: 'opaque'});

  const sampler = device.createSampler({magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge'});

  const bglGlobals = device.createBindGroupLayout({
    entries: [{binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {type: 'uniform'}}],
  });
  const bglTex = device.createBindGroupLayout({
    entries: [
      {binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
      {binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'float'}},
    ],
  });
  const bglPostTex1 = device.createBindGroupLayout({
    entries: [
      {binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
      {binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'float'}},
    ],
  });
  const bglFinalTex = device.createBindGroupLayout({
    entries: [
      {binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
      {binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'float'}},
      {binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'float'}},
      {binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: {sampleType: 'float'}},
    ],
  });
  const spriteLayout = device.createPipelineLayout({bindGroupLayouts: [bglGlobals, bglTex]});
  const grassLayout = device.createPipelineLayout({bindGroupLayouts: [bglGlobals]});
  const postLayout1 = device.createPipelineLayout({bindGroupLayouts: [bglGlobals, bglPostTex1]});
  const finalLayout = device.createPipelineLayout({bindGroupLayouts: [bglGlobals, bglFinalTex]});

  const PREMULT: GPUBlendState = {
    color: {srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add'},
    alpha: {srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add'},
  };
  const ADD: GPUBlendState = {
    color: {srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add'},
    alpha: {srcFactor: 'one', dstFactor: 'one', operation: 'add'},
  };
  const vertLayout = [
    {
      arrayStride: 64, stepMode: 'instance' as const,
      attributes: [
        {shaderLocation: 0, offset: 0, format: 'float32x4' as const},
        {shaderLocation: 1, offset: 16, format: 'float32x4' as const},
        {shaderLocation: 2, offset: 32, format: 'float32x4' as const},
        {shaderLocation: 3, offset: 48, format: 'float32x4' as const},
      ],
    },
  ];

  const spriteVS = mod('SPRITE_WGSL', SPRITE_WGSL);
  const grassVS = mod('GRASS_WGSL', GRASS_WGSL);
  const brightMod = mod('BRIGHT_WGSL', BRIGHT_WGSL);
  const blurMod = mod('BLUR_WGSL', BLUR_WGSL);
  const dofMod = mod('DOF_WGSL', DOF_WGSL);
  const finalMod = mod('FINAL_WGSL', FINAL_WGSL);

  const [
    spriteAlpha, spriteAdd, grassPipe,
    brightPipe, blurHPipe, blurVPipe, dofHPipe, dofVPipe, finalPipe,
  ] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: spriteLayout,
      vertex: {module: spriteVS, entryPoint: 'vs', buffers: vertLayout},
      fragment: {module: spriteVS, entryPoint: 'fs', targets: [{format: 'rgba8unorm', blend: PREMULT}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: spriteLayout,
      vertex: {module: spriteVS, entryPoint: 'vs', buffers: vertLayout},
      fragment: {module: spriteVS, entryPoint: 'fs', targets: [{format: 'rgba8unorm', blend: ADD}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: grassLayout,
      vertex: {
        module: grassVS, entryPoint: 'vs', buffers: [
          {arrayStride: 8, stepMode: 'vertex', attributes: [{shaderLocation: 0, offset: 0, format: 'float32x2'}]},
          {
            arrayStride: 52, stepMode: 'instance', attributes: [
              {shaderLocation: 1, offset: 0, format: 'float32x2'},
              {shaderLocation: 2, offset: 8, format: 'float32x4'},
              {shaderLocation: 3, offset: 24, format: 'float32x4'},
              {shaderLocation: 4, offset: 40, format: 'unorm8x4'},
              {shaderLocation: 5, offset: 44, format: 'unorm8x4'},
              {shaderLocation: 6, offset: 48, format: 'unorm8x4'},
            ],
          },
        ],
      },
      fragment: {module: grassVS, entryPoint: 'fs', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: postLayout1,
      vertex: {module: brightMod, entryPoint: 'vs'},
      fragment: {module: brightMod, entryPoint: 'fs', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: postLayout1,
      vertex: {module: blurMod, entryPoint: 'vs'},
      fragment: {module: blurMod, entryPoint: 'fsH', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: postLayout1,
      vertex: {module: blurMod, entryPoint: 'vs'},
      fragment: {module: blurMod, entryPoint: 'fsV', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: postLayout1,
      vertex: {module: dofMod, entryPoint: 'vs'},
      fragment: {module: dofMod, entryPoint: 'fsH', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: postLayout1,
      vertex: {module: dofMod, entryPoint: 'vs'},
      fragment: {module: dofMod, entryPoint: 'fsV', targets: [{format: 'rgba8unorm'}]},
      primitive: {topology: 'triangle-list'},
    }),
    device.createRenderPipelineAsync({
      layout: finalLayout,
      vertex: {module: finalMod, entryPoint: 'vs'},
      fragment: {module: finalMod, entryPoint: 'fs', targets: [{format}]},
      primitive: {topology: 'triangle-list'},
    }),
  ]);

  const globalsBuf = device.createBuffer({size: 320, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST});
  const globalsBG = device.createBindGroup({layout: bglGlobals, entries: [{binding: 0, resource: {buffer: globalsBuf}}]});

  const coreTextures: GPUTexture[] = [];
  const coreBuffers: GPUBuffer[] = [globalsBuf];
  let coreTexBytes = 0;
  let coreBufBytes = 320;
  const trackCoreTex = (tex: GPUTexture, w: number, h: number) => {
    coreTextures.push(tex);
    coreTexBytes += w * h * 4;
    return tex;
  };
  const trackCoreBuf = (buf: GPUBuffer, size: number) => {
    coreBuffers.push(buf);
    coreBufBytes += size;
    return buf;
  };

  function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return [c, c.getContext('2d')!];
  }

  function createGpuTex(w: number, h: number, track = true): Tex {
    const tex = device.createTexture({size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT});
    if (track) trackCoreTex(tex, w, h);
    const view = tex.createView();
    const bg = device.createBindGroup({layout: bglTex, entries: [{binding: 0, resource: sampler}, {binding: 1, resource: view}]});
    return {tex, view, bg, w, h};
  }

  function uploadAndRelease(c: HTMLCanvasElement): Tex {
    const w = Math.max(1, c.width), h = Math.max(1, c.height);
    const t = createGpuTex(w, h, true);
    device.queue.copyExternalImageToTexture({source: c}, {texture: t.tex}, [w, h]);
    releaseCanvas(c);
    return t;
  }

  const refresh = (c: HTMLCanvasElement, T: Tex) => device.queue.copyExternalImageToTexture({source: c}, {texture: T.tex}, [T.w, T.h]);

  const leafTex = (() => {
    const [c, lg] = makeCanvas(64, 64);
    lg.translate(32, 32);
    lg.fillStyle = '#fff';
    lg.beginPath(); lg.moveTo(-26, 0); lg.quadraticCurveTo(-6, -22, 26, 0); lg.quadraticCurveTo(-6, 18, -26, 0); lg.fill();
    return uploadAndRelease(c);
  })();

  const flowerTex = (() => {
    const [c, flg] = makeCanvas(64, 64);
    const FR = 20;
    flg.fillStyle = '#fff';
    for (let k = 0; k < 5; k++) {
      const an = k * 1.2566;
      flg.beginPath(); flg.ellipse(32 + Math.cos(an) * FR * 0.8, 32 + Math.sin(an) * FR * 0.55, FR * 0.62, FR * 0.42, an, 0, Math.PI * 2); flg.fill();
    }
    return uploadAndRelease(c);
  })();

  const flowerCenterTex = (() => {
    const [c, fcg] = makeCanvas(64, 64);
    const FR = 20;
    fcg.fillStyle = '#fff';
    fcg.beginPath(); fcg.arc(32, 32, FR * 0.42, 0, Math.PI * 2); fcg.fill();
    return uploadAndRelease(c);
  })();

  const seedTex = (() => {
    const [c, sdg] = makeCanvas(48, 128);
    sdg.fillStyle = '#dcd5a2';
    sdg.beginPath(); sdg.ellipse(24, 64, 14, 38, 0, 0, Math.PI * 2); sdg.fill();
    return uploadAndRelease(c);
  })();

  const moteTex = (() => {
    const [c, mg] = makeCanvas(64, 64);
    const mgrad = mg.createRadialGradient(32, 32, 0, 32, 32, 32);
    mgrad.addColorStop(0, 'rgba(255,255,255,1)'); mgrad.addColorStop(0.35, 'rgba(255,255,255,0.55)'); mgrad.addColorStop(1, 'rgba(255,255,255,0)');
    mg.fillStyle = mgrad; mg.fillRect(0, 0, 64, 64);
    return uploadAndRelease(c);
  })();

  const starPointTex = (() => {
    const [c, spg] = makeCanvas(64, 64);
    const spgrad = spg.createRadialGradient(32, 32, 0, 32, 32, 32);
    spgrad.addColorStop(0, 'rgba(255,255,255,1)');
    spgrad.addColorStop(0.24, 'rgba(255,255,255,0.96)');
    spgrad.addColorStop(0.52, 'rgba(255,255,255,0.36)');
    spgrad.addColorStop(1, 'rgba(255,255,255,0)');
    spg.fillStyle = spgrad; spg.fillRect(0, 0, 64, 64);
    return uploadAndRelease(c);
  })();

  const starGlintTex = (() => {
    const [c, sgg] = makeCanvas(64, 64);
    const sggrad = sgg.createRadialGradient(32, 32, 0, 32, 32, 24);
    sggrad.addColorStop(0, 'rgba(255,255,255,0.85)');
    sggrad.addColorStop(0.35, 'rgba(255,255,255,0.22)');
    sggrad.addColorStop(1, 'rgba(255,255,255,0)');
    sgg.fillStyle = sggrad; sgg.fillRect(0, 0, 64, 64);
    sgg.fillStyle = 'rgba(255,255,255,0.85)';
    sgg.beginPath(); sgg.ellipse(32, 32, 30, 1.3, 0, 0, Math.PI * 2); sgg.fill();
    sgg.beginPath(); sgg.ellipse(32, 32, 1.3, 30, 0, 0, Math.PI * 2); sgg.fill();
    return uploadAndRelease(c);
  })();

  const moonHaloTex = (() => {
    const [c, mhg] = makeCanvas(128, 128);
    const mhgrad = mhg.createRadialGradient(64, 64, 0, 64, 64, 64);
    mhgrad.addColorStop(0, 'rgba(255,255,255,1)');
    mhgrad.addColorStop(0.18, 'rgba(255,255,255,0.68)');
    mhgrad.addColorStop(0.45, 'rgba(255,255,255,0.24)');
    mhgrad.addColorStop(0.75, 'rgba(255,255,255,0.06)');
    mhgrad.addColorStop(1, 'rgba(255,255,255,0)');
    mhg.fillStyle = mhgrad; mhg.fillRect(0, 0, 128, 128);
    return uploadAndRelease(c);
  })();

  function buildChristmasTextures(upload: (c: HTMLCanvasElement) => Tex) {
    // Christmas tree topper star texture (128 x 128)
    const starTex = (() => {
      const [c, sg2] = makeCanvas(128, 128);
      const ag = sg2.createRadialGradient(64, 64, 0, 64, 64, 62);
      ag.addColorStop(0, 'rgba(255,244,175,0.95)'); ag.addColorStop(0.38, 'rgba(255,204,76,0.45)'); ag.addColorStop(1, 'rgba(255,180,40,0)');
      sg2.fillStyle = ag; sg2.fillRect(0, 0, 128, 128);
      // delicate anime cross-flare rays
      sg2.fillStyle = 'rgba(255,248,210,0.8)';
    sg2.beginPath(); sg2.ellipse(64, 64, 52, 2.2, 0, 0, Math.PI * 2); sg2.fill();
    sg2.beginPath(); sg2.ellipse(64, 64, 2.2, 52, 0, 0, Math.PI * 2); sg2.fill();
    // 5-pointed golden star
    sg2.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 === 0 ? 28 : 12;
      const px = 64 + Math.cos(a) * rad, py = 64 + Math.sin(a) * rad;
      if (i === 0) sg2.moveTo(px, py); else sg2.lineTo(px, py);
    }
    sg2.closePath();
    const stg = sg2.createLinearGradient(64, 34, 64, 92);
    stg.addColorStop(0, '#fff7cc'); stg.addColorStop(0.55, '#ffd24c'); stg.addColorStop(1, '#e69b22');
    sg2.fillStyle = stg; sg2.fill();
      sg2.fillStyle = 'rgba(255,255,245,0.95)';
      sg2.beginPath(); sg2.arc(64, 63, 6.5, 0, Math.PI * 2); sg2.fill();
      return upload(c);
    })();

    // distant flying Santa sleigh + 5 galloping reindeer silhouette (512 x 128, white mask tinted per TOD)
    const sleighTex = (() => {
    const [c, sg2] = makeCanvas(512, 128);
    sg2.fillStyle = '#ffffff';
    sg2.strokeStyle = '#ffffff';
    sg2.lineCap = 'round';
    sg2.lineJoin = 'round';

    // curved sleigh runners + upturned scroll + struts
    sg2.lineWidth = 3.2;
    sg2.beginPath();
    sg2.moveTo(36, 90);
    sg2.quadraticCurveTo(96, 95, 148, 90);
    sg2.quadraticCurveTo(164, 88, 165, 76);
    sg2.quadraticCurveTo(164, 69, 155, 72);
    sg2.stroke();
    sg2.lineWidth = 2.6;
    for (const sx of [58, 96, 134]) {
      sg2.beginPath(); sg2.moveTo(sx, 80); sg2.lineTo(sx - 2, 92); sg2.stroke();
    }

    // sculpted sleigh body + gift sack
    sg2.beginPath();
    sg2.moveTo(42, 52);
    sg2.quadraticCurveTo(54, 48, 70, 58);
    sg2.quadraticCurveTo(92, 65, 114, 62);
    sg2.quadraticCurveTo(136, 58, 150, 54);
    sg2.quadraticCurveTo(148, 74, 134, 83);
    sg2.lineTo(54, 83);
    sg2.quadraticCurveTo(40, 74, 42, 52);
    sg2.closePath();
    sg2.fill();

    // gift sack behind Santa
    sg2.beginPath(); sg2.ellipse(68, 52, 16, 13, -0.25, 0, Math.PI * 2); sg2.fill();
    sg2.beginPath(); sg2.arc(57, 43, 6, 0, Math.PI * 2); sg2.fill();

    // Santa silhouette: torso, head, drooping hat + pom-pom, arm holding reins
    sg2.beginPath(); sg2.ellipse(104, 54, 13, 12, -0.1, 0, Math.PI * 2); sg2.fill();
    sg2.beginPath(); sg2.arc(107, 38, 7.5, 0, Math.PI * 2); sg2.fill();
    sg2.beginPath();
    sg2.moveTo(100, 35);
    sg2.quadraticCurveTo(106, 22, 114, 33);
    sg2.lineTo(94, 36);
    sg2.closePath();
    sg2.fill();
    sg2.beginPath(); sg2.arc(92, 36, 2.8, 0, Math.PI * 2); sg2.fill();
    sg2.lineWidth = 3.5;
    sg2.beginPath(); sg2.moveTo(111, 48); sg2.lineTo(126, 46); sg2.stroke();

    // reins stretching across the team to the lead reindeer
    sg2.lineWidth = 1.5;
    sg2.beginPath();
    sg2.moveTo(126, 46);
    sg2.quadraticCurveTo(235, 67, 352, 54);
    sg2.quadraticCurveTo(410, 48, 456, 44);
    sg2.stroke();
    sg2.beginPath();
    sg2.moveTo(126, 47);
    sg2.quadraticCurveTo(215, 74, 255, 65);
    sg2.stroke();

    const drawReindeer = (cx: number, cy: number, sc: number, phase: number) => {
      sg2.save();
      sg2.translate(cx, cy);
      sg2.scale(sc, sc);
      // body
      sg2.beginPath();
      sg2.moveTo(-15, 2);
      sg2.quadraticCurveTo(-4, -5, 11, -1);
      sg2.quadraticCurveTo(16, 2, 11, 6);
      sg2.quadraticCurveTo(-2, 8, -14, 5);
      sg2.closePath();
      sg2.fill();
      // tail
      sg2.lineWidth = 2.2;
      sg2.beginPath(); sg2.moveTo(-14, 1); sg2.lineTo(-19, -4); sg2.stroke();
      // neck & proud head
      sg2.beginPath();
      sg2.moveTo(7, 2);
      sg2.lineTo(14, -12);
      sg2.lineTo(27, -10);
      sg2.quadraticCurveTo(25, -5, 18, -5);
      sg2.lineTo(13, 5);
      sg2.closePath();
      sg2.fill();
      // ear
      sg2.beginPath(); sg2.moveTo(14, -12); sg2.lineTo(11, -17); sg2.lineTo(16, -13); sg2.closePath(); sg2.fill();
      // branching antlers
      sg2.lineWidth = 1.6;
      sg2.beginPath();
      sg2.moveTo(16, -12); sg2.quadraticCurveTo(12, -21, 7, -25);
      sg2.moveTo(13, -18); sg2.lineTo(18, -22);
      sg2.moveTo(11, -20); sg2.lineTo(5, -21);
      sg2.stroke();
      // 4 galloping legs
      const fLift = Math.sin(phase) * 3.5;
      const bKick = Math.cos(phase) * 3.5;
      sg2.lineWidth = 2.4;
      sg2.beginPath();
      sg2.moveTo(9, 4); sg2.lineTo(19, 10 - fLift); sg2.lineTo(23, 13 - fLift);
      sg2.moveTo(6, 5); sg2.lineTo(13, 14 + fLift * 0.5); sg2.lineTo(9, 17 + fLift * 0.5);
      sg2.moveTo(-10, 4); sg2.lineTo(-20, 12 + bKick); sg2.lineTo(-26, 14 + bKick);
      sg2.moveTo(-12, 3); sg2.lineTo(-16, 13 - bKick * 0.5); sg2.lineTo(-22, 16 - bKick * 0.5);
      sg2.stroke();
      sg2.restore();
    };

    drawReindeer(232, 74, 0.86, 0.0);
    drawReindeer(262, 68, 0.86, 1.4);
    drawReindeer(336, 66, 0.90, 2.3);
    drawReindeer(368, 59, 0.90, 0.8);
      drawReindeer(448, 51, 0.95, 1.8);
      return upload(c);
    })();
    return {starTex, sleighTex};
  }

  function buildHalloweenTextures(upload: (c: HTMLCanvasElement) => Tex) {
    // Halloween jack-o'-lantern & heirloom pumpkin textures (6 variants: 256x256 body + emissive carved face mask)
    const pumpkinTex: Tex[] = [];
    const pumpkinGlowTex: (Tex | null)[] = [];
  {
    type PumpkinSpec = {
      rx: number; ry: number; lobes: number; stemLean: number; stemH: number;
      carved: boolean; tendril: boolean; leaf: number; mottle: boolean;
      pal: {hi: string; lit: string; mid: string; shade: string; deep: string; crease: string; flesh: string; fleshHi: string; rim: string};
    };
    const PUMPKIN_SPECS: PumpkinSpec[] = [
      { // 0: classic plump harvest jack-o'-lantern
        rx: 84, ry: 68, lobes: 7, stemLean: -10, stemH: 26, carved: true, tendril: true, leaf: 1, mottle: false,
        pal: {hi: '#ffc95c', lit: '#ff9624', mid: '#de5b10', shade: '#992f0d', deep: '#491514', crease: '#361012', flesh: '#dc7e22', fleshHi: '#ffba52', rim: '#2b0f0c'},
      },
      { // 1: tall spooky wicked jack-o'-lantern
        rx: 72, ry: 78, lobes: 5, stemLean: 14, stemH: 30, carved: true, tendril: false, leaf: 0, mottle: false,
        pal: {hi: '#ffb64c', lit: '#ee751a', mid: '#c2400e', shade: '#7e200d', deep: '#3e0f14', crease: '#2e0a10', flesh: '#d46e1e', fleshHi: '#f8a644', rim: '#250b0c'},
      },
      { // 2: squat golden Cinderella jack-o'-lantern
        rx: 94, ry: 57, lobes: 7, stemLean: -14, stemH: 22, carved: true, tendril: true, leaf: -1, mottle: false,
        pal: {hi: '#ffdd74', lit: '#f6a328', mid: '#d66d14', shade: '#8e380e', deep: '#4a1b12', crease: '#381310', flesh: '#eb982e', fleshHi: '#ffd066', rim: '#2f130c'},
      },
      { // 3: deep russet crooked-smirk jack-o'-lantern
        rx: 80, ry: 71, lobes: 7, stemLean: 10, stemH: 25, carved: true, tendril: false, leaf: 1, mottle: false,
        pal: {hi: '#ff9a48', lit: '#da5a1b', mid: '#a43214', shade: '#661912', deep: '#350d14', crease: '#270910', flesh: '#ce6220', fleshHi: '#f29640', rim: '#230b0e'},
      },
      { // 4: pale cream ghostly heirloom jack-o'-lantern
        rx: 86, ry: 65, lobes: 7, stemLean: -7, stemH: 24, carved: true, tendril: true, leaf: 0, mottle: true,
        pal: {hi: '#fff7e2', lit: '#ebd9b2', mid: '#c6ac80', shade: '#8a7050', deep: '#47372c', crease: '#372924', flesh: '#f0b662', fleshHi: '#ffe09a', rim: '#32231e'},
      },
      { // 5: uncarved mottled autumn heirloom companion
        rx: 88, ry: 59, lobes: 7, stemLean: 12, stemH: 23, carved: false, tendril: true, leaf: -1, mottle: true,
        pal: {hi: '#ffd262', lit: '#ee8e24', mid: '#bf5415', shade: '#7b2a11', deep: '#3f1514', crease: '#2f0f12', flesh: '#e08224', fleshHi: '#ffba52', rim: '#2b100c'},
      },
    ];

    const buildContour = (cx: number, rawCy: number, rx: number, ry: number, lobes: number) => {
      const pts: [number, number][] = [];
      const N = 128;
      let maxY = -1e9;
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2;
        const c = Math.cos(th), s = Math.sin(th);
        const u = Math.asin(clamp(c, -1, 1)) / (Math.PI * 0.5);
        const lobeH = Math.pow(Math.abs(Math.cos(u * lobes * Math.PI * 0.5)), 0.72);
        const scWeight = Math.pow(Math.abs(s), 1.35) * (s < 0 ? 1.15 : 0.72);
        const scallop = (lobeH - 0.35) * 7.2 * scWeight;
        const basin = s < 0 && Math.abs(c) < 0.42
          ? 10.5 * Math.pow(Math.max(0, 1 - (c / 0.42) ** 2), 1.6) * Math.max(0, -s)
          : 0;
        const flat = s > 0.62
          ? 6.2 * Math.pow((s - 0.62) / 0.38, 1.45) * Math.max(0, 1 - c * c * 1.4)
          : 0;
        const x = cx + c * rx * (1 + 0.038 * (1 - s * s));
        const y = rawCy + s * ry - (s < 0 ? scallop - basin : -scallop + flat);
        if (y > maxY) maxY = y;
        pts.push([x, y]);
      }
      const dy = 224 - maxY;
      for (const pt of pts) pt[1] += dy;
      return {pts, cy: rawCy + dy};
    };

    const traceContour = (k: CanvasRenderingContext2D, pts: [number, number][]) => {
      k.beginPath();
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % n];
        const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
        if (i === 0) {
          const pLast = pts[n - 1];
          k.moveTo((pLast[0] + p0[0]) * 0.5, (pLast[1] + p0[1]) * 0.5);
        }
        k.quadraticCurveTo(p0[0], p0[1], mx, my);
      }
      k.closePath();
    };

    const traceFace = (k: CanvasRenderingContext2D, vi: number, cx: number, cy: number, rx: number, ry: number) => {
      const sx = rx / 84, sy = ry / 68;
      const X = (dx: number) => cx + dx * sx;
      const Y = (dy: number) => cy + dy * sy;
      k.beginPath();
      if (vi === 0) {
        // classic mischievous jack-o'-lantern
        k.moveTo(X(-41), Y(-9)); k.quadraticCurveTo(X(-33), Y(-25), X(-23), Y(-33)); k.lineTo(X(-10), Y(-11)); k.closePath();
        k.moveTo(X(10), Y(-11)); k.lineTo(X(23), Y(-33)); k.quadraticCurveTo(X(33), Y(-25), X(41), Y(-9)); k.closePath();
        k.moveTo(X(-8), Y(8)); k.lineTo(X(0), Y(-6)); k.lineTo(X(8), Y(8)); k.closePath();
        k.moveTo(X(-46), Y(16));
        k.lineTo(X(-29), Y(21)); k.lineTo(X(-26), Y(13)); k.lineTo(X(-14), Y(15)); k.lineTo(X(-12), Y(23));
        k.lineTo(X(12), Y(23)); k.lineTo(X(14), Y(15)); k.lineTo(X(26), Y(13)); k.lineTo(X(29), Y(21)); k.lineTo(X(46), Y(16));
        k.quadraticCurveTo(X(34), Y(44), X(14), Y(46));
        k.lineTo(X(12), Y(36)); k.lineTo(X(4), Y(36)); k.lineTo(X(2), Y(47));
        k.lineTo(X(-2), Y(47)); k.lineTo(X(-4), Y(36)); k.lineTo(X(-12), Y(36)); k.lineTo(X(-14), Y(46));
        k.quadraticCurveTo(X(-34), Y(44), X(-46), Y(16));
        k.closePath();
      } else if (vi === 1) {
        // tall wicked jack-o'-lantern with sharp slanted eyes & staggered fangs
        k.moveTo(X(-38), Y(-14)); k.lineTo(X(-24), Y(-34)); k.lineTo(X(-7), Y(-15)); k.quadraticCurveTo(X(-22), Y(-11), X(-38), Y(-14)); k.closePath();
        k.moveTo(X(7), Y(-15)); k.lineTo(X(24), Y(-34)); k.lineTo(X(38), Y(-14)); k.quadraticCurveTo(X(22), Y(-11), X(7), Y(-15)); k.closePath();
        k.moveTo(X(-7), Y(7)); k.lineTo(X(0), Y(-7)); k.lineTo(X(7), Y(7)); k.lineTo(X(0), Y(4)); k.closePath();
        k.moveTo(X(-42), Y(10));
        k.lineTo(X(-24), Y(21)); k.lineTo(X(-19), Y(12)); k.lineTo(X(-8), Y(23));
        k.lineTo(X(0), Y(13)); k.lineTo(X(8), Y(23)); k.lineTo(X(19), Y(12)); k.lineTo(X(24), Y(21)); k.lineTo(X(42), Y(10));
        k.quadraticCurveTo(X(28), Y(44), X(11), Y(45));
        k.lineTo(X(7), Y(34)); k.lineTo(X(0), Y(45)); k.lineTo(X(-7), Y(34)); k.lineTo(X(-11), Y(45));
        k.quadraticCurveTo(X(-28), Y(44), X(-42), Y(10));
        k.closePath();
      } else if (vi === 2) {
        // jolly crescent-eyed jack-o'-lantern with single gap tooth
        k.moveTo(X(-42), Y(-6)); k.quadraticCurveTo(X(-26), Y(-32), X(-10), Y(-6)); k.quadraticCurveTo(X(-26), Y(-17), X(-42), Y(-6)); k.closePath();
        k.moveTo(X(10), Y(-6)); k.quadraticCurveTo(X(26), Y(-32), X(42), Y(-6)); k.quadraticCurveTo(X(26), Y(-17), X(10), Y(-6)); k.closePath();
        k.moveTo(X(-8), Y(9)); k.quadraticCurveTo(X(0), Y(-5), X(8), Y(9)); k.closePath();
        k.moveTo(X(-42), Y(16));
        k.quadraticCurveTo(X(-24), Y(22), X(-11), Y(22));
        k.lineTo(X(-9), Y(33)); k.lineTo(X(4), Y(33)); k.lineTo(X(6), Y(22));
        k.quadraticCurveTo(X(24), Y(22), X(42), Y(16));
        k.quadraticCurveTo(X(26), Y(46), X(0), Y(46));
        k.quadraticCurveTo(X(-26), Y(46), X(-42), Y(16));
        k.closePath();
      } else if (vi === 3) {
        // sly crooked witchy jack-o'-lantern
        k.moveTo(X(-40), Y(-8)); k.quadraticCurveTo(X(-24), Y(-27), X(-10), Y(-10)); k.quadraticCurveTo(X(-25), Y(-15), X(-40), Y(-8)); k.closePath();
        k.moveTo(X(10), Y(-11)); k.lineTo(X(24), Y(-34)); k.lineTo(X(40), Y(-12)); k.closePath();
        k.moveTo(X(-6), Y(7)); k.lineTo(X(2), Y(-6)); k.lineTo(X(8), Y(8)); k.closePath();
        k.moveTo(X(-42), Y(19));
        k.quadraticCurveTo(X(-20), Y(27), X(-8), Y(18));
        k.lineTo(X(-4), Y(29)); k.lineTo(X(6), Y(27)); k.lineTo(X(9), Y(17));
        k.quadraticCurveTo(X(26), Y(20), X(42), Y(10));
        k.quadraticCurveTo(X(28), Y(43), X(2), Y(45));
        k.quadraticCurveTo(X(-25), Y(45), X(-42), Y(19));
        k.closePath();
      } else {
        // pale heirloom ghostly expression (arched spooky eyes + wavy mouth)
        k.moveTo(X(-38), Y(-7)); k.quadraticCurveTo(X(-36), Y(-33), X(-22), Y(-33)); k.quadraticCurveTo(X(-10), Y(-31), X(-11), Y(-7)); k.quadraticCurveTo(X(-24), Y(-12), X(-38), Y(-7)); k.closePath();
        k.moveTo(X(11), Y(-7)); k.quadraticCurveTo(X(10), Y(-31), X(22), Y(-33)); k.quadraticCurveTo(X(36), Y(-33), X(38), Y(-7)); k.quadraticCurveTo(X(24), Y(-12), X(11), Y(-7)); k.closePath();
        k.moveTo(X(-7), Y(7)); k.lineTo(X(0), Y(-4)); k.lineTo(X(7), Y(7)); k.closePath();
        k.moveTo(X(-38), Y(20));
        k.quadraticCurveTo(X(-24), Y(12), X(-14), Y(22));
        k.quadraticCurveTo(X(0), Y(13), X(14), Y(22));
        k.quadraticCurveTo(X(26), Y(12), X(38), Y(20));
        k.quadraticCurveTo(X(26), Y(44), X(14), Y(38));
        k.quadraticCurveTo(X(0), Y(47), X(-14), Y(38));
        k.quadraticCurveTo(X(-26), Y(44), X(-38), Y(20));
        k.closePath();
      }
    };

    const drawSmallLeaf = (k: CanvasRenderingContext2D, lx: number, ly: number, ang: number, sc: number, side: number) => {
      k.save();
      k.translate(lx, ly);
      k.rotate(ang);
      k.scale(side * sc, sc);
      k.beginPath();
      k.moveTo(0, 0);
      k.quadraticCurveTo(10, -14, 24, -10);
      k.quadraticCurveTo(18, -3, 28, 1);
      k.quadraticCurveTo(16, 8, 18, 14);
      k.quadraticCurveTo(8, 10, 0, 0);
      k.closePath();
      const lg = k.createLinearGradient(0, -10, 26, 12);
      lg.addColorStop(0, '#c86e28');
      lg.addColorStop(0.55, '#96421a');
      lg.addColorStop(1, '#582214');
      k.fillStyle = lg;
      k.fill();
      k.strokeStyle = 'rgba(46,16,10,0.65)';
      k.lineWidth = 1.4;
      k.stroke();
      k.beginPath();
      k.moveTo(1, 0);
      k.quadraticCurveTo(13, -1, 24, 0);
      k.strokeStyle = 'rgba(240,178,96,0.45)';
      k.lineWidth = 1.2;
      k.stroke();
      k.restore();
    };

    for (let vi = 0; vi < PUMPKIN_SPECS.length; vi++) {
      const sp = PUMPKIN_SPECS[vi];
      const [bc, bg] = makeCanvas(256, 256);
      const [gc, gg] = makeCanvas(256, 256);
      const cx = 128;
      const {pts, cy} = buildContour(cx, 224 - sp.ry, sp.rx, sp.ry, sp.lobes);
      const pr = rng(9011 + vi * 137);

      // 1. Optional dried autumn leaf tucked beside resting base
      if (sp.leaf !== 0) {
        drawSmallLeaf(bg, cx + sp.leaf * (sp.rx * 0.72), 219, sp.leaf > 0 ? 0.18 : -0.18, 0.92, sp.leaf);
      }

      // 2. Sculpted pumpkin body + per-lobe 3D shading
      bg.save();
      traceContour(bg, pts);
      bg.clip();

      // base volume fill
      const baseG = bg.createRadialGradient(cx - sp.rx * 0.35, cy - sp.ry * 0.35, sp.rx * 0.08, cx + sp.rx * 0.2, cy + sp.ry * 0.2, sp.rx * 1.35);
      baseG.addColorStop(0, sp.pal.lit);
      baseG.addColorStop(0.55, sp.pal.mid);
      baseG.addColorStop(0.88, sp.pal.shade);
      baseG.addColorStop(1, sp.pal.deep);
      bg.fillStyle = baseG;
      bg.fillRect(0, 0, 256, 256);

      // individual lobes painted back-to-front for spherical rib relief
      const halfN = Math.floor(sp.lobes / 2);
      const order: number[] = [];
      for (let d = halfN; d >= 1; d--) { order.push(-d, d); }
      order.push(0);
      for (const k of order) {
        const u0 = (2 * k - 1) / sp.lobes, u1 = (2 * k + 1) / sp.lobes;
        const xL = cx + sp.rx * Math.sin(clamp(u0, -1, 1) * Math.PI * 0.5);
        const xR = cx + sp.rx * Math.sin(clamp(u1, -1, 1) * Math.PI * 0.5);
        const dxL = xL - cx, dxR = xR - cx;
        const xM = (xL + xR) * 0.5;
        const hw = Math.max(8, (xR - xL) * 0.54);
        const sideT = clamp((k + halfN) / Math.max(1, sp.lobes - 1), 0, 1);
        const ryL = sp.ry * 1.03;

        bg.save();
        bg.beginPath();
        bg.moveTo(cx, cy - ryL);
        bg.bezierCurveTo(cx + dxR * 1.34, cy - ryL * 0.55, cx + dxR * 1.34, cy + ryL * 0.55, cx, cy + ryL);
        bg.bezierCurveTo(cx + dxL * 1.34, cy + ryL * 0.55, cx + dxL * 1.34, cy - ryL * 0.55, cx, cy - ryL);
        bg.closePath();
        bg.clip();

        const lg = bg.createRadialGradient(
          xM - hw * 0.32, cy - sp.ry * 0.34, hw * 0.1,
          xM + hw * 0.25, cy + sp.ry * 0.18, Math.max(hw * 2.1, sp.ry * 1.08),
        );
        lg.addColorStop(0, sideT < 0.45 ? sp.pal.hi : sp.pal.lit);
        lg.addColorStop(0.42, sideT < 0.65 ? sp.pal.lit : sp.pal.mid);
        lg.addColorStop(0.82, sideT < 0.5 ? sp.pal.mid : sp.pal.shade);
        lg.addColorStop(1, sp.pal.deep);
        bg.globalAlpha = 0.80;
        bg.fillStyle = lg;
        bg.fillRect(0, 0, 256, 256);

        // warm upper-left catchlight on sunlit ribs
        if (k <= 0) {
          const hg = bg.createRadialGradient(xM - hw * 0.22, cy - sp.ry * 0.36, 1, xM - hw * 0.15, cy - sp.ry * 0.26, hw * 1.15);
          hg.addColorStop(0, 'rgba(255,244,200,0.34)');
          hg.addColorStop(1, 'rgba(255,244,200,0)');
          bg.globalAlpha = k === -1 ? 0.95 : 0.72;
          bg.fillStyle = hg;
          bg.fillRect(0, 0, 256, 256);
        }
        bg.restore();

        // soft shadowed meridian crease between ribs + subtle sunlit ridge highlight
        if (k !== 0) {
          const creaseX = k < 0 ? xR : xL;
          const rxM = Math.max(4, Math.abs(creaseX - cx));
          const a0 = k < 0 ? Math.PI * 0.56 : -Math.PI * 0.44;
          const a1 = k < 0 ? Math.PI * 1.44 : Math.PI * 0.44;
          bg.save();
          bg.strokeStyle = sp.pal.crease;
          bg.globalAlpha = 0.36;
          bg.lineWidth = 4.2;
          bg.beginPath();
          bg.ellipse(cx, cy, rxM, sp.ry * 1.02, 0, a0, a1);
          bg.stroke();
          bg.strokeStyle = 'rgba(255,236,180,0.22)';
          bg.globalAlpha = k < 0 ? 0.9 : 0.48;
          bg.lineWidth = 1.9;
          bg.beginPath();
          bg.ellipse(cx - 2.0, cy - 1.5, rxM, sp.ry * 0.99, 0, a0 + 0.08, a1 - 0.08);
          bg.stroke();
          bg.restore();
        }
      }

      // warm bounced ground light along bottom curve
      const bounce = bg.createLinearGradient(0, 224 - sp.ry * 0.45, 0, 226);
      bounce.addColorStop(0, 'rgba(255,175,85,0)');
      bounce.addColorStop(0.65, 'rgba(255,175,85,0.16)');
      bounce.addColorStop(1, 'rgba(42,14,12,0.45)');
      bg.fillStyle = bounce;
      bg.fillRect(0, 224 - sp.ry * 0.5, 256, sp.ry * 0.6);

      // heirloom mottled shoulder tint + organic painterly speckles
      if (sp.mottle) {
        const mg = bg.createRadialGradient(cx, cy - sp.ry * 0.85, 4, cx, cy - sp.ry * 0.6, sp.rx * 0.65);
        mg.addColorStop(0, vi === 4 ? 'rgba(164,174,132,0.34)' : 'rgba(92,118,54,0.38)');
        mg.addColorStop(1, 'rgba(92,118,54,0)');
        bg.fillStyle = mg;
        bg.fillRect(0, 0, 256, 256);
      }
      for (let i = 0; i < 24; i++) {
        const fx = cx + (pr() - 0.5) * sp.rx * 1.65;
        const fy = cy + (pr() - 0.5) * sp.ry * 1.45;
        const fr = 1.4 + pr() * 3.8;
        bg.fillStyle = pr() < 0.55 ? 'rgba(255,232,175,0.13)' : 'rgba(66,22,12,0.14)';
        bg.beginPath();
        bg.ellipse(fx, fy, fr * 0.8, fr * 1.4, (pr() - 0.5) * 0.4, 0, Math.PI * 2);
        bg.fill();
      }

      // stem basin shadow at top dip
      const topY = cy - sp.ry + 6;
      const basinG = bg.createRadialGradient(cx, topY + 2, 2, cx, topY + 6, 32);
      basinG.addColorStop(0, 'rgba(32,12,10,0.62)');
      basinG.addColorStop(1, 'rgba(32,12,10,0)');
      bg.fillStyle = basinG;
      bg.fillRect(cx - 38, topY - 24, 76, 56);
      bg.restore();

      // subtle anime rim contour (heavier on lower/right shadow edge)
      bg.strokeStyle = sp.pal.rim;
      bg.globalAlpha = 0.52;
      bg.lineWidth = 2.0;
      traceContour(bg, pts);
      bg.stroke();
      bg.globalAlpha = 1;

      // 3. Curly pumpkin vine tendril + sculptural woody stem
      const stemBaseY = cy - sp.ry + 10;
      if (sp.tendril) {
        const dir = sp.stemLean >= 0 ? -1 : 1;
        bg.save();
        bg.strokeStyle = '#4e5f28';
        bg.lineWidth = 2.6;
        bg.lineCap = 'round';
        bg.beginPath();
        bg.moveTo(cx + dir * 6, stemBaseY - 4);
        bg.bezierCurveTo(
          cx + dir * 24, stemBaseY - 16,
          cx + dir * 34, stemBaseY - 4,
          cx + dir * 26, stemBaseY + 6,
        );
        bg.bezierCurveTo(
          cx + dir * 18, stemBaseY + 13,
          cx + dir * 15, stemBaseY + 2,
          cx + dir * 24, stemBaseY + 1,
        );
        bg.stroke();
        bg.strokeStyle = 'rgba(176,196,104,0.45)';
        bg.lineWidth = 1.1;
        bg.stroke();
        bg.restore();
      }

      // woody ridged stem gripping the basin
      const tipX = cx + sp.stemLean, tipY = stemBaseY - sp.stemH;
      bg.save();
      bg.beginPath();
      bg.moveTo(cx - 12, stemBaseY + 4);
      bg.quadraticCurveTo(cx - 8, stemBaseY - sp.stemH * 0.45, tipX - 6, tipY);
      bg.lineTo(tipX + 6, tipY - 2);
      bg.quadraticCurveTo(cx + 8, stemBaseY - sp.stemH * 0.4, cx + 13, stemBaseY + 4);
      bg.quadraticCurveTo(cx + 4, stemBaseY + 7, cx, stemBaseY + 5);
      bg.quadraticCurveTo(cx - 5, stemBaseY + 7, cx - 12, stemBaseY + 4);
      bg.closePath();
      const sg = bg.createLinearGradient(cx - 12, stemBaseY, cx + 12, stemBaseY);
      sg.addColorStop(0, '#787e42');
      sg.addColorStop(0.45, '#52572a');
      sg.addColorStop(1, '#2b2818');
      bg.fillStyle = sg;
      bg.fill();
      bg.strokeStyle = '#231d12';
      bg.lineWidth = 1.6;
      bg.stroke();
      // bark ridge highlight + cut stem tip
      bg.strokeStyle = 'rgba(182,190,114,0.52)';
      bg.lineWidth = 1.6;
      bg.beginPath();
      bg.moveTo(cx - 5, stemBaseY + 2);
      bg.quadraticCurveTo(cx - 4, stemBaseY - sp.stemH * 0.45, tipX - 2, tipY + 1);
      bg.stroke();
      bg.fillStyle = '#b4a26a';
      bg.beginPath();
      bg.ellipse(tipX, tipY - 1, 6.2, 2.8, -0.18, 0, Math.PI * 2);
      bg.fill();
      bg.strokeStyle = '#38301c';
      bg.lineWidth = 1.2;
      bg.stroke();
      bg.restore();

      // 4. Carved face with 3D rind wall bevel & matching candlelight mask
      if (sp.carved) {
        // daytime body: cut flesh wall + recessed dark interior
        bg.save();
        traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
        bg.clip();
        const fg = bg.createLinearGradient(0, cy - 34, 0, cy + 48);
        fg.addColorStop(0, sp.pal.flesh);
        fg.addColorStop(1, sp.pal.fleshHi);
        bg.fillStyle = fg;
        bg.fillRect(0, 0, 256, 256);

        // inner dark cavity shifted slightly upward & inward toward cx to reveal bottom & outer rind thickness
        bg.save();
        bg.translate(cx, cy);
        bg.scale(0.92, 0.96);
        bg.translate(-cx, -cy - 3.0);
        traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
        const cg = bg.createRadialGradient(cx, cy + 16, 4, cx, cy + 10, 62);
        cg.addColorStop(0, '#2a0d08');
        cg.addColorStop(1, '#140404');
        bg.fillStyle = cg;
        bg.fill();
        bg.restore();
        bg.restore();

        // crisp carved rim contour
        bg.save();
        traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
        bg.strokeStyle = sp.pal.rim;
        bg.globalAlpha = 0.62;
        bg.lineWidth = 1.8;
        bg.lineJoin = 'round';
        bg.stroke();
        bg.restore();

        // emissive night candlelight mask: soft subsurface rim bleed + glowing bevel + flame hotspot
        gg.save();
        traceContour(gg, pts);
        gg.clip();
        traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
        gg.lineJoin = 'round';
        gg.strokeStyle = 'rgba(255,104,14,0.18)';
        gg.lineWidth = 11;
        gg.stroke();
        gg.strokeStyle = 'rgba(255,164,44,0.30)';
        gg.lineWidth = 4.5;
        gg.stroke();
        gg.restore();

        gg.save();
        traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
        gg.clip();
        // warm glowing cut-flesh bevel
        gg.fillStyle = '#ff7210';
        gg.fillRect(0, 0, 256, 256);
        // blazing inner candle cavity
        gg.save();
        gg.translate(cx, cy);
        gg.scale(0.92, 0.96);
        gg.translate(-cx, -cy - 3.0);
        traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
        const fgr = gg.createRadialGradient(cx, cy + 18, 3, cx, cy + 10, 66);
        fgr.addColorStop(0, '#fffef2');
        fgr.addColorStop(0.30, '#ffe376');
        fgr.addColorStop(0.68, '#ff9c22');
        fgr.addColorStop(1, '#ff5608');
        gg.fillStyle = fgr;
        gg.fill();
        gg.restore();
        // hot candle core centered low inside the mouth/nose
        const flame = gg.createRadialGradient(cx, cy + 20, 1, cx, cy + 20, 34);
        flame.addColorStop(0, 'rgba(255,255,238,0.68)');
        flame.addColorStop(1, 'rgba(255,220,120,0)');
        gg.fillStyle = flame;
        gg.fillRect(0, 0, 256, 256);
        gg.restore();

        pumpkinGlowTex.push(upload(gc));
      } else {
        releaseCanvas(gc);
        pumpkinGlowTex.push(null);
      }

      pumpkinTex.push(upload(bc));
    }
  }

  // 4-frame animated bat sprite strip (256 x 64, white mask tinted per TOD)
  const batTex = (() => {
    const [c, bg] = makeCanvas(256, 64);
    bg.fillStyle = '#ffffff';
    const wingY = [-17, -2, 16, -7];
    for (let f = 0; f < 4; f++) {
      const cx = f * 64 + 32, cy = 34, wy = wingY[f];
      bg.save();
      // body + pointed ears
      bg.beginPath(); bg.ellipse(cx, cy, 4.2, 7.2, 0, 0, Math.PI * 2); bg.fill();
      bg.beginPath();
      bg.moveTo(cx - 3.5, cy - 5); bg.lineTo(cx - 5.2, cy - 11.5); bg.lineTo(cx - 0.8, cy - 7);
      bg.moveTo(cx + 3.5, cy - 5); bg.lineTo(cx + 5.2, cy - 11.5); bg.lineTo(cx + 0.8, cy - 7);
      bg.fill();
      // symmetric scalloped wings
      for (const sd of [-1, 1]) {
        bg.beginPath();
        bg.moveTo(cx + sd * 3, cy - 2);
        bg.quadraticCurveTo(cx + sd * 14, cy + wy * 0.72 - 7, cx + sd * 27, cy + wy);
        bg.quadraticCurveTo(cx + sd * 21, cy + wy * 0.52 + 8, cx + sd * 15, cy + wy * 0.36 + 7);
        bg.quadraticCurveTo(cx + sd * 11, cy + wy * 0.25 + 9, cx + sd * 8, cy + 5);
        bg.quadraticCurveTo(cx + sd * 5, cy + 7, cx + sd * 3, cy + 4);
        bg.closePath();
        bg.fill();
      }
      bg.restore();
    }
    return upload(c);
  })();
  return {pumpkinTex, pumpkinGlowTex, batTex};
  }

  // 4-frame distant bird silhouette strip (192 x 48, white mask tinted per TOD/haze)
  const birdTex = (() => {
    const [c, bg] = makeCanvas(192, 48);
    bg.strokeStyle = '#ffffff';
    bg.fillStyle = '#ffffff';
    bg.lineCap = 'round';
    bg.lineJoin = 'round';
    const wingY = [-11, -3, 10, -2];
    const wingTip = [-7, 2, 13, 0];
    for (let f = 0; f < 4; f++) {
      const cx = f * 48 + 24, cy = 25, wy = wingY[f], wt = wingTip[f];
      bg.beginPath();
      bg.ellipse(cx, cy + 1, 5.2, 2.2, 0, 0, Math.PI * 2);
      bg.fill();
      for (const sd of [-1, 1]) {
        bg.lineWidth = 2.6;
        bg.beginPath();
        bg.moveTo(cx + sd * 2, cy);
        bg.quadraticCurveTo(cx + sd * 9, cy + wy, cx + sd * 17, cy + wt);
        bg.stroke();
      }
    }
    return uploadAndRelease(c);
  })();

  // 4-frame anime butterfly strip (256 x 64, white mask tinted per butterfly)
  const butterflyTex = (() => {
    const [c, bg] = makeCanvas(256, 64);
    const openK = [1.0, 0.62, 0.24, 0.68];
    for (let f = 0; f < 4; f++) {
      const cx = f * 64 + 32, cy = 32, ok = openK[f];
      bg.save();
      bg.translate(cx, cy);
      // delicate body
      bg.fillStyle = 'rgba(255,255,255,0.75)';
      bg.beginPath();
      bg.ellipse(0, 1, 1.8, 8.5, 0, 0, Math.PI * 2);
      bg.fill();
      for (const sd of [-1, 1]) {
        // upper wing
        bg.fillStyle = 'rgba(255,255,255,0.96)';
        bg.beginPath();
        bg.moveTo(sd * 1.5, -2);
        bg.bezierCurveTo(sd * 11 * ok, -19, sd * 24 * ok, -17, sd * 22 * ok, -1);
        bg.quadraticCurveTo(sd * 12 * ok, 4, sd * 1.5, 2);
        bg.closePath();
        bg.fill();
        // lower wing
        bg.fillStyle = 'rgba(245,245,255,0.88)';
        bg.beginPath();
        bg.moveTo(sd * 1.5, 2);
        bg.bezierCurveTo(sd * 15 * ok, 3, sd * 18 * ok, 17, sd * 8 * ok, 18);
        bg.quadraticCurveTo(sd * 3 * ok, 14, sd * 1.5, 6);
        bg.closePath();
        bg.fill();
      }
      bg.restore();
    }
    return uploadAndRelease(c);
  })();

  // delicate dandelion / pollen puff texture (64 x 64)
  const seedPuffTex = (() => {
    const [c, pg] = makeCanvas(64, 64);
    const rg = pg.createRadialGradient(32, 24, 1, 32, 24, 22);
    rg.addColorStop(0, 'rgba(255,255,248,0.95)');
    rg.addColorStop(0.35, 'rgba(255,252,238,0.48)');
    rg.addColorStop(1, 'rgba(255,252,238,0)');
    pg.fillStyle = rg;
    pg.fillRect(0, 0, 64, 64);
    pg.strokeStyle = 'rgba(255,252,240,0.75)';
    pg.lineCap = 'round';
    pg.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI + (i / 9) * Math.PI;
      pg.beginPath();
      pg.moveTo(32, 25);
      pg.lineTo(32 + Math.cos(a) * 14, 25 + Math.sin(a) * 11 - 2);
      pg.stroke();
    }
    pg.beginPath();
    pg.moveTo(32, 25);
    pg.lineTo(32, 46);
    pg.stroke();
    pg.fillStyle = '#fff9df';
    pg.beginPath();
    pg.arc(32, 46, 2.2, 0, Math.PI * 2);
    pg.fill();
    return uploadAndRelease(c);
  })();

  // subtle Milky Way galactic band (480 x 180, half-res) drawn behind stars on dark moonless nights
  const milkyWayTex = (() => {
    const MW = 480, MH = 180;
    const [c, mg2] = makeCanvas(MW, MH);
    const r = rng(7741);
    mg2.filter = 'blur(9px)';
    for (let i = 0; i < 42; i++) {
      const u = i / 41;
      const x = 35 + u * (MW - 70) + (r() - 0.5) * 22;
      const y = MH * 0.52 + (r() - 0.5) * 29;
      const rx = 32.5 + r() * 47.5, ry = 16 + r() * 24;
      const edge = Math.sin(Math.PI * u);
      const a = (0.045 + r() * 0.055) * edge;
      mg2.fillStyle = r() < 0.3 ? `rgba(178,196,245,${a})` : `rgba(148,170,235,${a})`;
      mg2.beginPath();
      mg2.ellipse(x, y, rx, ry, (r() - 0.5) * 0.35, 0, Math.PI * 2);
      mg2.fill();
    }
    mg2.filter = 'blur(5px)';
    for (let i = 0; i < 36; i++) {
      const u = 0.08 + r() * 0.84;
      const x = 30 + u * (MW - 60) + (r() - 0.5) * 15;
      const y = MH * 0.52 + (r() - 0.5) * 13;
      const rx = 12 + r() * 24, ry = 5 + r() * 9;
      const a = (0.04 + r() * 0.05) * Math.sin(Math.PI * u);
      mg2.fillStyle = r() < 0.35 ? `rgba(246,232,215,${a})` : `rgba(210,224,255,${a})`;
      mg2.beginPath();
      mg2.ellipse(x, y, rx, ry, (r() - 0.5) * 0.25, 0, Math.PI * 2);
      mg2.fill();
    }
    // subtle dark dust rift down the spine
    mg2.globalCompositeOperation = 'destination-out';
    mg2.filter = 'blur(7px)';
    for (let i = 0; i < 16; i++) {
      const u = 0.14 + (i / 15) * 0.72;
      const x = 30 + u * (MW - 60) + (r() - 0.5) * 12.5;
      const y = MH * 0.52 + (r() - 0.5) * 7;
      mg2.fillStyle = `rgba(0,0,0,${0.18 + r() * 0.16})`;
      mg2.beginPath();
      mg2.ellipse(x, y, 21 + r() * 22, 5 + r() * 7, (r() - 0.5) * 0.2, 0, Math.PI * 2);
      mg2.fill();
    }
    return uploadAndRelease(c);
  })();

  // lazy soft post-rain rainbow arc (512 x 256)
  let rainbowTex: Tex | null = null;
  function getRainbowTex(): Tex {
    if (rainbowTex) return rainbowTex;
    const RW = 512, RH = 256;
    const [c, rg] = makeCanvas(RW, RH);
    const cx = RW * 0.5, cy = RH * 1.02;
    const r0 = 165, r1 = 222.5;
    const grad = rg.createRadialGradient(cx, cy, r0, cx, cy, r1);
    grad.addColorStop(0.0, 'rgba(130,115,245,0)');
    grad.addColorStop(0.14, 'rgba(138,125,250,0.22)');
    grad.addColorStop(0.30, 'rgba(100,190,255,0.26)');
    grad.addColorStop(0.46, 'rgba(120,235,165,0.27)');
    grad.addColorStop(0.62, 'rgba(255,240,120,0.30)');
    grad.addColorStop(0.78, 'rgba(255,175,95,0.28)');
    grad.addColorStop(0.92, 'rgba(255,110,105,0.22)');
    grad.addColorStop(1.0, 'rgba(255,110,105,0)');
    rg.fillStyle = grad;
    rg.fillRect(0, 0, RW, RH);
    rg.globalCompositeOperation = 'destination-in';
    const fadeY = rg.createLinearGradient(0, RH * 0.35, 0, RH);
    fadeY.addColorStop(0, 'rgba(0,0,0,1)');
    fadeY.addColorStop(0.72, 'rgba(0,0,0,0.65)');
    fadeY.addColorStop(1, 'rgba(0,0,0,0)');
    rg.fillStyle = fadeY;
    rg.fillRect(0, 0, RW, RH);
    rainbowTex = uploadAndRelease(c);
    return rainbowTex;
  }

  // rustic trail lantern post + warm emissive window (128 x 192)
  const [lanternTex, lanternGlowTex] = (() => {
    const [bc, bg] = makeCanvas(128, 192);
    const [gc, gg] = makeCanvas(128, 192);
    const cx = 64;
    // stone base
    bg.fillStyle = '#5c5e5a';
    bg.beginPath();
    bg.moveTo(cx - 17, 184); bg.lineTo(cx + 17, 184);
    bg.lineTo(cx + 13, 166); bg.lineTo(cx - 13, 166);
    bg.closePath(); bg.fill();
    bg.fillStyle = '#7b7d77';
    bg.fillRect(cx - 12, 166, 9, 18);
    // weathered wooden post
    bg.fillStyle = '#4e392d';
    bg.fillRect(cx - 5, 76, 10, 92);
    bg.fillStyle = '#6c5140';
    bg.fillRect(cx - 5, 76, 4, 92);
    // lantern platform
    bg.fillStyle = '#3b2b22';
    bg.fillRect(cx - 18, 72, 36, 7);
    // lantern frame + glass housing
    bg.fillStyle = '#2d221c';
    bg.fillRect(cx - 14, 34, 28, 40);
    bg.fillStyle = 'rgba(210,224,228,0.42)';
    bg.fillRect(cx - 10, 38, 20, 31);
    // cross lattice bars
    bg.fillStyle = '#2d221c';
    bg.fillRect(cx - 1, 38, 2, 31);
    bg.fillRect(cx - 10, 52, 20, 2);
    // pitched roof cap + finial
    bg.fillStyle = '#3b2b22';
    bg.beginPath();
    bg.moveTo(cx - 24, 36);
    bg.lineTo(cx, 16);
    bg.lineTo(cx + 24, 36);
    bg.closePath();
    bg.fill();
    bg.fillStyle = '#584134';
    bg.beginPath();
    bg.moveTo(cx - 24, 36);
    bg.lineTo(cx, 16);
    bg.lineTo(cx - 3, 36);
    bg.closePath();
    bg.fill();
    bg.fillStyle = '#3b2b22';
    bg.beginPath(); bg.arc(cx, 14, 3.2, 0, Math.PI * 2); bg.fill();

    // emissive warm candle pane for dusk/night
    const fg = gg.createRadialGradient(cx, 54, 2, cx, 54, 18);
    fg.addColorStop(0, '#fff9db');
    fg.addColorStop(0.55, '#ffc65c');
    fg.addColorStop(1, '#ff8624');
    gg.fillStyle = fg;
    gg.fillRect(cx - 10, 38, 20, 31);
    gg.fillStyle = '#2d221c';
    gg.fillRect(cx - 1, 38, 2, 31);
    gg.fillRect(cx - 10, 52, 20, 2);

    return [uploadAndRelease(bc), uploadAndRelease(gc)];
  })();

  const shadowTex = (() => {
    const [c, sg] = makeCanvas(128, 128);
    const sgrad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
    sgrad.addColorStop(0, 'rgba(30,44,70,0.85)'); sgrad.addColorStop(0.55, 'rgba(46,64,92,0.4)'); sgrad.addColorStop(1, 'rgba(60,80,100,0)');
    sg.fillStyle = sgrad; sg.fillRect(0, 0, 128, 128);
    return uploadAndRelease(c);
  })();

  // ---- day & night sky textures ----
  // sun: soft halo (256x256) + crisp disk (128x128) replacing 1040x1040
  const sunHaloTex = (() => {
    const [c, sug] = makeCanvas(256, 256);
    const s = 256 / (SUNR * 2);
    for (const [rad, a] of [[520, 0.24], [220, 0.45], [80, 0.85]] as const) {
      const gr = sug.createRadialGradient(128, 128, 0, 128, 128, rad * s);
      gr.addColorStop(0, `rgba(255,244,210,${a})`); gr.addColorStop(1, 'rgba(255,244,210,0)');
      sug.fillStyle = gr; sug.fillRect(0, 0, 256, 256);
    }
    return uploadAndRelease(c);
  })();
  const sunDiskTex = (() => {
    const [c, sug] = makeCanvas(128, 128);
    sug.fillStyle = '#fffdf2'; sug.beginPath(); sug.arc(64, 64, 60, 0, Math.PI * 2); sug.fill();
    return uploadAndRelease(c);
  })();

  // sky gradient overlay (1 x 256, re-painted when the colours drift)
  const skyGradTex = createGpuTex(1, 256, true);
  let skyKey = '';
  const css = (c: number[]) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
  function updateSkyGrad(tod: TOD) {
    const key = css(tod.skyTop) + css(tod.skyMid) + css(tod.skyHor);
    if (key === skyKey) return;
    skyKey = key;
    const [c, skg] = makeCanvas(1, 256);
    const gr = skg.createLinearGradient(0, 0, 0, 256);
    const hf = HOR / (HOR + 40);
    gr.addColorStop(0, css(tod.skyTop)); gr.addColorStop(hf * 0.62, css(tod.skyMid)); gr.addColorStop(hf, css(tod.skyHor)); gr.addColorStop(1, css(tod.skyHor));
    skg.fillStyle = gr; skg.fillRect(0, 0, 1, 256);
    refresh(c, skyGradTex);
    releaseCanvas(c);
  }
  // moon: shaded sphere with maria, craters, luminous limb & earthshine (re-painted as the phase advances)
  const moonTex = createGpuTex(MR * 2 + 4, MR * 2 + 4, true);
  const maria: [number, number, number, number][] = [];
  const craters: [number, number, number, number][] = [];
  {
    const r = rng(77);
    for (let i = 0; i < 14; i++) maria.push([(r() * 1.35 - 0.72) * MR, (r() * 1.35 - 0.65) * MR, (0.12 + r() * 0.25) * MR, 0.08 + r() * 0.13]);
    for (let i = 0; i < 24; i++) craters.push([(r() * 1.5 - 0.75) * MR, (r() * 1.5 - 0.75) * MR, (0.03 + r() * 0.08) * MR, 0.06 + r() * 0.09]);
  }
  let moonDrawn = -1;
  function updateMoon(phase: number) {
    if (moonDrawn >= 0 && Math.abs(phase - moonDrawn) < 0.002) return;
    moonDrawn = phase;
    const S = MR * 2 + 4;
    const [moonCanvas, mog] = makeCanvas(S, S);
    const img = mog.createImageData(S, S), D = img.data;
    const th = 2 * Math.PI * phase, sx = isSouth() ? -1 : 1;
    const Lx = Math.sin(th) * sx, Lz = -Math.cos(th);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - S / 2, dy = y + 0.5 - S / 2, rr = Math.hypot(dx, dy);
      const edge = clamp(MR + 0.5 - rr);
      if (edge <= 0) continue;
      const nx = dx / MR, ny = dy / MR, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      let alb = 1;
      for (const m of maria) { const q = Math.hypot(dx - m[0], dy - m[1]) / m[2]; if (q < 1) alb -= m[3] * (1 - q * q); }
      for (const c of craters) {
        const q = Math.hypot(dx - c[0], dy - c[1]) / c[2];
        if (q < 1.2) alb += q < 0.75 ? -c[3] * 0.65 * (1 - q / 0.75) : c[3] * 0.55 * (1 - Math.abs(q - 0.95) / 0.25);
      }
      alb -= 0.045 * Math.sin(dx * 0.24 + dy * 0.15) * Math.sin(dy * 0.28 - dx * 0.11);
      alb = clamp(alb, 0.64, 1.08);
      const lit = sstep(-0.10, 0.12, nx * Lx + nz * Lz + (alb - 0.92) * 0.14);
      const rim = 0.92 + 0.10 * nz + 0.08 * Math.pow(1 - nz, 1.6);
      const sh = clamp(rim * alb, 0.64, 1.05);
      const o = (y * S + x) * 4;
      // lit side: luminous pearl-ivory; dark side: soft blue-silver earthshine
      D[o] = 255 * clamp(lit * sh * 1.0 + (1 - lit) * 0.44 * alb);
      D[o + 1] = 255 * clamp(lit * sh * 0.985 + (1 - lit) * 0.56 * alb);
      D[o + 2] = 255 * clamp(lit * sh * 0.935 + (1 - lit) * 0.78 * alb);
      D[o + 3] = 255 * edge * (lit + (1 - lit) * 0.24);
    }
    mog.putImageData(img, 0, 0);
    refresh(moonCanvas, moonTex);
    releaseCanvas(moonCanvas);
  }
  // meteor streak: bright head on the right, fading tail to the left
  const streakTex = (() => {
    const [c, stg] = makeCanvas(256, 16);
    const gx = stg.createLinearGradient(0, 0, 256, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.75, 'rgba(255,255,255,0.55)'); gx.addColorStop(0.97, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
    stg.fillStyle = gx; stg.fillRect(0, 0, 256, 16);
    stg.globalCompositeOperation = 'destination-in';
    const gy = stg.createLinearGradient(0, 0, 0, 16);
    gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.5, 'rgba(255,255,255,1)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
    stg.fillStyle = gy; stg.fillRect(0, 0, 256, 16);
    return uploadAndRelease(c);
  })();
  // star field packed in Float32Array: [a, r, mSigned (negative = faint), colR, colG, colB, tw, ph]
  const STAR_CX = W * 0.5, STAR_CY = HOR + 2200;
  const STAR_COUNT = 3600 + 240 + 1600;
  const starsBuf = new Float32Array(STAR_COUNT * 8);
  {
    const r = rng(9091), R0 = 2200, R1 = 3080;
    let si = 0;
    const pushStar = (a: number, rad: number, m: number, cr: number, cg: number, cb: number, tw: number, ph: number, faint: boolean) => {
      const o = si * 8;
      starsBuf[o] = a; starsBuf[o + 1] = rad; starsBuf[o + 2] = faint ? -m : m;
      starsBuf[o + 3] = cr; starsBuf[o + 4] = cg; starsBuf[o + 5] = cb;
      starsBuf[o + 6] = tw; starsBuf[o + 7] = ph;
      si++;
    };
    for (let i = 0; i < 3600; i++) {
      const k = r(), m = Math.pow(r(), 2.2), ct = r();
      const cr = ct < 0.22 ? 0.76 : 1, cg = ct < 0.22 ? 0.87 : ct < 0.36 ? 0.90 : 0.99, cb = ct < 0.22 ? 1 : ct < 0.36 ? 0.74 : 0.96;
      pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.7 + r() * 2.4, r() * 6.28, false);
    }
    for (let i = 0; i < 240; i++) {
      const k = r(), m = 0.58 + 0.42 * r(), ct = r();
      const cr = ct < 0.28 ? 0.80 : 1, cg = ct < 0.28 ? 0.90 : ct < 0.45 ? 0.92 : 0.99, cb = ct < 0.28 ? 1 : ct < 0.45 ? 0.78 : 0.96;
      pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.9 + r() * 2.2, r() * 6.28, false);
    }
    for (let i = 0; i < 1600; i++) {
      const k = r(), m = 0.10 + r() * 0.35, ct = r();
      const cr = ct < 0.28 ? 0.78 : 0.98, cg = ct < 0.28 ? 0.87 : 0.99, cb = 1;
      pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.5 + r() * 1.6, r() * 6.28, true);
    }
  }
  // procedural seamless fog textures (512 x 128, half-res)
  function makeFogTex(seed: number): Tex {
    const FW = 512, FH = 128;
    const [c, g] = makeCanvas(FW, FH);
    const r = rng(seed);
    for (let i = 0; i < 64; i++) {
      const x = r() * FW, y = FH * (0.24 + r() * 0.52), rx = 55 + r() * 95, ry = 16 + r() * 27;
      const a = 0.13 + r() * 0.11;
      for (const ox of [-FW, 0, FW]) {
        g.save();
        g.translate(x + ox, y);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, `rgba(255,255,255,${a})`);
        gr.addColorStop(0.55, `rgba(255,255,255,${a * 0.48})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(-rx, -rx, rx * 2, rx * 2);
        g.restore();
      }
    }
    g.globalCompositeOperation = 'destination-in';
    const vg = g.createLinearGradient(0, 0, 0, FH);
    vg.addColorStop(0, 'rgba(255,255,255,0)');
    vg.addColorStop(0.26, 'rgba(255,255,255,0.88)');
    vg.addColorStop(0.62, 'rgba(255,255,255,1)');
    vg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = vg;
    g.fillRect(0, 0, FW, FH);
    return uploadAndRelease(c);
  }
  const fogTexA = makeFogTex(6101);
  const fogTexB = makeFogTex(6203);

  // overcast storm cloud ceiling (512 x 160, half-res, seamless horizontally)
  const overcastTex = (() => {
    const OW = 512, OH = 160;
    const [c, g] = makeCanvas(OW, OH);
    const r = rng(7109);
    const topG = g.createLinearGradient(0, 0, 0, OH);
    topG.addColorStop(0, 'rgba(210,218,230,0.92)');
    topG.addColorStop(0.62, 'rgba(176,186,200,0.78)');
    topG.addColorStop(1, 'rgba(150,162,178,0)');
    g.fillStyle = topG;
    g.fillRect(0, 0, OW, OH);
    for (let i = 0; i < 46; i++) {
      const x = r() * OW, y = OH * (0.1 + r() * 0.65), rx = 50 + r() * 90, ry = 18 + r() * 29;
      const dark = r() < 0.55;
      const col = dark ? '88,98,118' : '228,234,244';
      const al = dark ? 0.14 + r() * 0.16 : 0.1 + r() * 0.12;
      for (const ox of [-OW, 0, OW]) {
        g.save();
        g.translate(x + ox, y);
        g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, `rgba(${col},${al})`);
        gr.addColorStop(0.6, `rgba(${col},${al * 0.45})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr;
        g.fillRect(-rx, -rx, rx * 2, rx * 2);
        g.restore();
      }
    }
    g.globalCompositeOperation = 'destination-in';
    const vg = g.createLinearGradient(0, 0, 0, OH);
    vg.addColorStop(0, 'rgba(255,255,255,1)');
    vg.addColorStop(0.68, 'rgba(255,255,255,0.9)');
    vg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = vg;
    g.fillRect(0, 0, OW, OH);
    return uploadAndRelease(c);
  })();

  // rain streak texture (12 x 128): tapered downward streak
  const rainTex = (() => {
    const [c, g] = makeCanvas(12, 128);
    const gy = g.createLinearGradient(0, 0, 0, 128);
    gy.addColorStop(0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.55, 'rgba(255,255,255,0.48)');
    gy.addColorStop(0.92, 'rgba(255,255,255,1)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gy;
    g.fillRect(0, 0, 12, 128);
    g.globalCompositeOperation = 'destination-in';
    const gx = g.createLinearGradient(0, 0, 12, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.5, 'rgba(255,255,255,1)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, 12, 128);
    return uploadAndRelease(c);
  })();

  // rain splash ring + spray dots (48 x 24)
  const splashTex = (() => {
    const [c, g] = makeCanvas(48, 24);
    g.strokeStyle = 'rgba(235,244,255,0.85)';
    g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(24, 17, 15, 4.2, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(245,250,255,0.9)';
    for (const [dx, dy, r] of [[-7, 9, 1.4], [0, 6, 1.5], [8, 10, 1.3], [-12, 13, 1.1], [13, 13, 1.1]]) {
      g.beginPath(); g.arc(24 + dx, dy, r, 0, Math.PI * 2); g.fill();
    }
    return uploadAndRelease(c);
  })();

  // crisp anime snowflake (32 x 32)
  const snowTex = (() => {
    const [c, g] = makeCanvas(32, 32);
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.88)');
    gr.addColorStop(0.8, 'rgba(255,255,255,0.22)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return uploadAndRelease(c);
  })();

  // lazy forked lightning bolt texture (512 x 720, allocated & rebuilt only on strike)
  let boltTex: Tex | null = null;
  let lastBoltSeed = -999999;
  function getBoltTex(seed: number): Tex {
    if (!boltTex) boltTex = createGpuTex(512, 720, true);
    if (seed === lastBoltSeed) return boltTex;
    lastBoltSeed = seed;
    const [boltCanvas, blg] = makeCanvas(512, 720);
    const r = rng(Math.abs(seed * 7919) + 17);
    const segs: {x0: number; y0: number; x1: number; y1: number; w: number}[] = [];
    const build = (x0: number, y0: number, x1: number, y1: number, disp: number, depth: number, w: number) => {
      if (depth === 0) { segs.push({x0, y0, x1, y1, w}); return; }
      const mx = (x0 + x1) * 0.5 + (r() - 0.5) * disp;
      const my = (y0 + y1) * 0.5 + (r() - 0.5) * disp * 0.28;
      build(x0, y0, mx, my, disp * 0.56, depth - 1, w);
      build(mx, my, x1, y1, disp * 0.56, depth - 1, w * 0.94);
    };
    const endX = 256 + (r() - 0.5) * 140;
    build(256, 0, endX, 675, 118, 5, 3.0);
    const forks = 3 + ((r() * 3) | 0);
    for (let f = 0; f < forks; f++) {
      const idx = Math.floor(segs.length * (0.14 + 0.52 * r()));
      const p = segs[idx];
      if (!p) continue;
      const side = r() < 0.5 ? -1 : 1;
      const fx = p.x0 + side * (55 + r() * 110);
      const fy = Math.min(705, p.y0 + 110 + r() * 190);
      build(p.x0, p.y0, fx, fy, 46, 3, 1.5);
    }
    const strokeAll = (col: string, wMul: number, blurPx: number) => {
      blg.save();
      blg.lineCap = 'round';
      blg.lineJoin = 'round';
      blg.strokeStyle = col;
      blg.filter = blurPx > 0 ? `blur(${blurPx}px)` : 'none';
      for (const s of segs) {
        blg.lineWidth = Math.max(0.7, s.w * wMul);
        blg.beginPath(); blg.moveTo(s.x0, s.y0); blg.lineTo(s.x1, s.y1); blg.stroke();
      }
      blg.restore();
    };
    strokeAll('rgba(135,165,255,0.55)', 5.5, 9);
    strokeAll('rgba(195,228,255,0.85)', 2.4, 3);
    strokeAll('rgba(255,255,255,1)', 1.0, 0);
    refresh(boltCanvas, boltTex);
    releaseCanvas(boltCanvas);
    return boltTex;
  }

  // pre-seeded rain drops (960 across 3 depth strata), ground splashes (90), snow flakes (680 across 3 depth strata)
  const rainDrops: {x: number; y: number; vy: number; len: number; w: number; a: number; dep: 0 | 1 | 2}[] = [];
  {
    const r = rng(8201);
    for (let i = 0; i < 960; i++) {
      const dep: 0 | 1 | 2 = i < 340 ? 0 : i < 720 ? 1 : 2;
      const vy = dep === 0 ? 1150 + r() * 350 : dep === 1 ? 1450 + r() * 400 : 1750 + r() * 450;
      const len = dep === 0 ? 46 + r() * 28 : dep === 1 ? 68 + r() * 37 : 95 + r() * 50;
      const w = dep === 0 ? 1.6 + r() * 0.6 : dep === 1 ? 2.0 + r() * 0.8 : 2.6 + r() * 1.0;
      const a = dep === 0 ? 0.14 + r() * 0.1 : dep === 1 ? 0.22 + r() * 0.12 : 0.28 + r() * 0.16;
      rainDrops.push({x: r() * (W + 600) - 300, y: r() * (H + 200), vy, len, w, a, dep});
    }
  }
  const splashes: {x: number; y: number; ph: number; per: number; s: number}[] = [];
  {
    const r = rng(8307);
    for (let i = 0; i < 90; i++) {
      const y = HOR + 28 + Math.pow(r(), 1.15) * (H - HOR - 46);
      splashes.push({x: r() * (W + PAN * 1.1), y, ph: r(), per: 0.48 + r() * 0.42, s: 0.75 + r() * 0.55});
    }
  }
  const snowFlakes: {x: number; y: number; vy: number; vx: number; sz: number; f1: number; amp: number; ph: number; a: number; dep: 0 | 1 | 2}[] = [];
  {
    const r = rng(8409);
    for (let i = 0; i < 680; i++) {
      const dep: 0 | 1 | 2 = i < 240 ? 0 : i < 510 ? 1 : 2;
      const vy = dep === 0 ? 46 + r() * 24 : dep === 1 ? 66 + r() * 32 : 88 + r() * 38;
      const vx = dep === 0 ? 18 + r() * 18 : dep === 1 ? 28 + r() * 26 : 38 + r() * 32;
      const sz = dep === 0 ? 3.5 + r() * 2.5 : dep === 1 ? 5.5 + r() * 3.5 : 8.5 + r() * 5.5;
      const a = dep === 0 ? 0.36 + r() * 0.24 : dep === 1 ? 0.55 + r() * 0.3 : 0.65 + r() * 0.3;
      snowFlakes.push({x: r() * (W + 120) - 60, y: r() * (H + 80) - 40, vy, vx, sz, f1: 0.7 + r() * 1.4, amp: 14 + r() * 26, ph: r() * 6.28, a, dep});
    }
  }
  // ambient bats circling canopy during Halloween
  const bats: {cx: number; cy: number; rx: number; ry: number; spd: number; ph: number; sz: number; flap: number; fph: number}[] = [];
  {
    const r = rng(1031);
    for (let i = 0; i < 14; i++) {
      bats.push({
        cx: 180 + r() * (W - 320),
        cy: 115 + r() * 355,
        rx: 90 + r() * 190,
        ry: 24 + r() * 58,
        spd: (r() < 0.5 ? 1 : -1) * (0.28 + r() * 0.42),
        ph: r() * 6.28,
        sz: 20 + r() * 14,
        flap: 8.5 + r() * 4.5,
        fph: r() * 4,
      });
    }
  }

  // butterflies hovering over the meadow flowers (daytime, calm/clear weather)
  const butterflies: {
    x: number; y: number; rx: number; ry: number; f1: number; f2: number;
    ph: number; flap: number; fph: number; sz: number; colIdx: number; fg: boolean;
  }[] = [];
  {
    const r = rng(4721);
    for (let i = 0; i < 12; i++) {
      const fg = i >= 8;
      const y = fg ? 918 + r() * 72 : 795 + r() * 115;
      butterflies.push({
        x: 120 + r() * (W - 220),
        y,
        rx: 38 + r() * 82,
        ry: 14 + r() * 26,
        f1: 0.24 + r() * 0.26,
        f2: 0.42 + r() * 0.46,
        ph: r() * 6.28,
        flap: 9.5 + r() * 4.5,
        fph: r() * 4,
        sz: (fg ? 21 : 14) + r() * 7,
        colIdx: i % 4,
        fg,
      });
    }
  }

  // floating dandelion / pollen seeds carried on the hillside breeze
  const dandelionSeeds: {x: number; y: number; vx: number; vy: number; amp: number; f1: number; ph: number; sz: number; par: number}[] = [];
  {
    const r = rng(5381);
    for (let i = 0; i < 30; i++) {
      const y = HOR + 28 + Math.pow(r(), 0.9) * (H - HOR - 70);
      dandelionSeeds.push({
        x: r() * (W + 180) - 90,
        y,
        vx: 28 + r() * 42,
        vy: -4 + (r() - 0.5) * 14,
        amp: 10 + r() * 20,
        f1: 0.55 + r() * 0.95,
        ph: r() * 6.28,
        sz: (8 + r() * 7) * (0.65 + 0.55 * clamp((y - HOR) / (H - HOR))),
        par: parY(y),
      });
    }
  }

  // fireflies over the meadow
  const flies: {x: number; y: number; f1: number; f2: number; p1: number; p2: number; p3: number; per: number; bph: number; s: number}[] = [];
  {
    const r = rng(3131);
    for (let i = 0; i < 48; i++) {
      const y = HOR - 20 + Math.pow(r(), 1.25) * (H - 70 - HOR);
      flies.push({x: r() * (W + PAN * 0.8), y, f1: 0.6 + r() * 0.8, f2: 0.6 + r() * 0.9, p1: r() * 6.28, p2: r() * 6.28, p3: r() * 6.28,
        per: 2.6 + r() * 3.4, bph: r(), s: 0.85 + r() * 0.4});
    }
  }

  const SEG = 7;
  const tpl = new Float32Array((SEG + 1) * 2 * 2);
  for (let r = 0; r <= SEG; r++) {
    const p = r / SEG;
    tpl[(r * 2) * 2] = p; tpl[(r * 2) * 2 + 1] = -1;
    tpl[(r * 2 + 1) * 2] = p; tpl[(r * 2 + 1) * 2 + 1] = 1;
  }
  const idx: number[] = [];
  for (let r = 0; r < SEG; r++) {
    const a = r * 2, b = r * 2 + 1, c = (r + 1) * 2, d = (r + 1) * 2 + 1;
    idx.push(a, c, b, b, c, d);
  }
  const tplBuf = trackCoreBuf(device.createBuffer({size: tpl.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST}), tpl.byteLength);
  device.queue.writeBuffer(tplBuf, 0, tpl);
  const idxBuf = trackCoreBuf(device.createBuffer({size: idx.length * 2, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST}), idx.length * 2);
  device.queue.writeBuffer(idxBuf, 0, new Uint16Array(idx));

  const sceneTex = trackCoreTex(device.createTexture({size: [W, H], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), W, H);
  const sceneView = sceneTex.createView();
  const BW = Math.max(1, W >> 2), BH = Math.max(1, H >> 2);
  const bloomA = trackCoreTex(device.createTexture({size: [BW, BH], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), BW, BH);
  const bloomB = trackCoreTex(device.createTexture({size: [BW, BH], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), BW, BH);
  const bloomAView = bloomA.createView(), bloomBView = bloomB.createView();
  const DW = Math.max(1, W >> 1), DH = Math.max(1, Math.ceil((H >> 1) * 0.20));
  const dofTemp = trackCoreTex(device.createTexture({size: [DW, DH], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), DW, DH);
  const dofTex = trackCoreTex(device.createTexture({size: [DW, DH], format: 'rgba8unorm', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING}), DW, DH);
  const dofTempView = dofTemp.createView(), dofView = dofTex.createView();

  const brightBG = device.createBindGroup({layout: bglPostTex1, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: sceneView}]});
  const blurHBG = device.createBindGroup({layout: bglPostTex1, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: bloomAView}]});
  const blurVBG = device.createBindGroup({layout: bglPostTex1, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: bloomBView}]});
  const dofHBG = device.createBindGroup({layout: bglPostTex1, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: sceneView}]});
  const dofVBG = device.createBindGroup({layout: bglPostTex1, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: dofTempView}]});
  const finalBG = device.createBindGroup({layout: bglFinalTex, entries: [
    {binding: 0, resource: sampler}, {binding: 1, resource: sceneView},
    {binding: 2, resource: bloomAView}, {binding: 3, resource: dofView}]});

  return {
    device, ctx, format, sampler, bglTex,
    spriteAlpha, spriteAdd, grassPipe, brightPipe, blurHPipe, blurVPipe, dofHPipe, dofVPipe, finalPipe,
    globalsBuf, globalsBG, tplBuf, idxBuf, idxLen: idx.length,
    sceneView, bloomAView, bloomBView, dofTempView, dofView, BW, BH, DW, DH,
    brightBG, blurHBG, blurVBG, dofHBG, dofVBG, finalBG,
    leafTex, flowerTex, flowerCenterTex, seedTex, moteTex, starPointTex, starGlintTex, moonHaloTex,
    buildChristmasTextures, buildHalloweenTextures,
    birdTex, butterflyTex, seedPuffTex, milkyWayTex, getRainbowTex, lanternTex, lanternGlowTex, shadowTex,
    sunHaloTex, sunDiskTex, skyGradTex, updateSkyGrad, moonTex, updateMoon, streakTex,
    starsBuf, STAR_COUNT, STAR_CX, STAR_CY, fogTexA, fogTexB, overcastTex,
    rainTex, splashTex, snowTex, getBoltTex,
    rainDrops, splashes, snowFlakes, bats, butterflies, dandelionSeeds, flies,
    coreTextures, coreBuffers,
    getStats: () => ({coreTexBytes, coreBufBytes}),
  };
}

export async function createRenderer(canvas: HTMLCanvasElement, Scene: any, existingCore?: GpuCore): Promise<Renderer> {
  const core = existingCore ?? await initGpuCore(canvas);
  const {
    device, ctx, sampler, bglTex,
    spriteAlpha, spriteAdd, grassPipe, brightPipe, blurHPipe, blurVPipe, dofHPipe, dofVPipe, finalPipe,
    globalsBuf, globalsBG, tplBuf, idxBuf, idxLen,
    sceneView, bloomAView, bloomBView, dofTempView, dofView, BW, BH, DW, DH,
    brightBG, blurHBG, blurVBG, dofHBG, dofVBG, finalBG,
    leafTex, flowerTex, flowerCenterTex, seedTex, moteTex, starPointTex, starGlintTex, moonHaloTex,
    buildChristmasTextures, buildHalloweenTextures,
    birdTex, butterflyTex, seedPuffTex, milkyWayTex, getRainbowTex, lanternTex, lanternGlowTex, shadowTex,
    sunHaloTex, sunDiskTex, skyGradTex, updateSkyGrad, moonTex, updateMoon, streakTex,
    starsBuf, STAR_COUNT, STAR_CX, STAR_CY, fogTexA, fogTexB, overcastTex,
    rainTex, splashTex, snowTex, getBoltTex,
    rainDrops, splashes, snowFlakes, bats, butterflies, dandelionSeeds, flies,
    coreTextures, coreBuffers, getStats,
  } = core;

  const sceneTextures: GPUTexture[] = [];
  const sceneBuffers: GPUBuffer[] = [];
  let sceneTexBytes = 0;
  let sceneBufBytes = 0;
  let atlasPageCount = 0;
  let atlasBytes = 0;

  function uploadSceneCanvas(c: HTMLCanvasElement, release = true): Tex {
    const w = Math.max(1, c.width), h = Math.max(1, c.height);
    const tex = device.createTexture({size: [w, h], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT});
    sceneTextures.push(tex);
    sceneTexBytes += w * h * 4;
    device.queue.copyExternalImageToTexture({source: c}, {texture: tex}, [w, h]);
    if (release) releaseCanvas(c);
    const view = tex.createView();
    const bg = device.createBindGroup({layout: bglTex, entries: [{binding: 0, resource: sampler}, {binding: 1, resource: view}]});
    return {tex, view, bg, w, h};
  }

  function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return [c, c.getContext('2d')!];
  }

  type Region = {tex: Tex; u0: number; v0: number; su: number; sv: number; w: number; h: number};
  const season: Season = Scene.season;
  const pumpkins: Pumpkin[] = Scene.pumpkins ?? [];
  const halloweenTex = season === 'halloween' ? buildHalloweenTextures((c) => uploadSceneCanvas(c, true)) : null;
  const christmasTex = season === 'christmas' ? buildChristmasTextures((c) => uploadSceneCanvas(c, true)) : null;

  const skyBareW: number = Scene.skyBareW ?? Scene.skyBare.width;
  const skyBareH: number = Scene.skyBareH ?? Scene.skyBare.height;
  const cloudsW: number = Scene.cloudsW ?? Scene.clouds.width;
  const cloudsH: number = Scene.cloudsH ?? Scene.clouds.height;
  const cirrusW: number = Scene.cirrusW ?? Scene.cirrus?.width ?? W;
  const cirrusH: number = Scene.cirrusH ?? Scene.cirrus?.height ?? HOR;
  const hillsY: number = Scene.hillsY ?? 0;
  const ridgeY: number = Scene.ridgeY ?? 0;
  const ridgeBackY: number = Scene.ridgeBackY ?? 0;
  const groundY: number = Scene.groundY ?? 0;
  const raysW: number = Scene.raysW ?? Scene.rays[0].width;
  const raysH: number = Scene.raysH ?? Scene.rays[0].height;

  if (Scene.sky && Scene.sky !== Scene.skyBare) releaseCanvas(Scene.sky);
  const skyBareT = uploadSceneCanvas(Scene.skyBare, true);
  const cloudsT = uploadSceneCanvas(Scene.clouds, true);
  const cirrusT = Scene.cirrus ? uploadSceneCanvas(Scene.cirrus, true) : null;
  const hillsT = uploadSceneCanvas(Scene.hills, true);
  const ridge0T = uploadSceneCanvas(Scene.ridge[0], true);
  const ridge1T = uploadSceneCanvas(Scene.ridge[1], true);
  const ridgeBackT = uploadSceneCanvas(Scene.ridgeBack, true);
  const groundT = uploadSceneCanvas(Scene.ground, true);
  const rays0T = uploadSceneCanvas(Scene.rays[0], true);
  const rays1T = uploadSceneCanvas(Scene.rays[1], true);
  const shadowT = uploadSceneCanvas(Scene.tsh, true);

  // Register unique tree LookGpus (up to 4) for shader-side brightness/saturate/haze
  const lookSlots: {bright: number; sat: number; hz: number; hzCol: [number, number, number]}[] = [
    {bright: 1, sat: 1, hz: 0, hzCol: [0, 0, 0]},
  ];
  const lookKeyMap = new Map<string, number>();
  function registerLook(T: any): number {
    if (!T.look) return 0;
    const l = T.look;
    const key = `${l.bright}|${l.sat}|${l.hz}|${l.hzCol[0]},${l.hzCol[1]},${l.hzCol[2]}`;
    let slot = lookKeyMap.get(key);
    if (slot === undefined) {
      slot = lookSlots.length < 5 ? lookSlots.length : 0;
      if (slot > 0) {
        lookSlots.push(l);
        lookKeyMap.set(key, slot);
      }
    }
    return slot;
  }

  // Bake tree extra props (roots) and collect all unique tree/flat/extra canvases for two-pass FFDH atlas packing
  const extraRaw = new Map<any, {c: HTMLCanvasElement; ax: number; ay: number}>();
  const packSet = new Set<HTMLCanvasElement>();
  const packList: HTMLCanvasElement[] = [];
  const addPack = (c: HTMLCanvasElement | undefined) => {
    if (!c || c.width <= 0 || c.height <= 0 || packSet.has(c)) return;
    packSet.add(c);
    packList.push(c);
  };
  const srcLayers = [Scene.L4, Scene.MD, Scene.L23, Scene.L2, Scene.L1];
  for (const L of srcLayers) {
    for (const T of L.trees) {
      if (T.flat) addPack(T.flat);
      else for (const P of T.pieces) addPack(P.c);
      if (T.extra) {
        const CW = 520, CH = 280, ax = CW / 2, ay = CH * 0.7;
        const [c, g] = makeCanvas(CW, CH);
        g.translate(ax, ay - T.base);
        T.extra(g, 0);
        const cropped = cropCanvasAlpha(c, 2);
        if (cropped) {
          extraRaw.set(T, {c: cropped.c, ax: ax - cropped.dx, ay: ay - cropped.dy});
          addPack(cropped.c);
        }
      }
    }
  }

  const regionMap = new Map<HTMLCanvasElement, Region>();
  {
    const ATLAS_MAX = 2048, PAD = 2;
    const packable: HTMLCanvasElement[] = [];
    for (const c of packList) {
      if (c.width > ATLAS_MAX - PAD * 2 || c.height > ATLAS_MAX - PAD * 2) {
        const tex = uploadSceneCanvas(c, true);
        regionMap.set(c, {tex, u0: 0, v0: 0, su: 1, sv: 1, w: tex.w, h: tex.h});
      } else {
        packable.push(c);
      }
    }
    packable.sort((a, b) => (b.height - a.height) || (b.width - a.width));

    type Shelf = {y: number; h: number; x: number};
    type VPage = {shelves: Shelf[]; items: {c: HTMLCanvasElement; x: number; y: number; w: number; h: number}[]; usedW: number; usedH: number};
    const pages: VPage[] = [];
    for (const c of packable) {
      const w = c.width, h = c.height;
      let placed = false;
      for (const page of pages) {
        for (const sh of page.shelves) {
          if (sh.h >= h && sh.x + w + PAD <= ATLAS_MAX) {
            page.items.push({c, x: sh.x, y: sh.y, w, h});
            sh.x += w + PAD;
            if (sh.x > page.usedW) page.usedW = sh.x;
            placed = true;
            break;
          }
        }
        if (placed) break;
        const ny = page.usedH;
        if (ny + h + PAD <= ATLAS_MAX) {
          const sh: Shelf = {y: ny, h, x: PAD + w + PAD};
          page.shelves.push(sh);
          page.items.push({c, x: PAD, y: ny, w, h});
          if (sh.x > page.usedW) page.usedW = sh.x;
          page.usedH = ny + h + PAD;
          placed = true;
          break;
        }
      }
      if (!placed) {
        const sh: Shelf = {y: PAD, h, x: PAD + w + PAD};
        pages.push({
          shelves: [sh],
          items: [{c, x: PAD, y: PAD, w, h}],
          usedW: sh.x,
          usedH: PAD + h + PAD,
        });
      }
    }

    if (pages.length > 0) {
      const [scratchCanvas, sg] = makeCanvas(1, 1);
      for (const vp of pages) {
        const pageW = Math.max(4, Math.min(ATLAS_MAX, Math.ceil(vp.usedW / 4) * 4));
        const pageH = Math.max(4, Math.min(ATLAS_MAX, Math.ceil(vp.usedH / 4) * 4));
        scratchCanvas.width = pageW;
        scratchCanvas.height = pageH;
        const tex = device.createTexture({size: [pageW, pageH], format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT});
        sceneTextures.push(tex);
        const bytes = pageW * pageH * 4;
        sceneTexBytes += bytes;
        atlasBytes += bytes;
        atlasPageCount++;
        const view = tex.createView();
        const bg = device.createBindGroup({layout: bglTex, entries: [{binding: 0, resource: sampler}, {binding: 1, resource: view}]});
        const texObj: Tex = {tex, view, bg, w: pageW, h: pageH};
        for (const it of vp.items) {
          sg.drawImage(it.c, it.x, it.y);
          regionMap.set(it.c, {
            tex: texObj,
            u0: it.x / pageW,
            v0: it.y / pageH,
            su: it.w / pageW,
            sv: it.h / pageH,
            w: it.w,
            h: it.h,
          });
          releaseCanvas(it.c);
        }
        device.queue.copyExternalImageToTexture({source: scratchCanvas}, {texture: tex}, [pageW, pageH]);
      }
      releaseCanvas(scratchCanvas);
    }
  }

  type GpuPiece = {
    kind: 'wood' | 'cluster';
    reg: Region;
    pad: number; x: number; y: number; px: number; py: number; ph: number; rim: number;
    cells?: Uint16Array | Int32Array; rows?: number; cols?: number;
  };
  type GpuLight = {u: number; v: number; piece?: GpuPiece; col: [number, number, number]; s: number; ph: number; freq: number};
  type GpuStar = {u: number; v: number; piece?: GpuPiece; s: number; ph: number};
  type GpuTree = {
    cls: WClass; x: number; base: number; par: number; s: number; sc: number; m: number;
    top: number; ccx: number; ccy: number; cr: number; ry: number; ph: number; lean: number;
    amp: number; rows: number; cols: number; strips: number;
    lookIdx: number;
    flatReg?: Region; flatOx: number; flatOy: number; flatPad: number;
    pieces: GpuPiece[];
    extra?: {reg: Region; ax: number; ay: number};
    lights?: GpuLight[];
    stars?: GpuStar[];
  };

  const treeMap = new Map<any, GpuTree>();
  const pieceMap = new Map<any, GpuPiece>();
  const convertLayer = (L: {trees: any[]}): GpuTree[] => L.trees.map((T) => {
    const pieces: GpuPiece[] = T.flat ? [] : T.pieces.map((P: any) => {
      const gp: GpuPiece = {
        kind: P.kind,
        reg: regionMap.get(P.c)!,
        pad: P.pad, x: P.x, y: P.y, px: P.px, py: P.py, ph: P.ph, rim: P.rim,
        cells: P.cells, rows: P.rows, cols: P.cols,
      };
      pieceMap.set(P, gp);
      return gp;
    });
    const exRaw = extraRaw.get(T);
    const gt: GpuTree = {
      cls: T.cls, x: T.x, base: T.base, par: T.par, s: T.s, sc: T.sc, m: T.m,
      top: T.top, ccx: T.ccx, ccy: T.ccy, cr: T.cr, ry: T.ry, ph: T.ph, lean: T.lean,
      amp: T.amp, rows: T.rows, cols: T.cols, strips: T.strips,
      lookIdx: registerLook(T),
      flatReg: T.flat ? regionMap.get(T.flat) : undefined,
      flatOx: T.flatOx ?? 0,
      flatOy: T.flatOy ?? 0,
      flatPad: T.flatPad ?? (T.flat ? (T.flat.width - 720 * T.s) / 2 : 0),
      pieces,
      extra: exRaw ? {reg: regionMap.get(exRaw.c)!, ax: exRaw.ax, ay: exRaw.ay} : undefined,
    };
    treeMap.set(T, gt);
    return gt;
  });

  const L4Trees = convertLayer(Scene.L4);
  const MDTrees = convertLayer(Scene.MD);
  const L23Trees = convertLayer(Scene.L23);
  const L2Trees = convertLayer(Scene.L2);
  const L1Trees = convertLayer(Scene.L1);

  for (const L of (Scene.christmasLights ?? []) as ChristmasLight[]) {
    const gt = treeMap.get(L.T);
    if (!gt) continue;
    (gt.lights ??= []).push({u: L.u, v: L.v, piece: L.piece ? pieceMap.get(L.piece) : undefined, col: L.col, s: L.s, ph: L.ph, freq: L.freq});
  }
  for (const S of (Scene.christmasStars ?? []) as ChristmasStar[]) {
    const gt = treeMap.get(S.T);
    if (!gt) continue;
    (gt.stars ??= []).push({u: S.u, v: S.v, piece: S.piece ? pieceMap.get(S.piece) : undefined, s: S.s, ph: S.ph});
  }

  type GpuLeaf = {T: GpuTree; u: number; v: number; tr: number; r: number; g: number; b: number; s: number; fr: number; ph: number; vx: number; vy: number};
  const gpuLeaves: GpuLeaf[] = ((Scene.leaves ?? []) as any[]).map((L) => {
    const col = parseColor(L.col);
    return {
      T: treeMap.get(L.T)!,
      u: L.u, v: L.v, tr: L.tr,
      r: col[0], g: col[1], b: col[2],
      s: L.s, fr: L.fr, ph: L.ph, vx: L.vx, vy: L.vy,
    };
  });

  function buildGrass(B: any[]): GrassLayer {
    const byteSize = Math.max(16, B.length * 52);
    const bufData = new ArrayBuffer(byteSize);
    const F = new Float32Array(bufData);
    const U = new Uint8Array(bufData);
    for (let i = 0; i < B.length; i++) {
      const b = B[i], o = i * 13, bo = i * 52 + 40;
      const c0 = b.c0Rgb ?? parseColor(b.c0), c1 = b.c1Rgb ?? parseColor(b.c1);
      F[o] = b.x; F[o + 1] = b.y;
      F[o + 2] = b.h; F[o + 3] = b.w; F[o + 4] = b.lean; F[o + 5] = b.flex;
      F[o + 6] = b.kind; F[o + 7] = b.ph; F[o + 8] = b.par; F[o + 9] = 0;
      U[bo] = clamp(Math.round(c0[0] * 255), 0, 255);
      U[bo + 1] = clamp(Math.round(c0[1] * 255), 0, 255);
      U[bo + 2] = clamp(Math.round(c0[2] * 255), 0, 255);
      U[bo + 3] = 255;
      U[bo + 4] = clamp(Math.round(c1[0] * 255), 0, 255);
      U[bo + 5] = clamp(Math.round(c1[1] * 255), 0, 255);
      U[bo + 6] = clamp(Math.round(c1[2] * 255), 0, 255);
      U[bo + 7] = 255;
      U[bo + 8] = clamp(Math.round(b.t1[0]), 0, 255);
      U[bo + 9] = clamp(Math.round(b.t1[1]), 0, 255);
      U[bo + 10] = clamp(Math.round(b.t1[2]), 0, 255);
      U[bo + 11] = 255;
    }
    const buf = device.createBuffer({size: byteSize, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST});
    sceneBuffers.push(buf);
    sceneBufBytes += byteSize;
    device.queue.writeBuffer(buf, 0, bufData);
    return {buf, count: B.length};
  }

  const G = {
    back: buildGrass(Scene.back), tuftA: buildGrass(Scene.tuftA), tuftB: buildGrass(Scene.tuftB),
    tuftC: buildGrass(Scene.tuftC), mid: buildGrass(Scene.mid), midFront: buildGrass(Scene.midFront), frontA: buildGrass(Scene.frontA),
    frontB: buildGrass(Scene.frontB), fg: buildGrass(Scene.fg),
  };

  const flowersOf = (arr: any[]) => {
    const out: any[] = [];
    for (const b of arr) {
      if (b.kind < 2) continue;
      const def: RGBA = b.headRgb ? [b.headRgb[0], b.headRgb[1], b.headRgb[2], 1] : parseColor(b.head);
      out.push({
        x: b.x, y: b.y, h: b.h, w: b.w, lean: b.lean, flex: b.flex, ph: b.ph, par: b.par, kind: b.kind,
        col: def.slice() as RGBA, defaultCol: def,
        centerCol: [0.878, 0.541, 0.173, 1] as RGBA,
        fr: b.fr ?? 0, hz: b.hz ?? 0, hzc: (b.hzc ?? [207 / 255, 227 / 255, 230 / 255]) as RGB01,
        rawHead: b.rawHead as RGB01 | undefined,
      });
    }
    return out;
  };
  const FL = {
    back: flowersOf(Scene.back), tuftA: flowersOf(Scene.tuftA), tuftB: flowersOf(Scene.tuftB),
    tuftC: flowersOf(Scene.tuftC), mid: flowersOf(Scene.mid), midFront: flowersOf(Scene.midFront), frontA: flowersOf(Scene.frontA),
    frontB: flowersOf(Scene.frontB), fg: flowersOf(Scene.fg),
  };

  // Release all large JS arrays and canvas references on Scene immediately so V8 GC can reclaim them
  Scene.back = Scene.tuftA = Scene.tuftB = Scene.tuftC = Scene.mid = Scene.midFront = Scene.frontA = Scene.frontB = Scene.fg = [];
  Scene.L4 = Scene.MD = Scene.L23 = Scene.L2 = Scene.L1 = {trees: []};
  Scene.leaves = [];
  Scene.christmasLights = [];
  Scene.christmasStars = [];
  Scene.pumpkins = [];
  Scene = null;

  function computeCenterColor(petal: RGB01, hz: number, hzc: RGB01): RGBA {
    const base: RGB01 = [0.878, 0.541, 0.173];
    const dr = petal[0] - base[0], dg = petal[1] - base[1], db = petal[2] - base[2];
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    const close = clamp(1 - dist / 0.42, 0, 1);
    const dark: RGB01 = [0.45, 0.21, 0.05];
    const harm: RGB01 = [
      base[0] * (0.72 + 0.28 * petal[0]),
      base[1] * (0.72 + 0.28 * petal[1]),
      base[2] * (0.72 + 0.28 * petal[2]),
    ];
    const r = harm[0] + (dark[0] - harm[0]) * close;
    const g = harm[1] + (dark[1] - harm[1]) * close;
    const b = harm[2] + (dark[2] - harm[2]) * close;
    return [r + (hzc[0] - r) * hz, g + (hzc[1] - g) * hz, b + (hzc[2] - b) * hz, 1];
  }

  let curFlowerMode: FlowerColorMode = 'auto';
  function applyFlowerColors(cfg: FlowerColorConfig) {
    curFlowerMode = cfg.mode;
    const palette = resolveFlowerPalette(cfg);
    for (const list of Object.values(FL)) {
      for (const f of list) {
        if (f.kind !== 3) continue;
        if (!palette || palette.length === 0) {
          f.col = f.defaultCol.slice() as RGBA;
          const raw: RGB01 = f.rawHead ?? [f.defaultCol[0], f.defaultCol[1], f.defaultCol[2]];
          f.centerCol = computeCenterColor(raw, f.hz, f.hzc);
        } else {
          const idx = palette.length === 1 ? 0
            : palette.length === 2 ? (f.fr < 0.6 ? 0 : 1)
            : Math.min(palette.length - 1, Math.floor(f.fr * palette.length));
          const c = palette[idx];
          const hz = f.hz, hzc = f.hzc;
          f.col = [c[0] + (hzc[0] - c[0]) * hz, c[1] + (hzc[1] - c[1]) * hz, c[2] + (hzc[2] - c[2]) * hz, 1];
          f.centerCol = computeCenterColor(c, hz, hzc);
        }
      }
    }
  }
  applyFlowerColors({mode: 'auto', color1: [0.957, 0.784, 0.290], color2: [0.965, 0.953, 0.918], color3: [0.945, 0.541, 0.690]});

  let instBufCap = 4096;
  let instBuf = device.createBuffer({size: instBufCap * 64, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST});

  const globalsData = new Float32Array(80);
  for (let li = 0; li < lookSlots.length; li++) {
    const lk = lookSlots[li];
    const po = 40 + li * 4, co = 60 + li * 4;
    globalsData[po] = lk.bright; globalsData[po + 1] = lk.sat; globalsData[po + 2] = lk.hz; globalsData[po + 3] = 0;
    globalsData[co] = lk.hzCol[0]; globalsData[co + 1] = lk.hzCol[1]; globalsData[co + 2] = lk.hzCol[2]; globalsData[co + 3] = 0;
  }
  const Q = new URLSearchParams(location.search);
  let bloomF = Q.has('bloom') ? parseFloat(Q.get('bloom')!) : 0.14;
  const glowF = Q.has('glow') ? parseFloat(Q.get('glow')!) : 0.3;
  const rayF = Q.has('rays') ? parseFloat(Q.get('rays')!) : 0.5;
  const rawF = Q.get('post') === '0' ? 1 : 0;
  const ripF = Q.get('rip') === '0' ? 0 : 1;
  const forceSanta = Q.get('santa') === '1';
  const forceBats = Q.get('bats') === '1';
  const forceBirds = Q.get('birds') === '1';
  const forceRainbow = Q.get('rainbow') === '1';
  const forceFireworks = Q.get('fireworks') === '1';
  const forceFinale = Q.get('finale') === '1' || Q.get('midnight') === '1';
  let wildlifeEnabled = Q.get('wildlife') !== '0';
  let rainMemory = 0;
  function setGlobals(t: number, p: number, z: number, bandCx: number, bandA: number, sunX: number, sunY: number, tod: TOD, wx: WeatherState) {
    globalsData[0] = W; globalsData[1] = H; globalsData[2] = W * 0.5; globalsData[3] = H * 0.62;
    globalsData[4] = z; globalsData[5] = t; globalsData[6] = PAN; globalsData[7] = p;
    globalsData[8] = HOR; globalsData[9] = sunX; globalsData[10] = sunY; globalsData[11] = bandCx;
    globalsData[12] = bandA; globalsData[13] = BW; globalsData[14] = BH; globalsData[15] = DW;
    globalsData[16] = DH; globalsData[17] = bloomF; globalsData[18] = glowF; globalsData[19] = rawF;
    globalsData[20] = ripF; globalsData[21] = tod.sunVis; globalsData[22] = tod.day; globalsData[23] = tod.warm;
    globalsData[24] = tod.tint[0]; globalsData[25] = tod.tint[1]; globalsData[26] = tod.tint[2]; globalsData[27] = tod.desat;
    globalsData[28] = tod.lift[0]; globalsData[29] = tod.lift[1]; globalsData[30] = tod.lift[2]; globalsData[31] = tod.night;
    globalsData[32] = wx.flash; globalsData[33] = wx.windBoost; globalsData[34] = wx.overcast; globalsData[35] = wx.snow;
    globalsData[36] = wx.windScale; globalsData[37] = tod.golden;
    device.queue.writeBuffer(globalsBuf, 0, globalsData);
  }

  const B = new Batcher(4096);
  const cmdPool: Cmd[] = [];
  let cmdLen = 0;
  function spriteCmd(tex: Tex, first: number, add: boolean) {
    const count = B.n - first;
    if (count <= 0) return;
    if (cmdLen > 0) {
      const prev = cmdPool[cmdLen - 1];
      if (prev.type === 'sprite' && prev.tex === tex && prev.add === add && prev.first + prev.count === first) {
        prev.count += count;
        return;
      }
    }
    if (cmdLen < cmdPool.length) {
      const slot = cmdPool[cmdLen++] as any;
      slot.type = 'sprite'; slot.tex = tex; slot.first = first; slot.count = count; slot.add = add; slot.layer = undefined;
    } else {
      cmdPool.push({type: 'sprite', tex, first, count, add});
      cmdLen++;
    }
  }
  function grassCmd(layer: GrassLayer) {
    if (cmdLen < cmdPool.length) {
      const slot = cmdPool[cmdLen++] as any;
      slot.type = 'grass'; slot.layer = layer; slot.tex = undefined;
    } else {
      cmdPool.push({type: 'grass', layer});
      cmdLen++;
    }
  }

  function emitContactShadow(T: GpuTree, x: number) {
    if (T.flatReg) {
      const R = T.cr * 0.95 * T.m;
      const first = B.n;
      B.pushPivot(x, T.base, 1, 0, -R, -R * 0.22, R * 2, R * 0.44, 0, 0, 1, 1, 1, 1, 1, 0.4);
      spriteCmd(shadowT, first, false);
    }
  }

  let dispX = 0, dispY = 0;
  function calcDisp(T: GpuTree, R: (typeof WRESP)[WClass], hgt: number, lean: number, bob: number, trail: number, t: number, u: number, v: number) {
    const f = Math.max(0, Math.min(1.15, (TB.y - v) / hgt)), fb = Math.max(0, (f - R.from) / (1 - R.from));
    let dx = lean * Math.pow(fb, R.exp), dy = 0;
    const axis = TB.x + (T.ccx - TB.x) * Math.min(1, f * 1.3);
    const rr = (u - axis) / T.cr, a = Math.pow(Math.min(1.3, Math.abs(rr)), 1.6) * Math.min(1, f * 1.8);
    if (a > 0.002) {
      const side = rr > 0 ? 1 : -1;
      dy += a * T.cr * 0.028 * (bob * Math.sin(t * 1.35 * R.fq + side * 1.7 + T.ph + v * 0.004) + 0.35 * trail * side);
      dx += a * T.cr * 0.03 * trail * (rr > 0 ? 1 : 0.6) + a * T.cr * 0.008 * bob * Math.sin(t * 1.1 * R.fq + T.ph * 2 + side);
    }
    dispX = dx;
    dispY = dy;
  }

  let cmPh = 0, cmGc = 0, cmTh = 0, cmCs = 1, cmSn = 0, cmPivX = 0, cmPivY = 0;
  function calcClusterMotion(T: GpuTree, R: (typeof WRESP)[WClass], P: GpuPiece, x: number, hgt: number, lean: number, bob: number, trail: number, ws: number, cK: number, windBoost: number, t: number) {
    const m = T.m;
    const sxPx = x + (P.px - TB.x) * m;
    cmPh = P.ph * 6.283 + T.ph;
    const baseG = R.slow ? windLag(sxPx, t, R.lagA, R.lagD) * 0.85 : wind(sxPx, t);
    cmGc = Math.max(0, baseG * ws + 0.12 * windBoost);
    calcDisp(T, R, hgt, lean, bob, trail, t, P.px, P.py);
    const cyU = P.y + (P.reg.h - 2 * P.pad) / T.s * 0.5;
    const up = cyU < P.py ? 1 : -1;
    const fq = (1.05 + 0.75 * P.ph) * R.fq;
    const set = up * 0.06 * cmGc * R.limb;
    const sway = (0.022 * (0.35 + 0.65 * cK) + 0.045 * cmGc) * (Math.sin(t * fq + cmPh) + 0.45 * Math.sin(t * fq * 2.2 + cmPh * 1.7));
    const flut = (0.008 + 0.024 * P.rim) * (0.4 * cK + cmGc) * noise1(t * (2.6 + 1.4 * P.ph) + cmPh * 13);
    cmTh = (set + sway + flut) * WMASK.leaf;
    cmCs = Math.cos(cmTh);
    cmSn = Math.sin(cmTh);
    cmPivX = sxPx + dispX * m;
    cmPivY = T.base + (P.py - TB.y) * m + dispY * m;
  }

  let ptX = 0, ptY = 0, ptTh = 0;
  function calcPointOnTree(T: GpuTree, R: (typeof WRESP)[WClass], x: number, hgt: number, lean: number, bob: number, trail: number, ws: number, cK: number, windBoost: number, t: number, u: number, v: number, piece?: GpuPiece) {
    const m = T.m, sc = T.sc;
    if (!piece || piece.kind !== 'cluster') {
      calcDisp(T, R, hgt, lean, bob, trail, t, u, v);
      ptX = x + (u - TB.x) * m + dispX * m;
      ptY = T.base + (v - TB.y) * m + dispY * m;
      ptTh = 0;
      return;
    }
    const P = piece, reg = P.reg;
    calcClusterMotion(T, R, P, x, hgt, lean, bob, trail, ws, cK, windBoost, t);
    const n = Math.max(1, Math.min(T.strips, Math.round(reg.h * sc / 7)));
    let dxu = 0, dyu = 0;
    if (n > 1) {
      const sh = reg.h / n;
      const kk = clamp(Math.floor(((v - P.y) * T.s + P.pad) / sh), 0, n - 1);
      const vs = P.y + (kk * sh + sh / 2 - P.pad) / T.s, dd = Math.abs(vs - P.py) / 60;
      const cloth = R.cloth * (0.45 * cK + 0.75 * cmGc) * 1.3 * WMASK.cloth;
      const curl = R.limb * 2.4 * Math.max(0, cmGc - 0.15) * WMASK.cloth;
      dxu = cloth * Math.sin(t * 2.3 * R.fq - vs * 0.06 + cmPh) * Math.min(1, 0.3 + dd) + curl * Math.pow(Math.min(1.6, dd), 1.3);
      dyu = cloth * 0.3 * Math.cos(t * 2.0 * R.fq - vs * 0.05 + cmPh * 1.3) * Math.min(1, dd);
    }
    const lx = (u - P.px + dxu) * m, ly = (v - P.py + dyu) * m;
    ptX = cmPivX + cmCs * lx - cmSn * ly;
    ptY = cmPivY + cmSn * lx + cmCs * ly;
    ptTh = cmTh;
  }

  function emitTree(T: GpuTree, t: number, p: number, windBoost = 0, windScale = 1, tod?: TOD) {
    const m = T.m, sc = T.sc;
    const x = T.x - PAN * T.par * p;
    if (x < -800 || x > W + 800) return;
    const ws = Math.max(0.15, windScale), cK = Math.min(1, ws);
    const R = WRESP[T.cls];
    const Gv = Math.max(0, 0.22 * cK + (wind(x, t) - 0.22) * ws + 0.12 * windBoost);
    const Gs = 0.22 + (windLag(x, t, R.lagA, R.lagD) - 0.22) * ws + 0.16 * windBoost;
    const hgt = TB.y - T.top;
    const lean = (T.lean * hgt + T.amp * R.amp * (Gs - 0.22) + 2.2 * R.amp * cK * noise1(t * 0.4 * R.fq + T.ph)) * WMASK.lean;
    const bob = (0.45 * (0.35 + 0.65 * cK) + 0.55 * Gv) * Math.min(1.4, R.limb) * WMASK.limb;
    const trail = R.limb * (Gs - 0.18) * (0.35 + 0.65 * cK) * WMASK.limb;

    emitContactShadow(T, x);

    if (T.flatReg) {
      const reg = T.flatReg, k = T.s, st0 = T.sc, top = T.top - 40, wpx = T.cr * 2 * T.m;
      const ox = T.flatOx, oy = T.flatOy, pad = T.flatPad;
      const Gc = Math.max(0, 0.22 * cK + (wind(x, t) - 0.22) * ws + 0.12 * windBoost);
      const Gsl = 0.22 + (windLag(x, t, 0.2, 0.5) - 0.22) * ws + 0.16 * windBoost;
      const leanC = wpx * 0.035 * (Gsl - 0.22), wave = wpx * 0.012 * (0.35 * cK + Gc);
      const y0 = Math.max(0, Math.floor((top - oy) * k));
      const y1 = Math.min(Math.ceil((1070 - oy) * k), reg.h - pad * 2);
      const st = Math.max(2, Math.round((T.par <= 0.2 ? 12 : 3) / st0));
      const first = B.n;
      B.look = T.lookIdx;
      const baseDstX = x + ((ox - TB.x) * k - pad) * st0;
      for (let syy = y0; syy < y1; syy += st) {
        const v = oy + (syy + st / 2) / k, f = Math.max(0, Math.min(1, (1066 - v) / (1066 - top)));
        const dx = leanC * Math.pow(f, 1.4) + wave * f * Math.sin(t * 1.9 - f * 2.6 + T.ph) + wave * 0.4 * f * Math.sin(t * 3.1 - f * 4 + T.ph * 2);
        const dy = -wave * 0.25 * f * f * Math.max(0, Math.sin(t * 1.9 - f * 2.6 + T.ph));
        const dstx = baseDstX + dx;
        const dsty = T.base + (syy - (TB.y - oy) * k) * st0 + dy;
        const sh = Math.min(st + 1, reg.h - (syy + pad));
        if (sh <= 0) continue;
        const rv0 = (syy + pad) / reg.h, rv1 = (syy + pad + sh) / reg.h;
        B.pushRect(dstx, dsty, reg.w * st0, sh * st0, reg.u0, reg.v0 + rv0 * reg.sv, reg.u0 + reg.su, reg.v0 + rv1 * reg.sv, 1, 1, 1, 1);
      }
      spriteCmd(reg.tex, first, false);
      B.look = 0;
      const shLights = T.lights;
      if (shLights && tod) {
        B.em = 1;
        const nightK = 1 - tod.day * 0.72, fl = B.n;
        for (const L of shLights) {
          const f = clamp((1066 - L.v) / (1066 - top));
          const dx = leanC * Math.pow(f, 1.4) + wave * f * Math.sin(t * 1.9 - f * 2.6 + T.ph) + wave * 0.4 * f * Math.sin(t * 3.1 - f * 4 + T.ph * 2);
          const dy = -wave * 0.25 * f * f * Math.max(0, Math.sin(t * 1.9 - f * 2.6 + T.ph));
          const lx = x + (L.u - TB.x) * m + dx, ly = T.base + (L.v - TB.y) * m + dy;
          const tw = 0.72 + 0.28 * Math.sin(t * L.freq + L.ph);
          const hs = (15 + 16 * nightK) * L.s * m, cs = (4.5 + 2.8 * nightK) * L.s * m;
          B.pushRot(lx, ly, 0, hs, hs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.14 + 0.34 * nightK));
          B.pushRot(lx, ly, 0, cs, cs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.68 + 0.32 * nightK));
        }
        spriteCmd(moteTex, fl, true);
        B.em = 0;
      }
      return;
    }

    B.look = T.lookIdx;
    for (const P of T.pieces) {
      const reg = P.reg;
      const first = B.n;
      if (P.kind === 'wood') {
        const pRows = P.rows ?? T.rows, pCols = P.cols ?? T.cols;
        const cw = reg.w / pCols, chh = reg.h / pRows, cl = P.cells!;
        const basePx = x + (P.x - TB.x) * m, basePy = T.base + (P.y - TB.y) * m;
        for (let q = 0; q < cl.length; q += 2) {
          const i = cl[q], j = cl[q + 1], csy = i * chh, csx = j * cw;
          const u = P.x + (csx + cw / 2 - P.pad) / T.s, v = P.y + (csy + chh / 2 - P.pad) / T.s;
          calcDisp(T, R, hgt, lean, bob, trail, t, u, v);
          const w = Math.min(cw + 1, reg.w - csx), h = Math.min(chh + 1, reg.h - csy);
          const e = basePx + (csx - P.pad) * sc + dispX * m, f = basePy + (csy - P.pad) * sc + dispY * m;
          const ru0 = csx / reg.w, rv0 = csy / reg.h, ru1 = (csx + w) / reg.w, rv1 = (csy + h) / reg.h;
          B.pushRect(e, f, w * sc, h * sc, reg.u0 + ru0 * reg.su, reg.v0 + rv0 * reg.sv, reg.u0 + ru1 * reg.su, reg.v0 + rv1 * reg.sv, 1, 1, 1, 1);
        }
      } else {
        calcClusterMotion(T, R, P, x, hgt, lean, bob, trail, ws, cK, windBoost, t);
        const ox = (P.x - P.px) * m - P.pad * sc, oy = (P.y - P.py) * m - P.pad * sc;
        const n = Math.max(1, Math.min(T.strips, Math.round(reg.h * sc / 7)));
        if (n === 1) {
          B.pushPivot(cmPivX, cmPivY, cmCs, cmSn, ox, oy, reg.w * sc, reg.h * sc, reg.u0, reg.v0, reg.u0 + reg.su, reg.v0 + reg.sv, 1, 1, 1, 1);
        } else {
          const sh = reg.h / n;
          const cloth = R.cloth * (0.45 * cK + 0.75 * cmGc) * 1.3 * WMASK.cloth;
          const curl = R.limb * 2.4 * Math.max(0, cmGc - 0.15) * WMASK.cloth;
          for (let kk = 0; kk < n; kk++) {
            const syc = kk * sh, v = P.y + (syc + sh / 2 - P.pad) / T.s, dd = Math.abs(v - P.py) / 60;
            const dxu = cloth * Math.sin(t * 2.3 * R.fq - v * 0.06 + cmPh) * Math.min(1, 0.3 + dd) + curl * Math.pow(Math.min(1.6, dd), 1.3);
            const dyu = cloth * 0.3 * Math.cos(t * 2.0 * R.fq - v * 0.05 + cmPh * 1.3) * Math.min(1, dd);
            const h = Math.min(sh + 1, reg.h - syc);
            const rv0 = syc / reg.h, rv1 = (syc + h) / reg.h;
            B.pushPivot(cmPivX, cmPivY, cmCs, cmSn, ox + dxu * m, oy + syc * sc + dyu * m, reg.w * sc, h * sc,
              reg.u0, reg.v0 + rv0 * reg.sv, reg.u0 + reg.su, reg.v0 + rv1 * reg.sv, 1, 1, 1, 1);
          }
        }
      }
      spriteCmd(reg.tex, first, false);
    }

    const ex = T.extra;
    if (ex) {
      const first = B.n;
      B.pushRect(x - ex.ax, T.base - ex.ay, ex.reg.w, ex.reg.h, ex.reg.u0, ex.reg.v0, ex.reg.u0 + ex.reg.su, ex.reg.v0 + ex.reg.sv, 1, 1, 1, 1);
      spriteCmd(ex.reg.tex, first, false);
    }
    B.look = 0;

    const tLights = T.lights, tStars = T.stars;
    if ((tLights || (tStars && christmasTex)) && tod) {
      B.em = 1;
      const nightK = 1 - tod.day * 0.72;
      if (tLights) {
        const fl = B.n;
        for (const L of tLights) {
          calcPointOnTree(T, R, x, hgt, lean, bob, trail, ws, cK, windBoost, t, L.u, L.v, L.piece);
          const tw = 0.68 + 0.32 * Math.sin(t * L.freq + L.ph) * (0.75 + 0.25 * Math.cos(t * L.freq * 2.1 + L.ph * 1.7));
          const hs = (18 + 20 * nightK) * L.s * m, cs = (5.0 + 3.4 * nightK) * L.s * m;
          B.pushRot(ptX, ptY, 0, hs, hs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.16 + 0.36 * nightK));
          B.pushRot(ptX, ptY, 0, cs, cs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.68 + 0.32 * nightK));
        }
        spriteCmd(moteTex, fl, true);
      }
      if (tStars && christmasTex) {
        for (const S of tStars) {
          calcPointOnTree(T, R, x, hgt, lean, bob, trail, ws, cK, windBoost, t, S.u, S.v, S.piece);
          const pulse = 0.86 + 0.14 * Math.sin(t * 2.1 + S.ph);
          const gh = B.n, gs = (86 + 52 * nightK) * S.s * m;
          B.pushRot(ptX, ptY, 0, gs, gs, 0, 0, 1, 1, 1.0, 0.84, 0.44, pulse * (0.28 + 0.42 * nightK));
          spriteCmd(moteTex, gh, true);
          const sf = B.n, ss = 56 * S.s * m;
          B.pushRot(ptX, ptY, ptTh * 0.65, ss, ss, 0, 0, 1, 1, 1, 1, 1, 1);
          spriteCmd(christmasTex.starTex, sf, false);
        }
      }
      B.em = 0;
    }
  }

  function emitShadowLayer(Ts: GpuTree[], t: number, p: number, alpha: number, windScale = 1, windBoost = 0) {
    if (!Ts.length) return;
    const first = B.n, cK = Math.min(1, windScale);
    const cos02 = Math.cos(0.2), sin02 = Math.sin(0.2);
    for (const T of Ts) {
      const x = T.x - PAN * T.par * p;
      if (x < -900 || x > W + 900) continue;
      const R = T.cr * T.m * (T.flatReg ? 0.7 : T.cls === 'hero' ? 1.25 : 1);
      const Gc = wind(x, t) * windScale + 0.12 * windBoost;
      const ax = x - R * 0.35 + R * 0.03 * cK * noise1(t * 0.7 + T.ph) + Gc * R * 0.03, ay = T.base + 2;
      B.pushPivot(ax, ay, cos02, sin02, 0, -R * 0.2, R * 2.7, R * 0.46, 0, 0, 1, 1, 1, 1, 1, alpha * 0.9);
    }
    spriteCmd(shadowT, first, false);
  }

  const SAKURA_COLS: [number, number, number][] = [
    [1.0, 0.78, 0.87],
    [1.0, 0.90, 0.94],
    [0.97, 0.65, 0.78],
  ];
  function emitLeaves(t: number, p: number, windScale = 1) {
    if (!gpuLeaves.length) return;
    const lt = modT(t), cyc = Math.floor(t / LOOP) * LOOP;
    const wCarry = Math.max(0.3, windScale);
    const sakura = curFlowerMode === 'sakura' && !isWinterLike(season) && season !== 'halloween';
    const cont = season === 'autumn' || sakura;
    const first = B.n;
    for (let li = 0; li < gpuLeaves.length; li++) {
      const L = gpuLeaves[li];
      const wrapEarly = cont && lt < L.tr && li % 3 === 0;
      if (lt < L.tr && !wrapEarly) continue;
      const effTr = wrapEarly ? L.tr - LOOP : L.tr;
      const d0 = lt - effTr;
      if (d0 < 0 || d0 > 13.5) continue;
      const isPetal = sakura && (li % 5 < 3);
      const T = L.T;
      const x0 = T.x + (L.u - 337) * T.m - PAN * T.par * p, y0 = T.base + (L.v - 1066) * T.m;
      const vyMul = isPetal ? 0.62 : 1;
      const wEff = windInt(cyc + effTr);
      const d = Math.max(0, lt - effTr);
      const ax0 = x0 + L.vx * (windInt(cyc + lt) - wEff) * wCarry + 14 * T.m * Math.sin(lt * L.fr * 0.7 + L.ph);
      const ay0 = y0 + L.vy * vyMul * d + 18 * T.m * Math.sin(lt * L.fr * 0.9 + L.ph) * Math.min(1, d);
      const fadeInOut = wrapEarly ? sstep(0, 0.7, d0) * (1 - sstep(10.5, 13.5, d0)) : 1;
      if (ax0 < -60 || ax0 > W + 60 || ay0 > H + 40 || fadeInOut < 0.02) continue;
      let cr = L.r, cg = L.g, cb = L.b;
      if (isPetal) {
        const sc = SAKURA_COLS[li % SAKURA_COLS.length];
        cr = sc[0]; cg = sc[1]; cb = sc[2];
      }
      const s = isPetal ? L.s * 0.82 : L.s;
      const rw = 2.1 * s, rh = (isPetal ? 1.75 : 1.5) * s;
      const rotMul = isPetal ? 1.15 : 0.8;
      for (let q = 2; q >= 1; q--) {
        const tb = lt - q * 0.012;
        if (tb < effTr) continue;
        const db = Math.max(0, tb - effTr);
        const bx = x0 + L.vx * (windInt(cyc + tb) - wEff) * wCarry + 14 * T.m * Math.sin(tb * L.fr * 0.7 + L.ph);
        const by = y0 + L.vy * vyMul * db + 18 * T.m * Math.sin(tb * L.fr * 0.9 + L.ph) * Math.min(1, db);
        if (Math.hypot(ax0 - bx, ay0 - by) < 1.5) continue;
        const flip = Math.cos(tb * L.fr * 1.5 + L.ph);
        const dark = flip < 0 ? 0.78 : 1;
        B.pushRot(bx, by, tb * L.fr * rotMul + L.ph, rw, rh, 0, 0, 1, 1, cr * dark, cg * dark, cb * dark, (0.17 * (3 - q) / 2) * fadeInOut);
      }
      const flip = Math.cos(lt * L.fr * 1.5 + L.ph);
      const dark = flip < 0 ? 0.78 : 1;
      B.pushRot(ax0, ay0, lt * L.fr * rotMul + L.ph, rw, rh, 0, 0, 1, 1, cr * dark, cg * dark, cb * dark, fadeInOut);
    }
    spriteCmd(leafTex, first, false);
  }

  function emitMotes(t: number, p: number, vis: number, golden = 0) {
    const k = (0.85 * sstep(18.5, 20.5, modT(t)) + 0.25 + 0.55 * golden) * vis;
    if (k <= 0.01) return;
    const r = rng(404), first = B.n;
    const g1 = 0.94 - 0.12 * golden, b1 = 0.78 - 0.36 * golden;
    const g2 = 0.965 - 0.08 * golden, b2 = 0.84 - 0.34 * golden;
    for (let i = 0; i < 70; i++) {
      const a = 0.35 + r() * 0.9, d = 200 + r() * 900, ph = r() * 6.28, sz = 0.8 + Math.pow(r(), 2) * 2.6, dep = 0.3 + r() * 0.7;
      let x = SUN.x + Math.cos(a) * d + 18 * Math.sin(t * 0.3 + ph) + t * 6 * dep - PAN * p * dep * 0.6;
      const y = SUN.y + Math.sin(a) * d + 12 * Math.sin(t * 0.45 + ph * 1.3) - t * 2.5 * dep;
      x = ((x % (W + 100)) + W + 100) % (W + 100) - 50;
      const al = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.4 + ph * 3))) * Math.max(0.2, 1 - d / 1200);
      B.pushRot(x, y, 0, sz * 6, sz * 6, 0, 0, 1, 1, 1, g1, b1, al * 0.18 * k);
      B.pushRot(x, y, 0, sz * 2, sz * 2, 0, 0, 1, 1, 1, g2, b2, al * 0.85 * k);
    }
    spriteCmd(moteTex, first, true);
  }

  let tipTx = 0, tipTy = 0, tipCx = 0, tipCy = 0;
  function calcTipOf(b: any, t: number, p: number, wx: WeatherState) {
    const sx = b.x - PAN * b.par * p;
    const ws = wx.windScale, cK = Math.min(1, ws);
    const wv = (wind(sx, t) + 0.55 * Math.max(-0.3, ripple(sx, b.y, t, HOR))) * ws + wx.windBoost * 0.25;
    const gk = Math.max(0, wv - 0.3);
    const ang = Math.max(-0.35, Math.min(1.3, b.lean + 0.18 + (wv * 0.8 + (0.18 * (0.3 + 0.7 * cK) + 0.25 * gk) * Math.sin(t * 5.6 + b.ph + b.x * 0.03)) * b.flex * 2.2));
    tipTx = sx + Math.sin(ang) * b.h * 0.95; tipTy = b.y - Math.cos(ang) * b.h * 0.95;
    tipCx = sx + Math.sin(ang * 0.35) * b.h * 0.55; tipCy = b.y - Math.cos(ang * 0.35) * b.h * 0.55;
  }
  const flowerCenters: number[] = [];
  function emitFlowers(list: any[], t: number, p: number, wx: WeatherState) {
    if (!list.length) return;
    const f0 = B.n;
    flowerCenters.length = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.kind !== 3) continue;
      calcTipOf(b, t, p, wx);
      if (tipTx < -80 || tipTx > W + 80) continue;
      const s = Math.max(1.4, b.w * 2.6), D = 3.2 * s;
      B.pushRot(tipTx, tipTy, 0, D, D, 0, 0, 1, 1, b.col[0], b.col[1], b.col[2], b.col[3]);
      const cc = b.centerCol;
      flowerCenters.push(tipTx, tipTy, D, cc[0], cc[1], cc[2], cc[3]);
    }
    spriteCmd(flowerTex, f0, false);
    if (flowerCenters.length) {
      const c0 = B.n;
      for (let i = 0; i < flowerCenters.length; i += 7) {
        B.pushRot(flowerCenters[i], flowerCenters[i + 1], 0, flowerCenters[i + 2], flowerCenters[i + 2], 0, 0, 1, 1,
          flowerCenters[i + 3], flowerCenters[i + 4], flowerCenters[i + 5], flowerCenters[i + 6]);
      }
      spriteCmd(flowerCenterTex, c0, false);
    }
    const s0 = B.n;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.kind !== 2) continue;
      calcTipOf(b, t, p, wx);
      if (tipTx < -80 || tipTx > W + 80) continue;
      const rot = Math.atan2(-(tipTx - tipCx), tipTy - tipCy);
      B.pushRot(tipTx, tipTy, rot, 3.77 * b.w, 10.1 * b.w, 0, 0, 1, 1, b.col[0], b.col[1], b.col[2], b.col[3]);
    }
    spriteCmd(seedTex, s0, false);
  }

  function drawStatic(tex: Tex, dx: number, dy: number) {
    const first = B.n;
    B.pushRect(dx, dy, tex.w, tex.h, 0, 0, 1, 1, 1, 1, 1, 1);
    spriteCmd(tex, first, false);
  }

  let bandCxOut = 0, bandAOut = 0;
  function calcBandAt(t: number): boolean {
    const u = clamp((modT(t) - 12.9) / 4.6);
    if (u <= 0 || u >= 1) return false;
    const e = u * u * (3 - 2 * u) * 0.3 + u * 0.7;
    bandCxOut = -1150 + e * (W + 2300);
    bandAOut = Math.min(1, u * 7, (1 - u) * 7);
    return true;
  }

  const hsh = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const mix = (a: number, b: number, u: number) => a + (b - a) * u;
  const mix3Into = (out: [number, number, number], a: [number, number, number], b: [number, number, number], u: number) => {
    out[0] = a[0] + (b[0] - a[0]) * u;
    out[1] = a[1] + (b[1] - a[1]) * u;
    out[2] = a[2] + (b[2] - a[2]) * u;
  };

  const starHalos: number[] = [];
  const starGlints: number[] = [];
  const meteorHeads: number[] = [];

  // night & day sky: gradient overlay, stars, meteors, moon, sun (all emissive: the grade does not touch them)
  function emitSky(tod: TOD, t: number, skyX: number) {
    B.em = 1;
    if (tod.skyA > 0.002) {
      updateSkyGrad(tod);
      const f = B.n;
      B.pushRect(skyX, 0, skyBareW, skyBareH, 0, 0, 1, 1, 1, 1, 1, tod.skyA);
      spriteCmd(skyGradTex, f, false);
    }
    const mwVis = tod.stars * tod.night * (1 - 0.65 * tod.moonIllum * tod.moonA);
    if (mwVis > 0.02) {
      const f = B.n;
      const mwRot = (isSouth() ? 0.34 : -0.34) + 0.04 * Math.sin(2 * Math.PI * ((tod.secs % 86164.09) / 86164.09));
      B.pushRot(W * 0.56 + skyX * 0.5, HOR * 0.38, mwRot, 1460, 500, 0, 0, 1, 1, 0.82, 0.88, 1.0, mwVis * 0.55);
      spriteCmd(milkyWayTex, f, true);
    }
    if (tod.stars > 0.003) {
      const rot = (isSouth() ? -1 : 1) * 2 * Math.PI * ((tod.secs % 86164.09) / 86164.09);
      starHalos.length = 0;
      starGlints.length = 0;
      const f = B.n;
      for (let i = 0; i < STAR_COUNT; i++) {
        const o = i * 8;
        const a = starsBuf[o] + rot;
        const rad = starsBuf[o + 1];
        const x = STAR_CX + rad * Math.cos(a) + skyX * 0.5, y = STAR_CY + rad * Math.sin(a);
        if (y > HOR - 12 || y < -10 || x < -10 || x > W + 10) continue;
        const mSigned = starsBuf[o + 2];
        const faint = mSigned < 0;
        const m = faint ? -mSigned : mSigned;
        const twRate = starsBuf[o + 6], ph = starsBuf[o + 7];
        const tw = 0.72 + 0.28 * Math.sin(t * twRate + ph) * (0.6 + 0.4 * Math.sin(t * twRate * 2.7 + ph * 3));
        const baseBr = faint ? (0.24 + 0.52 * m) : (0.38 + 0.62 * m);
        const al = tod.stars * baseBr * tw * sstep(HOR - 12, HOR - 135, y);
        if (al < 0.01) continue;
        const cr = starsBuf[o + 3], cg = starsBuf[o + 4], cb = starsBuf[o + 5];
        const sz = faint ? 1.9 + 1.8 * (m / 0.45) : 2.6 + 5.2 * m;
        const aOut = faint ? Math.min(0.85, al * 0.85) : Math.min(1, al * 1.35);
        B.pushRot(x, y, 0, sz, sz, 0, 0, 1, 1, cr, cg, cb, aOut);
        if (!faint && m > 0.44) starHalos.push(x, y, sz * 3.3, cr, cg, cb, al * 0.16);
        if (!faint && m > 0.78) starGlints.push(x, y, sz * 3.8, cr, cg, cb, al * 0.36);
      }
      spriteCmd(starPointTex, f, true);
      if (starHalos.length > 0) {
        const fh = B.n;
        for (let i = 0; i < starHalos.length; i += 7) {
          B.pushRot(starHalos[i], starHalos[i + 1], 0, starHalos[i + 2], starHalos[i + 2], 0, 0, 1, 1,
            starHalos[i + 3] * 0.82, starHalos[i + 4] * 0.88, starHalos[i + 5], starHalos[i + 6]);
        }
        spriteCmd(moteTex, fh, true);
      }
      if (starGlints.length > 0) {
        const fg = B.n;
        for (let i = 0; i < starGlints.length; i += 7) {
          B.pushRot(starGlints[i], starGlints[i + 1], 0, starGlints[i + 2], starGlints[i + 2], 0, 0, 1, 1,
            starGlints[i + 3], starGlints[i + 4], starGlints[i + 5], starGlints[i + 6]);
        }
        spriteCmd(starGlintTex, fg, true);
      }
    }
    if (tod.meteors > 0.01) {
      const SL = 12.0, s0 = Math.floor(t / SL), f = B.n;
      meteorHeads.length = 0;
      for (let s = s0 - 1; s <= s0; s++) {
        if (hsh(s * 1.37 + 0.5) > 0.78) continue;                 // ~1 shooting star every ~15s on average, with natural pauses
        const dur = 0.78 + hsh(s * 3.7 + 1) * 0.62;
        const st = s * SL + 0.8 + hsh(s * 2.11 + 4) * (SL - dur - 1.6);
        const u = (t - st) / dur;
        if (u < 0 || u > 1) continue;
        const left = hsh(s * 5.3 + 2) < 0.5;
        const ang = (left ? Math.PI * 0.82 : Math.PI * 0.18) + (hsh(s * 7.1 + 3) - 0.5) * 0.28;
        const len = 300 + hsh(s * 9.7 + 5) * 360;
        const x0 = left
          ? (W * 0.32 + hsh(s * 11.3 + 6) * (W * 0.60))
          : (W * 0.08 + hsh(s * 11.3 + 6) * (W * 0.60));
        const y0 = 28 + hsh(s * 13.9 + 7) * 185;
        const e = u * (1.28 - 0.28 * u);
        const hx = x0 + Math.cos(ang) * len * e + skyX, hy = y0 + Math.sin(ang) * len * e;
        const tl = (75 + 210 * Math.min(1, u * 2.1)) * (0.65 + 0.35 * len / 660);
        const cx = hx - Math.cos(ang) * tl * 0.5, cy = hy - Math.sin(ang) * tl * 0.5;
        const env = Math.pow(Math.sin(Math.PI * u), 0.65);
        const br = (0.68 + 0.32 * hsh(s * 17.1 + 8)) * env * tod.meteors * sstep(HOR - 40, HOR - 190, hy);
        if (br < 0.01) continue;
        const warm = hsh(s * 19.3 + 9) > 0.72;
        const tr = warm ? 1.0 : 0.72, tg = warm ? 0.86 : 0.86, tb = warm ? 0.68 : 1.0;
        const cr = warm ? 1.0 : 0.96, cg = warm ? 0.96 : 0.99, cb = warm ? 0.86 : 1.0;
        B.pushRot(cx, cy, ang, tl, 13, 0, 0, 1, 1, tr, tg, tb, br * 0.40);
        B.pushRot(cx, cy, ang, tl, 3.6, 0, 0, 1, 1, cr, cg, cb, br);
        meteorHeads.push(hx, hy, 10 + 5 * (len / 660), br, cr, cg, cb);
      }
      spriteCmd(streakTex, f, true);
      if (meteorHeads.length > 0) {
        const fh = B.n;
        for (let i = 0; i < meteorHeads.length; i += 7) {
          const sz = meteorHeads[i + 2] * 2.8;
          B.pushRot(meteorHeads[i], meteorHeads[i + 1], 0, sz, sz, 0, 0, 1, 1,
            meteorHeads[i + 4] * 0.85, meteorHeads[i + 5] * 0.92, meteorHeads[i + 6], meteorHeads[i + 3] * 0.42);
        }
        spriteCmd(moteTex, fh, true);
        const fp = B.n;
        for (let i = 0; i < meteorHeads.length; i += 7) {
          const sz = meteorHeads[i + 2];
          B.pushRot(meteorHeads[i], meteorHeads[i + 1], 0, sz, sz, 0, 0, 1, 1,
            meteorHeads[i + 4], meteorHeads[i + 5], meteorHeads[i + 6], Math.min(1, meteorHeads[i + 3] * 1.15));
        }
        spriteCmd(starPointTex, fp, true);
      }
    }
    if (tod.moonA > 0.003 && tod.moonY < HOR + 55) {
      updateMoon(tod.moonPhase);
      const mx = tod.moonX + skyX, my = tod.moonY, D = 84 * (MR * 2 + 4) / (MR * 2);
      const hA = tod.moonA * mix(0.28, 1.0, tod.night) * (0.42 + 0.58 * tod.moonIllum);
      if (hA > 0.003) {
        const f = B.n;
        B.pushRot(mx, my, 0, 640, 640, 0, 0, 1, 1, 0.48, 0.65, 0.98, hA * 0.28);
        B.pushRot(mx, my, 0, 290, 290, 0, 0, 1, 1, 0.75, 0.87, 1.0, hA * 0.42);
        B.pushRot(mx, my, 0, 145, 145, 0, 0, 1, 1, 0.97, 0.99, 1.0, hA * 0.46);
        spriteCmd(moonHaloTex, f, true);
      }
      const f = B.n;
      B.pushRot(mx, my, 0, D, D, 0, 0, 1, 1, 1, 1, 1, tod.moonA);
      spriteCmd(moonTex, f, false);
      const fa = B.n;
      B.pushRot(mx, my, 0, D * 1.02, D * 1.02, 0, 0, 1, 1, 0.98, 0.99, 1.0, tod.moonA * tod.night * 0.22);
      spriteCmd(moonTex, fa, true);
    }
    if (tod.sunA > 0.003) {
      const sc = 1 + 0.3 * tod.warm, c = tod.sunCol, sx = tod.sunX + skyX, sy = tod.sunY;
      const fh = B.n;
      B.pushRot(sx, sy, 0, SUNR * 2 * sc, SUNR * 2 * sc, 0, 0, 1, 1, c[0], c[1], c[2], tod.sunA);
      spriteCmd(sunHaloTex, fh, false);
      const fd = B.n;
      B.pushRot(sx, sy, 0, 64 * sc, 64 * sc, 0, 0, 1, 1, c[0], c[1], c[2], tod.sunA);
      spriteCmd(sunDiskTex, fd, false);
    }
    B.em = 0;
  }

  // fireflies: tiny lanterns drifting over the meadow (Halloween amber, Christmas/New Year champagne, icy winter)
  function emitFireflies(tod: TOD, t: number, p: number, near: boolean) {
    if (tod.fireflies < 0.01) return;
    B.em = 1;
    const f = B.n;
    const isXmas = season === 'christmas', isHallow = season === 'halloween', isWin = isWinterLike(season), isNY = season === 'newyear';
    const cr = (isXmas || isHallow || isNY) ? 1.0 : isWin ? 0.78 : 0.72;
    const cg = isHallow ? 0.62 : isNY ? 0.92 : isXmas ? 0.90 : isWin ? 0.92 : 1.0;
    const cb = isHallow ? 0.22 : isNY ? 0.54 : isXmas ? 0.65 : isWin ? 1.0 : 0.38;
    for (const F of flies) {
      const k = clamp((F.y - HOR) / (H - HOR));
      if ((k > 0.42) !== near) continue;
      const par = parY(Math.max(HOR + 1, F.y));
      let x = F.x + 46 * Math.sin(t * 0.11 * F.f1 + F.p1) + 20 * Math.sin(t * 0.29 * F.f2 + F.p2) - PAN * par * p;
      const y = F.y + 20 * Math.sin(t * 0.17 * F.f2 + F.p3) + 7 * Math.sin(t * 0.53 * F.f1 + F.p1);
      x += 10 * wind(x, t);
      x = ((x + 60) % (W + 120) + W + 120) % (W + 120) - 60;
      const b = ((t / F.per + F.bph) % 1 + 1) % 1;
      const glow = 0.05 + 0.95 * sstep(0, 0.1, b) * (1 - sstep(0.22, 0.5, b));
      const s = F.s * (0.7 + 1.5 * k), a = tod.fireflies * glow;
      B.pushRot(x, y, 0, 26 * s, 26 * s, 0, 0, 1, 1, cr, cg, cb, a * 0.28);
      B.pushRot(x, y, 0, 5 * s, 5 * s, 0, 0, 1, 1, 1, (isXmas || isNY) ? 0.98 : 1, isWin ? 0.95 : 0.75, a);
    }
    spriteCmd(moteTex, f, true);
    B.em = 0;
  }

  function emitChristmasSnowGlow(tod: TOD, t: number, p: number) {
    if (season !== 'christmas' && season !== 'newyear') return;
    const isNY = season === 'newyear';
    const glow = clamp(1 - tod.day * 0.85, 0.08, 1);
    B.em = 1;
    const f = B.n;
    for (const T of L23Trees) {
      if (!T.lights && !T.stars) continue;
      const x = T.x - PAN * T.par * p;
      if (x < -800 || x > W + 800) continue;
      const pulse = 0.92 + 0.08 * Math.sin(t * 2.1 + T.ph);
      const gw = T.cr * 2.2 * T.m, gh = Math.max(28, 56 * T.m);
      B.pushRot(x, T.base + 8 * T.m, 0, gw, gh, 0, 0, 1, 1, 1.0, isNY ? 0.80 : 0.72, isNY ? 0.42 : 0.34, (isNY ? 0.06 + 0.16 * glow : 0.1 + 0.24 * glow) * pulse);
    }
    spriteCmd(moteTex, f, true);
    B.em = 0;
  }

  function emitPumpkins(tod: TOD, t: number, p: number, layer: 'L23' | 'L2' | 'L1') {
    if (!pumpkins.length || !halloweenTex) return;
    const nightK = clamp(1 - tod.day * 0.94, 0, 1);
    const glowVis = sstep(0.05, 0.85, nightK);
    for (const P of pumpkins) {
      if (P.layer !== layer) continue;
      const x = P.x - PAN * P.par * p;
      if (x < -160 || x > W + 160) continue;
      const sz = 74 * P.s;
      const cs = Math.cos(P.rot), sn = Math.sin(P.rot);
      const cy = P.y - sz * 0.29;
      const glowTex = halloweenTex.pumpkinGlowTex[P.variant];
      const gust = Math.max(0, wind(x, t));
      const flick = 0.85
        + 0.08 * Math.sin(t * 2.3 + P.ph)
        + 0.07 * Math.sin(t * 7.1 + P.ph * 1.7) * Math.cos(t * 11.4 + P.ph * 0.9)
        - 0.05 * gust * (0.5 + 0.5 * Math.sin(t * 13.8 + P.ph));

      // contact shadow + warm candlelight spill on the ground
      const fs = B.n;
      B.pushRot(x + sz * 0.04, P.y + sz * 0.02, 0, sz * 0.92, sz * 0.26, 0, 0, 1, 1, 1, 1, 1, 0.48);
      spriteCmd(shadowT, fs, false);

      if (glowTex && glowVis > 0.01) {
        B.em = 1;
        const fg = B.n;
        B.pushRot(x, P.y + sz * 0.05, 0, sz * 2.15, sz * 0.74, 0, 0, 1, 1, 1.0, 0.52, 0.12, (0.06 + 0.40 * glowVis) * flick);
        spriteCmd(moteTex, fg, true);
        B.em = 0;
      }

      // sculptural lobed pumpkin body (day/night graded, resting flush on P.y)
      const fb = B.n;
      B.pushPivot(x, P.y, cs, sn, -sz * 0.5, -sz * 0.875, sz, sz, 0, 0, 1, 1, 1, 1, 1, 1);
      spriteCmd(halloweenTex.pumpkinTex[P.variant], fb, false);

      // flickering emissive carved jack-o'-lantern face + warm ambient halo
      if (glowTex && glowVis > 0.01) {
        B.em = 1;
        const ff = B.n;
        B.pushPivot(x, P.y, cs, sn, -sz * 0.5, -sz * 0.875, sz, sz, 0, 0, 1, 1, 1.0, 0.96, 0.86, clamp((0.16 + 0.92 * glowVis) * flick, 0, 1));
        spriteCmd(glowTex, ff, true);
        const fh = B.n;
        B.pushRot(x, cy + sz * 0.02, 0, sz * 1.42, sz * 1.22, 0, 0, 1, 1, 1.0, 0.54, 0.12, (0.05 + 0.27 * glowVis) * flick);
        spriteCmd(moteTex, fh, true);
        B.em = 0;
      }
    }
  }

  const batPasses: number[] = [];
  function emitBats(tod: TOD, t: number, p: number, distant: boolean) {
    if (season !== 'halloween' || !halloweenTex) return;
    B.em = 1;
    const f = B.n;
    const r = mix(0.14, 0.04, tod.night), g = mix(0.12, 0.04, tod.night), b = mix(0.20, 0.09, tod.night);
    const al = mix(0.76, 0.94, tod.night);
    if (distant) {
      // distant flock crossing the open upper sky occasionally
      const SL = 28;
      const s0 = Math.floor(t / SL);
      batPasses.length = 0;
      if (forceBats) {
        batPasses.push(5, ((t / 12) + 0.48) % 1);
      } else {
        for (let s = s0 - 1; s <= s0; s++) {
          if (hsh(s * 3.19 + 7) >= 0.62) continue;
          const st = s * SL + hsh(s * 2.41 + 3) * 12, dur = 11;
          const u = (t - st) / dur;
          if (u >= 0 && u <= 1) batPasses.push(s, u);
        }
      }
      for (let pi = 0; pi < batPasses.length; pi += 2) {
        const ps = batPasses[pi], pu = batPasses[pi + 1];
        const dir = forceBats ? 1 : (hsh(ps * 5.7 + 1) < 0.5 ? 1 : -1);
        const y0 = forceBats ? 190 : 120 + hsh(ps * 8.3 + 2) * 150;
        const xBase = (dir > 0 ? -120 + (W + 240) * pu : W + 120 - (W + 240) * pu) - PAN * 0.045 * p;
        for (let k = 0; k < 8; k++) {
          const ox = -dir * k * 28 + (hsh(k * 2.1 + ps) - 0.5) * 34;
          const oy = Math.sin(pu * Math.PI * 2 + k * 0.9) * 18 + (hsh(k * 4.3 + ps) - 0.5) * 44;
          const bx = xBase + ox, by = y0 + oy;
          const sz = 16 + hsh(k * 6.1 + ps) * 8;
          const fr = Math.floor(t * (9 + k * 0.5) + k * 1.3) & 3;
          const bank = Math.sin(t * 2.2 + k) * 0.18;
          B.pushRot(bx, by, bank, sz, sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, r, g, b, al * 0.85);
        }
      }
      spriteCmd(halloweenTex.batTex, f, false);
      B.em = 0;
      return;
    }
    // ambient bats flitting around the hero oak & conifers
    for (const bt of bats) {
      const ang = t * bt.spd + bt.ph;
      const bx = bt.cx + Math.cos(ang) * bt.rx - PAN * 0.45 * p;
      const by = bt.cy + Math.sin(ang * 2) * bt.ry;
      if (bx < -50 || bx > W + 50 || by > HOR - 10) continue;
      const vx = -Math.sin(ang) * bt.rx * bt.spd;
      const vy = 2 * Math.cos(ang * 2) * bt.ry * bt.spd;
      const bank = clamp(vy / 120, -0.32, 0.32) * (vx >= 0 ? 1 : -1);
      const fr = Math.floor(t * bt.flap + bt.fph) & 3;
      B.pushRot(bx, by, bank, bt.sz, bt.sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, r, g, b, al);
    }
    spriteCmd(halloweenTex.batTex, f, false);
    B.em = 0;
  }

  const birdPasses: number[] = [];
  // distant daytime / sunset birds gliding in small V-flocks across the upper sky
  function emitBirds(tod: TOD, wx: WeatherState, t: number, p: number) {
    if (!wildlifeEnabled || season === 'halloween') return;
    const vis = sstep(0.06, 0.28, tod.day) * (1 - sstep(0.2, 0.5, wx.rain)) * (1 - wx.storm) * (1 - sstep(0.35, 0.7, wx.snow));
    if (!forceBirds && vis < 0.05) return;
    const SL = 34;
    const s0 = Math.floor(t / SL);
    birdPasses.length = 0;
    if (forceBirds) {
      birdPasses.push(11, ((t / 15) + 0.35) % 1);
    } else {
      for (let s = s0 - 1; s <= s0; s++) {
        if (hsh(s * 4.13 + 2.7) >= 0.58) continue;
        const st = s * SL + hsh(s * 2.91 + 1) * 14, dur = 14 + hsh(s * 5.2) * 4;
        const u = (t - st) / dur;
        if (u >= 0 && u <= 1) birdPasses.push(s, u);
      }
    }
    if (!birdPasses.length) return;
    const f = B.n;
    const br = mix(0.28, 0.36, tod.golden), bg = mix(0.36, 0.32, tod.golden), bb = mix(0.48, 0.36, tod.golden);
    const alpha = (forceBirds ? 0.8 : vis) * (1 - wx.overcast * 0.35);
    for (let pi = 0; pi < birdPasses.length; pi += 2) {
      const ps = birdPasses[pi], pu = birdPasses[pi + 1];
      const dir = forceBirds ? 1 : (hsh(ps * 6.3 + 4) < 0.5 ? 1 : -1);
      const y0 = forceBirds ? 155 : 95 + hsh(ps * 8.9 + 1) * 170;
      const xBase = (dir > 0 ? -100 + (W + 200) * pu : W + 100 - (W + 200) * pu) - PAN * 0.05 * p;
      const count = 5 + ((hsh(ps * 3.7) * 4) | 0);
      for (let k = 0; k < count; k++) {
        const arm = k === 0 ? 0 : (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2);
        const ox = -dir * Math.abs(arm) * 26 + (hsh(k * 2.3 + ps) - 0.5) * 12;
        const oy = arm * 14 + Math.sin(t * 1.4 + k * 0.8) * 5;
        const bx = xBase + ox, by = y0 + oy;
        const sz = (17 + hsh(k * 5.1 + ps) * 6) * (k === 0 ? 1.08 : 1);
        const glide = Math.sin(t * 0.7 + k * 1.9 + ps) > 0.55;
        const fr = glide ? 3 : (Math.floor(t * (6.2 + hsh(k + ps) * 1.6) + k * 1.1) & 3);
        const bank = Math.sin(t * 1.4 + k) * 0.1;
        B.pushRot(bx, by, bank, sz, sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, br, bg, bb, alpha * 0.78);
      }
    }
    spriteCmd(birdTex, f, false);
  }

  const BF_PAL_SAKURA: [number, number, number][] = [[1.0, 0.76, 0.86], [1.0, 0.97, 0.92], [0.68, 0.86, 1.0], [1.0, 0.86, 0.66]];
  const BF_PAL_STD: [number, number, number][] = [[1.0, 0.64, 0.22], [0.46, 0.80, 1.0], [1.0, 0.96, 0.82], [0.98, 0.90, 0.40]];

  // colorful daytime butterflies fluttering near meadow flowers
  function emitButterflies(tod: TOD, wx: WeatherState, t: number, p: number) {
    if (!wildlifeEnabled || isWinterLike(season) || season === 'halloween') return;
    const vis = sstep(0.22, 0.45, tod.day) * (1 - sstep(0.05, 0.2, wx.rain)) * (1 - wx.storm) * (1 - sstep(1.15, 1.45, wx.windScale)) * (1 - sstep(0.65, 0.92, wx.overcast));
    if (vis < 0.02) return;
    const PAL = curFlowerMode === 'sakura' ? BF_PAL_SAKURA : BF_PAL_STD;
    const f = B.n;
    for (const bf of butterflies) {
      const par = parY(bf.y);
      const ax = t * bf.f1 + bf.ph, ay = t * bf.f2 + bf.ph * 1.3;
      const x = bf.x + Math.sin(ax) * bf.rx + Math.sin(ax * 2.1) * 14 + wind(bf.x, t) * 14 - PAN * par * p;
      const y = bf.y + Math.sin(ay) * bf.ry + Math.cos(ay * 1.7) * 7;
      if (x < -40 || x > W + 40) continue;
      const vx = Math.cos(ax) * bf.rx * bf.f1;
      const tilt = clamp(vx / 90, -0.35, 0.35);
      const fr = Math.floor(t * bf.flap + bf.fph) & 3;
      const col = PAL[bf.colIdx];
      B.pushRot(x, y, tilt, bf.sz, bf.sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, col[0], col[1], col[2], vis * 0.92);
    }
    spriteCmd(butterflyTex, f, false);
  }

  // floating dandelion / pollen seeds carried on the breeze
  function emitDandelionSeeds(tod: TOD, wx: WeatherState, t: number, p: number) {
    if (!wildlifeEnabled || isWinterLike(season)) return;
    const vis = sstep(0.15, 0.4, tod.day) * (1 - sstep(0.05, 0.22, wx.rain)) * (1 - wx.storm);
    if (vis < 0.02) return;
    const f = B.n;
    const spanX = W + 180, spanY = H - HOR + 40;
    const wCarry = 0.45 + 0.55 * wx.windScale;
    for (const sd of dandelionSeeds) {
      let x = sd.x + sd.vx * windTravel * wCarry + gustTravel * 22 + Math.sin(t * sd.f1 + sd.ph) * 18 - PAN * sd.par * p;
      let y = sd.y + sd.vy * t + Math.sin(t * sd.f1 * 1.3 + sd.ph) * sd.amp;
      x = ((x + 90) % spanX + spanX) % spanX - 90;
      y = HOR + (((y - HOR) % spanY + spanY) % spanY);
      const rot = 0.22 * wind(x, t) + 0.18 * Math.sin(t * 1.8 + sd.ph);
      const al = vis * (0.48 + 0.36 * (0.5 + 0.5 * Math.sin(t * 1.5 + sd.ph)));
      B.pushRot(x, y, rot, sd.sz, sd.sz, 0, 0, 1, 1, 1.0, 0.98, 0.92, al);
    }
    spriteCmd(seedPuffTex, f, false);
  }

  // rustic trail lantern along the dirt path bend (lights up warmly at dusk & night)
  function emitLantern(tod: TOD, t: number, p: number) {
    const ly = 796;
    const lx = pathX(ly) - pathHW(ly) - 24 - PAN * parY(ly) * p;
    if (lx < -120 || lx > W + 120) return;
    const szW = 54, szH = 81;
    const cy = ly - szH * 0.46;
    const nightK = clamp(1 - tod.day * 0.88, 0, 1);
    const flick = 0.90 + 0.10 * Math.sin(t * 6.4 + 1.2) * Math.cos(t * 10.7 + 0.4);

    const fs = B.n;
    B.pushRot(lx + 4, ly + 2, 0, 44, 15, 0, 0, 1, 1, 1, 1, 1, 0.42);
    spriteCmd(shadowT, fs, false);

    if (nightK > 0.04) {
      B.em = 1;
      const fg = B.n;
      B.pushRot(lx, ly + 3, 0, 96, 34, 0, 0, 1, 1, 1.0, 0.66, 0.22, 0.32 * nightK * flick);
      spriteCmd(moteTex, fg, true);
      B.em = 0;
    }

    const fb = B.n;
    B.pushRot(lx, cy, 0, szW, szH, 0, 0, 1, 1, 1, 1, 1, 1);
    spriteCmd(lanternTex, fb, false);

    if (nightK > 0.04) {
      B.em = 1;
      const fw = B.n;
      B.pushRot(lx, cy, 0, szW, szH, 0, 0, 1, 1, 1.0, 0.95, 0.84, (0.35 + 0.65 * nightK) * flick);
      spriteCmd(lanternGlowTex, fw, true);
      const fh = B.n;
      B.pushRot(lx, cy - szH * 0.21, 0, 84, 84, 0, 0, 1, 1, 1.0, 0.68, 0.24, 0.28 * nightK * flick);
      spriteCmd(moteTex, fh, true);
      B.em = 0;
    }
  }

  let prevT: number | null = null;
  let windTravel = 0, boostTravel = 0, gustTravel = 0, rainSlopeTravel = 0;

  const FOG_LAYERS = [
    {tex: fogTexA, y: HOR - 135, h: 175, par: 0.09, spd: 8, wMul: 0.14, alpha: 0.24},
    {tex: fogTexB, y: HOR - 85, h: 205, par: 0.24, spd: 13, wMul: 0.26, alpha: 0.30},
    {tex: fogTexA, y: HOR - 45, h: 230, par: 0.42, spd: 18, wMul: 0.40, alpha: 0.26},
    {tex: fogTexB, y: HOR + 55, h: 290, par: 0.80, spd: 28, wMul: 0.68, alpha: 0.16},
  ];
  function emitFog(fog: number, fogCol: [number, number, number], p: number, layer: 0 | 1 | 2 | 3) {
    const cfg = FOG_LAYERS[layer];
    const a = clamp(fog * cfg.alpha, 0, 0.92);
    if (a < 0.004) return;
    B.em = 1;
    const f = B.n;
    const tileW = W;
    const shift = windTravel * cfg.spd + gustTravel * 24 * cfg.wMul - PAN * cfg.par * p;
    const ox = ((shift % tileW) + tileW) % tileW - tileW;
    B.pushRect(ox, cfg.y, tileW, cfg.h, 0, 0, 1, 1, fogCol[0], fogCol[1], fogCol[2], a);
    B.pushRect(ox + tileW, cfg.y, tileW, cfg.h, 0, 0, 1, 1, fogCol[0], fogCol[1], fogCol[2], a);
    spriteCmd(cfg.tex, f, false);
    B.em = 0;
  }

  function emitLightning(wx: WeatherState) {
    if (wx.cloudFlash > 0.005) {
      B.em = 1;
      const f = B.n;
      B.pushRot(wx.boltX, HOR * 0.28, 0, 1300, 850, 0, 0, 1, 1, 0.62, 0.78, 1, wx.cloudFlash * 0.42);
      B.pushRot(wx.boltX, HOR * 0.22, 0, 650, 450, 0, 0, 1, 1, 0.8, 0.9, 1, wx.cloudFlash * 0.32);
      spriteCmd(moteTex, f, true);
      B.em = 0;
    }
    if (wx.boltA > 0.01) {
      const boltTex = getBoltTex(wx.boltSeed);
      B.em = 1;
      const f = B.n;
      const bh = HOR + 40;
      const bw = 512 * (bh / 720);
      B.pushRect(wx.boltX - bw * 0.5, -20, bw, bh, 0, 0, 1, 1, 1, 1, 1, Math.min(1, wx.boltA * 1.15));
      spriteCmd(boltTex, f, true);
      B.em = 0;
    }
  }

  const santaPasses: number[] = [];
  function emitSantaSleigh(tod: TOD, ov: number, t: number, p: number) {
    if (season !== 'christmas' || !christmasTex) return;
    const SL = 42;
    santaPasses.length = 0;
    if (forceSanta) {
      santaPasses.push(((t / 18) + 0.42) % 1, 7, 1, 165, -24, 0.33);
    } else {
      const s0 = Math.floor(t / SL);
      for (let s = s0 - 1; s <= s0; s++) {
        if (hsh(s * 2.31 + 11) >= 0.52) continue;
        const st = s * SL + hsh(s * 3.77 + 5) * 18;
        const dur = 14 + hsh(s * 5.13 + 7) * 5;
        const u = (t - st) / dur;
        if (u < 0 || u > 1) continue;
        const dir = hsh(s * 7.19 + 2) < 0.5 ? 1 : -1;
        const yBase = 115 + hsh(s * 9.41 + 3) * 145;
        const tiltSpan = (hsh(s * 11.3 + 4) - 0.5) * 70;
        const scale = 0.28 + hsh(s * 13.7 + 1) * 0.08;
        santaPasses.push(u, s, dir, yBase, tiltSpan, scale);
      }
    }
    if (!santaPasses.length) return;

    const ovFade = 1 - ov * 0.35;
    B.em = 1;
    for (let pi = 0; pi < santaPasses.length; pi += 6) {
      const pu = santaPasses[pi], ps = santaPasses[pi + 1], pdir = santaPasses[pi + 2];
      const pyBase = santaPasses[pi + 3], ptiltSpan = santaPasses[pi + 4], pscale = santaPasses[pi + 5];
      const x0 = pdir > 0 ? -220 : W + 220, x1 = pdir > 0 ? W + 220 : -220;
      const pxShift = -PAN * 0.045 * p;
      const cx = x0 + (x1 - x0) * pu + pxShift;
      const cy = pyBase - 34 * Math.sin(Math.PI * pu) + ptiltSpan * (pu - 0.5) + 2.6 * Math.sin(t * 4.6 + ps * 2.1 + pu * 4);
      const dydu = -34 * Math.PI * Math.cos(Math.PI * pu) + ptiltSpan;
      const ang = Math.atan2(dydu, Math.abs(x1 - x0)) * pdir;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      const w = 512 * pscale, h = 128 * pscale;
      const edgeA = sstep(0, 0.06, pu) * (1 - sstep(0.94, 1, pu));
      const vis = edgeA * ovFade;
      if (vis < 0.01) continue;

      // 1. golden stardust trail behind the sleigh runners
      const glowK = 0.28 + 0.72 * (1 - tod.day * 0.78);
      const ft = B.n;
      const rxOff = -0.38 * w * pdir, ryOff = 0.22 * h;
      for (let k = 0; k < 26; k++) {
        const ut = pu - k * 0.0085;
        if (ut < 0) continue;
        const tx0 = x0 + (x1 - x0) * ut + pxShift;
        const ty0 = pyBase - 34 * Math.sin(Math.PI * ut) + ptiltSpan * (ut - 0.5) + 2.6 * Math.sin(t * 4.6 + ps * 2.1 + ut * 4);
        const sx = tx0 + cs * rxOff - sn * ryOff + (hsh(k * 3.1 + ps) - 0.5) * (6 + k * 0.65);
        const sy = ty0 + sn * rxOff + cs * ryOff + k * 0.9 + Math.sin(t * 5.2 + k * 0.7) * 2.4;
        const fade = (1 - k / 26) * (0.45 + 0.55 * Math.sin(t * 7.5 + k * 1.9) * 0.5 + 0.27);
        const sz = (10 - k * 0.24) * (pscale / 0.32);
        const warm = k % 2 === 0;
        B.pushRot(sx, sy, 0, sz, sz, 0, 0, 1, 1, 1.0, warm ? 0.88 : 0.96, warm ? 0.50 : 0.84, fade * glowK * vis * 0.72);
      }
      spriteCmd(moteTex, ft, true);

      // 2. subtle moonlit halo behind the sleigh so the dark silhouette stands out at night
      const nightA = 1 - tod.day * 0.85;
      if (nightA > 0.05) {
        const fb = B.n;
        B.pushRot(cx, cy, ang, w * 1.3, h * 2.2, 0, 0, 1, 1, 0.78, 0.88, 1.0, 0.14 * nightA * vis);
        spriteCmd(moteTex, fb, true);
      }

      // 3. sleigh + reindeer team silhouette
      const fs = B.n;
      const sr = mix(0.22, 0.06, tod.night), sgCol = mix(0.32, 0.09, tod.night), sb = mix(0.46, 0.16, tod.night);
      const sa = mix(0.74, 0.94, tod.night) * vis;
      const u0 = pdir > 0 ? 0 : 1, u1 = pdir > 0 ? 1 : 0;
      B.pushRot(cx, cy, ang, w, h, u0, 0, u1, 1, sr, sgCol, sb, sa);
      spriteCmd(christmasTex.sleighTex, fs, false);

      // 4. sleigh warm lantern + Rudolph's glowing red nose
      const fl = B.n;
      const lxLocal = -0.223 * w * pdir, lyLocal = -0.031 * h;
      const lx = cx + cs * lxLocal - sn * lyLocal, ly = cy + sn * lxLocal + cs * lyLocal;
      const rxLocal = 0.4251 * w * pdir, ryLocal = -0.1758 * h;
      const rx = cx + cs * rxLocal - sn * ryLocal, ry = cy + sn * rxLocal + cs * ryLocal;
      const rudPulse = 0.82 + 0.18 * Math.sin(t * 6.5 + ps);
      const scK = pscale / 0.32;
      B.pushRot(lx, ly, 0, 16 * scK, 16 * scK, 0, 0, 1, 1, 1.0, 0.82, 0.42, 0.42 * glowK * vis);
      B.pushRot(lx, ly, 0, 5 * scK, 5 * scK, 0, 0, 1, 1, 1.0, 0.95, 0.78, 0.88 * glowK * vis);
      B.pushRot(rx, ry, 0, 20 * scK, 20 * scK, 0, 0, 1, 1, 1.0, 0.16, 0.14, 0.68 * glowK * rudPulse * vis);
      B.pushRot(rx, ry, 0, 6.5 * scK, 6.5 * scK, 0, 0, 1, 1, 1.0, 0.48, 0.40, 0.98 * rudPulse * vis);
      spriteCmd(moteTex, fl, true);
    }
    B.em = 0;
  }

  type RGB3 = [number, number, number];
  const FW_PALS: [RGB3, RGB3][] = [
    [[1.0, 0.90, 0.50], [1.0, 0.56, 0.16]], // champagne gold -> amber
    [[0.95, 0.98, 1.0], [0.52, 0.78, 1.0]], // pearl silver -> ice blue
    [[1.0, 0.72, 0.80], [1.0, 0.88, 0.56]], // rose gold -> champagne
    [[0.44, 1.0, 0.70], [1.0, 0.86, 0.42]], // emerald mint -> gold
    [[0.82, 0.58, 1.0], [0.96, 0.94, 1.0]], // lavender violet -> pearl
    [[1.0, 0.46, 0.38], [1.0, 0.84, 0.42]], // ruby coral -> gold
  ];
  const fwMotes: number[] = [];
  const fwStreaks: number[] = [];
  const fwStars: number[] = [];
  const fwGlints: number[] = [];

  function emitFireworks(tod: TOD, ov: number, wx: WeatherState, t: number, p: number) {
    if (season !== 'newyear' && !forceFireworks) return;
    const vis = (forceFireworks ? 1 : sstep(4.5, -2.5, tod.el)) * (1 - ov * 0.45);
    if (vis < 0.01) return;

    const finale = forceFinale || isNewYearMidnightWindow();
    const SL = finale ? 2.4 : 3.6;
    const s0 = Math.floor(t / SL);
    fwMotes.length = 0;
    fwStreaks.length = 0;
    fwStars.length = 0;
    fwGlints.length = 0;
    const skyShift = -PAN * 0.05 * p;
    const windCarry = 16 * wx.windScale;

    for (let s = s0 - 2; s <= s0; s++) {
      if (!finale && hsh(s * 1.79 + 2.3) < 0.14) continue;
      const nShells = finale
        ? (hsh(s * 3.13 + 1.1) < 0.45 ? 3 : 2)
        : (hsh(s * 3.13 + 1.1) < 0.42 ? 2 : 1);

      for (let j = 0; j < nShells; j++) {
        const id = s * 13 + j * 7;
        const st = s * SL + j * (finale ? 0.55 : 0.95) + hsh(id * 2.41 + 0.7) * (SL * 0.42);
        const kindRaw = hsh(id * 5.17 + 3.1);
        const kind = finale && kindRaw > 0.62 ? 2
          : kindRaw < 0.28 ? 0
          : kindRaw < 0.50 ? 1
          : kindRaw < 0.70 ? 2
          : kindRaw < 0.85 ? 3
          : 4;
        const riseDur = 0.85 + hsh(id * 6.31 + 1.9) * 0.38;
        const burstDur = (kind === 2 ? 3.2 : 2.3) + hsh(id * 7.73 + 4.1) * 0.65;
        const age = t - st;
        if (age < 0 || age > riseDur + burstDur) continue;

        const zone = hsh(id * 9.13 + 2.7);
        const xStart = zone < 0.32
          ? 160 + hsh(id * 11.7 + 1) * 310
          : zone < 0.88
            ? 960 + hsh(id * 11.7 + 1) * 800
            : 560 + hsh(id * 11.7 + 1) * 340;
        const dxLaunch = (hsh(id * 13.1 + 5) - 0.5) * 90;
        const bx = xStart + dxLaunch;
        const by = zone >= 0.88
          ? 90 + hsh(id * 15.3 + 2) * 85
          : 110 + hsh(id * 15.3 + 2) * 180;
        const palIdx = kind === 2 ? 0 : Math.floor(hsh(id * 17.9 + 6) * FW_PALS.length);
        const [c0, c1] = FW_PALS[palIdx];

        if (age < riseDur) {
          const u = age / riseDur;
          const arcBias = (hsh(id * 19.3 + 8) - 0.5) * 28;
          const e = 1 - Math.pow(1 - u, 2.15);
          const rx = xStart + dxLaunch * u + Math.sin(u * Math.PI) * arcBias + skyShift;
          const ry = (HOR + 18) + (by - (HOR + 18)) * e;
          const fadeIn = sstep(0, 0.08, u);
          const ha = fadeIn * vis;
          fwMotes.push(rx, ry, 30, 30, c0[0], c0[1], c0[2], 0.42 * ha);
          fwStars.push(rx, ry, 9.5, 1.0, 0.97, 0.88, 0.95 * ha);
          for (let k = 1; k <= 12; k++) {
            const ut = u - k * 0.022;
            if (ut <= 0) continue;
            const et = 1 - Math.pow(1 - ut, 2.15);
            const tx = xStart + dxLaunch * ut + Math.sin(ut * Math.PI) * arcBias + skyShift;
            const ty = (HOR + 18) + (by - (HOR + 18)) * et;
            const jx = (hsh(k * 4.7 + id) - 0.5) * (2 + k * 0.7);
            const jy = k * 1.1;
            const ta = (1 - k / 13) * fadeIn * vis * 0.78;
            fwStars.push(tx + jx, ty + jy, Math.max(2.2, 6.2 - k * 0.34), 1.0, 0.86, 0.52, ta);
          }
          continue;
        }

        const bAge = age - riseDur;
        const bu = clamp(bAge / burstDur);
        const burstX = bx + skyShift;
        const scale = (0.85 + hsh(id * 21.1 + 3) * 0.38) * (kind === 2 ? 1.12 : 1.0);
        const flashEnv = Math.exp(-bAge * 5.6) * sstep(0, 0.025, bAge);
        if (flashEnv > 0.008) {
          fwMotes.push(burstX, by, 720 * scale, 720 * scale, c0[0], c0[1], c0[2], 0.16 * flashEnv * vis);
          fwMotes.push(burstX, by, 230 * scale, 230 * scale, 1.0, 0.98, 0.90, 0.65 * flashEnv * vis);
        }

        const drag = kind === 2 ? 1.32 : 1.68;
        const grav = kind === 2 ? 156 : 94;
        const dtTrail = kind === 2 ? 0.135 : 0.095;
        const baseV = (kind === 2 ? 250 : 285) * scale;
        const count = kind === 0 ? 54 : kind === 1 ? 60 : kind === 2 ? 50 : kind === 3 ? 48 : 46;
        const tiltA = (hsh(id * 23.7 + 4) - 0.5) * 0.9;
        const tiltB = 0.36 + hsh(id * 25.1 + 9) * 0.38;
        const goldenAngle = 2.3999632;
        const df = (1 - Math.exp(-drag * bAge)) / drag;
        const tauPrev = Math.max(0, bAge - dtTrail);
        const dfPrev = (1 - Math.exp(-drag * tauPrev)) / drag;
        const windDx = windCarry * bAge * bAge * 0.45, gravDy = 0.5 * grav * bAge * bAge;
        const windDxPrev = windCarry * tauPrev * tauPrev * 0.45, gravDyPrev = 0.5 * grav * tauPrev * tauPrev;

        for (let k = 0; k < count; k++) {
          const sh = id * 101 + k * 3.7;
          let dirX = 0, dirY = 0, dirZ = 0, spdMul = 1;
          let col0 = c0, col1 = c1;

          if (kind === 1 && k >= 40) {
            const kk = k - 40;
            const ang = (kk / 20) * Math.PI * 2 + hsh(sh) * 0.22;
            dirX = Math.cos(ang);
            dirY = Math.sin(ang);
            dirZ = (hsh(sh + 1) - 0.5) * 0.3;
            spdMul = 0.54 + hsh(sh + 2) * 0.10;
            col0 = c1; col1 = c0;
          } else if (kind === 3 && k < 34) {
            const ang = (k / 34) * Math.PI * 2 + hsh(sh) * 0.08;
            const rx = Math.cos(ang), ry = Math.sin(ang) * tiltB;
            dirX = rx * Math.cos(tiltA) - ry * Math.sin(tiltA);
            dirY = rx * Math.sin(tiltA) + ry * Math.cos(tiltA);
            dirZ = Math.sin(ang) * 0.25;
            spdMul = 0.94 + hsh(sh + 2) * 0.10;
          } else if (kind === 3) {
            const kk = k - 34;
            const z = 1 - (2 * kk + 1) / 14;
            const rad = Math.sqrt(Math.max(0, 1 - z * z));
            const th = kk * goldenAngle + hsh(sh) * 0.4;
            dirX = Math.cos(th) * rad;
            dirY = Math.sin(th) * rad;
            dirZ = z;
            spdMul = 0.42 + hsh(sh + 2) * 0.16;
            col0 = c1; col1 = c0;
          } else {
            const z = 1 - (2 * k + 1) / count;
            const rad = Math.sqrt(Math.max(0, 1 - z * z));
            const th = k * goldenAngle + (hsh(sh) - 0.5) * 0.35;
            dirX = Math.cos(th) * rad;
            dirY = Math.sin(th) * rad;
            dirZ = z;
            spdMul = (kind === 2 ? 0.72 : 0.84) + hsh(sh + 2) * 0.26;
          }

          const depthScale = 1 + 0.16 * dirZ;
          const vx = dirX * baseV * spdMul * depthScale;
          const vy = dirY * baseV * spdMul * depthScale;
          const sx = burstX + vx * df + windDx, sy = by + vy * df + gravDy;
          if (sx < -80 || sx > W + 80 || sy > HOR + 25) continue;

          const sx0 = burstX + vx * dfPrev + windDxPrev, sy0 = by + vy * dfPrev + gravDyPrev;
          const fade = Math.pow(1 - bu, kind === 2 ? 1.15 : 1.45) * sstep(0, 0.04, bu);
          const twinkle = (kind === 4 || bu > 0.55)
            ? (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (14 + hsh(sh + 5) * 14) + sh), 1.6))
            : 1;
          const horizonFade = sstep(HOR + 20, HOR - 50, sy);
          const al = fade * twinkle * horizonFade * vis;
          if (al < 0.015) continue;

          const colMix = sstep(0.18, 0.82, bu);
          const cr = mix(col0[0], col1[0], colMix);
          const cg = mix(col0[1], col1[1], colMix);
          const cb = mix(col0[2], col1[2], colMix);

          const dx = sx - sx0, dy = sy - sy0;
          const tLen = Math.hypot(dx, dy);
          if (tLen > 1.5) {
            fwStreaks.push(
              (sx + sx0) * 0.5, (sy + sy0) * 0.5, Math.atan2(dy, dx),
              Math.max(5, tLen * 1.18), (kind === 2 ? 4.2 : 3.2) * depthScale,
              cr, cg, cb, al * (kind === 2 ? 0.85 : 0.72),
            );
          }

          const headSz = (kind === 2 ? 5.2 : 6.4) * depthScale * (1 - 0.3 * bu);
          fwStars.push(sx, sy, headSz, mix(1.0, cr, 0.35), mix(1.0, cg, 0.35), mix(1.0, cb, 0.35), al);
          if (kind === 4 && bu > 0.15) {
            fwGlints.push(sx, sy, headSz * 3.1, cr, cg, cb, al * 0.75);
          } else if (k % 3 === 0) {
            fwMotes.push(sx, sy, headSz * 3.2, headSz * 3.2, cr, cg, cb, al * 0.24);
          }
        }
      }
    }

    if (!fwMotes.length && !fwStreaks.length && !fwStars.length && !fwGlints.length) return;
    B.em = 1;
    if (fwMotes.length) {
      const f = B.n;
      for (let i = 0; i < fwMotes.length; i += 8) B.pushRot(fwMotes[i], fwMotes[i + 1], 0, fwMotes[i + 2], fwMotes[i + 3], 0, 0, 1, 1, fwMotes[i + 4], fwMotes[i + 5], fwMotes[i + 6], fwMotes[i + 7]);
      spriteCmd(moteTex, f, true);
    }
    if (fwStreaks.length) {
      const f = B.n;
      for (let i = 0; i < fwStreaks.length; i += 9) B.pushRot(fwStreaks[i], fwStreaks[i + 1], fwStreaks[i + 2], fwStreaks[i + 3], fwStreaks[i + 4], 0, 0, 1, 1, fwStreaks[i + 5], fwStreaks[i + 6], fwStreaks[i + 7], fwStreaks[i + 8]);
      spriteCmd(streakTex, f, true);
    }
    if (fwStars.length) {
      const f = B.n;
      for (let i = 0; i < fwStars.length; i += 7) B.pushRot(fwStars[i], fwStars[i + 1], 0, fwStars[i + 2], fwStars[i + 2], 0, 0, 1, 1, fwStars[i + 3], fwStars[i + 4], fwStars[i + 5], fwStars[i + 6]);
      spriteCmd(starPointTex, f, true);
    }
    if (fwGlints.length) {
      const f = B.n;
      for (let i = 0; i < fwGlints.length; i += 7) B.pushRot(fwGlints[i], fwGlints[i + 1], 0, fwGlints[i + 2], fwGlints[i + 2], 0, 0, 1, 1, fwGlints[i + 3], fwGlints[i + 4], fwGlints[i + 5], fwGlints[i + 6]);
      spriteCmd(starGlintTex, f, true);
    }
    B.em = 0;
  }

  function emitRain(wx: WeatherState, tod: TOD, t: number, p: number, depth: 0 | 1 | 2, ang: number) {
    if (wx.rain < 0.01) return;
    B.em = 1;
    const f = B.n;
    const par = depth === 0 ? 0.25 : depth === 1 ? 0.65 : 1.15;
    const lit = 0.42 + 0.58 * tod.day + 0.55 * wx.flash;
    const rCol = 0.74 * lit, gCol = 0.84 * lit, bCol = 0.96 * lit;
    const spanX = W + 600, spanY = H + 200;
    for (const d of rainDrops) {
      if (d.dep !== depth) continue;
      let x = d.x + rainSlopeTravel * d.vy - PAN * par * p;
      let y = d.y + d.vy * t;
      x = ((x + 300) % spanX + spanX) % spanX - 300;
      y = ((y + 100) % spanY + spanY) % spanY - 100;
      const len = d.len * (0.8 + 0.35 * wx.rain);
      const a = d.a * wx.rain;
      B.pushRot(x, y, ang, d.w, len, 0, 0, 1, 1, rCol, gCol, bCol, a);
    }
    spriteCmd(rainTex, f, true);
    B.em = 0;
  }

  function emitSplashes(wx: WeatherState, tod: TOD, t: number, p: number) {
    if (wx.rain < 0.05) return;
    B.em = 1;
    const f = B.n;
    const lit = 0.45 + 0.55 * tod.day + 0.5 * wx.flash;
    for (const sp of splashes) {
      const u = ((t / sp.per + sp.ph) % 1 + 1) % 1;
      if (u >= 0.45) continue;
      const v = u / 0.45;
      const px = sp.x - PAN * parY(sp.y) * p;
      if (px < -40 || px > W + 40) continue;
      const k = clamp((sp.y - HOR) / (H - HOR));
      const sc = (0.45 + 1.15 * k) * sp.s * (0.5 + 0.8 * v);
      const a = wx.rain * Math.sin(Math.PI * v) * (0.28 + 0.35 * k) * lit;
      B.pushRot(px, sp.y, 0, 28 * sc, 14 * sc, 0, 0, 1, 1, 0.85, 0.92, 1, a);
    }
    spriteCmd(splashTex, f, true);
    B.em = 0;
  }

  function emitSnow(wx: WeatherState, tod: TOD, t: number, p: number, depth: 0 | 1 | 2) {
    if (wx.snow < 0.01) return;
    B.em = 1;
    const f = B.n;
    const par = depth === 0 ? 0.22 : depth === 1 ? 0.62 : 1.15;
    const moonB = tod.moonA * tod.moonIllum;
    const nr = mix(0.36, 0.56, moonB) + wx.flash * 0.45;
    const ng = mix(0.46, 0.66, moonB) + wx.flash * 0.45;
    const nb = mix(0.66, 0.84, moonB) + wx.flash * 0.45;
    const sr = clamp(mix(0.95, nr, tod.night));
    const sg = clamp(mix(0.97, ng, tod.night));
    const sb = clamp(mix(1.0, nb, tod.night));
    const spanX = W + 120, spanY = H + 80;
    for (const fl of snowFlakes) {
      if (fl.dep !== depth) continue;
      const driftX = fl.vx * windTravel + boostTravel * 90 + Math.sin(t * fl.f1 + fl.ph) * fl.amp;
      let x = fl.x + driftX - PAN * par * p;
      let y = fl.y + fl.vy * t;
      x = ((x + 60) % spanX + spanX) % spanX - 60;
      y = ((y + 40) % spanY + spanY) % spanY - 40;
      B.pushRot(x, y, 0, fl.sz, fl.sz, 0, 0, 1, 1, sr, sg, sb, fl.a * wx.snow);
    }
    spriteCmd(snowTex, f, false);
    B.em = 0;
  }

  const effTod: TOD = {
    hour: 12, secs: 0, el: 0,
    day: 1, night: 0, warm: 0, golden: 0,
    stars: 0, fireflies: 0, meteors: 0,
    tint: [1, 1, 1], desat: 0, lift: [0, 0, 0],
    skyA: 0, skyTop: [0, 0, 0], skyMid: [0, 0, 0], skyHor: [0, 0, 0],
    sunX: 0, sunY: 0, sunA: 1, sunVis: 1, sunCol: [1, 1, 1],
    moonX: 0, moonY: 0, moonA: 0, moonPhase: 0, moonIllum: 0,
    fog: 0, fogCol: [0, 0, 0],
  };
  const _ovNightTop: RGB3 = [0, 0, 0], _ovNightMid: RGB3 = [0, 0, 0], _ovNightHor: RGB3 = [0, 0, 0];
  const _ovDayTop: RGB3 = [0, 0, 0], _ovDayMid: RGB3 = [0, 0, 0], _ovDayHor: RGB3 = [0, 0, 0];
  const _skyOvTop: RGB3 = [0, 0, 0], _skyOvMid: RGB3 = [0, 0, 0], _skyOvHor: RGB3 = [0, 0, 0];
  const _ovFogDay: RGB3 = [0, 0, 0], _ovFogCol: RGB3 = [0, 0, 0], _ovCol: RGB3 = [0, 0, 0];
  const _cOvBaseTop: RGB3 = [0.22, 0.27, 0.34], _cOvBaseMid: RGB3 = [0.36, 0.42, 0.49], _cOvBaseHor: RGB3 = [0.50, 0.56, 0.62];
  const _cOvSnowTop: RGB3 = [0.38, 0.44, 0.52], _cOvSnowMid: RGB3 = [0.52, 0.57, 0.64], _cOvSnowHor: RGB3 = [0.64, 0.69, 0.75];
  const _cOvDarkTop: RGB3 = [0.12, 0.15, 0.22], _cOvDarkMid: RGB3 = [0.22, 0.26, 0.34], _cOvDarkHor: RGB3 = [0.32, 0.37, 0.45];
  const _cFogDayA: RGB3 = [0.46, 0.52, 0.58], _cFogDayB: RGB3 = [0.24, 0.30, 0.38], _cFogNight: RGB3 = [0.10, 0.15, 0.25];
  const _cCloudDay: RGB3 = [0.52, 0.57, 0.64], _cCloudNight: RGB3 = [0, 0, 0];

  function render(t: number) {
    const baseTod = timeOfDay();
    const wx = weatherAt(t, baseTod, season);

    const ov = wx.overcast;
    const skyOv = wx.kind === 'fog' ? ov * 0.35 : ov;
    const moonSkyGlow = baseTod.moonA * baseTod.moonIllum * baseTod.night;
    _ovNightTop[0] = 0.07 + 0.03 * moonSkyGlow; _ovNightTop[1] = 0.11 + 0.04 * moonSkyGlow; _ovNightTop[2] = 0.20 + 0.06 * moonSkyGlow;
    _ovNightMid[0] = 0.11 + 0.04 * moonSkyGlow; _ovNightMid[1] = 0.16 + 0.05 * moonSkyGlow; _ovNightMid[2] = 0.27 + 0.08 * moonSkyGlow;
    _ovNightHor[0] = 0.16 + 0.05 * moonSkyGlow; _ovNightHor[1] = 0.22 + 0.06 * moonSkyGlow; _ovNightHor[2] = 0.35 + 0.09 * moonSkyGlow;
    const stMix = Math.max(wx.storm, wx.snow);
    const snowing = wx.snow > 0.3;
    mix3Into(_ovDayTop, _cOvBaseTop, snowing ? _cOvSnowTop : _cOvDarkTop, stMix);
    mix3Into(_ovDayMid, _cOvBaseMid, snowing ? _cOvSnowMid : _cOvDarkMid, stMix);
    mix3Into(_ovDayHor, _cOvBaseHor, snowing ? _cOvSnowHor : _cOvDarkHor, stMix);

    mix3Into(_skyOvTop, _ovDayTop, _ovNightTop, baseTod.night);
    mix3Into(_skyOvMid, _ovDayMid, _ovNightMid, baseTod.night);
    mix3Into(_skyOvHor, _ovDayHor, _ovNightHor, baseTod.night);

    const tintMul = 1 - ov * 0.32 * (1 - baseTod.night * 0.72);
    effTod.tint[0] = baseTod.tint[0] * tintMul;
    effTod.tint[1] = baseTod.tint[1] * tintMul;
    effTod.tint[2] = baseTod.tint[2] * tintMul;

    const effFog = hasFogOverride() ? baseTod.fog : clamp(Math.max(baseTod.fog, wx.fogBoost) + wx.fogBoost * 0.18, 0, 1);
    mix3Into(_ovFogDay, _cFogDayA, _cFogDayB, wx.storm);
    mix3Into(_ovFogCol, _ovFogDay, _cFogNight, baseTod.night);
    mix3Into(effTod.fogCol, baseTod.fogCol, _ovFogCol, ov * 0.72);
    effTod.fogCol[0] = clamp(effTod.fogCol[0] + wx.flash * 0.06);
    effTod.fogCol[1] = clamp(effTod.fogCol[1] + wx.flash * 0.08);
    effTod.fogCol[2] = clamp(effTod.fogCol[2] + wx.flash * 0.12);

    effTod.hour = baseTod.hour;
    effTod.secs = baseTod.secs;
    effTod.el = baseTod.el;
    effTod.day = baseTod.day;
    effTod.night = baseTod.night;
    effTod.warm = baseTod.warm;
    effTod.golden = baseTod.golden * (1 - ov * 0.85);
    effTod.desat = Math.max(baseTod.desat, ov * 0.45);
    effTod.lift[0] = baseTod.lift[0]; effTod.lift[1] = baseTod.lift[1]; effTod.lift[2] = baseTod.lift[2];
    effTod.skyA = Math.max(baseTod.skyA, ov * 0.94);
    mix3Into(effTod.skyTop, baseTod.skyTop, _skyOvTop, ov * 0.85);
    mix3Into(effTod.skyMid, baseTod.skyMid, _skyOvMid, ov * 0.85);
    mix3Into(effTod.skyHor, baseTod.skyHor, _skyOvHor, ov * 0.85);
    effTod.sunX = baseTod.sunX;
    effTod.sunY = baseTod.sunY;
    effTod.sunA = baseTod.sunA * (1 - ov);
    effTod.sunVis = baseTod.sunVis * (1 - ov);
    effTod.sunCol[0] = baseTod.sunCol[0]; effTod.sunCol[1] = baseTod.sunCol[1]; effTod.sunCol[2] = baseTod.sunCol[2];
    effTod.stars = baseTod.stars * clamp(Math.pow(1 - skyOv * 0.88, 0.7), 0, 1);
    effTod.meteors = baseTod.meteors * (1 - skyOv);
    effTod.moonX = baseTod.moonX;
    effTod.moonY = baseTod.moonY;
    effTod.moonA = baseTod.moonA * (1 - skyOv * 0.58);
    effTod.moonPhase = baseTod.moonPhase;
    effTod.moonIllum = baseTod.moonIllum;
    effTod.fireflies = baseTod.fireflies * (1 - wx.rain);
    effTod.fog = effFog;
    const tod = effTod;

    const cam = camera(t);
    const p = cam.p, z = cam.z, tm = modT(t);
    const rainAng = -(0.06 + 0.24 * wx.windBoost + 0.09 * Math.max(0, wind(W * 0.5, t) * wx.windScale - 0.25));
    const rainSlope = -Math.tan(rainAng);
    if (prevT === null || t < prevT || t - prevT >= 1.0) {
      windTravel = t * wx.windScale;
      boostTravel = t * wx.windBoost;
      gustTravel = windInt(t) * wx.windScale;
      rainSlopeTravel = t * rainSlope;
      if (wx.rain > 0.25) rainMemory = Math.max(rainMemory, wx.rain);
    } else {
      const dt = t - prevT;
      windTravel += dt * wx.windScale;
      boostTravel += dt * wx.windBoost;
      gustTravel += (windInt(t) - windInt(prevT)) * wx.windScale;
      rainSlopeTravel += dt * rainSlope;
      if (wx.rain > 0.25) rainMemory = Math.min(1, rainMemory + dt * 0.6);
      else rainMemory *= Math.exp(-dt / 75);
    }
    prevT = t;

    const skyX = -PAN * 0.03 * p;
    const sunX = (tod.sunX + skyX - W * 0.5) * z + W * 0.5;
    const sunY = (tod.sunY - H * 0.62) * z + H * 0.62;
    const hasBand = calcBandAt(t);
    setGlobals(t, p, z, hasBand ? bandCxOut : 0, hasBand ? bandAOut * tod.day * (1 - ov * 0.85) : 0, sunX, sunY, tod, wx);

    B.n = 0;
    cmdLen = 0;
    const shadowK = (0.3 + 0.7 * tod.day) * (1 - ov * 0.65), rayK = sstep(-0.5, 4.5, tod.el) * (1 + 0.55 * tod.golden) * (1 - ov * 0.92);

    {
      const f = B.n;
      B.pushRect(skyX, 0, skyBareW, skyBareH, 0, 0, 1, 1, 1, 1, 1, 1);
      spriteCmd(skyBareT, f, false);
    }
    emitSky(tod, t, skyX);
    if (cirrusT) {
      const f = B.n;
      const tileW = cirrusW;
      const shift = windTravel * 6.5 - PAN * 0.025 * p;
      const ox = ((shift % tileW) + tileW) % tileW - tileW;
      const cA = (1 - 0.72 * tod.night) * (1 - ov * 0.75) * 0.85;
      if (cA > 0.01) {
        const cr = Math.min(1.06, 1 + 0.06 * tod.golden);
        const cg = 1 - 0.02 * tod.golden;
        const cb = mix(1.04, 0.84, tod.golden);
        B.pushRect(ox, 0, tileW, cirrusH, 0, 0, 1, 1, cr, cg, cb, cA);
        B.pushRect(ox + tileW, 0, tileW, cirrusH, 0, 0, 1, 1, cr, cg, cb, cA);
        spriteCmd(cirrusT, f, false);
      }
    }
    const cloudAmp = 0.55 + 0.45 * Math.min(1.6, wx.windScale);
    const drift = (34 * Math.sin(2 * Math.PI * tm / LOOP) + 10 * Math.sin(2 * Math.PI * tm / 8)) * cloudAmp;
    {
      const f = B.n;
      const cDark = (1 - 0.25 * tod.night * (1 - 0.45 * tod.moonIllum * tod.moonA)) * (1 - 0.22 * ov * (1 - tod.night * 0.4));
      const cAlpha = 1 - 0.78 * tod.night * (1 - 0.65 * ov);
      const cR = Math.min(1.06, cDark * (1 + 0.06 * tod.golden));
      const cG = cDark * (1 - 0.02 * tod.golden);
      const cB = Math.min(1, cDark * mix(1.14, 0.82, tod.golden));
      B.pushRect(-380 + drift - PAN * 0.05 * p, 0, cloudsW, cloudsH, 0, 0, 1, 1, cR, cG, cB, cAlpha);
      spriteCmd(cloudsT, f, false);
    }
    if (ov > 0.01) {
      B.em = 1;
      const f = B.n;
      const tileW = W;
      const shift = windTravel * 14 + boostTravel * 20 + gustTravel * 18 - PAN * 0.04 * p;
      const ox = ((shift % tileW) + tileW) % tileW - tileW;
      _cCloudNight[0] = 0.10 + 0.04 * moonSkyGlow; _cCloudNight[1] = 0.15 + 0.05 * moonSkyGlow; _cCloudNight[2] = 0.26 + 0.08 * moonSkyGlow;
      mix3Into(_ovCol, _cCloudDay, _cCloudNight, tod.night);
      const oa = ov * (0.58 + 0.26 * wx.storm);
      B.pushRect(ox, 0, tileW, HOR + 40, 0, 0, 1, 1, _ovCol[0], _ovCol[1], _ovCol[2], oa);
      B.pushRect(ox + tileW, 0, tileW, HOR + 40, 0, 0, 1, 1, _ovCol[0], _ovCol[1], _ovCol[2], oa);
      spriteCmd(overcastTex, f, false);
      B.em = 0;
    }
    if (tod.moonA > 0.003 && tod.moonY < HOR + 55) {
      B.em = 1;
      const f = B.n;
      const mx = tod.moonX + skyX, my = tod.moonY;
      const scA = tod.moonA * mix(0.22, 1.0, tod.night) * (0.38 + 0.62 * tod.moonIllum) * (0.22 + 0.28 * ov);
      B.pushRot(mx, my, 0, 560, 560, 0, 0, 1, 1, 0.55, 0.72, 1.0, scA * 0.34);
      B.pushRot(mx, my, 0, 230, 230, 0, 0, 1, 1, 0.84, 0.92, 1.0, scA * 0.42);
      spriteCmd(moonHaloTex, f, true);
      B.em = 0;
    }
    emitLightning(wx);
    emitFireworks(tod, ov, wx, t, p);
    emitSantaSleigh(tod, ov, t, p);
    emitBats(tod, t, p, true);
    emitBirds(tod, wx, t, p);
    {
      const rbRaw = forceRainbow
        ? 0.9
        : clamp((rainMemory - 0.14) / 0.5) * (1 - clamp(wx.rain * 3.0)) * sstep(3, 18, tod.el) * (1 - sstep(0.62, 0.9, ov)) * tod.day;
      if (rbRaw > 0.01) {
        B.em = 1;
        const f = B.n;
        const rx = W * 0.62 - PAN * 0.055 * p + (tod.sunX < W * 0.5 ? 60 : -180);
        B.pushRot(rx, HOR - 190, 0, 1280, 620, 0, 0, 1, 1, 1, 1, 1, rbRaw * 0.62);
        spriteCmd(getRainbowTex(), f, true);
        B.em = 0;
      }
    }
    drawStatic(hillsT, -PAN * 0.08 * p, hillsY);
    emitFog(tod.fog, tod.fogCol, p, 0);

    drawStatic(ridge0T, -PAN * 0.15 * p, ridgeY);
    drawStatic(ridgeBackT, -PAN * 0.15 * p, ridgeBackY);
    for (let i = 0; i < L4Trees.length; i++) emitTree(L4Trees[i], t, p, wx.windBoost, wx.windScale, tod);
    drawStatic(ridge1T, -PAN * 0.15 * p, ridgeY);

    const ground = groundT;
    {
      const first = B.n;
      for (let y = HOR - 40; y < H; y += 12) {
        const h = Math.min(13, H - y);
        B.pushRect(-PAN * parY(y + 6) * p, y, ground.w, h, 0, (y - groundY) / ground.h, 1, (y + h - groundY) / ground.h, 1, 1, 1, 1);
      }
      spriteCmd(ground, first, false);
    }

    grassCmd(G.back);
    emitFlowers(FL.back, t, p, wx);
    grassCmd(G.tuftA);
    emitFlowers(FL.tuftA, t, p, wx);
    emitFog(tod.fog, tod.fogCol, p, 1);

    emitShadowLayer(MDTrees, t, p, 0.4 * shadowK, wx.windScale, wx.windBoost);
    for (let i = 0; i < MDTrees.length; i++) emitTree(MDTrees[i], t, p, wx.windBoost, wx.windScale, tod);
    emitFog(tod.fog, tod.fogCol, p, 2);
    emitRain(wx, tod, t, p, 0, rainAng);
    emitSnow(wx, tod, t, p, 0);

    emitShadowLayer(L23Trees, t, p, 0.55 * shadowK, wx.windScale, wx.windBoost);
    emitChristmasSnowGlow(tod, t, p);
    for (let i = 0; i < L23Trees.length; i++) emitTree(L23Trees[i], t, p, wx.windBoost, wx.windScale, tod);
    emitLantern(tod, t, p);
    emitPumpkins(tod, t, p, 'L23');
    emitBats(tod, t, p, false);
    grassCmd(G.tuftB);
    emitFlowers(FL.tuftB, t, p, wx);
    grassCmd(G.tuftC);
    emitFlowers(FL.tuftC, t, p, wx);
    emitLeaves(t, p, wx.windScale);
    grassCmd(G.mid);
    emitFlowers(FL.mid, t, p, wx);
    emitShadowLayer(L2Trees, t, p, 0.58 * shadowK, wx.windScale, wx.windBoost);
    for (let i = 0; i < L2Trees.length; i++) emitTree(L2Trees[i], t, p, wx.windBoost, wx.windScale, tod);
    emitPumpkins(tod, t, p, 'L2');
    grassCmd(G.midFront);
    emitFlowers(FL.midFront, t, p, wx);
    emitFireflies(tod, t, p, false);
    emitFog(tod.fog, tod.fogCol, p, 3);
    emitRain(wx, tod, t, p, 1, rainAng);
    emitSnow(wx, tod, t, p, 1);

    if (rayK > 0.002) {
      const k = 0.5 + 0.5 * Math.sin(2 * Math.PI * tm / 12), shim = 0.84 + 0.16 * noise1(t * 1.1);
      const rx = -PAN * 0.05 * p + 6 * Math.sin(t * 0.3) + (tod.sunX - SUN.x) * 0.55;
      const ry = Math.max(0, (tod.sunY - SUN.y) * 0.55);
      const f0 = B.n;
      B.pushRect(rx, ry, raysW, raysH, 0, 0, 1, 1, tod.sunCol[0], tod.sunCol[1], tod.sunCol[2], (0.32 + 0.16 * k) * shim * rayF * rayK);
      spriteCmd(rays0T, f0, true);
      const f1 = B.n;
      B.pushRect(rx, ry, raysW, raysH, 0, 0, 1, 1, tod.sunCol[0], tod.sunCol[1], tod.sunCol[2], (0.32 + 0.16 * (1 - k)) * shim * rayF * rayK);
      spriteCmd(rays1T, f1, true);
    }

    grassCmd(G.frontA);
    emitFlowers(FL.frontA, t, p, wx);
    emitButterflies(tod, wx, t, p);

    emitShadowLayer(L1Trees, t, p, 0.6 * shadowK, wx.windScale, wx.windBoost);
    for (let i = 0; i < L1Trees.length; i++) emitTree(L1Trees[i], t, p, wx.windBoost, wx.windScale, tod);
    emitPumpkins(tod, t, p, 'L1');
    grassCmd(G.frontB);
    emitFlowers(FL.frontB, t, p, wx);
    emitSplashes(wx, tod, t, p);
    grassCmd(G.fg);
    emitFlowers(FL.fg, t, p, wx);

    emitMotes(t, p, sstep(0, 10, tod.el) * (1 - ov) * (1 - wx.rain), tod.golden);
    emitDandelionSeeds(tod, wx, t, p);
    emitFireflies(tod, t, p, true);
    emitRain(wx, tod, t, p, 2, rainAng);
    emitSnow(wx, tod, t, p, 2);

    if (B.n > instBufCap) {
      try { instBuf.destroy(); } catch { /* ignore */ }
      instBufCap = Math.ceil((B.n * 1.25) / 256) * 256;
      instBuf = device.createBuffer({size: instBufCap * 64, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST});
    }
    if (B.n > 0) {
      device.queue.writeBuffer(instBuf, 0, B.data.subarray(0, B.n * 16));
    }

    const enc = device.createCommandEncoder();
    const scenePass = enc.beginRenderPass({
      colorAttachments: [{
        view: sceneView, loadOp: 'clear', storeOp: 'store',
        clearValue: {r: 0.55, g: 0.72, b: 0.8, a: 1},
      }],
    });
    scenePass.setBindGroup(0, globalsBG);
    let curPipe: GPURenderPipeline | null = null;
    for (let ci = 0; ci < cmdLen; ci++) {
      const cmd = cmdPool[ci];
      if (cmd.type === 'sprite') {
        const pipe = cmd.add ? spriteAdd : spriteAlpha;
        if (curPipe !== pipe) { scenePass.setPipeline(pipe); curPipe = pipe; }
        scenePass.setVertexBuffer(0, instBuf);
        scenePass.setBindGroup(1, cmd.tex.bg);
        scenePass.draw(6, cmd.count, 0, cmd.first);
      } else {
        if (curPipe !== grassPipe) { scenePass.setPipeline(grassPipe); curPipe = grassPipe; }
        scenePass.setVertexBuffer(0, tplBuf);
        scenePass.setVertexBuffer(1, cmd.layer.buf);
        scenePass.setIndexBuffer(idxBuf, 'uint16');
        scenePass.drawIndexed(idxLen, cmd.layer.count, 0, 0, 0);
      }
    }
    scenePass.end();

    const bp = enc.beginRenderPass({colorAttachments: [{view: bloomAView, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    bp.setPipeline(brightPipe); bp.setBindGroup(0, globalsBG); bp.setBindGroup(1, brightBG); bp.draw(3); bp.end();

    const bhp = enc.beginRenderPass({colorAttachments: [{view: bloomBView, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    bhp.setPipeline(blurHPipe); bhp.setBindGroup(0, globalsBG); bhp.setBindGroup(1, blurHBG); bhp.draw(3); bhp.end();

    const bvp = enc.beginRenderPass({colorAttachments: [{view: bloomAView, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    bvp.setPipeline(blurVPipe); bvp.setBindGroup(0, globalsBG); bvp.setBindGroup(1, blurVBG); bvp.draw(3); bvp.end();

    const dhp = enc.beginRenderPass({colorAttachments: [{view: dofTempView, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    dhp.setPipeline(dofHPipe); dhp.setBindGroup(0, globalsBG); dhp.setBindGroup(1, dofHBG); dhp.draw(3); dhp.end();

    const dvp = enc.beginRenderPass({colorAttachments: [{view: dofView, loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    dvp.setPipeline(dofVPipe); dvp.setBindGroup(0, globalsBG); dvp.setBindGroup(1, dofVBG); dvp.draw(3); dvp.end();

    const fp = enc.beginRenderPass({colorAttachments: [{view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: {r: 0, g: 0, b: 0, a: 1}}]});
    fp.setPipeline(finalPipe); fp.setBindGroup(0, globalsBG); fp.setBindGroup(1, finalBG); fp.draw(3); fp.end();

    device.queue.submit([enc.finish()]);
  }

  (window as any).__memStats = () => {
    const cs = getStats();
    return {
      coreTexMB: +(cs.coreTexBytes / 1048576).toFixed(2),
      coreBufMB: +(cs.coreBufBytes / 1048576).toFixed(2),
      sceneTexMB: +(sceneTexBytes / 1048576).toFixed(2),
      sceneBufMB: +((sceneBufBytes + instBufCap * 64) / 1048576).toFixed(2),
      totalGpuMB: +((cs.coreTexBytes + cs.coreBufBytes + sceneTexBytes + sceneBufBytes + instBufCap * 64) / 1048576).toFixed(2),
      atlasPages: atlasPageCount,
      atlasMB: +(atlasBytes / 1048576).toFixed(2),
      instBufCap,
      lastInstances: B.n,
    };
  };

  return {
    render,
    ready: () => device.queue.onSubmittedWorkDone(),
    setBloom: (v: number) => { bloomF = clamp(v, 0, 1); },
    setFlowerColors: applyFlowerColors,
    setWildlife: (enabled: boolean) => { wildlifeEnabled = Boolean(enabled); },
    destroy: (keepCore = false) => {
      try { instBuf.destroy(); } catch { /* ignore */ }
      for (const tex of sceneTextures) { try { tex.destroy(); } catch { /* ignore */ } }
      for (const buf of sceneBuffers) { try { buf.destroy(); } catch { /* ignore */ } }
      sceneTextures.length = 0;
      sceneBuffers.length = 0;
      if (!keepCore) {
        for (const tex of coreTextures) { try { tex.destroy(); } catch { /* ignore */ } }
        for (const buf of coreBuffers) { try { buf.destroy(); } catch { /* ignore */ } }
        coreTextures.length = 0;
        coreBuffers.length = 0;
        try { device.destroy(); } catch { /* ignore */ }
      }
    },
  };
}
