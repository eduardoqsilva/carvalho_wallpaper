// A windy hillside with one old oak and a dirt path, endless live wallpaper (1920 x 1080).
// Built on the anime scene engine: the hero oak, hazy conifer ridge, clouds, meadow grass and the dust path all
// follow the same 24 s looping wind. Every frame is a pure function of t (the driver feeds a continuous clock).
import {W, H, HOR, LOOP, wind, windInt, noise1, ripple, rippleEnv} from './wind';
import {plant, drawTree, clearBases, clearBasesByRes, clearFlatBasesByRes, getFlatBase, HTree, HPiece, Look, REF} from './trees';
import {makeBlades, drawBlades, Blade, rng} from './grass';
import {cloudDeck, cirrusDeck} from './clouds';
import {attachHero} from './hero';
import {releaseCanvas, Species} from '../tree/paintTree2';
import {SPECIES} from '../tree/species';
import {isAutumnLike, isWinterLike, Season} from './sky';

type C2 = CanvasRenderingContext2D;
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sstep = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const modT = (t: number) => ((t % LOOP) + LOOP) % LOOP;

export const PAN = 260;
export const SUN = {x: 330, y: 150};

let cameraMotionEnabled = false;
let mouseParallaxEnabled = true;
let mouseTargetX = 0;
let mouseTargetY = 0;
let mouseSmoothX = 0;
let mouseSmoothY = 0;
let lastCamPerf = 0;

export function setCameraMotion(enabled: boolean) {
  cameraMotionEnabled = Boolean(enabled);
}

export function setMouseParallax(enabled: boolean) {
  mouseParallaxEnabled = Boolean(enabled);
  if (!mouseParallaxEnabled) { mouseTargetX = 0; mouseTargetY = 0; }
}

export function setMouseTarget(nx: number, ny: number) {
  mouseTargetX = clamp(nx, -1, 1);
  mouseTargetY = clamp(ny, -1, 1);
}

const camOut = {p: 0, z: 1};

// camera: a slow breathing push-in and drift, blended with smooth mouse parallax (clamped so edges never show)
export function camera(t: number) {
  const now = performance.now();
  const dt = lastCamPerf > 0 ? Math.min(0.1, Math.max(0, (now - lastCamPerf) / 1000)) : 0.016;
  lastCamPerf = now;
  const k = 1 - Math.exp(-dt / 0.32);
  const tx = mouseParallaxEnabled ? mouseTargetX : 0;
  const ty = mouseParallaxEnabled ? mouseTargetY : 0;
  mouseSmoothX += (tx - mouseSmoothX) * k;
  mouseSmoothY += (ty - mouseSmoothY) * k;

  const mp = mouseParallaxEnabled ? mouseSmoothX : 0;
  const mz = mouseParallaxEnabled ? Math.max(0, (mouseSmoothY + 1) * 0.0045) : 0;
  if (!cameraMotionEnabled) {
    camOut.p = mouseParallaxEnabled ? clamp(0.5 + mp * 0.42) : 0;
    camOut.z = 1 + mz;
    return camOut;
  }
  const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * modT(t) / LOOP);
  const baseP = mouseParallaxEnabled ? 0.14 + 0.72 * u : u;
  camOut.p = clamp(baseP + mp * 0.14);
  camOut.z = 1 + 0.014 * u + mz;
  return camOut;
}

// ---------- the ground plane ----------
const brow = (x: number) => HOR + 12 - 26 * (x / W) + 7 * Math.sin(x * 0.0041 + 1.3) + 3 * Math.sin(x * 0.013);
export const parY = (y: number) => y < 790 ? 0.15 + 0.45 * clamp((y - HOR) / (790 - HOR)) : 0.6 + 0.65 * clamp((y - 790) / (H - 790));
const PY0 = HOR + 8;
const pf = (y: number) => clamp((y - PY0) / (H + 40 - PY0));
export const pathX = (y: number) => 905 - 640 * Math.pow(pf(y), 1.2) + 26 * Math.sin(pf(y) * 5.2);
export const pathHW = (y: number) => 4 + 165 * Math.pow(pf(y), 1.3);
const onPath = (x: number, y: number, r: number) => y > PY0 && Math.abs(x - pathX(y)) < pathHW(y) * (0.78 + 0.42 * r);

const HERO_X = 0.40 * W, HERO_BASE = 742;

