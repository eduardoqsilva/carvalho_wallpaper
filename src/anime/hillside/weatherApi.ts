// Open-Meteo keyless weather client with persistent 30-minute localStorage cache and auto-refresh.
import type {WeatherKind} from './weather';

export const CACHE_TTL_MS = 30 * 60 * 1000;          // 30 minutes
export const GEO_TTL_MS = 7 * 24 * 60 * 60 * 1000;   // 7 days
export const RETRY_MS = 5 * 60 * 1000;               // 5 minutes on network error
export const WEATHER_CACHE_KEY = 'colina_weather_cache_v1';
export const GEO_CACHE_KEY = 'colina_geo_cache_v1';

export type LiveWeather = {
  kind: WeatherKind;
  overcast: number; rain: number; storm: number; snow: number; fogBoost: number; windBoost: number; windScale: number;
  tempC: number; wmoCode: number; cloudCover: number; windKmh: number;
  city: string; lat: number; lon: number; fetchedAt: number; fromCache: boolean;
};

type GeoEntry = {lat: number; lon: number; label: string; fetchedAt: number};

const memStore = new Map<string, string>();
function readStore(key: string): string | null {
  try {
    const v = window.localStorage.getItem(key);
    if (v !== null) return v;
  } catch { /* ignore restricted storage */ }
  return memStore.get(key) ?? null;
}
function writeStore(key: string, val: string) {
  memStore.set(key, val);
  try {
    window.localStorage.setItem(key, val);
  } catch { /* ignore restricted storage */ }
}

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

async function fetchJson(url: string, timeoutMs = 10000): Promise<any> {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {signal: ac.signal});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

function windScaleFromWeather(kind: WeatherKind, windKmh: number, rain: number): number {
  const calmToBreeze = clamp(windKmh / 18, 0, 1);
  const strongWind = clamp((windKmh - 18) / 36, 0, 1);
  const baseScale = 0.25 + 0.75 * calmToBreeze + 1.05 * strongWind;
  if (kind === 'storm') return Math.max(baseScale, 1.68);
  if (kind === 'rain') return Math.max(baseScale, 1.15 + 0.32 * rain);
  if (kind === 'snow') return clamp(Math.max(0.45, baseScale * 0.85), 0.4, 1.55);
  if (kind === 'fog') return Math.min(baseScale, 0.52);
  return baseScale;
}

function readWeatherCache(): LiveWeather | null {
  const raw = readStore(WEATHER_CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as LiveWeather;
    if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number' && typeof parsed.fetchedAt === 'number') {
      if (typeof parsed.windScale !== 'number') {
        parsed.windScale = windScaleFromWeather(parsed.kind ?? 'clear', Number(parsed.windKmh ?? 12), Number(parsed.rain ?? 0));
      }
      return parsed;
    }
  } catch { /* ignore */ }
  return null;
}

function writeWeatherCache(w: LiveWeather) {
  try {
    writeStore(WEATHER_CACHE_KEY, JSON.stringify({...w, fromCache: true}));
  } catch { /* ignore */ }
}

function readGeoCache(cityKey: string): GeoEntry | null {
  const raw = readStore(GEO_CACHE_KEY);
  if (!raw) return null;
  try {
    const map = JSON.parse(raw) as Record<string, GeoEntry>;
    const hit = map?.[cityKey];
    if (hit && Date.now() - hit.fetchedAt < GEO_TTL_MS) return hit;
  } catch { /* ignore */ }
  return null;
}

