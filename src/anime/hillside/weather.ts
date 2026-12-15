// Real-time weather engine: Open-Meteo API, automatic weather, or manual clear/fog/rain/storm/snow.
// URL override: ?weather=api|auto|clear|fog|rain|storm|snow (also accepts limpo, neblina, chuva, tempestade, raios, neve)
import {W} from './wind';
import {isHolidaySeason, Season, TOD} from './sky';
import type {LiveWeather} from './weatherApi';

export type WeatherKind = 'clear' | 'fog' | 'rain' | 'storm' | 'snow';
export type WeatherMode = WeatherKind | 'auto' | 'api';

export const WEATHER_LABEL: Record<WeatherKind, string> = {
  clear: 'limpo',
  fog: 'neblina',
  rain: 'chuva',
  storm: 'tempestade',
  snow: 'neve',
};

export type WeatherState = {
  kind: WeatherKind;
  overcast: number;    // 0..1 sky/cloud gloom
  rain: number;        // 0..1 rain intensity
  storm: number;       // 0..1 storm intensity (heavy rain + gusts + lightning)
  snow: number;        // 0..1 snowfall intensity
  fogBoost: number;    // 0..1 extra fog intensity
  windBoost: number;   // 0..1 extra sustained wind push
  windScale: number;   // ~0.25 (calm) .. 1.0 (normal breeze) .. 2.05 (storm/gale)
  flash: number;       // 0..1 scene lightning flash
  cloudFlash: number;  // 0..1 local cloud glow flash
  boltA: number;       // 0..1 jagged lightning bolt alpha
  boltX: number;       // screen x of bolt/flash
  boltSeed: number;    // integer seed identifying the strike
};

type Profile = {
  overcast: number;
  rain: number;
  storm: number;
  snow: number;
  fogBoost: number;
  windBoost: number;
  windScale: number;
};

