import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { releaseConfig as cfg, resolveRelease, getRelease, enhanceRelease } from '../src/sections/sections.js';

const facts = JSON.parse(await readFile(new URL('../content/facts.json', import.meta.url)));
const tag = 'v3.1.0';
const host = 'https://github.com/Albix4563/VoltManager/releases/download/';
const file = (name, size=1_500_000) => ({ name, size, browser_download_url: host + tag + '/' + name });
const setup = file('VoltManagerSetup-3.1.0.exe');
const zip = file('VoltManager-portable-3.1.0-win-x64.zip');
const sum = file('SHA256SUMS', 538);
const fixture = {tag_name:tag, published_at:'2026-03-04T22:32:11Z', draft:false, prerelease:false,
  assets:[file('Other.exe'),sum,zip,setup]};
test('the only network source, fallback and filename rules match editorial facts', () => {
  assert.equal(cfg.api, facts.download.api); assert.equal(cfg.page, facts.download.fallbackPage);
  assert.equal(cfg.installer.source,facts.download.installerPattern);
  assert.equal(cfg.portable.source,facts.download.portablePattern); assert.equal(cfg.checksum,facts.download.checksums);
});
test('selects canonical, stable installer, portable and checksum regardless of asset order', () => {
  const r=resolveRelease(fixture); assert.equal(r.tag,tag); assert.equal(r.installer.url,setup.browser_download_url);
  assert.equal(r.portable.bytes,zip.size); assert.equal(r.checksum.url,sum.browser_download_url);
});
test('unsafe origins, paths, encoding, names or ambiguous packages never enable direct downloads', () => {
  const good=setup.browser_download_url;
  for (const bad of [good.replace('https:','http:'),good.replace('github.com','github.com:443'),
    good.replace('github.com','github.com.evil.example'),good.replace('github.com','evil@github.com'),
    good.replace('Albix4563','other'), good.replace(tag,'v3.2'), good.replace(setup.name,zip.name),
    good.replace('/download/','/foo/../download/'),good+'?token=a',good+'#x',good.replace('/'+tag+'/','/%2e%2e/'),
    good.replace('/download/','/download%2f'),good.replace(tag,tag+'\\foo'),good+'\n']) {
    assert.equal(resolveRelease({...fixture,assets:[zip,sum,{...setup,browser_download_url:bad}]}),null,JSON.stringify(bad));
  }
  for(const assets of [[setup,zip],[sum,setup],[zip,sum],[zip,sum,setup,{...setup}],
    [zip,sum,{...setup,size:-1}],[zip,sum,{...setup,size:'1'}],[zip,sum,file('VoltManagerSetup-dir/file.exe')]]) {
    assert.equal(resolveRelease({...fixture,assets}),null);
  }
  for(const overrides of [{tag_name:'../bad'},{tag_name:'<img onerror=alert(1)>'},{draft:true},{prerelease:true},
    {draft:null},{published_at:'not a date'},{published_at:'2026-02-31T00:00:00Z'},{assets:null}])
    assert.equal(resolveRelease({...fixture,...overrides}),null);
});
const ok = body => ({ok:true,json:async()=>body});
test('rate limit, server error, bad JSON, offline, timeout and missing asset keep static fallback', async()=>{
  for(const fn of [async()=>({ok:false,status:403}),async()=>({ok:false,status:503}),async()=>{throw Error('offline')},
    async()=>({ok:true,json:async()=>{throw Error('bad JSON')}}),async()=>ok({...fixture,assets:[]})])
    assert.equal(await getRelease(fn),null);
  let signal;
  assert.equal(await getRelease(async(url,opts)=>{signal=opts.signal; return {ok:true,json:()=>new Promise(()=>{})}},8),null);
  assert.equal(signal.aborted,true);
  assert.equal((await getRelease(async(url,opts)=>{assert.equal(url,facts.download.api);
    assert.equal(opts.credentials,'omit'); assert.equal(opts.redirect,'error');return ok(fixture)})).tag,tag);
});
function mockDoc(){
  const nodes=Object.fromEntries(['installer','portable','checksum'].map(k=>[k,[{href:cfg.page},{href:cfg.page}]]));
  const fields=Object.fromEntries(['tag','date','installer','portable'].map(k=>[k,{textContent:''}]));
  const meta={hidden:true};const doc={documentElement:{lang:'it'},
    querySelectorAll:sel=>nodes[sel.match(/"(.+?)"/)?.[1]]??[],
    querySelector:sel=>sel==='[data-release-details]'?meta:fields[sel.match(/"(.+?)"/)?.[1]]};
  return {doc,nodes,fields,meta};
}
test('enhancement updates all CTAs and localized metadata, or leaves every fallback usable', async()=>{
  for(const lang of ['it','en','es','zh-Hans']){
    const {doc,nodes,fields,meta}=mockDoc();doc.documentElement.lang=lang;
    await enhanceRelease(doc,async()=>({ok:false})); assert.equal(meta.hidden,true);
    for(const n of Object.values(nodes).flat())assert.equal(n.href,cfg.page);
    await enhanceRelease(doc,async()=>ok(fixture));
    assert.equal(meta.hidden,false);assert.equal(fields.tag.textContent,tag);
    assert.match(fields.date.textContent,/2026/);assert.match(fields.installer.textContent,/1[.,]5/);
    for(const [k,f] of [['installer',setup],['portable',zip],['checksum',sum]])
      for(const n of nodes[k])assert.equal(n.href,f.browser_download_url);
  }
});