function writeGeoCache(cityKey: string, entry: GeoEntry) {
  try {
    const raw = readStore(GEO_CACHE_KEY);
    const map: Record<string, GeoEntry> = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(map);
    if (keys.length >= 10) delete map[keys[0]];
    map[cityKey] = entry;
    writeStore(GEO_CACHE_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}

function mapOpenMeteo(cur: any, city: string, lat: number, lon: number, fetchedAt: number, fromCache: boolean): LiveWeather {
  const wmoCode = Number(cur?.weather_code ?? 0);
  const cloudCover = clamp(Number(cur?.cloud_cover ?? 0), 0, 100);
  const precip = Math.max(0, Number(cur?.precipitation ?? 0));
  const rainMm = Math.max(0, Number(cur?.rain ?? 0));
  const snowCm = Math.max(0, Number(cur?.snowfall ?? 0));
  const windKmh = Math.max(0, Number(cur?.wind_speed_10m ?? 0));
  const tempC = Number(cur?.temperature_2m ?? 20);

  const cloud01 = cloudCover / 100;
  const wind01 = clamp((windKmh - 8) / 42, 0, 1);

  let kind: WeatherKind = 'clear';
  let overcast = cloud01 * 0.55;
  let rain = 0;
  let storm = 0;
  let snow = 0;
  let fogBoost = 0;
  let windBoost = wind01 * 0.55;

  if (wmoCode === 95 || wmoCode === 96 || wmoCode === 99) {
    kind = 'storm';
    storm = wmoCode === 99 ? 1.0 : 0.88;
    rain = clamp(Math.max(0.75, (rainMm + precip) / 6), 0.75, 1.0);
    overcast = Math.max(0.88, cloud01);
    fogBoost = 0.68;
    windBoost = Math.max(0.75, wind01);
  } else if ((wmoCode >= 71 && wmoCode <= 77) || wmoCode === 85 || wmoCode === 86 || snowCm > 0.05) {
    kind = 'snow';
    const heavy = wmoCode === 75 || wmoCode === 86 ? 0.95 : wmoCode === 73 ? 0.72 : 0.52;
    snow = clamp(Math.max(heavy, snowCm / 1.5), 0.45, 1.0);
    overcast = Math.max(0.5, cloud01 * 0.85);
    fogBoost = 0.52;
    windBoost = Math.max(0.10, wind01 * 0.55);
  } else if ((wmoCode >= 51 && wmoCode <= 67) || (wmoCode >= 80 && wmoCode <= 82) || rainMm > 0.05 || precip > 0.1) {
    kind = 'rain';
    const baseR = (wmoCode === 65 || wmoCode === 82) ? 0.92
      : (wmoCode === 63 || wmoCode === 81 || wmoCode === 55) ? 0.72
      : (wmoCode >= 51 && wmoCode <= 57) ? 0.42
      : 0.58;
    rain = clamp(Math.max(baseR, (rainMm + precip) / 5), 0.38, 1.0);
    overcast = Math.max(0.65, cloud01 * 0.92);
    fogBoost = 0.45 + 0.25 * rain;
    windBoost = Math.max(0.25, wind01 * 0.75);
  } else if (wmoCode === 45 || wmoCode === 48) {
    kind = 'fog';
    fogBoost = wmoCode === 48 ? 0.95 : 0.86;
    overcast = Math.max(0.32, cloud01 * 0.65);
    windBoost = wind01 * 0.12;
  } else {
    kind = 'clear';
    overcast = wmoCode === 3 ? Math.max(0.42, cloud01 * 0.75) : cloud01 * 0.45;
    fogBoost = wmoCode === 3 ? 0.25 : 0;
  }

  const windScale = windScaleFromWeather(kind, windKmh, rain);

  return {
    kind,
    overcast, rain, storm, snow, fogBoost, windBoost, windScale,
    tempC, wmoCode, cloudCover, windKmh,
    city, lat, lon, fetchedAt, fromCache,
  };
}

export type WeatherApiOpts = {
  city?: string;
  lat?: number;
  lon?: number;
  enabled?: boolean;
  onUpdate?: (w: LiveWeather) => void;
  onCoords?: (lat: number, lon: number, label: string) => void;
};

let cfgCity = '';
let cfgLat = -23.55;
let cfgLon = -46.63;
let enabled = false;
let paused = false;
let onUpdateCb: ((w: LiveWeather) => void) | undefined;
let onCoordsCb: ((lat: number, lon: number, label: string) => void) | undefined;

let snapshot: LiveWeather | null = null;
let timerId: number | null = null;
let debounceId: number | null = null;
let syncSeq = 0;

function clearTimers() {
  if (timerId !== null) { clearTimeout(timerId); timerId = null; }
}

function scheduleNext(delayMs: number) {
  clearTimers();
  if (!enabled || paused) return;
  timerId = window.setTimeout(() => { void syncNow(); }, Math.max(1000, delayMs));
}

async function resolveCoords(): Promise<{lat: number; lon: number; label: string}> {
  const q = cfgCity.trim();
  if (!q) return {lat: cfgLat, lon: cfgLon, label: ''};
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
    const entry: GeoEntry = {
      lat: Number(first.latitude),
      lon: Number(first.longitude),
      label: String(first.name || q),
      fetchedAt: Date.now(),
    };
    writeGeoCache(key, entry);
    cfgLat = entry.lat;
    cfgLon = entry.lon;
    onCoordsCb?.(entry.lat, entry.lon, entry.label);
    return entry;
  }
  return {lat: cfgLat, lon: cfgLon, label: q};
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
      snapshot = {...cached, city: cityLabel || cached.city, fromCache: true};
      onUpdateCb?.(snapshot);
      scheduleNext(CACHE_TTL_MS - age);
      return;
    }

    if (coordsMatch && cached) {
      snapshot = {...cached, city: cityLabel || cached.city, fromCache: true};
      onUpdateCb?.(snapshot);
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat.toFixed(4)}&longitude=${targetLon.toFixed(4)}&current=weather_code,cloud_cover,precipitation,rain,snowfall,wind_speed_10m,temperature_2m&timezone=auto`;
    const json = await fetchJson(url);
    if (seq !== syncSeq || !enabled) return;

    if (json?.current) {
      const now = Date.now();
      const live = mapOpenMeteo(json.current, cityLabel || cached?.city || '', targetLat, targetLon, now, false);
      snapshot = live;
      writeWeatherCache(live);
      onUpdateCb?.(live);
      scheduleNext(CACHE_TTL_MS);
      return;
    }
    scheduleNext(RETRY_MS);
  } catch (err) {
    if (seq !== syncSeq || !enabled) return;
    console.warn('[weatherApi]', err);
    scheduleNext(RETRY_MS);
  }
}

export function configureWeatherApi(opts: WeatherApiOpts) {
  let coordsChanged = false;
  if (opts.city !== undefined && opts.city !== cfgCity) { cfgCity = opts.city; coordsChanged = true; }
  if (opts.lat !== undefined && isFinite(opts.lat) && Math.abs(opts.lat - cfgLat) > 1e-4) { cfgLat = opts.lat; coordsChanged = true; }
  if (opts.lon !== undefined && isFinite(opts.lon) && Math.abs(opts.lon - cfgLon) > 1e-4) { cfgLon = opts.lon; coordsChanged = true; }
  if (opts.onUpdate) onUpdateCb = opts.onUpdate;
  if (opts.onCoords) onCoordsCb = opts.onCoords;

  const wasEnabled = enabled;
  if (opts.enabled !== undefined) enabled = opts.enabled;

  if (!enabled) {
    if (debounceId !== null) { clearTimeout(debounceId); debounceId = null; }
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

export function setWeatherApiEnabled(val: boolean) {
  configureWeatherApi({enabled: val});
}

export function setWeatherApiPaused(val: boolean) {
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

export function getLiveWeatherSnapshot(): LiveWeather | null {
  return snapshot;
}
