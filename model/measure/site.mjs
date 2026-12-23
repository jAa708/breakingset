// A small site on 127.0.0.1 with the reader and ai/ as the page has them: the types of ai/src are taken off on the way out, the same way as web/build.ts. Nothing is written.
// usage: node site.mjs --files FOLDER_WITH_THE_MODEL_AND_THE_LIBRARY [--port 8942] [--cors: like a public repository of models, answers other sites] [--code FOLDER: another copy of the repository, for example git archive of a tag, from which ai/, core/, engine/ and data/ and model/ are served] [--slow BYTES_PER_SECOND] [--cut N: closes the connection in the middle of the first N large files]
import { createServer } from 'node:http'; import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'; import { stripTypeScriptTypes } from 'node:module'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url'; import { parseArgs } from 'node:util';
const { values: a } = parseArgs({ options: { files: { type: 'string', default: process.env.READER_FILES ?? '' }, port: { type: 'string', default: '8942' }, slow: { type: 'string', default: '0' }, cut: { type: 'string', default: '0' }, code: { type: 'string', default: '' }, cors: { type: 'boolean', default: false } } });
if (!a.files) throw new Error('--files (or READER_FILES) is needed: the folder with the model and the library');
const root = a.code || fileURLToPath(new URL('../../', import.meta.url)), TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.wasm': 'application/wasm' }; let cuts = +a.cut; const seen = [];
const plain = f => stripTypeScriptTypes(readFileSync(f, 'utf8')).replaceAll(/((?:from|import)\s*\(?\s*['"][^'"]+)\.ts(['"])/g, '$1.js$2').replaceAll(/(['"])\.\.\/\.\.\/(engine|core|ai)\/src\//g, '$1../$2/').replaceAll(/(from\s*['"])\.\.\/\.\.\/(data\/[^'"]+\.json)(['"])\s*with\s*\{[^}]*\}/g, '$1../$2.js$3');
createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), parts = normalize(p).split(/[\\/]/).filter(Boolean); if (parts.includes('..')) return r.writeHead(400).end();
  if (p === '/seen') return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(seen)); seen.push([q.method, p, q.headers.range ?? '']);
  const [top, ...rest] = parts, send = (body, type) => r.writeHead(200, { 'content-type': type }).end(body);
  if (['ai', 'core', 'engine'].includes(top) && p.endsWith('.js')) { const f = join(root, top, 'src', ...rest).replace(/\.js$/, '.ts'); return existsSync(f) ? send(plain(f), TYPE['.js']) : r.writeHead(404).end(); }
  if (top === 'data' && p.endsWith('.json.js')) return send('export default ' + readFileSync(join(root, p.slice(1, -3)), 'utf8'), TYPE['.js']);
  const f = top === 'files' ? join(a.files, ...rest) : top === 'src' ? join(root, 'model/src', ...rest) : top === 'data' ? join(root, ...parts) : join(root, 'model/demo', ...(parts.length ? parts : ['index.html']));
  if (!existsSync(f) || statSync(f).isDirectory()) return r.writeHead(404).end();
  const size = statSync(f).size, m = /^bytes=(\d+)-/.exec(q.headers.range ?? ''), from = m ? +m[1] : 0; if (from >= size && size) return r.writeHead(416).end();
  r.writeHead(m ? 206 : 200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'content-length': size - from, 'accept-ranges': 'bytes', 'cache-control': 'no-store', ...(a.cors ? { 'access-control-allow-origin': '*', 'access-control-expose-headers': '*' } : {}), ...(m ? { 'content-range': `bytes ${from}-${size - 1}/${size}` } : {}) });
  const s = createReadStream(f, { start: from }), cutAt = cuts > 0 && size > 5e6 ? (cuts--, (size - from) / 2) : 0; let n = 0;
  s.on('data', b => { n += b.length; if (cutAt && n > cutAt) { s.destroy(); return r.destroy(); } if (+a.slow) { s.pause(); setTimeout(() => s.resume(), 1000 * b.length / +a.slow); } }); s.pipe(r); r.on('close', () => s.destroy());
}).listen(+a.port, '127.0.0.1', () => console.log(`http://127.0.0.1:${a.port}/`));