function groundCanvas(season: Season, y0 = 0) {
  const winter = isWinterLike(season), autumn = isAutumnLike(season), hallow = season === 'halloween';
  const w = W + PAN * 1.3 + 80, ch = H - y0, c = mk(w, ch), g = c.getContext('2d')!, r = rng(808);
  g.translate(0, -y0);
  const edge = (x: number) => brow(x);
  const shape = () => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x += 8) g.lineTo(x, edge(x)); g.lineTo(w, H); g.closePath(); };
  const gr = g.createLinearGradient(0, HOR - 30, 0, H);
  if (hallow) {
    gr.addColorStop(0, '#b49456'); gr.addColorStop(0.18, '#927742'); gr.addColorStop(0.52, '#6e5a34'); gr.addColorStop(1, '#443d26');
  } else if (autumn) {
    gr.addColorStop(0, '#c8b468'); gr.addColorStop(0.18, '#af9c54'); gr.addColorStop(0.5, '#8c7e42'); gr.addColorStop(1, '#585830');
  } else if (winter) {
    gr.addColorStop(0, '#e8f1f9'); gr.addColorStop(0.2, '#d8e6f3'); gr.addColorStop(0.55, '#c2d6e8'); gr.addColorStop(1, '#9cb5cd');
  } else {
    gr.addColorStop(0, '#a9cf6e'); gr.addColorStop(0.18, '#8cc25a'); gr.addColorStop(0.5, '#69a446'); gr.addColorStop(1, '#3d7534');
  }
  g.fillStyle = gr; shape(); g.fill();
  g.save(); shape(); g.clip();
  const hzCol = hallow ? 'rgba(196,176,194,0.52)' : autumn ? 'rgba(224,212,200,0.55)' : winter ? 'rgba(232,242,252,0.68)' : 'rgba(206,228,224,0.55)';
  const hz = g.createLinearGradient(0, HOR - 20, 0, HOR + 70); hz.addColorStop(0, hzCol); hz.addColorStop(1, 'rgba(206,228,224,0)');
  g.fillStyle = hz; g.fillRect(0, y0, w, ch);
  const sc = mk(Math.ceil(w / 4), Math.ceil(ch / 4)), sg = sc.getContext('2d')!;
  sg.setTransform(0.25, 0, 0, 0.25, 0, -y0 * 0.25);
  sg.filter = 'blur(3.5px)';
  const nb = winter ? 85 : 70;
  for (let i = 0; i < nb; i++) {
    const y = HOR + Math.pow(r(), 1.3) * (H - HOR), k = 0.3 + (y - HOR) / (H - HOR), x = r() * w, rx = (90 + r() * 260) * k, ry = rx * (0.1 + r() * 0.08);
    if (hallow) sg.fillStyle = r() < 0.55 ? 'rgba(56,42,46,0.28)' : 'rgba(210,148,88,0.22)';
    else if (autumn) sg.fillStyle = r() < 0.55 ? 'rgba(84,66,44,0.22)' : 'rgba(232,194,116,0.2)';
    else if (winter) sg.fillStyle = r() < 0.45 ? 'rgba(116,144,180,0.28)' : 'rgba(255,255,255,0.58)';
    else sg.fillStyle = r() < 0.55 ? 'rgba(30,70,60,0.22)' : 'rgba(214,238,140,0.2)';
    sg.beginPath(); sg.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); sg.fill();
  }
  g.drawImage(sc, 0, y0, w, ch);
  releaseCanvas(sc);
  g.globalCompositeOperation = 'screen';
  const pg = g.createRadialGradient(0, 0, 0, 0, 0, 420);
  const pgCol = winter ? 'rgba(255,253,246,0.42)' : hallow ? 'rgba(244,188,118,0.36)' : autumn ? 'rgba(255,220,148,0.44)' : 'rgba(255,232,150,0.5)';
  pg.addColorStop(0, pgCol); pg.addColorStop(1, 'rgba(255,232,150,0)');
  g.save(); g.translate(640, 830); g.scale(1.9, 0.36); g.fillStyle = pg; g.fillRect(-420, -420, 840, 840); g.restore();
  const kn = g.createRadialGradient(0, 0, 0, 0, 0, 300);
  const knCol = winter ? 'rgba(246,251,255,0.34)' : autumn ? 'rgba(246,214,148,0.3)' : 'rgba(236,248,170,0.34)';
  kn.addColorStop(0, knCol); kn.addColorStop(1, 'rgba(236,248,170,0)');
  g.save(); g.translate(HERO_X - 30, HERO_BASE - 4); g.scale(1.25, 0.16); g.fillStyle = kn; g.fillRect(-300, -300, 600, 600); g.restore();
  g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  // the dusty / snow-lined path: two worn ruts, a lit left verge and a darker right one
  const pathPoly = (gk: C2, k: number, ox = 0, oy = 0) => {
    gk.beginPath();
    for (let y = PY0; y <= H + 40; y += 4) gk.lineTo(pathX(y) - pathHW(y) * k - ox, y - oy);
    for (let y = H + 40; y >= PY0; y -= 4) gk.lineTo(pathX(y) + pathHW(y) * k - ox, y - oy);
    gk.closePath();
  };
  const ph = H + 40 - PY0;
  const pCanvas = mk(Math.ceil(w * 0.5), Math.ceil(ph * 0.5)), pg2 = pCanvas.getContext('2d')!;
  pg2.scale(0.5, 0.5);
  if (winter) {
    pg2.filter = 'blur(1.2px)';
    pg2.fillStyle = '#edf5fc'; pathPoly(pg2, 1.16, 0, PY0); pg2.fill();
  }
  pg2.filter = 'blur(0.6px)';
  pg2.fillStyle = winter ? '#b9cad9' : '#b8a77a'; pathPoly(pg2, 1.06, 0, PY0); pg2.fill();
  pg2.filter = 'none';
  g.drawImage(pCanvas, 0, PY0, w, ph);
  releaseCanvas(pCanvas);

  const pc = g.createLinearGradient(0, PY0, 0, H);
  if (winter) { pc.addColorStop(0, '#cfdbe6'); pc.addColorStop(0.5, '#b5c4d2'); pc.addColorStop(1, '#9babb9'); }
  else { pc.addColorStop(0, '#e2d6b0'); pc.addColorStop(0.5, '#d4c294'); pc.addColorStop(1, '#bfa877'); }
  g.fillStyle = pc; pathPoly(g, 0.92); g.fill();
  // a worn clearing where the oak stands (radial gradient is already soft; no blur filter needed)
  const clr = g.createRadialGradient(HERO_X + 18, HERO_BASE + 2, 0, HERO_X + 18, HERO_BASE + 2, 165);
  if (winter) {
    clr.addColorStop(0, 'rgba(214,224,234,0.88)'); clr.addColorStop(0.55, 'rgba(202,216,230,0.45)'); clr.addColorStop(1, 'rgba(202,216,230,0)');
  } else {
    clr.addColorStop(0, 'rgba(206,190,142,0.9)'); clr.addColorStop(0.55, 'rgba(196,178,128,0.5)'); clr.addColorStop(1, 'rgba(196,178,128,0)');
  }
  g.fillStyle = clr; g.beginPath(); g.ellipse(HERO_X + 18, HERO_BASE + 2, 200, 34, -0.06, 0, Math.PI * 2); g.fill();

  pCanvas.width = Math.ceil(w * 0.5); pCanvas.height = Math.ceil(ph * 0.5);
  pg2.setTransform(0.5, 0, 0, 0.5, 0, 0);
  pg2.filter = 'blur(1.25px)';
  for (const off of [-0.42, 0.38]) {
    pg2.strokeStyle = winter ? 'rgba(100,114,132,0.46)' : 'rgba(140,116,76,0.45)';
    pg2.beginPath(); for (let y = PY0 + 20; y <= H + 40; y += 6) { const hw = pathHW(y); pg2.lineWidth = Math.max(0.6, hw * 0.12); pg2.lineTo(pathX(y) + hw * off, y - PY0); } pg2.stroke();
  }
  pg2.filter = 'none';
  g.drawImage(pCanvas, 0, PY0, w, ph);
  releaseCanvas(pCanvas);
  for (let i = 0; i < 18; i++) {
    const nearOak = i < 4;
    const y = nearOak ? HERO_BASE - 4 + (r() - 0.5) * 26 : PY0 + 35 + Math.pow(r(), 0.75) * (H - PY0 - 55);
    const k = nearOak ? 0.65 : 0.35 + (y - HOR) / (H - HOR);
    const side = r() < 0.5 ? -1 : 1;
    const x = nearOak ? HERO_X + (r() * 2 - 1) * 145 : pathX(y) + side * pathHW(y) * (0.85 + r() * 0.32);
    const rx = (4 + r() * 8) * k, ry = rx * (0.52 + r() * 0.25), rot = (r() - 0.5) * 0.4;
    g.fillStyle = winter ? 'rgba(92,108,128,0.68)' : 'rgba(96,88,76,0.72)';
    g.beginPath(); g.ellipse(x + rx * 0.15, y + ry * 0.35, rx * 1.05, ry * 0.9, rot, 0, Math.PI * 2); g.fill();
    g.fillStyle = winter ? 'rgba(156,166,178,0.88)' : 'rgba(168,158,136,0.85)';
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
    g.fillStyle = winter ? 'rgba(244,249,255,0.92)' : 'rgba(224,214,188,0.55)';
    g.beginPath(); g.ellipse(x - rx * 0.12, y - ry * 0.32, rx * 0.78, ry * 0.52, rot, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 700; i++) {
    const y = PY0 + Math.pow(r(), 0.7) * (H - PY0), hw = pathHW(y), x = pathX(y) + (r() * 2 - 1) * hw * 0.85, s = 0.5 + hw * 0.02 * r();
    g.fillStyle = winter
      ? (r() < 0.35 ? 'rgba(112,108,104,0.3)' : 'rgba(250,253,255,0.68)')
      : (r() < 0.5 ? 'rgba(120,100,70,0.35)' : 'rgba(248,240,214,0.5)');
    g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, Math.PI * 2); g.fill();
  }
  g.lineCap = 'round';
  const stCols = autumn ? ['210,178,96', '106,88,52']
    : winter ? ['236,244,252', '114,134,154']
    : ['178,220,120', '42,96,52'];
  const batches: number[][][] = [[[], []], [[], []]];
  const nStrokes = winter ? 1800 : 3600;
  for (let i = 0; i < nStrokes; i++) {
    const y = HOR + Math.pow(r(), 1.2) * (H - HOR), k = 0.25 + (y - HOR) / (H - HOR), x = r() * w;
    if (onPath(x, y, r())) continue;
    const ci = r() < 0.5 ? 0 : 1, wi = k < 0.62 ? 0 : 1;
    const len = (4 + r() * 10) * k, a = -1.4 + (r() - 0.5) * 0.6;
    batches[ci][wi].push(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  for (let ci = 0; ci < 2; ci++) for (let wi = 0; wi < 2; wi++) {
    const pts = batches[ci][wi];
    if (!pts.length) continue;
    g.strokeStyle = `rgba(${stCols[ci]},0.38)`;
    g.lineWidth = wi === 0 ? 1.0 : 2.1;
    g.beginPath();
    for (let j = 0; j < pts.length; j += 4) { g.moveTo(pts[j], pts[j + 1]); g.lineTo(pts[j + 2], pts[j + 3]); }
    g.stroke();
  }
  g.restore();
  return c;
}

// ---------- sky, hills, ridge ----------
function skyCanvas(withSun = true, compact = false) {
  const c = mk(compact && !withSun ? 4 : W + 60, HOR + 40), g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, HOR);
  gr.addColorStop(0, '#1b5fbe'); gr.addColorStop(0.35, '#4c98dc'); gr.addColorStop(0.7, '#9fd3e6'); gr.addColorStop(0.9, '#cdeae2'); gr.addColorStop(1, '#e8f2dc');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  if (!withSun) return c;   // the live renderer draws (and moves) the sun itself
  g.globalCompositeOperation = 'screen';
  for (const [rad, a] of [[520, 0.24], [220, 0.45], [80, 0.85]] as const) {
    const sg = g.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, rad);
    sg.addColorStop(0, `rgba(255,244,210,${a})`); sg.addColorStop(1, 'rgba(255,244,210,0)');
    g.fillStyle = sg; g.fillRect(0, 0, c.width, c.height);
  }
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(SUN.x, SUN.y, 30, 0, Math.PI * 2); g.fill();
  return c;
}
function hillsCanvas(season: Season, y0 = 0, y1 = H) {
  const winter = isWinterLike(season), hallow = season === 'halloween', autumn = season === 'autumn';
  const ch = y1 - y0, c = mk(W + 120, ch), g = c.getContext('2d')!, r = rng(606);
  g.translate(0, -y0);
  type HillCfg = {
    y0: number; amp: number; f: number; top: string; bot: string;
    lit: string; sh: string; rim: string; mist: string;
    peaks: [number, number, number][]; canopy: boolean;
  };
  const pal = hallow
    ? [
        {top: '#6e6a8c', bot: '#988ca6', lit: 'rgba(176,154,186,0.22)', sh: 'rgba(54,48,80,0.26)', rim: 'rgba(220,192,206,0.35)', mist: 'rgba(182,166,196,0.42)'},
        {top: '#786e86', bot: '#a28f9c', lit: 'rgba(196,162,164,0.24)', sh: 'rgba(58,48,74,0.26)', rim: 'rgba(232,192,178,0.35)', mist: 'rgba(190,170,188,0.36)'},
        {top: '#7e6e78', bot: '#9e8886', lit: 'rgba(206,160,136,0.24)', sh: 'rgba(62,48,64,0.28)', rim: 'rgba(236,188,154,0.32)', mist: 'rgba(192,168,176,0.32)'},
        {top: '#7c6766', bot: '#8e776c', lit: 'rgba(194,148,112,0.24)', sh: 'rgba(56,42,48,0.28)', rim: 'rgba(224,174,132,0.28)', mist: 'rgba(186,164,168,0.26)'},
        {top: '#745f58', bot: '#826a5e', lit: 'rgba(182,136,102,0.22)', sh: 'rgba(48,36,42,0.28)', rim: 'rgba(210,164,124,0.25)', mist: 'rgba(182,162,164,0.22)'},
      ]
    : autumn
      ? [
          {top: '#7d92b2', bot: '#b2bccb', lit: 'rgba(216,222,232,0.25)', sh: 'rgba(78,94,124,0.22)', rim: 'rgba(244,236,224,0.42)', mist: 'rgba(224,214,208,0.44)'},
          {top: '#8c99ae', bot: '#bcb8be', lit: 'rgba(224,214,206,0.25)', sh: 'rgba(84,92,118,0.24)', rim: 'rgba(246,232,212,0.40)', mist: 'rgba(224,212,202,0.36)'},
          {top: '#95979c', bot: '#bdb2ab', lit: 'rgba(226,204,174,0.26)', sh: 'rgba(92,84,96,0.24)', rim: 'rgba(245,224,186,0.36)', mist: 'rgba(222,208,198,0.32)'},
          {top: '#988b82', bot: '#b3a192', lit: 'rgba(222,190,142,0.26)', sh: 'rgba(88,74,68,0.25)', rim: 'rgba(240,210,164,0.30)', mist: 'rgba(220,206,196,0.26)'},
          {top: '#908072', bot: '#a69280', lit: 'rgba(210,178,128,0.24)', sh: 'rgba(78,66,60,0.26)', rim: 'rgba(230,198,152,0.25)', mist: 'rgba(218,204,196,0.22)'},
        ]
      : winter
        ? [
            {top: '#89accb', bot: '#c5d8ea', lit: 'rgba(246,251,255,0.45)', sh: 'rgba(86,118,154,0.25)', rim: 'rgba(255,255,255,0.65)', mist: 'rgba(226,238,248,0.48)'},
            {top: '#96b6d2', bot: '#cee0ee', lit: 'rgba(248,252,255,0.44)', sh: 'rgba(90,120,152,0.25)', rim: 'rgba(255,255,255,0.62)', mist: 'rgba(224,236,248,0.40)'},
            {top: '#a0bdd6', bot: '#d0e0ec', lit: 'rgba(248,252,255,0.42)', sh: 'rgba(88,116,144,0.26)', rim: 'rgba(255,255,255,0.58)', mist: 'rgba(220,234,246,0.34)'},
            {top: '#9db8cd', bot: '#c6d8e6', lit: 'rgba(244,250,255,0.40)', sh: 'rgba(82,108,136,0.26)', rim: 'rgba(250,253,255,0.52)', mist: 'rgba(216,230,244,0.28)'},
            {top: '#92adc2', bot: '#b8ccd9', lit: 'rgba(240,248,255,0.38)', sh: 'rgba(76,100,126,0.28)', rim: 'rgba(245,251,255,0.45)', mist: 'rgba(212,228,242,0.22)'},
          ]
        : [
            {top: '#5f94c4', bot: '#a8cbe0', lit: 'rgba(202,232,240,0.28)', sh: 'rgba(46,88,132,0.22)', rim: 'rgba(232,248,240,0.46)', mist: 'rgba(208,232,236,0.48)'},
            {top: '#6b9ec2', bot: '#b2d2dc', lit: 'rgba(208,236,222,0.26)', sh: 'rgba(52,96,128,0.22)', rim: 'rgba(234,248,232,0.42)', mist: 'rgba(206,230,232,0.38)'},
            {top: '#73a6b6', bot: '#b0cfc8', lit: 'rgba(204,234,200,0.26)', sh: 'rgba(54,96,112,0.24)', rim: 'rgba(228,246,216,0.38)', mist: 'rgba(202,228,226,0.32)'},
            {top: '#6fa4a2', bot: '#a3c6b6', lit: 'rgba(186,226,174,0.26)', sh: 'rgba(48,92,98,0.25)', rim: 'rgba(216,240,198,0.32)', mist: 'rgba(198,224,222,0.26)'},
            {top: '#6a9d92', bot: '#96b9a6', lit: 'rgba(176,218,162,0.24)', sh: 'rgba(46,84,84,0.26)', rim: 'rgba(206,232,186,0.28)', mist: 'rgba(196,222,220,0.22)'},
          ];
  const layers: HillCfg[] = [
    {y0: HOR - 108, amp: 24, f: 0.0029, ...pal[0], peaks: [[190, 96, 210], [540, 44, 175], [1480, 56, 200], [1810, 92, 220]], canopy: false},
    {y0: HOR - 86, amp: 21, f: 0.0024, ...pal[1], peaks: [[410, 74, 190], [1280, 42, 180], [1640, 76, 210]], canopy: false},
    {y0: HOR - 64, amp: 18, f: 0.0034, ...pal[2], peaks: [[120, 54, 160], [720, 32, 165], [1390, 58, 190], [1910, 62, 170]], canopy: false},
    {y0: HOR - 42, amp: 15, f: 0.0044, ...pal[3], peaks: [[280, 42, 170], [1140, 34, 180], [1730, 46, 175]], canopy: true},
    {y0: HOR - 20, amp: 12, f: 0.0052, ...pal[4], peaks: [[150, 28, 140], [640, 24, 160], [1440, 32, 170], [1880, 34, 150]], canopy: true},
  ];
  const fc = mk(Math.ceil(c.width * 0.25), Math.ceil(ch * 0.25)), fg2 = fc.getContext('2d')!;
  layers.forEach((L, i) => {
    const yAt = (x: number) => {
      const wv = 0.55 * Math.sin(x * L.f + i * 2.1) + 0.32 * Math.sin(x * L.f * 2.25 + i * 1.1) + 0.16 * Math.cos(x * L.f * 4.3 + i * 3.4);
      let y = L.y0 - L.amp * wv - L.amp * 0.3 * Math.sin(x * L.f * 0.45 + i * 4.7);
      for (const [px, ph, pw] of L.peaks) {
        const d = (x - px) / pw;
        if (Math.abs(d) < 3) y -= ph * Math.exp(-d * d);
      }
      if (L.canopy) y -= 2.6 * Math.abs(Math.sin(x * 0.048 + i * 1.9)) + 1.4 * Math.sin(x * 0.11 + i);
      return y;
    };
    g.save();
    g.beginPath();
    g.moveTo(0, y1);
    let minY = y1;
    for (let x = 0; x <= c.width; x += 6) {
      const y = yAt(x);
      if (y < minY) minY = y;
      g.lineTo(x, y);
    }
    g.lineTo(c.width, y1);
    g.closePath();
    const gr = g.createLinearGradient(0, minY, 0, HOR + 25);
    gr.addColorStop(0, L.top);
    gr.addColorStop(1, L.bot);
    g.fillStyle = gr;
    g.fill();
    g.clip();

    // Directional slope facets (sun upper-left -> continuous left-facing lit faces & right-facing shadow faces)
    fg2.setTransform(1, 0, 0, 1, 0, 0);
    fg2.clearRect(0, 0, fc.width, fc.height);
    fg2.setTransform(0.25, 0, 0, 0.25, 0, -y0 * 0.25);
    fg2.filter = 'blur(1.25px)';
    let curSide = 0, runStart = 0;
    const flushRun = (x0: number, x1: number, side: number) => {
      if (side === 0 || x1 <= x0) return;
      fg2.fillStyle = side < 0 ? L.lit : L.sh;
      fg2.beginPath();
      for (let rx = x0; rx <= x1; rx += 8) {
        const ry = yAt(rx) - 2;
        if (rx === x0) fg2.moveTo(rx, ry);
        else fg2.lineTo(rx, ry);
      }
      fg2.lineTo(x1 + (side > 0 ? 120 : 85), y1);
      fg2.lineTo(x0 + (side > 0 ? 95 : 65), y1);
      fg2.closePath();
      fg2.fill();
    };
    for (let x = 0; x < c.width; x += 8) {
      const sl = (yAt(x + 8) - yAt(x)) / 8;
      const side = sl < -0.025 ? -1 : sl > 0.025 ? 1 : 0;
      if (side !== curSide) {
        flushRun(runStart, x, curSide);
        curSide = side;
        runStart = x;
      }
    }
    flushRun(runStart, c.width, curSide);
    fg2.filter = 'none';
    g.drawImage(fc, 0, y0, c.width, ch);

    // Winter sunlit snowfields or gentle cloud shadows across foothills
    if (winter) {
      g.fillStyle = 'rgba(255,255,255,0.34)';
      for (let x = 0; x < c.width; x += 18) {
        const y0 = yAt(x), y1 = yAt(x + 16);
        if (y1 - y0 < -1.2) {
          g.beginPath(); g.ellipse(x + 8, y0 + 18, 22, 11, -0.25, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (i >= 2) {
      for (let k = 0; k < 14; k++) {
        const cx = r() * c.width, cy = yAt(cx) + 12 + r() * 34;
        g.fillStyle = r() < 0.5 ? L.sh : L.lit;
        g.beginPath(); g.ellipse(cx, cy, 45 + r() * 85, 8 + r() * 14, (r() - 0.5) * 0.15, 0, Math.PI * 2); g.fill();
      }
    }

    // Sunlit ridge crest highlight on left-facing slopes
    g.lineWidth = 2.0;
    g.lineCap = 'round';
    g.strokeStyle = L.rim;
    g.beginPath();
    let drawing = false;
    for (let x = 0; x <= c.width; x += 8) {
      const y = yAt(x), sl = yAt(x + 8) - y;
      if (sl < -0.2) {
        if (!drawing) { g.moveTo(x, y + 1); drawing = true; }
        else g.lineTo(x, y + 1);
      } else drawing = false;
    }
    g.stroke();

    // Aerial-perspective valley mist rising along the foot of each ridge
    const mg = g.createLinearGradient(0, Math.max(minY + 12, L.y0 - 18), 0, L.y0 + 68);
    mg.addColorStop(0, 'rgba(255,255,255,0)');
    mg.addColorStop(0.65, L.mist);
    mg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = mg;
    g.fillRect(0, minY, c.width, y1 - minY);
    g.restore();
  });
  releaseCanvas(fc);
  return c;
}
const RIDGE = (x: number) => HOR - 4 - 10 * Math.sin(x * 0.0026 + 0.4) - 5 * Math.sin(x * 0.009);
function ridgeCanvas(front: boolean, season: Season, y0 = 0, y1 = H) {
  const winter = isWinterLike(season), hallow = season === 'halloween', autumn = season === 'autumn';
  const c = mk(W + PAN * 0.15 + 120, y1 - y0), g = c.getContext('2d')!, r = rng(front ? 71 : 70);
  g.translate(0, -y0);
  const top = (x: number) => RIDGE(x) + (front ? 14 : 0);
  g.fillStyle = hallow ? (front ? '#6d5e58' : '#7a6962') : autumn ? (front ? '#948d6f' : '#9c9478') : winter ? (front ? '#c0d2e2' : '#cadbe9') : (front ? '#7d9f86' : '#86a88f');
  g.beginPath(); g.moveTo(0, y1);
  for (let x = 0; x <= c.width; x += 6) g.lineTo(x, top(x));
  g.lineTo(c.width, y1); g.closePath(); g.fill();
  for (let i = 0; i < (front ? 260 : 140); i++) {
    const x = r() * c.width, y = top(x) + 2 + r() * (front ? 10 : 6), s = 3 + r() * (front ? 9 : 6);
    g.fillStyle = hallow ? (r() < 0.6 ? '#544642' : '#9a684a')
      : autumn ? (r() < 0.6 ? '#85775d' : '#ad9a70')
      : winter ? (r() < 0.55 ? '#9db5ca' : '#ebf3fb')
      : (r() < 0.6 ? '#6c8f7c' : '#94b394');
    g.beginPath(); g.ellipse(x, y, s * 1.6, s, 0, 0, Math.PI * 2); g.fill();
  }
  return c;
}

// ---------- light ----------
function raysCanvas(seed: number, nativeQuarter = false) {
  const fullW = W + 100, fullH = H;
  const sw = Math.ceil(fullW * 0.25), sh = Math.ceil(fullH * 0.25);
  const sc = mk(sw, sh), sg = sc.getContext('2d')!, r = rng(seed);
  sg.scale(0.25, 0.25);
  sg.filter = 'blur(3.5px)';
  for (let i = 0; i < 7; i++) {
    const a = 0.32 + r() * 0.95, wd = 0.02 + r() * 0.045, len = 1900, inten = 0.16 + r() * 0.14;
    const lg = sg.createLinearGradient(SUN.x, SUN.y, SUN.x + Math.cos(a) * 1200, SUN.y + Math.sin(a) * 1200);
    lg.addColorStop(0, 'rgba(255,240,190,0)'); lg.addColorStop(0.15, `rgba(255,240,190,${inten})`); lg.addColorStop(0.7, `rgba(255,236,170,${inten * 0.45})`); lg.addColorStop(1, 'rgba(255,236,170,0)');
    sg.fillStyle = lg; sg.beginPath(); sg.moveTo(SUN.x, SUN.y);
    sg.lineTo(SUN.x + Math.cos(a - wd) * len, SUN.y + Math.sin(a - wd) * len); sg.lineTo(SUN.x + Math.cos(a + wd) * len, SUN.y + Math.sin(a + wd) * len); sg.closePath(); sg.fill();
  }
  sg.filter = 'none';
  if (nativeQuarter) return sc;
  const c = mk(fullW, fullH), g = c.getContext('2d')!;
  g.drawImage(sc, 0, 0, fullW, fullH);
  releaseCanvas(sc);
  return c;
}

// ---------- scene ----------
type Layer = {trees: HTree[]};
export type ChristmasLight = {T: HTree; u: number; v: number; piece?: HPiece; col: [number, number, number]; s: number; ph: number; freq: number};
export type ChristmasStar = {T: HTree; u: number; v: number; piece?: HPiece; s: number; ph: number};
export type Pumpkin = {x: number; y: number; s: number; variant: 0 | 1 | 2 | 3 | 4 | 5; rot: number; ph: number; par: number; layer: 'L23' | 'L2' | 'L1'};
export type Hill = {
  season: Season;
  sky: HTMLCanvasElement; skyBare: HTMLCanvasElement; clouds: HTMLCanvasElement; cirrus: HTMLCanvasElement; hills: HTMLCanvasElement; ridge: [HTMLCanvasElement, HTMLCanvasElement]; ground: HTMLCanvasElement;
  L4: Layer; MD: Layer; L23: Layer; L2: Layer; L1: Layer; rays: [HTMLCanvasElement, HTMLCanvasElement]; tsh: HTMLCanvasElement;
  back: Blade[]; tuftA: Blade[]; tuftB: Blade[]; tuftC: Blade[]; mid: Blade[]; midFront: Blade[]; ridgeBack: HTMLCanvasElement; frontA: Blade[]; frontB: Blade[]; fg: Blade[]; leaves: FLeaf[];
  christmasLights: ChristmasLight[]; christmasStars: ChristmasStar[]; pumpkins: Pumpkin[];
  skyBareW?: number; skyBareH?: number; cloudsW?: number; cloudsH?: number; cirrusW?: number; cirrusH?: number;
  hillsY?: number; ridgeY?: number; ridgeBackY?: number; groundY?: number; raysW?: number; raysH?: number;
};
type FLeaf = {T: HTree; u: number; v: number; tr: number; col: string; s: number; fr: number; ph: number; vx: number; vy: number};

const AUTUMN_MAP: Record<string, string> = {
  hero: 'heroAutumn', oak: 'autumn', linden: 'amber', birch: 'amber', poplar: 'rust',
  teal: 'maple', gold: 'gold', autumn: 'rust', faded: 'faded', pine: 'pine', pineTall: 'pineTall', fir: 'fir',
  spread: 'maple', shrub: 'shrubAutumn', shrubDry: 'shrubDry',
};
const HALLOWEEN_MAP: Record<string, string> = {
  hero: 'heroHalloween', oak: 'maple', linden: 'spookyBare', birch: 'amber', poplar: 'spookyBare',
  teal: 'pine', gold: 'rust', autumn: 'maple', faded: 'faded', pine: 'pine', pineTall: 'pineTall', fir: 'fir',
  spread: 'maple', shrub: 'shrubAutumn', shrubDry: 'shrubDry',
};
const WINTER_MAP: Record<string, string> = {
  hero: 'heroWinter', oak: 'winterOak', linden: 'bare', birch: 'winterBirch', poplar: 'winterBirch',
  teal: 'frostPine', gold: 'bare', autumn: 'winterOak', faded: 'winterOak', pine: 'frostPine', pineTall: 'frostPineTall', fir: 'snowFir',
  spread: 'bare', lean: 'winterLean', shrub: 'shrubWinter', shrubDry: 'shrubWinterDry',
};

const tick = () => new Promise<void>((r) => setTimeout(r, 0));
export type SceneDensity = {trees?: number; shrubs?: number; deferLook?: boolean};

function keepSubset<T>(arr: T[], mul: number): T[] {
  if (mul >= 0.999) return arr.slice();
  const n = Math.round(arr.length * mul);
  if (n <= 0) return [];
  if (n >= arr.length) return arr.slice();
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(arr[Math.floor((i + 0.5) * arr.length / n)]);
  return out;
}

export async function paintOneOak(season: Season = 'summer', onProgress?: (msg: string) => void, density?: SceneDensity): Promise<Hill> {
  let lastYield = performance.now();
  const maybeYield = async () => {
    const now = performance.now();
    if (now - lastYield > 28) {
      await tick();
      lastYield = performance.now();
    }
  };
  onProgress?.('pintando céu e montanhas…');
  await tick();
  lastYield = performance.now();
  const deferLook = Boolean(density?.deferLook);
  const treeMul = clamp(density?.trees ?? 1, 0.25, 2.0);
  const shrubMul = clamp(density?.shrubs ?? 1, 0, 2.5);
  const winter = isWinterLike(season), xmas = season === 'christmas', hallow = season === 'halloween', autumn = season === 'autumn', newYear = season === 'newyear';
  const hzNear = hallow ? '#cfc4d0' : autumn ? '#e0d4c8' : winter ? '#d4e2ee' : '#cfe3e6';
  const hzMid = hallow ? '#d3c8d6' : autumn ? '#e4d8ca' : winter ? '#dae6f0' : '#d3e8e6';
  const hzFar = hallow ? '#a89eb6' : autumn ? '#b8b6c2' : winter ? '#adc2d6' : '#97bac8';
  const hzMD = hallow ? '#cbc0ce' : autumn ? '#ddd2c8' : winter ? '#d2e0ec' : '#cfe2e8';
  const LOOK_NEAR: Look = {filter: 'brightness(0.84) saturate(1.08)', hz: 0, hzCol: hzNear, blur: 0};
  const LOOK_MID: Look = {filter: 'brightness(0.97)', hz: 0.08, hzCol: hzMid, blur: 0};
  const LOOK_FAR: Look = {filter: 'saturate(0.85) brightness(0.97)', hz: 0.5, hzCol: hzFar, blur: 0.45};
  const mapTree = (id: string, seed: number, x: number, base: number, sc: number, par: number, L: Look, detail = 1, over?: Partial<Species>) => {
    const opts = deferLook ? {deferLook: true} : undefined;
    if (hallow) {
      if (id === 'lean') return plant('spookyBare', seed, x, base, sc, par, L, detail, {lean: 72, curve: -32, ...over}, opts);
      if (id === 'spread' && par > 1) return plant('maple', seed, x, base, sc, par, L, detail, {rx: 325, ryT: 185, ryB: 155, ...over}, opts);
      return plant(HALLOWEEN_MAP[id] ?? id, seed, x, base, sc, par, L, detail, over, opts);
    }
    if (autumn) {
      if (id === 'lean') return plant('maple', seed, x, base, sc, par, L, detail, {lean: 72, curve: -32, ...over}, opts);
      if (id === 'spread' && par > 1) return plant('autumn', seed, x, base, sc, par, L, detail, {rx: 325, ryT: 185, ryB: 155, ...over}, opts);
      return plant(AUTUMN_MAP[id] ?? id, seed, x, base, sc, par, L, detail, over, opts);
    }
    if (winter) {
      if (id === 'spread' && par > 1) return plant('winterOak', seed, x, base, sc, par, L, detail, {rx: 320, ryT: 195, ryB: 165, ...over}, opts);
      return plant(WINTER_MAP[id] ?? id, seed, x, base, sc, par, L, detail, over, opts);
    }
    return plant(id, seed, x, base, sc, par, L, detail, over, opts);
  };

  onProgress?.('plantando bosque distante…');
  await tick();
  lastYield = performance.now();
  // far treeline: hazy silhouettes along the ridge, kept low so the sky stays open.
  const r = rng(4242), L4: HTree[] = [];
  const ids = hallow
    ? ['pine', 'pineTall', 'fir', 'spookyBare', 'maple', 'rust', 'amber', 'spookyBare', 'pineTall', 'fir']
    : autumn
      ? ['pine', 'pineTall', 'fir', 'pine', 'autumn', 'rust', 'maple', 'amber', 'faded', 'pineTall', 'fir']
      : winter
        ? ['frostPine', 'frostPineTall', 'snowFir', 'frostPine', 'bare', 'winterOak', 'winterBirch', 'frostPineTall', 'snowFir']
        : ['pine', 'pineTall', 'fir', 'pine', 'teal', 'faded', 'poplar', 'birch', 'gold', 'pineTall', 'fir'];
  const isConifer = (id: string) => id === 'pine' || id === 'fir' || id === 'frostPine' || id === 'pineTall' || id === 'frostPineTall' || id === 'snowFir' || id === 'christmasPine';
  const ridgeBackY = deferLook ? 500 : 0;
  const ridgeBackY1 = deferLook ? 760 : H;
  const ridgeBack = mk(W + PAN * 0.15 + 160, ridgeBackY1 - ridgeBackY), rb = ridgeBack.getContext('2d')!;
  if (ridgeBackY > 0) rb.translate(0, -ridgeBackY);
  const ridgeStep = 1 / clamp(treeMul, 0.4, 2.0);
  const FAR_RES = 0.6;
  for (let x = -60; x < ridgeBack.width + 40; x += (30 + r() * 50) * ridgeStep) {
    const id = ids[(r() * ids.length) | 0], seed = 1 + ((r() * 2) | 0);
    const flat = getFlatBase(id, seed, FAR_RES);
    const m = REF * (0.11 + r() * 0.055) * (isConifer(id) ? 0.85 : 1) / 818, base = RIDGE(x) + 2 + r() * 8;
    rb.drawImage(flat.c, x + (flat.ox - 337) * m, base + (flat.oy - 1066) * m, (flat.c.width / FAR_RES) * m, (flat.c.height / FAR_RES) * m);
    await maybeYield();
  }
  rb.globalCompositeOperation = 'source-atop';
  rb.fillStyle = hallow ? 'rgba(176,158,178,0.78)' : autumn ? 'rgba(198,184,180,0.8)' : winter ? 'rgba(202,218,236,0.72)' : 'rgba(174,201,218,0.8)';
  rb.fillRect(0, ridgeBackY, ridgeBack.width, ridgeBackY1 - ridgeBackY);
  for (let x = -40; x < W + PAN * 0.15 + 40; x += (42 + r() * 52) * ridgeStep) {
    const id = ids[(r() * ids.length) | 0], corridor = x > 0.4 * W && x < 0.56 * W;
    const sc = (corridor ? 0.18 : 0.2 + r() * 0.095) * (isConifer(id) ? 0.82 : 1);
    L4.push(plant(id, 1 + ((r() * 2) | 0), x, RIDGE(x) + 8 + r() * 16, sc, 0.15, LOOK_FAR, 0.45, undefined, {flat: true, res: FAR_RES, deferLook}));
    await maybeYield();
  }
  L4.sort((a, b) => a.base - b.base);
  clearFlatBasesByRes(FAR_RES);

  onProgress?.('crescendo o carvalho e pinheiros…');
  await tick();
  lastYield = performance.now();
  // the one oak: ancient, thick brown trunk, wide low crown on the knoll where the path ends
  const hero = mapTree('hero', 4, HERO_X, HERO_BASE, 1.16, parY(HERO_BASE), LOOK_MID);
  attachHero(hero, winter);
  clearBasesByRes(2);
  await maybeYield();
  // a grove gathers around the old oak: a tall linden companion on the right (or Christmas pine in Dec),
  // plus staggered pines and broadleaves at varied depths (avoiding a flat row).
  const rightCompanion = xmas
    ? plant('christmasPine', 2, HERO_X + 358, HERO_BASE + 12, 0.78, parY(HERO_BASE + 12), LOOK_MID, 1.05, undefined, deferLook ? {deferLook: true} : undefined)
    : mapTree('linden', 2, HERO_X + 358, HERO_BASE + 12, 0.74, parY(HERO_BASE + 12), LOOK_MID, 1.05, {girth: 1.35});
  await maybeYield();
  const makeLeftPine = () => mapTree('pineTall', 1, HERO_X - 435, HERO_BASE + 30, 0.64, parY(HERO_BASE + 30), LOOK_MID, 1.0, xmas ? {ornaments: true} : undefined);
  const makeRightPine = () => mapTree('pineTall', 2, HERO_X + 615, HERO_BASE + 40, 0.68, parY(HERO_BASE + 40), LOOK_MID, 1.05, xmas ? {ornaments: true} : undefined);
  const makeFarPine = () => mapTree('pine', 2, HERO_X + 885, HERO_BASE + 52, 0.72, parY(HERO_BASE + 52), LOOK_MID, 1.0);
  const xmasLeftPine = xmas ? makeLeftPine() : null;
  const xmasRightPine = xmas ? makeRightPine() : null;
  const xmasFarPine = xmas ? makeFarPine() : null;
  const L23ShrubSpecs: [string, number, number, number, number][] = [
    ['shrub', 1, HERO_X - 205, HERO_BASE + 8, 0.5],
    ['shrubDry', 3, HERO_X - 96, HERO_BASE + 14, 0.34],
    ['shrub', 3, HERO_X + 168, HERO_BASE + 10, 0.42],
    ['shrubDry', 2, HERO_X + 246, HERO_BASE + 16, 0.3],
    ['shrub', 2, HERO_X - 330, HERO_BASE + 22, 0.4],
    ['shrubDry', 1, HERO_X + 318, HERO_BASE + 26, 0.34],
    ['shrubDry', 1, pathX(782) + pathHW(782) + 38, 782, 0.44],
    ['shrubDry', 2, pathX(842) - pathHW(842) - 46, 842, 0.56],
    ['shrubDry', 3, pathX(916) - pathHW(916) - 88, 916, 0.66],
  ];
  const L23Shrubs: HTree[] = [];
  for (const [id, seed, x, base, sc] of keepSubset(L23ShrubSpecs, shrubMul)) {
    L23Shrubs.push(mapTree(id, seed, x, base, sc, parY(base), LOOK_MID));
    await maybeYield();
  }
  if (shrubMul > 1) {
    const sr2 = rng(7409), nEx = Math.round(18 * (shrubMul - 1));
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
      const y = 746 + sr2() * 154, x = -30 + sr2() * (W + 170);
      if (Math.abs(x - pathX(y)) < pathHW(y) + 28) continue;
      if (Math.abs(x - HERO_X) < 60 && y < HERO_BASE + 16) continue;
      const sc = (0.28 + 0.36 * clamp((y - 740) / 180)) * (0.85 + sr2() * 0.3);
      const id = sr2() < 0.55 ? 'shrub' : 'shrubDry', seed = 1 + ((sr2() * 3) | 0);
      L23Shrubs.push(mapTree(id, seed, x, y, sc, parY(y), LOOK_MID));
      await maybeYield();
      i++;
    }
  }
  const coreGrove: HTree[] = xmas
    ? [hero, rightCompanion, xmasLeftPine!, xmasRightPine!]
    : [hero, rightCompanion];
  const extraGroveSpecs: (() => HTree)[] = [
    () => mapTree('birch', 2, HERO_X - 245, HERO_BASE + 6, 0.48, parY(HERO_BASE + 6), LOOK_MID),
    ...(!xmas ? [makeLeftPine] : []),
    () => mapTree('oak', 2, HERO_X - 585, HERO_BASE + 4, 0.44, parY(HERO_BASE + 4), LOOK_MID, 1.0, {girth: 1.25}),
    () => mapTree('pine', 3, HERO_X - 340, HERO_BASE + 54, 0.66, parY(HERO_BASE + 54), LOOK_MID, 1.0),
    () => mapTree('faded', 1, HERO_X - 695, HERO_BASE + 44, 0.54, parY(HERO_BASE + 44), LOOK_MID),
    ...(!xmas ? [makeRightPine] : []),
    () => mapTree('teal', 3, HERO_X + 755, HERO_BASE + 8, 0.50, parY(HERO_BASE + 8), LOOK_MID, 1.05),
    () => xmasFarPine ?? makeFarPine(),
    () => mapTree('gold', 1, HERO_X + 490, HERO_BASE + 2, 0.44, parY(HERO_BASE + 2), LOOK_MID),
    () => mapTree('poplar', 2, HERO_X + 1015, HERO_BASE + 18, 0.55, parY(HERO_BASE + 18), LOOK_MID),
  ];
  const groveFrac = treeMul < 1 ? clamp((treeMul - 0.15) / 0.85, 0, 1) : 1;
  const L23ExtraTrees: HTree[] = [];
  for (const fn of keepSubset(extraGroveSpecs, groveFrac)) {
    L23ExtraTrees.push(fn());
    await maybeYield();
  }
  if (treeMul > 1) {
    const tr2 = rng(7309), nEx = Math.round(10 * (treeMul - 1));
    const pool = ['pineTall', 'pine', 'oak', 'birch', 'teal', 'linden', 'gold', 'poplar'];
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
      const left = i % 2 === 0;
      const x = left ? -40 + tr2() * (HERO_X - 170) : HERO_X + 230 + tr2() * (W - HERO_X - 90);
      const base = HERO_BASE + 4 + tr2() * 56;
      if (onPath(x, base, 0.6) || Math.abs(x - (HERO_X + 358)) < 48 || Math.abs(x - HERO_X) < 160) continue;
      const id = pool[(tr2() * pool.length) | 0], seed = 1 + ((tr2() * 3) | 0), sc = 0.40 + tr2() * 0.28;
      L23ExtraTrees.push(mapTree(id, seed, x, base, sc, parY(base), LOOK_MID));
      await maybeYield();
      i++;
    }
  }
  const L23: HTree[] = [...coreGrove, ...L23ExtraTrees, ...L23Shrubs].sort((a, b) => a.base - b.base);

  // mid-deep: hazy groves and scrub scattered in clusters across the far slope.
  const LOOK_MD: Look = {filter: 'saturate(0.9) brightness(0.98)', hz: 0.18, hzCol: hzMD, blur: 0};
  const md = (id: string, seed: number, xf: number, base: number, sc: number) =>
    mapTree(id, seed, xf * W, base, sc, parY(base), LOOK_MD, 0.8);
  const MDTreeSpecs: [string, number, number, number, number][] = [
    ['pineTall', 1, 0.025, 704, 0.27], ['teal', 2, 0.062, 728, 0.31], ['linden', 3, 0.095, 709, 0.25],
    ['pine', 2, 0.148, 734, 0.33], ['pineTall', 3, 0.225, 706, 0.26],
    ['poplar', 1, 0.262, 724, 0.30], ['birch', 2, 0.312, 736, 0.31], ['oak', 2, 0.348, 712, 0.24],
    ['pineTall', 2, 0.558, 705, 0.26], ['fir', 3, 0.608, 729, 0.32], ['poplar', 2, 0.642, 711, 0.26],
    ['pine', 1, 0.742, 735, 0.33], ['gold', 1, 0.785, 708, 0.25], ['birch', 1, 0.858, 726, 0.29],
    ['pineTall', 1, 0.918, 707, 0.27], ['spread', 2, 0.968, 732, 0.32],
  ];
  const MDShrubSpecs: [string, number, number, number, number][] = [
    ['shrub', 1, 0.2, 716, 0.42], ['shrubDry', 2, 0.24, 722, 0.32],
    ['shrub', 3, 0.7, 720, 0.4], ['shrubDry', 1, 0.765, 726, 0.3],
    ['shrubDry', 2, 0.855, 716, 0.34], ['shrub', 2, 0.915, 723, 0.3],
    ['shrub', 2, 1.03, 719, 0.36],
  ];
  const MD: HTree[] = [];
  for (const [id, s, xf, b, sc] of keepSubset(MDTreeSpecs, treeMul)) {
    MD.push(md(id, s, xf, b, sc));
    await maybeYield();
  }
  for (const [id, s, xf, b, sc] of keepSubset(MDShrubSpecs, shrubMul)) {
    MD.push(md(id, s, xf, b, sc));
    await maybeYield();
  }
  if (treeMul > 1) {
    const tr1 = rng(7301), nEx = Math.round(18 * (treeMul - 1));
    const pool = ['pineTall', 'pine', 'fir', 'teal', 'oak', 'birch', 'linden', 'gold', 'poplar'];
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 8; tries++) {
      const xf = -0.02 + tr1() * 1.08, x = xf * W;
      if (Math.abs(x - HERO_X) < 105) continue;
      const base = 702 + tr1() * 34, id = pool[(tr1() * pool.length) | 0], seed = 1 + ((tr1() * 3) | 0);
      MD.push(md(id, seed, xf, base, 0.23 + tr1() * 0.12));
      await maybeYield();
      i++;
    }
  }
  if (shrubMul > 1) {
    const sr1 = rng(7401), nEx = Math.round(14 * (shrubMul - 1));
    for (let i = 0; i < nEx; i++) {
      const xf = -0.02 + sr1() * 1.07, base = 714 + sr1() * 20;
      const id = sr1() < 0.55 ? 'shrub' : 'shrubDry', seed = 1 + ((sr1() * 3) | 0);
      MD.push(md(id, seed, xf, base, 0.28 + sr1() * 0.16));
      await maybeYield();
    }
  }
  MD.sort((a, b) => a.base - b.base);
  clearBasesByRes(0.75);

  // mid-foreground meadow: scattered trees and shrubs breaking up the open mid-ground on both sides of the path.
  const L2TreeSpecs: [string, number, number, number, number][] = [
    ['oak', 1, 0.665 * W, 848, 0.72],
    ['gold', 2, 0.285 * W, 850, 0.68],
    ['fir', 2, 0.905 * W, 858, 0.76],
    ['linden', 1, 0.745 * W, 882, 0.78],
    ['pine', 1, 0.105 * W, 886, 0.76],
  ];
  const L2ShrubSpecs: [string, number, number, number, number][] = [
    ['shrub', 2, 0.625 * W, 860, 0.56],
    ['shrub', 3, 0.23 * W, 868, 0.54],
    ['shrubDry', 1, 0.825 * W, 876, 0.50],
  ];
  const L2: HTree[] = [];
  for (const [id, s, x, b, sc] of keepSubset(L2TreeSpecs, treeMul < 1 ? clamp((treeMul - 0.1) / 0.9, 0, 1) : 1)) {
    L2.push(mapTree(id, s, x, b, sc, parY(b), LOOK_MID));
    await maybeYield();
  }
  for (const [id, s, x, b, sc] of keepSubset(L2ShrubSpecs, shrubMul)) {
    L2.push(mapTree(id, s, x, b, sc, parY(b), LOOK_MID));
    await maybeYield();
  }
  if (treeMul > 1) {
    const trMid = rng(7351), nEx = Math.round(6 * (treeMul - 1));
    const pool = ['oak', 'birch', 'linden', 'pine', 'fir', 'teal', 'gold'];
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
      const y = 846 + trMid() * 58, x = -20 + trMid() * (W + 140);
      if (Math.abs(x - pathX(y)) < pathHW(y) + 95) continue;
      if (x > HERO_X - 200 && x < HERO_X + 210) continue;
      const id = pool[(trMid() * pool.length) | 0], seed = 1 + ((trMid() * 3) | 0);
      const sc = 0.68 + 0.18 * clamp((y - 846) / 60) + (trMid() - 0.5) * 0.08;
      L2.push(mapTree(id, seed, x, y, sc, parY(y), LOOK_MID));
      await maybeYield();
      i++;
    }
  }
  L2.sort((a, b) => a.base - b.base);

  // near framing & foreground: scattered closer to the camera on both flanks, leaving the path and hero oak clear.
  const L1TreeSpecs: [string, number, number, number, number][] = [
    ['birch', 1, 0.175 * W, 942, 0.86],
    ['poplar', 2, 0.59 * W, 954, 0.90],
    ['spread', 2, 1.005 * W, 958, 1.04],
    ['lean', 2, 0.045 * W, 986, 1.04],
    ['oak', 3, 0.835 * W, 988, 1.04],
  ];
  const L1ShrubSpecs: [string, number, number, number, number][] = [
    ['shrub', 2, 0.055 * W, H * (1 - 0.11), 0.98],
    ['shrubDry', 2, 0.145 * W, H * (1 - 0.115), 0.72],
    ['shrub', 3, 1.015 * W, H * (1 - 0.1), 0.92],
    ['shrubDry', 1, 0.935 * W, H * (1 - 0.1), 0.62],
    ['shrubDry', 2, 0.79 * W, H * (1 - 0.085), 0.66],
    ['shrub', 1, 0.86 * W, H * (1 - 0.075), 0.7],
  ];
  const L1: HTree[] = [];
  for (const [id, s, x, b, sc] of keepSubset(L1TreeSpecs, treeMul < 1 ? clamp(treeMul, 0.4, 1) : 1)) {
    L1.push(mapTree(id, s, x, b, sc, parY(b), LOOK_NEAR));
    await maybeYield();
  }
  if (treeMul > 1) {
    const trFg = rng(7379), nEx = Math.round(5 * (treeMul - 1));
    const pool = ['oak', 'birch', 'teal', 'linden', 'pine', 'poplar'];
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 12; tries++) {
      const y = 935 + trFg() * 72, x = -20 + trFg() * (W + 160);
      if (Math.abs(x - pathX(y)) < pathHW(y) + 120) continue;
      if (x > HERO_X - 210 && x < HERO_X + 200) continue;
      const id = pool[(trFg() * pool.length) | 0], seed = 1 + ((trFg() * 3) | 0);
      const sc = 0.86 + 0.22 * clamp((y - 935) / 75) + (trFg() - 0.5) * 0.08;
      L1.push(mapTree(id, seed, x, y, sc, parY(y), LOOK_NEAR));
      await maybeYield();
      i++;
    }
  }
  for (const [id, s, x, b, sc] of keepSubset(L1ShrubSpecs, shrubMul)) {
    L1.push(mapTree(id, s, x, b, sc, parY(b), LOOK_NEAR));
    await maybeYield();
  }
  if (shrubMul > 1) {
    const sr3 = rng(7417), nEx = Math.round(10 * (shrubMul - 1));
    for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
      const y = 925 + sr3() * 95, x = -20 + sr3() * (W + 180);
      if (Math.abs(x - pathX(y)) < pathHW(y) + 65) continue;
      const id = sr3() < 0.55 ? 'shrub' : 'shrubDry', seed = 1 + ((sr3() * 3) | 0);
      L1.push(mapTree(id, seed, x, y, 0.55 + sr3() * 0.4, parY(y), LOOK_NEAR));
      await maybeYield();
      i++;
    }
  }
  L1.sort((a, b) => a.base - b.base);
  clearBases();

  onProgress?.('semeando o gramado…');
  await tick();
  lastYield = performance.now();

  // torn leaves, released through the gust wave each loop (4-16 s), riding the same wind
  const lr = rng(5150), leafMul = hallow ? 1.45 : autumn ? 1.7 : winter ? 0.15 : 1;
  const leavesFor = (Ts: HTree[]) => {
    const out: FLeaf[] = [];
    for (const T of Ts) {
      if (T.flat) continue;
      if (SPECIES[T.id]?.foliage === 0) continue;
      const n = Math.round((6 + 16 * T.m) * leafMul);
      for (let i = 0; i < n; i++) {
        const tr = lr() < 0.8 ? 4.2 + lr() * 6.8 : 11.5 + lr() * 4.5;
        const a = lr() * 6.283, d = Math.sqrt(lr());
        out.push({T, u: T.ccx + Math.cos(a) * d * T.cr * 0.8, v: T.ccy + Math.sin(a) * d * T.ry * 0.6, tr, col: T.cols2[(lr() * T.cols2.length) | 0],
          s: (6 + lr() * 4) * T.m * 1.15, fr: 1.6 + lr() * 2.4, ph: lr() * 6.28, vx: (300 + lr() * 220) * (T.m / 0.6), vy: (18 + lr() * 34) * (T.m / 0.6)});
      }
    }
    return out;
  };
  const christmasLights: ChristmasLight[] = [];
  const christmasStars: ChristmasStar[] = [];
  if (xmas || newYear) {
    const xr = rng(xmas ? 1225 : 1231);
    const WARM: [number, number, number][] = xmas
      ? [[1.0, 0.86, 0.48], [1.0, 0.95, 0.76], [1.0, 0.72, 0.34]]
      : [[1.0, 0.94, 0.72], [1.0, 0.82, 0.38], [1.0, 0.98, 0.94], [1.0, 0.86, 0.76]];
    if (xmas) {
      const PAL: [number, number, number][] = [
        [1.0, 0.84, 0.42], [1.0, 0.24, 0.22], [0.25, 0.95, 0.48], [1.0, 0.96, 0.84], [0.45, 0.82, 1.0],
      ];
      const coneHalfW = (T: HTree, v: number) => {
        const sp = SPECIES[T.id], dy = (v - T.ccy) / (v < T.ccy ? T.ry : sp.ryB);
        const u = clamp((dy + 1) / 2);
        return T.cr * (0.05 + 0.95 * Math.pow(u, 0.9));
      };
      const findTreeApex = (T: HTree): {u: number; v: number; piece?: HPiece} => {
        let bestU = T.ccx, bestV = 1e9, bestPiece: HPiece | undefined;
        for (const P of T.pieces) {
          if (P.y - P.pad / T.s > bestV) continue;
          const c = P.c, ctx = c.getContext('2d');
          if (!ctx) continue;
          const img = ctx.getImageData(0, 0, c.width, c.height).data;
          for (let py = 0; py < c.height; py++) {
            const candV = P.y + (py + 0.5 - P.pad) / T.s;
            if (candV >= bestV) break;
            let sumX = 0, cnt = 0;
            const rowEnd = Math.min(c.height, py + 4);
            for (let ry = py; ry < rowEnd; ry++) {
              const off = ry * c.width * 4;
              for (let px = 0; px < c.width; px++) {
                if (img[off + px * 4 + 3] > 40) { sumX += px; cnt++; }
              }
            }
            if (cnt > 0) {
              bestV = candV;
              bestU = P.x + (sumX / cnt + 0.5 - P.pad) / T.s;
              bestPiece = P;
              break;
            }
          }
        }
        return bestV < 1e8 ? {u: bestU, v: bestV, piece: bestPiece} : {u: T.ccx, v: T.top + 14};
      };
      const findClusterPiece = (T: HTree, u: number, v: number): HPiece | undefined => {
        for (let i = T.pieces.length - 1; i >= 0; i--) {
          const P = T.pieces[i];
          if (P.kind !== 'cluster') continue;
          const wU = (P.c.width - 2 * P.pad) / T.s, hU = (P.c.height - 2 * P.pad) / T.s;
          if (u >= P.x && u <= P.x + wU && v >= P.y && v <= P.y + hU) return P;
        }
        return undefined;
      };
      const dressPine = (T: HTree, rows: number, perRow: number, sBase: number, pal: [number, number, number][], withStar: boolean, starS: number) => {
        if (withStar) {
          const apex = findTreeApex(T);
          christmasStars.push({T, u: apex.u, v: apex.v + 4, piece: apex.piece, s: starS, ph: xr() * 6.28});
        }
        const v0 = T.top + 88, v1 = 975;
        for (let row = 0; row < rows; row++) {
          const vb = v0 + (v1 - v0) * ((row + 0.35) / rows);
          const cnt = Math.max(3, Math.round(perRow * (0.45 + 0.75 * (row / Math.max(1, rows - 1)))));
          for (let k = 0; k < cnt; k++) {
            const frac = cnt === 1 ? 0.5 : k / (cnt - 1);
            const span = coneHalfW(T, vb) * 0.78;
            const u = T.ccx + (frac * 2 - 1) * span + (xr() - 0.5) * 14;
            const sag = Math.sin(frac * Math.PI) * 26;
            const v = vb + sag + (xr() - 0.5) * 12;
            christmasLights.push({T, u, v, piece: findClusterPiece(T, u, v), col: pal[(row + k) % pal.length], s: sBase * (0.85 + xr() * 0.35), ph: xr() * 6.28, freq: 1.4 + xr() * 1.8});
          }
        }
      };
      dressPine(rightCompanion, 7, 11, 1.08, PAL, true, 1.15);
      dressPine(xmasLeftPine!, 5, 7, 0.95, [PAL[0], PAL[1], PAL[3]], true, 0.72);
      dressPine(xmasRightPine!, 5, 7, 0.95, [PAL[0], PAL[1], PAL[3]], true, 0.72);
      if (L23.includes(xmasFarPine!)) dressPine(xmasFarPine!, 4, 6, 0.9, [PAL[0], PAL[3]], false, 0);
    }
    // warm fairy lights woven across the hero oak's boughs (Christmas & New Year's Eve)
    const heroLights = newYear ? 68 : 56;
    const heroRadMax = newYear ? 0.72 : 0.86;
    const heroLightScale = newYear ? 0.64 : 0.78;
    for (let i = 0; i < heroLights; i++) {
      const a = xr() * Math.PI * 2, rad = Math.sqrt(xr()) * heroRadMax;
      const u = hero.ccx + Math.cos(a) * rad * hero.cr;
      const v = clamp(hero.ccy + Math.sin(a) * rad * hero.ry * 0.82, hero.top + 85, 845);
      christmasLights.push({T: hero, u, v, col: WARM[i % WARM.length], s: heroLightScale + xr() * 0.28, ph: xr() * 6.28, freq: 1.1 + xr() * 1.4});
    }
    // cozy fairy lights across foreground/root shrubs
    for (const sh of [L23Shrubs[0], L23Shrubs[2], L23Shrubs[6], ...L1.filter((t) => t.cls === 'shrub').slice(0, 2)]) {
      if (!sh) continue;
      for (let i = 0; i < 8; i++) {
        const u = sh.ccx + ((i / 7) * 2 - 1) * sh.cr * 0.68 + (xr() - 0.5) * 18;
        const v = sh.ccy - sh.ry * (0.15 + xr() * 0.45);
        christmasLights.push({T: sh, u, v, col: WARM[i % WARM.length], s: 0.75 + xr() * 0.25, ph: xr() * 6.28, freq: 1.2 + xr() * 1.4});
      }
    }
  }
  const pumpkins: Pumpkin[] = [];
  if (hallow) {
    const pr = rng(1031);
    const addPumpkin = (x: number, y: number, s: number, variant: 0 | 1 | 2 | 3 | 4 | 5, layer: 'L23' | 'L2' | 'L1', rot?: number) => {
      pumpkins.push({x, y, s, variant, rot: rot ?? (pr() - 0.5) * 0.12, ph: pr() * 6.28, par: parY(y), layer});
    };
    // clusters around the hero oak's roots & knoll
    addPumpkin(HERO_X - 76, HERO_BASE + 12, 0.66, 0, 'L23', -0.05);
    addPumpkin(HERO_X - 44, HERO_BASE + 18, 0.45, 5, 'L23', 0.07);
    addPumpkin(HERO_X + 66, HERO_BASE + 12, 0.64, 1, 'L23', 0.04);
    addPumpkin(HERO_X + 106, HERO_BASE + 18, 0.54, 4, 'L23', -0.06);
    addPumpkin(HERO_X - 242, HERO_BASE + 16, 0.60, 2, 'L23', 0.05);
    addPumpkin(HERO_X - 274, HERO_BASE + 21, 0.42, 5, 'L23', -0.08);
    // cozy pair by the trail lantern & upper path
    addPumpkin(pathX(778) + pathHW(778) + 22, 778, 0.68, 3, 'L23', -0.04);
    addPumpkin(pathX(806) - pathHW(806) - 54, 806, 0.72, 0, 'L23', 0.05);
    addPumpkin(pathX(814) - pathHW(814) - 24, 814, 0.48, 5, 'L23', -0.06);
    // mid-ground path clusters (L2 depth band)
    addPumpkin(pathX(864) + pathHW(864) + 34, 864, 0.92, 2, 'L2', -0.05);
    addPumpkin(pathX(873) + pathHW(873) + 78, 873, 0.64, 4, 'L2', 0.07);
    addPumpkin(pathX(890) - pathHW(890) - 34, 890, 0.88, 1, 'L2', 0.04);
    // foreground path clusters (L1)
    addPumpkin(pathX(932) - pathHW(932) - 38, 932, 1.06, 0, 'L1', -0.05);
    addPumpkin(pathX(962) + pathHW(962) + 42, 962, 1.16, 1, 'L1', 0.05);
    addPumpkin(pathX(992) + pathHW(992) + 114, 992, 1.14, 4, 'L1', -0.04);
    addPumpkin(pathX(1002) + pathHW(1002) + 64, 1002, 0.78, 2, 'L1', 0.06);
    addPumpkin(pathX(996) - pathHW(996) - 52, 996, 1.28, 3, 'L1', 0.04);
    addPumpkin(pathX(1004) - pathHW(1004) - 104, 1004, 0.84, 5, 'L1', -0.07);
    pumpkins.sort((a, b) => a.y - b.y);
  }
  const skip = (x: number, y: number, q: number) => onPath(x, y, q);
  const gw = W + PAN * 1.5 + 160, nk = gw / 2470 * 0.8, gk = winter ? 0.34 : 1;
  const skyBare = skyCanvas(false, deferLook);
  const sky = deferLook ? skyBare : skyCanvas();
  await maybeYield();
  const cloudsW = W + 1000, cloudsH = HOR + 40;
  const clouds = cloudDeck(cloudsW, cloudsH, [
    [900, HOR - 62, 1.35, 0.05, 0.85],
    [2060, HOR - 55, 1.6, 0.04, 1.0],
    [1400, HOR - 40, 2.45, 0.02, 1.35],
  ], SUN, 900, deferLook);
  const cirrus = cirrusDeck(W, HOR, 912, deferLook);
  await maybeYield();
  const hillsY = deferLook ? 420 : 0;
  const hills = hillsCanvas(season, hillsY, deferLook ? 760 : H);
  await maybeYield();
  const ridgeY = deferLook ? 660 : 0;
  const ridge: [HTMLCanvasElement, HTMLCanvasElement] = [ridgeCanvas(false, season, ridgeY, deferLook ? 760 : H), ridgeCanvas(true, season, ridgeY, deferLook ? 760 : H)];
  await maybeYield();
  const groundY = deferLook ? HOR - 40 : 0;
  const ground = groundCanvas(season, groundY);
  await maybeYield();
  const rays: [HTMLCanvasElement, HTMLCanvasElement] = [raysCanvas(55, deferLook), raysCanvas(56, deferLook)];
  const tsh = poolShadowTex();
  await maybeYield();
  const back = makeBlades({seed: 21, w: gw, y0: HOR + 6, y1: 800, n: Math.round(1600 * nk * gk), size0: 5, size1: 14, par: parY, hz: 0.2, hazeCol: hzNear, season, skip, gpuOnly: deferLook});
  const tuftA = makeBlades({seed: 26, w: gw, y0: HOR - 2, y1: 735, n: Math.round(2600 * nk * gk), size0: 3, size1: 6, par: parY, hz: 0.24, hazeCol: hzNear, season, skip, clumps: 300, gpuOnly: deferLook});
  const tuftB = makeBlades({seed: 27, w: gw, y0: 735, y1: 772, n: Math.round(2600 * nk * gk), size0: 5, size1: 10, par: parY, hz: 0.16, hazeCol: hzNear, season, skip, clumps: 240, gpuOnly: deferLook});
  await maybeYield();
  const tuftC = makeBlades({seed: 28, w: gw, y0: 772, y1: 806, n: Math.round(2200 * nk * gk), size0: 9, size1: 16, par: parY, hz: 0.1, hazeCol: hzNear, season, skip, clumps: 170, gpuOnly: deferLook});
  const mid = makeBlades({seed: 22, w: gw, y0: 796, y1: 845, n: Math.round(1150 * nk * gk), size0: 14, size1: 20, par: parY, hz: 0.05, hazeCol: hzNear, season, skip, gpuOnly: deferLook});
  const midFront = makeBlades({seed: 29, w: gw, y0: 845, y1: 930, n: Math.round(2250 * nk * gk), size0: 20, size1: 30, par: parY, hz: 0.03, hazeCol: hzNear, season, skip, gpuOnly: deferLook});
  await maybeYield();
  const frontA = makeBlades({seed: 23, w: gw, y0: 926, y1: 952, n: Math.round(900 * nk * gk), size0: 30, size1: 36, par: parY, hz: 0, hazeCol: hzNear, season, skip, gpuOnly: deferLook});
  const frontB = makeBlades({seed: 24, w: gw, y0: 952, y1: H + 4, n: Math.round(2600 * nk * gk), size0: 36, size1: 74, par: parY, hz: 0, hazeCol: hzNear, season, skip, gpuOnly: deferLook});
  const fg = makeBlades({seed: 25, w: gw, y0: H - 10, y1: H + 30, n: Math.round(240 * nk * gk), size0: 120, size1: 230, par: () => 1.4, hz: 0, hazeCol: hzNear, season, plain: true, skip, gpuOnly: deferLook});
  return {
    season,
    sky, skyBare, clouds, cirrus, hills, ridge, ridgeBack, ground,
    L4: {trees: L4}, MD: {trees: MD}, L23: {trees: L23}, L2: {trees: L2}, L1: {trees: L1},
    rays, tsh,
    back, tuftA, tuftB, tuftC, mid, midFront, frontA, frontB, fg,
    leaves: leavesFor([...L23, ...L2]),
    christmasLights,
    christmasStars,
    pumpkins,
    skyBareW: W + 60, skyBareH: HOR + 40,
    cloudsW, cloudsH,
    cirrusW: W, cirrusH: HOR,
    hillsY,
    ridgeY,
    ridgeBackY,
    groundY,
    raysW: W + 100, raysH: H,
  };
}

