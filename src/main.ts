import {paintOneOak, setCameraMotion, setMouseParallax, setMouseTarget} from './anime/hillside/oneOak';
import {W, H} from './anime/hillside/wind';
import {createRenderer, GpuCore, initGpuCore, Renderer} from './gpu/renderer';
import {
  Season, getActiveSeason, getClockConfig, getLocation, hasFogOverride, isSouth, parseTimePreset, setClockConfig,
  setFogOverride, setHolidaysEnabled, setLocationConfig, setSeasonPref, setSkyFeatures, timeOfDay,
} from './anime/hillside/sky';
import {
  getWeatherMode, setLiveWeather, setWeatherMode, WEATHER_LABEL,
  WeatherMode, weatherAt,
} from './anime/hillside/weather';
import {
  configureWeatherApi, getLiveWeatherSnapshot, setWeatherApiEnabled, setWeatherApiPaused,
} from './anime/hillside/weatherApi';
import {createClockWidget, parseClockLang, parseClockPos} from './ui/clock';
import {FlowerColorConfig, FlowerColorMode, parseWeColor} from './anime/hillside/grass';

const canvas = document.getElementById('stage') as HTMLCanvasElement;
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const fixedT = params.has('t') ? parseFloat(params.get('t')!) : null;

const loader = document.getElementById('loader');
const hud = document.getElementById('hud');
const clockWidget = createClockWidget(document.getElementById('clock'));
clockWidget.applyConfig({
  show: params.get('clock') !== '0',
  pos: parseClockPos(params.get('clockpos')),
  scale: params.has('clockscale') && isFinite(parseFloat(params.get('clockscale')!)) ? parseFloat(params.get('clockscale')!) / 100 : 1,
  format24h: params.get('clock24h') !== '0',
  lang: parseClockLang(params.get('clocklang') ?? params.get('lang')),
  unit: params.get('tempunit')?.toLowerCase() === 'f' ? 'f' : 'c',
});
let showHud = params.get('debug') === '1';
const camParam = params.get('cameramotion') ?? params.get('cam');
if (camParam === '1' || camParam === 'true') setCameraMotion(true);
else if (camParam === '0' || camParam === 'false') setCameraMotion(false);
if (params.get('mouse') === '0' || params.get('mouseparallax') === '0') setMouseParallax(false);
let wildlifeEnabled = params.get('wildlife') !== '0';

