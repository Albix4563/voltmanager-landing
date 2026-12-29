import { activeSection } from './active-section.js';

const themeSelect = document.querySelector('#theme');
themeSelect.value = document.documentElement.dataset.theme;
themeSelect.closest('label').hidden = false;
themeSelect.addEventListener('change', () => {
  document.documentElement.dataset.theme = themeSelect.value;
  try { localStorage.setItem('voltmanager.theme', themeSelect.value); } catch { /* Storage is optional. */ }
});

const menus = [...document.querySelectorAll('.menu')];
for (const menu of menus) {
  menu.addEventListener('toggle', () => {
    if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); }
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.open = false;
  });
}
document.addEventListener('click', e => {
  for (const menu of menus) if (!menu.contains(e.target)) menu.open = false;
});

const sections = [...document.querySelectorAll('[data-section][id]')];
const languageMenu = document.querySelector('.languages');
const languageSummary = languageMenu.querySelector('summary');
const links = [...languageMenu.querySelectorAll('[data-language]')];

function freezeLanguageLinks() {
  const scroller = document.scrollingElement;
  const target = activeSection(sections.map(section => ({
    id: section.id,
    top: section.getBoundingClientRect().top,
    scrollMargin: parseFloat(getComputedStyle(section).scrollMarginTop) || 0,
  })), {
    hash: location.hash,
    scrollTop: scroller.scrollTop,
    maxScroll: scroller.scrollHeight - scroller.clientHeight,
    headerBottom: document.querySelector('.masthead').getBoundingClientRect().bottom,
  });
  for (const link of links) link.hash = target ?? '';
}

// The summary's click is dispatched before its native open action, regardless of input method.
// Freeze the links at that moment; moving focus inside the menu must not change their targets.
languageSummary.addEventListener('click', () => {
  if (!languageMenu.open) freezeLanguageLinks();
});
