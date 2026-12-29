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
const links = [...document.querySelectorAll('[data-language]')];
function syncLanguageLinks() {
  const offset = document.querySelector('.masthead').getBoundingClientRect().bottom + 4;
  const atEnd = (window.scrollY > 0) && Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight;
  const anchored = document.getElementById(location.hash.slice(1));
  const rect = anchored?.getBoundingClientRect();
  const current = rect && sections.includes(anchored) && rect.top >= -1 && rect.top < window.innerHeight
    ? anchored
    : atEnd ? sections.at(-1) : sections.filter(section => section.getBoundingClientRect().top <= offset).at(-1) ?? sections[0];
  for (const link of links) link.hash = current?.id ?? '';
}
// Also update synchronously before native disclosure activation or opening a link in a new tab.
const languageMenu = document.querySelector('.languages');
for (const event of ['focusin','pointerdown','click','toggle']) languageMenu.addEventListener(event, syncLanguageLinks);
syncLanguageLinks();
for (const link of links) {
  link.addEventListener('pointerdown', syncLanguageLinks);
  link.addEventListener('focus', syncLanguageLinks);
  link.addEventListener('click', syncLanguageLinks);
}