window.addEventListener('pointermove', (e) => {
  const w = window.innerWidth || 1, h = window.innerHeight || 1;
  setMouseTarget((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1);
}, {passive: true});
document.addEventListener('mouseleave', () => setMouseTarget(0, 0));
window.addEventListener('blur', () => setMouseTarget(0, 0));

let elapsed = fixedT ?? 0;
let lastNow = 0;
let lastRender = 0;
let frames = 0, fpsT = 0;
let lastFps = 60;
let fpsLimit = 0;
let paused = false;

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
let gpu: Renderer | null = null;
let gpuCore: GpuCore | null = null;
let currentSeason: Season = getActiveSeason();
let bloomValue = params.has('bloom') ? parseFloat(params.get('bloom')!) : 0.14;
let fogOverrideEnabled = hasFogOverride();
let fogManual = 0.45;
let apiCity = params.get('city') ?? '';
let apiLat = getLocation().lat;
let apiLon = getLocation().lon;
let treeDensity = params.has('trees') && isFinite(parseFloat(params.get('trees')!))
  ? clamp(parseFloat(params.get('trees')!) / 100, 0.25, 2.0) : 1;
let shrubDensity = params.has('shrubs') && isFinite(parseFloat(params.get('shrubs')!))
  ? clamp(parseFloat(params.get('shrubs')!) / 100, 0, 2.5) : 1;
const VALID_FLOWER_MODES = new Set<FlowerColorMode>([
  'auto', 'custom1', 'custom2', 'custom3',
  'sakura', 'lavender', 'blue', 'red', 'yellow', 'white', 'wildflower',
]);
const parseFlowerMode = (v: unknown): FlowerColorMode => {
  const s = String(v ?? 'auto') as FlowerColorMode;
  return VALID_FLOWER_MODES.has(s) ? s : 'auto';
};
let flowerConfig: FlowerColorConfig = {
  mode: parseFlowerMode(params.get('flowercolors')),
  color1: parseWeColor(params.get('flower1'), [0.957, 0.784, 0.290]),
  color2: parseWeColor(params.get('flower2'), [0.965, 0.953, 0.918]),
  color3: parseWeColor(params.get('flower3'), [0.945, 0.541, 0.690]),
};
let ready = false;
let bakeToken = 0;
let densityTimer: ReturnType<typeof setTimeout> | null = null;

const SEASON_LABEL: Record<Season, string> = {summer: 'verão', autumn: 'outono', winter: 'inverno', christmas: 'natal', halloween: 'halloween', newyear: 'réveillon'};

function updateHud(fps: number, t: number) {
  if (!showHud || !hud) return;
  const td = timeOfDay(), wx = weatherAt(t, td, currentSeason);
  const hh = Math.floor(td.hour), mm = Math.floor((td.hour - hh) * 60);
  const fogPct = Math.round((hasFogOverride() ? td.fog : Math.min(1, Math.max(td.fog, wx.fogBoost) + wx.fogBoost * 0.18)) * 100);
  const live = getWeatherMode() === 'api' ? getLiveWeatherSnapshot() : null;
  const liveTag = live ? ` · ${Math.round(live.tempC)}°C (${Math.round(live.windKmh)} km/h)${live.city ? ' ' + live.city : ''}` : '';
  const windPct = Math.round(wx.windScale * 100);
  const goldenTag = td.golden > 0.05 ? ` · golden ${Math.round(td.golden * 100)}%` : '';
  hud.textContent = `${fps} fps · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · sol ${td.el.toFixed(1)}°${goldenTag} · ${SEASON_LABEL[currentSeason]} · ${WEATHER_LABEL[wx.kind]}${liveTag} · vento ${windPct}% · fog ${fogPct}%`;
}

function updateClock(t: number) {
  const td = timeOfDay(), wx = weatherAt(t, td, currentSeason);
  const live = getWeatherMode() === 'api' ? getLiveWeatherSnapshot() : null;
  clockWidget.update({
    kind: wx.kind,
    overcast: wx.overcast,
    isNight: td.night > 0.45,
    golden: td.golden,
    moonPhase: td.moonPhase,
    isSouth: isSouth(),
    tempC: live ? live.tempC : null,
    label: WEATHER_LABEL[wx.kind],
  });
}

function syncWeatherApi() {
  const isApi = getWeatherMode() === 'api';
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
      if (fixedT !== null && gpu) { gpu.render(elapsed); updateHud(60, elapsed); }
    },
  });
}

const setLoaderText = (msg: string) => {
  const p = loader?.querySelector('p');
  if (p) p.textContent = msg;
};

