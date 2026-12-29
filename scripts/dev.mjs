// Serve only the built public files on loopback; no deployment or package installation.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from './build.mjs';

const types = {'.png':'image/png','.webp':'image/webp','.xml':'application/xml; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const mount = '/voltmanager-landing/';
export function createDevServer(out) {
  return createServer(async (req,res) => {
    const send = (code,msg) => { res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg); };
    if (!['GET','HEAD'].includes(req.method)) return send(405,'Method not allowed');
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch {return send(400,'Invalid path');}
    if (pathname === mount.slice(0,-1)) {res.writeHead(308,{Location:mount});return res.end();}
    const relative = pathname.startsWith(mount) ? pathname.slice(mount.length) : pathname.slice(1);
    if (/[\\\u0000]/.test(relative) || relative.split('/').some(s => s === '..' || s.startsWith('.'))) return send(404,'Not found');
    const file = resolve(out,relative + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(resolve(out)+sep) || !Object.hasOwn(types,extname(file))) return send(404,'Not found');
    try {
      const buf = await readFile(file);
      res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':buf.length,'X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD' ? undefined : buf);
    } catch { send(404,'Not found'); }
  });
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const out=await build();
  const server=createDevServer(out);
  server.listen(Number(process.env.PORT ?? 4173),'127.0.0.1',() => console.log('http://127.0.0.1:'+server.address().port+mount));
}