// ---------- per frame ----------
function drawLeaves(g: C2, Ls: FLeaf[], t: number, p: number, blurQ: number) {
  const lt = modT(t), cyc = Math.floor(t / LOOP) * LOOP;
  for (const L of Ls) {
    if (lt < L.tr) continue;
    const T = L.T, x0 = T.x + (L.u - 337) * T.m, y0 = T.base + (L.v - 1066) * T.m;
    const at = (tt: number): [number, number] => {
      const d = Math.max(0, tt - L.tr), carry = L.vx * (windInt(cyc + tt) - windInt(cyc + L.tr));
      return [x0 + carry + 14 * T.m * Math.sin(tt * L.fr * 0.7 + L.ph) - PAN * T.par * p, y0 + L.vy * d + 18 * T.m * Math.sin(tt * L.fr * 0.9 + L.ph) * Math.min(1, d)];
    };
    const [xa, ya] = at(lt);
    if (xa < -60 || xa > W + 60 || ya > H + 40) continue;
    const draw = (tt: number, alpha: number) => {
      const [x, y] = at(tt), flip = Math.cos(tt * L.fr * 1.5 + L.ph), s = L.s;
      g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(tt * L.fr * 0.8 + L.ph); g.scale(1, Math.max(0.12, Math.abs(flip)));
      g.fillStyle = L.col; if (flip < 0) g.filter = 'brightness(0.78)';
      g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.2, -s * 0.8, s, 0); g.quadraticCurveTo(-s * 0.2, s * 0.7, -s, 0); g.fill();
      g.restore();
    };
    for (let q = blurQ; q >= 1; q--) {
      const tb = lt - q * 0.012; if (tb < L.tr) continue;
      const [xb, yb] = at(tb); if (Math.hypot(xa - xb, ya - yb) < 1.5) continue;
      draw(tb, 0.17 * (blurQ + 1 - q) / blurQ);
    }
    draw(lt, 1);
  }
}
function motes(g: C2, t: number, p: number, k: number) {
  if (k <= 0.01) return;
  const r = rng(404);
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = k;
  for (let i = 0; i < 70; i++) {
    const a = 0.35 + r() * 0.9, d = 200 + r() * 900, ph = r() * 6.28, sz = 0.8 + Math.pow(r(), 2) * 2.6, dep = 0.3 + r() * 0.7;
    let x = SUN.x + Math.cos(a) * d + 18 * Math.sin(t * 0.3 + ph) + t * 6 * dep - PAN * p * dep * 0.6;
    const y = SUN.y + Math.sin(a) * d + 12 * Math.sin(t * 0.45 + ph * 1.3) - t * 2.5 * dep;
    x = ((x % (W + 100)) + W + 100) % (W + 100) - 50;
    const al = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.4 + ph * 3))) * Math.max(0.2, 1 - d / 1200);
    g.fillStyle = `rgba(255,242,200,${al * 0.18})`; g.beginPath(); g.arc(x, y, sz * 3, 0, 6.283); g.fill();
    g.fillStyle = `rgba(255,246,214,${al * 0.85})`; g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill();
  }
  g.restore();
}

