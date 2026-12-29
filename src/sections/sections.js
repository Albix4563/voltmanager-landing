// The static links already work. Upgrade them together only after a complete stable release is verified.
export const releaseConfig = Object.freeze({
  api: 'https://api.github.com/repos/Albix4563/VoltManager/releases/latest',
  page: 'https://github.com/Albix4563/VoltManager/releases/latest',
  installer: /^VoltManagerSetup-.+\.exe$/,
  portable: /^VoltManager-portable-.+-win-x64\.zip$/,
  checksum: 'SHA256SUMS',
});
const downloads = new URL('./download/', releaseConfig.page).href;

// Only literal, single, unreserved path components. Do not normalize potentially misleading URLs.
function safeSegment(value) {
  return typeof value === 'string' && value.length <= 255 && !/[^A-Za-z0-9._+-]/.test(value) &&
    /^[A-Za-z0-9]/.test(value) && !value.includes('..');
}
function pick(assets, matches, tag) {
  const found=assets.filter(a=>typeof a?.name==='string' && matches(a.name));
  if(found.length!==1)return null;
  const {name,size,browser_download_url:url}=found[0];
  return safeSegment(name) && Number.isSafeInteger(size) && size>0 && url===downloads+tag+'/'+name
    ? {url, bytes:size} : null;
}
function instant(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return null;
  const date=new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().replace('.000Z','Z')===value ? date : null;
}
export function resolveRelease(release) {
  if(!release || release.draft!==false || release.prerelease!==false || !safeSegment(release.tag_name) ||
      !Array.isArray(release.assets))return null;
  const {assets,tag_name:tag}=release;
  const date=instant(release.published_at);
  const installer=pick(assets,n=>releaseConfig.installer.test(n),tag);
  const portable=pick(assets,n=>releaseConfig.portable.test(n),tag);
  const checksum=pick(assets,n=>n===releaseConfig.checksum,tag);
  return date && installer && portable && checksum ? {tag,date,installer,portable,checksum} : null;
}
export async function getRelease(fetchRelease, timeoutMs=3500) {
  const controller=new AbortController();
  let timer;
  try {
    const timeout=new Promise(resolve=>{
      timer=setTimeout(()=>{controller.abort();resolve(null)},timeoutMs);
    });
    const read=async()=>{
      const reply=await fetchRelease(releaseConfig.api,{signal:controller.signal,credentials:'omit',
        redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/vnd.github+json'}});
      return reply.ok ? resolveRelease(await reply.json()) : null;
    };
    return await Promise.race([read(),timeout]);
  } catch { return null; }
  finally {clearTimeout(timer);}
}
function formatBytes(bytes,lang) {
  const [scale,unit]=bytes>=1e9?[1e9,'gigabyte']:bytes>=1e6?[1e6,'megabyte']:bytes>=1e3?[1e3,'kilobyte']:[1,'byte'];
  return new Intl.NumberFormat(lang,{style:'unit',unit,unitDisplay:'short',maximumFractionDigits:1}).format(bytes/scale);
}
export async function enhanceRelease(doc, fetchRelease) {
  const details=doc.querySelector('[data-release-details]');
  if(!details)return;
  const release=await getRelease(fetchRelease);
  if(!release)return;
  const lang=doc.documentElement.lang;
  const labels={tag:release.tag,date:new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(release.date),
    installer:formatBytes(release.installer.bytes,lang),portable:formatBytes(release.portable.bytes,lang)};
  for(const [key,value] of Object.entries(labels)){
    const field=doc.querySelector('[data-release-field="'+key+'"]');
    if(field)field.textContent=value;
  }
  for(const key of ['installer','portable','checksum'])
    for(const link of doc.querySelectorAll('[data-release="'+key+'"]'))link.href=release[key].url;
  details.hidden=false;
}
if(typeof document!=='undefined' && typeof fetch==='function' && typeof AbortController==='function') {
  enhanceRelease(document,fetch).catch(()=>{}); // Unsupported formatting API: the HTML remains usable.
}
