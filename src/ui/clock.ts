import type {WeatherKind} from '../anime/hillside/weather';

export type ClockPos =
  | 'top-left' | 'top-center' | 'top-right'
  | 'center-left' | 'center' | 'center-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

export type ClockLang =
  | 'pt-BR' | 'auto' | 'en' | 'es' | 'fr' | 'de'
  | 'it' | 'ja' | 'ko' | 'zh-CN' | 'zh-TW' | 'ru';

export type ClockConfig = {
  show: boolean;
  pos: ClockPos;
  scale: number;
  offsetX: number;
  offsetY: number;
  format24h: boolean;
  lang: ClockLang;
  unit: 'c' | 'f';
};

export type ClockWeatherInput = {
  kind: WeatherKind;
  overcast: number;
  isNight: boolean;
  golden?: number;
  moonPhase?: number;
  isSouth?: boolean;
  tempC: number | null;
  label?: string;
};

const VALID_POS = new Set<ClockPos>([
  'top-left', 'top-center', 'top-right',
  'center-left', 'center', 'center-right',
  'bottom-left', 'bottom-center', 'bottom-right',
]);

export function parseClockPos(raw: string | null): ClockPos {
  const s = (raw ?? '').trim().toLowerCase() as ClockPos;
  return VALID_POS.has(s) ? s : 'top-right';
}

export function parseClockLang(raw: string | null): ClockLang {
  const s = (raw ?? '').trim().toLowerCase().replace(/_/g, '-');
  if (!s) return 'pt-BR';
  if (s === 'auto' || s === 'system') return 'auto';
  if (s === 'pt-br' || s === 'pt' || s.startsWith('pt-')) return 'pt-BR';
  if (s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo' || s.includes('hant')) return 'zh-TW';
  if (s === 'zh' || s.startsWith('zh-')) return 'zh-CN';
  const base = s.split('-')[0];
  if (base === 'en' || base === 'es' || base === 'fr' || base === 'de' || base === 'it' || base === 'ja' || base === 'ko' || base === 'ru') {
    return base;
  }
  return 'pt-BR';
}

type IconKey = 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'storm' | 'snow';

const ICONS: Record<IconKey, string> = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8a7.8 7.8 0 1 0 9.6 9.6Z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 17.5h10.4a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-1.4A3.8 3.8 0 0 0 6.8 17.5Z"/></svg>',
  fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 12.2h11.6a3.1 3.1 0 0 0 .3-6.2 4.5 4.5 0 0 0-8.6-1.2 3.3 3.3 0 0 0-3.3 7.4Z"/><path d="M4.5 15.8h15M6.5 19.2h11"/></svg>',
  rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 14h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 14Z"/><path d="M8.5 17.2 7.2 20.4M12.5 17.2 11.2 20.4M16.5 17.2 15.2 20.4"/></svg>',
  storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.6h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 13.6Z"/><path d="m12.8 14.2-2.2 3.6h3l-1.8 3.6"/></svg>',
  snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.8h11a3.2 3.2 0 0 0 .3-6.4 4.7 4.7 0 0 0-9-1.2A3.4 3.4 0 0 0 6.5 13.8Z"/><circle cx="8.5" cy="17.8" r=".8" fill="currentColor"/><circle cx="12.2" cy="19.6" r=".8" fill="currentColor"/><circle cx="15.8" cy="17.8" r=".8" fill="currentColor"/></svg>',
};

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

type KnownLang = Exclude<ClockLang, 'auto'>;

const WEATHER_TEXT: Record<KnownLang, Record<WeatherKind, string>> = {
  'pt-BR': {clear: 'limpo', fog: 'neblina', rain: 'chuva', storm: 'tempestade', snow: 'neve'},
  en: {clear: 'clear', fog: 'fog', rain: 'rain', storm: 'storm', snow: 'snow'},
  es: {clear: 'despejado', fog: 'niebla', rain: 'lluvia', storm: 'tormenta', snow: 'nieve'},
  fr: {clear: 'clair', fog: 'brouillard', rain: 'pluie', storm: 'orage', snow: 'neige'},
  de: {clear: 'klar', fog: 'Nebel', rain: 'Regen', storm: 'Gewitter', snow: 'Schnee'},
  it: {clear: 'sereno', fog: 'nebbia', rain: 'pioggia', storm: 'temporale', snow: 'neve'},
  ja: {clear: '晴れ', fog: '霧', rain: '雨', storm: '嵐', snow: '雪'},
  ko: {clear: '맑음', fog: '안개', rain: '비', storm: '폭풍', snow: '눈'},
  'zh-CN': {clear: '晴朗', fog: '雾', rain: '雨', storm: '雷暴', snow: '雪'},
  'zh-TW': {clear: '晴朗', fog: '霧', rain: '雨', storm: '雷暴', snow: '雪'},
  ru: {clear: 'ясно', fog: 'туман', rain: 'дождь', storm: 'гроза', snow: 'снег'},
};

