const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const pendingImages = [];
const layers = [];
const storage = new Map();
const secure = { value: '' };
const nativeCalls = [];
const stage = {
  querySelector(selector) {
    if (selector === '.ground') return {};
    if (selector === '.bg-glow') return {};
    return null;
  },
  insertBefore(layer) { layers.push(layer); }
};
class FakeImage {
  constructor() { this.onload = null; this.onerror = null; this._src = ''; pendingImages.push(this); }
  set src(value) { this._src = value; }
  get src() { return this._src; }
}
const context = {
  window: {
    NATIVE: {
      wallhavenApiKey: () => secure.value,
      setWallhavenApiKey: value => { nativeCalls.push(value); secure.value = value; return true; }
    }
  },
  document: {
    querySelector: selector => selector === '.stage' ? stage : null,
    createElement: () => ({
      style: {},
      dataset: {},
      classList: { add() {}, remove() {} },
      setAttribute() {}
    })
  },
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  },
  fetch: async () => ({
    ok: true,
    json: async () => ({
      endpoint: 'https://wallhaven.cc/api/v1/search',
      defaults: { categories: '100', purity: '100', resolutions: '3840x2160', ratios: '16x9', sorting: 'relevance', resultsPerPage: 24 },
      titles: [
        { type: 'film', title: 'Test Film', query: 'Test Film' },
        { type: 'tv', title: 'Test Film', query: 'Test Film' }
      ]
    })
  }),
  Image: FakeImage,
  URLSearchParams,
  URL,
  setInterval: () => 1,
  clearInterval() {},
  Date,
  Math: { random: () => 0, floor: Math.floor },
  Promise,
  console
};
vm.runInNewContext(fs.readFileSync('halation/wallhaven.js', 'utf8'), context);
storage.set('veylora-wallhaven-metadata-v4-sfw-cinematic', JSON.stringify({
  version: 1,
  groups: {
    'Test Film': [
      { id: 'sfw-1', url: 'https://wallhaven.cc/full/test.jpg', thumb: '', title: 'Test Film', type: 'film', purity: '100' },
      { id: 'sfw-2', url: 'https://w.wallhaven.cc/full/test-tv.jpg', thumb: '', title: 'Test Film', type: 'tv', purity: '100' },
      { id: 'evil-1', url: 'https://attacker.invalid/wallpaper.jpg', thumb: '', title: 'Test Film', type: 'film', purity: '100' }
    ]
  }
}));

(async () => {
  storage.set('veylora-wallhaven-api-key', 'legacy-key');
  await context.window.WallhavenBackground.start();
  console.log('Wallhaven test state:', context.window.WallhavenBackground.getState(), 'cache:', storage.get('veylora-wallhaven-metadata-v4-sfw-cinematic'));
  assert.equal(context.window.WallhavenBackground.getState().apiKeyConfigured, true);
  assert.equal(secure.value, 'legacy-key', 'legacy key should migrate into Android Keystore');
  assert.equal(storage.has('veylora-wallhaven-api-key'), false, 'legacy plaintext key should be removed');
  assert.equal(pendingImages.length, 1, 'cached SFW artwork should be preloaded');
  const pending = pendingImages[0];
  pending.onload();

  context.window.WallhavenBackground.setTypeFilter('film');
  assert.equal(pendingImages.length, 2, 'a single eligible film must remain selectable when other types are filtered out');
  pendingImages[1].onload();
  context.window.WallhavenBackground.rotateNow();
  assert.equal(pendingImages.length, 3, 'rotation should continue to select the only eligible film');

  assert.equal(context.window.WallhavenBackground.setApiKey('replacement-secret'), true);
  assert.deepEqual(nativeCalls, ['legacy-key', 'replacement-secret'], 'Android bridge should receive migrated and newly saved keys');
  assert.equal([...storage.keys()].some(k => k.includes('api-key')), false, 'API key must not be stored in localStorage');

  assert.equal(context.window.WallhavenBackground.togglePurityMode(), true);
  assert.equal(context.window.WallhavenBackground.getState().purity, 'nsfw');
  assert.equal(layers.every(layer => !layer.classList.isVisible && layer.style.backgroundImage === 'none'), true,
    'switching purity must immediately clear the previous wallpaper');
  assert.equal(context.window.WallhavenBackground.setApiKey(''), true);
  assert.equal(context.window.WallhavenBackground.getState().purity, 'sfw',
    'clearing the API key must disable NSFW mode');
  assert.deepEqual(nativeCalls, ['legacy-key', 'replacement-secret', ''], 'all key changes should go through Android secure storage');

  if (pendingImages[2].onload) pendingImages[2].onload();
  assert.equal(layers.some(layer => layer.dataset.wallhavenId && layer.dataset.wallhavenPurity === '100'), false,
    'a stale SFW image load must not reappear after switching to NSFW');

  console.log('Wallpaper safety tests passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
