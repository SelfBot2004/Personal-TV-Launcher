/* Veylora Wallhaven backdrop engine.
 * Fetches metadata progressively; images are loaded only when selected, using WebView's HTTP cache.
 * The catalogue's search filters and 15-minute rotation settings remain the source of truth.
 */
(() => {
  'use strict';

  const CATALOGUE_URL = 'halation/wallhaven-catalog.json';
  const WALLHAVEN_ENDPOINT = 'https://wallhaven.cc/api/v1/search';
  const CACHE_KEY = 'veylora-wallhaven-metadata-v4';
  const API_KEY_STORAGE = 'veylora-wallhaven-api-key';
  const MAX_CACHED_IMAGES = 1800;
  const MAX_PAGES_PER_TITLE = 2;
  const REQUEST_GAP_MS = 900;
  const RETRY_LIMIT = 3;

  let catalogue;
  let groups = new Map();
  let layers = [];
  let activeLayer = 0;
  let rotationTimer = null;
  let scanStarted = false;
  let rotationPaused = false;
  let rotationIntervalMinutes = 15;
  let typeFilter = 'all';
  let styleFilter = 'cinematic';
  let purityMode = 'sfw';
  let lastRequestAt = 0;
  let requestGate = Promise.resolve();
  let scannedTitles = 0;
  let scanInProgress = false;
  let scanErrors = 0;
  let scanGeneration = 0;
  let imageRequestGeneration = 0;
  let apiKeyCache = null;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const unique = items => [...new Map(items.map(item => [item.id, item])).values()];

  function cacheStorageKey() { return CACHE_KEY + '-' + purityMode + '-' + styleFilter; }

  function readCache() {
    try {
      const parsed = JSON.parse(localStorage.getItem(cacheStorageKey()) || '{}');
      if (parsed.version !== 1 || !parsed.groups) return;
      for (const [title, images] of Object.entries(parsed.groups)) {
        const trustedTitle = catalogue && catalogue.titles.find(item => item.title === title && ['film', 'tv'].includes(item.type));
        if (!trustedTitle || !Array.isArray(images)) continue;
        const safeImages = images.filter(item => item && typeof item === 'object' &&
          typeof item.id === 'string' && /^[a-zA-Z0-9]{1,32}$/.test(item.id) &&
          typeof item.purity === 'string' && item.purity === (purityMode === 'nsfw' ? '001' : '100') &&
          safeImageUrl(item.url)).map(item => ({
            id: item.id, url: safeImageUrl(item.url), thumb: safeImageUrl(item.thumb) || safeImageUrl(item.url),
            title: trustedTitle.title, type: trustedTitle.type, purity: item.purity
          }));
        if (safeImages.length) groups.set(title, unique(safeImages).slice(0, MAX_CACHED_IMAGES));
      }
    } catch (_) {}
  }

  function saveCache() {
    try {
      const data = {};
      const entries = [...groups.entries()].filter(([, images]) => images.length);
      const perTitle = Math.max(1, Math.floor(MAX_CACHED_IMAGES / Math.max(1, entries.length)));
      let remaining = MAX_CACHED_IMAGES;
      for (const [title, images] of entries) {
        if (remaining <= 0) break;
        const keep = images.slice(0, Math.min(perTitle, remaining));
        if (keep.length) data[title] = keep;
        remaining -= keep.length;
      }
      localStorage.setItem(cacheStorageKey(), JSON.stringify({ version: 1, groups: data }));
    } catch (_) {
      // Storage can be unavailable or full; live rotation still works for this session.
    }
  }

  async function requestPage(title, page) {
    // Serialize request starts across workers so the provider never receives a burst.
    let release;
    const previous = requestGate;
    requestGate = new Promise(resolve => { release = resolve; });
    await previous;
    const wait = Math.max(0, REQUEST_GAP_MS - (Date.now() - lastRequestAt));
    if (wait) await sleep(wait);
    lastRequestAt = Date.now();
    release();

    const params = new URLSearchParams({
      q: styleFilter === 'cinematic' ? title.query + ' +cinematic' : title.query,
      categories: catalogue.defaults.categories,
      purity: purityMode === 'nsfw' ? '001' : '100',
      resolutions: catalogue.defaults.resolutions,
      ratios: catalogue.defaults.ratios,
      sorting: catalogue.defaults.sorting,
      page: String(page),
      per_page: String(catalogue.defaults.resultsPerPage || 24)
    });
    let lastError;
    for (let attempt = 0; attempt < RETRY_LIMIT; attempt++) {
      try {
        const apiKey = getApiKey();
        const response = await fetch(WALLHAVEN_ENDPOINT + '?' + params.toString(), {
          method: 'GET',
          headers: Object.assign({ Accept: 'application/json' }, apiKey ? { 'X-API-Key': apiKey } : {}),
          cache: 'no-store'
        });
        if (response.status === 429 || response.status >= 500) {
          const retryAfter = Number(response.headers.get('Retry-After')) || (2 ** attempt) * 2000;
          await sleep(Math.min(retryAfter, 15000));
          continue;
        }
        if (!response.ok) throw new Error('Wallhaven HTTP ' + response.status);
        return await response.json();
      } catch (error) {
        lastError = error;
        if (attempt < RETRY_LIMIT - 1) await sleep((2 ** attempt) * 1200);
      }
    }
    throw lastError || new Error('Wallhaven request failed');
  }

  function getApiKey() {
    if (apiKeyCache !== null) return apiKeyCache;
    try {
      if (window.NATIVE && typeof window.NATIVE.wallhavenApiKey === 'function') {
        const secure = window.NATIVE.wallhavenApiKey() || '';
        if (secure) return (apiKeyCache = secure);
        // One-time migration for keys saved by older Veylora builds before Android Keystore storage existed.
        const legacy = localStorage.getItem(API_KEY_STORAGE) || '';
        if (!legacy) return (apiKeyCache = '');
        if (typeof window.NATIVE.setWallhavenApiKey !== 'function' ||
            !window.NATIVE.setWallhavenApiKey(legacy)) return (apiKeyCache = '');
        localStorage.removeItem(API_KEY_STORAGE);
        return (apiKeyCache = window.NATIVE.wallhavenApiKey() || '');
      }
      return (apiKeyCache = localStorage.getItem(API_KEY_STORAGE) || '');
    } catch (_) { return (apiKeyCache = ''); }
  }

  function safeImageUrl(value) {
    const raw = String(value || '');
    if (!/^https:\/\/(?:wallhaven\.cc|w\.wallhaven\.cc)(?::443)?\//i.test(raw) ||
        raw !== raw.trim() || raw.includes(' ') || raw.includes('"') || raw.includes("'") ||
        raw.includes('<') || raw.includes('>') || raw.includes('\\')) return '';
    return raw;
  }

  function normalise(result, title) {
    if (!result || !result.id || !/^[a-zA-Z0-9]{1,32}$/.test(String(result.id))) return null;
    const url = safeImageUrl(result.path);
    if (!url) return null;
    const purity = String(result.purity || '');
    if (purity !== (purityMode === 'nsfw' ? '001' : '100')) return null;
    const thumb = safeImageUrl(result.thumbs && (result.thumbs.large || result.thumbs.original) || result.path);
    return {
      id: String(result.id),
      url,
      thumb: thumb || url,
      title: title.title,
      type: title.type,
      purity
    };
  }

  function addResults(title, results) {
    const current = groups.get(title.title) || [];
    const merged = unique(current.concat(results.map(item => normalise(item, title)).filter(Boolean)));
    groups.set(title.title, merged.slice(0, MAX_CACHED_IMAGES));
    if (!current.length && merged.length) showNext();
  }

  async function scanTitle(title, generation) {
    let page = 1;
    let lastPage = 1;
    do {
      if (generation !== scanGeneration) return;
      try {
        const payload = await requestPage(title, page);
        if (generation !== scanGeneration) return;
        if (!payload || !Array.isArray(payload.data)) break;
        addResults(title, payload.data);
        lastPage = Math.max(1, Math.min(MAX_PAGES_PER_TITLE, Number(payload.meta && payload.meta.last_page) || 1));
        page++;
        if (page % 5 === 0) saveCache();
      } catch (_) {
        if (generation !== scanGeneration) return;
        scanErrors++;
        break; // Keep cached/previously fetched results and continue with the next title.
      }
    } while (page <= lastPage && generation === scanGeneration);
    if (generation !== scanGeneration) return;
    scannedTitles++;
    saveCache();
  }

  async function scanCatalogue() {
    if (scanStarted) return;
    scanStarted = true;
    const generation = ++scanGeneration;
    scanInProgress = true;
    scannedTitles = 0;
    scanErrors = 0;
    // A small worker pool keeps the API responsive and avoids a burst of requests.
    let cursor = 0;
    const workers = Array.from({ length: 2 }, async () => {
      while (cursor < catalogue.titles.length && generation === scanGeneration) {
        const title = catalogue.titles[cursor++];
        await scanTitle(title, generation);
      }
    });
    await Promise.all(workers);
    if (generation === scanGeneration) scanInProgress = false;
  }

  function allGroups() {
    return [...groups.entries()].filter(([, images]) => images.length);
  }

  function pickImage() {
    const available = allGroups();
    if (!available.length) return null;
    const eligible = available.filter(([name, images]) => images.some(item => typeFilter === 'all' || item.type === typeFilter));
    if (!eligible.length) return null;
    const [title, images] = eligible[Math.floor(Math.random() * eligible.length)];
    if (!images.length) return null;
    const previous = layers[activeLayer] && layers[activeLayer].dataset.wallhavenId;
    let choices = images.filter(item => typeFilter === 'all' || item.type === typeFilter);
    if (choices.length > 1) choices = choices.filter(item => item.id !== previous);
    const image = choices[Math.floor(Math.random() * choices.length)];
    return image ? { ...image, group: title } : null;
  }

  function showNext() {
    const requestId = ++imageRequestGeneration;
    const image = pickImage();
    if (!image || !layers.length) return;
    const nextIndex = 1 - activeLayer;
    const layer = layers[nextIndex];
    const preload = new Image();
    preload.onload = () => {
      if (requestId !== imageRequestGeneration) return;
      layer.style.backgroundImage =
        'linear-gradient(90deg, rgba(5,7,14,.48), rgba(5,7,14,.08)), linear-gradient(0deg, rgba(5,7,14,.36), transparent 62%), url("' +
        image.url.replace(/"/g, '%22') + '")';
      layer.dataset.wallhavenId = image.id;
      layer.dataset.wallhavenTitle = image.title;
      layer.dataset.wallhavenType = image.type;
      layer.dataset.wallhavenPurity = image.purity;
      layer.classList.add('is-visible');
      layers[activeLayer].classList.remove('is-visible');
      activeLayer = nextIndex;
      try { localStorage.setItem('veylora-wallhaven-current', JSON.stringify(image)); } catch (_) {}
    };
    preload.onerror = () => {};
    preload.src = image.url;
  }

  async function start() {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    const ground = stage.querySelector('.ground');
    if (!ground) return;

    layers = [0, 1].map(index => {
      const layer = document.createElement('div');
      layer.className = 'wallhaven-layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.dataset.layer = String(index);
      stage.insertBefore(layer, stage.querySelector('.bg-glow'));
      return layer;
    });

    try {
      const response = await fetch(CATALOGUE_URL, { cache: 'no-cache' });
      if (!response.ok) throw new Error('Catalogue unavailable');
      catalogue = await response.json();
      if (catalogue.endpoint !== WALLHAVEN_ENDPOINT || !Array.isArray(catalogue.titles) || !catalogue.defaults) throw new Error('Invalid catalogue');
    } catch (_) {
      return;
    }

    try {
      const settings = JSON.parse(localStorage.getItem('veylora-wallpaper-settings') || '{}');
      rotationPaused = !!settings.paused;
      rotationIntervalMinutes = [5, 15, 30, 60].includes(Number(settings.interval)) ? Number(settings.interval) : 15;
      typeFilter = ['all', 'film', 'tv'].includes(settings.filter) ? settings.filter : 'all';
      styleFilter = ['cinematic', 'all'].includes(settings.style) ? settings.style : 'cinematic';
      purityMode = settings.purity === 'nsfw' ? 'nsfw' : 'sfw';
    } catch (_) {}
    if (purityMode === 'nsfw' && !getApiKey()) {
      purityMode = 'sfw';
      saveSettings();
    }
    // Load only the cache matching the restored purity and style settings.
    readCache();
    showNext();
    scheduleRotation();
    scanCatalogue();
  }

  function saveSettings() {
    try { localStorage.setItem('veylora-wallpaper-settings', JSON.stringify({
      paused: rotationPaused, interval: rotationIntervalMinutes, filter: typeFilter, style: styleFilter, purity: purityMode
    })); } catch (_) {}
  }
  function scheduleRotation() {
    if (rotationTimer) clearInterval(rotationTimer);
    rotationTimer = setInterval(() => { if (!rotationPaused) showNext(); }, rotationIntervalMinutes * 60000);
  }
  function setPaused(value) { rotationPaused = !!value; saveSettings(); }
  function setIntervalMinutes(value) {
    const n = Number(value);
    if (![5, 15, 30, 60].includes(n)) return;
    rotationIntervalMinutes = n; saveSettings(); scheduleRotation();
  }
  function setTypeFilter(value) {
    if (!['all', 'film', 'tv'].includes(value)) return;
    typeFilter = value;
    saveSettings();
    const current = layers[activeLayer];
    if (current && value !== 'all' && current.dataset.wallhavenType && current.dataset.wallhavenType !== value) {
      clearDisplayedWallpaper();
    }
    showNext();
  }
  function setPurityMode(value) {
    if (!['sfw', 'nsfw'].includes(value)) return;
    if (value === 'nsfw' && !getApiKey()) { return false; }
    clearDisplayedWallpaper();
    purityMode = value;
    saveSettings();
    clearIndex();
    return true;
  }
  function togglePurityMode() { return setPurityMode(purityMode === 'sfw' ? 'nsfw' : 'sfw'); }
  function setApiKey(value) {
    const key = String(value || '').trim();
    try {
      if (window.NATIVE && typeof window.NATIVE.setWallhavenApiKey === 'function') {
        const saved = !!window.NATIVE.setWallhavenApiKey(key);
        if (saved) {
          localStorage.removeItem(API_KEY_STORAGE);
          apiKeyCache = key;
          if (!key && purityMode === 'nsfw') {
            clearDisplayedWallpaper();
            purityMode = 'sfw';
            saveSettings();
            clearIndex();
          }
        }
        return saved;
      }
      if (key) localStorage.setItem(API_KEY_STORAGE, key);
      else localStorage.removeItem(API_KEY_STORAGE);
      apiKeyCache = key;
      if (!key && purityMode === 'nsfw') {
        clearDisplayedWallpaper();
        purityMode = 'sfw';
        saveSettings();
        clearIndex();
      }
      return true;
    } catch (_) { return false; }
  }
  function setStyleFilter(value) {
    if (!['cinematic', 'all'].includes(value)) return;
    clearDisplayedWallpaper();
    styleFilter = value;
    saveSettings();
    clearIndex();
  }
  function getState() {
    return {
      paused: rotationPaused,
      interval: rotationIntervalMinutes,
      filter: typeFilter,
      style: styleFilter,
      purity: purityMode,
      apiKeyConfigured: !!getApiKey(),
      cachedImages: [...groups.values()].reduce((sum, items) => sum + items.length, 0),
      cachedTitles: groups.size,
      scannedTitles,
      totalTitles: catalogue && Array.isArray(catalogue.titles) ? catalogue.titles.length : 0,
      scanInProgress,
      scanErrors
    };
  }
  function clearDisplayedWallpaper() {
    imageRequestGeneration++;
    for (const layer of layers) {
      layer.classList.remove('is-visible');
      layer.style.backgroundImage = 'none';
      delete layer.dataset.wallhavenId;
      delete layer.dataset.wallhavenTitle;
      delete layer.dataset.wallhavenType;
      delete layer.dataset.wallhavenPurity;
    }
    activeLayer = 0;
  }

  function clearIndex() {
    scanGeneration++;
    scanInProgress = false;
    groups.clear();
    scannedTitles = 0;
    scanErrors = 0;
    scanStarted = false;
    try { localStorage.removeItem(cacheStorageKey()); } catch (_) {}
    if (catalogue) scanCatalogue();
  }
  window.WallhavenBackground = { start, rotateNow: showNext, setPaused, setIntervalMinutes, setTypeFilter, setStyleFilter, setPurityMode, togglePurityMode, setApiKey, getState, clearIndex };
})();