const INTL_LOCALE: Record<KnownLang, string> = {
  'pt-BR': 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  ja: 'ja-JP',
  ko: 'ko-KR',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  ru: 'ru-RU',
};

const dateFormatCache = new Map<string, Intl.DateTimeFormat>();

function getSystemLocale(): string {
  if (typeof navigator === 'undefined') return 'pt-BR';
  return navigator.language || navigator.languages?.[0] || 'pt-BR';
}

function resolveLang(lang: ClockLang): {locale: string; dictLang: KnownLang} {
  if (lang !== 'auto') {
    return {locale: INTL_LOCALE[lang], dictLang: lang};
  }
  const sys = getSystemLocale();
  const norm = sys.trim().toLowerCase().replace(/_/g, '-');
  if (norm === 'pt' || norm.startsWith('pt-')) return {locale: sys, dictLang: 'pt-BR'};
  if (norm === 'zh-tw' || norm === 'zh-hk' || norm === 'zh-mo' || norm.includes('hant')) return {locale: sys, dictLang: 'zh-TW'};
  if (norm === 'zh' || norm.startsWith('zh-')) return {locale: sys, dictLang: 'zh-CN'};
  const base = norm.split('-')[0];
  if (base === 'en' || base === 'es' || base === 'fr' || base === 'de' || base === 'it' || base === 'ja' || base === 'ko' || base === 'ru') {
    return {locale: sys, dictLang: base};
  }
  return {locale: sys, dictLang: 'en'};
}