async function rebuildSeason(next: Season, force = false) {
  if (!ready || (!force && next === currentSeason)) return;
  const token = ++bakeToken;
  setLoaderText(`carregando ${SEASON_LABEL[next]}…`);
  loader?.classList.remove('hide');
  await new Promise((r) => setTimeout(r, 20));
  if (token !== bakeToken) return;
  try {
    gpu?.destroy(true);
    gpu = null;
    const scene = await paintOneOak(next, setLoaderText, {trees: treeDensity, shrubs: shrubDensity, deferLook: true});
    if (token !== bakeToken) return;
    currentSeason = next;
    if (!gpuCore) gpuCore = await initGpuCore(canvas);
    gpu = await createRenderer(canvas, scene, gpuCore);
    if (token !== bakeToken) return;
    gpu.setBloom(bloomValue);
    gpu.setFlowerColors(flowerConfig);
    gpu.setWildlife(wildlifeEnabled);
    (window as any).__render = (t: number) => gpu?.render(t);
    gpu.render(elapsed);
    await gpu.ready();
    if (token !== bakeToken) return;
    updateClock(elapsed);
    updateHud(60, elapsed);
    loader?.classList.add('hide');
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

// Register Wallpaper Engine listener synchronously at top level before start() runs.
(window as any).wallpaperPropertyListener = {
  applyUserProperties(props: Record<string, {value: any}>) {
    if (!props) return;

    if (props.weathersource) {
      const v = String(props.weathersource.value ?? 'api') as WeatherMode;
      setWeatherMode(v);
      setWeatherApiEnabled(v === 'api');
      if (v === 'api') syncWeatherApi();
    }

    let locChanged = false;
    let seasonNeedsRebuild = false;
    let forceDensityRebuild = false;
    if (props.city !== undefined) {
      apiCity = String(props.city.value ?? '').trim();
      locChanged = true;
    }
    if (props.latitude !== undefined) {
      const v = parseFloat(String(props.latitude.value));
      if (isFinite(v)) { apiLat = v; locChanged = true; }
    }
    if (props.longitude !== undefined) {
      const v = parseFloat(String(props.longitude.value));
      if (isFinite(v)) { apiLon = v; locChanged = true; }
    }
    if (locChanged) {
      setLocationConfig(apiLat, apiLon);
      syncWeatherApi();
      const next = getActiveSeason();
      if (ready && next !== currentSeason) seasonNeedsRebuild = true;
    }

    if (props.season) {
      const raw = String(props.season.value ?? 'auto');
      const pref = (raw === 'summer' || raw === 'autumn' || raw === 'winter' || raw === 'christmas' || raw === 'halloween' || raw === 'newyear') ? raw : 'auto';
      setSeasonPref(pref);
      const next = getActiveSeason();
      if (ready && next !== currentSeason) seasonNeedsRebuild = true;
    }

    if (props.holidays !== undefined || props.autochristmas !== undefined) {
      const raw = props.holidays !== undefined ? props.holidays.value : props.autochristmas.value;
      setHolidaysEnabled(Boolean(raw));
      const next = getActiveSeason();
      if (ready && next !== currentSeason) seasonNeedsRebuild = true;
    }

    let densityChanged = false;
    if (props.treedensity !== undefined) {
      const v = Number(props.treedensity.value);
      if (isFinite(v)) {
        const nextTree = clamp(v / 100, 0.25, 2.0);
        if (Math.abs(nextTree - treeDensity) > 0.001) { treeDensity = nextTree; densityChanged = true; }
      }
    }
    if (props.shrubdensity !== undefined) {
      const v = Number(props.shrubdensity.value);
      if (isFinite(v)) {
        const nextShrub = clamp(v / 100, 0, 2.5);
        if (Math.abs(nextShrub - shrubDensity) > 0.001) { shrubDensity = nextShrub; densityChanged = true; }
      }
    }
    if (densityChanged) forceDensityRebuild = true;
    if (seasonNeedsRebuild && ready) {
      if (densityTimer) { clearTimeout(densityTimer); densityTimer = null; }
      void rebuildSeason(getActiveSeason(), forceDensityRebuild);
    } else if (densityChanged && ready) {
      scheduleDensityRebuild();
    }

    let flowerChanged = false;
    if (props.flowercolors !== undefined) {
      flowerConfig.mode = parseFlowerMode(props.flowercolors.value);
      flowerChanged = true;
    }
    if (props.flowercolor1 !== undefined) {
      flowerConfig.color1 = parseWeColor(props.flowercolor1.value, flowerConfig.color1);
      flowerChanged = true;
    }
    if (props.flowercolor2 !== undefined) {
      flowerConfig.color2 = parseWeColor(props.flowercolor2.value, flowerConfig.color2);
      flowerChanged = true;
    }
    if (props.flowercolor3 !== undefined) {
      flowerConfig.color3 = parseWeColor(props.flowercolor3.value, flowerConfig.color3);
      flowerChanged = true;
    }
    if (flowerChanged) {
      gpu?.setFlowerColors(flowerConfig);
    }

    if (props.realtime !== undefined || props.timepreset !== undefined || props.customhour !== undefined) {
      const rt = props.realtime !== undefined ? Boolean(props.realtime.value) : undefined;
      const preset = props.timepreset !== undefined ? parseTimePreset(String(props.timepreset.value)) : undefined;
      const hr = props.customhour !== undefined
        ? Number(props.customhour.value)
        : (rt === false && getClockConfig().hour === null ? 12 : undefined);
      setClockConfig({realTime: rt, preset, hour: hr});
    }

    if (props.fogoverride !== undefined) fogOverrideEnabled = Boolean(props.fogoverride.value);
    if (props.fogamount !== undefined) fogManual = Number(props.fogamount.value) / 100;
    if (props.fogoverride !== undefined || props.fogamount !== undefined) {
      setFogOverride(fogOverrideEnabled ? fogManual : null);
    }

    if (props.fireflies !== undefined || props.meteors !== undefined) {
      setSkyFeatures({
        fireflies: props.fireflies ? Boolean(props.fireflies.value) : undefined,
        meteors: props.meteors ? Boolean(props.meteors.value) : undefined,
      });
    }

    if (props.bloom !== undefined) {
      bloomValue = Math.max(0, Math.min(1, Number(props.bloom.value) / 100));
      gpu?.setBloom(bloomValue);
    }

    if (props.cameramotion !== undefined) {
      setCameraMotion(Boolean(props.cameramotion.value));
    }

    if (props.mouseparallax !== undefined) {
      setMouseParallax(Boolean(props.mouseparallax.value));
    }

    if (props.wildlife !== undefined) {
      wildlifeEnabled = Boolean(props.wildlife.value);
      gpu?.setWildlife(wildlifeEnabled);
    }

    if (props.showhud !== undefined) {
      showHud = Boolean(props.showhud.value);
      if (hud) {
        hud.style.display = showHud ? 'block' : 'none';
        if (showHud) updateHud(lastFps, elapsed);
      }
    }

    if (
      props.showclock !== undefined || props.clockpos !== undefined || props.clockscale !== undefined ||
      props.clockoffsetx !== undefined || props.clockoffsety !== undefined ||
      props.clock24h !== undefined || props.clocklang !== undefined || props.tempunit !== undefined
    ) {
      clockWidget.applyConfig({
        show: props.showclock !== undefined ? Boolean(props.showclock.value) : undefined,
        pos: props.clockpos !== undefined ? parseClockPos(String(props.clockpos.value)) : undefined,
        scale: props.clockscale !== undefined ? Number(props.clockscale.value) / 100 : undefined,
        offsetX: props.clockoffsetx !== undefined ? Number(props.clockoffsetx.value) : undefined,
        offsetY: props.clockoffsety !== undefined ? Number(props.clockoffsety.value) : undefined,
        format24h: props.clock24h !== undefined ? Boolean(props.clock24h.value) : undefined,
        lang: props.clocklang !== undefined ? parseClockLang(String(props.clocklang.value)) : undefined,
        unit: props.tempunit !== undefined ? (String(props.tempunit.value).toLowerCase() === 'f' ? 'f' : 'c') : undefined,
      });
    }

    updateClock(elapsed);
    if ((fixedT !== null || paused) && gpu) { gpu.render(elapsed); updateHud(lastFps, elapsed); }
  },

  applyGeneralProperties(props: Record<string, any>) {
    if (props && props.fps !== undefined) {
      const v = Number(props.fps);
      fpsLimit = isFinite(v) && v > 0 ? v : 0;
    }
  },

  setPaused(isPaused: boolean) {
    paused = Boolean(isPaused);
    setWeatherApiPaused(paused);
    if (!paused) lastNow = 0;
  },
};

window.addEventListener('keydown', (e) => {
  const tgt = e.target as HTMLElement | null;
  if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'SELECT' || tgt.isContentEditable)) return;
  const k = e.key.toLowerCase();
  if (k === 'g') {
    const cfg = getClockConfig();
    const on = !cfg.realTime && cfg.preset === 'golden';
    setClockConfig(on ? {realTime: true, preset: 'custom'} : {realTime: false, preset: 'golden'});
    updateClock(elapsed);
    if ((fixedT !== null || paused) && gpu) { gpu.render(elapsed); updateHud(lastFps, elapsed); }
    return;
  }
  const wxMap: Record<string, WeatherMode> = {c: 'clear', f: 'fog', r: 'rain', t: 'storm', n: 'snow', a: 'auto', o: 'api'};
  if (k in wxMap) {
    setWeatherMode(wxMap[k]);
    syncWeatherApi();
    return;
  }
  const map: Record<string, 'auto' | Season> = {'1': 'summer', '2': 'autumn', '3': 'winter', '4': 'christmas', '5': 'halloween', '6': 'newyear', '0': 'auto'};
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
    const scene = await paintOneOak(startSeason, setLoaderText, {trees: startTrees, shrubs: startShrubs, deferLook: true});
    const t1 = performance.now();
    setLoaderText('enviando para GPU…');
    gpuCore = await corePromise;
    gpu = await createRenderer(canvas, scene, gpuCore);
    gpu.setBloom(bloomValue);
    gpu.setFlowerColors(flowerConfig);
    gpu.setWildlife(wildlifeEnabled);
    const t2 = performance.now();
    (window as any).__render = (t: number) => gpu?.render(t);
    (window as any).__getSceneInfo = () => {
      const td = timeOfDay(), wx = weatherAt(elapsed, td, currentSeason);
      const live = getWeatherMode() === 'api' ? getLiveWeatherSnapshot() : null;
      const fogPct = Math.round((hasFogOverride() ? td.fog : Math.min(1, Math.max(td.fog, wx.fogBoost) + wx.fogBoost * 0.18)) * 100);
      return {
        ready,
        paused,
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
        liveWeather: live ? {tempC: live.tempC, windKmh: live.windKmh, city: live.city, fromCache: live.fromCache} : null,
      };
    };
    (window as any).__ready = true;
    ready = true;
    syncWeatherApi();
    gpu.render(elapsed);
    await gpu.ready();
    const t3 = performance.now();
    if (showHud) console.log(`[timing] bake ${(t1 - t0) | 0}ms, gpu ${(t2 - t1) | 0}ms, firstFrame ${(t3 - t2) | 0}ms, total ${(t3 - t0) | 0}ms`);
    updateClock(elapsed);
    if (showHud && hud) { hud.style.display = 'block'; updateHud(lastFps, elapsed); }
    requestAnimationFrame(() => loader?.classList.add('hide'));
    const wantedSeason = getActiveSeason();
    if (
      wantedSeason !== startSeason ||
      Math.abs(treeDensity - startTrees) > 0.001 ||
      Math.abs(shrubDensity - startShrubs) > 0.001
    ) {
      void rebuildSeason(wantedSeason, true);
    }
    if (fixedT === null) {
      let lastSeasonCheck = 0, lastClockT = 0;
      const loop = (now: number) => {
        requestAnimationFrame(loop);
        if (paused || !gpu) return;
        if (now - lastSeasonCheck > 60000) {
          lastSeasonCheck = now;
          const next = getActiveSeason();
          if (next !== currentSeason) { void rebuildSeason(next); return; }
        }
        if (fpsLimit > 0 && lastRender > 0 && now - lastRender < 1000 / fpsLimit - 1) return;
        lastRender = now;
        if (lastNow) elapsed += Math.min(0.1, (now - lastNow) / 1000);
        lastNow = now;
        gpu.render(elapsed);
        if (now - lastClockT > 500) {
          lastClockT = now;
          updateClock(elapsed);
        }
        frames++;
        if (now - fpsT > 500) {
          lastFps = Math.round(frames * 1000 / (now - fpsT));
          frames = 0;
          fpsT = now;
          if (showHud && hud) updateHud(lastFps, elapsed);
        }
      };
      requestAnimationFrame(loop);
    }
  } catch (err) {
    console.error(err);
    if (loader) { loader.classList.remove('hide'); const p = loader.querySelector('p'); if (p) p.textContent = 'erro: ' + String(err); }
  }
}

void start();
