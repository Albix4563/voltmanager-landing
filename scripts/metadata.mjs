// Canonical URLs describe the future Pages mount, not the current preview/server.
export const site = 'https://albix4563.github.io/voltmanager-landing/';
const locale = {it:'it_IT', en:'en_US', es:'es_ES', zh:'zh_CN'};
export const languageTag = code => code === 'zh' ? 'zh-Hans' : code;
export const folder = code => code === 'it' ? '' : code + '/';
const absolute = code => site + folder(code);

export function sitemap(codes) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    codes.map(code => '  <url><loc>' + absolute(code) + '</loc></url>').join('\n') + '\n</urlset>\n';
}
export function metadata(code, codes, copy, facts) {
  const canonical=absolute(code);
  const schema={'@context':'https://schema.org','@type':'SoftwareApplication',name:'VoltManager',description:copy.description,
    inLanguage:languageTag(code),url:canonical,operatingSystem:'Windows 10 (1809+) 64-bit, Windows 11',
    applicationCategory:'UtilitiesApplication',downloadUrl:facts.download.fallbackPage,license:'https://github.com/'+facts.repository+'/blob/HEAD/LICENSE'};
  const alternates=[...codes.map(c=>[languageTag(c),absolute(c)]),['x-default',absolute('it')]];
  return {canonical,ogLocale:locale[code],socialImage:site+'assets/social/voltmanager.png',
    alternates:alternates.map(([tag,url])=>'<link rel="alternate" hreflang="'+tag+'" href="'+url+'">').join('\n  '),
    jsonld:JSON.stringify(schema).replaceAll('<','\\u003c')};
}
