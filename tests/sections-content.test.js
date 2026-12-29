import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const template=await read('src/sections/partial.html');
const style=await read('src/sections/sections.css');
const {languages,download}=JSON.parse(await read('content/facts.json'));
test('each page has the same five labelled sections, native FAQ and real links without scripting',async()=>{
  for(const id of ['why','features','privacy','download','faq']){
    assert.match(template,new RegExp('<section[^>]*id="'+id+'"[^>]*aria-labelledby="'+id+'-title"'));
    assert.ok(template.includes('{{nojs_'+id+'}}'));
  }
  assert.equal((template.match(/<details><summary>/g)||[]).length,4);
  for(const role of ['installer','portable','checksum'])
    assert.ok(template.includes('href="{{release}}" data-release="'+role+'"'));
  assert.ok(template.includes('href="{{release}}">{{releaseLink}}'));
  assert.match(download.fallbackPage,/\/releases\/latest$/);
});
test('a single switch controls both preview notes; the screenshot slots reserve space',()=>{
  assert.equal((template.match(/data-preview-note=/g)||[]).length,1);
  assert.match(template,/<div class="vm-body" data-preview-note="on">/);
  assert.equal((template.match(/class="vm-preview">{{previewNote}}/g)||[]).length,2);
  assert.match(style,/\.vm-body:not\(\[data-preview-note="on"\]\) \.vm-preview\s*\{display:none\}/);
  const slots=[...template.matchAll(/{{(plans|monitor)Capture}}/g)].map(m=>m[1]);
  assert.deepEqual(slots,['plans','monitor']);assert.match(style,/\.vm-shot-slot\s*\{[^}]*aspect-ratio:16\/9/);
});
test('localized sections fill every editorial field in all four languages without duplicated fallback copy',async()=>{
  const keys=[...new Set([...template.matchAll(/{{(\w+)}}/g)].map(m=>m[1]))].filter(k=>!k.startsWith('nojs_')&&!['release','repo','plansCapture','monitorCapture'].includes(k)).concat(['plansAlt','monitorAlt','plansScreen','monitorScreen']).sort();
  const languagesByKey={};
  for(const lang of languages){
    const labels=JSON.parse(await read('src/sections/locales/'+lang+'.json'));
    assert.deepEqual(Object.keys(labels).sort(),keys,lang);
    for(const k of keys){
      assert.ok(labels[k].trim().length>0 && !labels[k].includes('{{'),lang+':'+k);
      (languagesByKey[k]??=new Set()).add(labels[k]);
    }
  }
  for(const k of ['whyTitle','featuresTitle','privacyTitle','downloadTitle','previewNote','adminA','portableA','uninstallA','updatesA'])
    assert.equal(languagesByKey[k].size,languages.length,k);
});
