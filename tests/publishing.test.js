import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../scripts/build.mjs';

const origin='https://albix4563.github.io/voltmanager-landing/';
const languages={it:'',en:'en/',es:'es/', 'zh-Hans':'zh/'};
let out;
before(async()=>{out=await mkdtemp(join(tmpdir(),'volt-publish-'));await build(out)});
after(()=>out&&rm(out,{recursive:true,force:true}));
const read=(path,encoding='utf8')=>readFile(join(out,path),encoding);
test('each locale explicitly identifies its canonical page, all alternates, social card and verified app',async()=>{
  const descriptions=new Set();
  for(const [language,path] of Object.entries(languages)){
    const page=await read(path+'index.html');
    assert.ok(page.includes('<link rel="canonical" href="'+origin+path+'">'),language);
    for(const [tag,target] of Object.entries({...languages,'x-default':''}))
      assert.ok(page.includes('<link rel="alternate" hreflang="'+tag+'" href="'+origin+target+'">'),tag);
    const description=page.match(/<meta name="description" content="([^"]+)">/)[1];
    descriptions.add(description);assert.ok(description.length>=25);
    for(const name of ['title','description','site_name','locale','type','image:alt'])
      assert.match(page,new RegExp('<meta property="og:'+name+'" content="[^"]+">'));
    assert.ok(page.includes('property="og:url" content="'+origin+path+'"'));
    assert.ok(page.includes('property="og:image" content="'+origin+'assets/social/voltmanager.png"'));
    const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(schema['@type'],'SoftwareApplication');assert.equal(schema.name,'VoltManager');
    assert.equal(schema.inLanguage,language);assert.equal(schema.url,origin+path);
    assert.ok(!('aggregateRating' in schema));assert.ok(!('review' in schema));
  }
  assert.equal(descriptions.size,4);
});
test('sitemap contains exactly four canonical addresses; PNG is truly 1200 by 630',async()=>{
  const sitemap=await read('sitemap.xml');
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),Object.values(languages).map(p=>origin+p));
  const png=await read('assets/social/voltmanager.png',null);
  assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
});
test('action glyphs use vectors rather than font-dependent characters',async()=>{
  for(const path of Object.values(languages)){
    const page=await read(path+'index.html');
    assert.doesNotMatch(page,/[↗↓─□×]/);
    assert.match(page,/<svg[^>]*aria-hidden="true"[^>]*class="window-controls"|<svg[^>]*class="window-controls"[^>]*aria-hidden="true"/);
  }
});
test('each real capture has a local optimized 16:9 image, exact dimensions and meaningful alt in all four languages',async()=>{
  const {webpSize}=await import('../scripts/screenshots.mjs');
  const phrases={it:[/nuova interfaccia/i,/in italiano/i,/esempio/i],en:[/new .*interface/i,/in Italian/i,/sample data/i],es:[/nueva interfaz/i,/en italiano/i,/ejemplo/i],'zh-Hans':[/新版/,/意大利语/,/示例数据/]};
  for(const slot of ['plans','monitor']){
    const bytes=await read('assets/sections/'+slot+'.webp',null);
    assert.deepEqual(webpSize(bytes),{width:1280,height:720});
    assert.ok(bytes.length<250000);
    const translations=new Set();
    for(const [language,path] of Object.entries(languages)){
      const page=await read(path+'index.html');
      const figure=page.match(new RegExp('<figure[^>]*data-screenshot="'+slot+'"[^>]*>([\\s\\S]*?)</figure>'))[1];
      assert.ok(figure.includes((language==='it'?'./':'../')+'assets/sections/'+slot+'.webp'));
      assert.ok(figure.includes('width="1280" height="720"'));
      assert.ok(figure.includes('loading="lazy"'));assert.ok(figure.includes('decoding="async"'));
      const alt=figure.match(/\balt="([^"]+)"/)[1];
      for(const token of phrases[language])assert.match(alt,token);
      translations.add(alt);
      const caption=figure.match(/<figcaption>([^<]+)<\/figcaption>/)[1];
      assert.match(caption,language==='en'?/new interface/i:phrases[language][0]);
      assert.match(caption,phrases[language][2]);
      if(slot==='monitor')assert.match(caption,/hardware|硬件/i);
    }
    assert.equal(translations.size,4);
  }
  assert.equal(webpSize(Buffer.from('not an image')),null);
});
const readPagesWorkflow=()=>readFile(new URL('../.github/workflows/pages-manual.yml',import.meta.url),'utf8');
function assertManualPagesWorkflow(source){
  const workflow=source.replace(/\r\n/g,'\n');
  assert.match(workflow,/^on:\n  workflow_dispatch:\npermissions: \{\}$/m);
  assert.match(workflow,/if: github\.ref == 'refs\/heads\/main'/);
  const [buildJob,deployJob]=workflow.split(/\n  deploy:\n/);
  assert.match(buildJob,/permissions:\n      contents: read/);
  assert.doesNotMatch(buildJob,/pages: write|id-token: write/);
  assert.match(deployJob,/permissions:\n      pages: write\n      id-token: write/);
  assert.doesNotMatch(deployJob,/contents:|actions\/checkout/);
}
test('Pages accepts manual dispatch only and separates unprivileged build from deploy',async()=>{
  assertManualPagesWorkflow(await readPagesWorkflow());
});
test('Pages applies identical safeguards to CRLF checkouts and rejects an extra push trigger',async()=>{
  const crlf=(await readPagesWorkflow()).replace(/\r?\n/g,'\r\n');
  assertManualPagesWorkflow(crlf);
  const unsafe=crlf.replace('  workflow_dispatch:\r\n','  workflow_dispatch:\r\n  push:\r\n');
  assert.notEqual(unsafe,crlf);
  assert.throws(()=>assertManualPagesWorkflow(unsafe),{code:'ERR_ASSERTION'});
});
