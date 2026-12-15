// Time of day: the scene follows the real clock. The sun's elevation (from date, hour and latitude) drives every
// look parameter, so dawn, golden hour, blue hour and night blend into each other as slowly as they do outside.
// URL overrides: ?hour=20.5 (frozen clock), ?phase=golden|dawn|morning|noon|sunset|dusk|night, ?golden=1, ?date=2026-12-24, ?season=autumn|winter|summer|christmas|halloween|newyear, ?holidays=0, ?christmas=0|1, ?halloween=1, ?reveillon=0|1, ?fireworks=1, ?fog=0..1, ?cycle=120 (one whole day every 120 s), ?lat=-23.5, ?lon=-46.6
import {W, HOR} from './wind';
import {SUN} from './oneOak';

type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sstep = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const mix3Into = (out: V3, a: V3, b: V3, u: number) => {
  out[0] = a[0] + (b[0] - a[0]) * u;
  out[1] = a[1] + (b[1] - a[1]) * u;
  out[2] = a[2] + (b[2] - a[2]) * u;
};
const set3 = (out: V3, x: number, y: number, z: number) => { out[0] = x; out[1] = y; out[2] = z; };
const hex = (s: string): V3 => { const n = parseInt(s.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const D2R = Math.PI / 180;

const Q = new URLSearchParams(location.search);
const num = (k: string) => (Q.has(k) && Q.get(k) !== '' && isFinite(+Q.get(k)!) ? +Q.get(k)! : null);
const initHour = num('hour');
const CYCLE = num('cycle') ?? 0;
const T0 = Date.now();
// default longitude = the standard-time meridian of the local time zone (solar noon ~ 12:00 standard time)
const yr = new Date().getFullYear();
const stdOffsetMin = Math.max(new Date(yr, 0, 1).getTimezoneOffset(), new Date(yr, 6, 1).getTimezoneOffset());

export type Season = 'summer' | 'autumn' | 'winter' | 'christmas' | 'halloween' | 'newyear';
export const isWinterLike = (s: Season) => s === 'winter' || s === 'christmas';
export const isAutumnLike = (s: Season) => s === 'autumn' || s === 'halloween';
export const isHolidaySeason = (s: Season) => s === 'christmas' || s === 'halloween' || s === 'newyear';
function parseSeasonPref(raw: string | null): 'auto' | Season {
  const s = (raw ?? '').trim().toLowerCase();
  if (s === 'summer' || s === 'verao' || s === 'verão') return 'summer';
  if (s === 'autumn' || s === 'outono' || s === 'fall') return 'autumn';
  if (s === 'winter' || s === 'inverno') return 'winter';
  if (s === 'christmas' || s === 'natal' || s === 'xmas') return 'christmas';
  if (s === 'halloween' || s === 'bruxas' || s === 'dia das bruxas') return 'halloween';
  if (s === 'newyear' || s === 'new-year' || s === 'reveillon' || s === 'réveillon' || s === 'reveion' || s === 'anonovo' || s === 'ano-novo' || s === 'nye') return 'newyear';
  return 'auto';
}

export type TimePreset = 'custom' | 'dawn' | 'morning' | 'noon' | 'golden' | 'sunset' | 'dusk' | 'night';
export function parseTimePreset(raw: string | null): TimePreset {
  const s = (raw ?? '').trim().toLowerCase();
  if (s === 'golden' || s === 'goldenhour' || s === 'golden-hour' || s === 'horadourada' || s === 'dourada') return 'golden';
  if (s === 'dawn' || s === 'amanhecer') return 'dawn';
  if (s === 'morning' || s === 'manha' || s === 'manhã') return 'morning';
  if (s === 'noon' || s === 'meiodia' || s === 'meio-dia' || s === 'day' || s === 'dia') return 'noon';
  if (s === 'sunset' || s === 'pordosol' || s === 'por-do-sol') return 'sunset';
  if (s === 'dusk' || s === 'crepusculo' || s === 'crepúsculo' || s === 'bluehour') return 'dusk';
  if (s === 'night' || s === 'noite') return 'night';
  return 'custom';
}

const initPreset: TimePreset = Q.get('golden') === '1'
  ? 'golden'
  : parseTimePreset(Q.get('phase') ?? Q.get('preset'));

let lat = num('lat') ?? -23.55;
let lon = num('lon') ?? -stdOffsetMin / 4;
let realTime = initHour === null && initPreset === 'custom';
let fixedHour: number | null = initHour;
let timePreset: TimePreset = initPreset;
let fogOverride: number | null = num('fog');
let seasonPref: 'auto' | Season = (Q.get('halloween') === '1' || Q.get('bruxas') === '1')
  ? 'halloween'
  : (Q.get('christmas') === '1' || Q.get('natal') === '1')
    ? 'christmas'
    : (Q.get('reveillon') === '1' || Q.get('newyear') === '1' || Q.get('anonovo') === '1' || Q.get('reveion') === '1')
      ? 'newyear'
      : parseSeasonPref(Q.get('season'));
let holidaysEnabled = Q.get('holidays') !== '0'
  && Q.get('christmas') !== '0' && Q.get('natal') !== '0'
  && Q.get('halloween') !== '0'
  && Q.get('reveillon') !== '0' && Q.get('newyear') !== '0' && Q.get('anonovo') !== '0';
let enableFireflies = true;
let enableMeteors = true;

export const isSouth = () => lat < 0;   // the viewer faces the equator: east is on the right in the south, left in the north
export const hasFogOverride = () => fogOverride !== null;
export const getLocation = () => ({lat, lon});
export const getClockConfig = () => ({realTime, hour: fixedHour, preset: timePreset});

export function setClockConfig(opts: {realTime?: boolean; hour?: number | null; preset?: TimePreset}) {
  if (opts.realTime !== undefined) realTime = opts.realTime;
  if (opts.hour !== undefined) fixedHour = opts.hour;
  if (opts.preset !== undefined) timePreset = opts.preset;
}
export function setLocationConfig(newLat: number, newLon: number) {
  if (isFinite(newLat)) lat = clamp(newLat, -89.5, 89.5);
  if (isFinite(newLon)) lon = clamp(newLon, -180, 180);
}
export function setFogOverride(v: number | null) {
  fogOverride = v === null ? null : clamp(v, 0, 1);
}
export function setSeasonPref(pref: 'auto' | Season) {
  seasonPref = pref;
}
export function setHolidaysEnabled(enabled: boolean) {
  holidaysEnabled = enabled;
}
export const setAutoChristmas = setHolidaysEnabled;
export function setSkyFeatures(opts: {fireflies?: boolean; meteors?: boolean}) {
  if (opts.fireflies !== undefined) enableFireflies = opts.fireflies;
  if (opts.meteors !== undefined) enableMeteors = opts.meteors;
}

const _clockDate = new Date();
const _fixedDate = Q.get('date') ? new Date(Q.get('date') + 'T00:00:00') : null;
let cachedYear = -1, cachedYearStartMs = 0;
function yearStartMs(year: number): number {
  if (year !== cachedYear) {
    cachedYear = year;
    cachedYearStartMs = new Date(year, 0, 0).getTime();
  }
  return cachedYearStartMs;
}

function clock(): Date {
  if (_fixedDate && !isNaN(_fixedDate.getTime())) {
    _clockDate.setTime(_fixedDate.getTime() + (fixedHour ?? 12) * 3600e3);
    return _clockDate;
  }
  if (!realTime && fixedHour !== null) {
    _clockDate.setTime(Date.now());
    _clockDate.setHours(0, 0, 0, 0);
    _clockDate.setTime(_clockDate.getTime() + fixedHour * 3600e3);
    return _clockDate;
  }
  if (CYCLE > 0) {
    _clockDate.setTime(T0 + (Date.now() - T0) * 86400 / CYCLE);
    return _clockDate;
  }
  _clockDate.setTime(Date.now());
  return _clockDate;
}

export function isHalloweenWeek(d: Date = clock()): boolean {
  const m = d.getMonth(), day = d.getDate();
  return (m === 9 && day >= 15) || (m === 10 && day <= 2);
}

export function isChristmasWeek(d: Date = clock()): boolean {
  return d.getMonth() === 11 && d.getDate() >= 1 && d.getDate() <= 25;
}

export function isNewYearEvent(d: Date = clock()): boolean {
  const m = d.getMonth(), day = d.getDate();
  return (m === 11 && day === 31) || (m === 0 && day === 1);
}

export function isNewYearMidnightWindow(d: Date = clock()): boolean {
  const m = d.getMonth(), day = d.getDate();
  const h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  return (m === 11 && day === 31 && h >= 23 + 55 / 60) || (m === 0 && day === 1 && h <= 0.5);
}

export function getActiveSeason(d?: Date): Season {
  if (seasonPref !== 'auto') return seasonPref;
  const curD = d ?? clock();
  if (holidaysEnabled) {
    if (isNewYearEvent(curD)) return 'newyear';
    if (isChristmasWeek(curD)) return 'christmas';
    if (isHalloweenWeek(curD)) return 'halloween';
  }
  const doy = (curD.getTime() - yearStartMs(curD.getFullYear())) / 86400e3;
  if (isSouth()) {
    if (doy >= 79 && doy < 172) return 'autumn';
    if (doy >= 172 && doy < 265) return 'winter';
    return 'summer';
  }
  if (doy >= 265 && doy < 355) return 'autumn';
  if (doy >= 355 || doy < 79) return 'winter';
  return 'summer';
}
export const SEASON: Season = getActiveSeason();

// look keyframes over solar elevation (degrees)
type Key = {el: number; top: string; mid: string; hor: string; a: number; tint: V3; desat: number; lift: V3};
const KEYS: Key[] = [
  {el: -90, top: '#0a142d', mid: '#152754', hor: '#233d72', a: 1, tint: [0.31, 0.39, 0.65], desat: 0.44, lift: [0.014, 0.022, 0.052]},
  {el: -16, top: '#0d1938', mid: '#192e60', hor: '#2a4680', a: 1, tint: [0.34, 0.42, 0.67], desat: 0.40, lift: [0.015, 0.024, 0.054]},
  {el: -9, top: '#12224c', mid: '#26407a', hor: '#4c558e', a: 1, tint: [0.43, 0.48, 0.71], desat: 0.33, lift: [0.015, 0.021, 0.045]},
  {el: -4, top: '#182a5e', mid: '#4b5794', hor: '#d58a7c', a: 1, tint: [0.56, 0.5, 0.66], desat: 0.22, lift: [0.012, 0.01, 0.022]},
  {el: 0, top: '#26468a', mid: '#c47c86', hor: '#ff9d56', a: 0.98, tint: [0.96, 0.72, 0.54], desat: 0.07, lift: [0.014, 0.007, 0.002]},
  {el: 3.5, top: '#2b5ca8', mid: '#e2a36e', hor: '#ffce68', a: 0.92, tint: [1.10, 0.91, 0.58], desat: 0, lift: [0.014, 0.007, 0.0]},
  {el: 7.5, top: '#2963b8', mid: '#e6ba7a', hor: '#ffe184', a: 0.82, tint: [1.09, 0.95, 0.65], desat: 0, lift: [0.010, 0.005, 0.0]},
  {el: 13.5, top: '#2362be', mid: '#b9cce0', hor: '#fbe09e', a: 0.44, tint: [1.05, 0.97, 0.80], desat: 0, lift: [0.003, 0.001, 0.0]},
  {el: 21, top: '#1b5fbe', mid: '#7ab8e0', hor: '#e8f2dc', a: 0, tint: [1, 1, 1], desat: 0, lift: [0, 0, 0]},
  {el: 91, top: '#1b5fbe', mid: '#7ab8e0', hor: '#e8f2dc', a: 0, tint: [1, 1, 1], desat: 0, lift: [0, 0, 0]},
];
const KC = KEYS.map((k) => ({...k, topC: hex(k.top), midC: hex(k.mid), horC: hex(k.hor)}));

export type TOD = {
  hour: number; secs: number; el: number;
  day: number; night: number; warm: number; golden: number;
  stars: number; fireflies: number; meteors: number;
  tint: V3; desat: number; lift: V3;
  skyA: number; skyTop: V3; skyMid: V3; skyHor: V3;
  sunX: number; sunY: number; sunA: number; sunVis: number; sunCol: V3;
  moonX: number; moonY: number; moonA: number; moonPhase: number; moonIllum: number;
  fog: number; fogCol: V3;
};

function elevation(latD: number, decD: number, haD: number) {
  const s = Math.sin(latD * D2R) * Math.sin(decD * D2R) + Math.cos(latD * D2R) * Math.cos(decD * D2R) * Math.cos(haD * D2R);
  return Math.asin(clamp(s, -1, 1)) / D2R;
}
const wrap180 = (a: number) => ((a + 180) % 360 + 360) % 360 - 180;

const PRESET_SOLAR: Record<Exclude<TimePreset, 'custom'>, {el: number; afternoon: boolean; fixedHa?: number}> = {
  dawn:    {el: -1.5, afternoon: false},
  morning: {el: 22.0, afternoon: false},
  noon:    {el: 60.0, afternoon: false, fixedHa: 0},
  golden:  {el: 6.0,  afternoon: true},
  sunset:  {el: 0.0,  afternoon: true},
  dusk:    {el: -5.5, afternoon: true},
  night:   {el: -35.0, afternoon: true, fixedHa: 180},
};

const _haSolved = {ha: 0, exact: true};
function solveHourAngle(latD: number, decD: number, targetEl: number, afternoon: boolean): {ha: number; exact: boolean} {
  const denom = Math.cos(latD * D2R) * Math.cos(decD * D2R);
  const rawCos = Math.abs(denom) < 1e-5
    ? (Math.sin(targetEl * D2R) >= 0 ? 1 : -1)
    : (Math.sin(targetEl * D2R) - Math.sin(latD * D2R) * Math.sin(decD * D2R)) / denom;
  const exact = rawCos >= -1 && rawCos <= 1;
  const haAbs = Math.acos(clamp(rawCos, -1, 1)) / D2R;
  _haSolved.ha = afternoon ? haAbs : -haAbs;
  _haSolved.exact = exact;
  return _haSolved;
}

const todOut: TOD = {
  hour: 12, secs: 0, el: 0,
  day: 1, night: 0, warm: 0, golden: 0,
  stars: 0, fireflies: 0, meteors: 0,
  tint: [1, 1, 1], desat: 0, lift: [0, 0, 0],
  skyA: 0, skyTop: [0, 0, 0], skyMid: [0, 0, 0], skyHor: [0, 0, 0],
  sunX: 0, sunY: 0, sunA: 1, sunVis: 1, sunCol: [1, 1, 1],
  moonX: 0, moonY: 0, moonA: 0, moonPhase: 0, moonIllum: 0,
  fog: 0, fogCol: [0, 0, 0],
};
const _dayFogSummer: V3 = [0.84, 0.91, 0.93];
const _dayFogAutumn: V3 = [0.9, 0.86, 0.81];
const _dayFogWinter: V3 = [0.84, 0.89, 0.95];
const _dayFogHallow: V3 = [0.76, 0.72, 0.84];
const _goldenFog: V3 = [1.0, 0.83, 0.50];
const _nightFogH0: V3 = [0.10, 0.07, 0.18], _nightFogH1: V3 = [0.18, 0.15, 0.30];
const _nightFogN0: V3 = [0.08, 0.13, 0.25], _nightFogN1: V3 = [0.16, 0.23, 0.38];
const _sunWarmCol: V3 = [1, 0.56, 0.28], _sunDayCol: V3 = [1, 0.99, 0.95], _sunGoldCol: V3 = [1.0, 0.84, 0.42];
const _tmpWarmFog: V3 = [0, 0, 0], _tmpNightFog: V3 = [0, 0, 0], _tmpSunBase: V3 = [0, 0, 0];

export function timeOfDay(): TOD {
  const d = clock();
  const ms = d.getTime();
  let hour = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3600e3;
  const start = yearStartMs(d.getFullYear());
  const n = (ms - start) / 86400e3;                                       // fractional day of year
  const dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10));
  const B = 2 * Math.PI * (n - 81) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);   // minutes
  const utcH = ((ms / 3600e3) % 24 + 24) % 24;
  let solarH = utcH + lon / 15 + eot / 60;
  let ha = wrap180(15 * (solarH - 12));
  let el = elevation(lat, dec, ha);

  if (!realTime && timePreset !== 'custom') {
    const spec = PRESET_SOLAR[timePreset];
    if (spec.fixedHa !== undefined) {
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

  // look: interpolate the keyframes with an eased segment blend
  let i = 0; while (i < KC.length - 2 && el > KC[i + 1].el) i++;
  const k0 = KC[i], k1 = KC[i + 1], u0 = clamp((el - k0.el) / (k1.el - k0.el)), u = u0 * u0 * (3 - 2 * u0);
  const morning = ha < 0 ? 0.68 * (1 - sstep(2, 11, el)) : 0;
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

  // moon: phase from the synodic month, rides about phase x 24 h behind the sun
  const jd = ms / 86400e3 + 2440587.5;
  const moonPhase = (((jd - 2451550.1) / 29.530588853) % 1 + 1) % 1;
  const moonIllum = (1 - Math.cos(2 * Math.PI * moonPhase)) / 2;
  const mha = wrap180(ha - moonPhase * 360);
  const mel = elevation(lat, dec * Math.cos(2 * Math.PI * moonPhase), mha);
  const side = isSouth() ? -1 : 1;
  const moonX = W * 0.5 + side * (mha / 90) * W * 0.47;
  const moonY = HOR - 70 - (clamp(mel, -30, 70) / 70) * (HOR - 70 - 95);

  const night = 1 - sstep(-14, -3, el);
  const day = sstep(-3, 10, el);
  const moonUp = sstep(-2, 6, mel);
  const moonLight = moonUp * moonIllum;
  const tint = todOut.tint;
  mix3Into(tint, k0.tint, k1.tint, u);
  const nb = 0.94 + 0.34 * moonLight;                                       // clear starlit nights stay readable; moonlight adds extra lift
  const nbMul = mix(1, nb, night);
  tint[0] *= nbMul; tint[1] *= nbMul; tint[2] *= nbMul;

  mix3Into(skyTop, k0.topC, k1.topC, u);
  const skyMoon = night * moonLight;
  if (skyMoon > 0.001) {
    const sm = skyMoon * 0.65;
    skyTop[0] += 0.03 * sm; skyTop[1] += 0.05 * sm; skyTop[2] += 0.09 * sm;
    skyMid[0] += 0.04 * sm; skyMid[1] += 0.07 * sm; skyMid[2] += 0.12 * sm;
    skyHor[0] += 0.05 * sm; skyHor[1] += 0.08 * sm; skyHor[2] += 0.13 * sm;
  }

  const sunY = HOR - 95 - (clamp(el, -25, 40) / 40) * (HOR - 95 - SUN.y);
  const sunX = SUN.x - side * clamp(ha / 90, -1.3, 1.3) * 130;
  const warm = 1 - sstep(1, 18, el);
  const golden = sstep(-1.0, 3.0, el) * (1 - sstep(9.0, 17.5, el)) * (ha < 0 ? 0.78 : 1.0);

  // layered atmospheric mist: subtle midday valley haze, rich morning radiation fog, gentle night mist
  const season = getActiveSeason(d);
  const winter = isWinterLike(season), hallow = season === 'halloween';
  const seasonFogK = hallow ? 1.45 : winter ? 1.38 : season === 'autumn' ? 1.22 : 1.0;
  const morningFog = ha < 0 ? sstep(-6, 2, el) * (1 - sstep(4, 14, el)) : 0;
  const eveningFog = 1 - sstep(-6, 4, el);
  const fog = fogOverride !== null ? clamp(fogOverride, 0, 1) : clamp((0.28 + 0.48 * morningFog + 0.28 * eveningFog + 0.08 * golden) * seasonFogK, 0, 1);

  const dayFogCol = hallow ? _dayFogHallow : winter ? _dayFogWinter : season === 'autumn' ? _dayFogAutumn : _dayFogSummer;
  mix3Into(_tmpWarmFog, dayFogCol, skyHor, clamp(warm * (1 - night) * 0.85, 0, 1));
  mix3Into(_tmpWarmFog, _tmpWarmFog, _goldenFog, golden * 0.44);
  if (hallow) mix3Into(_tmpNightFog, _nightFogH0, _nightFogH1, moonLight);
  else mix3Into(_tmpNightFog, _nightFogN0, _nightFogN1, moonLight);
  mix3Into(todOut.fogCol, _tmpWarmFog, _tmpNightFog, night);

  mix3Into(_tmpSunBase, _sunWarmCol, _sunDayCol, 1 - warm);
  mix3Into(todOut.sunCol, _tmpSunBase, _sunGoldCol, golden * 0.68);
  mix3Into(todOut.lift, k0.lift, k1.lift, u);

  todOut.hour = hour;
  todOut.secs = ms / 1000;
  todOut.el = el;
  todOut.day = day;
  todOut.night = night;
  todOut.warm = warm;
  todOut.golden = golden;
  todOut.stars = (1 - sstep(-10.5, 0.0, el)) * (1 - 0.16 * moonLight);
  todOut.fireflies = enableFireflies ? 1 - sstep(-9, 1, el) : 0;
  todOut.meteors = enableMeteors ? 1 - sstep(-12, -4.5, el) : 0;
  todOut.desat = mix(k0.desat, k1.desat, u);
  todOut.skyA = mix(k0.a, k1.a, u);
  todOut.sunX = sunX;
  todOut.sunY = sunY;
  todOut.sunA = sstep(-7, 0.5, el);
  todOut.sunVis = sstep(-3, 4, el);
  todOut.moonX = moonX;
  todOut.moonY = moonY;
  todOut.moonA = moonUp * mix(0.38, 1, sstep(-2, 10, -el + 6));
  todOut.moonPhase = moonPhase;
  todOut.moonIllum = moonIllum;
  todOut.fog = fog;
  return todOut;
}