function formatClockDate(now: Date, locale: string, dictLang: KnownLang): string {
  if (dictLang === 'pt-BR') {
    return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
  }
  try {
    let fmt = dateFormatCache.get(locale);
    if (!fmt) {
      fmt = new Intl.DateTimeFormat(locale, {weekday: 'short', day: 'numeric', month: 'short'});
      dateFormatCache.set(locale, fmt);
    }
    return fmt.format(now);
  } catch {
    return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`;
  }
}

function moonPhaseSvg(phase: number, south = false): string {
  const p = ((phase % 1) + 1) % 1;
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
  const termSweep = illum < 0.5 ? (limbRight ? 0 : 1) : (limbRight ? 1 : 0);
  const y0 = (cy - r).toFixed(2), y1 = (cy + r).toFixed(2);
  const d = `M ${cx} ${y0} A ${r} ${r} 0 0 ${limbSweep} ${cx} ${y1} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${cx} ${y0} Z`;
  return `<svg viewBox="0 0 24 24" fill="none">${ring}<path d="${d}" fill="currentColor" fill-opacity="0.92"/></svg>`;
}

function pickIcon(kind: WeatherKind, overcast: number, isNight: boolean): IconKey {
  if (kind === 'storm' || kind === 'rain' || kind === 'snow' || kind === 'fog') return kind;
  if (overcast >= 0.35) return 'cloud';
  return isNight ? 'moon' : 'sun';
}

export function createClockWidget(el: HTMLElement | null) {
  const cfg: ClockConfig = {
    show: true,
    pos: 'top-right',
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    format24h: true,
    lang: 'pt-BR',
    unit: 'c',
  };

  let timeMain: Text | null = null;
  let ampmEl: HTMLSpanElement | null = null;
  let dateEl: HTMLSpanElement | null = null;
  let icoEl: HTMLSpanElement | null = null;
  let tempEl: HTMLSpanElement | null = null;
  let lastIconKey: string = '';
  let lastTimeStr = '';
  let lastAmpmStr = '';
  let lastAmpmShow: boolean | null = null;
  let lastDateStr = '';
  let lastTempStr = '';
  let lastClassName = '';
  let lastScale = NaN;
  let lastOx = NaN;
  let lastOy = NaN;
  let lastWx: ClockWeatherInput = {kind: 'clear', overcast: 0, isNight: false, tempC: null, label: 'limpo'};

  if (el) {
    const timeDiv = document.createElement('div');
    timeDiv.className = 'clk-time';
    timeMain = document.createTextNode('00:00');
    ampmEl = document.createElement('span');
    ampmEl.className = 'clk-ampm';
    timeDiv.append(timeMain, ampmEl);

    const metaDiv = document.createElement('div');
    metaDiv.className = 'clk-meta';
    dateEl = document.createElement('span');
    dateEl.className = 'clk-date';
    const sep = document.createElement('span');
    sep.className = 'clk-sep';
    const wxWrap = document.createElement('span');
    wxWrap.className = 'clk-wx';
    icoEl = document.createElement('span');
    icoEl.className = 'clk-ico';
    tempEl = document.createElement('span');
    tempEl.className = 'clk-temp';
    wxWrap.append(icoEl, tempEl);
    metaDiv.append(dateEl, sep, wxWrap);

    el.textContent = '';
    el.append(timeDiv, metaDiv);
  }

  function renderText() {
    if (!el || !cfg.show || !timeMain || !ampmEl || !dateEl || !icoEl || !tempEl) return;
    const now = new Date();
    const h24 = now.getHours();
    const min = String(now.getMinutes()).padStart(2, '0');
    let timeStr: string, ampmStr: string, ampmShow: boolean;
    if (cfg.format24h) {
      timeStr = `${String(h24).padStart(2, '0')}:${min}`;
      ampmStr = '';
      ampmShow = false;
    } else {
      const h12 = h24 % 12 || 12;
      timeStr = `${h12}:${min}`;
      ampmStr = h24 >= 12 ? 'pm' : 'am';
      ampmShow = true;
    }
    if (timeStr !== lastTimeStr) { timeMain.nodeValue = timeStr; lastTimeStr = timeStr; }
    if (ampmStr !== lastAmpmStr) { ampmEl.textContent = ampmStr; lastAmpmStr = ampmStr; }
    if (ampmShow !== lastAmpmShow) { ampmEl.style.display = ampmShow ? 'inline' : 'none'; lastAmpmShow = ampmShow; }

    const {locale, dictLang} = resolveLang(cfg.lang);
    const dateStr = formatClockDate(now, locale, dictLang);
    if (dateStr !== lastDateStr) { dateEl.textContent = dateStr; lastDateStr = dateStr; }

    const iconKey = pickIcon(lastWx.kind, lastWx.overcast, lastWx.isNight);
    const moonBucket = iconKey === 'moon' && lastWx.moonPhase !== undefined
      ? `moon:${Math.round((((lastWx.moonPhase % 1) + 1) % 1) * 28)}:${lastWx.isSouth ? 1 : 0}`
      : iconKey;
    if (moonBucket !== lastIconKey) {
      lastIconKey = moonBucket;
      icoEl.innerHTML = iconKey === 'moon' && lastWx.moonPhase !== undefined
        ? moonPhaseSvg(lastWx.moonPhase, lastWx.isSouth)
        : ICONS[iconKey];
    }

    const tempStr = (lastWx.tempC !== null && isFinite(lastWx.tempC))
      ? `${cfg.unit === 'f' ? Math.round(lastWx.tempC * 9 / 5 + 32) : Math.round(lastWx.tempC)}°${cfg.unit === 'f' ? 'F' : 'C'}`
      : (WEATHER_TEXT[dictLang]?.[lastWx.kind] ?? lastWx.label ?? '');
    if (tempStr !== lastTempStr) { tempEl.textContent = tempStr; lastTempStr = tempStr; }
  }

  function syncStyle() {
    if (!el) return;
    const mood = lastWx.isNight ? ' is-night' : (lastWx.golden ?? 0) > 0.35 ? ' is-golden' : '';
    const cls = `pos-${cfg.pos}${cfg.show ? '' : ' hide'}${mood}`;
    if (cls !== lastClassName) { el.className = cls; lastClassName = cls; }
    if (cfg.scale !== lastScale) { el.style.setProperty('--clk-scale', String(cfg.scale)); lastScale = cfg.scale; }
    if (cfg.offsetX !== lastOx) { el.style.setProperty('--clk-ox', `${cfg.offsetX}vw`); lastOx = cfg.offsetX; }
    if (cfg.offsetY !== lastOy) { el.style.setProperty('--clk-oy', `${cfg.offsetY}vh`); lastOy = cfg.offsetY; }
  }

  function applyConfig(partial: Partial<ClockConfig>) {
    if (partial.show !== undefined) cfg.show = partial.show;
    if (partial.pos !== undefined) cfg.pos = partial.pos;
    if (partial.scale !== undefined && isFinite(partial.scale)) cfg.scale = Math.max(0.6, Math.min(1.6, partial.scale));
    if (partial.offsetX !== undefined && isFinite(partial.offsetX)) cfg.offsetX = Math.max(-20, Math.min(20, partial.offsetX));
    if (partial.offsetY !== undefined && isFinite(partial.offsetY)) cfg.offsetY = Math.max(-20, Math.min(20, partial.offsetY));
    if (partial.format24h !== undefined) cfg.format24h = partial.format24h;
    if (partial.lang !== undefined) cfg.lang = partial.lang;
    if (partial.unit !== undefined) cfg.unit = partial.unit;
    syncStyle();
    renderText();
  }

  function update(wx: ClockWeatherInput) {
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
  return {applyConfig, update};
}
