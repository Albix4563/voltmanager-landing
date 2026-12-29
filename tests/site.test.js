import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, loadLocales } from '../scripts/build.mjs';

const codes = { it: 'it', en: 'en', es: 'es', zh: 'zh-Hans' };
const files = { it: '', en: 'en/', es: 'es/', zh: 'zh/' };
const base = new URL('http://localhost/voltmanager-landing/');
let out;
before(async () => { out = await mkdtemp(join(tmpdir(), 'volt-site-')); await build(out); });
after(async () => { if (out) await rm(out, { recursive: true, force: true }); });
const page = (lang) => readFile(join(out, files[lang], 'index.html'), 'utf8');
test('the four generated pages use matching keys and reciprocal explicit language links', async () => {
  for (const part of ['shell', 'hero', 'sections']) {
    const locales = await loadLocales(part, Object.keys(codes));
    for (const lang of Object.keys(codes)) assert.deepEqual(Object.keys(locales[lang]).sort(), Object.keys(locales.it).sort());
  }
  for (const [lang, tag] of Object.entries(codes)) {
    const html = await page(lang);
    assert.ok(html.includes('<html lang="' + tag + '"'));
    for (const [other, otherTag] of Object.entries(codes)) {
      const match = html.match(new RegExp('<link rel="alternate" hreflang="' + otherTag + '" href="([^"]+)"'));
      assert.ok(match, lang + ':' + other);
      assert.equal(new URL(match[1], new URL(files[lang], base)).pathname, new URL(files[other], base).pathname);
    }
    assert.ok(html.includes('<summary aria-label="' + lang.toUpperCase() + ' · '));
    assert.ok(!html.includes('{{'));
  }
});
test('all local links, fragment IDs, resource paths and font licenses resolve under the mount', async () => {
  for (const lang of Object.keys(codes)) {
    const html = await page(lang);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const m of html.matchAll(/<(a|link|script|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
      const [, tag, value] = m;
      const url = new URL(value, new URL(files[lang], base));
      if (url.origin !== base.origin) {
        if(tag==='link' && /rel="(?:alternate|canonical)"/.test(m[0])) {
          assert.equal(url.origin,'https://albix4563.github.io');assert.ok(url.pathname.startsWith(base.pathname));continue;
        }
        assert.equal(tag, 'a'); assert.equal(url.origin,'https://github.com'); assert.match(url.pathname,/^\/Albix4563\/VoltManager(?:\/|$)/); continue;
      }
      assert.ok(!value.startsWith('/') && url.pathname.startsWith(base.pathname), value);
      const path = url.pathname.slice(base.pathname.length) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok((await stat(join(out, path))).isFile(), path);
      if (url.hash) assert.ok((await readFile(join(out, path), 'utf8')).includes('id="' + url.hash.slice(1) + '"'), value);
    }
    assert.ok(html.includes('https://github.com/Albix4563/VoltManager/releases/latest'));
    assert.ok(html.includes('href="#main"'));
  }
  assert.equal((await readFile(join(out,'assets/fonts/inter-latin.woff2'))).toString('ascii', 0, 4), 'wOF2');
  assert.match(await readFile(join(out,'assets/fonts/OFL.txt'),'utf8'), /SIL OPEN FONT LICENSE/i);
});
test('generated theme tokens come from facts, and the saved theme is applied before styles', async () => {
  const { runInNewContext } = await import('node:vm');
  const facts = JSON.parse(await readFile(new URL('../content/facts.json',import.meta.url),'utf8'));
  const css = await readFile(join(out,'assets/tokens.css'),'utf8');
  for(const [name, palette] of Object.entries(facts.themes)){
    const start = css.indexOf('[data-theme="' + name + '"]');
    assert.notEqual(start,-1);
    const block=css.slice(start,css.indexOf('}',start));
    for(const [key,value] of Object.entries(palette)) assert.ok(block.includes('--'+key+':'+value+';'));
  }
  const html=await page('it');
  const boot=html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(boot && html.indexOf(boot[0])<html.indexOf('rel="stylesheet"'));
  for(const stored of ['blue','black','white','bad',undefined]){
    const dataset={theme:'blue'};
    const localStorage={getItem(){if(stored===undefined) throw new Error('denied'); return stored;}};
    runInNewContext(boot[1],{document:{documentElement:{dataset}},localStorage});
    assert.equal(dataset.theme,['black','white'].includes(stored)?stored:'blue');
  }
});
test('styles and scripts are local, without imports, tracking cookies or dependencies', async () => {
  const facts = JSON.parse(await readFile(new URL('../content/facts.json',import.meta.url),'utf8'));
  for(const asset of ['tokens.css','shell.css','hero.css','sections.css','shell.js','active-section.js','hero.js','sections.js']){
    const source=await readFile(join(out,'assets',asset),'utf8');
    const inspected = asset === 'sections.js' ? source.replaceAll(facts.download.api,'').replaceAll(facts.download.fallbackPage,'') : source;
    assert.doesNotMatch(inspected,/@import\s|document\.cookie|(?:https?:)?\/\/[^\s]+\.[a-z]{2,}/i);
    if(asset.endsWith('.css')) for(const [,value] of source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)){
      assert.doesNotMatch(value,/^(?:[a-z][a-z\d+.-]*:|\/)/i);
      assert.ok((await stat(join(out,'assets',value))).isFile());
    }
  }
  const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies??{}),[]);
});
test('loopback preview serves the root and project mount with correct types and protects unpublished files', async () => {
  const {createDevServer} = await import('../scripts/dev.mjs');
  const server=createDevServer(out);
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
  try {
    const origin='http://127.0.0.1:'+server.address().port;
    for(const url of ['/','/en/','/voltmanager-landing/es/','/voltmanager-landing/zh/']){
      const res=await fetch(origin+url);assert.equal(res.status,200);assert.match(await res.text(),/<main /);
    }
    const asset=await fetch(origin+'/voltmanager-landing/assets/fonts/inter-latin.woff2',{method:'HEAD'});
    assert.equal(asset.headers.get('content-type'),'font/woff2');assert.equal(await asset.text(),'');
    for(const path of ['/voltmanager-landing/%2e%2e%2f.git/config','/.git/config','/scripts/dev.mjs']){
      assert.equal((await fetch(origin+path)).status,404);
    }
    assert.equal((await fetch(origin+'/',{method:'POST'})).status,405);
  } finally {await new Promise(resolve=>server.close(resolve));}
});

test('every page shows the untouched original app logo and its favicon',async()=>{
  const {createHash}=await import('node:crypto');
  const {readFile:readSource}=await import('node:fs/promises');
  const logo=await readSource(new URL('../assets/logo.png',import.meta.url));
  assert.equal(createHash('sha256').update(logo).digest('hex'),'d56bdd214ceb078cc4827194dfef107338b74370daf419f244e1a2665f259e8d');
  for(const file of ['../src/shell/page.html','../src/hero/partial.html']){
    const source=await readSource(new URL(file,import.meta.url),'utf8');
    assert.match(source,/class="app-logo" src="\{\{root\}\}assets\/logo\.png"/);
    assert.doesNotMatch(source,/mark\.svg/);
  }
  const favicon=await readSource(new URL('../assets/favicon.png',import.meta.url));
  assert.deepEqual([favicon.readUInt32BE(16),favicon.readUInt32BE(20)],[64,64]);
});