const PROFILES: Record<WeatherKind, Profile> = {
  clear: {overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1.0},
  fog:   {overcast: 0.35, rain: 0, storm: 0, snow: 0, fogBoost: 0.95, windBoost: 0, windScale: 0.28},
  rain:  {overcast: 0.72, rain: 0.72, storm: 0, snow: 0, fogBoost: 0.55, windBoost: 0.40, windScale: 1.38},
  storm: {overcast: 0.94, rain: 1.0, storm: 1.0, snow: 0, fogBoost: 0.72, windBoost: 0.95, windScale: 1.88},
  snow:  {overcast: 0.56, rain: 0, storm: 0, snow: 1.0, fogBoost: 0.58, windBoost: 0.12, windScale: 0.62},
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sstep = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const hsh = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function parseWeather(raw: string | null): WeatherMode {
  const s = (raw ?? '').trim().toLowerCase();
  if (s === 'api' || s === 'live' || s === 'real') return 'api';
  if (s === 'auto') return 'auto';
  if (s === 'clear' || s === 'limpo') return 'clear';
  if (s === 'fog' || s === 'neblina' || s === 'nevoa' || s === 'névoa') return 'fog';
  if (s === 'rain' || s === 'chuva') return 'rain';
  if (s === 'storm' || s === 'tempestade' || s === 'raios') return 'storm';
  if (s === 'snow' || s === 'neve') return 'snow';
  return 'api';
}

const Q = new URLSearchParams(location.search);
let mode: WeatherMode = parseWeather(Q.get('weather'));
let liveWeather: LiveWeather | null = null;

let cur: Profile | null = null;
let lastPerf = 0;

export function getWeatherMode(): WeatherMode { return mode; }
export function setWeatherMode(m: WeatherMode) { mode = m; }
export function getLiveWeather(): LiveWeather | null { return liveWeather; }
export function setLiveWeather(w: LiveWeather | null) { liveWeather = w; }

function pickAutoKind(slot: number, season: Season): WeatherKind {
  const u = hsh(slot * 3.17 + 9.4);
  if (season === 'christmas') {
    return 'snow';
  }
  if (isHolidaySeason(season)) {
    return u < 0.68 ? 'clear' : 'fog';
  }
  if (season === 'winter') {
    if (u < 0.34) return 'clear';
    if (u < 0.54) return 'fog';
    if (u < 0.80) return 'snow';
    if (u < 0.93) return 'rain';
    return 'storm';
  }
  if (season === 'autumn') {
    if (u < 0.36) return 'clear';
    if (u < 0.62) return 'fog';
    if (u < 0.86) return 'rain';
    return 'storm';
  }
  // summer
  if (u < 0.50) return 'clear';
  if (u < 0.68) return 'fog';
  if (u < 0.86) return 'rain';
  return 'storm';
}

const autoProf: Profile = {overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1};
const autoOut: {prof: Profile; kind: WeatherKind} = {prof: autoProf, kind: 'clear'};
const liveProf: Profile = {overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1};
const liveOut: {prof: Profile; kind: WeatherKind} = {prof: liveProf, kind: 'clear'};
const holidayProf: Profile = {overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1};
const holidayOut: {prof: Profile; kind: WeatherKind} = {prof: holidayProf, kind: 'clear'};
const staticOut: {prof: Profile; kind: WeatherKind} = {prof: PROFILES.clear, kind: 'clear'};
const wxOut: WeatherState = {
  kind: 'clear',
  overcast: 0, rain: 0, storm: 0, snow: 0, fogBoost: 0, windBoost: 0, windScale: 1,
  flash: 0, cloudFlash: 0, boltA: 0, boltX: 0, boltSeed: 0,
};

function autoProfile(secs: number, season: Season): {prof: Profile; kind: WeatherKind} {
  const CELL = 1200; // 20-minute real-time weather phases
  const s0 = Math.floor(secs / CELL);
  const f = (secs - s0 * CELL) / CELL;
  const k0 = pickAutoKind(s0, season);
  const k1 = pickAutoKind(s0 + 1, season);
  const blend = sstep(0.82, 1.0, f);
  const p0 = PROFILES[k0], p1 = PROFILES[k1];
  autoOut.kind = blend > 0.5 ? k1 : k0;
  autoProf.overcast = mix(p0.overcast, p1.overcast, blend);
  autoProf.rain = mix(p0.rain, p1.rain, blend);
  autoProf.storm = mix(p0.storm, p1.storm, blend);
  autoProf.snow = mix(p0.snow, p1.snow, blend);
  autoProf.fogBoost = mix(p0.fogBoost, p1.fogBoost, blend);
  autoProf.windBoost = mix(p0.windBoost, p1.windBoost, blend);
  autoProf.windScale = mix(p0.windScale, p1.windScale, blend);
  return autoOut;
}

export function weatherAt(t: number, tod: TOD, season: Season): WeatherState {
  let targetInfo: {prof: Profile; kind: WeatherKind};
  if (mode === 'api') {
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
  } else if (mode === 'auto') {
    targetInfo = autoProfile(tod.secs, season);
  } else {
    staticOut.kind = mode;
    staticOut.prof = PROFILES[mode];
    targetInfo = staticOut;
  }
  const holiday = isHolidaySeason(season);
  const isChristmas = season === 'christmas';
  if (holiday) {
    const p0 = targetInfo.prof;
    const isFog = p0.fogBoost > 0.45;
    holidayOut.kind = isChristmas ? 'snow' : (isFog ? 'fog' : 'clear');
    holidayProf.overcast = Math.min(p0.overcast, isFog ? 0.32 : 0.12);
    holidayProf.rain = 0;
    holidayProf.storm = 0;
    holidayProf.snow = isChristmas ? Math.max(p0.snow, 0.85) : 0;
    holidayProf.fogBoost = Math.min(p0.fogBoost, 0.65);
    holidayProf.windBoost = 0;
    holidayProf.windScale = isFog ? Math.min(p0.windScale, 0.42) : clamp(p0.windScale, 0.35, isChristmas ? 0.85 : 1.05);
    targetInfo = holidayOut;
  }
  const tgt = targetInfo.prof;

  const now = performance.now();
  if (!cur) {
    cur = {...tgt};
    lastPerf = now;
  } else {
    const dt = Math.min(0.25, Math.max(0, (now - lastPerf) / 1000));
    lastPerf = now;
    const alpha = 1 - Math.exp(-dt / 1.1); // ~2.5 s smooth crossfade on interactive switch
    cur.overcast = mix(cur.overcast, tgt.overcast, alpha);
    cur.rain = holiday ? 0 : mix(cur.rain, tgt.rain, alpha);
    cur.storm = holiday ? 0 : mix(cur.storm, tgt.storm, alpha);
    cur.snow = (holiday && !isChristmas) ? 0 : mix(cur.snow, tgt.snow, alpha);
    cur.fogBoost = mix(cur.fogBoost, tgt.fogBoost, alpha);
    cur.windBoost = holiday ? 0 : mix(cur.windBoost, tgt.windBoost, alpha);
    cur.windScale = mix(cur.windScale, tgt.windScale, alpha);
  }

  let kind: WeatherKind = targetInfo.kind;
  if (holiday) {
    kind = isChristmas ? 'snow' : (cur.fogBoost > 0.45 ? 'fog' : 'clear');
  } else if (mode === 'auto' || (mode === 'api' && !liveWeather)) {
    if (cur.storm > 0.45) kind = 'storm';
    else if (cur.snow > 0.45) kind = 'snow';
    else if (cur.rain > 0.35) kind = 'rain';
    else if (cur.fogBoost > 0.45) kind = 'fog';
    else kind = 'clear';
  }

  // lightning strikes during storm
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
      // multi-flicker envelope: sharp primary strike -> brief dip -> restrike -> exponential tail
      let env = 0;
      if (u < 0.14) env = sstep(0, 0.035, u) * (1 - 0.55 * sstep(0.06, 0.14, u));
      else if (u < 0.24) env = mix(0.45, 0.18, (u - 0.14) / 0.1);
      else if (u < 0.42) env = mix(0.18, 0.92, sstep(0.24, 0.29, u)) * (1 - 0.35 * sstep(0.32, 0.42, u));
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
