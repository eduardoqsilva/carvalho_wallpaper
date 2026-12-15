(() => {
  // src/anime/hillside/wind.ts
  var W = 1920;
  var H = 1080;
  var HOR = Math.round(H * 0.64);
  var LOOP = 24;
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  }
  function noise1(x) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i) * (1 - u) + hash(i + 1) * u;
  }
  var GUSTS = [
    [1.6, 0.08, 0.6, 1.2],
    [4.1, 0.75, 0.45, 1.3],
    [5.7, 1.05, 0.4, 1.4],
    [7.5, 1.2, 0.35, 1.5],
    [9.3, 0.95, 0.4, 1.4],
    [10.9, 0.7, 0.5, 1.3],
    [12.8, 0.45, 0.6, 1.4],
    [14.6, 0.55, 0.55, 1.5],
    [16.6, 0.45, 0.6, 1.5],
    [18.8, 0.26, 0.7, 1.2],
    [21, 0.1, 0.8, 0.9]
  ];
  var wrapT = (t) => {
    const m = (t % LOOP + LOOP) % LOOP;
    return m;
  };
  function gust(x, t, lagA, lagD) {
    const tt = wrapT(t - x / W * 0.8);
    let g = 0;
    for (const [t0, a, att, dec] of GUSTS) {
      const u = tt - t0, at = att + lagA, dc = dec + lagD;
      if (u < 0 || u > at + dc * 6) continue;
      g += a * (u < at ? u / at * (u / at) * (3 - 2 * u / at) : Math.exp(-(u - at) / dc));
    }
    return g;
  }
  var base = (x, t) => 0.22 + 0.04 * Math.sin(t * 0.7 - x * 2e-3);
  function wind(x, t) {
    return (base(x, t) + gust(x, t, 0, 0)) * (1 + 0.12 * noise1(t * 2.2 + x * 6e-3));
  }
  function windLag(x, t, lagA, lagD) {
    return base(x, t) + gust(x, t, lagA, lagD);
  }
  var WINT = null;
  var WCYCLE = 0;
  function windInt(t) {
    const N = LOOP * 60;
    if (!WINT) {
      WINT = new Float32Array(N + 2);
      let acc = 0;
      for (let i2 = 0; i2 <= N; i2++) {
        WINT[i2] = acc;
        if (i2 < N) acc += (0.3 + wind(W * 0.5, i2 / 60)) / 60;
      }
      WCYCLE = acc;
    }
    const cyc = Math.floor(t / LOOP), lt = t - cyc * LOOP;
    const f = Math.max(0, Math.min(N - 1e-3, lt * 60)), i = Math.floor(f);
    return cyc * WCYCLE + WINT[i] + (WINT[i + 1] - WINT[i]) * (f - i);
  }
  var WCLASS = {
    poplar: "whippy",
    birch: "whippy",
    lean: "whippy",
    amber: "whippy",
    winterBirch: "whippy",
    winterLean: "whippy",
    oak: "heavy",
    spread: "heavy",
    rust: "heavy",
    autumn: "heavy",
    linden: "heavy",
    gold: "heavy",
    maple: "heavy",
    bare: "heavy",
    winterOak: "heavy",
    spookyBare: "heavy",
    pine: "conifer",
    fir: "conifer",
    teal: "conifer",
    faded: "conifer",
    frostPine: "conifer",
    pineTall: "conifer",
    frostPineTall: "conifer",
    snowFir: "conifer",
    christmasPine: "conifer",
    shrub: "shrub",
    shrubDry: "shrub",
    shrubAutumn: "shrub",
    shrubWinter: "shrub",
    shrubWinterDry: "shrub",
    hero: "hero",
    heroAutumn: "hero",
    heroWinter: "hero",
    heroHalloween: "hero"
  };
  var WRESP = {
    whippy: { amp: 1.45, lagA: 0.1, lagD: 0.3, exp: 1.35, from: 0, fq: 1.25, limb: 1.25, cloth: 1.2 },
    heavy: { amp: 0.85, lagA: 0.55, lagD: 1.3, exp: 2.6, from: 0.12, fq: 0.8, limb: 0.9, cloth: 1 },
    conifer: { amp: 0.95, lagA: 0.35, lagD: 0.6, exp: 1.5, from: 0.66, fq: 1, limb: 0.55, cloth: 0.6 },
    shrub: { amp: 1, lagA: 0.2, lagD: 0.5, exp: 1.4, from: 0, fq: 1, limb: 0, cloth: 1 },
    // the ancient hero tree: the trunk never moves; the great crown swings slowly, late, heavily
    hero: { amp: 0, lagA: 0.9, lagD: 1.8, exp: 2, from: 0, fq: 0.62, limb: 0.18, cloth: 0.75, slow: true }
  };
  var RIPPLES = [4, 5.6, 7.3, 9.1, 10.7];
  var rippleEnv = (t) => {
    const u = wrapT(t);
    return Math.max(0, Math.min(1, (u - 3.8) / 1)) * Math.max(0, Math.min(1, (12.8 - u) / 1.6));
  };
  function ripple(x, y, t, hor) {
    const ut = wrapT(t), e = rippleEnv(ut);
    if (e <= 0) return 0;
    const s = x + (y - hor) * 0.9, w = 110 + (y - hor) * 0.55;
    let v = 0;
    for (const t0 of RIPPLES) {
      const c = -500 + 420 * (ut - t0);
      if (c < -900 || c > W + 1200) continue;
      const d = (s - c) / w;
      v += Math.exp(-d * d) - 0.55 * Math.exp(-(d + 1.7) * (d + 1.7));
    }
    return v * e;
  }

  // src/anime/tree/paintTree2.ts
  function releaseCanvas(c) {
    if (!c) return;
    c.width = 0;
    c.height = 0;
  }
  function cropCanvasAlpha(src, padPx = 2) {
    const w = src.width, h = src.height;
    if (w <= 0 || h <= 0) {
      releaseCanvas(src);
      return null;
    }
    const g = src.getContext("2d", { willReadFrequently: true });
    if (!g) return { c: src, dx: 0, dy: 0 };
    const data = g.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      let rowIdx = y * w * 4 + 3;
      for (let x = 0; x < w; x++, rowIdx += 4) {
        if (data[rowIdx] > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      releaseCanvas(src);
      return null;
    }
    minX = Math.max(0, minX - padPx);
    minY = Math.max(0, minY - padPx);
    maxX = Math.min(w - 1, maxX + padPx);
    maxY = Math.min(h - 1, maxY + padPx);
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    if (cw * ch < w * h * 0.85) {
      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      const og = out.getContext("2d", { willReadFrequently: true });
      og.drawImage(src, minX, minY, cw, ch, 0, 0, cw, ch);
      releaseCanvas(src);
      return { c: out, dx: minX, dy: minY };
    }
    return { c: src, dx: 0, dy: 0 };
  }
  function clearRampCache() {
    RAMP_LUT_CACHE.clear();
  }
  var W2 = 720;
  var H2 = 1280;
  var S = 2;
  var SEED = 0;
  function rng(seed) {
    let a = seed + SEED * 7919 >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  var sstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  var hx = (c) => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var lerpC = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  var css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  var STUDY = { id: "study", cx: 333, cy: 548, rx: 312, ryT: 300, ryB: 272, rz: 230, taper: 0.28, fork: 852, leader: 0.522, limbs: 3, bark: "grey", leaf: "green", bunches: 8, open: true };
  var SP = STUDY;
  var CX = 333;
  var RX = 312;
  var RYT = 300;
  var RYB = 272;
  var RZ = 230;
  var F = 852;
  var FX = 341;
  var TW = 1;
  var LS = 1;
  var DENS = 1;
  var FOL = 1;
  var RAMPS = {
    green: ["#22314c", "#1f4053", "#234c5a", "#295851", "#2f6548", "#386f42", "#407a3c", "#4d8a40", "#5e9a49"],
    lime: ["#1f3446", "#20474f", "#275a54", "#30694d", "#3d7a45", "#4f8c42", "#64a046", "#7eb44e", "#9ac85c"],
    deep: ["#1a2638", "#1a3341", "#1d3f46", "#214a44", "#27553f", "#2e603b", "#376b38", "#427a3b", "#518942"],
    teal: ["#1f2b40", "#21394a", "#254a52", "#2b5a58", "#336a5c", "#3d7a5e", "#4a8a62", "#5a9a6a", "#6caa76"],
    olive: ["#2b3040", "#353f40", "#444e3f", "#53603f", "#636e40", "#737c44", "#838a4a", "#959854", "#a9a862"],
    gold: ["#2a3342", "#2f4648", "#3a5a46", "#4c6c40", "#687c3c", "#8a903c", "#aaa242", "#c6b44e", "#dcc45e"],
    autumn: ["#2c2534", "#3c2c32", "#52362e", "#6a422c", "#82502c", "#9a6030", "#b07436", "#c48a42", "#d6a052"],
    rust: ["#2c2432", "#3e2a30", "#56302c", "#6e3a2a", "#86462a", "#9c542c", "#b06432", "#c2783c", "#d28e4a"],
    faded: ["#2e2c36", "#3c3a3a", "#4f4a3e", "#625a44", "#746a4a", "#857a52", "#968a5c", "#a79a68", "#b8aa78"],
    pine: ["#18253a", "#1b313c", "#1f3d40", "#244a42", "#2a5644", "#326246", "#3c6e4a", "#477b4e", "#548856"],
    crimson: ["#28182a", "#3d1c2c", "#56212c", "#72282d", "#8e3230", "#a83e34", "#be4e3a", "#d06244", "#df7a54"],
    amber: ["#2b2232", "#3d2c2e", "#563a2a", "#724c28", "#8e622a", "#ab7a2e", "#c59236", "#dbaa42", "#edc254"],
    frost: ["#1b273b", "#223648", "#2c4856", "#3a5c68", "#4f747e", "#6d919b", "#8fb0b8", "#b2ccd4", "#d4e4ea"],
    wither: ["#282430", "#383034", "#4c403a", "#605144", "#746450", "#87765e", "#9a886c", "#ac9b7c", "#beae8e"]
  };
  var RSTOPS = [0, 0.15, 0.28, 0.4, 0.5, 0.58, 0.66, 0.76, 0.88];
  var mkRamp = (n) => RAMPS[n].map((c, i) => [RSTOPS[i], hx(c)]);
  var RAMP = mkRamp("green");
  var RAMP2 = RAMP;
  function leafColour(v, alt = false) {
    const R = alt ? RAMP2 : RAMP;
    let c = R[0][1];
    for (let i = 1; i < R.length; i++) c = lerpC(c, R[i][1], sstep(R[i][0] - 0.025, R[i][0] + 0.025, v));
    return c;
  }
  var LUT_N = 512;
  var Q_N = 32;
  function buildRampLut(alt) {
    const out = new Array(LUT_N + 1);
    for (let i = 0; i <= LUT_N; i++) out[i] = css(leafColour(i / LUT_N, alt));
    return out;
  }
  function buildRampQLut(alt) {
    const out = new Array(Q_N + 1);
    for (let i = 0; i <= Q_N; i++) out[i] = css(leafColour(i / Q_N, alt));
    return out;
  }
  var RAMP_LUT = buildRampLut(false);
  var RAMP2_LUT = RAMP_LUT;
  var RAMP_QLUT = buildRampQLut(false);
  var RAMP2_QLUT = RAMP_QLUT;
  var leafCss = (v, alt = false) => (alt ? RAMP2_LUT : RAMP_LUT)[v <= 0 ? 0 : v >= 1 ? LUT_N : v * LUT_N + 0.5 | 0];
  var leafBucket = (v, alt = false) => (alt ? Q_N + 1 : 0) + (v <= 0 ? 0 : v >= 1 ? Q_N : v * Q_N + 0.5 | 0);
  var bucketCss = (b) => b > Q_N ? RAMP2_QLUT[b - Q_N - 1] : RAMP_QLUT[b];
  var isAlt = (x, y) => !!SP.accent && vnoise3(x / 58 + SEED * 3.1 + 7, y / 52 + 2.3) * 0.75 + vnoise3(x / 23, y / 21 + SEED) * 0.25 < 0.2 + SP.accent[1] * 0.62;
  var FARMIX = hx("#47707a");
  var MOT_L = "rgba(150,200,110,0.16)";
  var MOT_D = "rgba(30,70,50,0.16)";
  var FAR_LUT = [];
  var rgbaOf = (c) => {
    const [r, g, b] = hx(c);
    return (a) => `rgba(${r},${g},${b},${a})`;
  };
  var bark = (stops, body, lo, hi, chipLo, crack) => ({
    stops,
    body,
    lo,
    hi,
    chip: [chipLo, hi],
    knot: [lo, body],
    mkL: rgbaOf(stops[0])(0.55),
    mkD: rgbaOf(stops[2])(0.45),
    crack: rgbaOf(crack),
    lip: rgbaOf(stops[0])
  });
  var BARKS = {
    // the study tree's own colours, exactly
    grey: {
      stops: ["#c4c1ba", "#aaa7a2", "#8a8a92", "#3a4060", "#232840"],
      body: "#1e233a",
      lo: "#3c4360",
      hi: "#b4b1ad",
      chip: ["#7b8098", "#dedad2"],
      knot: ["#4a4e66", "#262b44"],
      mkL: "rgba(236,233,226,0.55)",
      mkD: "rgba(110,108,122,0.45)",
      crack: (a) => `rgba(52,56,82,${a})`,
      lip: (a) => `rgba(228,225,218,${a})`
    },
    brown: bark(["#b89e84", "#9c826a", "#7c6656", "#4a3636", "#2e2228"], "#2a2026", "#4c3a38", "#a88c72", "#7a6252", "#3a2a2a"),
    birch: bark(["#f1f0ea", "#e2e0d9", "#c9c7c1", "#5c5a68", "#363544"], "#2a2a38", "#55556a", "#e4e2da", "#a8a6a2", "#2c2c36"),
    dark: bark(["#a07e68", "#846652", "#684e42", "#3c2c2e", "#261c22"], "#241a20", "#3e2e2e", "#94765e", "#6e5444", "#2a1e20")
  };
  var BK = BARKS.grey;
  var RAMP_LUT_CACHE = /* @__PURE__ */ new Map();
  function useSpecies(sp) {
    SP = sp;
    RX = sp.rx;
    RYT = sp.ryT;
    RYB = sp.ryB;
    RZ = sp.rz ?? Math.min(240, sp.rx * 0.74);
    F = sp.fork;
    FX = 341 + (sp.lean ?? 0);
    CX = sp.cx ?? 333 + (sp.lean ?? 0);
    C[0] = CX;
    C[1] = sp.cy;
    TW = sp.tw ?? 1;
    LS = sp.ls ?? 1;
    DENS = sp.dens ?? 1;
    FOL = sp.foliage ?? 1;
    RAMP = mkRamp(sp.leaf);
    RAMP2 = sp.accent ? mkRamp(sp.accent[0]) : RAMP;
    let c1 = RAMP_LUT_CACHE.get(sp.leaf);
    if (!c1) {
      const top = RAMP[8][1], dk = RAMP[2][1];
      const farMix = lerpC(RAMP[3][1], [150, 180, 190], 0.3);
      const far = new Array(65);
      for (let i = 0; i <= 64; i++) far[i] = css(lerpC(leafColour(i / 64, false), farMix, 0.22));
      c1 = {
        lut: buildRampLut(false),
        qlut: buildRampQLut(false),
        far,
        motL: css(lerpC(top, [255, 255, 200], 0.3), 0.16),
        motD: css(lerpC(dk, RAMP[4][1], 0.4), 0.16)
      };
      RAMP_LUT_CACHE.set(sp.leaf, c1);
    }
    RAMP_LUT = c1.lut;
    RAMP_QLUT = c1.qlut;
    FAR_LUT = c1.far;
    MOT_L = c1.motL;
    MOT_D = c1.motD;
    if (sp.accent) {
      let c2 = RAMP_LUT_CACHE.get(sp.accent[0]);
      if (!c2) {
        const saved = RAMP;
        RAMP = RAMP2;
        const top2 = RAMP[8][1], dk2 = RAMP[2][1];
        const farMix2 = lerpC(RAMP[3][1], [150, 180, 190], 0.3);
        const far2 = new Array(65);
        for (let i = 0; i <= 64; i++) far2[i] = css(lerpC(leafColour(i / 64, false), farMix2, 0.22));
        c2 = {
          lut: buildRampLut(false),
          qlut: buildRampQLut(false),
          far: far2,
          motL: css(lerpC(top2, [255, 255, 200], 0.3), 0.16),
          motD: css(lerpC(dk2, RAMP[4][1], 0.4), 0.16)
        };
        RAMP = saved;
        RAMP_LUT_CACHE.set(sp.accent[0], c2);
      }
      RAMP2_LUT = c2.lut;
      RAMP2_QLUT = c2.qlut;
    } else {
      RAMP2_LUT = RAMP_LUT;
      RAMP2_QLUT = RAMP_QLUT;
    }
    BK = BARKS[sp.bark];
    updateLobeLut();
  }
  var trunkOff = (f) => (SP.lean ?? 0) * Math.pow(f, 1.6) + (SP.curve ?? 0) * Math.sin(Math.PI * f) * (1 - 0.4 * f);
  var SUN = norm([-0.55, -0.7, 0.55]);
  var C = [333, 548, 0];
  var LOBE_LUT = new Float32Array(513);
  var LOBE_KEY = "";
  function updateLobeLut() {
    const rag = SP.rag ?? 1;
    const k = `${SEED}|${rag}`;
    if (k === LOBE_KEY) return;
    LOBE_KEY = k;
    for (let i = 0; i <= 512; i++) {
      const a = -Math.PI + i / 512 * (Math.PI * 2);
      LOBE_LUT[i] = 1 + rag * (0.08 * Math.sin(a * 3 + 1.2 + SEED * 1.7) + 0.06 * Math.sin(a * 5 + 0.4 + SEED * 2.3) + 0.05 * Math.sin(a * 7 + 2.1 + SEED * 0.9));
    }
  }
  var lobe = (a) => LOBE_LUT[(a + Math.PI) * (512 / (Math.PI * 2)) + 0.5 | 0];
  function tierFrac(p) {
    const th = (RYT + RYB) / SP.tiers, ph = (p[1] - (C[1] - RYT) - 0.5 * th * Math.abs(p[0] - C[0]) / RX) / th + 0.45 * (vnoise3(p[0] / 38 + SEED, p[1] / 70) - 0.5) + 0.12 * Math.sin(p[0] * 0.02 + p[1] * 4e-3);
    return ph - Math.floor(ph);
  }
  function envD(p) {
    const WF = SEED ? 0.8 + 0.38 * h01(SEED, 1.1) : 1, HF = SEED ? 0.85 + 0.3 * h01(2.2, SEED) : 1;
    const dy = (p[1] - C[1]) / (p[1] < C[1] ? RYT * HF : RYB);
    if (SP.shape === "cone") {
      const u = Math.min(1, Math.max(0, (dy + 1) / 2)), wf = 0.05 + 0.95 * Math.pow(u, 0.9);
      const dx2 = (p[0] - C[0]) / (RX * WF * wf), dz2 = p[2] / (RZ * wf);
      return Math.hypot(dx2, dz2, dy > 0 ? dy ** 3 : 0) / lobe(Math.atan2(dy, dx2)) + (dy < -1 ? 1 : 0);
    }
    const dx = (p[0] - C[0]) / (RX * WF * (p[0] > C[0] ? 0.93 : 1.03) * (1 - (SP.taper ?? 0.28) * Math.max(0, -dy) ** 2)), dz = p[2] / RZ;
    return Math.hypot(dx, dy, dz) / lobe(Math.atan2(dy, dx));
  }
  var LAST_A = [];
  var CLUSTER_W = 4;
  var CUR_CLUSTER_W = CLUSTER_W;
  var PIVOTS = /* @__PURE__ */ new Map();
  function grow(lod = 1, keepGrowLog = false) {
    const r = rng(2024), items = [];
    const A = [];
    const YM = Math.max(RYT, RYB), nA = Math.round(1500 * DENS * lod * Math.min(1.6, Math.max(0.45, RX * (RYT + RYB) * RZ / (312 * 572 * 230))));
    const lsBoost = lod < 0.99 ? 1 / Math.sqrt(lod) : 1;
    let tries = 0;
    while (A.length < nA && tries++ < 4e5) {
      const p = [C[0] + (r() * 2 - 1) * RX * (SEED ? 1.22 : 1.09), C[1] + (r() * 2 - 1) * YM * (SEED ? 1.1 : 1.067) - (SEED ? 10 : 0), (r() * 2 - 1) * RZ * 1.04];
      if (envD(p) > 0.98) continue;
      if (SP.tiers && tierFrac(p) > 0.7) continue;
      if (SP.open !== false && p[1] > C[1] + 0.63 * RYB && Math.abs(p[0] - FX - 4) < 55 * TW + (p[1] - C[1] - 0.63 * RYB) * 0.6 && r() < 0.8) continue;
      A.push(p);
    }
    LAST_A = keepGrowLog ? A.map((p) => [p[0], p[1], p[2]]) : [];
    const N = [];
    N.push({ p: [341, 1064, 0], parent: -1, kids: 0, w: 0 });
    if (!SP.stems) for (let y = 1050; y >= F - 2; y -= 14) {
      const f = (1064 - y) / (1064 - F);
      N.push({ p: [341 + (1064 - y) * 4e-3 + trunkOff(f), y, 0], parent: N.length - 1, kids: 0, w: 0 });
    }
    for (let i = 1; i < N.length; i++) N[i - 1].kids++;
    const forkI = N.length - 1;
    const limb = (from, to, kinks) => {
      let prev = from;
      const a = N[from].p, steps = Math.round(Math.hypot(to[0] - a[0], to[1] - a[1]) / 7.5);
      const ids = [];
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, kink = Math.sin(t * Math.PI * kinks) * 6;
        N.push({ p: [a[0] + (to[0] - a[0]) * t + kink, a[1] + (to[1] - a[1]) * t, a[2] + (to[2] - a[2]) * t], parent: prev, kids: 0, w: 0 });
        N[prev].kids++;
        prev = N.length - 1;
        ids.push(prev);
      }
      return ids;
    };
    const J = (i, amt) => SEED ? (h01(SEED * 3.17 + i, 5.3) - 0.5) * 2 * amt : 0;
    const ld = SP.leader ?? 0.522, nl = SP.limbs ?? 3, kx = RX / 312, ky = RYB / 272;
    if (SP.stems) {
      for (let i = 0; i < SP.stems; i++) {
        const u = SP.stems > 1 ? i / (SP.stems - 1) - 0.5 : 0;
        limb(forkI, [C[0] + u * RX * 1.1 + J(i, 20), C[1] + RYB * (0.25 + 0.35 * Math.abs(u)) + J(i + 5, 12), (h01(i, SEED + 1) - 0.5) * 60], 1);
      }
    } else {
      const leader = limb(forkI, [C[0] + 1 + J(1, 14), C[1] + ld * (ld < 0 ? RYT : RYB) + J(2, 20), -6], ld < 0 ? 0.5 : 1);
      if (nl >= 1) limb(forkI, [C[0] + 105 * kx + J(3, 26), C[1] + 164 * ky + J(4, 24), -12], 2);
      if (nl >= 2) limb(leader[Math.round(leader.length * 0.3)], [C[0] - 78 * kx + J(5, 26), C[1] + 164 * ky + J(6, 24), 14], 1.5);
      if (nl >= 3) limb(leader[Math.round(leader.length * 0.75)], [C[0] + 51 * kx, C[1] + 102 * ky, -16], 1);
    }
    const DI2 = 80 * 80, DK = 13, DK2 = DK * DK, STEP = 7.5;
    const nA0 = A.length;
    const Ax = new Float32Array(nA0), Ay = new Float32Array(nA0), Az = new Float32Array(nA0);
    const alive = new Uint8Array(nA0);
    const best = new Int32Array(nA0);
    const bestD2 = new Float32Array(nA0);
    for (let i = 0; i < nA0; i++) {
      Ax[i] = A[i][0];
      Ay[i] = A[i][1];
      Az[i] = A[i][2];
      alive[i] = 1;
      best[i] = -1;
      bestD2[i] = 1e18;
    }
    const Nx = [], Ny = [], Nz = [];
    for (let i = 0; i < N.length; i++) {
      Nx.push(N[i].p[0]);
      Ny.push(N[i].p[1]);
      Nz.push(N[i].p[2]);
    }
    let capN = Math.max(512, N.length * 2);
    let pullX = new Float32Array(capN), pullY = new Float32Array(capN), pullZ = new Float32Array(capN);
    let pullHas = new Uint8Array(capN);
    const ensurePullCap = (len) => {
      if (len <= capN) return;
      while (capN < len) capN *= 2;
      const nx = new Float32Array(capN), ny = new Float32Array(capN), nz = new Float32Array(capN), nh = new Uint8Array(capN);
      nx.set(pullX);
      ny.set(pullY);
      nz.set(pullZ);
      nh.set(pullHas);
      pullX = nx;
      pullY = ny;
      pullZ = nz;
      pullHas = nh;
    };
    let checked = 0;
    for (let iter = 0; iter < 400; iter++) {
      const nLen = N.length;
      for (let ai = 0; ai < nA0; ai++) if (alive[ai]) {
        const ax = Ax[ai], ay = Ay[ai], az = Az[ai];
        let bd2 = bestD2[ai], bi = best[ai];
        for (let ni = checked; ni < nLen; ni++) {
          const dx = ax - Nx[ni], dy = ay - Ny[ni], dz = az - Nz[ni];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < bd2) {
            bd2 = d2;
            bi = ni;
          }
        }
        bestD2[ai] = bd2;
        best[ai] = bi;
      }
      checked = nLen;
      ensurePullCap(nLen);
      const pulled = [];
      for (let ai = 0; ai < nA0; ai++) if (alive[ai] && bestD2[ai] < DI2) {
        const bi = best[ai];
        const dx = Ax[ai] - Nx[bi], dy = Ay[ai] - Ny[bi], dz = Az[ai] - Nz[bi];
        const l = Math.hypot(dx, dy, dz) || 1;
        if (!pullHas[bi]) {
          pullHas[bi] = 1;
          pulled.push(bi);
          pullX[bi] = dx / l;
          pullY[bi] = dy / l;
          pullZ[bi] = dz / l;
        } else {
          pullX[bi] += dx / l;
          pullY[bi] += dy / l;
          pullZ[bi] += dz / l;
        }
      }
      if (pulled.length === 0) break;
      for (let pi = 0; pi < pulled.length; pi++) {
        const ni = pulled[pi];
        pullHas[ni] = 0;
        const vx = pullX[ni], vy = pullY[ni], vz = pullZ[ni];
        const vl = Math.hypot(vx, vy, vz) || 1;
        const rx = vx / vl + (r() - 0.5) * 0.45;
        const ry = vy / vl + (r() - 0.5) * 0.35 - 0.08;
        const rz = vz / vl + (r() - 0.5) * 0.3;
        const rl = Math.hypot(rx, ry, rz) || 1;
        const np = [Nx[ni] + rx / rl * STEP, Ny[ni] + ry / rl * STEP, Nz[ni] + rz / rl * STEP];
        N.push({ p: np, parent: ni, kids: 0, w: 0, it: iter });
        N[ni].kids++;
        Nx.push(np[0]);
        Ny.push(np[1]);
        Nz.push(np[2]);
      }
      const nNew = N.length;
      for (let ai = 0; ai < nA0; ai++) if (alive[ai]) {
        const ax = Ax[ai], ay = Ay[ai], az = Az[ai];
        for (let ni = checked; ni < nNew; ni++) {
          const dx = ax - Nx[ni];
          if (dx >= DK || dx <= -DK) continue;
          const dy = ay - Ny[ni];
          if (dy >= DK || dy <= -DK) continue;
          const dz = az - Nz[ni];
          if (dx * dx + dy * dy + dz * dz < DK2) {
            alive[ai] = 0;
            break;
          }
        }
      }
    }
    const wq = N.map(() => 0);
    for (let i = N.length - 1; i >= 0; i--) {
      const n = N[i];
      if (n.kids === 0) wq[i] = Math.max(wq[i], Math.pow(0.55, 2.4));
      n.w = Math.pow(wq[i], 1 / 2.4);
      if (n.parent >= 0) wq[n.parent] += Math.pow(n.w, 2.4);
    }
    const fork = forkI;
    const scale = 18 * TW / Math.max(1, N[fork].w);
    PIVOTS = /* @__PURE__ */ new Map();
    const clusterOf = (i) => {
      let j = i;
      if (N[j].w * scale >= CUR_CLUSTER_W) return -1;
      while (N[j].parent > fork && N[N[j].parent].w * scale < CUR_CLUSTER_W) j = N[j].parent;
      if (!PIVOTS.has(j)) PIVOTS.set(j, N[Math.max(0, N[j].parent)].p);
      return j;
    };
    for (let i = fork + 1; i < N.length; i++) {
      const n = N[i], pa = N[n.parent];
      const w1 = Math.max(0.4, n.w * scale * (n.kids === 0 ? 0.3 : 1)), w0 = Math.max(0.6, pa.w * scale);
      const cl = clusterOf(i);
      const cap = (y) => (y > F - 72 ? 19 : 15) * Math.max(0.5, TW);
      items.push({ kind: "seg", a: pa.p, b: n.p, w0: Math.min(w0, cap(pa.p[1])), w1: Math.min(w1, cap(n.p[1])), depth: w0 > 5 ? 0 : w0 > 2.5 ? 1 : 3, z: (n.p[2] + pa.p[2]) / 2, cl, it: n.it ?? -1 });
      if (FOL > 0 && n.w * scale < 2.2 && n.p[1] < (SP.stems ? 1060 : F - 24)) {
        if (FOL >= 0.99 || vnoise3(n.p[0] / 46 + SEED * 2.7 + 11, n.p[1] / 46 + 4.1) < FOL * 1.15) {
          const dx = n.p[0] - pa.p[0], dy = n.p[1] - pa.p[1], ang = Math.atan2(dy, dx);
          const rim = sstep(0.82, 0.98, envD(n.p));
          const rawCnt = Math.round((n.kids === 0 ? 6 : 4) * (1 + rim * 1.2));
          const cnt = FOL >= 0.99 ? rawCnt : Math.max(1, Math.round(rawCnt * (0.45 + 0.55 * FOL)));
          for (let k = 0; k < cnt; k++) {
            const t = r(), bx = pa.p[0] + dx * t, by = pa.p[1] + dy * t;
            const la = ang + (r() < 0.5 ? 1 : -1) * (0.3 + r() * 1.3), s = (3.4 + r() * 3.2) * (1 - rim * 0.42) * LS * lsBoost, off = s * (0.4 + r() * 1.3);
            const lf = leafAt(bx + Math.cos(la) * off + (r() - 0.5) * 4, by + Math.sin(la) * off + (r() - 0.5) * 4, n.p[2] + (r() - 0.5) * 10, s, la + (r() - 0.5) * 1.2, Math.sin(la) < 0 ? 1 : -1);
            lf.cl = cl < 0 ? clusterOf(n.parent) : cl;
            items.push(lf);
          }
        }
      }
    }
    return items;
    function leafAt(x, y, z, s, ang, upper) {
      const P = [x, y, z], e = envD(P);
      const gx = (x - C[0]) / RX, gy = (y - C[1]) / (RYB * 0.993), gz = z / RZ;
      const gl = Math.hypot(gx, gy, gz) || 1;
      const gdot = (gx * SUN[0] + gy * SUN[1] + gz * SUN[2]) / gl;
      const nz = vnoise3(x / 34, y / 30) * 0.65 + vnoise3(x / 13, y / 12) * 0.35;
      const tv = (sstep(0.4, 0.62, nz) - 0.5) * 0.2;
      let v = 0.5 + 0.3 * gdot + tv * 1.5 - sstep(0, -0.5, gz) * 0.14 + upper * 0.05 + (r() - 0.5) * 0.05;
      v -= (1 - Math.min(1, e)) * 0.34 * sstep(0.15, -0.45, gz);
      v -= sstep(C[1] + 0.34 * RYB, C[1] + 0.93 * RYB, y) * 0.08;
      v -= sstep(0.82, 1.02, e) * 0.16;
      v -= sstep(C[0] + 0.087 * RX, C[0] + 1.02 * RX, x) * 0.08;
      if (SP.tiers) v += 0.4 * (0.32 - tierFrac(P));
      return { kind: "leaf", x, y, z, s, ang, v, e, lit: v > 0.64 && z > -30 };
    }
  }
  function vnoise3(x, y) {
    const h = (i, j) => {
      let t = Math.imul(i * 374761393 + j * 668265263, 1274126177);
      t ^= t >>> 15;
      return (t >>> 0) % 1e4 / 1e4;
    };
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
  }
  var h01 = (x, y) => {
    let h = Math.imul(x * 1664525 | 0, 374761393) ^ Math.imul(y * 22695477 | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  function leafSubPath(g, x, y, s, a) {
    const nd = SP.needle ? 1 : 0;
    const c = Math.cos(a), sn = Math.sin(a);
    if (S * s < 3.2) {
      const L2 = s * (1 + 0.5 * nd), Wd2 = s * (nd ? 0.3 : 0.74);
      const tx2 = x + L2 * c, ty2 = y + L2 * sn;
      const bx2 = x - L2 * 0.8 * c, by2 = y - L2 * 0.8 * sn;
      const ux2 = x - L2 * 0.1 * c + Wd2 * 1.4 * sn, uy2 = y - L2 * 0.1 * sn - Wd2 * 1.4 * c;
      const dx2 = x - L2 * 0.1 * c - Wd2 * 1.4 * sn, dy2 = y - L2 * 0.1 * sn + Wd2 * 1.4 * c;
      g.moveTo(bx2, by2);
      g.quadraticCurveTo(ux2, uy2, tx2, ty2);
      g.quadraticCurveTo(dx2, dy2, bx2, by2);
      g.closePath();
      return;
    }
    const hv = h01(x, y), hv2 = h01(y, x);
    const L = s * (0.85 + hv2 * 0.35) * (1 + 0.5 * nd), Wd = s * (nd ? 0.3 : 0.74);
    const up = hv < 0.25 ? 1.35 : 1, dn = hv < 0.25 ? 0.75 : 1;
    const tx = x + L * c, ty = y + L * sn;
    const bx = x - L * 0.8 * c, by = y - L * 0.8 * sn;
    const ux = x - L * 0.1 * c + Wd * 1.4 * up * sn, uy = y - L * 0.1 * sn - Wd * 1.4 * up * c;
    const dx = x - L * 0.1 * c - Wd * 1.4 * dn * sn, dy = y - L * 0.1 * sn + Wd * 1.4 * dn * c;
    g.moveTo(bx, by);
    if (hv >= 0.25 && hv < 0.42) {
      const m1x = x - L * 0.2 * c + Wd * 0.75 * sn, m1y = y - L * 0.2 * sn - Wd * 0.75 * c;
      const c1x = x - L * 0.05 * c + Wd * 0.62 * sn, c1y = y - L * 0.05 * sn - Wd * 0.62 * c;
      const nx = x + L * 0.15 * c + Wd * 0.18 * sn, ny = y + L * 0.15 * sn - Wd * 0.18 * c;
      const m2x = x + L * 0.55 * c + Wd * 0.55 * sn, m2y = y + L * 0.55 * sn - Wd * 0.55 * c;
      g.quadraticCurveTo(m1x, m1y, c1x, c1y);
      g.lineTo(nx, ny);
      g.quadraticCurveTo(m2x, m2y, tx, ty);
    } else g.quadraticCurveTo(ux, uy, tx, ty);
    if (hv >= 0.42 && hv < 0.54) {
      const vx = x + L * 0.62 * c - Wd * 0.08 * sn, vy = y + L * 0.62 * sn + Wd * 0.08 * c;
      const t2x = x + L * 0.82 * c - Wd * 0.5 * sn, t2y = y + L * 0.82 * sn + Wd * 0.5 * c;
      g.lineTo(vx, vy);
      g.lineTo(t2x, t2y);
    }
    g.quadraticCurveTo(dx, dy, bx, by);
    g.closePath();
  }
  function leafPath(g, x, y, s, a) {
    g.beginPath();
    leafSubPath(g, x, y, s, a);
  }
  function drawSeg(g, s, litBand = false) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const quad = (w0, w1, o0, o1) => {
      g.beginPath();
      g.moveTo(s.a[0] + nx * (o0 - w0 / 2), s.a[1] + ny * (o0 - w0 / 2));
      g.lineTo(s.b[0] + nx * (o1 - w1 / 2), s.b[1] + ny * (o1 - w1 / 2));
      g.lineTo(s.b[0] + nx * (o1 + w1 / 2), s.b[1] + ny * (o1 + w1 / 2));
      g.lineTo(s.a[0] + nx * (o0 + w0 / 2), s.a[1] + ny * (o0 + w0 / 2));
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(s.a[0] + nx * o0, s.a[1] + ny * o0, w0 / 2, 0, Math.PI * 2);
      g.fill();
    };
    const quadNoCap = (w0, w1, o0, o1) => {
      g.beginPath();
      g.moveTo(s.a[0] + nx * (o0 - w0 / 2), s.a[1] + ny * (o0 - w0 / 2));
      g.lineTo(s.b[0] + nx * (o1 - w1 / 2), s.b[1] + ny * (o1 - w1 / 2));
      g.lineTo(s.b[0] + nx * (o1 + w1 / 2), s.b[1] + ny * (o1 + w1 / 2));
      g.lineTo(s.a[0] + nx * (o0 + w0 / 2), s.a[1] + ny * (o0 + w0 / 2));
      g.closePath();
      g.fill();
    };
    if (!litBand) {
      const wa = s.w0 * (0.88 + 0.24 * h01(s.a[0], s.a[1])), wb = s.w1 * (0.88 + 0.24 * h01(s.b[0], s.b[1]));
      g.fillStyle = BK.body;
      quad(wa, wb, 0, 0);
      g.beginPath();
      g.arc(s.b[0], s.b[1], wb / 2, 0, Math.PI * 2);
      g.fill();
      return;
    }
    const litSide = nx < 0 ? 1 : -1;
    const lowK = sstep(F - 107, F + 18, (s.a[1] + s.b[1]) / 2);
    if (s.w0 > 1.8) {
      const k = 0.16 + 0.5 * lowK, off = litSide * (0.32 - 0.12 * lowK);
      g.strokeStyle = css(lerpC(hx(BK.lo), hx(BK.hi), lowK), 0.9);
      g.lineCap = "round";
      g.lineWidth = (s.w0 + s.w1) / 2 * k;
      g.beginPath();
      g.moveTo(s.a[0] + nx * s.w0 * off, s.a[1] + ny * s.w0 * off);
      g.lineTo(s.b[0] + nx * s.w1 * off, s.b[1] + ny * s.w1 * off);
      g.stroke();
    }
    const ux = dx / L, uy = dy / L, wm = (s.w0 + s.w1) / 2;
    if (wm > 5 && h01(s.a[0] + 3.1, s.a[1]) < 0.16) {
      const t = 0.2 + 0.6 * h01(s.a[1], s.a[0] + 1.7), px = s.a[0] + dx * t, py = s.a[1] + dy * t, sd = nx < 0 ? 1 : -1;
      const ex = px + nx * sd * wm * 0.5, ey = py + ny * sd * wm * 0.5;
      g.strokeStyle = BK.body;
      g.lineWidth = Math.max(0.8, wm * 0.14);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(ex, ey);
      g.lineTo(ex - nx * sd * wm * 0.45 + ux * 1.5, ey - ny * sd * wm * 0.45 + uy * 1.5);
      g.stroke();
      g.strokeStyle = css(lerpC(hx(BK.chip[0]), hx(BK.chip[1]), lowK), 0.75);
      g.lineWidth = Math.max(0.6, wm * 0.08);
      g.beginPath();
      g.moveTo(ex - ux * 1.2, ey - uy * 1.2);
      g.lineTo(ex - nx * sd * wm * 0.3 - ux * 0.6, ey - ny * sd * wm * 0.3 - uy * 0.6);
      g.stroke();
    }
    if (wm > 4.5 && h01(s.a[1] + 0.5, s.a[0] + 7) < 0.16) {
      const side = h01(s.b[0], s.a[1]) < 0.5 ? 1 : -1, ang = Math.atan2(uy, ux) + side * (0.7 + 0.4 * h01(s.b[1], 2));
      const len = 5 + 6 * h01(s.a[0], 9), px = (s.a[0] + s.b[0]) / 2, py = (s.a[1] + s.b[1]) / 2;
      const qx = px + Math.cos(ang) * len, qy = py + Math.sin(ang) * len, w0 = wm * 0.42, w1 = wm * 0.3, cx = -Math.sin(ang), cy = Math.cos(ang);
      g.fillStyle = BK.body;
      g.beginPath();
      g.moveTo(px + cx * w0 / 2, py + cy * w0 / 2);
      g.lineTo(qx + cx * w1 / 2, qy + cy * w1 / 2);
      g.lineTo(qx - cx * w1 / 2, qy - cy * w1 / 2);
      g.lineTo(px - cx * w0 / 2, py - cy * w0 / 2);
      g.closePath();
      g.fill();
      g.fillStyle = css(lerpC(hx(BK.chip[0]), hx(BK.stops[0]), lowK));
      g.beginPath();
      g.ellipse(qx, qy, w1 * 0.32, w1 * 0.55, ang, 0, Math.PI * 2);
      g.fill();
    }
  }
  function drawSegSnow(g, s) {
    const snow = SP.snow ?? 0;
    if (snow <= 0) return;
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = Math.hypot(dx, dy) || 1;
    const horiz = Math.abs(dx) / L, wm = (s.w0 + s.w1) * 0.5;
    if (horiz <= 0.24 || wm <= 1 || s.z <= -RZ * 0.65) return;
    const nz = vnoise3((s.a[0] + s.b[0]) / 48 + SEED * 2.1, (s.a[1] + s.b[1]) / 48 + 3.7);
    if (nz <= 0.26 - 0.14 * snow) return;
    let nx = -dy / L, ny = dx / L;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const sw = Math.min(wm * 0.78, (1.3 + wm * 0.44) * snow * sstep(0.22, 0.78, horiz));
    const ox0 = nx * s.w0 * 0.34, oy0 = ny * s.w0 * 0.34;
    const ox1 = nx * s.w1 * 0.34, oy1 = ny * s.w1 * 0.34;
    g.save();
    g.lineCap = "round";
    g.strokeStyle = "rgba(170,196,222,0.9)";
    g.lineWidth = sw * 1.15;
    g.beginPath();
    g.moveTo(s.a[0] + ox0, s.a[1] + oy0);
    g.lineTo(s.b[0] + ox1, s.b[1] + oy1);
    g.stroke();
    g.strokeStyle = "rgba(244,249,255,0.96)";
    g.lineWidth = sw * 0.82;
    g.beginPath();
    g.moveTo(s.a[0] + ox0, s.a[1] + oy0 - sw * 0.22);
    g.lineTo(s.b[0] + ox1, s.b[1] + oy1 - sw * 0.22);
    g.stroke();
    g.restore();
  }
  function drawFoliageSnow(k, leaves) {
    const snow = SP.snow ?? 0;
    if (snow <= 0) return;
    if (SP.needle) {
      const cap = 0.34 + 0.16 * snow, thr = 0.72 * snow;
      for (const l of leaves) {
        if (l.z <= -RZ * 0.45 || l.v <= 0.32) continue;
        if (SP.tiers && tierFrac([l.x, l.y, l.z]) >= cap) continue;
        if (h01(l.x * 0.7, l.y * 0.9) >= thr) continue;
        const rx = l.s * 1.12, ry = l.s * 0.58;
        k.fillStyle = "rgba(162,188,216,0.88)";
        k.beginPath();
        k.ellipse(l.x, l.y - l.s * 0.32, rx * 1.04, ry * 1.06, 0, 0, Math.PI * 2);
        k.fill();
        k.fillStyle = "rgba(244,249,255,0.96)";
        k.beginPath();
        k.ellipse(l.x - l.s * 0.12, l.y - l.s * 0.62, rx * 0.94, ry * 0.9, 0, 0, Math.PI * 2);
        k.fill();
      }
      return;
    }
    if (SP.stems) {
      const thr = 0.65 * snow, yMax = C[1] + RYB * 0.18;
      for (const l of leaves) {
        if (l.y >= yMax || l.z <= -RZ * 0.4) continue;
        if (h01(l.x * 0.5, l.y * 0.6) >= thr) continue;
        const rx = l.s * 1.35, ry = l.s * 0.72;
        k.fillStyle = "rgba(164,190,216,0.85)";
        k.beginPath();
        k.ellipse(l.x, l.y - l.s * 0.25, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
        k.fill();
        k.fillStyle = "rgba(244,249,255,0.95)";
        k.beginPath();
        k.ellipse(l.x - l.s * 0.1, l.y - l.s * 0.55, rx * 0.94, ry * 0.88, 0, 0, Math.PI * 2);
        k.fill();
      }
    }
  }
  var ORNAMENT_PAL = [
    ["#d92638", "#8a1220"],
    ["#f2be42", "#a87414"],
    ["#cfe4f7", "#7896b8"],
    ["#e84a5f", "#9c1c30"]
  ];
  function drawOrnaments(k, leaves) {
    if (!SP.ornaments) return;
    const used = /* @__PURE__ */ new Set(), yMin = C[1] - RYT + 42;
    for (const l of leaves) {
      if (l.y < yMin || l.z <= -20) continue;
      const h = h01(l.x * 1.31 + SEED, l.y * 0.73);
      if (h >= 0.045) continue;
      const gk = Math.round(l.x / 28) * 1e3 + Math.round(l.y / 28);
      if (used.has(gk)) continue;
      used.add(gk);
      const ci = (Math.floor(h01(l.y, l.x + 11) * 40) % ORNAMENT_PAL.length + ORNAMENT_PAL.length) % ORNAMENT_PAL.length;
      const [litCol, shCol] = ORNAMENT_PAL[ci];
      const rad = 4.6 + h01(l.x * 0.3, l.y * 0.9) * 2.2;
      k.fillStyle = "rgba(18,28,44,0.38)";
      k.beginPath();
      k.arc(l.x + 1, l.y + 1.8, rad * 1.02, 0, Math.PI * 2);
      k.fill();
      k.fillStyle = litCol;
      k.beginPath();
      k.arc(l.x, l.y, rad, 0, Math.PI * 2);
      k.fill();
      k.fillStyle = shCol;
      k.beginPath();
      k.arc(l.x, l.y, rad, -0.25, Math.PI * 0.88);
      k.fill();
      k.fillStyle = "#e6c35a";
      k.fillRect(l.x - rad * 0.28, l.y - rad - 1.5, rad * 0.56, 2.2);
      k.fillStyle = "rgba(255,255,255,0.92)";
      k.beginPath();
      k.arc(l.x - rad * 0.36, l.y - rad * 0.36, rad * 0.28, 0, Math.PI * 2);
      k.fill();
    }
  }
  function trunkBlend(g) {
    if (SP.stems) return;
    const k = (1066 - F) / 214;
    const ox = Math.max(0, Math.floor(337 + Math.min(0, SP.lean ?? 0, SP.curve ?? 0) - 160));
    const ow = Math.min(W2 - ox, Math.ceil(340 + Math.abs(SP.lean ?? 0) + Math.abs(SP.curve ?? 0)));
    const oy = Math.max(0, Math.floor(Math.min(F - 90, 1066 - 285 * k)));
    const oh = 1076 - oy;
    const c = document.createElement("canvas");
    c.width = ow * S;
    c.height = oh * S;
    const t = c.getContext("2d");
    t.scale(S, S);
    t.translate(-ox, -oy);
    trunk(t, true);
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "destination-in";
    const fade = t.createLinearGradient(0, (1066 - 274 * k - oy) * S, 0, (1066 - 220 * k - oy) * S);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    t.fillStyle = fade;
    t.fillRect(0, 0, ow * S, oh * S);
    g.save();
    g.drawImage(c, ox, oy, ow, oh);
    g.restore();
    releaseCanvas(c);
  }
  function trunk(g, extend = false) {
    if (SP.stems) return;
    const k = (1066 - F) / 214, straight = !(SP.lean || SP.curve), GI = SP.girth;
    if (straight && k === 1 && TW === 1 && !GI) {
      trunkBase(g, extend);
      return;
    }
    const tx0 = Math.max(0, Math.floor(337 - 32 * (GI ? 1 : TW)));
    const tw = Math.min(W2 - tx0, Math.ceil(64 * (GI ? 1 : TW)));
    const ty0 = Math.max(0, Math.floor(Math.min(F - 90, 1066 - 285 * k)));
    const th = 1074 - ty0;
    const c = document.createElement("canvas");
    c.width = tw * S;
    c.height = th * S;
    const t = c.getContext("2d");
    t.scale(S, S);
    t.translate(-tx0, -ty0);
    t.translate(337, 1066);
    t.scale(GI ? 1 : TW, k);
    t.translate(-337, -1066);
    trunkBase(t, extend);
    if (straight && !GI) {
      g.drawImage(c, tx0, ty0, tw, th);
      releaseCanvas(c);
      return;
    }
    const y0 = 0, yEnd = Math.min(th * S, Math.ceil((1072 - ty0) * S));
    const step = Math.max(2, Math.round(S));
    for (let y = y0; y < yEnd; y += step) {
      const h = Math.min(step, yEnd - y);
      const f = Math.min(1, Math.max(0, (1066 - (ty0 + y / S)) / (1066 - F)));
      const gw = GI ? 1 + (GI - 1) * Math.pow(1 - f, 0.7) + GI * 0.5 * Math.pow(1 - f, 6) : 1;
      const dx = trunkOff(f) + 337 + (tx0 - 337) * gw;
      g.drawImage(c, 0, y, tw * S, h, dx, ty0 + y / S, tw * gw, h / S);
    }
    releaseCanvas(c);
  }
  function trunkBase(g, extend = false) {
    const pts = [[337, 1066], [336, 1046], [336, 1010], [337, 950], [340, 900], [342, 852]];
    if (extend) pts.push([341, 822], [339.6, 792]);
    const wAt = (i) => i === 0 ? 38 : 29 - i * 1.9;
    const left = [], right = [];
    const dent = (y, y0, depth) => depth * Math.max(0, 1 - Math.abs(y - y0) / 7);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.round(Math.abs(y1 - y0) / 4));
      for (let k = 0; k < n; k++) {
        const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = wAt(i) + (wAt(i + 1) - wAt(i)) * t;
        const wl = (vnoise3(y / 11, 3.7) - 0.5) * 2.2 + dent(y, 968, 2.6), wr = (vnoise3(y / 9, 8.1) - 0.5) * 2.4 + dent(y, 905, 3.2);
        left.push([x - w / 2 + wl, y]);
        right.push([x + w / 2 - wr, y]);
      }
    }
    left.push([pts[pts.length - 1][0] - wAt(pts.length - 1) / 2, pts[pts.length - 1][1]]);
    right.push([pts[pts.length - 1][0] + wAt(pts.length - 1) / 2, pts[pts.length - 1][1]]);
    const tg = g.createLinearGradient(318, 0, 351, 0);
    BK.stops.forEach((c, i) => tg.addColorStop([0, 0.4, 0.66, 0.78, 1][i], c));
    g.beginPath();
    g.moveTo(...left[0]);
    for (const p of left) g.lineTo(...p);
    for (const p of [...right].reverse()) g.lineTo(...p);
    g.closePath();
    g.fillStyle = tg;
    g.fill();
    if (SP.bark === "birch") {
      g.save();
      g.clip();
      const rb = rng(31 + SEED);
      for (let i = 0; i < 46; i++) {
        const y = 800 + rb() * 262, x = 318 + rb() * 34, len = 3 + rb() * 9;
        g.fillStyle = `rgba(40,38,48,${0.45 + rb() * 0.4})`;
        g.beginPath();
        g.ellipse(x, y, len / 2, 0.6 + rb() * 1.1, (rb() - 0.5) * 0.15, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 6; i++) {
        const y = 840 + rb() * 220, x = 318 + rb() * 30;
        g.fillStyle = "rgba(34,32,40,0.75)";
        g.beginPath();
        g.ellipse(x, y, 3 + rb() * 5, 2 + rb() * 3, rb(), 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
    const r = rng(9);
    for (let i = 0; i < 16; i++) {
      const y = 870 + r() * 180, x = 329 + r() * 13;
      g.strokeStyle = r() < 0.5 ? BK.mkL : BK.mkD;
      g.lineWidth = 0.8 + r();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 2, y + 8 + r() * 22);
      g.stroke();
    }
    g.fillStyle = "rgba(200,160,160,0.12)";
    g.fillRect(330, 990, 6, 60);
    const edgeAt = (y) => {
      let bi = 0;
      for (let i = 0; i < left.length; i++) if (Math.abs(left[i][1] - y) < Math.abs(left[bi][1] - y)) bi = i;
      return [left[bi][0], right[bi][0]];
    };
    for (let i = 0; i < 7; i++) {
      const y = 870 + r() * 175, [lx, rx] = edgeAt(y), len = 2 + r() * 6, x = lx + len / 2 + 2 + r() * Math.max(1, rx - lx - len - 4);
      const tilt = (r() - 0.5) * 3;
      g.strokeStyle = BK.crack(0.3 + r() * 0.3);
      g.lineWidth = 0.7 + r() * 0.8;
      g.beginPath();
      g.moveTo(x - len / 2, y - tilt / 2);
      g.quadraticCurveTo(x, y + 1.2 + r(), x + len / 2, y + tilt / 2);
      g.stroke();
      if (r() < 0.4) {
        g.strokeStyle = BK.lip(0.45);
        g.lineWidth = 0.6;
        g.beginPath();
        g.moveTo(x - len / 2, y - tilt / 2 - 1);
        g.quadraticCurveTo(x, y + 0.2, x + len / 2, y + tilt / 2 - 1.2);
        g.stroke();
      }
    }
    g.fillStyle = BK.crack(0.6);
    g.beginPath();
    g.ellipse(328.2, 968, 1.6, 5.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = BK.knot[0];
    g.beginPath();
    g.ellipse(332, 1003, 2.6, 4.2, 0.1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = BK.knot[1];
    g.beginPath();
    g.ellipse(332.4, 1003.6, 1.3, 2.6, 0.1, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = BK.lip(0.8);
    g.lineWidth = 0.9;
    g.beginPath();
    g.ellipse(332, 1003, 3.4, 5, 0.1, Math.PI * 0.95, Math.PI * 1.6);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 880 + r() * 160, x = edgeAt(y)[0] + 2.5 + r() * 5;
      g.fillStyle = BK.lip(0.7);
      g.beginPath();
      g.ellipse(x, y, 0.8 + r(), 1.6 + r() * 2, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (!extend) {
      g.fillStyle = BK.knot[1];
      g.beginPath();
      g.moveTo(330, 938);
      g.lineTo(322, 926);
      g.lineTo(325.5, 923.5);
      g.lineTo(331, 930);
      g.closePath();
      g.fill();
      g.fillStyle = BK.stops[1];
      g.beginPath();
      g.ellipse(323.6, 924.6, 1.5, 2.4, 0.6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = BK.mkD;
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(330, 931);
      g.lineTo(325, 924.5);
      g.stroke();
    }
  }
  function buildForeBunches() {
    const r = rng(515);
    const B = [
      // x, y, radius, leaves, twig angle
      [296, 706, 26, 46, -2.4],
      [394, 730, 24, 40, -0.7],
      [346, 652, 22, 34, -1.6],
      [248, 754, 21, 32, -2.7],
      [450, 688, 22, 34, -0.4],
      [318, 786, 15, 20, -2.2],
      [412, 792, 14, 18, -0.9],
      [212, 668, 18, 26, -2.9]
    ];
    const out = [];
    for (const [cx1, cy1, R0, n, ta] of B.slice(0, SP.bunches ?? 8)) {
      const cx0 = C[0] + (cx1 - 333) / 312 * RX, cy0 = C[1] + (cy1 - 548) / 272 * RYB, R = R0 * LS;
      const cx = cx0 + (SEED ? (h01(SEED + cx1, 1.3) - 0.5) * 30 : 0), cy = cy0 + (SEED ? (h01(cy1, SEED + 2.1) - 0.5) * 24 : 0);
      const alt = isAlt(cx0, cy0);
      const tx0 = cx - Math.cos(ta) * R * 1.1, ty0 = cy - Math.sin(ta) * R * 1.1, tx1 = cx + Math.cos(ta) * R * 0.6, ty1 = cy + Math.sin(ta) * R * 0.6;
      const L = [];
      for (let i = 0; i < n; i++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
        const lx = (x - cx) / R, ly = (y - cy) / R;
        const v = 0.36 - 0.16 * ly - 0.08 * lx + (r() - 0.5) * 0.08 + (ly < -0.35 && lx < 0.3 ? 0.12 : 0);
        L.push([x, y, 4.6 + r() * 3.2, a + (r() - 0.5) * 1.4, v]);
      }
      out.push({ cx, cy, R, px: tx0, py: ty0, tx1, ty1, alt, L });
    }
    return out;
  }
  function drawBunch(g, sp) {
    g.strokeStyle = BK.body;
    g.lineWidth = 1.6;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(sp.px, sp.py);
    g.quadraticCurveTo((sp.px + sp.tx1) / 2 + 3, (sp.py + sp.ty1) / 2 + 2, sp.tx1, sp.ty1);
    g.stroke();
    for (const [x, y, s, a, v] of sp.L) {
      g.fillStyle = leafCss(Math.min(v - 0.14, 0.3), sp.alt);
      leafPath(g, x + 0.8, y + 1.2, s * 1.45 * LS, a);
      g.fill();
    }
    sp.L.sort((p, q) => p[4] - q[4]);
    for (const [x, y, s, a, v] of sp.L) {
      g.fillStyle = leafCss(v, sp.alt);
      leafPath(g, x, y, s * LS, a);
      g.fill();
    }
  }
  function foreBunches(g) {
    for (const sp of buildForeBunches()) drawBunch(g, sp);
  }
  function farLeaves() {
    if (FOL < 0.25) return [];
    const rf = rng(4242), out = [];
    const n = Math.round(2600 * DENS * FOL * Math.min(1.5, Math.max(0.5, RX * (RYT + RYB) / (312 * 572))));
    const yLow = C[1] + 0.69 * RYB;
    for (let i = 0; i < n; i++) {
      const x = C[0] + (rf() * 2 - 1) * RX * 1.058, y = C[1] + (rf() * 2 - 1) * RYT * 0.967, e = envD([x, y, 0]);
      if (e > 0.9 || y > (SP.stems ? 1058 : F - 22)) continue;
      if (SP.open !== false && y > yLow && Math.abs(x - FX - 1) < 30 * TW + (y - yLow) * 0.9 && rf() < 0.75) continue;
      if (SP.tiers && tierFrac([x, y, 0]) > 0.74) continue;
      const v = 0.24 + 0.12 * rf() + 0.08 * sstep(0.6, 0.2, (y - (C[1] - RYT)) / (RYT + RYB));
      out.push([x, y, (3.5 + rf() * 3) * LS, rf() * 6.28, FAR_LUT[v <= 0 ? 0 : v >= 1 ? 64 : v * 64 + 0.5 | 0]]);
    }
    return out;
  }
  function speckList() {
    if (FOL < 0.35) return [];
    const rs = rng(808), out = [];
    for (let i = 0; i < 380 * DENS; i++) {
      const x = C[0] + (rs() * 2 - 1) * RX * 0.962, y = C[1] - RYT * 0.993 + rs() * (RYT * 0.993 + RYB * 0.816), e = envD([x, y, 0]);
      if (e > 0.92 || e < 0.25 || rs() > 0.35 + 0.5 * sstep(0.5, 0.9, e)) continue;
      out.push([x, y, 1.4 + rs() * 2.6, rs() * 3]);
    }
    return out;
  }
  function mottleList(r, n = 2600) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = C[0] - RX * 1.026 + r() * RX * 2.052, y = C[1] - RYT * 1.093 + r() * (RYT * 1.093 + RYB * 0.993), s = 3 + r() * 7;
      const light = r() < 0.5;
      out.push([x, y, s, r() * 3, light]);
    }
    return out;
  }
  var lowLimbs = (items) => items.filter((it) => it.kind === "seg" && it.w0 > 4.2 * Math.max(0.6, TW) && Math.max(it.a[1], it.b[1]) > C[1] + 0.34 * RYB && it.z > -25);
  function buildTree(seed = 0, sp = STUDY, res = 2, willReadFrequently = false) {
    SEED = seed;
    S = res;
    useSpecies(sp);
    CUR_CLUSTER_W = CLUSTER_W;
    const lod = res <= 0.65 ? 0.5 : res < 1 ? 0.72 : 1;
    const tree = document.createElement("canvas");
    tree.width = W2 * S;
    tree.height = H2 * S;
    const g = tree.getContext("2d", willReadFrequently ? { willReadFrequently: true } : void 0);
    g.scale(S, S);
    trunk(g);
    const items = grow(lod);
    items.sort((p, q) => p.z - q.z);
    const r = rng(77);
    let lastCol = "";
    for (const [x, y, s, a, col] of farLeaves()) {
      if (col !== lastCol) {
        g.fillStyle = col;
        lastCol = col;
      }
      leafPath(g, x, y, s, a);
      g.fill();
    }
    const darkBuckets = /* @__PURE__ */ new Map();
    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      if (it.kind !== "leaf") continue;
      const alt = isAlt(it.x, it.y);
      const b = leafBucket(Math.min(it.v - 0.12, 0.34), alt);
      let arr = darkBuckets.get(b);
      if (!arr) {
        arr = [];
        darkBuckets.set(b, arr);
      }
      arr.push(it.x + 1, it.y + 1.5, it.s * (1.75 - 0.7 * sstep(0.8, 1, it.e)), it.ang);
    }
    for (const [b, arr] of darkBuckets) {
      g.fillStyle = bucketCss(b);
      g.beginPath();
      for (let i = 0; i < arr.length; i += 4) leafSubPath(g, arr[i], arr[i + 1], arr[i + 2], arr[i + 3]);
      g.fill();
    }
    const litC = document.createElement("canvas");
    litC.width = W2 * S;
    litC.height = H2 * S;
    const lg = litC.getContext("2d");
    lg.scale(S, S);
    const litBuckets = /* @__PURE__ */ new Map();
    const minW = FOL < 0.5 ? 0.55 : 3.2;
    lastCol = "";
    for (const it of items) {
      if (it.kind === "seg") {
        if (it.w0 > minW || it.w0 > 1.4 && it.z < -20) {
          drawSeg(g, it);
          if (FOL < 0.5 && it.w0 > 2.2) drawSeg(g, it, true);
          if (SP.snow) drawSegSnow(g, it);
          lastCol = "";
        }
        continue;
      }
      const alt = isAlt(it.x, it.y);
      const col = leafCss(it.v + (r() - 0.5) * 0.03, alt);
      if (col !== lastCol) {
        g.fillStyle = col;
        lastCol = col;
      }
      leafPath(g, it.x, it.y, it.s, it.ang);
      g.fill();
      if (it.lit) {
        const lb = leafBucket(it.v + 0.02, alt);
        let larr = litBuckets.get(lb);
        if (!larr) {
          larr = [];
          litBuckets.set(lb, larr);
        }
        for (let k = 0; k < 2; k++) {
          larr.push(it.x + (r() - 0.5) * 4, it.y + (r() - 0.5) * 3, it.s * (1 + r() * 0.2), it.ang + (r() - 0.5) * 0.6);
        }
      }
    }
    for (const [b, arr] of litBuckets) {
      lg.fillStyle = bucketCss(b);
      lg.beginPath();
      for (let i = 0; i < arr.length; i += 4) leafSubPath(g, arr[i], arr[i + 1], arr[i + 2], arr[i + 3]);
      lg.fill();
    }
    lg.globalCompositeOperation = "source-atop";
    lastCol = "";
    for (const [x, y, s, a, light] of mottleList(r, S < 1 ? 750 : S < 1.5 ? 1200 : 2600)) {
      const mc = light ? MOT_L : MOT_D;
      if (mc !== lastCol) {
        lg.fillStyle = mc;
        lastCol = mc;
      }
      lg.beginPath();
      lg.ellipse(x, y, s, s * 0.7, a, 0, Math.PI * 2);
      lg.fill();
    }
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (S >= 1.5) g.filter = "blur(0.6px)";
    g.drawImage(litC, 0, 0);
    g.restore();
    releaseCanvas(litC);
    const tg2 = tree.getContext("2d");
    tg2.save();
    tg2.globalCompositeOperation = "destination-out";
    tg2.fillStyle = "#000";
    tg2.beginPath();
    for (const [x, y, s, a] of speckList()) leafSubPath(tg2, x, y, s, a);
    tg2.fill();
    tg2.restore();
    const fLeaves = items.filter((it) => it.kind === "leaf");
    drawFoliageSnow(g, fLeaves);
    drawOrnaments(g, fLeaves);
    const low = lowLimbs(items);
    for (const it of low) drawSeg(g, it);
    for (const it of low) drawSeg(g, it, true);
    for (const it of low) drawSegSnow(g, it);
    trunkBlend(g);
    foreBunches(g);
    LAST_A = [];
    PIVOTS.clear();
    SEED = 0;
    S = 2;
    useSpecies(STUDY);
    return tree;
  }
  function buildTreeCropped(seed = 0, sp = STUDY, res = 2) {
    const tree = buildTree(seed, sp, res, true);
    const cropped = cropCanvasAlpha(tree, 2);
    if (!cropped) {
      const c = document.createElement("canvas");
      c.width = 1;
      c.height = 1;
      return { c, ox: 0, oy: 0 };
    }
    return { c: cropped.c, ox: cropped.dx / res, oy: cropped.dy / res };
  }
  function buildTreePieces(seed = 0, sp = STUDY, res = 2, skipFlecks = false) {
    SEED = seed;
    S = res;
    useSpecies(sp);
    const isHero = sp.id.startsWith("hero");
    const lod = res < 1 ? 0.65 : 1;
    CUR_CLUSTER_W = res < 1 ? 10.5 : isHero ? 5.6 : 5.2;
    const bx0 = Math.max(0, Math.floor(Math.min(C[0] - RX * 1.3, FX - 60, 300) - 20)), bx1 = Math.min(W2, Math.ceil(Math.max(C[0] + RX * 1.3, FX + 60, 380) + 20));
    const by0 = Math.max(0, Math.floor(C[1] - RYT * 1.25 - 30)), by1 = 1080;
    const bw = (bx1 - bx0) * S, bh = (by1 - by0) * S;
    const croppedWood = () => {
      const c = document.createElement("canvas");
      c.width = bw;
      c.height = bh;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.scale(S, S);
      g.translate(-bx0, -by0);
      return { c, g };
    };
    const T = croppedWood(), B = croppedWood(), D = croppedWood();
    const fc = css(lerpC(RAMP[8][1], [235, 245, 215], 0.7));
    trunk(T.g);
    const items = grow(lod);
    items.sort((p, q) => p.z - q.z);
    const leaves = items.filter((it) => it.kind === "leaf");
    const pivIds = [...PIVOTS.keys()];
    const nPiv = pivIds.length;
    const pivX = new Float32Array(nPiv), pivY = new Float32Array(nPiv);
    for (let i = 0; i < nPiv; i++) {
      const p = PIVOTS.get(pivIds[i]);
      pivX[i] = p[0];
      pivY[i] = p[1];
    }
    const nearestCl = (x, y) => {
      let best = pivIds[0], bd = 1e18;
      for (let i = 0; i < nPiv; i++) {
        const dx = pivX[i] - x, dy = pivY[i] - y, d = dx * dx + dy * dy;
        if (d < bd) {
          bd = d;
          best = pivIds[i];
        }
      }
      return best;
    };
    if (nPiv > 0) {
      for (const lf of leaves) if (lf.cl === void 0 || lf.cl < 0) lf.cl = nearestCl(lf.x, lf.y);
    }
    const groups = /* @__PURE__ */ new Map();
    const grp = (id) => {
      if (!groups.has(id)) groups.set(id, { id, leaves: [], segs: [], far: [], z: 0 });
      return groups.get(id);
    };
    for (const lf of leaves) grp(lf.cl).leaves.push(lf);
    const minW = FOL < 0.5 ? 0.55 : 3.2;
    for (const it of items) if (it.kind === "seg") {
      if (it.cl !== void 0 && it.cl >= 0 && groups.has(it.cl)) groups.get(it.cl).segs.push(it);
      else if (it.w0 > minW || it.w0 > 1.4 && it.z < -20) drawSeg(B.g, it);
    }
    if (FOL < 0.5) {
      for (const it of items) if (it.kind === "seg") {
        if (!(it.cl !== void 0 && it.cl >= 0 && groups.has(it.cl)) && it.w0 > 2.2) drawSeg(B.g, it, true);
      }
    }
    if (SP.snow) {
      for (const it of items) if (it.kind === "seg") {
        if (!(it.cl !== void 0 && it.cl >= 0 && groups.has(it.cl)) && (it.w0 > minW || it.w0 > 1.4 && it.z < -20)) drawSegSnow(B.g, it);
      }
    }
    if (nPiv > 0) {
      for (const f of farLeaves()) {
        const id = nearestCl(f[0], f[1]);
        if (groups.has(id)) groups.get(id).far.push(f);
      }
    }
    const gl = [...groups.values()].filter((g) => g.leaves.length > 0);
    for (const g of gl) g.z = g.leaves.reduce((s, l) => s + l.z, 0) / g.leaves.length;
    gl.sort((a, b) => a.z - b.z);
    const zc = gl.length ? gl[Math.floor(gl.length * 0.4)].z : 0;
    const r = rng(77);
    const specks = speckList();
    const mottles = mottleList(rng(99), S < 1.5 ? 1100 : 2600);
    const CELL = 64, GX = Math.ceil(W2 / CELL) + 2, GY = Math.ceil(H2 / CELL) + 2;
    const mGrid = Array.from({ length: GX * GY }, () => []);
    for (let i = 0; i < mottles.length; i++) {
      const cx = Math.max(0, Math.min(GX - 1, Math.floor(mottles[i][0] / CELL) + 1));
      const cy = Math.max(0, Math.min(GY - 1, Math.floor(mottles[i][1] / CELL) + 1));
      mGrid[cy * GX + cx].push(i);
    }
    const clusterPiece = (g) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const growBox = (x, y, s) => {
        x0 = Math.min(x0, x - s);
        y0 = Math.min(y0, y - s);
        x1 = Math.max(x1, x + s);
        y1 = Math.max(y1, y + s);
      };
      for (const l of g.leaves) growBox(l.x, l.y, Math.max(l.s * 2.6 + 4, SP.ornaments ? 12 : 0));
      for (const f of g.far) growBox(f[0], f[1], f[2] * 2);
      for (const s of g.segs) {
        growBox(s.a[0], s.a[1], s.w0 + 2);
        growBox(s.b[0], s.b[1], s.w0 + 2);
      }
      const piv = PIVOTS.get(g.id);
      growBox(piv[0], piv[1], 4);
      x0 = Math.floor(x0);
      y0 = Math.floor(y0);
      const c = document.createElement("canvas");
      c.width = Math.ceil((x1 - x0) * S) + 2;
      c.height = Math.ceil((y1 - y0) * S) + 2;
      const k = c.getContext("2d");
      k.scale(S, S);
      k.translate(-x0, -y0);
      let lastCol = "";
      for (const [x, y, s, a, col] of g.far) {
        if (col !== lastCol) {
          k.fillStyle = col;
          lastCol = col;
        }
        leafPath(k, x, y, s, a);
        k.fill();
      }
      const darkBuckets = /* @__PURE__ */ new Map();
      for (const l of g.leaves) {
        const b = leafBucket(Math.min(l.v - 0.12, 0.34), isAlt(l.x, l.y));
        let arr = darkBuckets.get(b);
        if (!arr) {
          arr = [];
          darkBuckets.set(b, arr);
        }
        arr.push(l.x + 1, l.y + 1.5, l.s * (1.75 - 0.7 * sstep(0.8, 1, l.e)), l.ang);
      }
      for (const [b, arr] of darkBuckets) {
        k.fillStyle = bucketCss(b);
        k.beginPath();
        for (let i = 0; i < arr.length; i += 4) leafSubPath(k, arr[i], arr[i + 1], arr[i + 2], arr[i + 3]);
        k.fill();
      }
      const own = [...g.segs, ...g.leaves].sort((a, b) => a.z - b.z);
      const lit = document.createElement("canvas");
      lit.width = c.width;
      lit.height = c.height;
      const lg = lit.getContext("2d");
      lg.scale(S, S);
      lg.translate(-x0, -y0);
      const litBuckets = /* @__PURE__ */ new Map();
      lastCol = "";
      for (const it of own) {
        if (it.kind === "seg") {
          if (it.w0 > 1.4) {
            drawSeg(k, it);
            lastCol = "";
          }
          continue;
        }
        const alt = isAlt(it.x, it.y);
        const col = leafCss(it.v + (r() - 0.5) * 0.03, alt);
        if (col !== lastCol) {
          k.fillStyle = col;
          lastCol = col;
        }
        leafPath(k, it.x, it.y, it.s, it.ang);
        k.fill();
        if (it.lit) {
          const lb = leafBucket(it.v + 0.02, alt);
          let larr = litBuckets.get(lb);
          if (!larr) {
            larr = [];
            litBuckets.set(lb, larr);
          }
          for (let q = 0; q < 2; q++) {
            larr.push(it.x + (r() - 0.5) * 4, it.y + (r() - 0.5) * 3, it.s * (1 + r() * 0.2), it.ang + (r() - 0.5) * 0.6);
          }
        }
      }
      for (const [b, arr] of litBuckets) {
        lg.fillStyle = bucketCss(b);
        lg.beginPath();
        for (let i = 0; i < arr.length; i += 4) leafSubPath(lg, arr[i], arr[i + 1], arr[i + 2], arr[i + 3]);
        lg.fill();
      }
      if (SP.snow && !SP.stems) {
        for (const it of own) if (it.kind === "seg" && it.w0 > 1.4) drawSegSnow(k, it);
      }
      lg.globalCompositeOperation = "source-atop";
      const gx0 = Math.max(0, Math.floor((x0 - 10) / CELL)), gx1 = Math.min(GX - 1, Math.floor((x1 + 10) / CELL) + 2);
      const gy0 = Math.max(0, Math.floor((y0 - 10) / CELL)), gy1 = Math.min(GY - 1, Math.floor((y1 + 10) / CELL) + 2);
      let lastM = "";
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const bucket = mGrid[gy * GX + gx];
          for (let bi = 0; bi < bucket.length; bi++) {
            const m = mottles[bucket[bi]];
            const mx = m[0], my = m[1];
            if (mx < x0 - 10 || mx > x1 + 10 || my < y0 - 10 || my > y1 + 10) continue;
            const mc = m[4] ? MOT_L : MOT_D;
            if (mc !== lastM) {
              lg.fillStyle = mc;
              lastM = mc;
            }
            lg.beginPath();
            lg.ellipse(mx, my, m[2], m[2] * 0.7, m[3], 0, Math.PI * 2);
            lg.fill();
          }
        }
      }
      k.save();
      k.setTransform(1, 0, 0, 1, 0, 0);
      if (isHero && S >= 2) k.filter = "blur(0.6px)";
      k.drawImage(lit, 0, 0);
      k.restore();
      releaseCanvas(lit);
      let hasSpeck = false;
      for (let i = 0; i < specks.length; i++) {
        const spk = specks[i];
        if (spk[0] > x0 && spk[0] < x1 && spk[1] > y0 && spk[1] < y1) {
          if (!hasSpeck) {
            k.save();
            k.globalCompositeOperation = "destination-out";
            k.fillStyle = "#000";
            k.beginPath();
            hasSpeck = true;
          }
          leafSubPath(k, spk[0], spk[1], spk[2], spk[3]);
        }
      }
      if (hasSpeck) {
        k.fill();
        k.restore();
      }
      drawFoliageSnow(k, g.leaves);
      drawOrnaments(k, g.leaves);
      const cxm = g.leaves.reduce((s, l) => s + l.x, 0) / g.leaves.length, cym = g.leaves.reduce((s, l) => s + l.y, 0) / g.leaves.length;
      const fl = [];
      if (!skipFlecks) {
        for (const l of g.leaves) if (h01(l.x * 1.7, l.y * 0.3) < 0.06) fl.push(l.x, l.y);
      }
      return { kind: "cluster", c, x: x0, y: y0, px: piv[0], py: piv[1], ph: h01(g.id * 0.37, seed + 0.5), rim: sstep(0.6, 0.95, envD([cxm, cym, 0])), flecks: fl, fc: skipFlecks ? "" : fc };
    };
    const back = gl.filter((g) => g.z < zc).map(clusterPiece), front = gl.filter((g) => g.z >= zc).map(clusterPiece);
    const low = lowLimbs(items);
    for (const it of low) drawSeg(D.g, it);
    for (const it of low) drawSeg(D.g, it, true);
    for (const it of low) drawSegSnow(D.g, it);
    trunkBlend(D.g);
    const bunches = [];
    const bunchSpecs = buildForeBunches();
    for (let i = 0; i < bunchSpecs.length; i++) {
      const bsp = bunchSpecs[i];
      const { cx, cy, R, px, py } = bsp;
      const x0 = Math.floor(Math.min(cx - R * 1.6 * LS, px - 4)), y0 = Math.floor(Math.min(cy - R * 1.6 * LS, py - 4));
      const x1 = Math.max(cx + R * 1.6 * LS, px + 4), y1 = Math.max(cy + R * 1.6 * LS, py + 4);
      const c = document.createElement("canvas");
      c.width = Math.ceil((x1 - x0) * S);
      c.height = Math.ceil((y1 - y0) * S);
      const k = c.getContext("2d");
      k.scale(S, S);
      k.translate(-x0, -y0);
      drawBunch(k, bsp);
      const fl = [];
      if (!skipFlecks) {
        for (let q = 0; q < 6; q++) fl.push(cx + (h01(i, q) - 0.5) * R * 1.4, cy + (h01(q, i + 3) - 0.5) * R);
      }
      bunches.push({ kind: "cluster", c, x: x0, y: y0, px, py, ph: h01(i + 0.3, seed + 7), rim: 0.6, flecks: fl, fc: skipFlecks ? "" : fc });
    }
    const out = [];
    const pushWood = (src) => {
      const cropped = cropCanvasAlpha(src, 2);
      if (!cropped) return;
      out.push({ kind: "wood", c: cropped.c, x: bx0 + cropped.dx / S, y: by0 + cropped.dy / S, px: 0, py: 0, ph: 0, rim: 0, flecks: [], fc: "" });
    };
    pushWood(T.c);
    out.push(...back);
    pushWood(B.c);
    out.push(...front);
    pushWood(D.c);
    out.push(...bunches);
    CUR_CLUSTER_W = CLUSTER_W;
    LAST_A = [];
    PIVOTS.clear();
    SEED = 0;
    S = 2;
    useSpecies(STUDY);
    return out;
  }

  // src/anime/tree/species.ts
  var SPECIES = {
    // the study tree (tree_1): round dome, grey-lavender bark, summer green
    oak: STUDY,
    // tall oval, fresh yellow-green, brown bark
    linden: { id: "linden", cy: 520, rx: 238, ryT: 345, ryB: 270, taper: 0.16, fork: 870, tw: 0.85, bark: "brown", leaf: "lime", ls: 0.95 },
    // narrow column (poplar / cypress-like), dark green
    poplar: { id: "poplar", cy: 500, rx: 132, ryT: 410, ryB: 340, rz: 120, taper: 0.06, rag: 0.7, fork: 930, tw: 0.7, leader: -0.25, limbs: 1, bark: "grey", leaf: "deep", ls: 0.85, bunches: 3 },
    // wide, low, spreading crown on a short thick trunk
    spread: { id: "spread", cx: 350, cy: 640, rx: 330, ryT: 178, ryB: 150, rz: 200, taper: 0.6, fork: 862, tw: 1.25, bark: "grey", leaf: "green", accent: ["olive", 0.18] },
    // slender white birch, small light leaves, a few yellowing clumps
    birch: { id: "birch", cy: 480, rx: 200, ryT: 340, ryB: 285, taper: 0.22, rag: 1.3, fork: 880, tw: 0.5, bark: "birch", leaf: "lime", accent: ["gold", 0.16], ls: 0.78, bunches: 5 },
    // conifer: pointed, drooping tiers of needle sprays, dark red-brown bark
    pine: { id: "pine", cy: 560, rx: 205, ryT: 460, ryB: 400, rz: 170, shape: "cone", tiers: 8, rag: 0.8, fork: 985, tw: 0.75, leader: -0.95, limbs: 0, bark: "dark", leaf: "pine", needle: true, bunches: 0, open: false },
    // soft cone (young fir / broadleaf cone), no tiers
    fir: { id: "fir", cy: 545, rx: 232, ryT: 440, ryB: 345, rz: 180, shape: "cone", rag: 1.1, fork: 935, tw: 0.75, leader: -0.7, limbs: 1, bark: "brown", leaf: "deep", bunches: 3, open: false },
    // autumn: orange-brown crown, some clumps still olive
    autumn: { id: "autumn", cy: 560, rx: 285, ryT: 280, ryB: 250, fork: 860, bark: "brown", leaf: "autumn", accent: ["olive", 0.28] },
    // faded, drying tree: dusty brown-olive, thinner crown
    faded: { id: "faded", cy: 575, rx: 262, ryT: 262, ryB: 238, rag: 1.25, fork: 868, tw: 0.9, bark: "brown", leaf: "faded", accent: ["olive", 0.35], dens: 0.72, bunches: 5 },
    // green with yellow flowering / sun-bleached clumps
    gold: { id: "gold", cy: 520, rx: 250, ryT: 330, ryB: 265, taper: 0.2, fork: 870, tw: 0.85, bark: "grey", leaf: "green", accent: ["gold", 0.32] },
    // leaning tree with a curved trunk, crown pushed to one side
    lean: { id: "lean", cy: 470, rx: 245, ryT: 215, ryB: 200, taper: 0.35, rag: 1.2, fork: 820, lean: 72, curve: -32, tw: 0.78, bark: "grey", leaf: "green", bunches: 5 },
    // dense blue-green round crown
    teal: { id: "teal", cy: 560, rx: 278, ryT: 285, ryB: 245, fork: 862, bark: "grey", leaf: "teal" },
    // small red-orange maple
    rust: { id: "rust", cy: 600, rx: 245, ryT: 245, ryB: 215, fork: 880, tw: 0.8, bark: "brown", leaf: "rust", accent: ["autumn", 0.4], bunches: 6 },
    // the ancient hero tree: thick gnarled trunk, wide layered crown set a little left of the trunk (an overhanging
    // surface roots are added by the scene)
    hero: { id: "hero", cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: "brown", leaf: "green", accent: ["olive", 0.22], dens: 1.35, bunches: 13, open: true },
    // shrubs: stems from the ground, no trunk
    shrub: { id: "shrub", cy: 952, rx: 250, ryT: 125, ryB: 108, rz: 150, rag: 1.4, fork: 1066, tw: 0.4, stems: 5, bark: "brown", leaf: "green", accent: ["olive", 0.25], ls: 0.85, bunches: 0, open: false },
    shrubDry: { id: "shrubDry", cy: 975, rx: 190, ryT: 95, ryB: 86, rz: 120, rag: 1.5, fork: 1066, tw: 0.35, stems: 4, bark: "brown", leaf: "olive", accent: ["faded", 0.3], ls: 0.8, bunches: 0, open: false },
    // autumn & winter species
    maple: { id: "maple", cy: 565, rx: 255, ryT: 260, ryB: 225, fork: 870, tw: 0.82, bark: "brown", leaf: "crimson", accent: ["amber", 0.28], bunches: 6 },
    amber: { id: "amber", cy: 505, rx: 215, ryT: 345, ryB: 280, taper: 0.2, rag: 1.25, fork: 875, tw: 0.62, bark: "birch", leaf: "amber", accent: ["autumn", 0.24], ls: 0.85, bunches: 5 },
    heroAutumn: { id: "heroAutumn", cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: "brown", leaf: "autumn", accent: ["amber", 0.36], dens: 1.3, bunches: 12, open: true },
    heroWinter: { id: "heroWinter", cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: "brown", leaf: "wither", accent: ["faded", 0.35], dens: 1.05, foliage: 0.14, bunches: 2, open: true, snow: 0.85 },
    bare: { id: "bare", cy: 545, rx: 275, ryT: 290, ryB: 245, taper: 0.24, rag: 1.15, fork: 855, tw: 0.92, bark: "grey", leaf: "wither", dens: 0.95, foliage: 0, bunches: 0, open: true, snow: 0.76 },
    winterOak: { id: "winterOak", cy: 555, rx: 280, ryT: 280, ryB: 245, taper: 0.28, rag: 1.1, fork: 858, tw: 0.95, bark: "brown", leaf: "wither", accent: ["faded", 0.3], dens: 0.95, foliage: 0.2, bunches: 2, open: true, snow: 0.8 },
    winterBirch: { id: "winterBirch", cy: 485, rx: 195, ryT: 340, ryB: 280, taper: 0.22, rag: 1.25, fork: 880, tw: 0.55, bark: "birch", leaf: "wither", dens: 0.9, foliage: 0.06, bunches: 0, open: true, snow: 0.7 },
    winterLean: { id: "winterLean", cy: 475, rx: 240, ryT: 215, ryB: 200, taper: 0.35, rag: 1.2, fork: 820, lean: 72, curve: -32, tw: 0.8, bark: "grey", leaf: "wither", dens: 0.95, foliage: 0.08, bunches: 0, open: true, snow: 0.76 },
    frostPine: { id: "frostPine", cy: 560, rx: 205, ryT: 460, ryB: 400, rz: 170, shape: "cone", tiers: 8, rag: 0.8, fork: 985, tw: 0.75, leader: -0.95, limbs: 0, bark: "dark", leaf: "pine", accent: ["frost", 0.32], needle: true, bunches: 0, open: false, snow: 0.95 },
    shrubAutumn: { id: "shrubAutumn", cy: 958, rx: 235, ryT: 120, ryB: 105, rz: 150, rag: 1.4, fork: 1066, tw: 0.4, stems: 5, bark: "brown", leaf: "rust", accent: ["autumn", 0.45], ls: 0.85, bunches: 0, open: false },
    shrubWinter: { id: "shrubWinter", cy: 968, rx: 205, ryT: 100, ryB: 90, rz: 130, rag: 1.45, fork: 1066, tw: 0.38, stems: 5, bark: "brown", leaf: "frost", accent: ["wither", 0.45], foliage: 0.42, ls: 0.8, bunches: 0, open: false, snow: 0.92 },
    shrubWinterDry: { id: "shrubWinterDry", cy: 975, rx: 195, ryT: 95, ryB: 86, rz: 120, rag: 1.45, fork: 1066, tw: 0.35, stems: 4, bark: "brown", leaf: "wither", accent: ["frost", 0.35], foliage: 0.38, ls: 0.8, bunches: 0, open: false, snow: 0.86 },
    pineTall: { id: "pineTall", cy: 550, rx: 175, ryT: 470, ryB: 400, rz: 155, shape: "cone", tiers: 10, rag: 0.85, fork: 990, tw: 0.72, leader: -0.96, limbs: 0, bark: "dark", leaf: "pine", needle: true, bunches: 0, open: false },
    frostPineTall: { id: "frostPineTall", cy: 550, rx: 175, ryT: 470, ryB: 400, rz: 155, shape: "cone", tiers: 10, rag: 0.85, fork: 990, tw: 0.72, leader: -0.96, limbs: 0, bark: "dark", leaf: "pine", accent: ["frost", 0.28], needle: true, bunches: 0, open: false, snow: 0.95 },
    snowFir: { id: "snowFir", cy: 545, rx: 228, ryT: 440, ryB: 345, rz: 180, shape: "cone", tiers: 7, rag: 1, fork: 940, tw: 0.75, leader: -0.75, limbs: 1, bark: "dark", leaf: "deep", accent: ["frost", 0.3], needle: true, bunches: 0, open: false, snow: 0.9 },
    christmasPine: { id: "christmasPine", cy: 545, rx: 222, ryT: 465, ryB: 395, rz: 185, shape: "cone", tiers: 9, rag: 0.82, fork: 992, tw: 0.78, leader: -0.96, limbs: 0, bark: "dark", leaf: "pine", accent: ["deep", 0.3], needle: true, bunches: 0, open: false, snow: 0.92, ornaments: true },
    heroHalloween: { id: "heroHalloween", cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: "dark", leaf: "rust", accent: ["crimson", 0.42], dens: 1.15, foliage: 0.56, bunches: 6, open: true },
    spookyBare: { id: "spookyBare", cy: 545, rx: 270, ryT: 285, ryB: 240, taper: 0.26, rag: 1.25, fork: 855, tw: 0.9, bark: "dark", leaf: "wither", dens: 0.98, foliage: 0.05, bunches: 0, open: true }
  };
  var SPECIES_IDS = Object.keys(SPECIES);

  // src/anime/hillside/trees.ts
  var REF = 620;
  var SS = 1.08;
  var mk = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  function leafColours(id) {
    const sp = SPECIES[id], main = RAMPS[sp.leaf];
    const out = [main[5], main[6], main[7], main[8], main[7]];
    if (sp.accent) {
      const a = RAMPS[sp.accent[0]];
      out.push(a[6], a[8]);
    }
    return out;
  }
  function parseLook(L) {
    let bright = 1, sat = 1;
    const bm = L.filter.match(/brightness\(([^)]+)\)/);
    if (bm) bright = parseFloat(bm[1]);
    const sm = L.filter.match(/saturate\(([^)]+)\)/);
    if (sm) sat = parseFloat(sm[1]);
    let hzCol = [0.8, 0.88, 0.9];
    if (L.hzCol.startsWith("#")) {
      const n = parseInt(L.hzCol.slice(1), 16);
      hzCol = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    return { bright, sat, hz: L.hz, hzCol };
  }
  function scaled(src, s, L, res = 2, deferLook = false) {
    const pad = Math.ceil(L.blur * 2) + 1, c = mk(src.width * s / res + pad * 2, src.height * s / res + pad * 2), g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    if (deferLook) {
      if (L.blur > 0) g.filter = `blur(${L.blur}px)`;
      g.drawImage(src, pad, pad, src.width * s / res, src.height * s / res);
      g.filter = "none";
      return { c, pad };
    }
    const f = [L.filter, L.blur > 0 ? `blur(${L.blur}px)` : ""].filter((x) => x && x !== "none").join(" ");
    g.filter = f || "none";
    g.drawImage(src, pad, pad, src.width * s / res, src.height * s / res);
    g.filter = "none";
    if (L.hz > 0) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = L.hzCol;
      g.globalAlpha = L.hz;
      g.fillRect(0, 0, c.width, c.height);
    }
    return { c, pad };
  }
  var CELL_CACHE = /* @__PURE__ */ new WeakMap();
  function liveCells(c, rows, cols) {
    let byGrid = CELL_CACHE.get(c);
    const gkey = `${rows}x${cols}`;
    if (byGrid) {
      const hit = byGrid.get(gkey);
      if (hit) return hit;
    } else {
      byGrid = /* @__PURE__ */ new Map();
      CELL_CACHE.set(c, byGrid);
    }
    const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, out = [];
    const ch = c.height / rows, cw = c.width / cols;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      let hit = false;
      const y0 = Math.max(0, Math.floor(i * ch) - 2), y1 = Math.min(c.height, Math.ceil((i + 1) * ch) + 2);
      const x0 = Math.max(0, Math.floor(j * cw) - 2), x1 = Math.min(c.width, Math.ceil((j + 1) * cw) + 2);
      for (let y = y0; y < y1 && !hit; y++) for (let x = x0; x < x1; x += 2) if (d[(y * c.width + x) * 4 + 3] > 2) {
        hit = true;
        break;
      }
      if (hit) out.push(i, j);
    }
    const res = Uint16Array.from(out);
    byGrid.set(gkey, res);
    return res;
  }
  var WMASK = { lean: 1, limb: 1, leaf: 1, cloth: 1 };
  var BASES = /* @__PURE__ */ new Map();
  var FLAT_BASES = /* @__PURE__ */ new Map();
  var SCALED_FLAT_CACHE = /* @__PURE__ */ new Map();
  var SCALED_PIECES_CACHE = /* @__PURE__ */ new Map();
  function getFlatBase(id, seed, res = 0.75) {
    const fkey = `${id}#${seed}#${res}#`;
    let hit = FLAT_BASES.get(fkey);
    if (!hit) {
      hit = buildTreeCropped(seed, SPECIES[id], res);
      FLAT_BASES.set(fkey, hit);
    }
    return hit;
  }
  function clearFlatBasesByRes(resFilter) {
    for (const [k, fb] of FLAT_BASES) {
      if (Number(k.split("#")[2]) === resFilter) {
        releaseCanvas(fb.c);
        FLAT_BASES.delete(k);
      }
    }
  }
  function clearBasesByRes(resFilter) {
    for (const [k, pieces] of BASES) {
      if (Number(k.split("#")[2]) === resFilter) {
        for (const P of pieces) releaseCanvas(P.c);
        BASES.delete(k);
      }
    }
    clearFlatBasesByRes(resFilter);
  }
  function clearBases() {
    for (const pieces of BASES.values()) {
      for (const P of pieces) releaseCanvas(P.c);
    }
    for (const fb of FLAT_BASES.values()) releaseCanvas(fb.c);
    BASES.clear();
    FLAT_BASES.clear();
    SCALED_FLAT_CACHE.clear();
    SCALED_PIECES_CACHE.clear();
    clearRampCache();
  }
  function plant(id, seed, x, base2, scale, par, L, detail = 1, over, opts) {
    const sp = over ? { ...SPECIES[id], ...over } : SPECIES[id], cls = WCLASS[id] ?? "heavy", m = REF * scale / 818, s = m * SS;
    const res = opts?.res ?? (cls === "hero" ? 2 : scale >= 0.85 ? 1.5 : scale < 0.4 ? 0.75 : 1);
    const r = Math.sin((x + seed * 13.7) * 12.9898) * 43758.5453, ph = (r - Math.floor(r)) * 6.283;
    const rows = Math.max(6, Math.round(34 * Math.min(1, m) * detail)), cols = Math.max(2, Math.round(10 * Math.min(1, m) * detail));
    const deferLook = Boolean(opts?.deferLook);
    const sTex = deferLook ? Math.min(res, Math.pow(2, Math.ceil(Math.log2(Math.max(0.05, s)) * 3) / 3)) : s;
    const scDraw = deferLook ? m / sTex : 1 / SS;
    const T = {
      id,
      cls,
      x,
      base: base2,
      par,
      s: sTex,
      sc: scDraw,
      m,
      pieces: [],
      top: sp.cy - sp.ryT,
      ccx: sp.cx ?? 333 + (sp.lean ?? 0),
      ccy: sp.cy,
      cr: sp.rx,
      ry: sp.ryT,
      ph,
      lean: cls === "hero" ? 0 : Math.sin(ph * 3.1) * 0.5 * 0.02,
      amp: 26,
      rows,
      cols,
      strips: Math.max(1, Math.round(9 * Math.min(1, m * 1.3) * detail)),
      cols2: deferLook ? leafColours(id) : leafColours(id),
      look: deferLook ? parseLook(L) : void 0
    };
    const overKey = over ? JSON.stringify(over) : "";
    if (cls === "shrub" || opts?.flat) {
      const fkey = `${id}#${seed}#${res}#${overKey}`;
      let fb = FLAT_BASES.get(fkey);
      if (!fb) {
        fb = buildTreeCropped(seed, sp, res);
        FLAT_BASES.set(fkey, fb);
      }
      if (deferLook) {
        const skey = `${fkey}|${sTex}|${L.blur}`;
        let hit = SCALED_FLAT_CACHE.get(skey);
        if (!hit) {
          hit = scaled(fb.c, sTex, L, res, true);
          SCALED_FLAT_CACHE.set(skey, hit);
        }
        T.flat = hit.c;
        T.flatOx = fb.ox;
        T.flatOy = fb.oy;
        T.flatPad = hit.pad;
      } else {
        const hit = scaled(fb.c, sTex, L, res, false);
        T.flat = hit.c;
        T.flatOx = fb.ox;
        T.flatOy = fb.oy;
        T.flatPad = hit.pad;
      }
      return T;
    }
    const key = `${id}#${seed}#${res}#${overKey}`;
    if (!BASES.has(key)) BASES.set(key, buildTreePieces(seed, sp, res, deferLook));
    if (deferLook) {
      const skey = `${key}|${sTex}|${L.blur}|${rows}x${cols}`;
      let cached = SCALED_PIECES_CACHE.get(skey);
      if (!cached) {
        cached = BASES.get(key).map((P) => {
          const { c, pad } = scaled(P.c, sTex, L, res, true);
          const hp = { ...P, c, pad };
          if (P.kind === "wood") {
            const pRows = Math.max(2, Math.min(rows, Math.round(P.c.height / res / 26)));
            const pCols = Math.max(1, Math.min(cols, Math.round(P.c.width / res / 68)));
            hp.rows = pRows;
            hp.cols = pCols;
            hp.cells = liveCells(P.c, pRows, pCols);
          }
          return hp;
        });
        SCALED_PIECES_CACHE.set(skey, cached);
      }
      T.pieces = cached;
    } else {
      T.pieces = BASES.get(key).map((P) => {
        const { c, pad } = scaled(P.c, sTex, L, res, false);
        const hp = { ...P, c, pad };
        if (P.kind === "wood") {
          const pRows = Math.max(2, Math.min(rows, Math.round(P.c.height / res / 26)));
          const pCols = Math.max(1, Math.min(cols, Math.round(P.c.width / res / 68)));
          hp.rows = pRows;
          hp.cols = pCols;
          hp.cells = liveCells(P.c, pRows, pCols);
        }
        return hp;
      });
    }
    return T;
  }

  // src/anime/hillside/grass.ts
  var hx2 = (c) => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var lerpC2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  var css2 = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function rng2(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var FLOWER_PRESETS = {
    sakura: ["#f7a8c4", "#fde8ef", "#f282aa"],
    lavender: ["#9d7fe8", "#c6b0f7", "#7b5cd6"],
    blue: ["#68a8f5", "#eef6ff", "#4b8ae6"],
    red: ["#e84545", "#f58442", "#d62839"],
    yellow: ["#f5c83c", "#ffe36e", "#e8a224"],
    white: ["#ffffff", "#f5efe0", "#e6eed8"],
    wildflower: ["#f4c84a", "#f6f3ea", "#f28fb3", "#8cb8f5", "#b58df2", "#f2854b"]
  };
  function hexToRgb01(hex2) {
    const n = parseInt(hex2.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function parseWeColor(input, fallback) {
    if (typeof input !== "string") return fallback;
    const s = input.trim();
    if (!s) return fallback;
    if (s.startsWith("#")) {
      let h = s.slice(1);
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      if (/^[0-9a-fA-F]{6}$/.test(h)) return hexToRgb01("#" + h);
      return fallback;
    }
    const parts = s.split(/[\s,]+/).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every((v) => Number.isFinite(v))) {
      const scale = Math.max(parts[0], parts[1], parts[2]) > 1.001 ? 255 : 1;
      const clamp01 = (v) => Math.max(0, Math.min(1, v / scale));
      return [clamp01(parts[0]), clamp01(parts[1]), clamp01(parts[2])];
    }
    return fallback;
  }
  function resolveFlowerPalette(cfg) {
    switch (cfg.mode) {
      case "auto":
        return null;
      case "custom1":
        return [cfg.color1];
      case "custom2":
        return [cfg.color1, cfg.color2];
      case "custom3":
        return [cfg.color1, cfg.color2, cfg.color3];
      default: {
        const hexList = FLOWER_PRESETS[cfg.mode];
        return hexList ? hexList.map(hexToRgb01) : null;
      }
    }
  }
  var DARK = ["#2c6a2e", "#357634", "#2a5f33", "#3f7e35", "#4a7a36"];
  var TIP = ["#b2da74", "#cde58a", "#dcdc7a", "#a3d06a", "#e8da8a", "#c9c27a"];
  var PDARK = ["#1d4426", "#22502a", "#1a3d25", "#28572c"];
  var PTIP = ["#4f8f3a", "#3f7d34", "#5c9a40", "#477f36", "#6aa848"];
  var DARK_AUTUMN = ["#474f2b", "#56542c", "#3d482b", "#63562d", "#58482c"];
  var TIP_AUTUMN = ["#c8b062", "#d9b55c", "#c68a48", "#b89a56", "#e0c678", "#b47442"];
  var PDARK_AUTUMN = ["#303622", "#3c3a22", "#2b3220", "#453b22"];
  var PTIP_AUTUMN = ["#867d3d", "#967b3c", "#7c6a38", "#a68846", "#726e3a"];
  var DARK_WINTER = ["#5e727e", "#687982", "#536672", "#6f7a80", "#5c6f7a"];
  var TIP_WINTER = ["#dce6f0", "#e8f0f8", "#ccd8e4", "#d8d4c8", "#eef5fc", "#c2d2e0"];
  var PDARK_WINTER = ["#3e4e5c", "#485866", "#384754", "#505e6a"];
  var PTIP_WINTER = ["#a8bccd", "#bdd0df", "#9ab0c2", "#cedee9", "#b6c6d4"];
  function makeBlades(o) {
    const r = rng2(o.seed), B = [], hzc = hx2(o.hazeCol ?? "#cfe3e6");
    const season = o.season ?? "summer";
    const winter = season === "winter" || season === "christmas";
    const autumn = season === "autumn" || season === "halloween";
    const dark = o.plain ? winter ? PDARK_WINTER : autumn ? PDARK_AUTUMN : PDARK : winter ? DARK_WINTER : autumn ? DARK_AUTUMN : DARK;
    const tip = o.plain ? winter ? PTIP_WINTER : autumn ? PTIP_AUTUMN : PTIP : winter ? TIP_WINTER : autumn ? TIP_AUTUMN : TIP;
    const hzc01 = [hzc[0] / 255, hzc[1] / 255, hzc[2] / 255];
    const colorCache = /* @__PURE__ */ new Map();
    const gpuOnly = Boolean(o.gpuOnly);
    const resolveCol = (c) => {
      let hit = colorCache.get(c);
      if (!hit) {
        const rgb = lerpC2(hx2(c), hzc, o.hz);
        hit = { css: gpuOnly ? "" : css2(rgb), rgb, rgb01: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255] };
        colorCache.set(c, hit);
      }
      return hit;
    };
    for (let i = 0; i < o.n; i++) {
      let d = Math.pow(r(), 0.8), x = r() * o.w;
      if (o.clumps) {
        const c = r() * o.clumps | 0, cr = rng2(o.seed * 977 + c), cx = cr() * o.w, cd = cr();
        const sp = (o.size0 + (o.size1 - o.size0) * cd) * (1.2 + cr() * 1.6);
        x = cx + (r() + r() + r() - 1.5) * sp * 1.3;
        d = Math.max(0, Math.min(1, cd + (r() - 0.5) * sp * 0.5 / Math.max(1, o.y1 - o.y0)));
      }
      const y = o.y0 + (o.y1 - o.y0) * d, sz = o.size0 + (o.size1 - o.size0) * d;
      const clump = 0.55 + 0.45 * Math.abs(Math.sin(x * 0.014 + o.seed));
      if (o.skip && o.skip(x, y, r())) continue;
      const q = r();
      const kind = o.plain ? q < 0.6 ? 0 : 1 : winter ? q < 0.72 ? 0 : q < 0.89 ? 1 : 2 : autumn ? q < 0.72 ? 0 : q < 0.89 ? 1 : q < 0.978 ? 2 : 3 : q < 0.74 ? 0 : q < 0.9 ? 1 : q < 0.965 ? 2 : 3;
      const h = sz * (kind === 1 ? 0.7 : kind >= 2 ? 1.5 : 1) * (0.55 + r() * 0.75) * clump * (o.plain ? 1 : 1.3);
      const tc = tip[r() * tip.length | 0];
      const fr = kind === 3 ? r() : void 0;
      const rawHex = kind === 3 ? autumn ? fr < 0.65 ? "#e89c32" : "#f2e2be" : fr < 0.6 ? "#f4c84a" : "#f6f3ea" : void 0;
      const headInfo = kind === 3 ? resolveCol(rawHex) : kind === 2 ? resolveCol(winter ? "#dce4ec" : autumn ? "#d4bc88" : "#dcd5a2") : void 0;
      const c0Info = resolveCol(dark[r() * dark.length | 0]);
      const c1Info = resolveCol(tc);
      B.push({
        x,
        y,
        h,
        w: Math.max(0.7, sz * (kind === 1 ? 0.14 : 0.06) * (0.7 + r() * 0.6)),
        lean: (r() - 0.5) * 0.3,
        flex: 0.2 + r() * 0.25,
        kind,
        c0: c0Info.css,
        c1: c1Info.css,
        t1: c1Info.rgb,
        c0Rgb: c0Info.rgb01,
        c1Rgb: c1Info.rgb01,
        ph: r() * 6.28,
        par: o.par(y),
        head: gpuOnly ? void 0 : headInfo?.css,
        headRgb: headInfo?.rgb01,
        fr,
        hz: kind === 3 ? o.hz : void 0,
        hzc: kind === 3 ? hzc01 : void 0,
        rawHead: rawHex ? hexToRgb01(rawHex) : void 0
      });
    }
    return B.sort((a, b) => a.y - b.y);
  }

  // src/anime/hillside/clouds.ts
  var mk2 = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  function cumulus(g, cx, base2, sx, hz, seed, tall, sun) {
    const r = rng2(seed), P = [];
    const wide = tall < 0.9 ? 1.45 : 1;
    for (let i = 0; i < 22; i++) {
      const u = (r() * 2 - 1) * 0.58;
      P.push([cx + u * 210 * sx * wide, base2 - (16 + r() * 12) * sx, (24 + r() * 20) * sx * (1 - 0.3 * Math.abs(u))]);
    }
    for (let i = 0; i < 13; i++) {
      const u = (r() * 2 - 1) * 0.6;
      P.push([cx + u * 160 * sx * wide, base2 - (45 + r() * 45 * tall) * sx, (28 + r() * 30) * sx * (1 - 0.35 * Math.abs(u))]);
    }
    for (let i = 0; i < (tall < 0.9 ? 0 : 6); i++) {
      const u = (r() * 2 - 1) * 0.42;
      P.push([cx + u * 120 * sx - 18 * sx, base2 - (95 + r() * 60 * tall) * sx * tall, (26 + r() * 26) * sx]);
    }
    const big = P.slice(22);
    for (let i = 0; i < 70; i++) {
      const [x, y, rad] = big[r() * big.length | 0], a = -Math.PI * (0.05 + r() * 0.9);
      P.push([x + Math.cos(a) * rad * 0.92, y + Math.sin(a) * rad * 0.92, rad * (0.16 + r() * 0.22)]);
    }
    const bw = 560 * sx * wide, bh = 340 * sx * tall, q = mk2(bw, bh + 20), k = q.getContext("2d");
    const ox = cx - bw / 2, oy = base2 - bh;
    let lx = sun.x - cx, ly = -260;
    const ll = Math.hypot(lx, ly);
    lx /= ll;
    ly /= ll;
    const disc = (c, x, y, rad) => {
      c.moveTo(x - ox + rad, y - oy);
      c.arc(x - ox, y - oy, rad, 0, Math.PI * 2);
    };
    k.fillStyle = "#fff";
    k.beginPath();
    for (const [x, y, rad] of P) disc(k, x, y, rad);
    k.fill();
    k.clearRect(0, bh - 6 * sx, bw, 40 * sx + 6);
    k.globalCompositeOperation = "source-atop";
    const cxl = bw / 2, cyl = bh * 0.55, R = Math.max(bw, bh) * 0.5;
    const vg = k.createLinearGradient(cxl + lx * R * 0.7, cyl + ly * R * 0.7, cxl - lx * R * 0.5, cyl - ly * R * 0.4);
    vg.addColorStop(0, "#fff6e2");
    vg.addColorStop(0.45, "#f8f6f3");
    vg.addColorStop(0.8, "#d7d9e9");
    vg.addColorStop(1, "#adb4d2");
    k.fillStyle = vg;
    k.fillRect(0, 0, bw, bh + 20);
    const wt = k.createLinearGradient(0, 0, 0, bh * 0.55);
    wt.addColorStop(0, "rgba(255,230,186,0.42)");
    wt.addColorStop(1, "rgba(255,230,186,0)");
    k.fillStyle = wt;
    k.fillRect(0, 0, bw, bh + 20);
    const sh = mk2(bw, bh + 20), sk = sh.getContext("2d"), lit = mk2(bw, bh + 20), lk = lit.getContext("2d");
    for (const [x, y, rad] of [...big].sort((a, b) => b[1] - a[1])) {
      sk.globalCompositeOperation = "source-over";
      sk.fillStyle = "rgba(128,136,180,0.18)";
      sk.beginPath();
      disc(sk, x - lx * rad * 0.25, y - ly * rad * 0.25 + rad * 0.15, rad);
      sk.fill();
      sk.globalCompositeOperation = "destination-out";
      sk.beginPath();
      disc(sk, x, y, rad * 0.98);
      sk.fill();
      lk.globalCompositeOperation = "source-over";
      lk.fillStyle = "rgba(255,247,228,0.55)";
      lk.beginPath();
      disc(lk, x, y, rad);
      lk.fill();
      lk.globalCompositeOperation = "destination-out";
      lk.beginPath();
      disc(lk, x - lx * rad * 0.5, y - ly * rad * 0.5, rad * 1.05);
      lk.fill();
    }
    k.filter = `blur(${(3 * sx).toFixed(1)}px)`;
    k.drawImage(sh, 0, 0);
    k.filter = `blur(${(4 * sx).toFixed(1)}px)`;
    k.drawImage(lit, 0, 0);
    k.filter = "none";
    releaseCanvas(sh);
    releaseCanvas(lit);
    const bg = k.createLinearGradient(0, bh - 60 * sx, 0, bh);
    bg.addColorStop(0, "rgba(130,138,182,0)");
    bg.addColorStop(1, "rgba(118,126,172,0.55)");
    k.fillStyle = bg;
    k.fillRect(0, 0, bw, bh + 20);
    for (let i = 0; i < 420 * sx; i++) {
      const x = r() * bw, y = r() * bh, side = ((x - cxl) * lx + (y - cyl) * ly) / R;
      k.fillStyle = side > -0.1 ? `rgba(255,249,236,${0.08 + r() * 0.14})` : `rgba(128,138,182,${0.06 + r() * 0.12})`;
      k.beginPath();
      k.ellipse(x, y, (6 + r() * 14) * sx, (2 + r() * 4) * sx, (r() - 0.5) * 0.7, 0, Math.PI * 2);
      k.fill();
    }
    if (hz > 0) {
      k.fillStyle = `rgba(206,226,240,${hz})`;
      k.fillRect(0, 0, bw, bh + 20);
    }
    k.globalCompositeOperation = "source-over";
    const wc = mk2(bw, bh + 20), wk = wc.getContext("2d");
    wk.filter = `blur(${(2.6 * sx).toFixed(1)}px)`;
    for (let i = 0; i < (tall < 0.9 ? 4 : 9); i++) {
      const y = bh - (10 + r() * 44) * sx, xc = bw * (0.32 + r() * 0.4), len = (35 + r() * 70) * sx;
      wk.fillStyle = `rgba(${r() < 0.5 ? "246,244,240" : "214,218,236"},${0.1 + r() * 0.12})`;
      wk.beginPath();
      wk.ellipse(xc, y, len, (2 + r() * 3.5) * sx, (r() - 0.5) * 0.06, 0, Math.PI * 2);
      wk.fill();
    }
    k.drawImage(wc, 0, 0);
    releaseCanvas(wc);
    const fc = mk2(bw, bh + 20), fk = fc.getContext("2d");
    fk.filter = `blur(${(3.2 * sx).toFixed(1)}px)`;
    for (let i = 0; i < (tall < 0.9 ? 8 : 16); i++) {
      const [x, y, rad] = big[r() * big.length | 0], len = rad * (1 + r() * 1.4);
      fk.fillStyle = `rgba(255,246,232,${0.1 + r() * 0.1})`;
      fk.beginPath();
      fk.ellipse(x - ox + len * 0.5, y - oy - rad * (0.55 + r() * 0.3), len, (2 + r() * 3) * sx, -0.08 + r() * 0.06, 0, Math.PI * 2);
      fk.fill();
    }
    k.globalCompositeOperation = "source-over";
    k.drawImage(fc, 0, 0);
    releaseCanvas(fc);
    const soft = mk2(bw, bh + 20), so = soft.getContext("2d");
    so.filter = `blur(${(2.2 * sx).toFixed(1)}px)`;
    so.drawImage(q, 0, 0);
    k.globalCompositeOperation = "destination-in";
    k.drawImage(soft, 0, 0);
    g.save();
    g.globalAlpha = 0.22;
    g.drawImage(soft, ox, oy);
    g.restore();
    releaseCanvas(soft);
    k.globalCompositeOperation = "destination-out";
    const fb = k.createLinearGradient(0, bh - 10 * sx, 0, bh + 2);
    fb.addColorStop(0, "rgba(0,0,0,0)");
    fb.addColorStop(1, "rgba(0,0,0,1)");
    k.fillStyle = fb;
    k.fillRect(0, bh - 10 * sx, bw, 40 * sx);
    g.save();
    g.filter = `blur(${(0.7 + 1.6 * hz).toFixed(1)}px)`;
    g.drawImage(q, ox, oy);
    g.restore();
    releaseCanvas(q);
  }
  function cloudDeck(w, h, list, sun, seed, nativeHalf = false) {
    const hw = Math.max(1, Math.ceil(w * 0.5)), hh = Math.max(1, Math.ceil(h * 0.5));
    const hc = mk2(hw, hh), hg = hc.getContext("2d");
    const hSun = { x: sun.x * 0.5, y: sun.y * 0.5 };
    list.forEach(([x, b, s, hz, tall], i) => cumulus(hg, x * 0.5, b * 0.5, s * 0.5, hz, seed + i, tall, hSun));
    if (nativeHalf) return hc;
    const c = mk2(w, h), g = c.getContext("2d");
    g.drawImage(hc, 0, 0, w, h);
    releaseCanvas(hc);
    return c;
  }
  function cirrusDeck(w, h, seed, nativeHalf = false) {
    const hw = Math.max(1, Math.ceil(w * 0.5)), hh = Math.max(1, Math.ceil(h * 0.5));
    const hc = mk2(hw, hh), hg = hc.getContext("2d"), r = rng2(seed);
    hg.filter = "blur(2.4px)";
    for (let band = 0; band < 5; band++) {
      const cx0 = r() * hw;
      const cy0 = hh * (0.14 + band * 0.13 + (r() - 0.5) * 0.05);
      const wisps = 9 + (r() * 6 | 0);
      for (let i = 0; i < wisps; i++) {
        const ox = (i - wisps * 0.5) * (16 + r() * 14);
        const oy = (r() - 0.5) * 16 - ox * 0.04;
        const rx = 38 + r() * 68;
        const ry = 2.2 + r() * 3.8;
        const tilt = -0.06 + (r() - 0.5) * 0.08;
        const alpha = 0.07 + r() * 0.09;
        for (const shift of [-hw, 0, hw]) {
          const x = cx0 + ox + shift, y = cy0 + oy;
          if (x + rx < -10 || x - rx > hw + 10) continue;
          const grad = hg.createLinearGradient(x - rx, y, x + rx, y);
          grad.addColorStop(0, "rgba(255,255,255,0)");
          grad.addColorStop(0.28, `rgba(255,252,246,${alpha})`);
          grad.addColorStop(0.72, `rgba(236,244,255,${alpha * 0.85})`);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          hg.fillStyle = grad;
          hg.beginPath();
          hg.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
          hg.fill();
        }
      }
    }
    if (nativeHalf) return hc;
    const c = mk2(w, h), g = c.getContext("2d");
    g.drawImage(hc, 0, 0, w, h);
    releaseCanvas(hc);
    return c;
  }

  // src/anime/hillside/hero.ts
  var TB = { x: 337, y: 1066 };
  var BK2 = ["#b89e84", "#9c826a", "#6e5a4c", "#4a3636", "#2e2228"];
  function attachHero(T, snowy = false) {
    T.extra = (g, x) => {
      const m = T.m, X = (u) => x + (u - TB.x) * m, Y = (v) => T.base + (v - TB.y) * m;
      const roots = [[-1, 150, 1074, 26], [-1, 104, 1082, 22], [1, 92, 1082, 22], [1, 128, 1074, 18]];
      for (const [sd, reach, vy, w] of roots) {
        const sx0 = TB.x + sd * 40, ex = TB.x + sd * reach, cx = TB.x + sd * reach * 0.62, cy = 1068;
        const N = 14, up = [], dn = [];
        for (let k = 0; k <= N; k++) {
          const s = k / N, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
          const px = a * sx0 + b * cx + c * ex, py = a * 1050 + b * cy + c * vy, ww = w * Math.pow(1 - s, 1.2) + 1.5;
          up.push([X(px), Y(py - ww * 0.55)]);
          dn.push([X(px), Y(py + ww * 0.45)]);
        }
        g.fillStyle = BK2[3];
        g.beginPath();
        up.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b));
        [...dn].reverse().forEach(([a, b]) => g.lineTo(a, b));
        g.closePath();
        g.fill();
        g.strokeStyle = BK2[4];
        g.lineWidth = Math.max(1, 2.4 * m);
        g.beginPath();
        dn.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b));
        g.stroke();
        g.strokeStyle = sd < 0 ? BK2[1] : BK2[2];
        g.lineWidth = Math.max(1, 4 * m);
        g.lineCap = "round";
        g.beginPath();
        up.forEach(([a, b], i) => i ? g.lineTo(a, b + 1.2 * m) : g.moveTo(a, b + 1.2 * m));
        g.stroke();
        if (snowy) {
          g.strokeStyle = "rgba(168,194,220,0.85)";
          g.lineWidth = Math.max(1.5, 5.2 * m);
          g.lineCap = "round";
          g.beginPath();
          up.forEach(([a, b], i) => i ? g.lineTo(a, b - 0.6 * m) : g.moveTo(a, b - 0.6 * m));
          g.stroke();
          g.strokeStyle = "rgba(244,249,255,0.95)";
          g.lineWidth = Math.max(1.2, 3.6 * m);
          g.beginPath();
          up.forEach(([a, b], i) => i ? g.lineTo(a, b - 1.6 * m) : g.moveTo(a, b - 1.6 * m));
          g.stroke();
        }
      }
      if (snowy) {
        const sg = g.createRadialGradient(X(TB.x + 4), Y(TB.y + 4), 0, X(TB.x + 4), Y(TB.y + 4), 105 * m);
        sg.addColorStop(0, "rgba(244,249,255,0.55)");
        sg.addColorStop(0.65, "rgba(220,234,246,0.28)");
        sg.addColorStop(1, "rgba(220,234,246,0)");
        g.save();
        g.translate(X(TB.x + 4), Y(TB.y + 4));
        g.scale(1.4, 0.26);
        g.fillStyle = sg;
        g.fillRect(-105 * m, -105 * m, 210 * m, 210 * m);
        g.restore();
      }
    };
  }

  // src/anime/hillside/sky.ts
  var clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  var sstep2 = (a, b, x) => {
    const u = clamp((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  var mix = (a, b, u) => a + (b - a) * u;
  var mix3Into = (out, a, b, u) => {
    out[0] = a[0] + (b[0] - a[0]) * u;
    out[1] = a[1] + (b[1] - a[1]) * u;
    out[2] = a[2] + (b[2] - a[2]) * u;
  };
  var hex = (s) => {
    const n = parseInt(s.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };
  var D2R = Math.PI / 180;
  var Q = new URLSearchParams(location.search);
  var num = (k) => Q.has(k) && Q.get(k) !== "" && isFinite(+Q.get(k)) ? +Q.get(k) : null;
  var initHour = num("hour");
  var CYCLE = num("cycle") ?? 0;
  var T0 = Date.now();
  var yr = (/* @__PURE__ */ new Date()).getFullYear();
  var stdOffsetMin = Math.max(new Date(yr, 0, 1).getTimezoneOffset(), new Date(yr, 6, 1).getTimezoneOffset());
  var isWinterLike = (s) => s === "winter" || s === "christmas";
  var isAutumnLike = (s) => s === "autumn" || s === "halloween";
  var isHolidaySeason = (s) => s === "christmas" || s === "halloween" || s === "newyear";
  function parseSeasonPref(raw) {
    const s = (raw ?? "").trim().toLowerCase();
    if (s === "summer" || s === "verao" || s === "ver\xE3o") return "summer";
    if (s === "autumn" || s === "outono" || s === "fall") return "autumn";
    if (s === "winter" || s === "inverno") return "winter";
    if (s === "christmas" || s === "natal" || s === "xmas") return "christmas";
    if (s === "halloween" || s === "bruxas" || s === "dia das bruxas") return "halloween";
    if (s === "newyear" || s === "new-year" || s === "reveillon" || s === "r\xE9veillon" || s === "reveion" || s === "anonovo" || s === "ano-novo" || s === "nye") return "newyear";
    return "auto";
  }
  function parseTimePreset(raw) {
    const s = (raw ?? "").trim().toLowerCase();
    if (s === "golden" || s === "goldenhour" || s === "golden-hour" || s === "horadourada" || s === "dourada") return "golden";
    if (s === "dawn" || s === "amanhecer") return "dawn";
    if (s === "morning" || s === "manha" || s === "manh\xE3") return "morning";
    if (s === "noon" || s === "meiodia" || s === "meio-dia" || s === "day" || s === "dia") return "noon";
    if (s === "sunset" || s === "pordosol" || s === "por-do-sol") return "sunset";
    if (s === "dusk" || s === "crepusculo" || s === "crep\xFAsculo" || s === "bluehour") return "dusk";
    if (s === "night" || s === "noite") return "night";
    return "custom";
  }
  var initPreset = Q.get("golden") === "1" ? "golden" : parseTimePreset(Q.get("phase") ?? Q.get("preset"));
  var lat = num("lat") ?? -23.55;
  var lon = num("lon") ?? -stdOffsetMin / 4;
  var realTime = initHour === null && initPreset === "custom";
  var fixedHour = initHour;
  var timePreset = initPreset;
  var fogOverride = num("fog");
  var seasonPref = Q.get("halloween") === "1" || Q.get("bruxas") === "1" ? "halloween" : Q.get("christmas") === "1" || Q.get("natal") === "1" ? "christmas" : Q.get("reveillon") === "1" || Q.get("newyear") === "1" || Q.get("anonovo") === "1" || Q.get("reveion") === "1" ? "newyear" : parseSeasonPref(Q.get("season"));
  var holidaysEnabled = Q.get("holidays") !== "0" && Q.get("christmas") !== "0" && Q.get("natal") !== "0" && Q.get("halloween") !== "0" && Q.get("reveillon") !== "0" && Q.get("newyear") !== "0" && Q.get("anonovo") !== "0";
  var enableFireflies = true;
  var enableMeteors = true;
  var isSouth = () => lat < 0;
  var hasFogOverride = () => fogOverride !== null;
  var getLocation = () => ({ lat, lon });
  var getClockConfig = () => ({ realTime, hour: fixedHour, preset: timePreset });
  function setClockConfig(opts) {
    if (opts.realTime !== void 0) realTime = opts.realTime;
    if (opts.hour !== void 0) fixedHour = opts.hour;
    if (opts.preset !== void 0) timePreset = opts.preset;
  }
  function setLocationConfig(newLat, newLon) {
    if (isFinite(newLat)) lat = clamp(newLat, -89.5, 89.5);
    if (isFinite(newLon)) lon = clamp(newLon, -180, 180);
  }
  function setFogOverride(v) {
    fogOverride = v === null ? null : clamp(v, 0, 1);
  }
  function setSeasonPref(pref) {
    seasonPref = pref;
  }
  function setHolidaysEnabled(enabled2) {
    holidaysEnabled = enabled2;
  }
  function setSkyFeatures(opts) {
    if (opts.fireflies !== void 0) enableFireflies = opts.fireflies;
    if (opts.meteors !== void 0) enableMeteors = opts.meteors;
  }
  var _clockDate = /* @__PURE__ */ new Date();
  var _fixedDate = Q.get("date") ? /* @__PURE__ */ new Date(Q.get("date") + "T00:00:00") : null;
  var cachedYear = -1;
  var cachedYearStartMs = 0;
  function yearStartMs(year) {
    if (year !== cachedYear) {
      cachedYear = year;
      cachedYearStartMs = new Date(year, 0, 0).getTime();
    }
    return cachedYearStartMs;
  }
  function clock() {
    if (_fixedDate && !isNaN(_fixedDate.getTime())) {
      _clockDate.setTime(_fixedDate.getTime() + (fixedHour ?? 12) * 36e5);
      return _clockDate;
    }
    if (!realTime && fixedHour !== null) {
      _clockDate.setTime(Date.now());
      _clockDate.setHours(0, 0, 0, 0);
      _clockDate.setTime(_clockDate.getTime() + fixedHour * 36e5);
      return _clockDate;
    }
    if (CYCLE > 0) {
      _clockDate.setTime(T0 + (Date.now() - T0) * 86400 / CYCLE);
      return _clockDate;
    }
    _clockDate.setTime(Date.now());
    return _clockDate;
  }
  function isHalloweenWeek(d = clock()) {
    const m = d.getMonth(), day = d.getDate();
    return m === 9 && day >= 15 || m === 10 && day <= 2;
  }
  function isChristmasWeek(d = clock()) {
    return d.getMonth() === 11 && d.getDate() >= 1 && d.getDate() <= 25;
  }
  function isNewYearEvent(d = clock()) {
    const m = d.getMonth(), day = d.getDate();
    return m === 11 && day === 31 || m === 0 && day === 1;
  }
  function isNewYearMidnightWindow(d = clock()) {
    const m = d.getMonth(), day = d.getDate();
    const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    return m === 11 && day === 31 && h >= 23 + 55 / 60 || m === 0 && day === 1 && h <= 0.5;
  }
  function getActiveSeason(d) {
    if (seasonPref !== "auto") return seasonPref;
    const curD = d ?? clock();
    if (holidaysEnabled) {
      if (isNewYearEvent(curD)) return "newyear";
      if (isChristmasWeek(curD)) return "christmas";
      if (isHalloweenWeek(curD)) return "halloween";
    }
    const doy = (curD.getTime() - yearStartMs(curD.getFullYear())) / 864e5;
    if (isSouth()) {
      if (doy >= 79 && doy < 172) return "autumn";
      if (doy >= 172 && doy < 265) return "winter";
      return "summer";
    }
    if (doy >= 265 && doy < 355) return "autumn";
    if (doy >= 355 || doy < 79) return "winter";
    return "summer";
  }
  var SEASON = getActiveSeason();
  var KEYS = [
    { el: -90, top: "#0a142d", mid: "#152754", hor: "#233d72", a: 1, tint: [0.31, 0.39, 0.65], desat: 0.44, lift: [0.014, 0.022, 0.052] },
    { el: -16, top: "#0d1938", mid: "#192e60", hor: "#2a4680", a: 1, tint: [0.34, 0.42, 0.67], desat: 0.4, lift: [0.015, 0.024, 0.054] },
    { el: -9, top: "#12224c", mid: "#26407a", hor: "#4c558e", a: 1, tint: [0.43, 0.48, 0.71], desat: 0.33, lift: [0.015, 0.021, 0.045] },
    { el: -4, top: "#182a5e", mid: "#4b5794", hor: "#d58a7c", a: 1, tint: [0.56, 0.5, 0.66], desat: 0.22, lift: [0.012, 0.01, 0.022] },
    { el: 0, top: "#26468a", mid: "#c47c86", hor: "#ff9d56", a: 0.98, tint: [0.96, 0.72, 0.54], desat: 0.07, lift: [0.014, 7e-3, 2e-3] },
    { el: 3.5, top: "#2b5ca8", mid: "#e2a36e", hor: "#ffce68", a: 0.92, tint: [1.1, 0.91, 0.58], desat: 0, lift: [0.014, 7e-3, 0] },
    { el: 7.5, top: "#2963b8", mid: "#e6ba7a", hor: "#ffe184", a: 0.82, tint: [1.09, 0.95, 0.65], desat: 0, lift: [0.01, 5e-3, 0] },
    { el: 13.5, top: "#2362be", mid: "#b9cce0", hor: "#fbe09e", a: 0.44, tint: [1.05, 0.97, 0.8], desat: 0, lift: [3e-3, 1e-3, 0] },
    { el: 21, top: "#1b5fbe", mid: "#7ab8e0", hor: "#e8f2dc", a: 0, tint: [1, 1, 1], desat: 0, lift: [0, 0, 0] },
    { el: 91, top: "#1b5fbe", mid: "#7ab8e0", hor: "#e8f2dc", a: 0, tint: [1, 1, 1], desat: 0, lift: [0, 0, 0] }
  ];
  var KC = KEYS.map((k) => ({ ...k, topC: hex(k.top), midC: hex(k.mid), horC: hex(k.hor) }));
  function elevation(latD, decD, haD) {
    const s = Math.sin(latD * D2R) * Math.sin(decD * D2R) + Math.cos(latD * D2R) * Math.cos(decD * D2R) * Math.cos(haD * D2R);
    return Math.asin(clamp(s, -1, 1)) / D2R;
  }
  var wrap180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
  var PRESET_SOLAR = {
    dawn: { el: -1.5, afternoon: false },
    morning: { el: 22, afternoon: false },
    noon: { el: 60, afternoon: false, fixedHa: 0 },
    golden: { el: 6, afternoon: true },
    sunset: { el: 0, afternoon: true },
    dusk: { el: -5.5, afternoon: true },
    night: { el: -35, afternoon: true, fixedHa: 180 }
  };
  var _haSolved = { ha: 0, exact: true };
  function solveHourAngle(latD, decD, targetEl, afternoon) {
    const denom = Math.cos(latD * D2R) * Math.cos(decD * D2R);
    const rawCos = Math.abs(denom) < 1e-5 ? Math.sin(targetEl * D2R) >= 0 ? 1 : -1 : (Math.sin(targetEl * D2R) - Math.sin(latD * D2R) * Math.sin(decD * D2R)) / denom;
    const exact = rawCos >= -1 && rawCos <= 1;
    const haAbs = Math.acos(clamp(rawCos, -1, 1)) / D2R;
    _haSolved.ha = afternoon ? haAbs : -haAbs;
    _haSolved.exact = exact;
    return _haSolved;
  }
  var todOut = {
    hour: 12,
    secs: 0,
    el: 0,
    day: 1,
    night: 0,
    warm: 0,
    golden: 0,
    stars: 0,
    fireflies: 0,
    meteors: 0,
    tint: [1, 1, 1],
    desat: 0,
    lift: [0, 0, 0],
    skyA: 0,
    skyTop: [0, 0, 0],
    skyMid: [0, 0, 0],
    skyHor: [0, 0, 0],
    sunX: 0,
    sunY: 0,
    sunA: 1,
    sunVis: 1,
    sunCol: [1, 1, 1],
    moonX: 0,
    moonY: 0,
    moonA: 0,
    moonPhase: 0,
    moonIllum: 0,
    fog: 0,
    fogCol: [0, 0, 0]
  };
  var _dayFogSummer = [0.84, 0.91, 0.93];
  var _dayFogAutumn = [0.9, 0.86, 0.81];
  var _dayFogWinter = [0.84, 0.89, 0.95];
  var _dayFogHallow = [0.76, 0.72, 0.84];
  var _goldenFog = [1, 0.83, 0.5];
  var _nightFogH0 = [0.1, 0.07, 0.18];
  var _nightFogH1 = [0.18, 0.15, 0.3];
  var _nightFogN0 = [0.08, 0.13, 0.25];
  var _nightFogN1 = [0.16, 0.23, 0.38];
  var _sunWarmCol = [1, 0.56, 0.28];
  var _sunDayCol = [1, 0.99, 0.95];
  var _sunGoldCol = [1, 0.84, 0.42];
  var _tmpWarmFog = [0, 0, 0];
  var _tmpNightFog = [0, 0, 0];
  var _tmpSunBase = [0, 0, 0];
  function timeOfDay() {
    const d = clock();
    const ms = d.getTime();
    let hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 36e5;
    const start2 = yearStartMs(d.getFullYear());
    const n = (ms - start2) / 864e5;
    const dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10));
    const B = 2 * Math.PI * (n - 81) / 364;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const utcH = (ms / 36e5 % 24 + 24) % 24;
    let solarH = utcH + lon / 15 + eot / 60;
    let ha = wrap180(15 * (solarH - 12));
    let el = elevation(lat, dec, ha);
    if (!realTime && timePreset !== "custom") {
      const spec = PRESET_SOLAR[timePreset];
      if (spec.fixedHa !== void 0) {
        ha = spec.fixedHa;
        el = elevation(lat, dec, ha);
      } else {
        const solved = solveHourAngle(lat, dec, spec.el, spec.afternoon);
        ha = solved.ha;
        el = solved.exact ? spec.el : spec.el;
      }
      solarH = 12 + ha / 15;
      const presetUtcH = solarH - lon / 15 - eot / 60;
      hour = ((presetUtcH - d.getTimezoneOffset() / 60) % 24 + 24) % 24;
    }
    let i = 0;
    while (i < KC.length - 2 && el > KC[i + 1].el) i++;
    const k0 = KC[i], k1 = KC[i + 1], u0 = clamp((el - k0.el) / (k1.el - k0.el)), u = u0 * u0 * (3 - 2 * u0);
    const morning = ha < 0 ? 0.68 * (1 - sstep2(2, 11, el)) : 0;
    const skyHor = todOut.skyHor, skyMid = todOut.skyMid, skyTop = todOut.skyTop;
    mix3Into(skyHor, k0.horC, k1.horC, u);
    mix3Into(skyMid, k0.midC, k1.midC, u);
    if (morning > 0) {
      skyHor[0] = mix(skyHor[0], skyHor[0] * 0.97, morning);
      skyHor[1] = mix(skyHor[1], skyHor[1] * 0.9, morning);
      skyHor[2] = mix(skyHor[2], skyHor[2] * 1.08, morning);
      skyMid[0] = mix(skyMid[0], skyMid[0] * 0.96, morning);
      skyMid[1] = mix(skyMid[1], skyMid[1] * 0.94, morning);
      skyMid[2] = mix(skyMid[2], skyMid[2] * 1.05, morning);
    }
    const jd = ms / 864e5 + 24405875e-1;
    const moonPhase = ((jd - 24515501e-1) / 29.530588853 % 1 + 1) % 1;
    const moonIllum = (1 - Math.cos(2 * Math.PI * moonPhase)) / 2;
    const mha = wrap180(ha - moonPhase * 360);
    const mel = elevation(lat, dec * Math.cos(2 * Math.PI * moonPhase), mha);
    const side = isSouth() ? -1 : 1;
    const moonX = W * 0.5 + side * (mha / 90) * W * 0.47;
    const moonY = HOR - 70 - clamp(mel, -30, 70) / 70 * (HOR - 70 - 95);
    const night = 1 - sstep2(-14, -3, el);
    const day = sstep2(-3, 10, el);
    const moonUp = sstep2(-2, 6, mel);
    const moonLight = moonUp * moonIllum;
    const tint = todOut.tint;
    mix3Into(tint, k0.tint, k1.tint, u);
    const nb = 0.94 + 0.34 * moonLight;
    const nbMul = mix(1, nb, night);
    tint[0] *= nbMul;
    tint[1] *= nbMul;
    tint[2] *= nbMul;
    mix3Into(skyTop, k0.topC, k1.topC, u);
    const skyMoon = night * moonLight;
    if (skyMoon > 1e-3) {
      const sm = skyMoon * 0.65;
      skyTop[0] += 0.03 * sm;
      skyTop[1] += 0.05 * sm;
      skyTop[2] += 0.09 * sm;
      skyMid[0] += 0.04 * sm;
      skyMid[1] += 0.07 * sm;
      skyMid[2] += 0.12 * sm;
      skyHor[0] += 0.05 * sm;
      skyHor[1] += 0.08 * sm;
      skyHor[2] += 0.13 * sm;
    }
    const sunY = HOR - 95 - clamp(el, -25, 40) / 40 * (HOR - 95 - SUN2.y);
    const sunX = SUN2.x - side * clamp(ha / 90, -1.3, 1.3) * 130;
    const warm = 1 - sstep2(1, 18, el);
    const golden = sstep2(-1, 3, el) * (1 - sstep2(9, 17.5, el)) * (ha < 0 ? 0.78 : 1);
    const season = getActiveSeason(d);
    const winter = isWinterLike(season), hallow = season === "halloween";
    const seasonFogK = hallow ? 1.45 : winter ? 1.38 : season === "autumn" ? 1.22 : 1;
    const morningFog = ha < 0 ? sstep2(-6, 2, el) * (1 - sstep2(4, 14, el)) : 0;
    const eveningFog = 1 - sstep2(-6, 4, el);
    const fog = fogOverride !== null ? clamp(fogOverride, 0, 1) : clamp((0.28 + 0.48 * morningFog + 0.28 * eveningFog + 0.08 * golden) * seasonFogK, 0, 1);
    const dayFogCol = hallow ? _dayFogHallow : winter ? _dayFogWinter : season === "autumn" ? _dayFogAutumn : _dayFogSummer;
    mix3Into(_tmpWarmFog, dayFogCol, skyHor, clamp(warm * (1 - night) * 0.85, 0, 1));
    mix3Into(_tmpWarmFog, _tmpWarmFog, _goldenFog, golden * 0.44);
    if (hallow) mix3Into(_tmpNightFog, _nightFogH0, _nightFogH1, moonLight);
    else mix3Into(_tmpNightFog, _nightFogN0, _nightFogN1, moonLight);
    mix3Into(todOut.fogCol, _tmpWarmFog, _tmpNightFog, night);
    mix3Into(_tmpSunBase, _sunWarmCol, _sunDayCol, 1 - warm);
    mix3Into(todOut.sunCol, _tmpSunBase, _sunGoldCol, golden * 0.68);
    mix3Into(todOut.lift, k0.lift, k1.lift, u);
    todOut.hour = hour;
    todOut.secs = ms / 1e3;
    todOut.el = el;
    todOut.day = day;
    todOut.night = night;
    todOut.warm = warm;
    todOut.golden = golden;
    todOut.stars = (1 - sstep2(-10.5, 0, el)) * (1 - 0.16 * moonLight);
    todOut.fireflies = enableFireflies ? 1 - sstep2(-9, 1, el) : 0;
    todOut.meteors = enableMeteors ? 1 - sstep2(-12, -4.5, el) : 0;
    todOut.desat = mix(k0.desat, k1.desat, u);
    todOut.skyA = mix(k0.a, k1.a, u);
    todOut.sunX = sunX;
    todOut.sunY = sunY;
    todOut.sunA = sstep2(-7, 0.5, el);
    todOut.sunVis = sstep2(-3, 4, el);
    todOut.moonX = moonX;
    todOut.moonY = moonY;
    todOut.moonA = moonUp * mix(0.38, 1, sstep2(-2, 10, -el + 6));
    todOut.moonPhase = moonPhase;
    todOut.moonIllum = moonIllum;
    todOut.fog = fog;
    return todOut;
  }

  // src/anime/hillside/oneOak.ts
  var mk3 = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  var clamp2 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  var modT = (t) => (t % LOOP + LOOP) % LOOP;
  var PAN = 260;
  var SUN2 = { x: 330, y: 150 };
  var cameraMotionEnabled = false;
  var mouseParallaxEnabled = true;
  var mouseTargetX = 0;
  var mouseTargetY = 0;
  var mouseSmoothX = 0;
  var mouseSmoothY = 0;
  var lastCamPerf = 0;
  function setCameraMotion(enabled2) {
    cameraMotionEnabled = Boolean(enabled2);
  }
  function setMouseParallax(enabled2) {
    mouseParallaxEnabled = Boolean(enabled2);
    if (!mouseParallaxEnabled) {
      mouseTargetX = 0;
      mouseTargetY = 0;
    }
  }
  function setMouseTarget(nx, ny) {
    mouseTargetX = clamp2(nx, -1, 1);
    mouseTargetY = clamp2(ny, -1, 1);
  }
  var camOut = { p: 0, z: 1 };
  function camera(t) {
    const now = performance.now();
    const dt = lastCamPerf > 0 ? Math.min(0.1, Math.max(0, (now - lastCamPerf) / 1e3)) : 0.016;
    lastCamPerf = now;
    const k = 1 - Math.exp(-dt / 0.32);
    const tx = mouseParallaxEnabled ? mouseTargetX : 0;
    const ty = mouseParallaxEnabled ? mouseTargetY : 0;
    mouseSmoothX += (tx - mouseSmoothX) * k;
    mouseSmoothY += (ty - mouseSmoothY) * k;
    const mp = mouseParallaxEnabled ? mouseSmoothX : 0;
    const mz = mouseParallaxEnabled ? Math.max(0, (mouseSmoothY + 1) * 45e-4) : 0;
    if (!cameraMotionEnabled) {
      camOut.p = mouseParallaxEnabled ? clamp2(0.5 + mp * 0.42) : 0;
      camOut.z = 1 + mz;
      return camOut;
    }
    const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * modT(t) / LOOP);
    const baseP = mouseParallaxEnabled ? 0.14 + 0.72 * u : u;
    camOut.p = clamp2(baseP + mp * 0.14);
    camOut.z = 1 + 0.014 * u + mz;
    return camOut;
  }
  var brow = (x) => HOR + 12 - 26 * (x / W) + 7 * Math.sin(x * 41e-4 + 1.3) + 3 * Math.sin(x * 0.013);
  var parY = (y) => y < 790 ? 0.15 + 0.45 * clamp2((y - HOR) / (790 - HOR)) : 0.6 + 0.65 * clamp2((y - 790) / (H - 790));
  var PY0 = HOR + 8;
  var pf = (y) => clamp2((y - PY0) / (H + 40 - PY0));
  var pathX = (y) => 905 - 640 * Math.pow(pf(y), 1.2) + 26 * Math.sin(pf(y) * 5.2);
  var pathHW = (y) => 4 + 165 * Math.pow(pf(y), 1.3);
  var onPath = (x, y, r) => y > PY0 && Math.abs(x - pathX(y)) < pathHW(y) * (0.78 + 0.42 * r);
  var HERO_X = 0.4 * W;
  var HERO_BASE = 742;
  function groundCanvas(season, y0 = 0) {
    const winter = isWinterLike(season), autumn = isAutumnLike(season), hallow = season === "halloween";
    const w = W + PAN * 1.3 + 80, ch = H - y0, c = mk3(w, ch), g = c.getContext("2d"), r = rng2(808);
    g.translate(0, -y0);
    const edge = (x) => brow(x);
    const shape = () => {
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, edge(x));
      g.lineTo(w, H);
      g.closePath();
    };
    const gr = g.createLinearGradient(0, HOR - 30, 0, H);
    if (hallow) {
      gr.addColorStop(0, "#b49456");
      gr.addColorStop(0.18, "#927742");
      gr.addColorStop(0.52, "#6e5a34");
      gr.addColorStop(1, "#443d26");
    } else if (autumn) {
      gr.addColorStop(0, "#c8b468");
      gr.addColorStop(0.18, "#af9c54");
      gr.addColorStop(0.5, "#8c7e42");
      gr.addColorStop(1, "#585830");
    } else if (winter) {
      gr.addColorStop(0, "#e8f1f9");
      gr.addColorStop(0.2, "#d8e6f3");
      gr.addColorStop(0.55, "#c2d6e8");
      gr.addColorStop(1, "#9cb5cd");
    } else {
      gr.addColorStop(0, "#a9cf6e");
      gr.addColorStop(0.18, "#8cc25a");
      gr.addColorStop(0.5, "#69a446");
      gr.addColorStop(1, "#3d7534");
    }
    g.fillStyle = gr;
    shape();
    g.fill();
    g.save();
    shape();
    g.clip();
    const hzCol = hallow ? "rgba(196,176,194,0.52)" : autumn ? "rgba(224,212,200,0.55)" : winter ? "rgba(232,242,252,0.68)" : "rgba(206,228,224,0.55)";
    const hz = g.createLinearGradient(0, HOR - 20, 0, HOR + 70);
    hz.addColorStop(0, hzCol);
    hz.addColorStop(1, "rgba(206,228,224,0)");
    g.fillStyle = hz;
    g.fillRect(0, y0, w, ch);
    const sc = mk3(Math.ceil(w / 4), Math.ceil(ch / 4)), sg = sc.getContext("2d");
    sg.setTransform(0.25, 0, 0, 0.25, 0, -y0 * 0.25);
    sg.filter = "blur(3.5px)";
    const nb = winter ? 85 : 70;
    for (let i = 0; i < nb; i++) {
      const y = HOR + Math.pow(r(), 1.3) * (H - HOR), k = 0.3 + (y - HOR) / (H - HOR), x = r() * w, rx = (90 + r() * 260) * k, ry = rx * (0.1 + r() * 0.08);
      if (hallow) sg.fillStyle = r() < 0.55 ? "rgba(56,42,46,0.28)" : "rgba(210,148,88,0.22)";
      else if (autumn) sg.fillStyle = r() < 0.55 ? "rgba(84,66,44,0.22)" : "rgba(232,194,116,0.2)";
      else if (winter) sg.fillStyle = r() < 0.45 ? "rgba(116,144,180,0.28)" : "rgba(255,255,255,0.58)";
      else sg.fillStyle = r() < 0.55 ? "rgba(30,70,60,0.22)" : "rgba(214,238,140,0.2)";
      sg.beginPath();
      sg.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      sg.fill();
    }
    g.drawImage(sc, 0, y0, w, ch);
    releaseCanvas(sc);
    g.globalCompositeOperation = "screen";
    const pg = g.createRadialGradient(0, 0, 0, 0, 0, 420);
    const pgCol = winter ? "rgba(255,253,246,0.42)" : hallow ? "rgba(244,188,118,0.36)" : autumn ? "rgba(255,220,148,0.44)" : "rgba(255,232,150,0.5)";
    pg.addColorStop(0, pgCol);
    pg.addColorStop(1, "rgba(255,232,150,0)");
    g.save();
    g.translate(640, 830);
    g.scale(1.9, 0.36);
    g.fillStyle = pg;
    g.fillRect(-420, -420, 840, 840);
    g.restore();
    const kn = g.createRadialGradient(0, 0, 0, 0, 0, 300);
    const knCol = winter ? "rgba(246,251,255,0.34)" : autumn ? "rgba(246,214,148,0.3)" : "rgba(236,248,170,0.34)";
    kn.addColorStop(0, knCol);
    kn.addColorStop(1, "rgba(236,248,170,0)");
    g.save();
    g.translate(HERO_X - 30, HERO_BASE - 4);
    g.scale(1.25, 0.16);
    g.fillStyle = kn;
    g.fillRect(-300, -300, 600, 600);
    g.restore();
    g.globalCompositeOperation = "source-over";
    g.filter = "none";
    const pathPoly = (gk, k, ox = 0, oy = 0) => {
      gk.beginPath();
      for (let y = PY0; y <= H + 40; y += 4) gk.lineTo(pathX(y) - pathHW(y) * k - ox, y - oy);
      for (let y = H + 40; y >= PY0; y -= 4) gk.lineTo(pathX(y) + pathHW(y) * k - ox, y - oy);
      gk.closePath();
    };
    const ph = H + 40 - PY0;
    const pCanvas = mk3(Math.ceil(w * 0.5), Math.ceil(ph * 0.5)), pg2 = pCanvas.getContext("2d");
    pg2.scale(0.5, 0.5);
    if (winter) {
      pg2.filter = "blur(1.2px)";
      pg2.fillStyle = "#edf5fc";
      pathPoly(pg2, 1.16, 0, PY0);
      pg2.fill();
    }
    pg2.filter = "blur(0.6px)";
    pg2.fillStyle = winter ? "#b9cad9" : "#b8a77a";
    pathPoly(pg2, 1.06, 0, PY0);
    pg2.fill();
    pg2.filter = "none";
    g.drawImage(pCanvas, 0, PY0, w, ph);
    releaseCanvas(pCanvas);
    const pc = g.createLinearGradient(0, PY0, 0, H);
    if (winter) {
      pc.addColorStop(0, "#cfdbe6");
      pc.addColorStop(0.5, "#b5c4d2");
      pc.addColorStop(1, "#9babb9");
    } else {
      pc.addColorStop(0, "#e2d6b0");
      pc.addColorStop(0.5, "#d4c294");
      pc.addColorStop(1, "#bfa877");
    }
    g.fillStyle = pc;
    pathPoly(g, 0.92);
    g.fill();
    const clr = g.createRadialGradient(HERO_X + 18, HERO_BASE + 2, 0, HERO_X + 18, HERO_BASE + 2, 165);
    if (winter) {
      clr.addColorStop(0, "rgba(214,224,234,0.88)");
      clr.addColorStop(0.55, "rgba(202,216,230,0.45)");
      clr.addColorStop(1, "rgba(202,216,230,0)");
    } else {
      clr.addColorStop(0, "rgba(206,190,142,0.9)");
      clr.addColorStop(0.55, "rgba(196,178,128,0.5)");
      clr.addColorStop(1, "rgba(196,178,128,0)");
    }
    g.fillStyle = clr;
    g.beginPath();
    g.ellipse(HERO_X + 18, HERO_BASE + 2, 200, 34, -0.06, 0, Math.PI * 2);
    g.fill();
    pCanvas.width = Math.ceil(w * 0.5);
    pCanvas.height = Math.ceil(ph * 0.5);
    pg2.setTransform(0.5, 0, 0, 0.5, 0, 0);
    pg2.filter = "blur(1.25px)";
    for (const off of [-0.42, 0.38]) {
      pg2.strokeStyle = winter ? "rgba(100,114,132,0.46)" : "rgba(140,116,76,0.45)";
      pg2.beginPath();
      for (let y = PY0 + 20; y <= H + 40; y += 6) {
        const hw = pathHW(y);
        pg2.lineWidth = Math.max(0.6, hw * 0.12);
        pg2.lineTo(pathX(y) + hw * off, y - PY0);
      }
      pg2.stroke();
    }
    pg2.filter = "none";
    g.drawImage(pCanvas, 0, PY0, w, ph);
    releaseCanvas(pCanvas);
    for (let i = 0; i < 18; i++) {
      const nearOak = i < 4;
      const y = nearOak ? HERO_BASE - 4 + (r() - 0.5) * 26 : PY0 + 35 + Math.pow(r(), 0.75) * (H - PY0 - 55);
      const k = nearOak ? 0.65 : 0.35 + (y - HOR) / (H - HOR);
      const side = r() < 0.5 ? -1 : 1;
      const x = nearOak ? HERO_X + (r() * 2 - 1) * 145 : pathX(y) + side * pathHW(y) * (0.85 + r() * 0.32);
      const rx = (4 + r() * 8) * k, ry = rx * (0.52 + r() * 0.25), rot = (r() - 0.5) * 0.4;
      g.fillStyle = winter ? "rgba(92,108,128,0.68)" : "rgba(96,88,76,0.72)";
      g.beginPath();
      g.ellipse(x + rx * 0.15, y + ry * 0.35, rx * 1.05, ry * 0.9, rot, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = winter ? "rgba(156,166,178,0.88)" : "rgba(168,158,136,0.85)";
      g.beginPath();
      g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = winter ? "rgba(244,249,255,0.92)" : "rgba(224,214,188,0.55)";
      g.beginPath();
      g.ellipse(x - rx * 0.12, y - ry * 0.32, rx * 0.78, ry * 0.52, rot, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 700; i++) {
      const y = PY0 + Math.pow(r(), 0.7) * (H - PY0), hw = pathHW(y), x = pathX(y) + (r() * 2 - 1) * hw * 0.85, s = 0.5 + hw * 0.02 * r();
      g.fillStyle = winter ? r() < 0.35 ? "rgba(112,108,104,0.3)" : "rgba(250,253,255,0.68)" : r() < 0.5 ? "rgba(120,100,70,0.35)" : "rgba(248,240,214,0.5)";
      g.beginPath();
      g.ellipse(x, y, s * 1.6, s, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.lineCap = "round";
    const stCols = autumn ? ["210,178,96", "106,88,52"] : winter ? ["236,244,252", "114,134,154"] : ["178,220,120", "42,96,52"];
    const batches = [[[], []], [[], []]];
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
      g.lineWidth = wi === 0 ? 1 : 2.1;
      g.beginPath();
      for (let j = 0; j < pts.length; j += 4) {
        g.moveTo(pts[j], pts[j + 1]);
        g.lineTo(pts[j + 2], pts[j + 3]);
      }
      g.stroke();
    }
    g.restore();
    return c;
  }
  function skyCanvas(withSun = true, compact = false) {
    const c = mk3(compact && !withSun ? 4 : W + 60, HOR + 40), g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, HOR);
    gr.addColorStop(0, "#1b5fbe");
    gr.addColorStop(0.35, "#4c98dc");
    gr.addColorStop(0.7, "#9fd3e6");
    gr.addColorStop(0.9, "#cdeae2");
    gr.addColorStop(1, "#e8f2dc");
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
    if (!withSun) return c;
    g.globalCompositeOperation = "screen";
    for (const [rad, a] of [[520, 0.24], [220, 0.45], [80, 0.85]]) {
      const sg = g.createRadialGradient(SUN2.x, SUN2.y, 0, SUN2.x, SUN2.y, rad);
      sg.addColorStop(0, `rgba(255,244,210,${a})`);
      sg.addColorStop(1, "rgba(255,244,210,0)");
      g.fillStyle = sg;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#fffdf2";
    g.beginPath();
    g.arc(SUN2.x, SUN2.y, 30, 0, Math.PI * 2);
    g.fill();
    return c;
  }
  function hillsCanvas(season, y0 = 0, y1 = H) {
    const winter = isWinterLike(season), hallow = season === "halloween", autumn = season === "autumn";
    const ch = y1 - y0, c = mk3(W + 120, ch), g = c.getContext("2d"), r = rng2(606);
    g.translate(0, -y0);
    const pal = hallow ? [
      { top: "#6e6a8c", bot: "#988ca6", lit: "rgba(176,154,186,0.22)", sh: "rgba(54,48,80,0.26)", rim: "rgba(220,192,206,0.35)", mist: "rgba(182,166,196,0.42)" },
      { top: "#786e86", bot: "#a28f9c", lit: "rgba(196,162,164,0.24)", sh: "rgba(58,48,74,0.26)", rim: "rgba(232,192,178,0.35)", mist: "rgba(190,170,188,0.36)" },
      { top: "#7e6e78", bot: "#9e8886", lit: "rgba(206,160,136,0.24)", sh: "rgba(62,48,64,0.28)", rim: "rgba(236,188,154,0.32)", mist: "rgba(192,168,176,0.32)" },
      { top: "#7c6766", bot: "#8e776c", lit: "rgba(194,148,112,0.24)", sh: "rgba(56,42,48,0.28)", rim: "rgba(224,174,132,0.28)", mist: "rgba(186,164,168,0.26)" },
      { top: "#745f58", bot: "#826a5e", lit: "rgba(182,136,102,0.22)", sh: "rgba(48,36,42,0.28)", rim: "rgba(210,164,124,0.25)", mist: "rgba(182,162,164,0.22)" }
    ] : autumn ? [
      { top: "#7d92b2", bot: "#b2bccb", lit: "rgba(216,222,232,0.25)", sh: "rgba(78,94,124,0.22)", rim: "rgba(244,236,224,0.42)", mist: "rgba(224,214,208,0.44)" },
      { top: "#8c99ae", bot: "#bcb8be", lit: "rgba(224,214,206,0.25)", sh: "rgba(84,92,118,0.24)", rim: "rgba(246,232,212,0.40)", mist: "rgba(224,212,202,0.36)" },
      { top: "#95979c", bot: "#bdb2ab", lit: "rgba(226,204,174,0.26)", sh: "rgba(92,84,96,0.24)", rim: "rgba(245,224,186,0.36)", mist: "rgba(222,208,198,0.32)" },
      { top: "#988b82", bot: "#b3a192", lit: "rgba(222,190,142,0.26)", sh: "rgba(88,74,68,0.25)", rim: "rgba(240,210,164,0.30)", mist: "rgba(220,206,196,0.26)" },
      { top: "#908072", bot: "#a69280", lit: "rgba(210,178,128,0.24)", sh: "rgba(78,66,60,0.26)", rim: "rgba(230,198,152,0.25)", mist: "rgba(218,204,196,0.22)" }
    ] : winter ? [
      { top: "#89accb", bot: "#c5d8ea", lit: "rgba(246,251,255,0.45)", sh: "rgba(86,118,154,0.25)", rim: "rgba(255,255,255,0.65)", mist: "rgba(226,238,248,0.48)" },
      { top: "#96b6d2", bot: "#cee0ee", lit: "rgba(248,252,255,0.44)", sh: "rgba(90,120,152,0.25)", rim: "rgba(255,255,255,0.62)", mist: "rgba(224,236,248,0.40)" },
      { top: "#a0bdd6", bot: "#d0e0ec", lit: "rgba(248,252,255,0.42)", sh: "rgba(88,116,144,0.26)", rim: "rgba(255,255,255,0.58)", mist: "rgba(220,234,246,0.34)" },
      { top: "#9db8cd", bot: "#c6d8e6", lit: "rgba(244,250,255,0.40)", sh: "rgba(82,108,136,0.26)", rim: "rgba(250,253,255,0.52)", mist: "rgba(216,230,244,0.28)" },
      { top: "#92adc2", bot: "#b8ccd9", lit: "rgba(240,248,255,0.38)", sh: "rgba(76,100,126,0.28)", rim: "rgba(245,251,255,0.45)", mist: "rgba(212,228,242,0.22)" }
    ] : [
      { top: "#5f94c4", bot: "#a8cbe0", lit: "rgba(202,232,240,0.28)", sh: "rgba(46,88,132,0.22)", rim: "rgba(232,248,240,0.46)", mist: "rgba(208,232,236,0.48)" },
      { top: "#6b9ec2", bot: "#b2d2dc", lit: "rgba(208,236,222,0.26)", sh: "rgba(52,96,128,0.22)", rim: "rgba(234,248,232,0.42)", mist: "rgba(206,230,232,0.38)" },
      { top: "#73a6b6", bot: "#b0cfc8", lit: "rgba(204,234,200,0.26)", sh: "rgba(54,96,112,0.24)", rim: "rgba(228,246,216,0.38)", mist: "rgba(202,228,226,0.32)" },
      { top: "#6fa4a2", bot: "#a3c6b6", lit: "rgba(186,226,174,0.26)", sh: "rgba(48,92,98,0.25)", rim: "rgba(216,240,198,0.32)", mist: "rgba(198,224,222,0.26)" },
      { top: "#6a9d92", bot: "#96b9a6", lit: "rgba(176,218,162,0.24)", sh: "rgba(46,84,84,0.26)", rim: "rgba(206,232,186,0.28)", mist: "rgba(196,222,220,0.22)" }
    ];
    const layers = [
      { y0: HOR - 108, amp: 24, f: 29e-4, ...pal[0], peaks: [[190, 96, 210], [540, 44, 175], [1480, 56, 200], [1810, 92, 220]], canopy: false },
      { y0: HOR - 86, amp: 21, f: 24e-4, ...pal[1], peaks: [[410, 74, 190], [1280, 42, 180], [1640, 76, 210]], canopy: false },
      { y0: HOR - 64, amp: 18, f: 34e-4, ...pal[2], peaks: [[120, 54, 160], [720, 32, 165], [1390, 58, 190], [1910, 62, 170]], canopy: false },
      { y0: HOR - 42, amp: 15, f: 44e-4, ...pal[3], peaks: [[280, 42, 170], [1140, 34, 180], [1730, 46, 175]], canopy: true },
      { y0: HOR - 20, amp: 12, f: 52e-4, ...pal[4], peaks: [[150, 28, 140], [640, 24, 160], [1440, 32, 170], [1880, 34, 150]], canopy: true }
    ];
    const fc = mk3(Math.ceil(c.width * 0.25), Math.ceil(ch * 0.25)), fg2 = fc.getContext("2d");
    layers.forEach((L, i) => {
      const yAt = (x) => {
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
      fg2.setTransform(1, 0, 0, 1, 0, 0);
      fg2.clearRect(0, 0, fc.width, fc.height);
      fg2.setTransform(0.25, 0, 0, 0.25, 0, -y0 * 0.25);
      fg2.filter = "blur(1.25px)";
      let curSide = 0, runStart = 0;
      const flushRun = (x0, x1, side) => {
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
      fg2.filter = "none";
      g.drawImage(fc, 0, y0, c.width, ch);
      if (winter) {
        g.fillStyle = "rgba(255,255,255,0.34)";
        for (let x = 0; x < c.width; x += 18) {
          const y02 = yAt(x), y12 = yAt(x + 16);
          if (y12 - y02 < -1.2) {
            g.beginPath();
            g.ellipse(x + 8, y02 + 18, 22, 11, -0.25, 0, Math.PI * 2);
            g.fill();
          }
        }
      } else if (i >= 2) {
        for (let k = 0; k < 14; k++) {
          const cx = r() * c.width, cy = yAt(cx) + 12 + r() * 34;
          g.fillStyle = r() < 0.5 ? L.sh : L.lit;
          g.beginPath();
          g.ellipse(cx, cy, 45 + r() * 85, 8 + r() * 14, (r() - 0.5) * 0.15, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.lineWidth = 2;
      g.lineCap = "round";
      g.strokeStyle = L.rim;
      g.beginPath();
      let drawing = false;
      for (let x = 0; x <= c.width; x += 8) {
        const y = yAt(x), sl = yAt(x + 8) - y;
        if (sl < -0.2) {
          if (!drawing) {
            g.moveTo(x, y + 1);
            drawing = true;
          } else g.lineTo(x, y + 1);
        } else drawing = false;
      }
      g.stroke();
      const mg = g.createLinearGradient(0, Math.max(minY + 12, L.y0 - 18), 0, L.y0 + 68);
      mg.addColorStop(0, "rgba(255,255,255,0)");
      mg.addColorStop(0.65, L.mist);
      mg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = mg;
      g.fillRect(0, minY, c.width, y1 - minY);
      g.restore();
    });
    releaseCanvas(fc);
    return c;
  }
  var RIDGE = (x) => HOR - 4 - 10 * Math.sin(x * 26e-4 + 0.4) - 5 * Math.sin(x * 9e-3);
  function ridgeCanvas(front, season, y0 = 0, y1 = H) {
    const winter = isWinterLike(season), hallow = season === "halloween", autumn = season === "autumn";
    const c = mk3(W + PAN * 0.15 + 120, y1 - y0), g = c.getContext("2d"), r = rng2(front ? 71 : 70);
    g.translate(0, -y0);
    const top = (x) => RIDGE(x) + (front ? 14 : 0);
    g.fillStyle = hallow ? front ? "#6d5e58" : "#7a6962" : autumn ? front ? "#948d6f" : "#9c9478" : winter ? front ? "#c0d2e2" : "#cadbe9" : front ? "#7d9f86" : "#86a88f";
    g.beginPath();
    g.moveTo(0, y1);
    for (let x = 0; x <= c.width; x += 6) g.lineTo(x, top(x));
    g.lineTo(c.width, y1);
    g.closePath();
    g.fill();
    for (let i = 0; i < (front ? 260 : 140); i++) {
      const x = r() * c.width, y = top(x) + 2 + r() * (front ? 10 : 6), s = 3 + r() * (front ? 9 : 6);
      g.fillStyle = hallow ? r() < 0.6 ? "#544642" : "#9a684a" : autumn ? r() < 0.6 ? "#85775d" : "#ad9a70" : winter ? r() < 0.55 ? "#9db5ca" : "#ebf3fb" : r() < 0.6 ? "#6c8f7c" : "#94b394";
      g.beginPath();
      g.ellipse(x, y, s * 1.6, s, 0, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }
  function raysCanvas(seed, nativeQuarter = false) {
    const fullW = W + 100, fullH = H;
    const sw = Math.ceil(fullW * 0.25), sh = Math.ceil(fullH * 0.25);
    const sc = mk3(sw, sh), sg = sc.getContext("2d"), r = rng2(seed);
    sg.scale(0.25, 0.25);
    sg.filter = "blur(3.5px)";
    for (let i = 0; i < 7; i++) {
      const a = 0.32 + r() * 0.95, wd = 0.02 + r() * 0.045, len = 1900, inten = 0.16 + r() * 0.14;
      const lg = sg.createLinearGradient(SUN2.x, SUN2.y, SUN2.x + Math.cos(a) * 1200, SUN2.y + Math.sin(a) * 1200);
      lg.addColorStop(0, "rgba(255,240,190,0)");
      lg.addColorStop(0.15, `rgba(255,240,190,${inten})`);
      lg.addColorStop(0.7, `rgba(255,236,170,${inten * 0.45})`);
      lg.addColorStop(1, "rgba(255,236,170,0)");
      sg.fillStyle = lg;
      sg.beginPath();
      sg.moveTo(SUN2.x, SUN2.y);
      sg.lineTo(SUN2.x + Math.cos(a - wd) * len, SUN2.y + Math.sin(a - wd) * len);
      sg.lineTo(SUN2.x + Math.cos(a + wd) * len, SUN2.y + Math.sin(a + wd) * len);
      sg.closePath();
      sg.fill();
    }
    sg.filter = "none";
    if (nativeQuarter) return sc;
    const c = mk3(fullW, fullH), g = c.getContext("2d");
    g.drawImage(sc, 0, 0, fullW, fullH);
    releaseCanvas(sc);
    return c;
  }
  var AUTUMN_MAP = {
    hero: "heroAutumn",
    oak: "autumn",
    linden: "amber",
    birch: "amber",
    poplar: "rust",
    teal: "maple",
    gold: "gold",
    autumn: "rust",
    faded: "faded",
    pine: "pine",
    pineTall: "pineTall",
    fir: "fir",
    spread: "maple",
    shrub: "shrubAutumn",
    shrubDry: "shrubDry"
  };
  var HALLOWEEN_MAP = {
    hero: "heroHalloween",
    oak: "maple",
    linden: "spookyBare",
    birch: "amber",
    poplar: "spookyBare",
    teal: "pine",
    gold: "rust",
    autumn: "maple",
    faded: "faded",
    pine: "pine",
    pineTall: "pineTall",
    fir: "fir",
    spread: "maple",
    shrub: "shrubAutumn",
    shrubDry: "shrubDry"
  };
  var WINTER_MAP = {
    hero: "heroWinter",
    oak: "winterOak",
    linden: "bare",
    birch: "winterBirch",
    poplar: "winterBirch",
    teal: "frostPine",
    gold: "bare",
    autumn: "winterOak",
    faded: "winterOak",
    pine: "frostPine",
    pineTall: "frostPineTall",
    fir: "snowFir",
    spread: "bare",
    lean: "winterLean",
    shrub: "shrubWinter",
    shrubDry: "shrubWinterDry"
  };
  var tick = () => new Promise((r) => setTimeout(r, 0));
  function keepSubset(arr, mul) {
    if (mul >= 0.999) return arr.slice();
    const n = Math.round(arr.length * mul);
    if (n <= 0) return [];
    if (n >= arr.length) return arr.slice();
    const out = [];
    for (let i = 0; i < n; i++) out.push(arr[Math.floor((i + 0.5) * arr.length / n)]);
    return out;
  }
  async function paintOneOak(season = "summer", onProgress, density) {
    let lastYield = performance.now();
    const maybeYield = async () => {
      const now = performance.now();
      if (now - lastYield > 28) {
        await tick();
        lastYield = performance.now();
      }
    };
    onProgress?.("pintando c\xE9u e montanhas\u2026");
    await tick();
    lastYield = performance.now();
    const deferLook = Boolean(density?.deferLook);
    const treeMul = clamp2(density?.trees ?? 1, 0.25, 2);
    const shrubMul = clamp2(density?.shrubs ?? 1, 0, 2.5);
    const winter = isWinterLike(season), xmas = season === "christmas", hallow = season === "halloween", autumn = season === "autumn", newYear = season === "newyear";
    const hzNear = hallow ? "#cfc4d0" : autumn ? "#e0d4c8" : winter ? "#d4e2ee" : "#cfe3e6";
    const hzMid = hallow ? "#d3c8d6" : autumn ? "#e4d8ca" : winter ? "#dae6f0" : "#d3e8e6";
    const hzFar = hallow ? "#a89eb6" : autumn ? "#b8b6c2" : winter ? "#adc2d6" : "#97bac8";
    const hzMD = hallow ? "#cbc0ce" : autumn ? "#ddd2c8" : winter ? "#d2e0ec" : "#cfe2e8";
    const LOOK_NEAR = { filter: "brightness(0.84) saturate(1.08)", hz: 0, hzCol: hzNear, blur: 0 };
    const LOOK_MID = { filter: "brightness(0.97)", hz: 0.08, hzCol: hzMid, blur: 0 };
    const LOOK_FAR = { filter: "saturate(0.85) brightness(0.97)", hz: 0.5, hzCol: hzFar, blur: 0.45 };
    const mapTree = (id, seed, x, base2, sc, par, L, detail = 1, over) => {
      const opts = deferLook ? { deferLook: true } : void 0;
      if (hallow) {
        if (id === "lean") return plant("spookyBare", seed, x, base2, sc, par, L, detail, { lean: 72, curve: -32, ...over }, opts);
        if (id === "spread" && par > 1) return plant("maple", seed, x, base2, sc, par, L, detail, { rx: 325, ryT: 185, ryB: 155, ...over }, opts);
        return plant(HALLOWEEN_MAP[id] ?? id, seed, x, base2, sc, par, L, detail, over, opts);
      }
      if (autumn) {
        if (id === "lean") return plant("maple", seed, x, base2, sc, par, L, detail, { lean: 72, curve: -32, ...over }, opts);
        if (id === "spread" && par > 1) return plant("autumn", seed, x, base2, sc, par, L, detail, { rx: 325, ryT: 185, ryB: 155, ...over }, opts);
        return plant(AUTUMN_MAP[id] ?? id, seed, x, base2, sc, par, L, detail, over, opts);
      }
      if (winter) {
        if (id === "spread" && par > 1) return plant("winterOak", seed, x, base2, sc, par, L, detail, { rx: 320, ryT: 195, ryB: 165, ...over }, opts);
        return plant(WINTER_MAP[id] ?? id, seed, x, base2, sc, par, L, detail, over, opts);
      }
      return plant(id, seed, x, base2, sc, par, L, detail, over, opts);
    };
    onProgress?.("plantando bosque distante\u2026");
    await tick();
    lastYield = performance.now();
    const r = rng2(4242), L4 = [];
    const ids = hallow ? ["pine", "pineTall", "fir", "spookyBare", "maple", "rust", "amber", "spookyBare", "pineTall", "fir"] : autumn ? ["pine", "pineTall", "fir", "pine", "autumn", "rust", "maple", "amber", "faded", "pineTall", "fir"] : winter ? ["frostPine", "frostPineTall", "snowFir", "frostPine", "bare", "winterOak", "winterBirch", "frostPineTall", "snowFir"] : ["pine", "pineTall", "fir", "pine", "teal", "faded", "poplar", "birch", "gold", "pineTall", "fir"];
    const isConifer = (id) => id === "pine" || id === "fir" || id === "frostPine" || id === "pineTall" || id === "frostPineTall" || id === "snowFir" || id === "christmasPine";
    const ridgeBackY = deferLook ? 500 : 0;
    const ridgeBackY1 = deferLook ? 760 : H;
    const ridgeBack = mk3(W + PAN * 0.15 + 160, ridgeBackY1 - ridgeBackY), rb = ridgeBack.getContext("2d");
    if (ridgeBackY > 0) rb.translate(0, -ridgeBackY);
    const ridgeStep = 1 / clamp2(treeMul, 0.4, 2);
    const FAR_RES = 0.6;
    for (let x = -60; x < ridgeBack.width + 40; x += (30 + r() * 50) * ridgeStep) {
      const id = ids[r() * ids.length | 0], seed = 1 + (r() * 2 | 0);
      const flat = getFlatBase(id, seed, FAR_RES);
      const m = REF * (0.11 + r() * 0.055) * (isConifer(id) ? 0.85 : 1) / 818, base2 = RIDGE(x) + 2 + r() * 8;
      rb.drawImage(flat.c, x + (flat.ox - 337) * m, base2 + (flat.oy - 1066) * m, flat.c.width / FAR_RES * m, flat.c.height / FAR_RES * m);
      await maybeYield();
    }
    rb.globalCompositeOperation = "source-atop";
    rb.fillStyle = hallow ? "rgba(176,158,178,0.78)" : autumn ? "rgba(198,184,180,0.8)" : winter ? "rgba(202,218,236,0.72)" : "rgba(174,201,218,0.8)";
    rb.fillRect(0, ridgeBackY, ridgeBack.width, ridgeBackY1 - ridgeBackY);
    for (let x = -40; x < W + PAN * 0.15 + 40; x += (42 + r() * 52) * ridgeStep) {
      const id = ids[r() * ids.length | 0], corridor = x > 0.4 * W && x < 0.56 * W;
      const sc = (corridor ? 0.18 : 0.2 + r() * 0.095) * (isConifer(id) ? 0.82 : 1);
      L4.push(plant(id, 1 + (r() * 2 | 0), x, RIDGE(x) + 8 + r() * 16, sc, 0.15, LOOK_FAR, 0.45, void 0, { flat: true, res: FAR_RES, deferLook }));
      await maybeYield();
    }
    L4.sort((a, b) => a.base - b.base);
    clearFlatBasesByRes(FAR_RES);
    onProgress?.("crescendo o carvalho e pinheiros\u2026");
    await tick();
    lastYield = performance.now();
    const hero = mapTree("hero", 4, HERO_X, HERO_BASE, 1.16, parY(HERO_BASE), LOOK_MID);
    attachHero(hero, winter);
    clearBasesByRes(2);
    await maybeYield();
    const rightCompanion = xmas ? plant("christmasPine", 2, HERO_X + 358, HERO_BASE + 12, 0.78, parY(HERO_BASE + 12), LOOK_MID, 1.05, void 0, deferLook ? { deferLook: true } : void 0) : mapTree("linden", 2, HERO_X + 358, HERO_BASE + 12, 0.74, parY(HERO_BASE + 12), LOOK_MID, 1.05, { girth: 1.35 });
    await maybeYield();
    const makeLeftPine = () => mapTree("pineTall", 1, HERO_X - 435, HERO_BASE + 30, 0.64, parY(HERO_BASE + 30), LOOK_MID, 1, xmas ? { ornaments: true } : void 0);
    const makeRightPine = () => mapTree("pineTall", 2, HERO_X + 615, HERO_BASE + 40, 0.68, parY(HERO_BASE + 40), LOOK_MID, 1.05, xmas ? { ornaments: true } : void 0);
    const makeFarPine = () => mapTree("pine", 2, HERO_X + 885, HERO_BASE + 52, 0.72, parY(HERO_BASE + 52), LOOK_MID, 1);
    const xmasLeftPine = xmas ? makeLeftPine() : null;
    const xmasRightPine = xmas ? makeRightPine() : null;
    const xmasFarPine = xmas ? makeFarPine() : null;
    const L23ShrubSpecs = [
      ["shrub", 1, HERO_X - 205, HERO_BASE + 8, 0.5],
      ["shrubDry", 3, HERO_X - 96, HERO_BASE + 14, 0.34],
      ["shrub", 3, HERO_X + 168, HERO_BASE + 10, 0.42],
      ["shrubDry", 2, HERO_X + 246, HERO_BASE + 16, 0.3],
      ["shrub", 2, HERO_X - 330, HERO_BASE + 22, 0.4],
      ["shrubDry", 1, HERO_X + 318, HERO_BASE + 26, 0.34],
      ["shrubDry", 1, pathX(782) + pathHW(782) + 38, 782, 0.44],
      ["shrubDry", 2, pathX(842) - pathHW(842) - 46, 842, 0.56],
      ["shrubDry", 3, pathX(916) - pathHW(916) - 88, 916, 0.66]
    ];
    const L23Shrubs = [];
    for (const [id, seed, x, base2, sc] of keepSubset(L23ShrubSpecs, shrubMul)) {
      L23Shrubs.push(mapTree(id, seed, x, base2, sc, parY(base2), LOOK_MID));
      await maybeYield();
    }
    if (shrubMul > 1) {
      const sr2 = rng2(7409), nEx = Math.round(18 * (shrubMul - 1));
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
        const y = 746 + sr2() * 154, x = -30 + sr2() * (W + 170);
        if (Math.abs(x - pathX(y)) < pathHW(y) + 28) continue;
        if (Math.abs(x - HERO_X) < 60 && y < HERO_BASE + 16) continue;
        const sc = (0.28 + 0.36 * clamp2((y - 740) / 180)) * (0.85 + sr2() * 0.3);
        const id = sr2() < 0.55 ? "shrub" : "shrubDry", seed = 1 + (sr2() * 3 | 0);
        L23Shrubs.push(mapTree(id, seed, x, y, sc, parY(y), LOOK_MID));
        await maybeYield();
        i++;
      }
    }
    const coreGrove = xmas ? [hero, rightCompanion, xmasLeftPine, xmasRightPine] : [hero, rightCompanion];
    const extraGroveSpecs = [
      () => mapTree("birch", 2, HERO_X - 245, HERO_BASE + 6, 0.48, parY(HERO_BASE + 6), LOOK_MID),
      ...!xmas ? [makeLeftPine] : [],
      () => mapTree("oak", 2, HERO_X - 585, HERO_BASE + 4, 0.44, parY(HERO_BASE + 4), LOOK_MID, 1, { girth: 1.25 }),
      () => mapTree("pine", 3, HERO_X - 340, HERO_BASE + 54, 0.66, parY(HERO_BASE + 54), LOOK_MID, 1),
      () => mapTree("faded", 1, HERO_X - 695, HERO_BASE + 44, 0.54, parY(HERO_BASE + 44), LOOK_MID),
      ...!xmas ? [makeRightPine] : [],
      () => mapTree("teal", 3, HERO_X + 755, HERO_BASE + 8, 0.5, parY(HERO_BASE + 8), LOOK_MID, 1.05),
      () => xmasFarPine ?? makeFarPine(),
      () => mapTree("gold", 1, HERO_X + 490, HERO_BASE + 2, 0.44, parY(HERO_BASE + 2), LOOK_MID),
      () => mapTree("poplar", 2, HERO_X + 1015, HERO_BASE + 18, 0.55, parY(HERO_BASE + 18), LOOK_MID)
    ];
    const groveFrac = treeMul < 1 ? clamp2((treeMul - 0.15) / 0.85, 0, 1) : 1;
    const L23ExtraTrees = [];
    for (const fn of keepSubset(extraGroveSpecs, groveFrac)) {
      L23ExtraTrees.push(fn());
      await maybeYield();
    }
    if (treeMul > 1) {
      const tr2 = rng2(7309), nEx = Math.round(10 * (treeMul - 1));
      const pool = ["pineTall", "pine", "oak", "birch", "teal", "linden", "gold", "poplar"];
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
        const left = i % 2 === 0;
        const x = left ? -40 + tr2() * (HERO_X - 170) : HERO_X + 230 + tr2() * (W - HERO_X - 90);
        const base2 = HERO_BASE + 4 + tr2() * 56;
        if (onPath(x, base2, 0.6) || Math.abs(x - (HERO_X + 358)) < 48 || Math.abs(x - HERO_X) < 160) continue;
        const id = pool[tr2() * pool.length | 0], seed = 1 + (tr2() * 3 | 0), sc = 0.4 + tr2() * 0.28;
        L23ExtraTrees.push(mapTree(id, seed, x, base2, sc, parY(base2), LOOK_MID));
        await maybeYield();
        i++;
      }
    }
    const L23 = [...coreGrove, ...L23ExtraTrees, ...L23Shrubs].sort((a, b) => a.base - b.base);
    const LOOK_MD = { filter: "saturate(0.9) brightness(0.98)", hz: 0.18, hzCol: hzMD, blur: 0 };
    const md = (id, seed, xf, base2, sc) => mapTree(id, seed, xf * W, base2, sc, parY(base2), LOOK_MD, 0.8);
    const MDTreeSpecs = [
      ["pineTall", 1, 0.025, 704, 0.27],
      ["teal", 2, 0.062, 728, 0.31],
      ["linden", 3, 0.095, 709, 0.25],
      ["pine", 2, 0.148, 734, 0.33],
      ["pineTall", 3, 0.225, 706, 0.26],
      ["poplar", 1, 0.262, 724, 0.3],
      ["birch", 2, 0.312, 736, 0.31],
      ["oak", 2, 0.348, 712, 0.24],
      ["pineTall", 2, 0.558, 705, 0.26],
      ["fir", 3, 0.608, 729, 0.32],
      ["poplar", 2, 0.642, 711, 0.26],
      ["pine", 1, 0.742, 735, 0.33],
      ["gold", 1, 0.785, 708, 0.25],
      ["birch", 1, 0.858, 726, 0.29],
      ["pineTall", 1, 0.918, 707, 0.27],
      ["spread", 2, 0.968, 732, 0.32]
    ];
    const MDShrubSpecs = [
      ["shrub", 1, 0.2, 716, 0.42],
      ["shrubDry", 2, 0.24, 722, 0.32],
      ["shrub", 3, 0.7, 720, 0.4],
      ["shrubDry", 1, 0.765, 726, 0.3],
      ["shrubDry", 2, 0.855, 716, 0.34],
      ["shrub", 2, 0.915, 723, 0.3],
      ["shrub", 2, 1.03, 719, 0.36]
    ];
    const MD = [];
    for (const [id, s, xf, b, sc] of keepSubset(MDTreeSpecs, treeMul)) {
      MD.push(md(id, s, xf, b, sc));
      await maybeYield();
    }
    for (const [id, s, xf, b, sc] of keepSubset(MDShrubSpecs, shrubMul)) {
      MD.push(md(id, s, xf, b, sc));
      await maybeYield();
    }
    if (treeMul > 1) {
      const tr1 = rng2(7301), nEx = Math.round(18 * (treeMul - 1));
      const pool = ["pineTall", "pine", "fir", "teal", "oak", "birch", "linden", "gold", "poplar"];
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 8; tries++) {
        const xf = -0.02 + tr1() * 1.08, x = xf * W;
        if (Math.abs(x - HERO_X) < 105) continue;
        const base2 = 702 + tr1() * 34, id = pool[tr1() * pool.length | 0], seed = 1 + (tr1() * 3 | 0);
        MD.push(md(id, seed, xf, base2, 0.23 + tr1() * 0.12));
        await maybeYield();
        i++;
      }
    }
    if (shrubMul > 1) {
      const sr1 = rng2(7401), nEx = Math.round(14 * (shrubMul - 1));
      for (let i = 0; i < nEx; i++) {
        const xf = -0.02 + sr1() * 1.07, base2 = 714 + sr1() * 20;
        const id = sr1() < 0.55 ? "shrub" : "shrubDry", seed = 1 + (sr1() * 3 | 0);
        MD.push(md(id, seed, xf, base2, 0.28 + sr1() * 0.16));
        await maybeYield();
      }
    }
    MD.sort((a, b) => a.base - b.base);
    clearBasesByRes(0.75);
    const L2TreeSpecs = [
      ["oak", 1, 0.665 * W, 848, 0.72],
      ["gold", 2, 0.285 * W, 850, 0.68],
      ["fir", 2, 0.905 * W, 858, 0.76],
      ["linden", 1, 0.745 * W, 882, 0.78],
      ["pine", 1, 0.105 * W, 886, 0.76]
    ];
    const L2ShrubSpecs = [
      ["shrub", 2, 0.625 * W, 860, 0.56],
      ["shrub", 3, 0.23 * W, 868, 0.54],
      ["shrubDry", 1, 0.825 * W, 876, 0.5]
    ];
    const L2 = [];
    for (const [id, s, x, b, sc] of keepSubset(L2TreeSpecs, treeMul < 1 ? clamp2((treeMul - 0.1) / 0.9, 0, 1) : 1)) {
      L2.push(mapTree(id, s, x, b, sc, parY(b), LOOK_MID));
      await maybeYield();
    }
    for (const [id, s, x, b, sc] of keepSubset(L2ShrubSpecs, shrubMul)) {
      L2.push(mapTree(id, s, x, b, sc, parY(b), LOOK_MID));
      await maybeYield();
    }
    if (treeMul > 1) {
      const trMid = rng2(7351), nEx = Math.round(6 * (treeMul - 1));
      const pool = ["oak", "birch", "linden", "pine", "fir", "teal", "gold"];
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
        const y = 846 + trMid() * 58, x = -20 + trMid() * (W + 140);
        if (Math.abs(x - pathX(y)) < pathHW(y) + 95) continue;
        if (x > HERO_X - 200 && x < HERO_X + 210) continue;
        const id = pool[trMid() * pool.length | 0], seed = 1 + (trMid() * 3 | 0);
        const sc = 0.68 + 0.18 * clamp2((y - 846) / 60) + (trMid() - 0.5) * 0.08;
        L2.push(mapTree(id, seed, x, y, sc, parY(y), LOOK_MID));
        await maybeYield();
        i++;
      }
    }
    L2.sort((a, b) => a.base - b.base);
    const L1TreeSpecs = [
      ["birch", 1, 0.175 * W, 942, 0.86],
      ["poplar", 2, 0.59 * W, 954, 0.9],
      ["spread", 2, 1.005 * W, 958, 1.04],
      ["lean", 2, 0.045 * W, 986, 1.04],
      ["oak", 3, 0.835 * W, 988, 1.04]
    ];
    const L1ShrubSpecs = [
      ["shrub", 2, 0.055 * W, H * (1 - 0.11), 0.98],
      ["shrubDry", 2, 0.145 * W, H * (1 - 0.115), 0.72],
      ["shrub", 3, 1.015 * W, H * (1 - 0.1), 0.92],
      ["shrubDry", 1, 0.935 * W, H * (1 - 0.1), 0.62],
      ["shrubDry", 2, 0.79 * W, H * (1 - 0.085), 0.66],
      ["shrub", 1, 0.86 * W, H * (1 - 0.075), 0.7]
    ];
    const L1 = [];
    for (const [id, s, x, b, sc] of keepSubset(L1TreeSpecs, treeMul < 1 ? clamp2(treeMul, 0.4, 1) : 1)) {
      L1.push(mapTree(id, s, x, b, sc, parY(b), LOOK_NEAR));
      await maybeYield();
    }
    if (treeMul > 1) {
      const trFg = rng2(7379), nEx = Math.round(5 * (treeMul - 1));
      const pool = ["oak", "birch", "teal", "linden", "pine", "poplar"];
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 12; tries++) {
        const y = 935 + trFg() * 72, x = -20 + trFg() * (W + 160);
        if (Math.abs(x - pathX(y)) < pathHW(y) + 120) continue;
        if (x > HERO_X - 210 && x < HERO_X + 200) continue;
        const id = pool[trFg() * pool.length | 0], seed = 1 + (trFg() * 3 | 0);
        const sc = 0.86 + 0.22 * clamp2((y - 935) / 75) + (trFg() - 0.5) * 0.08;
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
      const sr3 = rng2(7417), nEx = Math.round(10 * (shrubMul - 1));
      for (let i = 0, tries = 0; i < nEx && tries < nEx * 10; tries++) {
        const y = 925 + sr3() * 95, x = -20 + sr3() * (W + 180);
        if (Math.abs(x - pathX(y)) < pathHW(y) + 65) continue;
        const id = sr3() < 0.55 ? "shrub" : "shrubDry", seed = 1 + (sr3() * 3 | 0);
        L1.push(mapTree(id, seed, x, y, 0.55 + sr3() * 0.4, parY(y), LOOK_NEAR));
        await maybeYield();
        i++;
      }
    }
    L1.sort((a, b) => a.base - b.base);
    clearBases();
    onProgress?.("semeando o gramado\u2026");
    await tick();
    lastYield = performance.now();
    const lr = rng2(5150), leafMul = hallow ? 1.45 : autumn ? 1.7 : winter ? 0.15 : 1;
    const leavesFor = (Ts) => {
      const out = [];
      for (const T of Ts) {
        if (T.flat) continue;
        if (SPECIES[T.id]?.foliage === 0) continue;
        const n = Math.round((6 + 16 * T.m) * leafMul);
        for (let i = 0; i < n; i++) {
          const tr = lr() < 0.8 ? 4.2 + lr() * 6.8 : 11.5 + lr() * 4.5;
          const a = lr() * 6.283, d = Math.sqrt(lr());
          out.push({
            T,
            u: T.ccx + Math.cos(a) * d * T.cr * 0.8,
            v: T.ccy + Math.sin(a) * d * T.ry * 0.6,
            tr,
            col: T.cols2[lr() * T.cols2.length | 0],
            s: (6 + lr() * 4) * T.m * 1.15,
            fr: 1.6 + lr() * 2.4,
            ph: lr() * 6.28,
            vx: (300 + lr() * 220) * (T.m / 0.6),
            vy: (18 + lr() * 34) * (T.m / 0.6)
          });
        }
      }
      return out;
    };
    const christmasLights = [];
    const christmasStars = [];
    if (xmas || newYear) {
      const xr = rng2(xmas ? 1225 : 1231);
      const WARM = xmas ? [[1, 0.86, 0.48], [1, 0.95, 0.76], [1, 0.72, 0.34]] : [[1, 0.94, 0.72], [1, 0.82, 0.38], [1, 0.98, 0.94], [1, 0.86, 0.76]];
      if (xmas) {
        const PAL = [
          [1, 0.84, 0.42],
          [1, 0.24, 0.22],
          [0.25, 0.95, 0.48],
          [1, 0.96, 0.84],
          [0.45, 0.82, 1]
        ];
        const coneHalfW = (T, v) => {
          const sp = SPECIES[T.id], dy = (v - T.ccy) / (v < T.ccy ? T.ry : sp.ryB);
          const u = clamp2((dy + 1) / 2);
          return T.cr * (0.05 + 0.95 * Math.pow(u, 0.9));
        };
        const findTreeApex = (T) => {
          let bestU = T.ccx, bestV = 1e9, bestPiece;
          for (const P of T.pieces) {
            if (P.y - P.pad / T.s > bestV) continue;
            const c = P.c, ctx = c.getContext("2d");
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
                  if (img[off + px * 4 + 3] > 40) {
                    sumX += px;
                    cnt++;
                  }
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
          return bestV < 1e8 ? { u: bestU, v: bestV, piece: bestPiece } : { u: T.ccx, v: T.top + 14 };
        };
        const findClusterPiece = (T, u, v) => {
          for (let i = T.pieces.length - 1; i >= 0; i--) {
            const P = T.pieces[i];
            if (P.kind !== "cluster") continue;
            const wU = (P.c.width - 2 * P.pad) / T.s, hU = (P.c.height - 2 * P.pad) / T.s;
            if (u >= P.x && u <= P.x + wU && v >= P.y && v <= P.y + hU) return P;
          }
          return void 0;
        };
        const dressPine = (T, rows, perRow, sBase, pal, withStar, starS) => {
          if (withStar) {
            const apex = findTreeApex(T);
            christmasStars.push({ T, u: apex.u, v: apex.v + 4, piece: apex.piece, s: starS, ph: xr() * 6.28 });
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
              christmasLights.push({ T, u, v, piece: findClusterPiece(T, u, v), col: pal[(row + k) % pal.length], s: sBase * (0.85 + xr() * 0.35), ph: xr() * 6.28, freq: 1.4 + xr() * 1.8 });
            }
          }
        };
        dressPine(rightCompanion, 7, 11, 1.08, PAL, true, 1.15);
        dressPine(xmasLeftPine, 5, 7, 0.95, [PAL[0], PAL[1], PAL[3]], true, 0.72);
        dressPine(xmasRightPine, 5, 7, 0.95, [PAL[0], PAL[1], PAL[3]], true, 0.72);
        if (L23.includes(xmasFarPine)) dressPine(xmasFarPine, 4, 6, 0.9, [PAL[0], PAL[3]], false, 0);
      }
      const heroLights = newYear ? 68 : 56;
      const heroRadMax = newYear ? 0.72 : 0.86;
      const heroLightScale = newYear ? 0.64 : 0.78;
      for (let i = 0; i < heroLights; i++) {
        const a = xr() * Math.PI * 2, rad = Math.sqrt(xr()) * heroRadMax;
        const u = hero.ccx + Math.cos(a) * rad * hero.cr;
        const v = clamp2(hero.ccy + Math.sin(a) * rad * hero.ry * 0.82, hero.top + 85, 845);
        christmasLights.push({ T: hero, u, v, col: WARM[i % WARM.length], s: heroLightScale + xr() * 0.28, ph: xr() * 6.28, freq: 1.1 + xr() * 1.4 });
      }
      for (const sh of [L23Shrubs[0], L23Shrubs[2], L23Shrubs[6], ...L1.filter((t) => t.cls === "shrub").slice(0, 2)]) {
        if (!sh) continue;
        for (let i = 0; i < 8; i++) {
          const u = sh.ccx + (i / 7 * 2 - 1) * sh.cr * 0.68 + (xr() - 0.5) * 18;
          const v = sh.ccy - sh.ry * (0.15 + xr() * 0.45);
          christmasLights.push({ T: sh, u, v, col: WARM[i % WARM.length], s: 0.75 + xr() * 0.25, ph: xr() * 6.28, freq: 1.2 + xr() * 1.4 });
        }
      }
    }
    const pumpkins = [];
    if (hallow) {
      const pr = rng2(1031);
      const addPumpkin = (x, y, s, variant, layer, rot) => {
        pumpkins.push({ x, y, s, variant, rot: rot ?? (pr() - 0.5) * 0.12, ph: pr() * 6.28, par: parY(y), layer });
      };
      addPumpkin(HERO_X - 76, HERO_BASE + 12, 0.66, 0, "L23", -0.05);
      addPumpkin(HERO_X - 44, HERO_BASE + 18, 0.45, 5, "L23", 0.07);
      addPumpkin(HERO_X + 66, HERO_BASE + 12, 0.64, 1, "L23", 0.04);
      addPumpkin(HERO_X + 106, HERO_BASE + 18, 0.54, 4, "L23", -0.06);
      addPumpkin(HERO_X - 242, HERO_BASE + 16, 0.6, 2, "L23", 0.05);
      addPumpkin(HERO_X - 274, HERO_BASE + 21, 0.42, 5, "L23", -0.08);
      addPumpkin(pathX(778) + pathHW(778) + 22, 778, 0.68, 3, "L23", -0.04);
      addPumpkin(pathX(806) - pathHW(806) - 54, 806, 0.72, 0, "L23", 0.05);
      addPumpkin(pathX(814) - pathHW(814) - 24, 814, 0.48, 5, "L23", -0.06);
      addPumpkin(pathX(864) + pathHW(864) + 34, 864, 0.92, 2, "L2", -0.05);
      addPumpkin(pathX(873) + pathHW(873) + 78, 873, 0.64, 4, "L2", 0.07);
      addPumpkin(pathX(890) - pathHW(890) - 34, 890, 0.88, 1, "L2", 0.04);
      addPumpkin(pathX(932) - pathHW(932) - 38, 932, 1.06, 0, "L1", -0.05);
      addPumpkin(pathX(962) + pathHW(962) + 42, 962, 1.16, 1, "L1", 0.05);
      addPumpkin(pathX(992) + pathHW(992) + 114, 992, 1.14, 4, "L1", -0.04);
      addPumpkin(pathX(1002) + pathHW(1002) + 64, 1002, 0.78, 2, "L1", 0.06);
      addPumpkin(pathX(996) - pathHW(996) - 52, 996, 1.28, 3, "L1", 0.04);
      addPumpkin(pathX(1004) - pathHW(1004) - 104, 1004, 0.84, 5, "L1", -0.07);
      pumpkins.sort((a, b) => a.y - b.y);
    }
    const skip = (x, y, q) => onPath(x, y, q);
    const gw = W + PAN * 1.5 + 160, nk = gw / 2470 * 0.8, gk = winter ? 0.34 : 1;
    const skyBare = skyCanvas(false, deferLook);
    const sky = deferLook ? skyBare : skyCanvas();
    await maybeYield();
    const cloudsW = W + 1e3, cloudsH = HOR + 40;
    const clouds = cloudDeck(cloudsW, cloudsH, [
      [900, HOR - 62, 1.35, 0.05, 0.85],
      [2060, HOR - 55, 1.6, 0.04, 1],
      [1400, HOR - 40, 2.45, 0.02, 1.35]
    ], SUN2, 900, deferLook);
    const cirrus = cirrusDeck(W, HOR, 912, deferLook);
    await maybeYield();
    const hillsY = deferLook ? 420 : 0;
    const hills = hillsCanvas(season, hillsY, deferLook ? 760 : H);
    await maybeYield();
    const ridgeY = deferLook ? 660 : 0;
    const ridge = [ridgeCanvas(false, season, ridgeY, deferLook ? 760 : H), ridgeCanvas(true, season, ridgeY, deferLook ? 760 : H)];
    await maybeYield();
    const groundY = deferLook ? HOR - 40 : 0;
    const ground = groundCanvas(season, groundY);
    await maybeYield();
    const rays = [raysCanvas(55, deferLook), raysCanvas(56, deferLook)];
    const tsh = poolShadowTex();
    await maybeYield();
    const back = makeBlades({ seed: 21, w: gw, y0: HOR + 6, y1: 800, n: Math.round(1600 * nk * gk), size0: 5, size1: 14, par: parY, hz: 0.2, hazeCol: hzNear, season, skip, gpuOnly: deferLook });
    const tuftA = makeBlades({ seed: 26, w: gw, y0: HOR - 2, y1: 735, n: Math.round(2600 * nk * gk), size0: 3, size1: 6, par: parY, hz: 0.24, hazeCol: hzNear, season, skip, clumps: 300, gpuOnly: deferLook });
    const tuftB = makeBlades({ seed: 27, w: gw, y0: 735, y1: 772, n: Math.round(2600 * nk * gk), size0: 5, size1: 10, par: parY, hz: 0.16, hazeCol: hzNear, season, skip, clumps: 240, gpuOnly: deferLook });
    await maybeYield();
    const tuftC = makeBlades({ seed: 28, w: gw, y0: 772, y1: 806, n: Math.round(2200 * nk * gk), size0: 9, size1: 16, par: parY, hz: 0.1, hazeCol: hzNear, season, skip, clumps: 170, gpuOnly: deferLook });
    const mid = makeBlades({ seed: 22, w: gw, y0: 796, y1: 845, n: Math.round(1150 * nk * gk), size0: 14, size1: 20, par: parY, hz: 0.05, hazeCol: hzNear, season, skip, gpuOnly: deferLook });
    const midFront = makeBlades({ seed: 29, w: gw, y0: 845, y1: 930, n: Math.round(2250 * nk * gk), size0: 20, size1: 30, par: parY, hz: 0.03, hazeCol: hzNear, season, skip, gpuOnly: deferLook });
    await maybeYield();
    const frontA = makeBlades({ seed: 23, w: gw, y0: 926, y1: 952, n: Math.round(900 * nk * gk), size0: 30, size1: 36, par: parY, hz: 0, hazeCol: hzNear, season, skip, gpuOnly: deferLook });
    const frontB = makeBlades({ seed: 24, w: gw, y0: 952, y1: H + 4, n: Math.round(2600 * nk * gk), size0: 36, size1: 74, par: parY, hz: 0, hazeCol: hzNear, season, skip, gpuOnly: deferLook });
    const fg = makeBlades({ seed: 25, w: gw, y0: H - 10, y1: H + 30, n: Math.round(240 * nk * gk), size0: 120, size1: 230, par: () => 1.4, hz: 0, hazeCol: hzNear, season, plain: true, skip, gpuOnly: deferLook });
    return {
      season,
      sky,
      skyBare,
      clouds,
      cirrus,
      hills,
      ridge,
      ridgeBack,
      ground,
      L4: { trees: L4 },
      MD: { trees: MD },
      L23: { trees: L23 },
      L2: { trees: L2 },
      L1: { trees: L1 },
      rays,
      tsh,
      back,
      tuftA,
      tuftB,
      tuftC,
      mid,
      midFront,
      frontA,
      frontB,
      fg,
      leaves: leavesFor([...L23, ...L2]),
      christmasLights,
      christmasStars,
      pumpkins,
      skyBareW: W + 60,
      skyBareH: HOR + 40,
      cloudsW,
      cloudsH,
      cirrusW: W,
      cirrusH: HOR,
      hillsY,
      ridgeY,
      ridgeBackY,
      groundY,
      raysW: W + 100,
      raysH: H
    };
  }
  function poolShadowTex() {
    const c = mk3(720, 150), g = c.getContext("2d"), r = rng2(4041);
    for (let i = 0; i < 520; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = 360 + Math.cos(a) * d * 330, y = 75 + Math.sin(a) * d * 58 * (1 - 0.45 * Math.max(0, (x - 360) / 330));
      g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.35})`;
      g.beginPath();
      g.ellipse(x, y, 10 + r() * 22, 4 + r() * 8, (r() - 0.5) * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 110; i++) {
      const x = 60 + r() * 600, y = 25 + r() * 100;
      g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`;
      g.beginPath();
      g.ellipse(x, y, 3 + r() * 9, 2 + r() * 4, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "rgb(50,82,110)";
    g.fillRect(0, 0, c.width, c.height);
    const o = mk3(c.width, c.height), og = o.getContext("2d");
    og.filter = "blur(4px)";
    og.drawImage(c, 0, 0);
    releaseCanvas(c);
    return o;
  }

  // src/anime/hillside/weather.ts
  var WEATHER_LABEL = {
    clear: "limpo",
    fog: "neblina",
    rain: "chuva",
    storm: "tempestade",
    snow: "neve"
  };
  var PROFILES = {
    clear: { overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1 },
    fog: { overcast: 0.35, rain: 0, storm: 0, snow: 0, fogBoost: 0.95, windBoost: 0, windScale: 0.28 },
    rain: { overcast: 0.72, rain: 0.72, storm: 0, snow: 0, fogBoost: 0.55, windBoost: 0.4, windScale: 1.38 },
    storm: { overcast: 0.94, rain: 1, storm: 1, snow: 0, fogBoost: 0.72, windBoost: 0.95, windScale: 1.88 },
    snow: { overcast: 0.56, rain: 0, storm: 0, snow: 1, fogBoost: 0.58, windBoost: 0.12, windScale: 0.62 }
  };
  var clamp3 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  var sstep3 = (a, b, x) => {
    const u = clamp3((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  var mix2 = (a, b, u) => a + (b - a) * u;
  var hsh = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  function parseWeather(raw) {
    const s = (raw ?? "").trim().toLowerCase();
    if (s === "api" || s === "live" || s === "real") return "api";
    if (s === "auto") return "auto";
    if (s === "clear" || s === "limpo") return "clear";
    if (s === "fog" || s === "neblina" || s === "nevoa" || s === "n\xE9voa") return "fog";
    if (s === "rain" || s === "chuva") return "rain";
    if (s === "storm" || s === "tempestade" || s === "raios") return "storm";
    if (s === "snow" || s === "neve") return "snow";
    return "api";
  }
  var Q2 = new URLSearchParams(location.search);
  var mode = parseWeather(Q2.get("weather"));
  var liveWeather = null;
  var cur = null;
  var lastPerf = 0;
  function getWeatherMode() {
    return mode;
  }
  function setWeatherMode(m) {
    mode = m;
  }
  function setLiveWeather(w) {
    liveWeather = w;
  }
  function pickAutoKind(slot, season) {
    const u = hsh(slot * 3.17 + 9.4);
    if (season === "christmas") {
      return "snow";
    }
    if (isHolidaySeason(season)) {
      return u < 0.68 ? "clear" : "fog";
    }
    if (season === "winter") {
      if (u < 0.34) return "clear";
      if (u < 0.54) return "fog";
      if (u < 0.8) return "snow";
      if (u < 0.93) return "rain";
      return "storm";
    }
    if (season === "autumn") {
      if (u < 0.36) return "clear";
      if (u < 0.62) return "fog";
      if (u < 0.86) return "rain";
      return "storm";
    }
    if (u < 0.5) return "clear";
    if (u < 0.68) return "fog";
    if (u < 0.86) return "rain";
    return "storm";
  }
  var autoProf = { overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1 };
  var autoOut = { prof: autoProf, kind: "clear" };
  var liveProf = { overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1 };
  var liveOut = { prof: liveProf, kind: "clear" };
  var holidayProf = { overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1 };
  var holidayOut = { prof: holidayProf, kind: "clear" };
  var staticOut = { prof: PROFILES.clear, kind: "clear" };
  var wxOut = {
    kind: "clear",
    overcast: 0,
    rain: 0,
    storm: 0,
    snow: 0,
    fogBoost: 0,
    windBoost: 0,
    windScale: 1,
    flash: 0,
    cloudFlash: 0,
    boltA: 0,
    boltX: 0,
    boltSeed: 0
  };
  function autoProfile(secs, season) {
    const CELL = 1200;
    const s0 = Math.floor(secs / CELL);
    const f = (secs - s0 * CELL) / CELL;
    const k0 = pickAutoKind(s0, season);
    const k1 = pickAutoKind(s0 + 1, season);
    const blend = sstep3(0.82, 1, f);
    const p0 = PROFILES[k0], p1 = PROFILES[k1];
    autoOut.kind = blend > 0.5 ? k1 : k0;
    autoProf.overcast = mix2(p0.overcast, p1.overcast, blend);
    autoProf.rain = mix2(p0.rain, p1.rain, blend);
    autoProf.storm = mix2(p0.storm, p1.storm, blend);
    autoProf.snow = mix2(p0.snow, p1.snow, blend);
    autoProf.fogBoost = mix2(p0.fogBoost, p1.fogBoost, blend);
    autoProf.windBoost = mix2(p0.windBoost, p1.windBoost, blend);
    autoProf.windScale = mix2(p0.windScale, p1.windScale, blend);
    return autoOut;
  }
  function weatherAt(t, tod, season) {
    let targetInfo;
    if (mode === "api") {
      if (liveWeather) {
        liveOut.kind = liveWeather.kind;
        liveProf.overcast = liveWeather.overcast;
        liveProf.rain = liveWeather.rain;
        liveProf.storm = liveWeather.storm;
        liveProf.snow = liveWeather.snow;
        liveProf.fogBoost = liveWeather.fogBoost;
        liveProf.windBoost = liveWeather.windBoost;
        liveProf.windScale = liveWeather.windScale;
        targetInfo = liveOut;
      } else {
        targetInfo = autoProfile(tod.secs, season);
      }
    } else if (mode === "auto") {
      targetInfo = autoProfile(tod.secs, season);
    } else {
      staticOut.kind = mode;
      staticOut.prof = PROFILES[mode];
      targetInfo = staticOut;
    }
    const holiday = isHolidaySeason(season);
    const isChristmas = season === "christmas";
    if (holiday) {
      const p0 = targetInfo.prof;
      const isFog = p0.fogBoost > 0.45;
      holidayOut.kind = isChristmas ? "snow" : isFog ? "fog" : "clear";
      holidayProf.overcast = Math.min(p0.overcast, isFog ? 0.32 : 0.12);
      holidayProf.rain = 0;
      holidayProf.storm = 0;
      holidayProf.snow = isChristmas ? Math.max(p0.snow, 0.85) : 0;
      holidayProf.fogBoost = Math.min(p0.fogBoost, 0.65);
      holidayProf.windBoost = 0;
      holidayProf.windScale = isFog ? Math.min(p0.windScale, 0.42) : clamp3(p0.windScale, 0.35, isChristmas ? 0.85 : 1.05);
      targetInfo = holidayOut;
    }
    const tgt = targetInfo.prof;
    const now = performance.now();
    if (!cur) {
      cur = { ...tgt };
      lastPerf = now;
    } else {
      const dt = Math.min(0.25, Math.max(0, (now - lastPerf) / 1e3));
      lastPerf = now;
      const alpha = 1 - Math.exp(-dt / 1.1);
      cur.overcast = mix2(cur.overcast, tgt.overcast, alpha);
      cur.rain = holiday ? 0 : mix2(cur.rain, tgt.rain, alpha);
      cur.storm = holiday ? 0 : mix2(cur.storm, tgt.storm, alpha);
      cur.snow = holiday && !isChristmas ? 0 : mix2(cur.snow, tgt.snow, alpha);
      cur.fogBoost = mix2(cur.fogBoost, tgt.fogBoost, alpha);
      cur.windBoost = holiday ? 0 : mix2(cur.windBoost, tgt.windBoost, alpha);
      cur.windScale = mix2(cur.windScale, tgt.windScale, alpha);
    }
    let kind = targetInfo.kind;
    if (holiday) {
      kind = isChristmas ? "snow" : cur.fogBoost > 0.45 ? "fog" : "clear";
    } else if (mode === "auto" || mode === "api" && !liveWeather) {
      if (cur.storm > 0.45) kind = "storm";
      else if (cur.snow > 0.45) kind = "snow";
      else if (cur.rain > 0.35) kind = "rain";
      else if (cur.fogBoost > 0.45) kind = "fog";
      else kind = "clear";
    }
    let flash = 0, cloudFlash = 0, boltA = 0, boltX = W * 0.5, boltSeed = 0;
    if (cur.storm > 0.35) {
      const SL = 5.2;
      const s0 = Math.floor(t / SL);
      for (let s = s0 - 1; s <= s0; s++) {
        if (hsh(s * 1.91) > 0.52) continue;
        const st = s * SL + hsh(s * 2.73 + 3) * (SL - 0.8);
        const dur = 0.52;
        const u = (t - st) / dur;
        if (u < 0 || u > 1) continue;
        let env = 0;
        if (u < 0.14) env = sstep3(0, 0.035, u) * (1 - 0.55 * sstep3(0.06, 0.14, u));
        else if (u < 0.24) env = mix2(0.45, 0.18, (u - 0.14) / 0.1);
        else if (u < 0.42) env = mix2(0.18, 0.92, sstep3(0.24, 0.29, u)) * (1 - 0.35 * sstep3(0.32, 0.42, u));
        else env = 0.6 * Math.exp(-(u - 0.42) * 5.2);
        const amp = cur.storm * env * (0.72 + 0.28 * hsh(s * 4.3 + 1));
        const hasBolt = hsh(s * 6.17 + 2) < 0.65;
        const x = 240 + hsh(s * 8.41 + 5) * (W - 480);
        if (amp > cloudFlash) {
          cloudFlash = amp;
          flash = amp * (hasBolt ? 0.92 : 0.48);
          boltA = hasBolt ? amp : 0;
          boltX = x;
          boltSeed = s;
        }
      }
    }
    wxOut.kind = kind;
    wxOut.overcast = cur.overcast;
    wxOut.rain = cur.rain;
    wxOut.storm = cur.storm;
    wxOut.snow = cur.snow;
    wxOut.fogBoost = cur.fogBoost;
    wxOut.windBoost = cur.windBoost;
    wxOut.windScale = cur.windScale;
    wxOut.flash = flash;
    wxOut.cloudFlash = cloudFlash;
    wxOut.boltA = boltA;
    wxOut.boltX = boltX;
    wxOut.boltSeed = boltSeed;
    return wxOut;
  }

  // src/gpu/renderer.ts
  var TB2 = { x: 337, y: 1066 };
  var SUNR = 520;
  var MR = 88;
  var clamp4 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  var modT2 = (t) => (t % LOOP + LOOP) % LOOP;
  var sstep4 = (a, b, x) => {
    const u = clamp4((x - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  function parseColor(s) {
    if (!s) return [1, 1, 1, 1];
    if (s.charCodeAt(0) === 35) {
      let hex2 = s.slice(1);
      if (hex2.length === 3) hex2 = hex2[0] + hex2[0] + hex2[1] + hex2[1] + hex2[2] + hex2[2];
      const n = parseInt(hex2.slice(0, 6), 16);
      return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1];
    }
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(",").map((v) => parseFloat(v));
      return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] === void 0 ? 1 : p[3]];
    }
    return [1, 1, 1, 1];
  }
  var COMMON = `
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
  var SPRITE_WGSL = COMMON + `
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
  var GRASS_WGSL = COMMON + `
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
  var FULLSCREEN = `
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
  var BRIGHT_WGSL = COMMON + FULLSCREEN + `
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var src: texture_2d<f32>;
@fragment fn fs(i: FOut) -> @location(0) vec4f {
  let c = textureSample(src, samp, i.uv).rgb * 1.05;
  let cc = (c - vec3f(0.5)) * 2.2 + vec3f(0.5);
  return vec4f(clamp(cc, vec3f(0.0), vec3f(1.5)), 1.0);
}
`;
  var BLUR_WGSL = COMMON + FULLSCREEN + `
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
  var DOF_WGSL = COMMON + FULLSCREEN + `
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
  var FINAL_WGSL = COMMON + FULLSCREEN + `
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
  var Batcher = class {
    data;
    n = 0;
    em = 0;
    // 1 = emissive: skips the time-of-day grade (sky, stars, moon, sun, fireflies)
    look = 0;
    // 0 = none, 1..4 = tree layer look index
    constructor(cap) {
      this.data = new Float32Array(cap * 16);
    }
    ensure() {
      if ((this.n + 1) * 16 > this.data.length) {
        const curInst = this.data.length / 16;
        const nextInst = Math.max(this.n + 1, Math.ceil(curInst * 1.5));
        const nd = new Float32Array(nextInst * 16);
        nd.set(this.data);
        this.data = nd;
      }
    }
    pushPivot(px, py, cs, sn, lx, ly, w, h, u0, v0, u1, v1, r, g, b, a) {
      this.ensure();
      const o = this.n * 16, d = this.data;
      d[o] = cs * w;
      d[o + 1] = -sn * h;
      d[o + 2] = sn * w;
      d[o + 3] = cs * h;
      d[o + 4] = px + cs * lx - sn * ly;
      d[o + 5] = py + sn * lx + cs * ly;
      d[o + 6] = u0;
      d[o + 7] = v0;
      d[o + 8] = u1;
      d[o + 9] = v1;
      d[o + 10] = r;
      d[o + 11] = g;
      d[o + 12] = b;
      d[o + 13] = a;
      d[o + 14] = this.em;
      d[o + 15] = this.look;
      this.n++;
    }
    pushRect(x, y, w, h, u0, v0, u1, v1, r, g, b, a) {
      this.pushPivot(x, y, 1, 0, 0, 0, w, h, u0, v0, u1, v1, r, g, b, a);
    }
    pushRot(cx, cy, ang, w, h, u0, v0, u1, v1, r, g, b, a) {
      const cs = Math.cos(ang), sn = Math.sin(ang);
      this.pushPivot(cx, cy, cs, sn, -w * 0.5, -h * 0.5, w, h, u0, v0, u1, v1, r, g, b, a);
    }
  };
  async function initGpuCore(canvas2) {
    if (!navigator.gpu) throw new Error("WebGPU nao disponivel neste navegador");
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) throw new Error("nenhum adaptador WebGPU");
    const device = await adapter.requestDevice();
    device.lost.then((info) => {
      if (info.reason !== "destroyed") console.error("WebGPU device lost", info.message);
    });
    device.addEventListener("uncapturederror", (e) => console.error("GPU-ERROR:", e.error && e.error.message));
    const mod = (name, code) => {
      const m = device.createShaderModule({ code });
      m.getCompilationInfo().then((ci) => {
        for (const msg of ci.messages) console.error("SHADER", name, msg.type, msg.lineNum + ":" + msg.linePos, msg.message);
      });
      return m;
    };
    const ctx = canvas2.getContext("webgpu");
    const format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "opaque" });
    const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });
    const bglGlobals = device.createBindGroupLayout({
      entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }]
    });
    const bglTex = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } }
      ]
    });
    const bglPostTex1 = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } }
      ]
    });
    const bglFinalTex = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } }
      ]
    });
    const spriteLayout = device.createPipelineLayout({ bindGroupLayouts: [bglGlobals, bglTex] });
    const grassLayout = device.createPipelineLayout({ bindGroupLayouts: [bglGlobals] });
    const postLayout1 = device.createPipelineLayout({ bindGroupLayouts: [bglGlobals, bglPostTex1] });
    const finalLayout = device.createPipelineLayout({ bindGroupLayouts: [bglGlobals, bglFinalTex] });
    const PREMULT = {
      color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
      alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
    };
    const ADD = {
      color: { srcFactor: "src-alpha", dstFactor: "one", operation: "add" },
      alpha: { srcFactor: "one", dstFactor: "one", operation: "add" }
    };
    const vertLayout = [
      {
        arrayStride: 64,
        stepMode: "instance",
        attributes: [
          { shaderLocation: 0, offset: 0, format: "float32x4" },
          { shaderLocation: 1, offset: 16, format: "float32x4" },
          { shaderLocation: 2, offset: 32, format: "float32x4" },
          { shaderLocation: 3, offset: 48, format: "float32x4" }
        ]
      }
    ];
    const spriteVS = mod("SPRITE_WGSL", SPRITE_WGSL);
    const grassVS = mod("GRASS_WGSL", GRASS_WGSL);
    const brightMod = mod("BRIGHT_WGSL", BRIGHT_WGSL);
    const blurMod = mod("BLUR_WGSL", BLUR_WGSL);
    const dofMod = mod("DOF_WGSL", DOF_WGSL);
    const finalMod = mod("FINAL_WGSL", FINAL_WGSL);
    const [
      spriteAlpha,
      spriteAdd,
      grassPipe,
      brightPipe,
      blurHPipe,
      blurVPipe,
      dofHPipe,
      dofVPipe,
      finalPipe
    ] = await Promise.all([
      device.createRenderPipelineAsync({
        layout: spriteLayout,
        vertex: { module: spriteVS, entryPoint: "vs", buffers: vertLayout },
        fragment: { module: spriteVS, entryPoint: "fs", targets: [{ format: "rgba8unorm", blend: PREMULT }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: spriteLayout,
        vertex: { module: spriteVS, entryPoint: "vs", buffers: vertLayout },
        fragment: { module: spriteVS, entryPoint: "fs", targets: [{ format: "rgba8unorm", blend: ADD }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: grassLayout,
        vertex: {
          module: grassVS,
          entryPoint: "vs",
          buffers: [
            { arrayStride: 8, stepMode: "vertex", attributes: [{ shaderLocation: 0, offset: 0, format: "float32x2" }] },
            {
              arrayStride: 52,
              stepMode: "instance",
              attributes: [
                { shaderLocation: 1, offset: 0, format: "float32x2" },
                { shaderLocation: 2, offset: 8, format: "float32x4" },
                { shaderLocation: 3, offset: 24, format: "float32x4" },
                { shaderLocation: 4, offset: 40, format: "unorm8x4" },
                { shaderLocation: 5, offset: 44, format: "unorm8x4" },
                { shaderLocation: 6, offset: 48, format: "unorm8x4" }
              ]
            }
          ]
        },
        fragment: { module: grassVS, entryPoint: "fs", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: postLayout1,
        vertex: { module: brightMod, entryPoint: "vs" },
        fragment: { module: brightMod, entryPoint: "fs", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: postLayout1,
        vertex: { module: blurMod, entryPoint: "vs" },
        fragment: { module: blurMod, entryPoint: "fsH", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: postLayout1,
        vertex: { module: blurMod, entryPoint: "vs" },
        fragment: { module: blurMod, entryPoint: "fsV", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: postLayout1,
        vertex: { module: dofMod, entryPoint: "vs" },
        fragment: { module: dofMod, entryPoint: "fsH", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: postLayout1,
        vertex: { module: dofMod, entryPoint: "vs" },
        fragment: { module: dofMod, entryPoint: "fsV", targets: [{ format: "rgba8unorm" }] },
        primitive: { topology: "triangle-list" }
      }),
      device.createRenderPipelineAsync({
        layout: finalLayout,
        vertex: { module: finalMod, entryPoint: "vs" },
        fragment: { module: finalMod, entryPoint: "fs", targets: [{ format }] },
        primitive: { topology: "triangle-list" }
      })
    ]);
    const globalsBuf = device.createBuffer({ size: 320, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const globalsBG = device.createBindGroup({ layout: bglGlobals, entries: [{ binding: 0, resource: { buffer: globalsBuf } }] });
    const coreTextures = [];
    const coreBuffers = [globalsBuf];
    let coreTexBytes = 0;
    let coreBufBytes = 320;
    const trackCoreTex = (tex, w, h) => {
      coreTextures.push(tex);
      coreTexBytes += w * h * 4;
      return tex;
    };
    const trackCoreBuf = (buf, size) => {
      coreBuffers.push(buf);
      coreBufBytes += size;
      return buf;
    };
    function makeCanvas(w, h) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.ceil(w));
      c.height = Math.max(1, Math.ceil(h));
      return [c, c.getContext("2d")];
    }
    function createGpuTex(w, h, track = true) {
      const tex = device.createTexture({ size: [w, h], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      if (track) trackCoreTex(tex, w, h);
      const view = tex.createView();
      const bg = device.createBindGroup({ layout: bglTex, entries: [{ binding: 0, resource: sampler }, { binding: 1, resource: view }] });
      return { tex, view, bg, w, h };
    }
    function uploadAndRelease(c) {
      const w = Math.max(1, c.width), h = Math.max(1, c.height);
      const t = createGpuTex(w, h, true);
      device.queue.copyExternalImageToTexture({ source: c }, { texture: t.tex }, [w, h]);
      releaseCanvas(c);
      return t;
    }
    const refresh = (c, T) => device.queue.copyExternalImageToTexture({ source: c }, { texture: T.tex }, [T.w, T.h]);
    const leafTex = (() => {
      const [c, lg] = makeCanvas(64, 64);
      lg.translate(32, 32);
      lg.fillStyle = "#fff";
      lg.beginPath();
      lg.moveTo(-26, 0);
      lg.quadraticCurveTo(-6, -22, 26, 0);
      lg.quadraticCurveTo(-6, 18, -26, 0);
      lg.fill();
      return uploadAndRelease(c);
    })();
    const flowerTex = (() => {
      const [c, flg] = makeCanvas(64, 64);
      const FR = 20;
      flg.fillStyle = "#fff";
      for (let k = 0; k < 5; k++) {
        const an = k * 1.2566;
        flg.beginPath();
        flg.ellipse(32 + Math.cos(an) * FR * 0.8, 32 + Math.sin(an) * FR * 0.55, FR * 0.62, FR * 0.42, an, 0, Math.PI * 2);
        flg.fill();
      }
      return uploadAndRelease(c);
    })();
    const flowerCenterTex = (() => {
      const [c, fcg] = makeCanvas(64, 64);
      const FR = 20;
      fcg.fillStyle = "#fff";
      fcg.beginPath();
      fcg.arc(32, 32, FR * 0.42, 0, Math.PI * 2);
      fcg.fill();
      return uploadAndRelease(c);
    })();
    const seedTex = (() => {
      const [c, sdg] = makeCanvas(48, 128);
      sdg.fillStyle = "#dcd5a2";
      sdg.beginPath();
      sdg.ellipse(24, 64, 14, 38, 0, 0, Math.PI * 2);
      sdg.fill();
      return uploadAndRelease(c);
    })();
    const moteTex = (() => {
      const [c, mg] = makeCanvas(64, 64);
      const mgrad = mg.createRadialGradient(32, 32, 0, 32, 32, 32);
      mgrad.addColorStop(0, "rgba(255,255,255,1)");
      mgrad.addColorStop(0.35, "rgba(255,255,255,0.55)");
      mgrad.addColorStop(1, "rgba(255,255,255,0)");
      mg.fillStyle = mgrad;
      mg.fillRect(0, 0, 64, 64);
      return uploadAndRelease(c);
    })();
    const starPointTex = (() => {
      const [c, spg] = makeCanvas(64, 64);
      const spgrad = spg.createRadialGradient(32, 32, 0, 32, 32, 32);
      spgrad.addColorStop(0, "rgba(255,255,255,1)");
      spgrad.addColorStop(0.24, "rgba(255,255,255,0.96)");
      spgrad.addColorStop(0.52, "rgba(255,255,255,0.36)");
      spgrad.addColorStop(1, "rgba(255,255,255,0)");
      spg.fillStyle = spgrad;
      spg.fillRect(0, 0, 64, 64);
      return uploadAndRelease(c);
    })();
    const starGlintTex = (() => {
      const [c, sgg] = makeCanvas(64, 64);
      const sggrad = sgg.createRadialGradient(32, 32, 0, 32, 32, 24);
      sggrad.addColorStop(0, "rgba(255,255,255,0.85)");
      sggrad.addColorStop(0.35, "rgba(255,255,255,0.22)");
      sggrad.addColorStop(1, "rgba(255,255,255,0)");
      sgg.fillStyle = sggrad;
      sgg.fillRect(0, 0, 64, 64);
      sgg.fillStyle = "rgba(255,255,255,0.85)";
      sgg.beginPath();
      sgg.ellipse(32, 32, 30, 1.3, 0, 0, Math.PI * 2);
      sgg.fill();
      sgg.beginPath();
      sgg.ellipse(32, 32, 1.3, 30, 0, 0, Math.PI * 2);
      sgg.fill();
      return uploadAndRelease(c);
    })();
    const moonHaloTex = (() => {
      const [c, mhg] = makeCanvas(128, 128);
      const mhgrad = mhg.createRadialGradient(64, 64, 0, 64, 64, 64);
      mhgrad.addColorStop(0, "rgba(255,255,255,1)");
      mhgrad.addColorStop(0.18, "rgba(255,255,255,0.68)");
      mhgrad.addColorStop(0.45, "rgba(255,255,255,0.24)");
      mhgrad.addColorStop(0.75, "rgba(255,255,255,0.06)");
      mhgrad.addColorStop(1, "rgba(255,255,255,0)");
      mhg.fillStyle = mhgrad;
      mhg.fillRect(0, 0, 128, 128);
      return uploadAndRelease(c);
    })();
    function buildChristmasTextures(upload) {
      const starTex = (() => {
        const [c, sg2] = makeCanvas(128, 128);
        const ag = sg2.createRadialGradient(64, 64, 0, 64, 64, 62);
        ag.addColorStop(0, "rgba(255,244,175,0.95)");
        ag.addColorStop(0.38, "rgba(255,204,76,0.45)");
        ag.addColorStop(1, "rgba(255,180,40,0)");
        sg2.fillStyle = ag;
        sg2.fillRect(0, 0, 128, 128);
        sg2.fillStyle = "rgba(255,248,210,0.8)";
        sg2.beginPath();
        sg2.ellipse(64, 64, 52, 2.2, 0, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        sg2.ellipse(64, 64, 2.2, 52, 0, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 === 0 ? 28 : 12;
          const px = 64 + Math.cos(a) * rad, py = 64 + Math.sin(a) * rad;
          if (i === 0) sg2.moveTo(px, py);
          else sg2.lineTo(px, py);
        }
        sg2.closePath();
        const stg = sg2.createLinearGradient(64, 34, 64, 92);
        stg.addColorStop(0, "#fff7cc");
        stg.addColorStop(0.55, "#ffd24c");
        stg.addColorStop(1, "#e69b22");
        sg2.fillStyle = stg;
        sg2.fill();
        sg2.fillStyle = "rgba(255,255,245,0.95)";
        sg2.beginPath();
        sg2.arc(64, 63, 6.5, 0, Math.PI * 2);
        sg2.fill();
        return upload(c);
      })();
      const sleighTex = (() => {
        const [c, sg2] = makeCanvas(512, 128);
        sg2.fillStyle = "#ffffff";
        sg2.strokeStyle = "#ffffff";
        sg2.lineCap = "round";
        sg2.lineJoin = "round";
        sg2.lineWidth = 3.2;
        sg2.beginPath();
        sg2.moveTo(36, 90);
        sg2.quadraticCurveTo(96, 95, 148, 90);
        sg2.quadraticCurveTo(164, 88, 165, 76);
        sg2.quadraticCurveTo(164, 69, 155, 72);
        sg2.stroke();
        sg2.lineWidth = 2.6;
        for (const sx of [58, 96, 134]) {
          sg2.beginPath();
          sg2.moveTo(sx, 80);
          sg2.lineTo(sx - 2, 92);
          sg2.stroke();
        }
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
        sg2.beginPath();
        sg2.ellipse(68, 52, 16, 13, -0.25, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        sg2.arc(57, 43, 6, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        sg2.ellipse(104, 54, 13, 12, -0.1, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        sg2.arc(107, 38, 7.5, 0, Math.PI * 2);
        sg2.fill();
        sg2.beginPath();
        sg2.moveTo(100, 35);
        sg2.quadraticCurveTo(106, 22, 114, 33);
        sg2.lineTo(94, 36);
        sg2.closePath();
        sg2.fill();
        sg2.beginPath();
        sg2.arc(92, 36, 2.8, 0, Math.PI * 2);
        sg2.fill();
        sg2.lineWidth = 3.5;
        sg2.beginPath();
        sg2.moveTo(111, 48);
        sg2.lineTo(126, 46);
        sg2.stroke();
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
        const drawReindeer = (cx, cy, sc, phase) => {
          sg2.save();
          sg2.translate(cx, cy);
          sg2.scale(sc, sc);
          sg2.beginPath();
          sg2.moveTo(-15, 2);
          sg2.quadraticCurveTo(-4, -5, 11, -1);
          sg2.quadraticCurveTo(16, 2, 11, 6);
          sg2.quadraticCurveTo(-2, 8, -14, 5);
          sg2.closePath();
          sg2.fill();
          sg2.lineWidth = 2.2;
          sg2.beginPath();
          sg2.moveTo(-14, 1);
          sg2.lineTo(-19, -4);
          sg2.stroke();
          sg2.beginPath();
          sg2.moveTo(7, 2);
          sg2.lineTo(14, -12);
          sg2.lineTo(27, -10);
          sg2.quadraticCurveTo(25, -5, 18, -5);
          sg2.lineTo(13, 5);
          sg2.closePath();
          sg2.fill();
          sg2.beginPath();
          sg2.moveTo(14, -12);
          sg2.lineTo(11, -17);
          sg2.lineTo(16, -13);
          sg2.closePath();
          sg2.fill();
          sg2.lineWidth = 1.6;
          sg2.beginPath();
          sg2.moveTo(16, -12);
          sg2.quadraticCurveTo(12, -21, 7, -25);
          sg2.moveTo(13, -18);
          sg2.lineTo(18, -22);
          sg2.moveTo(11, -20);
          sg2.lineTo(5, -21);
          sg2.stroke();
          const fLift = Math.sin(phase) * 3.5;
          const bKick = Math.cos(phase) * 3.5;
          sg2.lineWidth = 2.4;
          sg2.beginPath();
          sg2.moveTo(9, 4);
          sg2.lineTo(19, 10 - fLift);
          sg2.lineTo(23, 13 - fLift);
          sg2.moveTo(6, 5);
          sg2.lineTo(13, 14 + fLift * 0.5);
          sg2.lineTo(9, 17 + fLift * 0.5);
          sg2.moveTo(-10, 4);
          sg2.lineTo(-20, 12 + bKick);
          sg2.lineTo(-26, 14 + bKick);
          sg2.moveTo(-12, 3);
          sg2.lineTo(-16, 13 - bKick * 0.5);
          sg2.lineTo(-22, 16 - bKick * 0.5);
          sg2.stroke();
          sg2.restore();
        };
        drawReindeer(232, 74, 0.86, 0);
        drawReindeer(262, 68, 0.86, 1.4);
        drawReindeer(336, 66, 0.9, 2.3);
        drawReindeer(368, 59, 0.9, 0.8);
        drawReindeer(448, 51, 0.95, 1.8);
        return upload(c);
      })();
      return { starTex, sleighTex };
    }
    function buildHalloweenTextures(upload) {
      const pumpkinTex = [];
      const pumpkinGlowTex = [];
      {
        const PUMPKIN_SPECS = [
          {
            // 0: classic plump harvest jack-o'-lantern
            rx: 84,
            ry: 68,
            lobes: 7,
            stemLean: -10,
            stemH: 26,
            carved: true,
            tendril: true,
            leaf: 1,
            mottle: false,
            pal: { hi: "#ffc95c", lit: "#ff9624", mid: "#de5b10", shade: "#992f0d", deep: "#491514", crease: "#361012", flesh: "#dc7e22", fleshHi: "#ffba52", rim: "#2b0f0c" }
          },
          {
            // 1: tall spooky wicked jack-o'-lantern
            rx: 72,
            ry: 78,
            lobes: 5,
            stemLean: 14,
            stemH: 30,
            carved: true,
            tendril: false,
            leaf: 0,
            mottle: false,
            pal: { hi: "#ffb64c", lit: "#ee751a", mid: "#c2400e", shade: "#7e200d", deep: "#3e0f14", crease: "#2e0a10", flesh: "#d46e1e", fleshHi: "#f8a644", rim: "#250b0c" }
          },
          {
            // 2: squat golden Cinderella jack-o'-lantern
            rx: 94,
            ry: 57,
            lobes: 7,
            stemLean: -14,
            stemH: 22,
            carved: true,
            tendril: true,
            leaf: -1,
            mottle: false,
            pal: { hi: "#ffdd74", lit: "#f6a328", mid: "#d66d14", shade: "#8e380e", deep: "#4a1b12", crease: "#381310", flesh: "#eb982e", fleshHi: "#ffd066", rim: "#2f130c" }
          },
          {
            // 3: deep russet crooked-smirk jack-o'-lantern
            rx: 80,
            ry: 71,
            lobes: 7,
            stemLean: 10,
            stemH: 25,
            carved: true,
            tendril: false,
            leaf: 1,
            mottle: false,
            pal: { hi: "#ff9a48", lit: "#da5a1b", mid: "#a43214", shade: "#661912", deep: "#350d14", crease: "#270910", flesh: "#ce6220", fleshHi: "#f29640", rim: "#230b0e" }
          },
          {
            // 4: pale cream ghostly heirloom jack-o'-lantern
            rx: 86,
            ry: 65,
            lobes: 7,
            stemLean: -7,
            stemH: 24,
            carved: true,
            tendril: true,
            leaf: 0,
            mottle: true,
            pal: { hi: "#fff7e2", lit: "#ebd9b2", mid: "#c6ac80", shade: "#8a7050", deep: "#47372c", crease: "#372924", flesh: "#f0b662", fleshHi: "#ffe09a", rim: "#32231e" }
          },
          {
            // 5: uncarved mottled autumn heirloom companion
            rx: 88,
            ry: 59,
            lobes: 7,
            stemLean: 12,
            stemH: 23,
            carved: false,
            tendril: true,
            leaf: -1,
            mottle: true,
            pal: { hi: "#ffd262", lit: "#ee8e24", mid: "#bf5415", shade: "#7b2a11", deep: "#3f1514", crease: "#2f0f12", flesh: "#e08224", fleshHi: "#ffba52", rim: "#2b100c" }
          }
        ];
        const buildContour = (cx, rawCy, rx, ry, lobes) => {
          const pts = [];
          const N = 128;
          let maxY = -1e9;
          for (let i = 0; i < N; i++) {
            const th = i / N * Math.PI * 2;
            const c = Math.cos(th), s = Math.sin(th);
            const u = Math.asin(clamp4(c, -1, 1)) / (Math.PI * 0.5);
            const lobeH = Math.pow(Math.abs(Math.cos(u * lobes * Math.PI * 0.5)), 0.72);
            const scWeight = Math.pow(Math.abs(s), 1.35) * (s < 0 ? 1.15 : 0.72);
            const scallop = (lobeH - 0.35) * 7.2 * scWeight;
            const basin = s < 0 && Math.abs(c) < 0.42 ? 10.5 * Math.pow(Math.max(0, 1 - (c / 0.42) ** 2), 1.6) * Math.max(0, -s) : 0;
            const flat = s > 0.62 ? 6.2 * Math.pow((s - 0.62) / 0.38, 1.45) * Math.max(0, 1 - c * c * 1.4) : 0;
            const x = cx + c * rx * (1 + 0.038 * (1 - s * s));
            const y = rawCy + s * ry - (s < 0 ? scallop - basin : -scallop + flat);
            if (y > maxY) maxY = y;
            pts.push([x, y]);
          }
          const dy = 224 - maxY;
          for (const pt of pts) pt[1] += dy;
          return { pts, cy: rawCy + dy };
        };
        const traceContour = (k, pts) => {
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
        const traceFace = (k, vi, cx, cy, rx, ry) => {
          const sx = rx / 84, sy = ry / 68;
          const X = (dx) => cx + dx * sx;
          const Y = (dy) => cy + dy * sy;
          k.beginPath();
          if (vi === 0) {
            k.moveTo(X(-41), Y(-9));
            k.quadraticCurveTo(X(-33), Y(-25), X(-23), Y(-33));
            k.lineTo(X(-10), Y(-11));
            k.closePath();
            k.moveTo(X(10), Y(-11));
            k.lineTo(X(23), Y(-33));
            k.quadraticCurveTo(X(33), Y(-25), X(41), Y(-9));
            k.closePath();
            k.moveTo(X(-8), Y(8));
            k.lineTo(X(0), Y(-6));
            k.lineTo(X(8), Y(8));
            k.closePath();
            k.moveTo(X(-46), Y(16));
            k.lineTo(X(-29), Y(21));
            k.lineTo(X(-26), Y(13));
            k.lineTo(X(-14), Y(15));
            k.lineTo(X(-12), Y(23));
            k.lineTo(X(12), Y(23));
            k.lineTo(X(14), Y(15));
            k.lineTo(X(26), Y(13));
            k.lineTo(X(29), Y(21));
            k.lineTo(X(46), Y(16));
            k.quadraticCurveTo(X(34), Y(44), X(14), Y(46));
            k.lineTo(X(12), Y(36));
            k.lineTo(X(4), Y(36));
            k.lineTo(X(2), Y(47));
            k.lineTo(X(-2), Y(47));
            k.lineTo(X(-4), Y(36));
            k.lineTo(X(-12), Y(36));
            k.lineTo(X(-14), Y(46));
            k.quadraticCurveTo(X(-34), Y(44), X(-46), Y(16));
            k.closePath();
          } else if (vi === 1) {
            k.moveTo(X(-38), Y(-14));
            k.lineTo(X(-24), Y(-34));
            k.lineTo(X(-7), Y(-15));
            k.quadraticCurveTo(X(-22), Y(-11), X(-38), Y(-14));
            k.closePath();
            k.moveTo(X(7), Y(-15));
            k.lineTo(X(24), Y(-34));
            k.lineTo(X(38), Y(-14));
            k.quadraticCurveTo(X(22), Y(-11), X(7), Y(-15));
            k.closePath();
            k.moveTo(X(-7), Y(7));
            k.lineTo(X(0), Y(-7));
            k.lineTo(X(7), Y(7));
            k.lineTo(X(0), Y(4));
            k.closePath();
            k.moveTo(X(-42), Y(10));
            k.lineTo(X(-24), Y(21));
            k.lineTo(X(-19), Y(12));
            k.lineTo(X(-8), Y(23));
            k.lineTo(X(0), Y(13));
            k.lineTo(X(8), Y(23));
            k.lineTo(X(19), Y(12));
            k.lineTo(X(24), Y(21));
            k.lineTo(X(42), Y(10));
            k.quadraticCurveTo(X(28), Y(44), X(11), Y(45));
            k.lineTo(X(7), Y(34));
            k.lineTo(X(0), Y(45));
            k.lineTo(X(-7), Y(34));
            k.lineTo(X(-11), Y(45));
            k.quadraticCurveTo(X(-28), Y(44), X(-42), Y(10));
            k.closePath();
          } else if (vi === 2) {
            k.moveTo(X(-42), Y(-6));
            k.quadraticCurveTo(X(-26), Y(-32), X(-10), Y(-6));
            k.quadraticCurveTo(X(-26), Y(-17), X(-42), Y(-6));
            k.closePath();
            k.moveTo(X(10), Y(-6));
            k.quadraticCurveTo(X(26), Y(-32), X(42), Y(-6));
            k.quadraticCurveTo(X(26), Y(-17), X(10), Y(-6));
            k.closePath();
            k.moveTo(X(-8), Y(9));
            k.quadraticCurveTo(X(0), Y(-5), X(8), Y(9));
            k.closePath();
            k.moveTo(X(-42), Y(16));
            k.quadraticCurveTo(X(-24), Y(22), X(-11), Y(22));
            k.lineTo(X(-9), Y(33));
            k.lineTo(X(4), Y(33));
            k.lineTo(X(6), Y(22));
            k.quadraticCurveTo(X(24), Y(22), X(42), Y(16));
            k.quadraticCurveTo(X(26), Y(46), X(0), Y(46));
            k.quadraticCurveTo(X(-26), Y(46), X(-42), Y(16));
            k.closePath();
          } else if (vi === 3) {
            k.moveTo(X(-40), Y(-8));
            k.quadraticCurveTo(X(-24), Y(-27), X(-10), Y(-10));
            k.quadraticCurveTo(X(-25), Y(-15), X(-40), Y(-8));
            k.closePath();
            k.moveTo(X(10), Y(-11));
            k.lineTo(X(24), Y(-34));
            k.lineTo(X(40), Y(-12));
            k.closePath();
            k.moveTo(X(-6), Y(7));
            k.lineTo(X(2), Y(-6));
            k.lineTo(X(8), Y(8));
            k.closePath();
            k.moveTo(X(-42), Y(19));
            k.quadraticCurveTo(X(-20), Y(27), X(-8), Y(18));
            k.lineTo(X(-4), Y(29));
            k.lineTo(X(6), Y(27));
            k.lineTo(X(9), Y(17));
            k.quadraticCurveTo(X(26), Y(20), X(42), Y(10));
            k.quadraticCurveTo(X(28), Y(43), X(2), Y(45));
            k.quadraticCurveTo(X(-25), Y(45), X(-42), Y(19));
            k.closePath();
          } else {
            k.moveTo(X(-38), Y(-7));
            k.quadraticCurveTo(X(-36), Y(-33), X(-22), Y(-33));
            k.quadraticCurveTo(X(-10), Y(-31), X(-11), Y(-7));
            k.quadraticCurveTo(X(-24), Y(-12), X(-38), Y(-7));
            k.closePath();
            k.moveTo(X(11), Y(-7));
            k.quadraticCurveTo(X(10), Y(-31), X(22), Y(-33));
            k.quadraticCurveTo(X(36), Y(-33), X(38), Y(-7));
            k.quadraticCurveTo(X(24), Y(-12), X(11), Y(-7));
            k.closePath();
            k.moveTo(X(-7), Y(7));
            k.lineTo(X(0), Y(-4));
            k.lineTo(X(7), Y(7));
            k.closePath();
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
        const drawSmallLeaf = (k, lx, ly, ang, sc, side) => {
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
          lg.addColorStop(0, "#c86e28");
          lg.addColorStop(0.55, "#96421a");
          lg.addColorStop(1, "#582214");
          k.fillStyle = lg;
          k.fill();
          k.strokeStyle = "rgba(46,16,10,0.65)";
          k.lineWidth = 1.4;
          k.stroke();
          k.beginPath();
          k.moveTo(1, 0);
          k.quadraticCurveTo(13, -1, 24, 0);
          k.strokeStyle = "rgba(240,178,96,0.45)";
          k.lineWidth = 1.2;
          k.stroke();
          k.restore();
        };
        for (let vi = 0; vi < PUMPKIN_SPECS.length; vi++) {
          const sp = PUMPKIN_SPECS[vi];
          const [bc, bg] = makeCanvas(256, 256);
          const [gc, gg] = makeCanvas(256, 256);
          const cx = 128;
          const { pts, cy } = buildContour(cx, 224 - sp.ry, sp.rx, sp.ry, sp.lobes);
          const pr = rng2(9011 + vi * 137);
          if (sp.leaf !== 0) {
            drawSmallLeaf(bg, cx + sp.leaf * (sp.rx * 0.72), 219, sp.leaf > 0 ? 0.18 : -0.18, 0.92, sp.leaf);
          }
          bg.save();
          traceContour(bg, pts);
          bg.clip();
          const baseG = bg.createRadialGradient(cx - sp.rx * 0.35, cy - sp.ry * 0.35, sp.rx * 0.08, cx + sp.rx * 0.2, cy + sp.ry * 0.2, sp.rx * 1.35);
          baseG.addColorStop(0, sp.pal.lit);
          baseG.addColorStop(0.55, sp.pal.mid);
          baseG.addColorStop(0.88, sp.pal.shade);
          baseG.addColorStop(1, sp.pal.deep);
          bg.fillStyle = baseG;
          bg.fillRect(0, 0, 256, 256);
          const halfN = Math.floor(sp.lobes / 2);
          const order = [];
          for (let d = halfN; d >= 1; d--) {
            order.push(-d, d);
          }
          order.push(0);
          for (const k of order) {
            const u0 = (2 * k - 1) / sp.lobes, u1 = (2 * k + 1) / sp.lobes;
            const xL = cx + sp.rx * Math.sin(clamp4(u0, -1, 1) * Math.PI * 0.5);
            const xR = cx + sp.rx * Math.sin(clamp4(u1, -1, 1) * Math.PI * 0.5);
            const dxL = xL - cx, dxR = xR - cx;
            const xM = (xL + xR) * 0.5;
            const hw = Math.max(8, (xR - xL) * 0.54);
            const sideT = clamp4((k + halfN) / Math.max(1, sp.lobes - 1), 0, 1);
            const ryL = sp.ry * 1.03;
            bg.save();
            bg.beginPath();
            bg.moveTo(cx, cy - ryL);
            bg.bezierCurveTo(cx + dxR * 1.34, cy - ryL * 0.55, cx + dxR * 1.34, cy + ryL * 0.55, cx, cy + ryL);
            bg.bezierCurveTo(cx + dxL * 1.34, cy + ryL * 0.55, cx + dxL * 1.34, cy - ryL * 0.55, cx, cy - ryL);
            bg.closePath();
            bg.clip();
            const lg = bg.createRadialGradient(
              xM - hw * 0.32,
              cy - sp.ry * 0.34,
              hw * 0.1,
              xM + hw * 0.25,
              cy + sp.ry * 0.18,
              Math.max(hw * 2.1, sp.ry * 1.08)
            );
            lg.addColorStop(0, sideT < 0.45 ? sp.pal.hi : sp.pal.lit);
            lg.addColorStop(0.42, sideT < 0.65 ? sp.pal.lit : sp.pal.mid);
            lg.addColorStop(0.82, sideT < 0.5 ? sp.pal.mid : sp.pal.shade);
            lg.addColorStop(1, sp.pal.deep);
            bg.globalAlpha = 0.8;
            bg.fillStyle = lg;
            bg.fillRect(0, 0, 256, 256);
            if (k <= 0) {
              const hg = bg.createRadialGradient(xM - hw * 0.22, cy - sp.ry * 0.36, 1, xM - hw * 0.15, cy - sp.ry * 0.26, hw * 1.15);
              hg.addColorStop(0, "rgba(255,244,200,0.34)");
              hg.addColorStop(1, "rgba(255,244,200,0)");
              bg.globalAlpha = k === -1 ? 0.95 : 0.72;
              bg.fillStyle = hg;
              bg.fillRect(0, 0, 256, 256);
            }
            bg.restore();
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
              bg.strokeStyle = "rgba(255,236,180,0.22)";
              bg.globalAlpha = k < 0 ? 0.9 : 0.48;
              bg.lineWidth = 1.9;
              bg.beginPath();
              bg.ellipse(cx - 2, cy - 1.5, rxM, sp.ry * 0.99, 0, a0 + 0.08, a1 - 0.08);
              bg.stroke();
              bg.restore();
            }
          }
          const bounce = bg.createLinearGradient(0, 224 - sp.ry * 0.45, 0, 226);
          bounce.addColorStop(0, "rgba(255,175,85,0)");
          bounce.addColorStop(0.65, "rgba(255,175,85,0.16)");
          bounce.addColorStop(1, "rgba(42,14,12,0.45)");
          bg.fillStyle = bounce;
          bg.fillRect(0, 224 - sp.ry * 0.5, 256, sp.ry * 0.6);
          if (sp.mottle) {
            const mg = bg.createRadialGradient(cx, cy - sp.ry * 0.85, 4, cx, cy - sp.ry * 0.6, sp.rx * 0.65);
            mg.addColorStop(0, vi === 4 ? "rgba(164,174,132,0.34)" : "rgba(92,118,54,0.38)");
            mg.addColorStop(1, "rgba(92,118,54,0)");
            bg.fillStyle = mg;
            bg.fillRect(0, 0, 256, 256);
          }
          for (let i = 0; i < 24; i++) {
            const fx = cx + (pr() - 0.5) * sp.rx * 1.65;
            const fy = cy + (pr() - 0.5) * sp.ry * 1.45;
            const fr = 1.4 + pr() * 3.8;
            bg.fillStyle = pr() < 0.55 ? "rgba(255,232,175,0.13)" : "rgba(66,22,12,0.14)";
            bg.beginPath();
            bg.ellipse(fx, fy, fr * 0.8, fr * 1.4, (pr() - 0.5) * 0.4, 0, Math.PI * 2);
            bg.fill();
          }
          const topY = cy - sp.ry + 6;
          const basinG = bg.createRadialGradient(cx, topY + 2, 2, cx, topY + 6, 32);
          basinG.addColorStop(0, "rgba(32,12,10,0.62)");
          basinG.addColorStop(1, "rgba(32,12,10,0)");
          bg.fillStyle = basinG;
          bg.fillRect(cx - 38, topY - 24, 76, 56);
          bg.restore();
          bg.strokeStyle = sp.pal.rim;
          bg.globalAlpha = 0.52;
          bg.lineWidth = 2;
          traceContour(bg, pts);
          bg.stroke();
          bg.globalAlpha = 1;
          const stemBaseY = cy - sp.ry + 10;
          if (sp.tendril) {
            const dir = sp.stemLean >= 0 ? -1 : 1;
            bg.save();
            bg.strokeStyle = "#4e5f28";
            bg.lineWidth = 2.6;
            bg.lineCap = "round";
            bg.beginPath();
            bg.moveTo(cx + dir * 6, stemBaseY - 4);
            bg.bezierCurveTo(
              cx + dir * 24,
              stemBaseY - 16,
              cx + dir * 34,
              stemBaseY - 4,
              cx + dir * 26,
              stemBaseY + 6
            );
            bg.bezierCurveTo(
              cx + dir * 18,
              stemBaseY + 13,
              cx + dir * 15,
              stemBaseY + 2,
              cx + dir * 24,
              stemBaseY + 1
            );
            bg.stroke();
            bg.strokeStyle = "rgba(176,196,104,0.45)";
            bg.lineWidth = 1.1;
            bg.stroke();
            bg.restore();
          }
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
          sg.addColorStop(0, "#787e42");
          sg.addColorStop(0.45, "#52572a");
          sg.addColorStop(1, "#2b2818");
          bg.fillStyle = sg;
          bg.fill();
          bg.strokeStyle = "#231d12";
          bg.lineWidth = 1.6;
          bg.stroke();
          bg.strokeStyle = "rgba(182,190,114,0.52)";
          bg.lineWidth = 1.6;
          bg.beginPath();
          bg.moveTo(cx - 5, stemBaseY + 2);
          bg.quadraticCurveTo(cx - 4, stemBaseY - sp.stemH * 0.45, tipX - 2, tipY + 1);
          bg.stroke();
          bg.fillStyle = "#b4a26a";
          bg.beginPath();
          bg.ellipse(tipX, tipY - 1, 6.2, 2.8, -0.18, 0, Math.PI * 2);
          bg.fill();
          bg.strokeStyle = "#38301c";
          bg.lineWidth = 1.2;
          bg.stroke();
          bg.restore();
          if (sp.carved) {
            bg.save();
            traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
            bg.clip();
            const fg = bg.createLinearGradient(0, cy - 34, 0, cy + 48);
            fg.addColorStop(0, sp.pal.flesh);
            fg.addColorStop(1, sp.pal.fleshHi);
            bg.fillStyle = fg;
            bg.fillRect(0, 0, 256, 256);
            bg.save();
            bg.translate(cx, cy);
            bg.scale(0.92, 0.96);
            bg.translate(-cx, -cy - 3);
            traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
            const cg = bg.createRadialGradient(cx, cy + 16, 4, cx, cy + 10, 62);
            cg.addColorStop(0, "#2a0d08");
            cg.addColorStop(1, "#140404");
            bg.fillStyle = cg;
            bg.fill();
            bg.restore();
            bg.restore();
            bg.save();
            traceFace(bg, vi, cx, cy, sp.rx, sp.ry);
            bg.strokeStyle = sp.pal.rim;
            bg.globalAlpha = 0.62;
            bg.lineWidth = 1.8;
            bg.lineJoin = "round";
            bg.stroke();
            bg.restore();
            gg.save();
            traceContour(gg, pts);
            gg.clip();
            traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
            gg.lineJoin = "round";
            gg.strokeStyle = "rgba(255,104,14,0.18)";
            gg.lineWidth = 11;
            gg.stroke();
            gg.strokeStyle = "rgba(255,164,44,0.30)";
            gg.lineWidth = 4.5;
            gg.stroke();
            gg.restore();
            gg.save();
            traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
            gg.clip();
            gg.fillStyle = "#ff7210";
            gg.fillRect(0, 0, 256, 256);
            gg.save();
            gg.translate(cx, cy);
            gg.scale(0.92, 0.96);
            gg.translate(-cx, -cy - 3);
            traceFace(gg, vi, cx, cy, sp.rx, sp.ry);
            const fgr = gg.createRadialGradient(cx, cy + 18, 3, cx, cy + 10, 66);
            fgr.addColorStop(0, "#fffef2");
            fgr.addColorStop(0.3, "#ffe376");
            fgr.addColorStop(0.68, "#ff9c22");
            fgr.addColorStop(1, "#ff5608");
            gg.fillStyle = fgr;
            gg.fill();
            gg.restore();
            const flame = gg.createRadialGradient(cx, cy + 20, 1, cx, cy + 20, 34);
            flame.addColorStop(0, "rgba(255,255,238,0.68)");
            flame.addColorStop(1, "rgba(255,220,120,0)");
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
      const batTex = (() => {
        const [c, bg] = makeCanvas(256, 64);
        bg.fillStyle = "#ffffff";
        const wingY = [-17, -2, 16, -7];
        for (let f = 0; f < 4; f++) {
          const cx = f * 64 + 32, cy = 34, wy = wingY[f];
          bg.save();
          bg.beginPath();
          bg.ellipse(cx, cy, 4.2, 7.2, 0, 0, Math.PI * 2);
          bg.fill();
          bg.beginPath();
          bg.moveTo(cx - 3.5, cy - 5);
          bg.lineTo(cx - 5.2, cy - 11.5);
          bg.lineTo(cx - 0.8, cy - 7);
          bg.moveTo(cx + 3.5, cy - 5);
          bg.lineTo(cx + 5.2, cy - 11.5);
          bg.lineTo(cx + 0.8, cy - 7);
          bg.fill();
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
      return { pumpkinTex, pumpkinGlowTex, batTex };
    }
    const birdTex = (() => {
      const [c, bg] = makeCanvas(192, 48);
      bg.strokeStyle = "#ffffff";
      bg.fillStyle = "#ffffff";
      bg.lineCap = "round";
      bg.lineJoin = "round";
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
    const butterflyTex = (() => {
      const [c, bg] = makeCanvas(256, 64);
      const openK = [1, 0.62, 0.24, 0.68];
      for (let f = 0; f < 4; f++) {
        const cx = f * 64 + 32, cy = 32, ok = openK[f];
        bg.save();
        bg.translate(cx, cy);
        bg.fillStyle = "rgba(255,255,255,0.75)";
        bg.beginPath();
        bg.ellipse(0, 1, 1.8, 8.5, 0, 0, Math.PI * 2);
        bg.fill();
        for (const sd of [-1, 1]) {
          bg.fillStyle = "rgba(255,255,255,0.96)";
          bg.beginPath();
          bg.moveTo(sd * 1.5, -2);
          bg.bezierCurveTo(sd * 11 * ok, -19, sd * 24 * ok, -17, sd * 22 * ok, -1);
          bg.quadraticCurveTo(sd * 12 * ok, 4, sd * 1.5, 2);
          bg.closePath();
          bg.fill();
          bg.fillStyle = "rgba(245,245,255,0.88)";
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
    const seedPuffTex = (() => {
      const [c, pg] = makeCanvas(64, 64);
      const rg = pg.createRadialGradient(32, 24, 1, 32, 24, 22);
      rg.addColorStop(0, "rgba(255,255,248,0.95)");
      rg.addColorStop(0.35, "rgba(255,252,238,0.48)");
      rg.addColorStop(1, "rgba(255,252,238,0)");
      pg.fillStyle = rg;
      pg.fillRect(0, 0, 64, 64);
      pg.strokeStyle = "rgba(255,252,240,0.75)";
      pg.lineCap = "round";
      pg.lineWidth = 1.2;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI + i / 9 * Math.PI;
        pg.beginPath();
        pg.moveTo(32, 25);
        pg.lineTo(32 + Math.cos(a) * 14, 25 + Math.sin(a) * 11 - 2);
        pg.stroke();
      }
      pg.beginPath();
      pg.moveTo(32, 25);
      pg.lineTo(32, 46);
      pg.stroke();
      pg.fillStyle = "#fff9df";
      pg.beginPath();
      pg.arc(32, 46, 2.2, 0, Math.PI * 2);
      pg.fill();
      return uploadAndRelease(c);
    })();
    const milkyWayTex = (() => {
      const MW = 480, MH = 180;
      const [c, mg2] = makeCanvas(MW, MH);
      const r = rng2(7741);
      mg2.filter = "blur(9px)";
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
      mg2.filter = "blur(5px)";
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
      mg2.globalCompositeOperation = "destination-out";
      mg2.filter = "blur(7px)";
      for (let i = 0; i < 16; i++) {
        const u = 0.14 + i / 15 * 0.72;
        const x = 30 + u * (MW - 60) + (r() - 0.5) * 12.5;
        const y = MH * 0.52 + (r() - 0.5) * 7;
        mg2.fillStyle = `rgba(0,0,0,${0.18 + r() * 0.16})`;
        mg2.beginPath();
        mg2.ellipse(x, y, 21 + r() * 22, 5 + r() * 7, (r() - 0.5) * 0.2, 0, Math.PI * 2);
        mg2.fill();
      }
      return uploadAndRelease(c);
    })();
    let rainbowTex = null;
    function getRainbowTex() {
      if (rainbowTex) return rainbowTex;
      const RW = 512, RH = 256;
      const [c, rg] = makeCanvas(RW, RH);
      const cx = RW * 0.5, cy = RH * 1.02;
      const r0 = 165, r1 = 222.5;
      const grad = rg.createRadialGradient(cx, cy, r0, cx, cy, r1);
      grad.addColorStop(0, "rgba(130,115,245,0)");
      grad.addColorStop(0.14, "rgba(138,125,250,0.22)");
      grad.addColorStop(0.3, "rgba(100,190,255,0.26)");
      grad.addColorStop(0.46, "rgba(120,235,165,0.27)");
      grad.addColorStop(0.62, "rgba(255,240,120,0.30)");
      grad.addColorStop(0.78, "rgba(255,175,95,0.28)");
      grad.addColorStop(0.92, "rgba(255,110,105,0.22)");
      grad.addColorStop(1, "rgba(255,110,105,0)");
      rg.fillStyle = grad;
      rg.fillRect(0, 0, RW, RH);
      rg.globalCompositeOperation = "destination-in";
      const fadeY = rg.createLinearGradient(0, RH * 0.35, 0, RH);
      fadeY.addColorStop(0, "rgba(0,0,0,1)");
      fadeY.addColorStop(0.72, "rgba(0,0,0,0.65)");
      fadeY.addColorStop(1, "rgba(0,0,0,0)");
      rg.fillStyle = fadeY;
      rg.fillRect(0, 0, RW, RH);
      rainbowTex = uploadAndRelease(c);
      return rainbowTex;
    }
    const [lanternTex, lanternGlowTex] = (() => {
      const [bc, bg] = makeCanvas(128, 192);
      const [gc, gg] = makeCanvas(128, 192);
      const cx = 64;
      bg.fillStyle = "#5c5e5a";
      bg.beginPath();
      bg.moveTo(cx - 17, 184);
      bg.lineTo(cx + 17, 184);
      bg.lineTo(cx + 13, 166);
      bg.lineTo(cx - 13, 166);
      bg.closePath();
      bg.fill();
      bg.fillStyle = "#7b7d77";
      bg.fillRect(cx - 12, 166, 9, 18);
      bg.fillStyle = "#4e392d";
      bg.fillRect(cx - 5, 76, 10, 92);
      bg.fillStyle = "#6c5140";
      bg.fillRect(cx - 5, 76, 4, 92);
      bg.fillStyle = "#3b2b22";
      bg.fillRect(cx - 18, 72, 36, 7);
      bg.fillStyle = "#2d221c";
      bg.fillRect(cx - 14, 34, 28, 40);
      bg.fillStyle = "rgba(210,224,228,0.42)";
      bg.fillRect(cx - 10, 38, 20, 31);
      bg.fillStyle = "#2d221c";
      bg.fillRect(cx - 1, 38, 2, 31);
      bg.fillRect(cx - 10, 52, 20, 2);
      bg.fillStyle = "#3b2b22";
      bg.beginPath();
      bg.moveTo(cx - 24, 36);
      bg.lineTo(cx, 16);
      bg.lineTo(cx + 24, 36);
      bg.closePath();
      bg.fill();
      bg.fillStyle = "#584134";
      bg.beginPath();
      bg.moveTo(cx - 24, 36);
      bg.lineTo(cx, 16);
      bg.lineTo(cx - 3, 36);
      bg.closePath();
      bg.fill();
      bg.fillStyle = "#3b2b22";
      bg.beginPath();
      bg.arc(cx, 14, 3.2, 0, Math.PI * 2);
      bg.fill();
      const fg = gg.createRadialGradient(cx, 54, 2, cx, 54, 18);
      fg.addColorStop(0, "#fff9db");
      fg.addColorStop(0.55, "#ffc65c");
      fg.addColorStop(1, "#ff8624");
      gg.fillStyle = fg;
      gg.fillRect(cx - 10, 38, 20, 31);
      gg.fillStyle = "#2d221c";
      gg.fillRect(cx - 1, 38, 2, 31);
      gg.fillRect(cx - 10, 52, 20, 2);
      return [uploadAndRelease(bc), uploadAndRelease(gc)];
    })();
    const shadowTex = (() => {
      const [c, sg] = makeCanvas(128, 128);
      const sgrad = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
      sgrad.addColorStop(0, "rgba(30,44,70,0.85)");
      sgrad.addColorStop(0.55, "rgba(46,64,92,0.4)");
      sgrad.addColorStop(1, "rgba(60,80,100,0)");
      sg.fillStyle = sgrad;
      sg.fillRect(0, 0, 128, 128);
      return uploadAndRelease(c);
    })();
    const sunHaloTex = (() => {
      const [c, sug] = makeCanvas(256, 256);
      const s = 256 / (SUNR * 2);
      for (const [rad, a] of [[520, 0.24], [220, 0.45], [80, 0.85]]) {
        const gr = sug.createRadialGradient(128, 128, 0, 128, 128, rad * s);
        gr.addColorStop(0, `rgba(255,244,210,${a})`);
        gr.addColorStop(1, "rgba(255,244,210,0)");
        sug.fillStyle = gr;
        sug.fillRect(0, 0, 256, 256);
      }
      return uploadAndRelease(c);
    })();
    const sunDiskTex = (() => {
      const [c, sug] = makeCanvas(128, 128);
      sug.fillStyle = "#fffdf2";
      sug.beginPath();
      sug.arc(64, 64, 60, 0, Math.PI * 2);
      sug.fill();
      return uploadAndRelease(c);
    })();
    const skyGradTex = createGpuTex(1, 256, true);
    let skyKey = "";
    const css3 = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
    function updateSkyGrad(tod) {
      const key = css3(tod.skyTop) + css3(tod.skyMid) + css3(tod.skyHor);
      if (key === skyKey) return;
      skyKey = key;
      const [c, skg] = makeCanvas(1, 256);
      const gr = skg.createLinearGradient(0, 0, 0, 256);
      const hf = HOR / (HOR + 40);
      gr.addColorStop(0, css3(tod.skyTop));
      gr.addColorStop(hf * 0.62, css3(tod.skyMid));
      gr.addColorStop(hf, css3(tod.skyHor));
      gr.addColorStop(1, css3(tod.skyHor));
      skg.fillStyle = gr;
      skg.fillRect(0, 0, 1, 256);
      refresh(c, skyGradTex);
      releaseCanvas(c);
    }
    const moonTex = createGpuTex(MR * 2 + 4, MR * 2 + 4, true);
    const maria = [];
    const craters = [];
    {
      const r = rng2(77);
      for (let i = 0; i < 14; i++) maria.push([(r() * 1.35 - 0.72) * MR, (r() * 1.35 - 0.65) * MR, (0.12 + r() * 0.25) * MR, 0.08 + r() * 0.13]);
      for (let i = 0; i < 24; i++) craters.push([(r() * 1.5 - 0.75) * MR, (r() * 1.5 - 0.75) * MR, (0.03 + r() * 0.08) * MR, 0.06 + r() * 0.09]);
    }
    let moonDrawn = -1;
    function updateMoon(phase) {
      if (moonDrawn >= 0 && Math.abs(phase - moonDrawn) < 2e-3) return;
      moonDrawn = phase;
      const S2 = MR * 2 + 4;
      const [moonCanvas, mog] = makeCanvas(S2, S2);
      const img = mog.createImageData(S2, S2), D = img.data;
      const th = 2 * Math.PI * phase, sx = isSouth() ? -1 : 1;
      const Lx = Math.sin(th) * sx, Lz = -Math.cos(th);
      for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) {
        const dx = x + 0.5 - S2 / 2, dy = y + 0.5 - S2 / 2, rr = Math.hypot(dx, dy);
        const edge = clamp4(MR + 0.5 - rr);
        if (edge <= 0) continue;
        const nx = dx / MR, ny = dy / MR, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        let alb = 1;
        for (const m of maria) {
          const q = Math.hypot(dx - m[0], dy - m[1]) / m[2];
          if (q < 1) alb -= m[3] * (1 - q * q);
        }
        for (const c of craters) {
          const q = Math.hypot(dx - c[0], dy - c[1]) / c[2];
          if (q < 1.2) alb += q < 0.75 ? -c[3] * 0.65 * (1 - q / 0.75) : c[3] * 0.55 * (1 - Math.abs(q - 0.95) / 0.25);
        }
        alb -= 0.045 * Math.sin(dx * 0.24 + dy * 0.15) * Math.sin(dy * 0.28 - dx * 0.11);
        alb = clamp4(alb, 0.64, 1.08);
        const lit = sstep4(-0.1, 0.12, nx * Lx + nz * Lz + (alb - 0.92) * 0.14);
        const rim = 0.92 + 0.1 * nz + 0.08 * Math.pow(1 - nz, 1.6);
        const sh = clamp4(rim * alb, 0.64, 1.05);
        const o = (y * S2 + x) * 4;
        D[o] = 255 * clamp4(lit * sh * 1 + (1 - lit) * 0.44 * alb);
        D[o + 1] = 255 * clamp4(lit * sh * 0.985 + (1 - lit) * 0.56 * alb);
        D[o + 2] = 255 * clamp4(lit * sh * 0.935 + (1 - lit) * 0.78 * alb);
        D[o + 3] = 255 * edge * (lit + (1 - lit) * 0.24);
      }
      mog.putImageData(img, 0, 0);
      refresh(moonCanvas, moonTex);
      releaseCanvas(moonCanvas);
    }
    const streakTex = (() => {
      const [c, stg] = makeCanvas(256, 16);
      const gx = stg.createLinearGradient(0, 0, 256, 0);
      gx.addColorStop(0, "rgba(255,255,255,0)");
      gx.addColorStop(0.75, "rgba(255,255,255,0.55)");
      gx.addColorStop(0.97, "rgba(255,255,255,1)");
      gx.addColorStop(1, "rgba(255,255,255,0)");
      stg.fillStyle = gx;
      stg.fillRect(0, 0, 256, 16);
      stg.globalCompositeOperation = "destination-in";
      const gy = stg.createLinearGradient(0, 0, 0, 16);
      gy.addColorStop(0, "rgba(255,255,255,0)");
      gy.addColorStop(0.5, "rgba(255,255,255,1)");
      gy.addColorStop(1, "rgba(255,255,255,0)");
      stg.fillStyle = gy;
      stg.fillRect(0, 0, 256, 16);
      return uploadAndRelease(c);
    })();
    const STAR_CX = W * 0.5, STAR_CY = HOR + 2200;
    const STAR_COUNT = 3600 + 240 + 1600;
    const starsBuf = new Float32Array(STAR_COUNT * 8);
    {
      const r = rng2(9091), R0 = 2200, R1 = 3080;
      let si = 0;
      const pushStar = (a, rad, m, cr, cg, cb, tw, ph, faint) => {
        const o = si * 8;
        starsBuf[o] = a;
        starsBuf[o + 1] = rad;
        starsBuf[o + 2] = faint ? -m : m;
        starsBuf[o + 3] = cr;
        starsBuf[o + 4] = cg;
        starsBuf[o + 5] = cb;
        starsBuf[o + 6] = tw;
        starsBuf[o + 7] = ph;
        si++;
      };
      for (let i = 0; i < 3600; i++) {
        const k = r(), m = Math.pow(r(), 2.2), ct = r();
        const cr = ct < 0.22 ? 0.76 : 1, cg = ct < 0.22 ? 0.87 : ct < 0.36 ? 0.9 : 0.99, cb = ct < 0.22 ? 1 : ct < 0.36 ? 0.74 : 0.96;
        pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.7 + r() * 2.4, r() * 6.28, false);
      }
      for (let i = 0; i < 240; i++) {
        const k = r(), m = 0.58 + 0.42 * r(), ct = r();
        const cr = ct < 0.28 ? 0.8 : 1, cg = ct < 0.28 ? 0.9 : ct < 0.45 ? 0.92 : 0.99, cb = ct < 0.28 ? 1 : ct < 0.45 ? 0.78 : 0.96;
        pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.9 + r() * 2.2, r() * 6.28, false);
      }
      for (let i = 0; i < 1600; i++) {
        const k = r(), m = 0.1 + r() * 0.35, ct = r();
        const cr = ct < 0.28 ? 0.78 : 0.98, cg = ct < 0.28 ? 0.87 : 0.99, cb = 1;
        pushStar(r() * Math.PI * 2, Math.sqrt(R0 * R0 + (R1 * R1 - R0 * R0) * k), m, cr, cg, cb, 0.5 + r() * 1.6, r() * 6.28, true);
      }
    }
    function makeFogTex(seed) {
      const FW = 512, FH = 128;
      const [c, g] = makeCanvas(FW, FH);
      const r = rng2(seed);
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
          gr.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = gr;
          g.fillRect(-rx, -rx, rx * 2, rx * 2);
          g.restore();
        }
      }
      g.globalCompositeOperation = "destination-in";
      const vg = g.createLinearGradient(0, 0, 0, FH);
      vg.addColorStop(0, "rgba(255,255,255,0)");
      vg.addColorStop(0.26, "rgba(255,255,255,0.88)");
      vg.addColorStop(0.62, "rgba(255,255,255,1)");
      vg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = vg;
      g.fillRect(0, 0, FW, FH);
      return uploadAndRelease(c);
    }
    const fogTexA = makeFogTex(6101);
    const fogTexB = makeFogTex(6203);
    const overcastTex = (() => {
      const OW = 512, OH = 160;
      const [c, g] = makeCanvas(OW, OH);
      const r = rng2(7109);
      const topG = g.createLinearGradient(0, 0, 0, OH);
      topG.addColorStop(0, "rgba(210,218,230,0.92)");
      topG.addColorStop(0.62, "rgba(176,186,200,0.78)");
      topG.addColorStop(1, "rgba(150,162,178,0)");
      g.fillStyle = topG;
      g.fillRect(0, 0, OW, OH);
      for (let i = 0; i < 46; i++) {
        const x = r() * OW, y = OH * (0.1 + r() * 0.65), rx = 50 + r() * 90, ry = 18 + r() * 29;
        const dark = r() < 0.55;
        const col = dark ? "88,98,118" : "228,234,244";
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
      g.globalCompositeOperation = "destination-in";
      const vg = g.createLinearGradient(0, 0, 0, OH);
      vg.addColorStop(0, "rgba(255,255,255,1)");
      vg.addColorStop(0.68, "rgba(255,255,255,0.9)");
      vg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = vg;
      g.fillRect(0, 0, OW, OH);
      return uploadAndRelease(c);
    })();
    const rainTex = (() => {
      const [c, g] = makeCanvas(12, 128);
      const gy = g.createLinearGradient(0, 0, 0, 128);
      gy.addColorStop(0, "rgba(255,255,255,0)");
      gy.addColorStop(0.55, "rgba(255,255,255,0.48)");
      gy.addColorStop(0.92, "rgba(255,255,255,1)");
      gy.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gy;
      g.fillRect(0, 0, 12, 128);
      g.globalCompositeOperation = "destination-in";
      const gx = g.createLinearGradient(0, 0, 12, 0);
      gx.addColorStop(0, "rgba(255,255,255,0)");
      gx.addColorStop(0.5, "rgba(255,255,255,1)");
      gx.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gx;
      g.fillRect(0, 0, 12, 128);
      return uploadAndRelease(c);
    })();
    const splashTex = (() => {
      const [c, g] = makeCanvas(48, 24);
      g.strokeStyle = "rgba(235,244,255,0.85)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(24, 17, 15, 4.2, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "rgba(245,250,255,0.9)";
      for (const [dx, dy, r] of [[-7, 9, 1.4], [0, 6, 1.5], [8, 10, 1.3], [-12, 13, 1.1], [13, 13, 1.1]]) {
        g.beginPath();
        g.arc(24 + dx, dy, r, 0, Math.PI * 2);
        g.fill();
      }
      return uploadAndRelease(c);
    })();
    const snowTex = (() => {
      const [c, g] = makeCanvas(32, 32);
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.45, "rgba(255,255,255,0.88)");
      gr.addColorStop(0.8, "rgba(255,255,255,0.22)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 32);
      return uploadAndRelease(c);
    })();
    let boltTex = null;
    let lastBoltSeed = -999999;
    function getBoltTex(seed) {
      if (!boltTex) boltTex = createGpuTex(512, 720, true);
      if (seed === lastBoltSeed) return boltTex;
      lastBoltSeed = seed;
      const [boltCanvas, blg] = makeCanvas(512, 720);
      const r = rng2(Math.abs(seed * 7919) + 17);
      const segs = [];
      const build = (x0, y0, x1, y1, disp, depth, w) => {
        if (depth === 0) {
          segs.push({ x0, y0, x1, y1, w });
          return;
        }
        const mx = (x0 + x1) * 0.5 + (r() - 0.5) * disp;
        const my = (y0 + y1) * 0.5 + (r() - 0.5) * disp * 0.28;
        build(x0, y0, mx, my, disp * 0.56, depth - 1, w);
        build(mx, my, x1, y1, disp * 0.56, depth - 1, w * 0.94);
      };
      const endX = 256 + (r() - 0.5) * 140;
      build(256, 0, endX, 675, 118, 5, 3);
      const forks = 3 + (r() * 3 | 0);
      for (let f = 0; f < forks; f++) {
        const idx2 = Math.floor(segs.length * (0.14 + 0.52 * r()));
        const p = segs[idx2];
        if (!p) continue;
        const side = r() < 0.5 ? -1 : 1;
        const fx = p.x0 + side * (55 + r() * 110);
        const fy = Math.min(705, p.y0 + 110 + r() * 190);
        build(p.x0, p.y0, fx, fy, 46, 3, 1.5);
      }
      const strokeAll = (col, wMul, blurPx) => {
        blg.save();
        blg.lineCap = "round";
        blg.lineJoin = "round";
        blg.strokeStyle = col;
        blg.filter = blurPx > 0 ? `blur(${blurPx}px)` : "none";
        for (const s of segs) {
          blg.lineWidth = Math.max(0.7, s.w * wMul);
          blg.beginPath();
          blg.moveTo(s.x0, s.y0);
          blg.lineTo(s.x1, s.y1);
          blg.stroke();
        }
        blg.restore();
      };
      strokeAll("rgba(135,165,255,0.55)", 5.5, 9);
      strokeAll("rgba(195,228,255,0.85)", 2.4, 3);
      strokeAll("rgba(255,255,255,1)", 1, 0);
      refresh(boltCanvas, boltTex);
      releaseCanvas(boltCanvas);
      return boltTex;
    }
    const rainDrops = [];
    {
      const r = rng2(8201);
      for (let i = 0; i < 960; i++) {
        const dep = i < 340 ? 0 : i < 720 ? 1 : 2;
        const vy = dep === 0 ? 1150 + r() * 350 : dep === 1 ? 1450 + r() * 400 : 1750 + r() * 450;
        const len = dep === 0 ? 46 + r() * 28 : dep === 1 ? 68 + r() * 37 : 95 + r() * 50;
        const w = dep === 0 ? 1.6 + r() * 0.6 : dep === 1 ? 2 + r() * 0.8 : 2.6 + r() * 1;
        const a = dep === 0 ? 0.14 + r() * 0.1 : dep === 1 ? 0.22 + r() * 0.12 : 0.28 + r() * 0.16;
        rainDrops.push({ x: r() * (W + 600) - 300, y: r() * (H + 200), vy, len, w, a, dep });
      }
    }
    const splashes = [];
    {
      const r = rng2(8307);
      for (let i = 0; i < 90; i++) {
        const y = HOR + 28 + Math.pow(r(), 1.15) * (H - HOR - 46);
        splashes.push({ x: r() * (W + PAN * 1.1), y, ph: r(), per: 0.48 + r() * 0.42, s: 0.75 + r() * 0.55 });
      }
    }
    const snowFlakes = [];
    {
      const r = rng2(8409);
      for (let i = 0; i < 680; i++) {
        const dep = i < 240 ? 0 : i < 510 ? 1 : 2;
        const vy = dep === 0 ? 46 + r() * 24 : dep === 1 ? 66 + r() * 32 : 88 + r() * 38;
        const vx = dep === 0 ? 18 + r() * 18 : dep === 1 ? 28 + r() * 26 : 38 + r() * 32;
        const sz = dep === 0 ? 3.5 + r() * 2.5 : dep === 1 ? 5.5 + r() * 3.5 : 8.5 + r() * 5.5;
        const a = dep === 0 ? 0.36 + r() * 0.24 : dep === 1 ? 0.55 + r() * 0.3 : 0.65 + r() * 0.3;
        snowFlakes.push({ x: r() * (W + 120) - 60, y: r() * (H + 80) - 40, vy, vx, sz, f1: 0.7 + r() * 1.4, amp: 14 + r() * 26, ph: r() * 6.28, a, dep });
      }
    }
    const bats = [];
    {
      const r = rng2(1031);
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
          fph: r() * 4
        });
      }
    }
    const butterflies = [];
    {
      const r = rng2(4721);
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
          fg
        });
      }
    }
    const dandelionSeeds = [];
    {
      const r = rng2(5381);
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
          sz: (8 + r() * 7) * (0.65 + 0.55 * clamp4((y - HOR) / (H - HOR))),
          par: parY(y)
        });
      }
    }
    const flies = [];
    {
      const r = rng2(3131);
      for (let i = 0; i < 48; i++) {
        const y = HOR - 20 + Math.pow(r(), 1.25) * (H - 70 - HOR);
        flies.push({
          x: r() * (W + PAN * 0.8),
          y,
          f1: 0.6 + r() * 0.8,
          f2: 0.6 + r() * 0.9,
          p1: r() * 6.28,
          p2: r() * 6.28,
          p3: r() * 6.28,
          per: 2.6 + r() * 3.4,
          bph: r(),
          s: 0.85 + r() * 0.4
        });
      }
    }
    const SEG = 7;
    const tpl = new Float32Array((SEG + 1) * 2 * 2);
    for (let r = 0; r <= SEG; r++) {
      const p = r / SEG;
      tpl[r * 2 * 2] = p;
      tpl[r * 2 * 2 + 1] = -1;
      tpl[(r * 2 + 1) * 2] = p;
      tpl[(r * 2 + 1) * 2 + 1] = 1;
    }
    const idx = [];
    for (let r = 0; r < SEG; r++) {
      const a = r * 2, b = r * 2 + 1, c = (r + 1) * 2, d = (r + 1) * 2 + 1;
      idx.push(a, c, b, b, c, d);
    }
    const tplBuf = trackCoreBuf(device.createBuffer({ size: tpl.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }), tpl.byteLength);
    device.queue.writeBuffer(tplBuf, 0, tpl);
    const idxBuf = trackCoreBuf(device.createBuffer({ size: idx.length * 2, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST }), idx.length * 2);
    device.queue.writeBuffer(idxBuf, 0, new Uint16Array(idx));
    const sceneTex = trackCoreTex(device.createTexture({ size: [W, H], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), W, H);
    const sceneView = sceneTex.createView();
    const BW = Math.max(1, W >> 2), BH = Math.max(1, H >> 2);
    const bloomA = trackCoreTex(device.createTexture({ size: [BW, BH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), BW, BH);
    const bloomB = trackCoreTex(device.createTexture({ size: [BW, BH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), BW, BH);
    const bloomAView = bloomA.createView(), bloomBView = bloomB.createView();
    const DW = Math.max(1, W >> 1), DH = Math.max(1, Math.ceil((H >> 1) * 0.2));
    const dofTemp = trackCoreTex(device.createTexture({ size: [DW, DH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), DW, DH);
    const dofTex = trackCoreTex(device.createTexture({ size: [DW, DH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }), DW, DH);
    const dofTempView = dofTemp.createView(), dofView = dofTex.createView();
    const brightBG = device.createBindGroup({ layout: bglPostTex1, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: sceneView }
    ] });
    const blurHBG = device.createBindGroup({ layout: bglPostTex1, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: bloomAView }
    ] });
    const blurVBG = device.createBindGroup({ layout: bglPostTex1, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: bloomBView }
    ] });
    const dofHBG = device.createBindGroup({ layout: bglPostTex1, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: sceneView }
    ] });
    const dofVBG = device.createBindGroup({ layout: bglPostTex1, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: dofTempView }
    ] });
    const finalBG = device.createBindGroup({ layout: bglFinalTex, entries: [
      { binding: 0, resource: sampler },
      { binding: 1, resource: sceneView },
      { binding: 2, resource: bloomAView },
      { binding: 3, resource: dofView }
    ] });
    return {
      device,
      ctx,
      format,
      sampler,
      bglTex,
      spriteAlpha,
      spriteAdd,
      grassPipe,
      brightPipe,
      blurHPipe,
      blurVPipe,
      dofHPipe,
      dofVPipe,
      finalPipe,
      globalsBuf,
      globalsBG,
      tplBuf,
      idxBuf,
      idxLen: idx.length,
      sceneView,
      bloomAView,
      bloomBView,
      dofTempView,
      dofView,
      BW,
      BH,
      DW,
      DH,
      brightBG,
      blurHBG,
      blurVBG,
      dofHBG,
      dofVBG,
      finalBG,
      leafTex,
      flowerTex,
      flowerCenterTex,
      seedTex,
      moteTex,
      starPointTex,
      starGlintTex,
      moonHaloTex,
      buildChristmasTextures,
      buildHalloweenTextures,
      birdTex,
      butterflyTex,
      seedPuffTex,
      milkyWayTex,
      getRainbowTex,
      lanternTex,
      lanternGlowTex,
      shadowTex,
      sunHaloTex,
      sunDiskTex,
      skyGradTex,
      updateSkyGrad,
      moonTex,
      updateMoon,
      streakTex,
      starsBuf,
      STAR_COUNT,
      STAR_CX,
      STAR_CY,
      fogTexA,
      fogTexB,
      overcastTex,
      rainTex,
      splashTex,
      snowTex,
      getBoltTex,
      rainDrops,
      splashes,
      snowFlakes,
      bats,
      butterflies,
      dandelionSeeds,
      flies,
      coreTextures,
      coreBuffers,
      getStats: () => ({ coreTexBytes, coreBufBytes })
    };
  }
  async function createRenderer(canvas2, Scene, existingCore) {
    const core = existingCore ?? await initGpuCore(canvas2);
    const {
      device,
      ctx,
      sampler,
      bglTex,
      spriteAlpha,
      spriteAdd,
      grassPipe,
      brightPipe,
      blurHPipe,
      blurVPipe,
      dofHPipe,
      dofVPipe,
      finalPipe,
      globalsBuf,
      globalsBG,
      tplBuf,
      idxBuf,
      idxLen,
      sceneView,
      bloomAView,
      bloomBView,
      dofTempView,
      dofView,
      BW,
      BH,
      DW,
      DH,
      brightBG,
      blurHBG,
      blurVBG,
      dofHBG,
      dofVBG,
      finalBG,
      leafTex,
      flowerTex,
      flowerCenterTex,
      seedTex,
      moteTex,
      starPointTex,
      starGlintTex,
      moonHaloTex,
      buildChristmasTextures,
      buildHalloweenTextures,
      birdTex,
      butterflyTex,
      seedPuffTex,
      milkyWayTex,
      getRainbowTex,
      lanternTex,
      lanternGlowTex,
      shadowTex,
      sunHaloTex,
      sunDiskTex,
      skyGradTex,
      updateSkyGrad,
      moonTex,
      updateMoon,
      streakTex,
      starsBuf,
      STAR_COUNT,
      STAR_CX,
      STAR_CY,
      fogTexA,
      fogTexB,
      overcastTex,
      rainTex,
      splashTex,
      snowTex,
      getBoltTex,
      rainDrops,
      splashes,
      snowFlakes,
      bats,
      butterflies,
      dandelionSeeds,
      flies,
      coreTextures,
      coreBuffers,
      getStats
    } = core;
    const sceneTextures = [];
    const sceneBuffers = [];
    let sceneTexBytes = 0;
    let sceneBufBytes = 0;
    let atlasPageCount = 0;
    let atlasBytes = 0;
    function uploadSceneCanvas(c, release = true) {
      const w = Math.max(1, c.width), h = Math.max(1, c.height);
      const tex = device.createTexture({ size: [w, h], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      sceneTextures.push(tex);
      sceneTexBytes += w * h * 4;
      device.queue.copyExternalImageToTexture({ source: c }, { texture: tex }, [w, h]);
      if (release) releaseCanvas(c);
      const view = tex.createView();
      const bg = device.createBindGroup({ layout: bglTex, entries: [{ binding: 0, resource: sampler }, { binding: 1, resource: view }] });
      return { tex, view, bg, w, h };
    }
    function makeCanvas(w, h) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.ceil(w));
      c.height = Math.max(1, Math.ceil(h));
      return [c, c.getContext("2d")];
    }
    const season = Scene.season;
    const pumpkins = Scene.pumpkins ?? [];
    const halloweenTex = season === "halloween" ? buildHalloweenTextures((c) => uploadSceneCanvas(c, true)) : null;
    const christmasTex = season === "christmas" ? buildChristmasTextures((c) => uploadSceneCanvas(c, true)) : null;
    const skyBareW = Scene.skyBareW ?? Scene.skyBare.width;
    const skyBareH = Scene.skyBareH ?? Scene.skyBare.height;
    const cloudsW = Scene.cloudsW ?? Scene.clouds.width;
    const cloudsH = Scene.cloudsH ?? Scene.clouds.height;
    const cirrusW = Scene.cirrusW ?? Scene.cirrus?.width ?? W;
    const cirrusH = Scene.cirrusH ?? Scene.cirrus?.height ?? HOR;
    const hillsY = Scene.hillsY ?? 0;
    const ridgeY = Scene.ridgeY ?? 0;
    const ridgeBackY = Scene.ridgeBackY ?? 0;
    const groundY = Scene.groundY ?? 0;
    const raysW = Scene.raysW ?? Scene.rays[0].width;
    const raysH = Scene.raysH ?? Scene.rays[0].height;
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
    const lookSlots = [
      { bright: 1, sat: 1, hz: 0, hzCol: [0, 0, 0] }
    ];
    const lookKeyMap = /* @__PURE__ */ new Map();
    function registerLook(T) {
      if (!T.look) return 0;
      const l = T.look;
      const key = `${l.bright}|${l.sat}|${l.hz}|${l.hzCol[0]},${l.hzCol[1]},${l.hzCol[2]}`;
      let slot = lookKeyMap.get(key);
      if (slot === void 0) {
        slot = lookSlots.length < 5 ? lookSlots.length : 0;
        if (slot > 0) {
          lookSlots.push(l);
          lookKeyMap.set(key, slot);
        }
      }
      return slot;
    }
    const extraRaw = /* @__PURE__ */ new Map();
    const packSet = /* @__PURE__ */ new Set();
    const packList = [];
    const addPack = (c) => {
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
            extraRaw.set(T, { c: cropped.c, ax: ax - cropped.dx, ay: ay - cropped.dy });
            addPack(cropped.c);
          }
        }
      }
    }
    const regionMap = /* @__PURE__ */ new Map();
    {
      const ATLAS_MAX = 2048, PAD = 2;
      const packable = [];
      for (const c of packList) {
        if (c.width > ATLAS_MAX - PAD * 2 || c.height > ATLAS_MAX - PAD * 2) {
          const tex = uploadSceneCanvas(c, true);
          regionMap.set(c, { tex, u0: 0, v0: 0, su: 1, sv: 1, w: tex.w, h: tex.h });
        } else {
          packable.push(c);
        }
      }
      packable.sort((a, b) => b.height - a.height || b.width - a.width);
      const pages = [];
      for (const c of packable) {
        const w = c.width, h = c.height;
        let placed = false;
        for (const page of pages) {
          for (const sh of page.shelves) {
            if (sh.h >= h && sh.x + w + PAD <= ATLAS_MAX) {
              page.items.push({ c, x: sh.x, y: sh.y, w, h });
              sh.x += w + PAD;
              if (sh.x > page.usedW) page.usedW = sh.x;
              placed = true;
              break;
            }
          }
          if (placed) break;
          const ny = page.usedH;
          if (ny + h + PAD <= ATLAS_MAX) {
            const sh = { y: ny, h, x: PAD + w + PAD };
            page.shelves.push(sh);
            page.items.push({ c, x: PAD, y: ny, w, h });
            if (sh.x > page.usedW) page.usedW = sh.x;
            page.usedH = ny + h + PAD;
            placed = true;
            break;
          }
        }
        if (!placed) {
          const sh = { y: PAD, h, x: PAD + w + PAD };
          pages.push({
            shelves: [sh],
            items: [{ c, x: PAD, y: PAD, w, h }],
            usedW: sh.x,
            usedH: PAD + h + PAD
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
          const tex = device.createTexture({ size: [pageW, pageH], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
          sceneTextures.push(tex);
          const bytes = pageW * pageH * 4;
          sceneTexBytes += bytes;
          atlasBytes += bytes;
          atlasPageCount++;
          const view = tex.createView();
          const bg = device.createBindGroup({ layout: bglTex, entries: [{ binding: 0, resource: sampler }, { binding: 1, resource: view }] });
          const texObj = { tex, view, bg, w: pageW, h: pageH };
          for (const it of vp.items) {
            sg.drawImage(it.c, it.x, it.y);
            regionMap.set(it.c, {
              tex: texObj,
              u0: it.x / pageW,
              v0: it.y / pageH,
              su: it.w / pageW,
              sv: it.h / pageH,
              w: it.w,
              h: it.h
            });
            releaseCanvas(it.c);
          }
          device.queue.copyExternalImageToTexture({ source: scratchCanvas }, { texture: tex }, [pageW, pageH]);
        }
        releaseCanvas(scratchCanvas);
      }
    }
    const treeMap = /* @__PURE__ */ new Map();
    const pieceMap = /* @__PURE__ */ new Map();
    const convertLayer = (L) => L.trees.map((T) => {
      const pieces = T.flat ? [] : T.pieces.map((P) => {
        const gp = {
          kind: P.kind,
          reg: regionMap.get(P.c),
          pad: P.pad,
          x: P.x,
          y: P.y,
          px: P.px,
          py: P.py,
          ph: P.ph,
          rim: P.rim,
          cells: P.cells,
          rows: P.rows,
          cols: P.cols
        };
        pieceMap.set(P, gp);
        return gp;
      });
      const exRaw = extraRaw.get(T);
      const gt = {
        cls: T.cls,
        x: T.x,
        base: T.base,
        par: T.par,
        s: T.s,
        sc: T.sc,
        m: T.m,
        top: T.top,
        ccx: T.ccx,
        ccy: T.ccy,
        cr: T.cr,
        ry: T.ry,
        ph: T.ph,
        lean: T.lean,
        amp: T.amp,
        rows: T.rows,
        cols: T.cols,
        strips: T.strips,
        lookIdx: registerLook(T),
        flatReg: T.flat ? regionMap.get(T.flat) : void 0,
        flatOx: T.flatOx ?? 0,
        flatOy: T.flatOy ?? 0,
        flatPad: T.flatPad ?? (T.flat ? (T.flat.width - 720 * T.s) / 2 : 0),
        pieces,
        extra: exRaw ? { reg: regionMap.get(exRaw.c), ax: exRaw.ax, ay: exRaw.ay } : void 0
      };
      treeMap.set(T, gt);
      return gt;
    });
    const L4Trees = convertLayer(Scene.L4);
    const MDTrees = convertLayer(Scene.MD);
    const L23Trees = convertLayer(Scene.L23);
    const L2Trees = convertLayer(Scene.L2);
    const L1Trees = convertLayer(Scene.L1);
    for (const L of Scene.christmasLights ?? []) {
      const gt = treeMap.get(L.T);
      if (!gt) continue;
      (gt.lights ??= []).push({ u: L.u, v: L.v, piece: L.piece ? pieceMap.get(L.piece) : void 0, col: L.col, s: L.s, ph: L.ph, freq: L.freq });
    }
    for (const S2 of Scene.christmasStars ?? []) {
      const gt = treeMap.get(S2.T);
      if (!gt) continue;
      (gt.stars ??= []).push({ u: S2.u, v: S2.v, piece: S2.piece ? pieceMap.get(S2.piece) : void 0, s: S2.s, ph: S2.ph });
    }
    const gpuLeaves = (Scene.leaves ?? []).map((L) => {
      const col = parseColor(L.col);
      return {
        T: treeMap.get(L.T),
        u: L.u,
        v: L.v,
        tr: L.tr,
        r: col[0],
        g: col[1],
        b: col[2],
        s: L.s,
        fr: L.fr,
        ph: L.ph,
        vx: L.vx,
        vy: L.vy
      };
    });
    function buildGrass(B2) {
      const byteSize = Math.max(16, B2.length * 52);
      const bufData = new ArrayBuffer(byteSize);
      const F2 = new Float32Array(bufData);
      const U = new Uint8Array(bufData);
      for (let i = 0; i < B2.length; i++) {
        const b = B2[i], o = i * 13, bo = i * 52 + 40;
        const c0 = b.c0Rgb ?? parseColor(b.c0), c1 = b.c1Rgb ?? parseColor(b.c1);
        F2[o] = b.x;
        F2[o + 1] = b.y;
        F2[o + 2] = b.h;
        F2[o + 3] = b.w;
        F2[o + 4] = b.lean;
        F2[o + 5] = b.flex;
        F2[o + 6] = b.kind;
        F2[o + 7] = b.ph;
        F2[o + 8] = b.par;
        F2[o + 9] = 0;
        U[bo] = clamp4(Math.round(c0[0] * 255), 0, 255);
        U[bo + 1] = clamp4(Math.round(c0[1] * 255), 0, 255);
        U[bo + 2] = clamp4(Math.round(c0[2] * 255), 0, 255);
        U[bo + 3] = 255;
        U[bo + 4] = clamp4(Math.round(c1[0] * 255), 0, 255);
        U[bo + 5] = clamp4(Math.round(c1[1] * 255), 0, 255);
        U[bo + 6] = clamp4(Math.round(c1[2] * 255), 0, 255);
        U[bo + 7] = 255;
        U[bo + 8] = clamp4(Math.round(b.t1[0]), 0, 255);
        U[bo + 9] = clamp4(Math.round(b.t1[1]), 0, 255);
        U[bo + 10] = clamp4(Math.round(b.t1[2]), 0, 255);
        U[bo + 11] = 255;
      }
      const buf = device.createBuffer({ size: byteSize, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      sceneBuffers.push(buf);
      sceneBufBytes += byteSize;
      device.queue.writeBuffer(buf, 0, bufData);
      return { buf, count: B2.length };
    }
    const G = {
      back: buildGrass(Scene.back),
      tuftA: buildGrass(Scene.tuftA),
      tuftB: buildGrass(Scene.tuftB),
      tuftC: buildGrass(Scene.tuftC),
      mid: buildGrass(Scene.mid),
      midFront: buildGrass(Scene.midFront),
      frontA: buildGrass(Scene.frontA),
      frontB: buildGrass(Scene.frontB),
      fg: buildGrass(Scene.fg)
    };
    const flowersOf = (arr) => {
      const out = [];
      for (const b of arr) {
        if (b.kind < 2) continue;
        const def = b.headRgb ? [b.headRgb[0], b.headRgb[1], b.headRgb[2], 1] : parseColor(b.head);
        out.push({
          x: b.x,
          y: b.y,
          h: b.h,
          w: b.w,
          lean: b.lean,
          flex: b.flex,
          ph: b.ph,
          par: b.par,
          kind: b.kind,
          col: def.slice(),
          defaultCol: def,
          centerCol: [0.878, 0.541, 0.173, 1],
          fr: b.fr ?? 0,
          hz: b.hz ?? 0,
          hzc: b.hzc ?? [207 / 255, 227 / 255, 230 / 255],
          rawHead: b.rawHead
        });
      }
      return out;
    };
    const FL = {
      back: flowersOf(Scene.back),
      tuftA: flowersOf(Scene.tuftA),
      tuftB: flowersOf(Scene.tuftB),
      tuftC: flowersOf(Scene.tuftC),
      mid: flowersOf(Scene.mid),
      midFront: flowersOf(Scene.midFront),
      frontA: flowersOf(Scene.frontA),
      frontB: flowersOf(Scene.frontB),
      fg: flowersOf(Scene.fg)
    };
    Scene.back = Scene.tuftA = Scene.tuftB = Scene.tuftC = Scene.mid = Scene.midFront = Scene.frontA = Scene.frontB = Scene.fg = [];
    Scene.L4 = Scene.MD = Scene.L23 = Scene.L2 = Scene.L1 = { trees: [] };
    Scene.leaves = [];
    Scene.christmasLights = [];
    Scene.christmasStars = [];
    Scene.pumpkins = [];
    Scene = null;
    function computeCenterColor(petal, hz, hzc) {
      const base2 = [0.878, 0.541, 0.173];
      const dr = petal[0] - base2[0], dg = petal[1] - base2[1], db = petal[2] - base2[2];
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      const close = clamp4(1 - dist / 0.42, 0, 1);
      const dark = [0.45, 0.21, 0.05];
      const harm = [
        base2[0] * (0.72 + 0.28 * petal[0]),
        base2[1] * (0.72 + 0.28 * petal[1]),
        base2[2] * (0.72 + 0.28 * petal[2])
      ];
      const r = harm[0] + (dark[0] - harm[0]) * close;
      const g = harm[1] + (dark[1] - harm[1]) * close;
      const b = harm[2] + (dark[2] - harm[2]) * close;
      return [r + (hzc[0] - r) * hz, g + (hzc[1] - g) * hz, b + (hzc[2] - b) * hz, 1];
    }
    let curFlowerMode = "auto";
    function applyFlowerColors(cfg) {
      curFlowerMode = cfg.mode;
      const palette = resolveFlowerPalette(cfg);
      for (const list of Object.values(FL)) {
        for (const f of list) {
          if (f.kind !== 3) continue;
          if (!palette || palette.length === 0) {
            f.col = f.defaultCol.slice();
            const raw = f.rawHead ?? [f.defaultCol[0], f.defaultCol[1], f.defaultCol[2]];
            f.centerCol = computeCenterColor(raw, f.hz, f.hzc);
          } else {
            const idx = palette.length === 1 ? 0 : palette.length === 2 ? f.fr < 0.6 ? 0 : 1 : Math.min(palette.length - 1, Math.floor(f.fr * palette.length));
            const c = palette[idx];
            const hz = f.hz, hzc = f.hzc;
            f.col = [c[0] + (hzc[0] - c[0]) * hz, c[1] + (hzc[1] - c[1]) * hz, c[2] + (hzc[2] - c[2]) * hz, 1];
            f.centerCol = computeCenterColor(c, hz, hzc);
          }
        }
      }
    }
    applyFlowerColors({ mode: "auto", color1: [0.957, 0.784, 0.29], color2: [0.965, 0.953, 0.918], color3: [0.945, 0.541, 0.69] });
    let instBufCap = 4096;
    let instBuf = device.createBuffer({ size: instBufCap * 64, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    const globalsData = new Float32Array(80);
    for (let li = 0; li < lookSlots.length; li++) {
      const lk = lookSlots[li];
      const po = 40 + li * 4, co = 60 + li * 4;
      globalsData[po] = lk.bright;
      globalsData[po + 1] = lk.sat;
      globalsData[po + 2] = lk.hz;
      globalsData[po + 3] = 0;
      globalsData[co] = lk.hzCol[0];
      globalsData[co + 1] = lk.hzCol[1];
      globalsData[co + 2] = lk.hzCol[2];
      globalsData[co + 3] = 0;
    }
    const Q3 = new URLSearchParams(location.search);
    let bloomF = Q3.has("bloom") ? parseFloat(Q3.get("bloom")) : 0.14;
    const glowF = Q3.has("glow") ? parseFloat(Q3.get("glow")) : 0.3;
    const rayF = Q3.has("rays") ? parseFloat(Q3.get("rays")) : 0.5;
    const rawF = Q3.get("post") === "0" ? 1 : 0;
    const ripF = Q3.get("rip") === "0" ? 0 : 1;
    const forceSanta = Q3.get("santa") === "1";
    const forceBats = Q3.get("bats") === "1";
    const forceBirds = Q3.get("birds") === "1";
    const forceRainbow = Q3.get("rainbow") === "1";
    const forceFireworks = Q3.get("fireworks") === "1";
    const forceFinale = Q3.get("finale") === "1" || Q3.get("midnight") === "1";
    let wildlifeEnabled2 = Q3.get("wildlife") !== "0";
    let rainMemory = 0;
    function setGlobals(t, p, z, bandCx, bandA, sunX, sunY, tod, wx) {
      globalsData[0] = W;
      globalsData[1] = H;
      globalsData[2] = W * 0.5;
      globalsData[3] = H * 0.62;
      globalsData[4] = z;
      globalsData[5] = t;
      globalsData[6] = PAN;
      globalsData[7] = p;
      globalsData[8] = HOR;
      globalsData[9] = sunX;
      globalsData[10] = sunY;
      globalsData[11] = bandCx;
      globalsData[12] = bandA;
      globalsData[13] = BW;
      globalsData[14] = BH;
      globalsData[15] = DW;
      globalsData[16] = DH;
      globalsData[17] = bloomF;
      globalsData[18] = glowF;
      globalsData[19] = rawF;
      globalsData[20] = ripF;
      globalsData[21] = tod.sunVis;
      globalsData[22] = tod.day;
      globalsData[23] = tod.warm;
      globalsData[24] = tod.tint[0];
      globalsData[25] = tod.tint[1];
      globalsData[26] = tod.tint[2];
      globalsData[27] = tod.desat;
      globalsData[28] = tod.lift[0];
      globalsData[29] = tod.lift[1];
      globalsData[30] = tod.lift[2];
      globalsData[31] = tod.night;
      globalsData[32] = wx.flash;
      globalsData[33] = wx.windBoost;
      globalsData[34] = wx.overcast;
      globalsData[35] = wx.snow;
      globalsData[36] = wx.windScale;
      globalsData[37] = tod.golden;
      device.queue.writeBuffer(globalsBuf, 0, globalsData);
    }
    const B = new Batcher(4096);
    const cmdPool = [];
    let cmdLen = 0;
    function spriteCmd(tex, first, add) {
      const count = B.n - first;
      if (count <= 0) return;
      if (cmdLen > 0) {
        const prev = cmdPool[cmdLen - 1];
        if (prev.type === "sprite" && prev.tex === tex && prev.add === add && prev.first + prev.count === first) {
          prev.count += count;
          return;
        }
      }
      if (cmdLen < cmdPool.length) {
        const slot = cmdPool[cmdLen++];
        slot.type = "sprite";
        slot.tex = tex;
        slot.first = first;
        slot.count = count;
        slot.add = add;
        slot.layer = void 0;
      } else {
        cmdPool.push({ type: "sprite", tex, first, count, add });
        cmdLen++;
      }
    }
    function grassCmd(layer) {
      if (cmdLen < cmdPool.length) {
        const slot = cmdPool[cmdLen++];
        slot.type = "grass";
        slot.layer = layer;
        slot.tex = void 0;
      } else {
        cmdPool.push({ type: "grass", layer });
        cmdLen++;
      }
    }
    function emitContactShadow(T, x) {
      if (T.flatReg) {
        const R = T.cr * 0.95 * T.m;
        const first = B.n;
        B.pushPivot(x, T.base, 1, 0, -R, -R * 0.22, R * 2, R * 0.44, 0, 0, 1, 1, 1, 1, 1, 0.4);
        spriteCmd(shadowT, first, false);
      }
    }
    let dispX = 0, dispY = 0;
    function calcDisp(T, R, hgt, lean, bob, trail, t, u, v) {
      const f = Math.max(0, Math.min(1.15, (TB2.y - v) / hgt)), fb = Math.max(0, (f - R.from) / (1 - R.from));
      let dx = lean * Math.pow(fb, R.exp), dy = 0;
      const axis = TB2.x + (T.ccx - TB2.x) * Math.min(1, f * 1.3);
      const rr = (u - axis) / T.cr, a = Math.pow(Math.min(1.3, Math.abs(rr)), 1.6) * Math.min(1, f * 1.8);
      if (a > 2e-3) {
        const side = rr > 0 ? 1 : -1;
        dy += a * T.cr * 0.028 * (bob * Math.sin(t * 1.35 * R.fq + side * 1.7 + T.ph + v * 4e-3) + 0.35 * trail * side);
        dx += a * T.cr * 0.03 * trail * (rr > 0 ? 1 : 0.6) + a * T.cr * 8e-3 * bob * Math.sin(t * 1.1 * R.fq + T.ph * 2 + side);
      }
      dispX = dx;
      dispY = dy;
    }
    let cmPh = 0, cmGc = 0, cmTh = 0, cmCs = 1, cmSn = 0, cmPivX = 0, cmPivY = 0;
    function calcClusterMotion(T, R, P, x, hgt, lean, bob, trail, ws, cK, windBoost, t) {
      const m = T.m;
      const sxPx = x + (P.px - TB2.x) * m;
      cmPh = P.ph * 6.283 + T.ph;
      const baseG = R.slow ? windLag(sxPx, t, R.lagA, R.lagD) * 0.85 : wind(sxPx, t);
      cmGc = Math.max(0, baseG * ws + 0.12 * windBoost);
      calcDisp(T, R, hgt, lean, bob, trail, t, P.px, P.py);
      const cyU = P.y + (P.reg.h - 2 * P.pad) / T.s * 0.5;
      const up = cyU < P.py ? 1 : -1;
      const fq = (1.05 + 0.75 * P.ph) * R.fq;
      const set = up * 0.06 * cmGc * R.limb;
      const sway = (0.022 * (0.35 + 0.65 * cK) + 0.045 * cmGc) * (Math.sin(t * fq + cmPh) + 0.45 * Math.sin(t * fq * 2.2 + cmPh * 1.7));
      const flut = (8e-3 + 0.024 * P.rim) * (0.4 * cK + cmGc) * noise1(t * (2.6 + 1.4 * P.ph) + cmPh * 13);
      cmTh = (set + sway + flut) * WMASK.leaf;
      cmCs = Math.cos(cmTh);
      cmSn = Math.sin(cmTh);
      cmPivX = sxPx + dispX * m;
      cmPivY = T.base + (P.py - TB2.y) * m + dispY * m;
    }
    let ptX = 0, ptY = 0, ptTh = 0;
    function calcPointOnTree(T, R, x, hgt, lean, bob, trail, ws, cK, windBoost, t, u, v, piece) {
      const m = T.m, sc = T.sc;
      if (!piece || piece.kind !== "cluster") {
        calcDisp(T, R, hgt, lean, bob, trail, t, u, v);
        ptX = x + (u - TB2.x) * m + dispX * m;
        ptY = T.base + (v - TB2.y) * m + dispY * m;
        ptTh = 0;
        return;
      }
      const P = piece, reg = P.reg;
      calcClusterMotion(T, R, P, x, hgt, lean, bob, trail, ws, cK, windBoost, t);
      const n = Math.max(1, Math.min(T.strips, Math.round(reg.h * sc / 7)));
      let dxu = 0, dyu = 0;
      if (n > 1) {
        const sh = reg.h / n;
        const kk = clamp4(Math.floor(((v - P.y) * T.s + P.pad) / sh), 0, n - 1);
        const vs = P.y + (kk * sh + sh / 2 - P.pad) / T.s, dd = Math.abs(vs - P.py) / 60;
        const cloth = R.cloth * (0.45 * cK + 0.75 * cmGc) * 1.3 * WMASK.cloth;
        const curl = R.limb * 2.4 * Math.max(0, cmGc - 0.15) * WMASK.cloth;
        dxu = cloth * Math.sin(t * 2.3 * R.fq - vs * 0.06 + cmPh) * Math.min(1, 0.3 + dd) + curl * Math.pow(Math.min(1.6, dd), 1.3);
        dyu = cloth * 0.3 * Math.cos(t * 2 * R.fq - vs * 0.05 + cmPh * 1.3) * Math.min(1, dd);
      }
      const lx = (u - P.px + dxu) * m, ly = (v - P.py + dyu) * m;
      ptX = cmPivX + cmCs * lx - cmSn * ly;
      ptY = cmPivY + cmSn * lx + cmCs * ly;
      ptTh = cmTh;
    }
    function emitTree(T, t, p, windBoost = 0, windScale = 1, tod) {
      const m = T.m, sc = T.sc;
      const x = T.x - PAN * T.par * p;
      if (x < -800 || x > W + 800) return;
      const ws = Math.max(0.15, windScale), cK = Math.min(1, ws);
      const R = WRESP[T.cls];
      const Gv = Math.max(0, 0.22 * cK + (wind(x, t) - 0.22) * ws + 0.12 * windBoost);
      const Gs = 0.22 + (windLag(x, t, R.lagA, R.lagD) - 0.22) * ws + 0.16 * windBoost;
      const hgt = TB2.y - T.top;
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
        const baseDstX = x + ((ox - TB2.x) * k - pad) * st0;
        for (let syy = y0; syy < y1; syy += st) {
          const v = oy + (syy + st / 2) / k, f = Math.max(0, Math.min(1, (1066 - v) / (1066 - top)));
          const dx = leanC * Math.pow(f, 1.4) + wave * f * Math.sin(t * 1.9 - f * 2.6 + T.ph) + wave * 0.4 * f * Math.sin(t * 3.1 - f * 4 + T.ph * 2);
          const dy = -wave * 0.25 * f * f * Math.max(0, Math.sin(t * 1.9 - f * 2.6 + T.ph));
          const dstx = baseDstX + dx;
          const dsty = T.base + (syy - (TB2.y - oy) * k) * st0 + dy;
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
            const f = clamp4((1066 - L.v) / (1066 - top));
            const dx = leanC * Math.pow(f, 1.4) + wave * f * Math.sin(t * 1.9 - f * 2.6 + T.ph) + wave * 0.4 * f * Math.sin(t * 3.1 - f * 4 + T.ph * 2);
            const dy = -wave * 0.25 * f * f * Math.max(0, Math.sin(t * 1.9 - f * 2.6 + T.ph));
            const lx = x + (L.u - TB2.x) * m + dx, ly = T.base + (L.v - TB2.y) * m + dy;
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
        if (P.kind === "wood") {
          const pRows = P.rows ?? T.rows, pCols = P.cols ?? T.cols;
          const cw = reg.w / pCols, chh = reg.h / pRows, cl = P.cells;
          const basePx = x + (P.x - TB2.x) * m, basePy = T.base + (P.y - TB2.y) * m;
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
              const dyu = cloth * 0.3 * Math.cos(t * 2 * R.fq - v * 0.05 + cmPh * 1.3) * Math.min(1, dd);
              const h = Math.min(sh + 1, reg.h - syc);
              const rv0 = syc / reg.h, rv1 = (syc + h) / reg.h;
              B.pushPivot(
                cmPivX,
                cmPivY,
                cmCs,
                cmSn,
                ox + dxu * m,
                oy + syc * sc + dyu * m,
                reg.w * sc,
                h * sc,
                reg.u0,
                reg.v0 + rv0 * reg.sv,
                reg.u0 + reg.su,
                reg.v0 + rv1 * reg.sv,
                1,
                1,
                1,
                1
              );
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
      if ((tLights || tStars && christmasTex) && tod) {
        B.em = 1;
        const nightK = 1 - tod.day * 0.72;
        if (tLights) {
          const fl = B.n;
          for (const L of tLights) {
            calcPointOnTree(T, R, x, hgt, lean, bob, trail, ws, cK, windBoost, t, L.u, L.v, L.piece);
            const tw = 0.68 + 0.32 * Math.sin(t * L.freq + L.ph) * (0.75 + 0.25 * Math.cos(t * L.freq * 2.1 + L.ph * 1.7));
            const hs = (18 + 20 * nightK) * L.s * m, cs = (5 + 3.4 * nightK) * L.s * m;
            B.pushRot(ptX, ptY, 0, hs, hs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.16 + 0.36 * nightK));
            B.pushRot(ptX, ptY, 0, cs, cs, 0, 0, 1, 1, L.col[0], L.col[1], L.col[2], tw * (0.68 + 0.32 * nightK));
          }
          spriteCmd(moteTex, fl, true);
        }
        if (tStars && christmasTex) {
          for (const S2 of tStars) {
            calcPointOnTree(T, R, x, hgt, lean, bob, trail, ws, cK, windBoost, t, S2.u, S2.v, S2.piece);
            const pulse = 0.86 + 0.14 * Math.sin(t * 2.1 + S2.ph);
            const gh = B.n, gs = (86 + 52 * nightK) * S2.s * m;
            B.pushRot(ptX, ptY, 0, gs, gs, 0, 0, 1, 1, 1, 0.84, 0.44, pulse * (0.28 + 0.42 * nightK));
            spriteCmd(moteTex, gh, true);
            const sf = B.n, ss = 56 * S2.s * m;
            B.pushRot(ptX, ptY, ptTh * 0.65, ss, ss, 0, 0, 1, 1, 1, 1, 1, 1);
            spriteCmd(christmasTex.starTex, sf, false);
          }
        }
        B.em = 0;
      }
    }
    function emitShadowLayer(Ts, t, p, alpha, windScale = 1, windBoost = 0) {
      if (!Ts.length) return;
      const first = B.n, cK = Math.min(1, windScale);
      const cos02 = Math.cos(0.2), sin02 = Math.sin(0.2);
      for (const T of Ts) {
        const x = T.x - PAN * T.par * p;
        if (x < -900 || x > W + 900) continue;
        const R = T.cr * T.m * (T.flatReg ? 0.7 : T.cls === "hero" ? 1.25 : 1);
        const Gc = wind(x, t) * windScale + 0.12 * windBoost;
        const ax = x - R * 0.35 + R * 0.03 * cK * noise1(t * 0.7 + T.ph) + Gc * R * 0.03, ay = T.base + 2;
        B.pushPivot(ax, ay, cos02, sin02, 0, -R * 0.2, R * 2.7, R * 0.46, 0, 0, 1, 1, 1, 1, 1, alpha * 0.9);
      }
      spriteCmd(shadowT, first, false);
    }
    const SAKURA_COLS = [
      [1, 0.78, 0.87],
      [1, 0.9, 0.94],
      [0.97, 0.65, 0.78]
    ];
    function emitLeaves(t, p, windScale = 1) {
      if (!gpuLeaves.length) return;
      const lt = modT2(t), cyc = Math.floor(t / LOOP) * LOOP;
      const wCarry = Math.max(0.3, windScale);
      const sakura = curFlowerMode === "sakura" && !isWinterLike(season) && season !== "halloween";
      const cont = season === "autumn" || sakura;
      const first = B.n;
      for (let li = 0; li < gpuLeaves.length; li++) {
        const L = gpuLeaves[li];
        const wrapEarly = cont && lt < L.tr && li % 3 === 0;
        if (lt < L.tr && !wrapEarly) continue;
        const effTr = wrapEarly ? L.tr - LOOP : L.tr;
        const d0 = lt - effTr;
        if (d0 < 0 || d0 > 13.5) continue;
        const isPetal = sakura && li % 5 < 3;
        const T = L.T;
        const x0 = T.x + (L.u - 337) * T.m - PAN * T.par * p, y0 = T.base + (L.v - 1066) * T.m;
        const vyMul = isPetal ? 0.62 : 1;
        const wEff = windInt(cyc + effTr);
        const d = Math.max(0, lt - effTr);
        const ax0 = x0 + L.vx * (windInt(cyc + lt) - wEff) * wCarry + 14 * T.m * Math.sin(lt * L.fr * 0.7 + L.ph);
        const ay0 = y0 + L.vy * vyMul * d + 18 * T.m * Math.sin(lt * L.fr * 0.9 + L.ph) * Math.min(1, d);
        const fadeInOut = wrapEarly ? sstep4(0, 0.7, d0) * (1 - sstep4(10.5, 13.5, d0)) : 1;
        if (ax0 < -60 || ax0 > W + 60 || ay0 > H + 40 || fadeInOut < 0.02) continue;
        let cr = L.r, cg = L.g, cb = L.b;
        if (isPetal) {
          const sc = SAKURA_COLS[li % SAKURA_COLS.length];
          cr = sc[0];
          cg = sc[1];
          cb = sc[2];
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
          const flip2 = Math.cos(tb * L.fr * 1.5 + L.ph);
          const dark2 = flip2 < 0 ? 0.78 : 1;
          B.pushRot(bx, by, tb * L.fr * rotMul + L.ph, rw, rh, 0, 0, 1, 1, cr * dark2, cg * dark2, cb * dark2, 0.17 * (3 - q) / 2 * fadeInOut);
        }
        const flip = Math.cos(lt * L.fr * 1.5 + L.ph);
        const dark = flip < 0 ? 0.78 : 1;
        B.pushRot(ax0, ay0, lt * L.fr * rotMul + L.ph, rw, rh, 0, 0, 1, 1, cr * dark, cg * dark, cb * dark, fadeInOut);
      }
      spriteCmd(leafTex, first, false);
    }
    function emitMotes(t, p, vis, golden = 0) {
      const k = (0.85 * sstep4(18.5, 20.5, modT2(t)) + 0.25 + 0.55 * golden) * vis;
      if (k <= 0.01) return;
      const r = rng2(404), first = B.n;
      const g1 = 0.94 - 0.12 * golden, b1 = 0.78 - 0.36 * golden;
      const g2 = 0.965 - 0.08 * golden, b2 = 0.84 - 0.34 * golden;
      for (let i = 0; i < 70; i++) {
        const a = 0.35 + r() * 0.9, d = 200 + r() * 900, ph = r() * 6.28, sz = 0.8 + Math.pow(r(), 2) * 2.6, dep = 0.3 + r() * 0.7;
        let x = SUN2.x + Math.cos(a) * d + 18 * Math.sin(t * 0.3 + ph) + t * 6 * dep - PAN * p * dep * 0.6;
        const y = SUN2.y + Math.sin(a) * d + 12 * Math.sin(t * 0.45 + ph * 1.3) - t * 2.5 * dep;
        x = (x % (W + 100) + W + 100) % (W + 100) - 50;
        const al = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.4 + ph * 3))) * Math.max(0.2, 1 - d / 1200);
        B.pushRot(x, y, 0, sz * 6, sz * 6, 0, 0, 1, 1, 1, g1, b1, al * 0.18 * k);
        B.pushRot(x, y, 0, sz * 2, sz * 2, 0, 0, 1, 1, 1, g2, b2, al * 0.85 * k);
      }
      spriteCmd(moteTex, first, true);
    }
    let tipTx = 0, tipTy = 0, tipCx = 0, tipCy = 0;
    function calcTipOf(b, t, p, wx) {
      const sx = b.x - PAN * b.par * p;
      const ws = wx.windScale, cK = Math.min(1, ws);
      const wv = (wind(sx, t) + 0.55 * Math.max(-0.3, ripple(sx, b.y, t, HOR))) * ws + wx.windBoost * 0.25;
      const gk = Math.max(0, wv - 0.3);
      const ang = Math.max(-0.35, Math.min(1.3, b.lean + 0.18 + (wv * 0.8 + (0.18 * (0.3 + 0.7 * cK) + 0.25 * gk) * Math.sin(t * 5.6 + b.ph + b.x * 0.03)) * b.flex * 2.2));
      tipTx = sx + Math.sin(ang) * b.h * 0.95;
      tipTy = b.y - Math.cos(ang) * b.h * 0.95;
      tipCx = sx + Math.sin(ang * 0.35) * b.h * 0.55;
      tipCy = b.y - Math.cos(ang * 0.35) * b.h * 0.55;
    }
    const flowerCenters = [];
    function emitFlowers(list, t, p, wx) {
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
          B.pushRot(
            flowerCenters[i],
            flowerCenters[i + 1],
            0,
            flowerCenters[i + 2],
            flowerCenters[i + 2],
            0,
            0,
            1,
            1,
            flowerCenters[i + 3],
            flowerCenters[i + 4],
            flowerCenters[i + 5],
            flowerCenters[i + 6]
          );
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
    function drawStatic(tex, dx, dy) {
      const first = B.n;
      B.pushRect(dx, dy, tex.w, tex.h, 0, 0, 1, 1, 1, 1, 1, 1);
      spriteCmd(tex, first, false);
    }
    let bandCxOut = 0, bandAOut = 0;
    function calcBandAt(t) {
      const u = clamp4((modT2(t) - 12.9) / 4.6);
      if (u <= 0 || u >= 1) return false;
      const e = u * u * (3 - 2 * u) * 0.3 + u * 0.7;
      bandCxOut = -1150 + e * (W + 2300);
      bandAOut = Math.min(1, u * 7, (1 - u) * 7);
      return true;
    }
    const hsh2 = (n) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const mix3 = (a, b, u) => a + (b - a) * u;
    const mix3Into2 = (out, a, b, u) => {
      out[0] = a[0] + (b[0] - a[0]) * u;
      out[1] = a[1] + (b[1] - a[1]) * u;
      out[2] = a[2] + (b[2] - a[2]) * u;
    };
    const starHalos = [];
    const starGlints = [];
    const meteorHeads = [];
    function emitSky(tod, t, skyX) {
      B.em = 1;
      if (tod.skyA > 2e-3) {
        updateSkyGrad(tod);
        const f = B.n;
        B.pushRect(skyX, 0, skyBareW, skyBareH, 0, 0, 1, 1, 1, 1, 1, tod.skyA);
        spriteCmd(skyGradTex, f, false);
      }
      const mwVis = tod.stars * tod.night * (1 - 0.65 * tod.moonIllum * tod.moonA);
      if (mwVis > 0.02) {
        const f = B.n;
        const mwRot = (isSouth() ? 0.34 : -0.34) + 0.04 * Math.sin(2 * Math.PI * (tod.secs % 86164.09 / 86164.09));
        B.pushRot(W * 0.56 + skyX * 0.5, HOR * 0.38, mwRot, 1460, 500, 0, 0, 1, 1, 0.82, 0.88, 1, mwVis * 0.55);
        spriteCmd(milkyWayTex, f, true);
      }
      if (tod.stars > 3e-3) {
        const rot = (isSouth() ? -1 : 1) * 2 * Math.PI * (tod.secs % 86164.09 / 86164.09);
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
          const baseBr = faint ? 0.24 + 0.52 * m : 0.38 + 0.62 * m;
          const al = tod.stars * baseBr * tw * sstep4(HOR - 12, HOR - 135, y);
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
            B.pushRot(
              starHalos[i],
              starHalos[i + 1],
              0,
              starHalos[i + 2],
              starHalos[i + 2],
              0,
              0,
              1,
              1,
              starHalos[i + 3] * 0.82,
              starHalos[i + 4] * 0.88,
              starHalos[i + 5],
              starHalos[i + 6]
            );
          }
          spriteCmd(moteTex, fh, true);
        }
        if (starGlints.length > 0) {
          const fg = B.n;
          for (let i = 0; i < starGlints.length; i += 7) {
            B.pushRot(
              starGlints[i],
              starGlints[i + 1],
              0,
              starGlints[i + 2],
              starGlints[i + 2],
              0,
              0,
              1,
              1,
              starGlints[i + 3],
              starGlints[i + 4],
              starGlints[i + 5],
              starGlints[i + 6]
            );
          }
          spriteCmd(starGlintTex, fg, true);
        }
      }
      if (tod.meteors > 0.01) {
        const SL = 12, s0 = Math.floor(t / SL), f = B.n;
        meteorHeads.length = 0;
        for (let s = s0 - 1; s <= s0; s++) {
          if (hsh2(s * 1.37 + 0.5) > 0.78) continue;
          const dur = 0.78 + hsh2(s * 3.7 + 1) * 0.62;
          const st = s * SL + 0.8 + hsh2(s * 2.11 + 4) * (SL - dur - 1.6);
          const u = (t - st) / dur;
          if (u < 0 || u > 1) continue;
          const left = hsh2(s * 5.3 + 2) < 0.5;
          const ang = (left ? Math.PI * 0.82 : Math.PI * 0.18) + (hsh2(s * 7.1 + 3) - 0.5) * 0.28;
          const len = 300 + hsh2(s * 9.7 + 5) * 360;
          const x0 = left ? W * 0.32 + hsh2(s * 11.3 + 6) * (W * 0.6) : W * 0.08 + hsh2(s * 11.3 + 6) * (W * 0.6);
          const y0 = 28 + hsh2(s * 13.9 + 7) * 185;
          const e = u * (1.28 - 0.28 * u);
          const hx3 = x0 + Math.cos(ang) * len * e + skyX, hy = y0 + Math.sin(ang) * len * e;
          const tl = (75 + 210 * Math.min(1, u * 2.1)) * (0.65 + 0.35 * len / 660);
          const cx = hx3 - Math.cos(ang) * tl * 0.5, cy = hy - Math.sin(ang) * tl * 0.5;
          const env = Math.pow(Math.sin(Math.PI * u), 0.65);
          const br = (0.68 + 0.32 * hsh2(s * 17.1 + 8)) * env * tod.meteors * sstep4(HOR - 40, HOR - 190, hy);
          if (br < 0.01) continue;
          const warm = hsh2(s * 19.3 + 9) > 0.72;
          const tr = warm ? 1 : 0.72, tg = warm ? 0.86 : 0.86, tb = warm ? 0.68 : 1;
          const cr = warm ? 1 : 0.96, cg = warm ? 0.96 : 0.99, cb = warm ? 0.86 : 1;
          B.pushRot(cx, cy, ang, tl, 13, 0, 0, 1, 1, tr, tg, tb, br * 0.4);
          B.pushRot(cx, cy, ang, tl, 3.6, 0, 0, 1, 1, cr, cg, cb, br);
          meteorHeads.push(hx3, hy, 10 + 5 * (len / 660), br, cr, cg, cb);
        }
        spriteCmd(streakTex, f, true);
        if (meteorHeads.length > 0) {
          const fh = B.n;
          for (let i = 0; i < meteorHeads.length; i += 7) {
            const sz = meteorHeads[i + 2] * 2.8;
            B.pushRot(
              meteorHeads[i],
              meteorHeads[i + 1],
              0,
              sz,
              sz,
              0,
              0,
              1,
              1,
              meteorHeads[i + 4] * 0.85,
              meteorHeads[i + 5] * 0.92,
              meteorHeads[i + 6],
              meteorHeads[i + 3] * 0.42
            );
          }
          spriteCmd(moteTex, fh, true);
          const fp = B.n;
          for (let i = 0; i < meteorHeads.length; i += 7) {
            const sz = meteorHeads[i + 2];
            B.pushRot(
              meteorHeads[i],
              meteorHeads[i + 1],
              0,
              sz,
              sz,
              0,
              0,
              1,
              1,
              meteorHeads[i + 4],
              meteorHeads[i + 5],
              meteorHeads[i + 6],
              Math.min(1, meteorHeads[i + 3] * 1.15)
            );
          }
          spriteCmd(starPointTex, fp, true);
        }
      }
      if (tod.moonA > 3e-3 && tod.moonY < HOR + 55) {
        updateMoon(tod.moonPhase);
        const mx = tod.moonX + skyX, my = tod.moonY, D = 84 * (MR * 2 + 4) / (MR * 2);
        const hA = tod.moonA * mix3(0.28, 1, tod.night) * (0.42 + 0.58 * tod.moonIllum);
        if (hA > 3e-3) {
          const f2 = B.n;
          B.pushRot(mx, my, 0, 640, 640, 0, 0, 1, 1, 0.48, 0.65, 0.98, hA * 0.28);
          B.pushRot(mx, my, 0, 290, 290, 0, 0, 1, 1, 0.75, 0.87, 1, hA * 0.42);
          B.pushRot(mx, my, 0, 145, 145, 0, 0, 1, 1, 0.97, 0.99, 1, hA * 0.46);
          spriteCmd(moonHaloTex, f2, true);
        }
        const f = B.n;
        B.pushRot(mx, my, 0, D, D, 0, 0, 1, 1, 1, 1, 1, tod.moonA);
        spriteCmd(moonTex, f, false);
        const fa = B.n;
        B.pushRot(mx, my, 0, D * 1.02, D * 1.02, 0, 0, 1, 1, 0.98, 0.99, 1, tod.moonA * tod.night * 0.22);
        spriteCmd(moonTex, fa, true);
      }
      if (tod.sunA > 3e-3) {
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
    function emitFireflies(tod, t, p, near) {
      if (tod.fireflies < 0.01) return;
      B.em = 1;
      const f = B.n;
      const isXmas = season === "christmas", isHallow = season === "halloween", isWin = isWinterLike(season), isNY = season === "newyear";
      const cr = isXmas || isHallow || isNY ? 1 : isWin ? 0.78 : 0.72;
      const cg = isHallow ? 0.62 : isNY ? 0.92 : isXmas ? 0.9 : isWin ? 0.92 : 1;
      const cb = isHallow ? 0.22 : isNY ? 0.54 : isXmas ? 0.65 : isWin ? 1 : 0.38;
      for (const F2 of flies) {
        const k = clamp4((F2.y - HOR) / (H - HOR));
        if (k > 0.42 !== near) continue;
        const par = parY(Math.max(HOR + 1, F2.y));
        let x = F2.x + 46 * Math.sin(t * 0.11 * F2.f1 + F2.p1) + 20 * Math.sin(t * 0.29 * F2.f2 + F2.p2) - PAN * par * p;
        const y = F2.y + 20 * Math.sin(t * 0.17 * F2.f2 + F2.p3) + 7 * Math.sin(t * 0.53 * F2.f1 + F2.p1);
        x += 10 * wind(x, t);
        x = ((x + 60) % (W + 120) + W + 120) % (W + 120) - 60;
        const b = ((t / F2.per + F2.bph) % 1 + 1) % 1;
        const glow = 0.05 + 0.95 * sstep4(0, 0.1, b) * (1 - sstep4(0.22, 0.5, b));
        const s = F2.s * (0.7 + 1.5 * k), a = tod.fireflies * glow;
        B.pushRot(x, y, 0, 26 * s, 26 * s, 0, 0, 1, 1, cr, cg, cb, a * 0.28);
        B.pushRot(x, y, 0, 5 * s, 5 * s, 0, 0, 1, 1, 1, isXmas || isNY ? 0.98 : 1, isWin ? 0.95 : 0.75, a);
      }
      spriteCmd(moteTex, f, true);
      B.em = 0;
    }
    function emitChristmasSnowGlow(tod, t, p) {
      if (season !== "christmas" && season !== "newyear") return;
      const isNY = season === "newyear";
      const glow = clamp4(1 - tod.day * 0.85, 0.08, 1);
      B.em = 1;
      const f = B.n;
      for (const T of L23Trees) {
        if (!T.lights && !T.stars) continue;
        const x = T.x - PAN * T.par * p;
        if (x < -800 || x > W + 800) continue;
        const pulse = 0.92 + 0.08 * Math.sin(t * 2.1 + T.ph);
        const gw = T.cr * 2.2 * T.m, gh = Math.max(28, 56 * T.m);
        B.pushRot(x, T.base + 8 * T.m, 0, gw, gh, 0, 0, 1, 1, 1, isNY ? 0.8 : 0.72, isNY ? 0.42 : 0.34, (isNY ? 0.06 + 0.16 * glow : 0.1 + 0.24 * glow) * pulse);
      }
      spriteCmd(moteTex, f, true);
      B.em = 0;
    }
    function emitPumpkins(tod, t, p, layer) {
      if (!pumpkins.length || !halloweenTex) return;
      const nightK = clamp4(1 - tod.day * 0.94, 0, 1);
      const glowVis = sstep4(0.05, 0.85, nightK);
      for (const P of pumpkins) {
        if (P.layer !== layer) continue;
        const x = P.x - PAN * P.par * p;
        if (x < -160 || x > W + 160) continue;
        const sz = 74 * P.s;
        const cs = Math.cos(P.rot), sn = Math.sin(P.rot);
        const cy = P.y - sz * 0.29;
        const glowTex = halloweenTex.pumpkinGlowTex[P.variant];
        const gust2 = Math.max(0, wind(x, t));
        const flick = 0.85 + 0.08 * Math.sin(t * 2.3 + P.ph) + 0.07 * Math.sin(t * 7.1 + P.ph * 1.7) * Math.cos(t * 11.4 + P.ph * 0.9) - 0.05 * gust2 * (0.5 + 0.5 * Math.sin(t * 13.8 + P.ph));
        const fs = B.n;
        B.pushRot(x + sz * 0.04, P.y + sz * 0.02, 0, sz * 0.92, sz * 0.26, 0, 0, 1, 1, 1, 1, 1, 0.48);
        spriteCmd(shadowT, fs, false);
        if (glowTex && glowVis > 0.01) {
          B.em = 1;
          const fg = B.n;
          B.pushRot(x, P.y + sz * 0.05, 0, sz * 2.15, sz * 0.74, 0, 0, 1, 1, 1, 0.52, 0.12, (0.06 + 0.4 * glowVis) * flick);
          spriteCmd(moteTex, fg, true);
          B.em = 0;
        }
        const fb = B.n;
        B.pushPivot(x, P.y, cs, sn, -sz * 0.5, -sz * 0.875, sz, sz, 0, 0, 1, 1, 1, 1, 1, 1);
        spriteCmd(halloweenTex.pumpkinTex[P.variant], fb, false);
        if (glowTex && glowVis > 0.01) {
          B.em = 1;
          const ff = B.n;
          B.pushPivot(x, P.y, cs, sn, -sz * 0.5, -sz * 0.875, sz, sz, 0, 0, 1, 1, 1, 0.96, 0.86, clamp4((0.16 + 0.92 * glowVis) * flick, 0, 1));
          spriteCmd(glowTex, ff, true);
          const fh = B.n;
          B.pushRot(x, cy + sz * 0.02, 0, sz * 1.42, sz * 1.22, 0, 0, 1, 1, 1, 0.54, 0.12, (0.05 + 0.27 * glowVis) * flick);
          spriteCmd(moteTex, fh, true);
          B.em = 0;
        }
      }
    }
    const batPasses = [];
    function emitBats(tod, t, p, distant) {
      if (season !== "halloween" || !halloweenTex) return;
      B.em = 1;
      const f = B.n;
      const r = mix3(0.14, 0.04, tod.night), g = mix3(0.12, 0.04, tod.night), b = mix3(0.2, 0.09, tod.night);
      const al = mix3(0.76, 0.94, tod.night);
      if (distant) {
        const SL = 28;
        const s0 = Math.floor(t / SL);
        batPasses.length = 0;
        if (forceBats) {
          batPasses.push(5, (t / 12 + 0.48) % 1);
        } else {
          for (let s = s0 - 1; s <= s0; s++) {
            if (hsh2(s * 3.19 + 7) >= 0.62) continue;
            const st = s * SL + hsh2(s * 2.41 + 3) * 12, dur = 11;
            const u = (t - st) / dur;
            if (u >= 0 && u <= 1) batPasses.push(s, u);
          }
        }
        for (let pi = 0; pi < batPasses.length; pi += 2) {
          const ps = batPasses[pi], pu = batPasses[pi + 1];
          const dir = forceBats ? 1 : hsh2(ps * 5.7 + 1) < 0.5 ? 1 : -1;
          const y0 = forceBats ? 190 : 120 + hsh2(ps * 8.3 + 2) * 150;
          const xBase = (dir > 0 ? -120 + (W + 240) * pu : W + 120 - (W + 240) * pu) - PAN * 0.045 * p;
          for (let k = 0; k < 8; k++) {
            const ox = -dir * k * 28 + (hsh2(k * 2.1 + ps) - 0.5) * 34;
            const oy = Math.sin(pu * Math.PI * 2 + k * 0.9) * 18 + (hsh2(k * 4.3 + ps) - 0.5) * 44;
            const bx = xBase + ox, by = y0 + oy;
            const sz = 16 + hsh2(k * 6.1 + ps) * 8;
            const fr = Math.floor(t * (9 + k * 0.5) + k * 1.3) & 3;
            const bank = Math.sin(t * 2.2 + k) * 0.18;
            B.pushRot(bx, by, bank, sz, sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, r, g, b, al * 0.85);
          }
        }
        spriteCmd(halloweenTex.batTex, f, false);
        B.em = 0;
        return;
      }
      for (const bt of bats) {
        const ang = t * bt.spd + bt.ph;
        const bx = bt.cx + Math.cos(ang) * bt.rx - PAN * 0.45 * p;
        const by = bt.cy + Math.sin(ang * 2) * bt.ry;
        if (bx < -50 || bx > W + 50 || by > HOR - 10) continue;
        const vx = -Math.sin(ang) * bt.rx * bt.spd;
        const vy = 2 * Math.cos(ang * 2) * bt.ry * bt.spd;
        const bank = clamp4(vy / 120, -0.32, 0.32) * (vx >= 0 ? 1 : -1);
        const fr = Math.floor(t * bt.flap + bt.fph) & 3;
        B.pushRot(bx, by, bank, bt.sz, bt.sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, r, g, b, al);
      }
      spriteCmd(halloweenTex.batTex, f, false);
      B.em = 0;
    }
    const birdPasses = [];
    function emitBirds(tod, wx, t, p) {
      if (!wildlifeEnabled2 || season === "halloween") return;
      const vis = sstep4(0.06, 0.28, tod.day) * (1 - sstep4(0.2, 0.5, wx.rain)) * (1 - wx.storm) * (1 - sstep4(0.35, 0.7, wx.snow));
      if (!forceBirds && vis < 0.05) return;
      const SL = 34;
      const s0 = Math.floor(t / SL);
      birdPasses.length = 0;
      if (forceBirds) {
        birdPasses.push(11, (t / 15 + 0.35) % 1);
      } else {
        for (let s = s0 - 1; s <= s0; s++) {
          if (hsh2(s * 4.13 + 2.7) >= 0.58) continue;
          const st = s * SL + hsh2(s * 2.91 + 1) * 14, dur = 14 + hsh2(s * 5.2) * 4;
          const u = (t - st) / dur;
          if (u >= 0 && u <= 1) birdPasses.push(s, u);
        }
      }
      if (!birdPasses.length) return;
      const f = B.n;
      const br = mix3(0.28, 0.36, tod.golden), bg = mix3(0.36, 0.32, tod.golden), bb = mix3(0.48, 0.36, tod.golden);
      const alpha = (forceBirds ? 0.8 : vis) * (1 - wx.overcast * 0.35);
      for (let pi = 0; pi < birdPasses.length; pi += 2) {
        const ps = birdPasses[pi], pu = birdPasses[pi + 1];
        const dir = forceBirds ? 1 : hsh2(ps * 6.3 + 4) < 0.5 ? 1 : -1;
        const y0 = forceBirds ? 155 : 95 + hsh2(ps * 8.9 + 1) * 170;
        const xBase = (dir > 0 ? -100 + (W + 200) * pu : W + 100 - (W + 200) * pu) - PAN * 0.05 * p;
        const count = 5 + (hsh2(ps * 3.7) * 4 | 0);
        for (let k = 0; k < count; k++) {
          const arm = k === 0 ? 0 : (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2);
          const ox = -dir * Math.abs(arm) * 26 + (hsh2(k * 2.3 + ps) - 0.5) * 12;
          const oy = arm * 14 + Math.sin(t * 1.4 + k * 0.8) * 5;
          const bx = xBase + ox, by = y0 + oy;
          const sz = (17 + hsh2(k * 5.1 + ps) * 6) * (k === 0 ? 1.08 : 1);
          const glide = Math.sin(t * 0.7 + k * 1.9 + ps) > 0.55;
          const fr = glide ? 3 : Math.floor(t * (6.2 + hsh2(k + ps) * 1.6) + k * 1.1) & 3;
          const bank = Math.sin(t * 1.4 + k) * 0.1;
          B.pushRot(bx, by, bank, sz, sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, br, bg, bb, alpha * 0.78);
        }
      }
      spriteCmd(birdTex, f, false);
    }
    const BF_PAL_SAKURA = [[1, 0.76, 0.86], [1, 0.97, 0.92], [0.68, 0.86, 1], [1, 0.86, 0.66]];
    const BF_PAL_STD = [[1, 0.64, 0.22], [0.46, 0.8, 1], [1, 0.96, 0.82], [0.98, 0.9, 0.4]];
    function emitButterflies(tod, wx, t, p) {
      if (!wildlifeEnabled2 || isWinterLike(season) || season === "halloween") return;
      const vis = sstep4(0.22, 0.45, tod.day) * (1 - sstep4(0.05, 0.2, wx.rain)) * (1 - wx.storm) * (1 - sstep4(1.15, 1.45, wx.windScale)) * (1 - sstep4(0.65, 0.92, wx.overcast));
      if (vis < 0.02) return;
      const PAL = curFlowerMode === "sakura" ? BF_PAL_SAKURA : BF_PAL_STD;
      const f = B.n;
      for (const bf of butterflies) {
        const par = parY(bf.y);
        const ax = t * bf.f1 + bf.ph, ay = t * bf.f2 + bf.ph * 1.3;
        const x = bf.x + Math.sin(ax) * bf.rx + Math.sin(ax * 2.1) * 14 + wind(bf.x, t) * 14 - PAN * par * p;
        const y = bf.y + Math.sin(ay) * bf.ry + Math.cos(ay * 1.7) * 7;
        if (x < -40 || x > W + 40) continue;
        const vx = Math.cos(ax) * bf.rx * bf.f1;
        const tilt = clamp4(vx / 90, -0.35, 0.35);
        const fr = Math.floor(t * bf.flap + bf.fph) & 3;
        const col = PAL[bf.colIdx];
        B.pushRot(x, y, tilt, bf.sz, bf.sz, fr * 0.25, 0, (fr + 1) * 0.25, 1, col[0], col[1], col[2], vis * 0.92);
      }
      spriteCmd(butterflyTex, f, false);
    }
    function emitDandelionSeeds(tod, wx, t, p) {
      if (!wildlifeEnabled2 || isWinterLike(season)) return;
      const vis = sstep4(0.15, 0.4, tod.day) * (1 - sstep4(0.05, 0.22, wx.rain)) * (1 - wx.storm);
      if (vis < 0.02) return;
      const f = B.n;
      const spanX = W + 180, spanY = H - HOR + 40;
      const wCarry = 0.45 + 0.55 * wx.windScale;
      for (const sd of dandelionSeeds) {
        let x = sd.x + sd.vx * windTravel * wCarry + gustTravel * 22 + Math.sin(t * sd.f1 + sd.ph) * 18 - PAN * sd.par * p;
        let y = sd.y + sd.vy * t + Math.sin(t * sd.f1 * 1.3 + sd.ph) * sd.amp;
        x = ((x + 90) % spanX + spanX) % spanX - 90;
        y = HOR + ((y - HOR) % spanY + spanY) % spanY;
        const rot = 0.22 * wind(x, t) + 0.18 * Math.sin(t * 1.8 + sd.ph);
        const al = vis * (0.48 + 0.36 * (0.5 + 0.5 * Math.sin(t * 1.5 + sd.ph)));
        B.pushRot(x, y, rot, sd.sz, sd.sz, 0, 0, 1, 1, 1, 0.98, 0.92, al);
      }
      spriteCmd(seedPuffTex, f, false);
    }
    function emitLantern(tod, t, p) {
      const ly = 796;
      const lx = pathX(ly) - pathHW(ly) - 24 - PAN * parY(ly) * p;
      if (lx < -120 || lx > W + 120) return;
      const szW = 54, szH = 81;
      const cy = ly - szH * 0.46;
      const nightK = clamp4(1 - tod.day * 0.88, 0, 1);
      const flick = 0.9 + 0.1 * Math.sin(t * 6.4 + 1.2) * Math.cos(t * 10.7 + 0.4);
      const fs = B.n;
      B.pushRot(lx + 4, ly + 2, 0, 44, 15, 0, 0, 1, 1, 1, 1, 1, 0.42);
      spriteCmd(shadowT, fs, false);
      if (nightK > 0.04) {
        B.em = 1;
        const fg = B.n;
        B.pushRot(lx, ly + 3, 0, 96, 34, 0, 0, 1, 1, 1, 0.66, 0.22, 0.32 * nightK * flick);
        spriteCmd(moteTex, fg, true);
        B.em = 0;
      }
      const fb = B.n;
      B.pushRot(lx, cy, 0, szW, szH, 0, 0, 1, 1, 1, 1, 1, 1);
      spriteCmd(lanternTex, fb, false);
      if (nightK > 0.04) {
        B.em = 1;
        const fw = B.n;
        B.pushRot(lx, cy, 0, szW, szH, 0, 0, 1, 1, 1, 0.95, 0.84, (0.35 + 0.65 * nightK) * flick);
        spriteCmd(lanternGlowTex, fw, true);
        const fh = B.n;
        B.pushRot(lx, cy - szH * 0.21, 0, 84, 84, 0, 0, 1, 1, 1, 0.68, 0.24, 0.28 * nightK * flick);
        spriteCmd(moteTex, fh, true);
        B.em = 0;
      }
    }
    let prevT = null;
    let windTravel = 0, boostTravel = 0, gustTravel = 0, rainSlopeTravel = 0;
    const FOG_LAYERS = [
      { tex: fogTexA, y: HOR - 135, h: 175, par: 0.09, spd: 8, wMul: 0.14, alpha: 0.24 },
      { tex: fogTexB, y: HOR - 85, h: 205, par: 0.24, spd: 13, wMul: 0.26, alpha: 0.3 },
      { tex: fogTexA, y: HOR - 45, h: 230, par: 0.42, spd: 18, wMul: 0.4, alpha: 0.26 },
      { tex: fogTexB, y: HOR + 55, h: 290, par: 0.8, spd: 28, wMul: 0.68, alpha: 0.16 }
    ];
    function emitFog(fog, fogCol, p, layer) {
      const cfg = FOG_LAYERS[layer];
      const a = clamp4(fog * cfg.alpha, 0, 0.92);
      if (a < 4e-3) return;
      B.em = 1;
      const f = B.n;
      const tileW = W;
      const shift = windTravel * cfg.spd + gustTravel * 24 * cfg.wMul - PAN * cfg.par * p;
      const ox = (shift % tileW + tileW) % tileW - tileW;
      B.pushRect(ox, cfg.y, tileW, cfg.h, 0, 0, 1, 1, fogCol[0], fogCol[1], fogCol[2], a);
      B.pushRect(ox + tileW, cfg.y, tileW, cfg.h, 0, 0, 1, 1, fogCol[0], fogCol[1], fogCol[2], a);
      spriteCmd(cfg.tex, f, false);
      B.em = 0;
    }
    function emitLightning(wx) {
      if (wx.cloudFlash > 5e-3) {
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
    const santaPasses = [];
    function emitSantaSleigh(tod, ov, t, p) {
      if (season !== "christmas" || !christmasTex) return;
      const SL = 42;
      santaPasses.length = 0;
      if (forceSanta) {
        santaPasses.push((t / 18 + 0.42) % 1, 7, 1, 165, -24, 0.33);
      } else {
        const s0 = Math.floor(t / SL);
        for (let s = s0 - 1; s <= s0; s++) {
          if (hsh2(s * 2.31 + 11) >= 0.52) continue;
          const st = s * SL + hsh2(s * 3.77 + 5) * 18;
          const dur = 14 + hsh2(s * 5.13 + 7) * 5;
          const u = (t - st) / dur;
          if (u < 0 || u > 1) continue;
          const dir = hsh2(s * 7.19 + 2) < 0.5 ? 1 : -1;
          const yBase = 115 + hsh2(s * 9.41 + 3) * 145;
          const tiltSpan = (hsh2(s * 11.3 + 4) - 0.5) * 70;
          const scale = 0.28 + hsh2(s * 13.7 + 1) * 0.08;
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
        const edgeA = sstep4(0, 0.06, pu) * (1 - sstep4(0.94, 1, pu));
        const vis = edgeA * ovFade;
        if (vis < 0.01) continue;
        const glowK = 0.28 + 0.72 * (1 - tod.day * 0.78);
        const ft = B.n;
        const rxOff = -0.38 * w * pdir, ryOff = 0.22 * h;
        for (let k = 0; k < 26; k++) {
          const ut = pu - k * 85e-4;
          if (ut < 0) continue;
          const tx0 = x0 + (x1 - x0) * ut + pxShift;
          const ty0 = pyBase - 34 * Math.sin(Math.PI * ut) + ptiltSpan * (ut - 0.5) + 2.6 * Math.sin(t * 4.6 + ps * 2.1 + ut * 4);
          const sx = tx0 + cs * rxOff - sn * ryOff + (hsh2(k * 3.1 + ps) - 0.5) * (6 + k * 0.65);
          const sy = ty0 + sn * rxOff + cs * ryOff + k * 0.9 + Math.sin(t * 5.2 + k * 0.7) * 2.4;
          const fade = (1 - k / 26) * (0.45 + 0.55 * Math.sin(t * 7.5 + k * 1.9) * 0.5 + 0.27);
          const sz = (10 - k * 0.24) * (pscale / 0.32);
          const warm = k % 2 === 0;
          B.pushRot(sx, sy, 0, sz, sz, 0, 0, 1, 1, 1, warm ? 0.88 : 0.96, warm ? 0.5 : 0.84, fade * glowK * vis * 0.72);
        }
        spriteCmd(moteTex, ft, true);
        const nightA = 1 - tod.day * 0.85;
        if (nightA > 0.05) {
          const fb = B.n;
          B.pushRot(cx, cy, ang, w * 1.3, h * 2.2, 0, 0, 1, 1, 0.78, 0.88, 1, 0.14 * nightA * vis);
          spriteCmd(moteTex, fb, true);
        }
        const fs = B.n;
        const sr = mix3(0.22, 0.06, tod.night), sgCol = mix3(0.32, 0.09, tod.night), sb = mix3(0.46, 0.16, tod.night);
        const sa = mix3(0.74, 0.94, tod.night) * vis;
        const u0 = pdir > 0 ? 0 : 1, u1 = pdir > 0 ? 1 : 0;
        B.pushRot(cx, cy, ang, w, h, u0, 0, u1, 1, sr, sgCol, sb, sa);
        spriteCmd(christmasTex.sleighTex, fs, false);
        const fl = B.n;
        const lxLocal = -0.223 * w * pdir, lyLocal = -0.031 * h;
        const lx = cx + cs * lxLocal - sn * lyLocal, ly = cy + sn * lxLocal + cs * lyLocal;
        const rxLocal = 0.4251 * w * pdir, ryLocal = -0.1758 * h;
        const rx = cx + cs * rxLocal - sn * ryLocal, ry = cy + sn * rxLocal + cs * ryLocal;
        const rudPulse = 0.82 + 0.18 * Math.sin(t * 6.5 + ps);
        const scK = pscale / 0.32;
        B.pushRot(lx, ly, 0, 16 * scK, 16 * scK, 0, 0, 1, 1, 1, 0.82, 0.42, 0.42 * glowK * vis);
        B.pushRot(lx, ly, 0, 5 * scK, 5 * scK, 0, 0, 1, 1, 1, 0.95, 0.78, 0.88 * glowK * vis);
        B.pushRot(rx, ry, 0, 20 * scK, 20 * scK, 0, 0, 1, 1, 1, 0.16, 0.14, 0.68 * glowK * rudPulse * vis);
        B.pushRot(rx, ry, 0, 6.5 * scK, 6.5 * scK, 0, 0, 1, 1, 1, 0.48, 0.4, 0.98 * rudPulse * vis);
        spriteCmd(moteTex, fl, true);
      }
      B.em = 0;
    }
    const FW_PALS = [
      [[1, 0.9, 0.5], [1, 0.56, 0.16]],
      // champagne gold -> amber
      [[0.95, 0.98, 1], [0.52, 0.78, 1]],
      // pearl silver -> ice blue
      [[1, 0.72, 0.8], [1, 0.88, 0.56]],
      // rose gold -> champagne
      [[0.44, 1, 0.7], [1, 0.86, 0.42]],
      // emerald mint -> gold
      [[0.82, 0.58, 1], [0.96, 0.94, 1]],
      // lavender violet -> pearl
      [[1, 0.46, 0.38], [1, 0.84, 0.42]]
      // ruby coral -> gold
    ];
    const fwMotes = [];
    const fwStreaks = [];
    const fwStars = [];
    const fwGlints = [];
    function emitFireworks(tod, ov, wx, t, p) {
      if (season !== "newyear" && !forceFireworks) return;
      const vis = (forceFireworks ? 1 : sstep4(4.5, -2.5, tod.el)) * (1 - ov * 0.45);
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
        if (!finale && hsh2(s * 1.79 + 2.3) < 0.14) continue;
        const nShells = finale ? hsh2(s * 3.13 + 1.1) < 0.45 ? 3 : 2 : hsh2(s * 3.13 + 1.1) < 0.42 ? 2 : 1;
        for (let j = 0; j < nShells; j++) {
          const id = s * 13 + j * 7;
          const st = s * SL + j * (finale ? 0.55 : 0.95) + hsh2(id * 2.41 + 0.7) * (SL * 0.42);
          const kindRaw = hsh2(id * 5.17 + 3.1);
          const kind = finale && kindRaw > 0.62 ? 2 : kindRaw < 0.28 ? 0 : kindRaw < 0.5 ? 1 : kindRaw < 0.7 ? 2 : kindRaw < 0.85 ? 3 : 4;
          const riseDur = 0.85 + hsh2(id * 6.31 + 1.9) * 0.38;
          const burstDur = (kind === 2 ? 3.2 : 2.3) + hsh2(id * 7.73 + 4.1) * 0.65;
          const age = t - st;
          if (age < 0 || age > riseDur + burstDur) continue;
          const zone = hsh2(id * 9.13 + 2.7);
          const xStart = zone < 0.32 ? 160 + hsh2(id * 11.7 + 1) * 310 : zone < 0.88 ? 960 + hsh2(id * 11.7 + 1) * 800 : 560 + hsh2(id * 11.7 + 1) * 340;
          const dxLaunch = (hsh2(id * 13.1 + 5) - 0.5) * 90;
          const bx = xStart + dxLaunch;
          const by = zone >= 0.88 ? 90 + hsh2(id * 15.3 + 2) * 85 : 110 + hsh2(id * 15.3 + 2) * 180;
          const palIdx = kind === 2 ? 0 : Math.floor(hsh2(id * 17.9 + 6) * FW_PALS.length);
          const [c0, c1] = FW_PALS[palIdx];
          if (age < riseDur) {
            const u = age / riseDur;
            const arcBias = (hsh2(id * 19.3 + 8) - 0.5) * 28;
            const e = 1 - Math.pow(1 - u, 2.15);
            const rx = xStart + dxLaunch * u + Math.sin(u * Math.PI) * arcBias + skyShift;
            const ry = HOR + 18 + (by - (HOR + 18)) * e;
            const fadeIn = sstep4(0, 0.08, u);
            const ha = fadeIn * vis;
            fwMotes.push(rx, ry, 30, 30, c0[0], c0[1], c0[2], 0.42 * ha);
            fwStars.push(rx, ry, 9.5, 1, 0.97, 0.88, 0.95 * ha);
            for (let k = 1; k <= 12; k++) {
              const ut = u - k * 0.022;
              if (ut <= 0) continue;
              const et = 1 - Math.pow(1 - ut, 2.15);
              const tx = xStart + dxLaunch * ut + Math.sin(ut * Math.PI) * arcBias + skyShift;
              const ty = HOR + 18 + (by - (HOR + 18)) * et;
              const jx = (hsh2(k * 4.7 + id) - 0.5) * (2 + k * 0.7);
              const jy = k * 1.1;
              const ta = (1 - k / 13) * fadeIn * vis * 0.78;
              fwStars.push(tx + jx, ty + jy, Math.max(2.2, 6.2 - k * 0.34), 1, 0.86, 0.52, ta);
            }
            continue;
          }
          const bAge = age - riseDur;
          const bu = clamp4(bAge / burstDur);
          const burstX = bx + skyShift;
          const scale = (0.85 + hsh2(id * 21.1 + 3) * 0.38) * (kind === 2 ? 1.12 : 1);
          const flashEnv = Math.exp(-bAge * 5.6) * sstep4(0, 0.025, bAge);
          if (flashEnv > 8e-3) {
            fwMotes.push(burstX, by, 720 * scale, 720 * scale, c0[0], c0[1], c0[2], 0.16 * flashEnv * vis);
            fwMotes.push(burstX, by, 230 * scale, 230 * scale, 1, 0.98, 0.9, 0.65 * flashEnv * vis);
          }
          const drag = kind === 2 ? 1.32 : 1.68;
          const grav = kind === 2 ? 156 : 94;
          const dtTrail = kind === 2 ? 0.135 : 0.095;
          const baseV = (kind === 2 ? 250 : 285) * scale;
          const count = kind === 0 ? 54 : kind === 1 ? 60 : kind === 2 ? 50 : kind === 3 ? 48 : 46;
          const tiltA = (hsh2(id * 23.7 + 4) - 0.5) * 0.9;
          const tiltB = 0.36 + hsh2(id * 25.1 + 9) * 0.38;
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
              const ang = kk / 20 * Math.PI * 2 + hsh2(sh) * 0.22;
              dirX = Math.cos(ang);
              dirY = Math.sin(ang);
              dirZ = (hsh2(sh + 1) - 0.5) * 0.3;
              spdMul = 0.54 + hsh2(sh + 2) * 0.1;
              col0 = c1;
              col1 = c0;
            } else if (kind === 3 && k < 34) {
              const ang = k / 34 * Math.PI * 2 + hsh2(sh) * 0.08;
              const rx = Math.cos(ang), ry = Math.sin(ang) * tiltB;
              dirX = rx * Math.cos(tiltA) - ry * Math.sin(tiltA);
              dirY = rx * Math.sin(tiltA) + ry * Math.cos(tiltA);
              dirZ = Math.sin(ang) * 0.25;
              spdMul = 0.94 + hsh2(sh + 2) * 0.1;
            } else if (kind === 3) {
              const kk = k - 34;
              const z = 1 - (2 * kk + 1) / 14;
              const rad = Math.sqrt(Math.max(0, 1 - z * z));
              const th = kk * goldenAngle + hsh2(sh) * 0.4;
              dirX = Math.cos(th) * rad;
              dirY = Math.sin(th) * rad;
              dirZ = z;
              spdMul = 0.42 + hsh2(sh + 2) * 0.16;
              col0 = c1;
              col1 = c0;
            } else {
              const z = 1 - (2 * k + 1) / count;
              const rad = Math.sqrt(Math.max(0, 1 - z * z));
              const th = k * goldenAngle + (hsh2(sh) - 0.5) * 0.35;
              dirX = Math.cos(th) * rad;
              dirY = Math.sin(th) * rad;
              dirZ = z;
              spdMul = (kind === 2 ? 0.72 : 0.84) + hsh2(sh + 2) * 0.26;
            }
            const depthScale = 1 + 0.16 * dirZ;
            const vx = dirX * baseV * spdMul * depthScale;
            const vy = dirY * baseV * spdMul * depthScale;
            const sx = burstX + vx * df + windDx, sy = by + vy * df + gravDy;
            if (sx < -80 || sx > W + 80 || sy > HOR + 25) continue;
            const sx0 = burstX + vx * dfPrev + windDxPrev, sy0 = by + vy * dfPrev + gravDyPrev;
            const fade = Math.pow(1 - bu, kind === 2 ? 1.15 : 1.45) * sstep4(0, 0.04, bu);
            const twinkle = kind === 4 || bu > 0.55 ? 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (14 + hsh2(sh + 5) * 14) + sh), 1.6) : 1;
            const horizonFade = sstep4(HOR + 20, HOR - 50, sy);
            const al = fade * twinkle * horizonFade * vis;
            if (al < 0.015) continue;
            const colMix = sstep4(0.18, 0.82, bu);
            const cr = mix3(col0[0], col1[0], colMix);
            const cg = mix3(col0[1], col1[1], colMix);
            const cb = mix3(col0[2], col1[2], colMix);
            const dx = sx - sx0, dy = sy - sy0;
            const tLen = Math.hypot(dx, dy);
            if (tLen > 1.5) {
              fwStreaks.push(
                (sx + sx0) * 0.5,
                (sy + sy0) * 0.5,
                Math.atan2(dy, dx),
                Math.max(5, tLen * 1.18),
                (kind === 2 ? 4.2 : 3.2) * depthScale,
                cr,
                cg,
                cb,
                al * (kind === 2 ? 0.85 : 0.72)
              );
            }
            const headSz = (kind === 2 ? 5.2 : 6.4) * depthScale * (1 - 0.3 * bu);
            fwStars.push(sx, sy, headSz, mix3(1, cr, 0.35), mix3(1, cg, 0.35), mix3(1, cb, 0.35), al);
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
    function emitRain(wx, tod, t, p, depth, ang) {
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
    function emitSplashes(wx, tod, t, p) {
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
        const k = clamp4((sp.y - HOR) / (H - HOR));
        const sc = (0.45 + 1.15 * k) * sp.s * (0.5 + 0.8 * v);
        const a = wx.rain * Math.sin(Math.PI * v) * (0.28 + 0.35 * k) * lit;
        B.pushRot(px, sp.y, 0, 28 * sc, 14 * sc, 0, 0, 1, 1, 0.85, 0.92, 1, a);
      }
      spriteCmd(splashTex, f, true);
      B.em = 0;
    }
    function emitSnow(wx, tod, t, p, depth) {
      if (wx.snow < 0.01) return;
      B.em = 1;
      const f = B.n;
      const par = depth === 0 ? 0.22 : depth === 1 ? 0.62 : 1.15;
      const moonB = tod.moonA * tod.moonIllum;
      const nr = mix3(0.36, 0.56, moonB) + wx.flash * 0.45;
      const ng = mix3(0.46, 0.66, moonB) + wx.flash * 0.45;
      const nb = mix3(0.66, 0.84, moonB) + wx.flash * 0.45;
      const sr = clamp4(mix3(0.95, nr, tod.night));
      const sg = clamp4(mix3(0.97, ng, tod.night));
      const sb = clamp4(mix3(1, nb, tod.night));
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
    const effTod = {
      hour: 12,
      secs: 0,
      el: 0,
      day: 1,
      night: 0,
      warm: 0,
      golden: 0,
      stars: 0,
      fireflies: 0,
      meteors: 0,
      tint: [1, 1, 1],
      desat: 0,
      lift: [0, 0, 0],
      skyA: 0,
      skyTop: [0, 0, 0],
      skyMid: [0, 0, 0],
      skyHor: [0, 0, 0],
      sunX: 0,
      sunY: 0,
      sunA: 1,
      sunVis: 1,
      sunCol: [1, 1, 1],
      moonX: 0,
      moonY: 0,
      moonA: 0,
      moonPhase: 0,
      moonIllum: 0,
      fog: 0,
      fogCol: [0, 0, 0]
    };
    const _ovNightTop = [0, 0, 0], _ovNightMid = [0, 0, 0], _ovNightHor = [0, 0, 0];
    const _ovDayTop = [0, 0, 0], _ovDayMid = [0, 0, 0], _ovDayHor = [0, 0, 0];
    const _skyOvTop = [0, 0, 0], _skyOvMid = [0, 0, 0], _skyOvHor = [0, 0, 0];
    const _ovFogDay = [0, 0, 0], _ovFogCol = [0, 0, 0], _ovCol = [0, 0, 0];
    const _cOvBaseTop = [0.22, 0.27, 0.34], _cOvBaseMid = [0.36, 0.42, 0.49], _cOvBaseHor = [0.5, 0.56, 0.62];
    const _cOvSnowTop = [0.38, 0.44, 0.52], _cOvSnowMid = [0.52, 0.57, 0.64], _cOvSnowHor = [0.64, 0.69, 0.75];
    const _cOvDarkTop = [0.12, 0.15, 0.22], _cOvDarkMid = [0.22, 0.26, 0.34], _cOvDarkHor = [0.32, 0.37, 0.45];
    const _cFogDayA = [0.46, 0.52, 0.58], _cFogDayB = [0.24, 0.3, 0.38], _cFogNight = [0.1, 0.15, 0.25];
    const _cCloudDay = [0.52, 0.57, 0.64], _cCloudNight = [0, 0, 0];
    function render(t) {
      const baseTod = timeOfDay();
      const wx = weatherAt(t, baseTod, season);
      const ov = wx.overcast;
      const skyOv = wx.kind === "fog" ? ov * 0.35 : ov;
      const moonSkyGlow = baseTod.moonA * baseTod.moonIllum * baseTod.night;
      _ovNightTop[0] = 0.07 + 0.03 * moonSkyGlow;
      _ovNightTop[1] = 0.11 + 0.04 * moonSkyGlow;
      _ovNightTop[2] = 0.2 + 0.06 * moonSkyGlow;
      _ovNightMid[0] = 0.11 + 0.04 * moonSkyGlow;
      _ovNightMid[1] = 0.16 + 0.05 * moonSkyGlow;
      _ovNightMid[2] = 0.27 + 0.08 * moonSkyGlow;
      _ovNightHor[0] = 0.16 + 0.05 * moonSkyGlow;
      _ovNightHor[1] = 0.22 + 0.06 * moonSkyGlow;
      _ovNightHor[2] = 0.35 + 0.09 * moonSkyGlow;
      const stMix = Math.max(wx.storm, wx.snow);
      const snowing = wx.snow > 0.3;
      mix3Into2(_ovDayTop, _cOvBaseTop, snowing ? _cOvSnowTop : _cOvDarkTop, stMix);
      mix3Into2(_ovDayMid, _cOvBaseMid, snowing ? _cOvSnowMid : _cOvDarkMid, stMix);
      mix3Into2(_ovDayHor, _cOvBaseHor, snowing ? _cOvSnowHor : _cOvDarkHor, stMix);
      mix3Into2(_skyOvTop, _ovDayTop, _ovNightTop, baseTod.night);
      mix3Into2(_skyOvMid, _ovDayMid, _ovNightMid, baseTod.night);
      mix3Into2(_skyOvHor, _ovDayHor, _ovNightHor, baseTod.night);
      const tintMul = 1 - ov * 0.32 * (1 - baseTod.night * 0.72);
      effTod.tint[0] = baseTod.tint[0] * tintMul;
      effTod.tint[1] = baseTod.tint[1] * tintMul;
      effTod.tint[2] = baseTod.tint[2] * tintMul;
      const effFog = hasFogOverride() ? baseTod.fog : clamp4(Math.max(baseTod.fog, wx.fogBoost) + wx.fogBoost * 0.18, 0, 1);
      mix3Into2(_ovFogDay, _cFogDayA, _cFogDayB, wx.storm);
      mix3Into2(_ovFogCol, _ovFogDay, _cFogNight, baseTod.night);
      mix3Into2(effTod.fogCol, baseTod.fogCol, _ovFogCol, ov * 0.72);
      effTod.fogCol[0] = clamp4(effTod.fogCol[0] + wx.flash * 0.06);
      effTod.fogCol[1] = clamp4(effTod.fogCol[1] + wx.flash * 0.08);
      effTod.fogCol[2] = clamp4(effTod.fogCol[2] + wx.flash * 0.12);
      effTod.hour = baseTod.hour;
      effTod.secs = baseTod.secs;
      effTod.el = baseTod.el;
      effTod.day = baseTod.day;
      effTod.night = baseTod.night;
      effTod.warm = baseTod.warm;
      effTod.golden = baseTod.golden * (1 - ov * 0.85);
      effTod.desat = Math.max(baseTod.desat, ov * 0.45);
      effTod.lift[0] = baseTod.lift[0];
      effTod.lift[1] = baseTod.lift[1];
      effTod.lift[2] = baseTod.lift[2];
      effTod.skyA = Math.max(baseTod.skyA, ov * 0.94);
      mix3Into2(effTod.skyTop, baseTod.skyTop, _skyOvTop, ov * 0.85);
      mix3Into2(effTod.skyMid, baseTod.skyMid, _skyOvMid, ov * 0.85);
      mix3Into2(effTod.skyHor, baseTod.skyHor, _skyOvHor, ov * 0.85);
      effTod.sunX = baseTod.sunX;
      effTod.sunY = baseTod.sunY;
      effTod.sunA = baseTod.sunA * (1 - ov);
      effTod.sunVis = baseTod.sunVis * (1 - ov);
      effTod.sunCol[0] = baseTod.sunCol[0];
      effTod.sunCol[1] = baseTod.sunCol[1];
      effTod.sunCol[2] = baseTod.sunCol[2];
      effTod.stars = baseTod.stars * clamp4(Math.pow(1 - skyOv * 0.88, 0.7), 0, 1);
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
      const p = cam.p, z = cam.z, tm = modT2(t);
      const rainAng = -(0.06 + 0.24 * wx.windBoost + 0.09 * Math.max(0, wind(W * 0.5, t) * wx.windScale - 0.25));
      const rainSlope = -Math.tan(rainAng);
      if (prevT === null || t < prevT || t - prevT >= 1) {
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
      const shadowK = (0.3 + 0.7 * tod.day) * (1 - ov * 0.65), rayK = sstep4(-0.5, 4.5, tod.el) * (1 + 0.55 * tod.golden) * (1 - ov * 0.92);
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
        const ox = (shift % tileW + tileW) % tileW - tileW;
        const cA = (1 - 0.72 * tod.night) * (1 - ov * 0.75) * 0.85;
        if (cA > 0.01) {
          const cr = Math.min(1.06, 1 + 0.06 * tod.golden);
          const cg = 1 - 0.02 * tod.golden;
          const cb = mix3(1.04, 0.84, tod.golden);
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
        const cB = Math.min(1, cDark * mix3(1.14, 0.82, tod.golden));
        B.pushRect(-380 + drift - PAN * 0.05 * p, 0, cloudsW, cloudsH, 0, 0, 1, 1, cR, cG, cB, cAlpha);
        spriteCmd(cloudsT, f, false);
      }
      if (ov > 0.01) {
        B.em = 1;
        const f = B.n;
        const tileW = W;
        const shift = windTravel * 14 + boostTravel * 20 + gustTravel * 18 - PAN * 0.04 * p;
        const ox = (shift % tileW + tileW) % tileW - tileW;
        _cCloudNight[0] = 0.1 + 0.04 * moonSkyGlow;
        _cCloudNight[1] = 0.15 + 0.05 * moonSkyGlow;
        _cCloudNight[2] = 0.26 + 0.08 * moonSkyGlow;
        mix3Into2(_ovCol, _cCloudDay, _cCloudNight, tod.night);
        const oa = ov * (0.58 + 0.26 * wx.storm);
        B.pushRect(ox, 0, tileW, HOR + 40, 0, 0, 1, 1, _ovCol[0], _ovCol[1], _ovCol[2], oa);
        B.pushRect(ox + tileW, 0, tileW, HOR + 40, 0, 0, 1, 1, _ovCol[0], _ovCol[1], _ovCol[2], oa);
        spriteCmd(overcastTex, f, false);
        B.em = 0;
      }
      if (tod.moonA > 3e-3 && tod.moonY < HOR + 55) {
        B.em = 1;
        const f = B.n;
        const mx = tod.moonX + skyX, my = tod.moonY;
        const scA = tod.moonA * mix3(0.22, 1, tod.night) * (0.38 + 0.62 * tod.moonIllum) * (0.22 + 0.28 * ov);
        B.pushRot(mx, my, 0, 560, 560, 0, 0, 1, 1, 0.55, 0.72, 1, scA * 0.34);
        B.pushRot(mx, my, 0, 230, 230, 0, 0, 1, 1, 0.84, 0.92, 1, scA * 0.42);
        spriteCmd(moonHaloTex, f, true);
        B.em = 0;
      }
      emitLightning(wx);
      emitFireworks(tod, ov, wx, t, p);
      emitSantaSleigh(tod, ov, t, p);
      emitBats(tod, t, p, true);
      emitBirds(tod, wx, t, p);
      {
        const rbRaw = forceRainbow ? 0.9 : clamp4((rainMemory - 0.14) / 0.5) * (1 - clamp4(wx.rain * 3)) * sstep4(3, 18, tod.el) * (1 - sstep4(0.62, 0.9, ov)) * tod.day;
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
      emitPumpkins(tod, t, p, "L23");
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
      emitPumpkins(tod, t, p, "L2");
      grassCmd(G.midFront);
      emitFlowers(FL.midFront, t, p, wx);
      emitFireflies(tod, t, p, false);
      emitFog(tod.fog, tod.fogCol, p, 3);
      emitRain(wx, tod, t, p, 1, rainAng);
      emitSnow(wx, tod, t, p, 1);
      if (rayK > 2e-3) {
        const k = 0.5 + 0.5 * Math.sin(2 * Math.PI * tm / 12), shim = 0.84 + 0.16 * noise1(t * 1.1);
        const rx = -PAN * 0.05 * p + 6 * Math.sin(t * 0.3) + (tod.sunX - SUN2.x) * 0.55;
        const ry = Math.max(0, (tod.sunY - SUN2.y) * 0.55);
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
      emitPumpkins(tod, t, p, "L1");
      grassCmd(G.frontB);
      emitFlowers(FL.frontB, t, p, wx);
      emitSplashes(wx, tod, t, p);
      grassCmd(G.fg);
      emitFlowers(FL.fg, t, p, wx);
      emitMotes(t, p, sstep4(0, 10, tod.el) * (1 - ov) * (1 - wx.rain), tod.golden);
      emitDandelionSeeds(tod, wx, t, p);
      emitFireflies(tod, t, p, true);
      emitRain(wx, tod, t, p, 2, rainAng);
      emitSnow(wx, tod, t, p, 2);
      if (B.n > instBufCap) {
        try {
          instBuf.destroy();
        } catch {
        }
        instBufCap = Math.ceil(B.n * 1.25 / 256) * 256;
        instBuf = device.createBuffer({ size: instBufCap * 64, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      }
      if (B.n > 0) {
        device.queue.writeBuffer(instBuf, 0, B.data.subarray(0, B.n * 16));
      }
      const enc = device.createCommandEncoder();
      const scenePass = enc.beginRenderPass({
        colorAttachments: [{
          view: sceneView,
          loadOp: "clear",
          storeOp: "store",
          clearValue: { r: 0.55, g: 0.72, b: 0.8, a: 1 }
        }]
      });
      scenePass.setBindGroup(0, globalsBG);
      let curPipe = null;
      for (let ci = 0; ci < cmdLen; ci++) {
        const cmd = cmdPool[ci];
        if (cmd.type === "sprite") {
          const pipe = cmd.add ? spriteAdd : spriteAlpha;
          if (curPipe !== pipe) {
            scenePass.setPipeline(pipe);
            curPipe = pipe;
          }
          scenePass.setVertexBuffer(0, instBuf);
          scenePass.setBindGroup(1, cmd.tex.bg);
          scenePass.draw(6, cmd.count, 0, cmd.first);
        } else {
          if (curPipe !== grassPipe) {
            scenePass.setPipeline(grassPipe);
            curPipe = grassPipe;
          }
          scenePass.setVertexBuffer(0, tplBuf);
          scenePass.setVertexBuffer(1, cmd.layer.buf);
          scenePass.setIndexBuffer(idxBuf, "uint16");
          scenePass.drawIndexed(idxLen, cmd.layer.count, 0, 0, 0);
        }
      }
      scenePass.end();
      const bp = enc.beginRenderPass({ colorAttachments: [{ view: bloomAView, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      bp.setPipeline(brightPipe);
      bp.setBindGroup(0, globalsBG);
      bp.setBindGroup(1, brightBG);
      bp.draw(3);
      bp.end();
      const bhp = enc.beginRenderPass({ colorAttachments: [{ view: bloomBView, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      bhp.setPipeline(blurHPipe);
      bhp.setBindGroup(0, globalsBG);
      bhp.setBindGroup(1, blurHBG);
      bhp.draw(3);
      bhp.end();
      const bvp = enc.beginRenderPass({ colorAttachments: [{ view: bloomAView, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      bvp.setPipeline(blurVPipe);
      bvp.setBindGroup(0, globalsBG);
      bvp.setBindGroup(1, blurVBG);
      bvp.draw(3);
      bvp.end();
      const dhp = enc.beginRenderPass({ colorAttachments: [{ view: dofTempView, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      dhp.setPipeline(dofHPipe);
      dhp.setBindGroup(0, globalsBG);
      dhp.setBindGroup(1, dofHBG);
      dhp.draw(3);
      dhp.end();
      const dvp = enc.beginRenderPass({ colorAttachments: [{ view: dofView, loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      dvp.setPipeline(dofVPipe);
      dvp.setBindGroup(0, globalsBG);
      dvp.setBindGroup(1, dofVBG);
      dvp.draw(3);
      dvp.end();
      const fp = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: "clear", storeOp: "store", clearValue: { r: 0, g: 0, b: 0, a: 1 } }] });
      fp.setPipeline(finalPipe);
      fp.setBindGroup(0, globalsBG);
      fp.setBindGroup(1, finalBG);
      fp.draw(3);
      fp.end();
      device.queue.submit([enc.finish()]);
    }
    window.__memStats = () => {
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
        lastInstances: B.n
      };
    };
    return {
      render,
      ready: () => device.queue.onSubmittedWorkDone(),
      setBloom: (v) => {
        bloomF = clamp4(v, 0, 1);
      },
      setFlowerColors: applyFlowerColors,
      setWildlife: (enabled2) => {
        wildlifeEnabled2 = Boolean(enabled2);
      },
      destroy: (keepCore = false) => {
        try {
          instBuf.destroy();
        } catch {
        }
        for (const tex of sceneTextures) {
          try {
            tex.destroy();
          } catch {
          }
        }
        for (const buf of sceneBuffers) {
          try {
            buf.destroy();
          } catch {
          }
        }
        sceneTextures.length = 0;
        sceneBuffers.length = 0;
        if (!keepCore) {
          for (const tex of coreTextures) {
            try {
              tex.destroy();
            } catch {
            }
          }
          for (const buf of coreBuffers) {
            try {
              buf.destroy();
            } catch {
            }
          }
          coreTextures.length = 0;
          coreBuffers.length = 0;
          try {
            device.destroy();
          } catch {
          }
        }
      }
    };
  }

  // src/anime/hillside/weatherApi.ts
  var CACHE_TTL_MS = 30 * 60 * 1e3;
  var GEO_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
  var RETRY_MS = 5 * 60 * 1e3;
  var WEATHER_CACHE_KEY = "colina_weather_cache_v1";
  var GEO_CACHE_KEY = "colina_geo_cache_v1";
  var memStore = /* @__PURE__ */ new Map();
  function readStore(key) {
    try {
      const v = window.localStorage.getItem(key);
      if (v !== null) return v;
    } catch {
    }
    return memStore.get(key) ?? null;
  }
  function writeStore(key, val) {
    memStore.set(key, val);
    try {
      window.localStorage.setItem(key, val);
    } catch {
    }
  }
  var clamp5 = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  async function fetchJson(url, timeoutMs = 1e4) {
    const ac = new AbortController();
    const id = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(id);
    }
  }
  function windScaleFromWeather(kind, windKmh, rain) {
    const calmToBreeze = clamp5(windKmh / 18, 0, 1);
    const strongWind = clamp5((windKmh - 18) / 36, 0, 1);
    const baseScale = 0.25 + 0.75 * calmToBreeze + 1.05 * strongWind;
    if (kind === "storm") return Math.max(baseScale, 1.68);
    if (kind === "rain") return Math.max(baseScale, 1.15 + 0.32 * rain);
    if (kind === "snow") return clamp5(Math.max(0.45, baseScale * 0.85), 0.4, 1.55);
    if (kind === "fog") return Math.min(baseScale, 0.52);
    return baseScale;
  }
  function readWeatherCache() {
    const raw = readStore(WEATHER_CACHE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" && typeof parsed.fetchedAt === "number") {
        if (typeof parsed.windScale !== "number") {
          parsed.windScale = windScaleFromWeather(parsed.kind ?? "clear", Number(parsed.windKmh ?? 12), Number(parsed.rain ?? 0));
        }
        return parsed;
      }
    } catch {
    }
    return null;
  }
  function writeWeatherCache(w) {
    try {
      writeStore(WEATHER_CACHE_KEY, JSON.stringify({ ...w, fromCache: true }));
    } catch {
    }
  }
  function readGeoCache(cityKey) {
    const raw = readStore(GEO_CACHE_KEY);
    if (!raw) return null;
    try {
      const map = JSON.parse(raw);
      const hit = map?.[cityKey];
      if (hit && Date.now() - hit.fetchedAt < GEO_TTL_MS) return hit;
    } catch {
    }
    return null;
  }
  function writeGeoCache(cityKey, entry) {
    try {
      const raw = readStore(GEO_CACHE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      const keys = Object.keys(map);
      if (keys.length >= 10) delete map[keys[0]];
      map[cityKey] = entry;
      writeStore(GEO_CACHE_KEY, JSON.stringify(map));
    } catch {
    }
  }
  function mapOpenMeteo(cur2, city, lat2, lon2, fetchedAt, fromCache) {
    const wmoCode = Number(cur2?.weather_code ?? 0);
    const cloudCover = clamp5(Number(cur2?.cloud_cover ?? 0), 0, 100);
    const precip = Math.max(0, Number(cur2?.precipitation ?? 0));
    const rainMm = Math.max(0, Number(cur2?.rain ?? 0));
    const snowCm = Math.max(0, Number(cur2?.snowfall ?? 0));
    const windKmh = Math.max(0, Number(cur2?.wind_speed_10m ?? 0));
    const tempC = Number(cur2?.temperature_2m ?? 20);
    const cloud01 = cloudCover / 100;
    const wind01 = clamp5((windKmh - 8) / 42, 0, 1);
    let kind = "clear";
    let overcast = cloud01 * 0.55;
    let rain = 0;
    let storm = 0;
    let snow = 0;
    let fogBoost = 0;
    let windBoost = wind01 * 0.55;
    if (wmoCode === 95 || wmoCode === 96 || wmoCode === 99) {
      kind = "storm";
      storm = wmoCode === 99 ? 1 : 0.88;
      rain = clamp5(Math.max(0.75, (rainMm + precip) / 6), 0.75, 1);
      overcast = Math.max(0.88, cloud01);
      fogBoost = 0.68;
      windBoost = Math.max(0.75, wind01);
    } else if (wmoCode >= 71 && wmoCode <= 77 || wmoCode === 85 || wmoCode === 86 || snowCm > 0.05) {
      kind = "snow";
      const heavy = wmoCode === 75 || wmoCode === 86 ? 0.95 : wmoCode === 73 ? 0.72 : 0.52;
      snow = clamp5(Math.max(heavy, snowCm / 1.5), 0.45, 1);
      overcast = Math.max(0.5, cloud01 * 0.85);
      fogBoost = 0.52;
      windBoost = Math.max(0.1, wind01 * 0.55);
    } else if (wmoCode >= 51 && wmoCode <= 67 || wmoCode >= 80 && wmoCode <= 82 || rainMm > 0.05 || precip > 0.1) {
      kind = "rain";
      const baseR = wmoCode === 65 || wmoCode === 82 ? 0.92 : wmoCode === 63 || wmoCode === 81 || wmoCode === 55 ? 0.72 : wmoCode >= 51 && wmoCode <= 57 ? 0.42 : 0.58;
      rain = clamp5(Math.max(baseR, (rainMm + precip) / 5), 0.38, 1);
      overcast = Math.max(0.65, cloud01 * 0.92);
      fogBoost = 0.45 + 0.25 * rain;
      windBoost = Math.max(0.25, wind01 * 0.75);
    } else if (wmoCode === 45 || wmoCode === 48) {
      kind = "fog";
      fogBoost = wmoCode === 48 ? 0.95 : 0.86;
      overcast = Math.max(0.32, cloud01 * 0.65);
      windBoost = wind01 * 0.12;
    } else {
      kind = "clear";
      overcast = wmoCode === 3 ? Math.max(0.42, cloud01 * 0.75) : cloud01 * 0.45;
      fogBoost = wmoCode === 3 ? 0.25 : 0;
    }
    const windScale = windScaleFromWeather(kind, windKmh, rain);
    return {
      kind,
      overcast,
      rain,
      storm,
      snow,
      fogBoost,
      windBoost,
      windScale,
      tempC,
      wmoCode,
      cloudCover,
      windKmh,
      city,
      lat: lat2,
      lon: lon2,
      fetchedAt,
      fromCache
    };
  }
  var cfgCity = "";
  var cfgLat = -23.55;
  var cfgLon = -46.63;
  var enabled = false;
  var paused = false;
  var onUpdateCb;
  var onCoordsCb;
  var snapshot = null;
  var timerId = null;
  var debounceId = null;
  var syncSeq = 0;
  function clearTimers() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }
  function scheduleNext(delayMs) {
    clearTimers();
    if (!enabled || paused) return;
    timerId = window.setTimeout(() => {
      void syncNow();
    }, Math.max(1e3, delayMs));
  }
  async function resolveCoords() {
    const q = cfgCity.trim();
    if (!q) return { lat: cfgLat, lon: cfgLon, label: "" };
    const key = q.toLowerCase();
    const cached = readGeoCache(key);
    if (cached) {
      onCoordsCb?.(cached.lat, cached.lon, cached.label);
      return cached;
    }
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=pt&format=json`;
    const data = await fetchJson(url);
    const first = data?.results?.[0];
    if (first && isFinite(Number(first.latitude)) && isFinite(Number(first.longitude))) {
      const entry = {
        lat: Number(first.latitude),
        lon: Number(first.longitude),
        label: String(first.name || q),
        fetchedAt: Date.now()
      };
      writeGeoCache(key, entry);
      cfgLat = entry.lat;
      cfgLon = entry.lon;
      onCoordsCb?.(entry.lat, entry.lon, entry.label);
      return entry;
    }
    return { lat: cfgLat, lon: cfgLon, label: q };
  }
  async function syncNow() {
    if (!enabled || paused) return;
    const seq = ++syncSeq;
    clearTimers();
    let targetLat = cfgLat;
    let targetLon = cfgLon;
    let cityLabel = cfgCity.trim();
    try {
      if (cityLabel) {
        const geo = await resolveCoords();
        if (seq !== syncSeq || !enabled) return;
        targetLat = geo.lat;
        targetLon = geo.lon;
        if (geo.label) cityLabel = geo.label;
      }
      const cached = readWeatherCache();
      const coordsMatch = cached && Math.abs(cached.lat - targetLat) < 0.05 && Math.abs(cached.lon - targetLon) < 0.05;
      const age = cached ? Date.now() - cached.fetchedAt : Infinity;
      if (coordsMatch && cached && age < CACHE_TTL_MS) {
        snapshot = { ...cached, city: cityLabel || cached.city, fromCache: true };
        onUpdateCb?.(snapshot);
        scheduleNext(CACHE_TTL_MS - age);
        return;
      }
      if (coordsMatch && cached) {
        snapshot = { ...cached, city: cityLabel || cached.city, fromCache: true };
        onUpdateCb?.(snapshot);
      }
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat.toFixed(4)}&longitude=${targetLon.toFixed(4)}&current=weather_code,cloud_cover,precipitation,rain,snowfall,wind_speed_10m,temperature_2m&timezone=auto`;
      const json = await fetchJson(url);
      if (seq !== syncSeq || !enabled) return;
      if (json?.current) {
        const now = Date.now();
        const live = mapOpenMeteo(json.current, cityLabel || cached?.city || "", targetLat, targetLon, now, false);
        snapshot = live;
        writeWeatherCache(live);
        onUpdateCb?.(live);
        scheduleNext(CACHE_TTL_MS);
        return;
      }
      scheduleNext(RETRY_MS);
    } catch (err) {
      if (seq !== syncSeq || !enabled) return;
      console.warn("[weatherApi]", err);
      scheduleNext(RETRY_MS);
    }
  }
  function configureWeatherApi(opts) {
    let coordsChanged = false;
    if (opts.city !== void 0 && opts.city !== cfgCity) {
      cfgCity = opts.city;
      coordsChanged = true;
    }
    if (opts.lat !== void 0 && isFinite(opts.lat) && Math.abs(opts.lat - cfgLat) > 1e-4) {
      cfgLat = opts.lat;
      coordsChanged = true;
    }
    if (opts.lon !== void 0 && isFinite(opts.lon) && Math.abs(opts.lon - cfgLon) > 1e-4) {
      cfgLon = opts.lon;
      coordsChanged = true;
    }
    if (opts.onUpdate) onUpdateCb = opts.onUpdate;
    if (opts.onCoords) onCoordsCb = opts.onCoords;
    const wasEnabled = enabled;
    if (opts.enabled !== void 0) enabled = opts.enabled;
    if (!enabled) {
      if (debounceId !== null) {
        clearTimeout(debounceId);
        debounceId = null;
      }
      clearTimers();
      syncSeq++;
      return;
    }
    if (!wasEnabled) {
      void syncNow();
    } else if (coordsChanged) {
      if (debounceId !== null) clearTimeout(debounceId);
      debounceId = window.setTimeout(() => {
        debounceId = null;
        void syncNow();
      }, 700);
    }
  }
  function setWeatherApiEnabled(val) {
    configureWeatherApi({ enabled: val });
  }
  function setWeatherApiPaused(val) {
    if (paused === val) return;
    paused = val;
    if (paused) {
      clearTimers();
      return;
    }
    if (!enabled) return;
    const age = snapshot ? Date.now() - snapshot.fetchedAt : Infinity;
    if (age >= CACHE_TTL_MS) void syncNow();
    else scheduleNext(CACHE_TTL_MS - age);
  }
  function getLiveWeatherSnapshot() {
    return snapshot;
  }

  // src/ui/clock.ts
  var VALID_POS = /* @__PURE__ */ new Set([
    "top-left",
    "top-center",
    "top-right",
    "center-left",
    "center",
    "center-right",
    "bottom-left",
    "bottom-center",
    "bottom-right"
  ]);
  function parseClockPos(raw) {
    const s = (raw ?? "").trim().toLowerCase();
    return VALID_POS.has(s) ? s : "top-right";
  }
  function parseClockLang(raw) {
    const s = (raw ?? "").trim().toLowerCase().replace(/_/g, "-");
    if (!s) return "pt-BR";
    if (s === "auto" || s === "system") return "auto";
    if (s === "pt-br" || s === "pt" || s.startsWith("pt-")) return "pt-BR";
    if (s === "zh-tw" || s === "zh-hk" || s === "zh-mo" || s.includes("hant")) return "zh-TW";
    if (s === "zh" || s.startsWith("zh-")) return "zh-CN";
    const base2 = s.split("-")[0];
    if (base2 === "en" || base2 === "es" || base2 === "fr" || base2 === "de" || base2 === "it" || base2 === "ja" || base2 === "ko" || base2 === "ru") {
      return base2;
    }
    return "pt-BR";
  }
  var ICONS = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8a7.8 7.8 0 1 0 9.6 9.6Z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 17.5h10.4a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-1.4A3.8 3.8 0 0 0 6.8 17.5Z"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 12.2h11.6a3.1 3.1 0 0 0 .3-6.2 4.5 4.5 0 0 0-8.6-1.2 3.3 3.3 0 0 0-3.3 7.4Z"/><path d="M4.5 15.8h15M6.5 19.2h11"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 14h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 14Z"/><path d="M8.5 17.2 7.2 20.4M12.5 17.2 11.2 20.4M16.5 17.2 15.2 20.4"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.6h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 13.6Z"/><path d="m12.8 14.2-2.2 3.6h3l-1.8 3.6"/></svg>',
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.8h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 13.8Z"/><circle cx="8.5" cy="17.8" r=".8" fill="currentColor"/><circle cx="12.2" cy="19.6" r=".8" fill="currentColor"/><circle cx="15.8" cy="17.8" r=".8" fill="currentColor"/></svg>'
  };
  var WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "s\xE1b"];
  var MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var WEATHER_TEXT = {
    "pt-BR": { clear: "limpo", fog: "neblina", rain: "chuva", storm: "tempestade", snow: "neve" },
    en: { clear: "clear", fog: "fog", rain: "rain", storm: "storm", snow: "snow" },
    es: { clear: "despejado", fog: "niebla", rain: "lluvia", storm: "tormenta", snow: "nieve" },
    fr: { clear: "clair", fog: "brouillard", rain: "pluie", storm: "orage", snow: "neige" },
    de: { clear: "klar", fog: "Nebel", rain: "Regen", storm: "Gewitter", snow: "Schnee" },
    it: { clear: "sereno", fog: "nebbia", rain: "pioggia", storm: "temporale", snow: "neve" },
    ja: { clear: "\u6674\u308C", fog: "\u9727", rain: "\u96E8", storm: "\u5D50", snow: "\u96EA" },
    ko: { clear: "\uB9D1\uC74C", fog: "\uC548\uAC1C", rain: "\uBE44", storm: "\uD3ED\uD48D", snow: "\uB208" },
    "zh-CN": { clear: "\u6674\u6717", fog: "\u96FE", rain: "\u96E8", storm: "\u96F7\u66B4", snow: "\u96EA" },
    "zh-TW": { clear: "\u6674\u6717", fog: "\u9727", rain: "\u96E8", storm: "\u96F7\u66B4", snow: "\u96EA" },
    ru: { clear: "\u044F\u0441\u043D\u043E", fog: "\u0442\u0443\u043C\u0430\u043D", rain: "\u0434\u043E\u0436\u0434\u044C", storm: "\u0433\u0440\u043E\u0437\u0430", snow: "\u0441\u043D\u0435\u0433" }
  };
  var INTL_LOCALE = {
    "pt-BR": "pt-BR",
    en: "en-US",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    ja: "ja-JP",
    ko: "ko-KR",
    "zh-CN": "zh-CN",
    "zh-TW": "zh-TW",
    ru: "ru-RU"
  };
  var dateFormatCache = /* @__PURE__ */ new Map();
  function getSystemLocale() {
    if (typeof navigator === "undefined") return "pt-BR";
    return navigator.language || navigator.languages?.[0] || "pt-BR";
  }
  function resolveLang(lang) {
    if (lang !== "auto") {
      return { locale: INTL_LOCALE[lang], dictLang: lang };
    }
    const sys = getSystemLocale();
    const norm2 = sys.trim().toLowerCase().replace(/_/g, "-");
    if (norm2 === "pt" || norm2.startsWith("pt-")) return { locale: sys, dictLang: "pt-BR" };
    if (norm2 === "zh-tw" || norm2 === "zh-hk" || norm2 === "zh-mo" || norm2.includes("hant")) return { locale: sys, dictLang: "zh-TW" };
    if (norm2 === "zh" || norm2.startsWith("zh-")) return { locale: sys, dictLang: "zh-CN" };
    const base2 = norm2.split("-")[0];
    if (base2 === "en" || base2 === "es" || base2 === "fr" || base2 === "de" || base2 === "it" || base2 === "ja" || base2 === "ko" || base2 === "ru") {
      return { locale: sys, dictLang: base2 };
    }
    return { locale: sys, dictLang: "en" };
  }
  function formatClockDate(now, locale, dictLang) {
    if (dictLang === "pt-BR") {
      return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    }
    try {
      let fmt = dateFormatCache.get(locale);
      if (!fmt) {
        fmt = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" });
        dateFormatCache.set(locale, fmt);
      }
      return fmt.format(now);
    } catch {
      return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    }
  }
  function moonPhaseSvg(phase, south = false) {
    const p = (phase % 1 + 1) % 1;
    const r = 7.4;
    const cx = 12, cy = 12;
    const ring = `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="currentColor" stroke-opacity="0.34" stroke-width="1.2"/>`;
    if (p < 0.03 || p > 0.97) {
      return `<svg viewBox="0 0 24 24" fill="none">${ring}<circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="currentColor" fill-opacity="0.12"/></svg>`;
    }
    if (Math.abs(p - 0.5) < 0.03) {
      return `<svg viewBox="0 0 24 24" fill="none"><circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor" fill-opacity="0.92"/></svg>`;
    }
    const waxing = p < 0.5;
    const limbRight = south ? !waxing : waxing;
    const illum = (1 - Math.cos(2 * Math.PI * p)) * 0.5;
    const rx = Math.max(0.12, Math.abs(Math.cos(2 * Math.PI * p)) * r);
    const limbSweep = limbRight ? 1 : 0;
    const termSweep = illum < 0.5 ? limbRight ? 0 : 1 : limbRight ? 1 : 0;
    const y0 = (cy - r).toFixed(2), y1 = (cy + r).toFixed(2);
    const d = `M ${cx} ${y0} A ${r} ${r} 0 0 ${limbSweep} ${cx} ${y1} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${y0} Z`;
    return `<svg viewBox="0 0 24 24" fill="none">${ring}<path d="${d}" fill="currentColor" fill-opacity="0.92"/></svg>`;
  }
  function pickIcon(kind, overcast, isNight) {
    if (kind === "storm" || kind === "rain" || kind === "snow" || kind === "fog") return kind;
    if (overcast >= 0.35) return "cloud";
    return isNight ? "moon" : "sun";
  }
  function createClockWidget(el) {
    const cfg = {
      show: true,
      pos: "top-right",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      format24h: true,
      lang: "pt-BR",
      unit: "c"
    };
    let timeMain = null;
    let ampmEl = null;
    let dateEl = null;
    let icoEl = null;
    let tempEl = null;
    let lastIconKey = "";
    let lastTimeStr = "";
    let lastAmpmStr = "";
    let lastAmpmShow = null;
    let lastDateStr = "";
    let lastTempStr = "";
    let lastClassName = "";
    let lastScale = NaN;
    let lastOx = NaN;
    let lastOy = NaN;
    let lastWx = { kind: "clear", overcast: 0, isNight: false, tempC: null, label: "limpo" };
    if (el) {
      const timeDiv = document.createElement("div");
      timeDiv.className = "clk-time";
      timeMain = document.createTextNode("00:00");
      ampmEl = document.createElement("span");
      ampmEl.className = "clk-ampm";
      timeDiv.append(timeMain, ampmEl);
      const metaDiv = document.createElement("div");
      metaDiv.className = "clk-meta";
      dateEl = document.createElement("span");
      dateEl.className = "clk-date";
      const sep = document.createElement("span");
      sep.className = "clk-sep";
      const wxWrap = document.createElement("span");
      wxWrap.className = "clk-wx";
      icoEl = document.createElement("span");
      icoEl.className = "clk-ico";
      tempEl = document.createElement("span");
      tempEl.className = "clk-temp";
      wxWrap.append(icoEl, tempEl);
      metaDiv.append(dateEl, sep, wxWrap);
      el.textContent = "";
      el.append(timeDiv, metaDiv);
    }
    function renderText() {
      if (!el || !cfg.show || !timeMain || !ampmEl || !dateEl || !icoEl || !tempEl) return;
      const now = /* @__PURE__ */ new Date();
      const h24 = now.getHours();
      const min = String(now.getMinutes()).padStart(2, "0");
      let timeStr, ampmStr, ampmShow;
      if (cfg.format24h) {
        timeStr = `${String(h24).padStart(2, "0")}:${min}`;
        ampmStr = "";
        ampmShow = false;
      } else {
        const h12 = h24 % 12 || 12;
        timeStr = `${h12}:${min}`;
        ampmStr = h24 >= 12 ? "pm" : "am";
        ampmShow = true;
      }
      if (timeStr !== lastTimeStr) {
        timeMain.nodeValue = timeStr;
        lastTimeStr = timeStr;
      }
      if (ampmStr !== lastAmpmStr) {
        ampmEl.textContent = ampmStr;
        lastAmpmStr = ampmStr;
      }
      if (ampmShow !== lastAmpmShow) {
        ampmEl.style.display = ampmShow ? "inline" : "none";
        lastAmpmShow = ampmShow;
      }
      const { locale, dictLang } = resolveLang(cfg.lang);
      const dateStr = formatClockDate(now, locale, dictLang);
      if (dateStr !== lastDateStr) {
        dateEl.textContent = dateStr;
        lastDateStr = dateStr;
      }
      const iconKey = pickIcon(lastWx.kind, lastWx.overcast, lastWx.isNight);
      const moonBucket = iconKey === "moon" && lastWx.moonPhase !== void 0 ? `moon:${Math.round((lastWx.moonPhase % 1 + 1) % 1 * 28)}:${lastWx.isSouth ? 1 : 0}` : iconKey;
      if (moonBucket !== lastIconKey) {
        lastIconKey = moonBucket;
        icoEl.innerHTML = iconKey === "moon" && lastWx.moonPhase !== void 0 ? moonPhaseSvg(lastWx.moonPhase, lastWx.isSouth) : ICONS[iconKey];
      }
      const tempStr = lastWx.tempC !== null && isFinite(lastWx.tempC) ? `${cfg.unit === "f" ? Math.round(lastWx.tempC * 9 / 5 + 32) : Math.round(lastWx.tempC)}\xB0${cfg.unit === "f" ? "F" : "C"}` : WEATHER_TEXT[dictLang]?.[lastWx.kind] ?? lastWx.label ?? "";
      if (tempStr !== lastTempStr) {
        tempEl.textContent = tempStr;
        lastTempStr = tempStr;
      }
    }
    function syncStyle() {
      if (!el) return;
      const mood = lastWx.isNight ? " is-night" : (lastWx.golden ?? 0) > 0.35 ? " is-golden" : "";
      const cls = `pos-${cfg.pos}${cfg.show ? "" : " hide"}${mood}`;
      if (cls !== lastClassName) {
        el.className = cls;
        lastClassName = cls;
      }
      if (cfg.scale !== lastScale) {
        el.style.setProperty("--clk-scale", String(cfg.scale));
        lastScale = cfg.scale;
      }
      if (cfg.offsetX !== lastOx) {
        el.style.setProperty("--clk-ox", `${cfg.offsetX}vw`);
        lastOx = cfg.offsetX;
      }
      if (cfg.offsetY !== lastOy) {
        el.style.setProperty("--clk-oy", `${cfg.offsetY}vh`);
        lastOy = cfg.offsetY;
      }
    }
    function applyConfig(partial) {
      if (partial.show !== void 0) cfg.show = partial.show;
      if (partial.pos !== void 0) cfg.pos = partial.pos;
      if (partial.scale !== void 0 && isFinite(partial.scale)) cfg.scale = Math.max(0.6, Math.min(1.6, partial.scale));
      if (partial.offsetX !== void 0 && isFinite(partial.offsetX)) cfg.offsetX = Math.max(-20, Math.min(20, partial.offsetX));
      if (partial.offsetY !== void 0 && isFinite(partial.offsetY)) cfg.offsetY = Math.max(-20, Math.min(20, partial.offsetY));
      if (partial.format24h !== void 0) cfg.format24h = partial.format24h;
      if (partial.lang !== void 0) cfg.lang = partial.lang;
      if (partial.unit !== void 0) cfg.unit = partial.unit;
      syncStyle();
      renderText();
    }
    function update(wx) {
      lastWx.kind = wx.kind;
      lastWx.overcast = wx.overcast;
      lastWx.isNight = wx.isNight;
      lastWx.golden = wx.golden;
      lastWx.moonPhase = wx.moonPhase;
      lastWx.isSouth = wx.isSouth;
      lastWx.tempC = wx.tempC;
      lastWx.label = wx.label;
      syncStyle();
      renderText();
    }
    syncStyle();
    return { applyConfig, update };
  }

  // src/main.ts
  var canvas = document.getElementById("stage");
  canvas.width = W;
  canvas.height = H;
  var params = new URLSearchParams(location.search);
  var fixedT = params.has("t") ? parseFloat(params.get("t")) : null;
  var loader = document.getElementById("loader");
  var hud = document.getElementById("hud");
  var clockWidget = createClockWidget(document.getElementById("clock"));
  clockWidget.applyConfig({
    show: params.get("clock") !== "0",
    pos: parseClockPos(params.get("clockpos")),
    scale: params.has("clockscale") && isFinite(parseFloat(params.get("clockscale"))) ? parseFloat(params.get("clockscale")) / 100 : 1,
    format24h: params.get("clock24h") !== "0",
    lang: parseClockLang(params.get("clocklang") ?? params.get("lang")),
    unit: params.get("tempunit")?.toLowerCase() === "f" ? "f" : "c"
  });
  var showHud = params.get("debug") === "1";
  var camParam = params.get("cameramotion") ?? params.get("cam");
  if (camParam === "1" || camParam === "true") setCameraMotion(true);
  else if (camParam === "0" || camParam === "false") setCameraMotion(false);
  if (params.get("mouse") === "0" || params.get("mouseparallax") === "0") setMouseParallax(false);
  var wildlifeEnabled = params.get("wildlife") !== "0";
  window.addEventListener("pointermove", (e) => {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    setMouseTarget(e.clientX / w * 2 - 1, e.clientY / h * 2 - 1);
  }, { passive: true });
  document.addEventListener("mouseleave", () => setMouseTarget(0, 0));
  window.addEventListener("blur", () => setMouseTarget(0, 0));
  var elapsed = fixedT ?? 0;
  var lastNow = 0;
  var lastRender = 0;
  var frames = 0;
  var fpsT = 0;
  var lastFps = 60;
  var fpsLimit = 0;
  var paused2 = false;
  var clamp6 = (x, a, b) => Math.max(a, Math.min(b, x));
  var gpu = null;
  var gpuCore = null;
  var currentSeason = getActiveSeason();
  var bloomValue = params.has("bloom") ? parseFloat(params.get("bloom")) : 0.14;
  var fogOverrideEnabled = hasFogOverride();
  var fogManual = 0.45;
  var apiCity = params.get("city") ?? "";
  var apiLat = getLocation().lat;
  var apiLon = getLocation().lon;
  var treeDensity = params.has("trees") && isFinite(parseFloat(params.get("trees"))) ? clamp6(parseFloat(params.get("trees")) / 100, 0.25, 2) : 1;
  var shrubDensity = params.has("shrubs") && isFinite(parseFloat(params.get("shrubs"))) ? clamp6(parseFloat(params.get("shrubs")) / 100, 0, 2.5) : 1;
  var VALID_FLOWER_MODES = /* @__PURE__ */ new Set([
    "auto",
    "custom1",
    "custom2",
    "custom3",
    "sakura",
    "lavender",
    "blue",
    "red",
    "yellow",
    "white",
    "wildflower"
  ]);
  var parseFlowerMode = (v) => {
    const s = String(v ?? "auto");
    return VALID_FLOWER_MODES.has(s) ? s : "auto";
  };
  var flowerConfig = {
    mode: parseFlowerMode(params.get("flowercolors")),
    color1: parseWeColor(params.get("flower1"), [0.957, 0.784, 0.29]),
    color2: parseWeColor(params.get("flower2"), [0.965, 0.953, 0.918]),
    color3: parseWeColor(params.get("flower3"), [0.945, 0.541, 0.69])
  };
  var ready = false;
  var bakeToken = 0;
  var densityTimer = null;
  var SEASON_LABEL = { summer: "ver\xE3o", autumn: "outono", winter: "inverno", christmas: "natal", halloween: "halloween", newyear: "r\xE9veillon" };
  function updateHud(fps, t) {
    if (!showHud || !hud) return;
    const td = timeOfDay(), wx = weatherAt(t, td, currentSeason);
    const hh = Math.floor(td.hour), mm = Math.floor((td.hour - hh) * 60);
    const fogPct = Math.round((hasFogOverride() ? td.fog : Math.min(1, Math.max(td.fog, wx.fogBoost) + wx.fogBoost * 0.18)) * 100);
    const live = getWeatherMode() === "api" ? getLiveWeatherSnapshot() : null;
    const liveTag = live ? ` \xB7 ${Math.round(live.tempC)}\xB0C (${Math.round(live.windKmh)} km/h)${live.city ? " " + live.city : ""}` : "";
    const windPct = Math.round(wx.windScale * 100);
    const goldenTag = td.golden > 0.05 ? ` \xB7 golden ${Math.round(td.golden * 100)}%` : "";
    hud.textContent = `${fps} fps \xB7 ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} \xB7 sol ${td.el.toFixed(1)}\xB0${goldenTag} \xB7 ${SEASON_LABEL[currentSeason]} \xB7 ${WEATHER_LABEL[wx.kind]}${liveTag} \xB7 vento ${windPct}% \xB7 fog ${fogPct}%`;
  }
  function updateClock(t) {
    const td = timeOfDay(), wx = weatherAt(t, td, currentSeason);
    const live = getWeatherMode() === "api" ? getLiveWeatherSnapshot() : null;
    clockWidget.update({
      kind: wx.kind,
      overcast: wx.overcast,
      isNight: td.night > 0.45,
      golden: td.golden,
      moonPhase: td.moonPhase,
      isSouth: isSouth(),
      tempC: live ? live.tempC : null,
      label: WEATHER_LABEL[wx.kind]
    });
  }
  function syncWeatherApi() {
    const isApi = getWeatherMode() === "api";
    configureWeatherApi({
      enabled: isApi,
      city: apiCity,
      lat: apiLat,
      lon: apiLon,
      onCoords: (newLat, newLon) => {
        apiLat = newLat;
        apiLon = newLon;
        setLocationConfig(newLat, newLon);
      },
      onUpdate: (live) => {
        setLiveWeather(live);
        updateClock(elapsed);
        if (fixedT !== null && gpu) {
          gpu.render(elapsed);
          updateHud(60, elapsed);
        }
      }
    });
  }
  var setLoaderText = (msg) => {
    const p = loader?.querySelector("p");
    if (p) p.textContent = msg;
  };
  async function rebuildSeason(next, force = false) {
    if (!ready || !force && next === currentSeason) return;
    const token = ++bakeToken;
    setLoaderText(`carregando ${SEASON_LABEL[next]}\u2026`);
    loader?.classList.remove("hide");
    await new Promise((r) => setTimeout(r, 20));
    if (token !== bakeToken) return;
    try {
      gpu?.destroy(true);
      gpu = null;
      const scene = await paintOneOak(next, setLoaderText, { trees: treeDensity, shrubs: shrubDensity, deferLook: true });
      if (token !== bakeToken) return;
      currentSeason = next;
      if (!gpuCore) gpuCore = await initGpuCore(canvas);
      gpu = await createRenderer(canvas, scene, gpuCore);
      if (token !== bakeToken) return;
      gpu.setBloom(bloomValue);
      gpu.setFlowerColors(flowerConfig);
      gpu.setWildlife(wildlifeEnabled);
      window.__render = (t) => gpu?.render(t);
      gpu.render(elapsed);
      await gpu.ready();
      if (token !== bakeToken) return;
      updateClock(elapsed);
      updateHud(60, elapsed);
      loader?.classList.add("hide");
    } catch (err) {
      console.error(err);
    }
  }
  function scheduleDensityRebuild() {
    if (!ready) return;
    if (densityTimer) clearTimeout(densityTimer);
    densityTimer = setTimeout(() => {
      densityTimer = null;
      void rebuildSeason(currentSeason, true);
    }, 450);
  }
  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      if (!props) return;
      if (props.weathersource) {
        const v = String(props.weathersource.value ?? "api");
        setWeatherMode(v);
        setWeatherApiEnabled(v === "api");
        if (v === "api") syncWeatherApi();
      }
      let locChanged = false;
      let seasonNeedsRebuild = false;
      let forceDensityRebuild = false;
      if (props.city !== void 0) {
        apiCity = String(props.city.value ?? "").trim();
        locChanged = true;
      }
      if (props.latitude !== void 0) {
        const v = parseFloat(String(props.latitude.value));
        if (isFinite(v)) {
          apiLat = v;
          locChanged = true;
        }
      }
      if (props.longitude !== void 0) {
        const v = parseFloat(String(props.longitude.value));
        if (isFinite(v)) {
          apiLon = v;
          locChanged = true;
        }
      }
      if (locChanged) {
        setLocationConfig(apiLat, apiLon);
        syncWeatherApi();
        const next = getActiveSeason();
        if (ready && next !== currentSeason) seasonNeedsRebuild = true;
      }
      if (props.season) {
        const raw = String(props.season.value ?? "auto");
        const pref = raw === "summer" || raw === "autumn" || raw === "winter" || raw === "christmas" || raw === "halloween" || raw === "newyear" ? raw : "auto";
        setSeasonPref(pref);
        const next = getActiveSeason();
        if (ready && next !== currentSeason) seasonNeedsRebuild = true;
      }
      if (props.holidays !== void 0 || props.autochristmas !== void 0) {
        const raw = props.holidays !== void 0 ? props.holidays.value : props.autochristmas.value;
        setHolidaysEnabled(Boolean(raw));
        const next = getActiveSeason();
        if (ready && next !== currentSeason) seasonNeedsRebuild = true;
      }
      let densityChanged = false;
      if (props.treedensity !== void 0) {
        const v = Number(props.treedensity.value);
        if (isFinite(v)) {
          const nextTree = clamp6(v / 100, 0.25, 2);
          if (Math.abs(nextTree - treeDensity) > 1e-3) {
            treeDensity = nextTree;
            densityChanged = true;
          }
        }
      }
      if (props.shrubdensity !== void 0) {
        const v = Number(props.shrubdensity.value);
        if (isFinite(v)) {
          const nextShrub = clamp6(v / 100, 0, 2.5);
          if (Math.abs(nextShrub - shrubDensity) > 1e-3) {
            shrubDensity = nextShrub;
            densityChanged = true;
          }
        }
      }
      if (densityChanged) forceDensityRebuild = true;
      if (seasonNeedsRebuild && ready) {
        if (densityTimer) {
          clearTimeout(densityTimer);
          densityTimer = null;
        }
        void rebuildSeason(getActiveSeason(), forceDensityRebuild);
      } else if (densityChanged && ready) {
        scheduleDensityRebuild();
      }
      let flowerChanged = false;
      if (props.flowercolors !== void 0) {
        flowerConfig.mode = parseFlowerMode(props.flowercolors.value);
        flowerChanged = true;
      }
      if (props.flowercolor1 !== void 0) {
        flowerConfig.color1 = parseWeColor(props.flowercolor1.value, flowerConfig.color1);
        flowerChanged = true;
      }
      if (props.flowercolor2 !== void 0) {
        flowerConfig.color2 = parseWeColor(props.flowercolor2.value, flowerConfig.color2);
        flowerChanged = true;
      }
      if (props.flowercolor3 !== void 0) {
        flowerConfig.color3 = parseWeColor(props.flowercolor3.value, flowerConfig.color3);
        flowerChanged = true;
      }
      if (flowerChanged) {
        gpu?.setFlowerColors(flowerConfig);
      }
      if (props.realtime !== void 0 || props.timepreset !== void 0 || props.customhour !== void 0) {
        const rt = props.realtime !== void 0 ? Boolean(props.realtime.value) : void 0;
        const preset = props.timepreset !== void 0 ? parseTimePreset(String(props.timepreset.value)) : void 0;
        const hr = props.customhour !== void 0 ? Number(props.customhour.value) : rt === false && getClockConfig().hour === null ? 12 : void 0;
        setClockConfig({ realTime: rt, preset, hour: hr });
      }
      if (props.fogoverride !== void 0) fogOverrideEnabled = Boolean(props.fogoverride.value);
      if (props.fogamount !== void 0) fogManual = Number(props.fogamount.value) / 100;
      if (props.fogoverride !== void 0 || props.fogamount !== void 0) {
        setFogOverride(fogOverrideEnabled ? fogManual : null);
      }
      if (props.fireflies !== void 0 || props.meteors !== void 0) {
        setSkyFeatures({
          fireflies: props.fireflies ? Boolean(props.fireflies.value) : void 0,
          meteors: props.meteors ? Boolean(props.meteors.value) : void 0
        });
      }
      if (props.bloom !== void 0) {
        bloomValue = Math.max(0, Math.min(1, Number(props.bloom.value) / 100));
        gpu?.setBloom(bloomValue);
      }
      if (props.cameramotion !== void 0) {
        setCameraMotion(Boolean(props.cameramotion.value));
      }
      if (props.mouseparallax !== void 0) {
        setMouseParallax(Boolean(props.mouseparallax.value));
      }
      if (props.wildlife !== void 0) {
        wildlifeEnabled = Boolean(props.wildlife.value);
        gpu?.setWildlife(wildlifeEnabled);
      }
      if (props.showhud !== void 0) {
        showHud = Boolean(props.showhud.value);
        if (hud) {
          hud.style.display = showHud ? "block" : "none";
          if (showHud) updateHud(lastFps, elapsed);
        }
      }
      if (props.showclock !== void 0 || props.clockpos !== void 0 || props.clockscale !== void 0 || props.clockoffsetx !== void 0 || props.clockoffsety !== void 0 || props.clock24h !== void 0 || props.clocklang !== void 0 || props.tempunit !== void 0) {
        clockWidget.applyConfig({
          show: props.showclock !== void 0 ? Boolean(props.showclock.value) : void 0,
          pos: props.clockpos !== void 0 ? parseClockPos(String(props.clockpos.value)) : void 0,
          scale: props.clockscale !== void 0 ? Number(props.clockscale.value) / 100 : void 0,
          offsetX: props.clockoffsetx !== void 0 ? Number(props.clockoffsetx.value) : void 0,
          offsetY: props.clockoffsety !== void 0 ? Number(props.clockoffsety.value) : void 0,
          format24h: props.clock24h !== void 0 ? Boolean(props.clock24h.value) : void 0,
          lang: props.clocklang !== void 0 ? parseClockLang(String(props.clocklang.value)) : void 0,
          unit: props.tempunit !== void 0 ? String(props.tempunit.value).toLowerCase() === "f" ? "f" : "c" : void 0
        });
      }
      updateClock(elapsed);
      if ((fixedT !== null || paused2) && gpu) {
        gpu.render(elapsed);
        updateHud(lastFps, elapsed);
      }
    },
    applyGeneralProperties(props) {
      if (props && props.fps !== void 0) {
        const v = Number(props.fps);
        fpsLimit = isFinite(v) && v > 0 ? v : 0;
      }
    },
    setPaused(isPaused) {
      paused2 = Boolean(isPaused);
      setWeatherApiPaused(paused2);
      if (!paused2) lastNow = 0;
    }
  };
  window.addEventListener("keydown", (e) => {
    const tgt = e.target;
    if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA" || tgt.tagName === "SELECT" || tgt.isContentEditable)) return;
    const k = e.key.toLowerCase();
    if (k === "g") {
      const cfg = getClockConfig();
      const on = !cfg.realTime && cfg.preset === "golden";
      setClockConfig(on ? { realTime: true, preset: "custom" } : { realTime: false, preset: "golden" });
      updateClock(elapsed);
      if ((fixedT !== null || paused2) && gpu) {
        gpu.render(elapsed);
        updateHud(lastFps, elapsed);
      }
      return;
    }
    const wxMap = { c: "clear", f: "fog", r: "rain", t: "storm", n: "snow", a: "auto", o: "api" };
    if (k in wxMap) {
      setWeatherMode(wxMap[k]);
      syncWeatherApi();
      return;
    }
    const map = { "1": "summer", "2": "autumn", "3": "winter", "4": "christmas", "5": "halloween", "6": "newyear", "0": "auto" };
    if (!(e.key in map)) return;
    setSeasonPref(map[e.key]);
    const next = getActiveSeason();
    if (ready && next !== currentSeason) void rebuildSeason(next);
  });
  async function start() {
    try {
      const t0 = performance.now();
      const corePromise = initGpuCore(canvas);
      const startSeason = getActiveSeason();
      const startTrees = treeDensity;
      const startShrubs = shrubDensity;
      currentSeason = startSeason;
      const scene = await paintOneOak(startSeason, setLoaderText, { trees: startTrees, shrubs: startShrubs, deferLook: true });
      const t1 = performance.now();
      setLoaderText("enviando para GPU\u2026");
      gpuCore = await corePromise;
      gpu = await createRenderer(canvas, scene, gpuCore);
      gpu.setBloom(bloomValue);
      gpu.setFlowerColors(flowerConfig);
      gpu.setWildlife(wildlifeEnabled);
      const t2 = performance.now();
      window.__render = (t) => gpu?.render(t);
      window.__getSceneInfo = () => {
        const td = timeOfDay(), wx = weatherAt(elapsed, td, currentSeason);
        const live = getWeatherMode() === "api" ? getLiveWeatherSnapshot() : null;
        const fogPct = Math.round((hasFogOverride() ? td.fog : Math.min(1, Math.max(td.fog, wx.fogBoost) + wx.fogBoost * 0.18)) * 100);
        return {
          ready,
          paused: paused2,
          fps: lastFps,
          fpsLimit,
          season: currentSeason,
          seasonLabel: SEASON_LABEL[currentSeason],
          weatherMode: getWeatherMode(),
          weatherKind: wx.kind,
          weatherLabel: WEATHER_LABEL[wx.kind],
          hour: td.hour,
          solarEl: td.el,
          golden: td.golden,
          windPct: Math.round(wx.windScale * 100),
          fogPct,
          liveWeather: live ? { tempC: live.tempC, windKmh: live.windKmh, city: live.city, fromCache: live.fromCache } : null
        };
      };
      window.__ready = true;
      ready = true;
      syncWeatherApi();
      gpu.render(elapsed);
      await gpu.ready();
      const t3 = performance.now();
      if (showHud) console.log(`[timing] bake ${t1 - t0 | 0}ms, gpu ${t2 - t1 | 0}ms, firstFrame ${t3 - t2 | 0}ms, total ${t3 - t0 | 0}ms`);
      updateClock(elapsed);
      if (showHud && hud) {
        hud.style.display = "block";
        updateHud(lastFps, elapsed);
      }
      requestAnimationFrame(() => loader?.classList.add("hide"));
      const wantedSeason = getActiveSeason();
      if (wantedSeason !== startSeason || Math.abs(treeDensity - startTrees) > 1e-3 || Math.abs(shrubDensity - startShrubs) > 1e-3) {
        void rebuildSeason(wantedSeason, true);
      }
      if (fixedT === null) {
        let lastSeasonCheck = 0, lastClockT = 0;
        const loop = (now) => {
          requestAnimationFrame(loop);
          if (paused2 || !gpu) return;
          if (now - lastSeasonCheck > 6e4) {
            lastSeasonCheck = now;
            const next = getActiveSeason();
            if (next !== currentSeason) {
              void rebuildSeason(next);
              return;
            }
          }
          if (fpsLimit > 0 && lastRender > 0 && now - lastRender < 1e3 / fpsLimit - 1) return;
          lastRender = now;
          if (lastNow) elapsed += Math.min(0.1, (now - lastNow) / 1e3);
          lastNow = now;
          gpu.render(elapsed);
          if (now - lastClockT > 500) {
            lastClockT = now;
            updateClock(elapsed);
          }
          frames++;
          if (now - fpsT > 500) {
            lastFps = Math.round(frames * 1e3 / (now - fpsT));
            frames = 0;
            fpsT = now;
            if (showHud && hud) updateHud(lastFps, elapsed);
          }
        };
        requestAnimationFrame(loop);
      }
    } catch (err) {
      console.error(err);
      if (loader) {
        loader.classList.remove("hide");
        const p = loader.querySelector("p");
        if (p) p.textContent = "erro: " + String(err);
      }
    }
  }
  void start();
})();
