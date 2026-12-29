import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { captures, captureSize, verifyScreenshots } from './screenshots.mjs';
import { folder, languageTag as tag, metadata, sitemap } from './metadata.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const src = (file) => readFile(join(project, file), 'utf8');
const parts = ['shell', 'hero', 'sections'];
const names = {it: 'Italiano', en: 'English', es: 'Español', zh: '简体中文'};
const escape = (v) => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeValues = (obj) => Object.fromEntries(Object.entries(obj).map(([k,v]) => [k,escape(v)]));
const render = (html, fields) => html.replace(/{{(\w+)}}/g, (_, key) => {
  if (!Object.hasOwn(fields,key)) throw new Error('Unknown template field: ' + key);
  return fields[key];
});

export async function loadLocales(part, codes) {
  const values = {};
  let canonical;
  for (const code of codes) {
    const obj = JSON.parse(await src('src/' + part + '/locales/' + code + '.json'));
    const keys = JSON.stringify(Object.keys(obj).sort());
    if ((canonical && keys !== canonical) || Object.values(obj).some(v => typeof v !== 'string' || !v.trim())) {
      throw new Error('Invalid translations: ' + part + '/' + code);
    }
    canonical = keys;
    values[code] = obj;
  }
  return values;
}

export async function build(out = join(project,'dist')) {
  const facts = JSON.parse(await src('content/facts.json'));
  const langs = facts.languages;
  const dictionaries = Object.fromEntries(await Promise.all(parts.map(async p => [p,await loadLocales(p, langs)])));
  const [shell, hero, sections] = await Promise.all(['src/shell/page.html','src/hero/partial.html','src/sections/partial.html'].map(src));
  const screenshotTemplate=await src('src/sections/screenshot.html');
  await verifyScreenshots(join(project,'assets'));
  const assets = join(out,'assets');
  await mkdir(assets,{recursive:true});
  await cp(join(project,'assets'),assets,{recursive:true});
  let css = '';
  for (const [theme,tokens] of Object.entries(facts.themes)) {
    const selector = (theme === 'blue' ? ':root, ' : '') + '[data-theme="' + theme + '"]';
    css += selector + ' { color-scheme:' + (theme === 'white' ? 'light' : 'dark') + ';\n' +
      Object.entries(tokens).map(([key,v])=>'  --' + key + ':' + v + ';').join('\n') + '\n}\n';
  }
  await writeFile(join(assets,'tokens.css'),css);
  for (const p of parts) {
    for (const ext of ['css','js']) await cp(join(project,'src',p,p+'.'+ext),join(assets,p+'.'+ext));
  }
  await cp(join(project,'src','shell','active-section.js'),join(assets,'active-section.js'));
  for (const code of langs) {
    const root = code === 'it' ? './' : '../';
    const target = l => root + folder(l);
    const common = {root, release:escape(facts.download.fallbackPage), repo:'https://github.com/'+escape(facts.repository)};
    const languageLinks = (section='') => langs.map(l=>'<a data-language lang="'+tag(l)+'" hreflang="'+tag(l)+'" href="'+target(l)+(section?'#'+section:'')+'"'+(code===l?' aria-current="page"':'')+'>'+names[l]+'</a>').join('');
    const languages = languageLinks();
    const localSwitches = Object.fromEntries(['overview','why','features','privacy','download','faq'].map(id =>
      ['nojs_'+id,'<noscript><details class="section-languages"><summary>'+escape(dictionaries.shell[code].language)+'</summary>'+languageLinks(id)+'</details></noscript>']));
    const sectionCopy=safeValues(dictionaries.sections[code]);
    const figures=Object.fromEntries(captures.map(slot=>[slot+'Capture',
      render(screenshotTemplate,{...captureSize,slot,root,alt:sectionCopy[slot+'Alt'],caption:sectionCopy[slot+'Screen']})]));
    const html = render(shell,{...safeValues(dictionaries.shell[code]), ...common, ...metadata(code,langs,dictionaries.shell[code],facts), languages, tag:tag(code),languageCode:code.toUpperCase(),
      hero:render(hero,{...safeValues(dictionaries.hero[code]),...common,...localSwitches}),
      sections:render(sections,{...sectionCopy,...figures,...common,...localSwitches})});
    const dir = join(out,folder(code));
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,'index.html'),html);
  }
  await writeFile(join(out,'sitemap.xml'),sitemap(langs));
  return out;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log('Build:', await build());
}
