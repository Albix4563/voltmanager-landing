import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const js = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
const repo = 'https://github.com/Albix4563/VoltManager/releases/';
const release = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : {
  tag_name: 'v1.2.3', html_url: repo + 'tag/v1.2.3',
  assets: ['VoltManagerSetup-1.2.3.exe', 'VoltManager-portable-1.2.3-win-x64.zip'].map(name => ({
    name, browser_download_url: repo + 'download/v1.2.3/' + name,
  })),
};
for (const scenario of ['success','missing-portable','offline']) {
  const elements = new Map();
  function get(selector) {
    if (!elements.has(selector)) elements.set(selector, {
      dataset: {}, hidden: true, listeners: {}, href: repo + 'latest',
      addEventListener(event, fn) { this.listeners[event] = fn; },
      setAttribute(key, value) { this[key] = value; },
    });
    return elements.get(selector);
  }
  const doc = { dataset: {theme: ''} };
  const links = [get('hero installer'), get('download installer')];
  let fetches = 0;
  let cache;
  get('input[name="source"]:checked').value = 'balanced';
  const context = {
    document: { documentElement: doc, querySelector: get, querySelectorAll: () => links },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    window: {}, AbortSignal,
    localStorage: { setItem(_, value) { assert.equal(value, 'light'); } },
    sessionStorage: { getItem() { return cache; }, setItem(_, value) { cache = value; } },
    fetch: async (url) => {
      assert.equal(url, 'https://api.github.com/repos/Albix4563/VoltManager/releases/latest');
      fetches++;
      return { ok: scenario !== 'offline', json: async () => ({...release, assets: scenario === 'missing-portable' ? release.assets.filter(a => a.name.endsWith('.exe')) : release.assets }) };
    },
  };
  await runInNewContext(js, { ...context });
  assert.equal(get('[data-plan-name]').textContent, 'Bilanciato');
  const balancedPath = get('.trace-line').d;
  for (const [mode, plan, cpu, temp, rule] of [
    ['saving', 'Risparmio', '15%', '41 °C', 'Cavo scollegato'],
    ['gaming', 'Prestazioni', '78%', '68 °C', 'Modalità gaming'],
  ]) {
    const previousPath = get('.trace-line').d;
    get('input[name="source"]:checked').value = mode;
    get('[data-demo-controls]').listeners.change();
    assert.equal(get('[data-demo]').dataset.mode, mode);
    assert.equal(get('[data-plan-name]').textContent, plan);
    assert.equal(get('[data-cpu]').textContent, cpu);
    assert.equal(get('[data-temp]').textContent, temp);
    assert.equal(get('[data-rule]').textContent, rule);
    assert.match(get('.trace-line').d, /^M0 .* 360 /);
    assert.notEqual(get('.trace-line').d, previousPath);
    assert.equal(get('.trace-area').d, get('.trace-line').d + ' V94H0Z');
    assert.match(get('[data-demo-status]').textContent, new RegExp(plan));
  }
  get('input[name="source"]:checked').value = 'balanced';
  get('[data-demo-controls]').listeners.change();
  assert.equal(get('.trace-line').d, balancedPath);
  get('[data-theme-toggle]').listeners.click();
  assert.equal(doc.dataset.theme, 'light');
  const exe = release.assets.find(a => a.name.endsWith('.exe')).browser_download_url;
  const zip = release.assets.find(a => a.name.endsWith('-win-x64.zip')).browser_download_url;
  assert.ok(links.every(link => link.href === (scenario === 'offline' ? repo + 'latest' : exe)));
  assert.equal(get('[data-portable]').href, scenario === 'success' ? zip : repo + 'latest');
  assert.equal(get('[data-release-status]').hidden, scenario === 'success');
  assert.equal(get('[data-release-notes]').href, scenario === 'offline' ? repo + 'latest' : release.html_url);
  if (scenario !== 'offline') {
    await runInNewContext(js, { ...context });
    assert.equal(fetches, 1, 'a successful release is cached for the session');
  }
  console.log('PASS', scenario, release.tag_name);
}
