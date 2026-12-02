const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const themeToggle = $('[data-theme-toggle]');
const systemTheme = matchMedia('(prefers-color-scheme: light)');
const meta = $('meta[name="theme-color"]');

function syncTheme() {
  const theme = root.dataset.theme || (systemTheme.matches ? 'light' : 'dark');
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Attiva tema chiaro' : 'Attiva tema scuro');
  meta.content = theme === 'dark' ? '#081322' : '#f3f8fd';
}
let followsSystem = !['light', 'dark'].includes(root.dataset.theme);
if (followsSystem) root.dataset.theme = '';
syncTheme();
themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  followsSystem = false;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('vm-theme', root.dataset.theme); } catch {}
  syncTheme();
});
systemTheme.addEventListener('change', () => {
  if (followsSystem) { root.dataset.theme = ''; syncTheme(); }
});

const demo = $('[data-demo]');
const controls = $('[data-demo-controls]');
controls.hidden = false;
const scenarios = {
  balanced: {
    plan: 'Bilanciato', source: 'Rete elettrica', cpu: '32%', temp: '49 °C', rule: 'Uso quotidiano',
    activity: [24, 33, 39, 29, 49, 40, 45, 29, 32],
    status: 'Con il cavo collegato, è attivo il piano Bilanciato.',
  },
  saving: {
    plan: 'Risparmio', source: 'Batteria', cpu: '15%', temp: '41 °C', rule: 'Cavo scollegato',
    activity: [13, 19, 16, 22, 16, 21, 17, 13, 15],
    status: 'Cavo scollegato: la regola attiva il piano Risparmio.',
  },
  gaming: {
    plan: 'Prestazioni', source: 'Gioco attivo', cpu: '78%', temp: '68 °C', rule: 'Modalità gaming',
    activity: [34, 52, 48, 69, 58, 72, 81, 69, 78],
    status: 'Gioco rilevato: la regola attiva il piano Prestazioni.',
  },
};
function chartPath(activity) {
  const y = (pct) => 92 - pct * .88;
  return activity.slice(1).reduce((path, pct, i) => {
    const x = i * 45;
    return path + ` C${x + 22.5} ${y(activity[i])} ${x + 22.5} ${y(pct)} ${x + 45} ${y(pct)}`;
  }, `M0 ${y(activity[0])}`);
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let previousMode;
function updateDemo() {
  const mode = $('input[name="source"]:checked').value;
  const { plan, source, cpu, temp, rule, activity, status } = scenarios[mode];
  demo.dataset.mode = mode;
  $('[data-source]').textContent = source;
  $('[data-plan-name]').textContent = plan;
  $('[data-cpu]').textContent = cpu;
  $('[data-temp]').textContent = temp;
  $('[data-rule]').textContent = rule;
  $('[data-demo-status]').textContent = status;
  const path = chartPath(activity);
  $('.trace-line').setAttribute('d', path);
  $('.trace-area').setAttribute('d', path + ' V94H0Z');
  if (previousMode && !reduceMotion.matches) {
    $('.trace').animate?.([{opacity: .45}, {opacity: 1}], {duration: 360, easing: 'ease-out'});
  }
  previousMode = mode;
}
controls.addEventListener('change', updateDemo);
updateDemo();

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (target.getBoundingClientRect().top > 0) target.classList.add('revealed');
      observer.unobserve(target);
    }
  }, { threshold: .12 });
  $$('[data-reveal]').forEach((el) => observer.observe(el));
}

const REPO = 'Albix4563/VoltManager';
const releaseURL = 'https://github.com/' + REPO + '/releases/';
const cacheKey = 'vm-release-v2';

async function latestRelease() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey));
    if (cached && Date.now() - cached.at < 600_000) return cached.data;
  } catch {}
  const response = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {
    headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('GitHub release unavailable');
  const data = await response.json();
  try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), data })); } catch {}
  return data;
}

function safeAsset(asset) {
  return typeof asset?.browser_download_url === 'string' &&
    asset.browser_download_url.startsWith(releaseURL + 'download/') ? asset.browser_download_url : '';
}
function releaseStatus(message) {
  const status = $('[data-release-status]');
  status.hidden = false;
  status.textContent = message;
}
async function loadDownloads() {
  const installers = $$('[data-installer]');
  const portableButton = $('[data-portable]');
  const fallbackInstaller = () => {
    installers[0].textContent = 'Release per Windows';
    installers[1].textContent = 'Installer su GitHub';
  };
  try {
    const release = await latestRelease();
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const installer = safeAsset(assets.find((a) => /^VoltManagerSetup-.*\.exe$/i.test(a.name)));
    const portable = safeAsset(assets.find((a) => /^VoltManager-portable-.*-win-x64\.zip$/i.test(a.name)));
    if (installer) installers.forEach((a) => { a.href = installer; });
    else fallbackInstaller();
    if (portable) {
      portableButton.href = portable;
      portableButton.textContent = 'Scarica portable (.zip)';
    }
    if (!installer || !portable) releaseStatus('File non disponibile per il download diretto: controlla gli allegati della release su GitHub.');
    if (typeof release.tag_name === 'string' && release.tag_name) {
      const version = release.tag_name.replace(/^v/i, '');
      $('[data-hero-release]').textContent = 'Windows 10 e 11 · x64 · v' + version;
      $('[data-release-version]').textContent = 'Versione ' + version + ' · Windows 11 o Windows 10 (1809+), 64 bit.';
    }
    if (typeof release.html_url === 'string' && release.html_url.startsWith(releaseURL + 'tag/')) {
      $('[data-release-notes]').href = release.html_url;
    }
  } catch {
    fallbackInstaller();
    releaseStatus('Non riesco a leggere la release: i pulsanti aprono GitHub.');
  }
}
loadDownloads();