// layer buffers (full frame), drawn with the camera transform, treated, laid on
const BUF: HTMLCanvasElement[] = [];
const buf = (i: number) => { while (BUF.length <= i) BUF.push(mk(W, H)); const c = BUF[i], k = c.getContext('2d')!; k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.filter = 'none'; k.clearRect(0, 0, W, H); return c; };
function layer(g: C2, draw: (b: C2) => void, treat: (B: HTMLCanvasElement) => HTMLCanvasElement | null) {
  const B = buf(0), b = B.getContext('2d')!;
  b.setTransform(g.getTransform()); draw(b); b.setTransform(1, 0, 0, 1, 0, 0);
  const rim = treat(B);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(B, 0, 0);
  if (rim) { g.globalCompositeOperation = 'screen'; g.drawImage(rim, 0, 0); }
  g.restore();
}
function lightWrap(B: HTMLCanvasElement, col: string, amt: number, soft: number) {
  const E = buf(1), e = E.getContext('2d')!;
  e.drawImage(B, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = col; e.fillRect(0, 0, W, H);
  e.globalCompositeOperation = 'destination-out'; e.filter = 'blur(4px)'; e.drawImage(B, 0, 0); e.filter = 'none';
  const b = B.getContext('2d')!; b.save(); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = amt; b.drawImage(E, 0, 0); b.restore();
  if (soft > 0) { const T = buf(2), tk = T.getContext('2d')!; tk.filter = `blur(${soft}px)`; tk.drawImage(B, 0, 0); tk.filter = 'none'; b.clearRect(0, 0, W, H); b.drawImage(T, 0, 0); }
}
function coreShade(B: HTMLCanvasElement, Ts: HTree[], g: C2, p: number, a: number) {
  const b = B.getContext('2d')!; b.save(); b.setTransform(g.getTransform()); b.globalCompositeOperation = 'source-atop';
  for (const T of Ts) {
    if (T.flat) continue;
    const x = T.x - PAN * T.par * p + (T.ccx - 337) * T.m, y = T.base + (T.ccy + 40 - 1066) * T.m, R = T.cr * T.m * 0.95;
    const cg = b.createRadialGradient(x, y, 0, x, y, R);
    cg.addColorStop(0, `rgba(20,38,76,${a})`); cg.addColorStop(0.6, `rgba(26,50,82,${a * 0.6})`); cg.addColorStop(1, 'rgba(26,50,82,0)');
    b.fillStyle = cg; b.fillRect(x - R, y - R, R * 2, R * 2);
  }
  b.restore();
}
function rimLight(B: HTMLCanvasElement, d: number, a: number, sunX: number) {
  const Rc = buf(1), rk = Rc.getContext('2d')!;
  rk.drawImage(B, 0, 0);
  rk.globalCompositeOperation = 'destination-out';
  rk.save(); rk.beginPath(); rk.rect(0, 0, sunX, H); rk.clip(); rk.drawImage(B, -d, d * 0.7); rk.restore();
  rk.save(); rk.beginPath(); rk.rect(sunX, 0, W - sunX, H); rk.clip(); rk.drawImage(B, d, d * 0.7); rk.restore();
  rk.globalCompositeOperation = 'source-in'; rk.fillStyle = 'rgb(232,226,130)'; rk.fillRect(0, 0, W, H);
  const T = buf(2), tk = T.getContext('2d')!; tk.filter = 'blur(0.8px)'; tk.drawImage(Rc, 0, 0); tk.filter = 'none';
  tk.globalCompositeOperation = 'destination-in'; tk.drawImage(B, 0, 0);
  tk.globalCompositeOperation = 'source-over';
  const O = buf(3), ok = O.getContext('2d')!; ok.globalAlpha = a; ok.drawImage(T, 0, 0);
  return O;
}
function softenBuf(B: HTMLCanvasElement, px: number) {
  const T = buf(2), tk = T.getContext('2d')!; tk.filter = `blur(${px}px)`; tk.drawImage(B, 0, 0); tk.filter = 'none';
  const b = B.getContext('2d')!; b.clearRect(0, 0, W, H); b.drawImage(T, 0, 0);
}

// ---------- shadows, ripples, cloud band ----------
function poolShadowTex() {
  const c = mk(720, 150), g = c.getContext('2d')!, r = rng(4041);
  for (let i = 0; i < 520; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = 360 + Math.cos(a) * d * 330, y = 75 + Math.sin(a) * d * 58 * (1 - 0.45 * Math.max(0, (x - 360) / 330));
    g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, 10 + r() * 22, 4 + r() * 8, (r() - 0.5) * 0.5, 0, Math.PI * 2); g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 110; i++) { const x = 60 + r() * 600, y = 25 + r() * 100; g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`; g.beginPath(); g.ellipse(x, y, 3 + r() * 9, 2 + r() * 4, 0, 0, Math.PI * 2); g.fill(); }
  g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(50,82,110)'; g.fillRect(0, 0, c.width, c.height);
  const o = mk(c.width, c.height), og = o.getContext('2d')!; og.filter = 'blur(4px)'; og.drawImage(c, 0, 0);
  releaseCanvas(c);
  return o;
}
function shadowPools(g: C2, Ts: HTree[], tex: HTMLCanvasElement, t: number, p: number, alpha: number) {
  const B = buf(4), b = B.getContext('2d')!; b.setTransform(g.getTransform());
  for (const T of Ts) {
    const x = T.x - PAN * T.par * p; if (x < -900 || x > W + 900) continue;
    const R = T.cr * T.m * (T.flat ? 0.7 : T.cls === 'hero' ? 1.25 : 1), G = wind(x, t);
    b.save(); b.translate(x - R * 0.35 + R * 0.03 * noise1(t * 0.7 + T.ph) + G * R * 0.03, T.base + 2); b.rotate(0.2);
    b.globalAlpha = 0.9; b.drawImage(tex, 0, -R * 0.2, R * 2.7, R * 0.46);
    b.restore();
  }
  b.setTransform(1, 0, 0, 1, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.drawImage(B, 0, 0); g.restore();
}
function drawRipples(g: C2, t: number) {
  const e = rippleEnv(t); if (e <= 0) return;
  g.save(); g.globalCompositeOperation = 'soft-light';
  for (let y = HOR; y < H; y += 8) {
    const k = (y - HOR) / (H - HOR), A = e * (0.16 + 0.2 * k);
    const gr = g.createLinearGradient(-200, 0, W + 200, 0);
    for (let i = 0; i <= 24; i++) {
      const x = -200 + i * (W + 400) / 24, v = ripple(x, y, t, HOR);
      gr.addColorStop(i / 24, v >= 0 ? `rgba(255,250,205,${Math.min(1, v) * A})` : `rgba(20,50,40,${Math.min(1, -v) * A * 1.3})`);
    }
    g.fillStyle = gr; g.fillRect(-200, y, W + 400, 9);
  }
  g.restore();
}
function bandAt(t: number) {
  const u = clamp((modT(t) - 12.9) / 4.6); if (u <= 0 || u >= 1) return null;
  const e = u * u * (3 - 2 * u) * 0.3 + u * 0.7;
  return {cx: -1150 + e * (W + 2300), a: Math.min(1, u * 7, (1 - u) * 7)};
}
function paintBand(k: C2, b: {cx: number; a: number}) {
  k.setTransform(1, 0, 0, 1, 0, 0);
  for (const [dx, wd, al, rot] of [[0, 820, 0.52, 0.42], [-180, 520, 0.22, 0.5], [230, 420, 0.18, 0.36]] as const) {
    k.save(); k.translate(b.cx + dx, H * 0.6); k.rotate(rot);
    const gr = k.createLinearGradient(-wd / 2, 0, wd / 2, 0);
    gr.addColorStop(0, 'rgba(84,100,148,0)'); gr.addColorStop(0.3, `rgba(84,100,148,${al * b.a})`); gr.addColorStop(0.68, `rgba(84,100,148,${al * b.a})`); gr.addColorStop(1, 'rgba(84,100,148,0)');
    k.fillStyle = gr; k.fillRect(-wd / 2, -1800, wd, 3600); k.restore();
  }
}
function featherCut(k: C2, keepBelow: boolean) {
  k.save(); k.globalCompositeOperation = 'destination-out';
  const a = HOR - 120, b = HOR - 40, gr = k.createLinearGradient(0, a, 0, b);
  gr.addColorStop(0, `rgba(0,0,0,${keepBelow ? 1 : 0})`); gr.addColorStop(1, `rgba(0,0,0,${keepBelow ? 0 : 1})`);
  k.fillStyle = gr; k.fillRect(0, a, W, b - a);
  k.fillStyle = '#000'; if (keepBelow) k.fillRect(0, 0, W, a); else k.fillRect(0, b, W, H - b);
  k.restore();
}
function bandOnLayer(B: HTMLCanvasElement, t: number) {
  const cb = bandAt(t); if (!cb) return;
  const T = buf(2), tk = T.getContext('2d')!; paintBand(tk, cb); featherCut(tk, false);
  tk.globalCompositeOperation = 'destination-in'; tk.drawImage(B, 0, 0);
  const b = B.getContext('2d')!; b.save(); b.globalCompositeOperation = 'multiply'; b.drawImage(T, 0, 0); b.restore();
}

let FG: HTMLCanvasElement | null = null, BLM: HTMLCanvasElement | null = null, HAL: HTMLCanvasElement | null = null, GRAIN: HTMLCanvasElement | null = null;
export type HillOpts = {only: number; rays: boolean; band: boolean; motes: boolean; post: boolean; grain: boolean; tufts?: boolean};
export const HILL_DEFAULT: HillOpts = {only: -1, rays: true, band: true, motes: true, post: true, grain: true, tufts: true};

export function compositeHill(out: HTMLCanvasElement, S: Hill, t: number, O: HillOpts = HILL_DEFAULT) {
  const g = out.getContext('2d')!, on = (i: number) => O.only < 0 || O.only === i, solo = O.only >= 0;
  const {p, z} = camera(t), tm = modT(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W * 0.5, H * 0.62); g.scale(z, z); g.translate(-W * 0.5, -H * 0.62);
  const sunX = (SUN.x - PAN * 0.03 * p - W * 0.5) * z + W * 0.5;
  if (on(0)) {
    g.drawImage(S.sky, -PAN * 0.03 * p, 0);
    // clouds breathe downwind and back (periodic, so the loop has no cut)
    const drift = 34 * Math.sin(2 * Math.PI * tm / LOOP) + 10 * Math.sin(2 * Math.PI * tm / 8);
    g.drawImage(S.clouds, -380 + drift - PAN * 0.05 * p, 0);
    g.drawImage(S.hills, -PAN * 0.08 * p, 0);
  }
  if (on(1)) {
    g.drawImage(S.ridge[0], -PAN * 0.15 * p, 0);
    g.drawImage(S.ridgeBack, -PAN * 0.15 * p, 0);
    layer(g, (b) => { for (const T of S.L4.trees) drawTree(b, T, t, p, PAN); }, (B) => { lightWrap(B, '#bcd4e2', 0.5, 0.45); return null; });
    g.drawImage(S.ridge[1], -PAN * 0.15 * p, 0);
  }
  if (on(2)) {
    for (let y = HOR - 40; y < H; y += 12) { const h = Math.min(13, H - y); g.drawImage(S.ground, 0, y, S.ground.width, h, -PAN * parY(y + 6) * p, y, S.ground.width, h); }
    drawBlades(g, S.back, t, p, PAN);
    if (O.tufts !== false) drawBlades(g, S.tuftA, t, p, PAN);
    shadowPools(g, S.MD.trees, S.tsh, t, p, 0.4);
    layer(g, (b) => { for (const T of S.MD.trees) drawTree(b, T, t, p, PAN); },
      (B) => { lightWrap(B, '#c8dde6', 0.42, 0.2); coreShade(B, S.MD.trees, g, p, 0.1); const rim = rimLight(B, 1.4, 0.4, sunX); if (O.band) bandOnLayer(B, t); return rim; });
  }
  if (on(3)) {
    shadowPools(g, [...S.L23.trees], S.tsh, t, p, 0.55);
    layer(g, (b) => { for (const T of S.L23.trees) drawTree(b, T, t, p, PAN); },
      (B) => { lightWrap(B, '#d6ebee', 0.35, 0); coreShade(B, S.L23.trees, g, p, 0.16); const rim = rimLight(B, 2.0, 0.55, sunX); if (O.band) bandOnLayer(B, t); return rim; });
    if (O.tufts !== false) { drawBlades(g, S.tuftB, t, p, PAN); drawBlades(g, S.tuftC, t, p, PAN); }
    drawLeaves(g, S.leaves, t, p, 3);
    drawBlades(g, S.mid, t, p, PAN);
    shadowPools(g, S.L2.trees, S.tsh, t, p, 0.58);
    layer(g, (b) => { for (const T of S.L2.trees) drawTree(b, T, t, p, PAN); },
      (B) => { lightWrap(B, '#d8ecee', 0.24, 0); coreShade(B, S.L2.trees, g, p, 0.22); const rim = rimLight(B, 2.2, 0.58, sunX); if (O.band) bandOnLayer(B, t); return rim; });
    drawBlades(g, S.midFront, t, p, PAN);
    drawRipples(g, t);
    if (O.rays && !solo) {
      g.save(); g.globalCompositeOperation = 'screen';
      const k = 0.5 + 0.5 * Math.sin(2 * Math.PI * tm / 12), shim = 0.84 + 0.16 * noise1(t * 1.1), rx = -PAN * 0.05 * p + 6 * Math.sin(t * 0.3);
      g.globalAlpha = (0.32 + 0.16 * k) * shim; g.drawImage(S.rays[0], rx, 0);
      g.globalAlpha = (0.32 + 0.16 * (1 - k)) * shim; g.drawImage(S.rays[1], rx, 0);
      g.restore();
    }
    drawBlades(g, S.frontA, t, p, PAN);
  }
  if (on(4)) {
    shadowPools(g, S.L1.trees, S.tsh, t, p, 0.6);
    layer(g, (b) => { for (const T of S.L1.trees) drawTree(b, T, t, p, PAN); },
      (B) => { coreShade(B, S.L1.trees, g, p, 0.3); const rim = rimLight(B, 2.6, 0.6, sunX); softenBuf(B, 1.1); if (O.band) bandOnLayer(B, t); return rim; });
    drawBlades(g, S.frontB, t, p, PAN);
    drawLeaves(g, S.leaves, t, p, 4);
    const cb = O.band && !solo ? bandAt(t) : null;
    if (cb) {
      const T = buf(2), tk = T.getContext('2d')!; paintBand(tk, cb); featherCut(tk, true);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(T, 0, 0); g.restore();
    }
    if (!FG) FG = mk(W, H);
    const fk = FG.getContext('2d')!; fk.setTransform(1, 0, 0, 1, 0, 0); fk.clearRect(0, 0, W, H); fk.setTransform(g.getTransform()); drawBlades(fk, S.fg, t, p, PAN);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'blur(4px)'; g.drawImage(FG, 0, 0); g.restore();
  }
  if (O.motes && !solo) motes(g, t, p, 0.85 * sstep(18.5, 20.5, tm) + 0.25);
  g.restore();
  if (solo || !O.post) return;
  g.save(); g.globalCompositeOperation = 'screen';
  const sg = g.createRadialGradient(sunX, SUN.y, 0, sunX, SUN.y, 420);
  sg.addColorStop(0, 'rgba(255,244,205,0.3)'); sg.addColorStop(1, 'rgba(255,244,205,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); g.restore();
  if (!BLM) BLM = mk(480, 270);
  const bk = BLM.getContext('2d')!; bk.clearRect(0, 0, 480, 270); bk.filter = 'brightness(1.05) contrast(2.2) blur(6px)'; bk.drawImage(out, 0, 0, 480, 270); bk.filter = 'none';
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.14; g.drawImage(BLM, 0, 0, W, H); g.restore();
  g.save();
  g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(20,38,80,0.1)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,212,140,0.22)'; g.fillRect(0, 0, W, H);
  g.restore();
  const T = buf(2), tk = T.getContext('2d')!;
  tk.filter = 'blur(3.2px)'; tk.drawImage(out, 0, 0); tk.filter = 'none';
  tk.globalCompositeOperation = 'destination-in';
  const dg = tk.createLinearGradient(0, H * 0.85, 0, H * 0.97); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,1)');
  tk.fillStyle = dg; tk.fillRect(0, 0, W, H);
  g.drawImage(T, 0, 0);
  if (!HAL) HAL = mk(384, 216);
  const hk = HAL.getContext('2d')!; hk.globalCompositeOperation = 'source-over'; hk.clearRect(0, 0, 384, 216);
  hk.filter = 'brightness(0.95) contrast(4.5) saturate(0.6) blur(6px)'; hk.drawImage(out, 0, 0, 384, 216); hk.filter = 'none';
  hk.globalCompositeOperation = 'multiply'; hk.fillStyle = 'rgb(255,196,120)'; hk.fillRect(0, 0, 384, 216);
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.1; g.drawImage(HAL, 0, 0, W, H); g.restore();
  const lt = g.createLinearGradient(0, 0, W, H); lt.addColorStop(0, 'rgba(255,226,160,0.10)'); lt.addColorStop(1, 'rgba(40,70,110,0.10)');
  g.fillStyle = lt; g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H * 0.5, H * 0.45, W / 2, H * 0.5, H * 1.08);
  v.addColorStop(0, 'rgba(15,30,30,0)'); v.addColorStop(1, 'rgba(8,20,18,0.3)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (!GRAIN) {
    GRAIN = mk(W + 64, H + 64); const gk = GRAIN.getContext('2d')!, id = gk.createImageData(GRAIN.width, GRAIN.height), q = rng(2468);
    for (let i = 0; i < id.data.length; i += 4) { const val = 128 + (q() + q() + q() - 1.5) * 90; id.data[i] = id.data[i + 1] = id.data[i + 2] = val; id.data[i + 3] = 255; }
    gk.putImageData(id, 0, 0);
  }
  const fr = Math.floor(t * 12), ox = -((fr * 37) % 64), oy = -((fr * 23) % 64);
  if (O.grain) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.06; g.drawImage(GRAIN, ox, oy); g.restore(); }
}
