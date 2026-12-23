// Is the published copy good? Asks for every file as the page would, from another site: that it is there, allows other sites, goes on from the middle, and has the right hash.
// usage: node check_host.mjs https://…/resolve/COMMIT/      (with a slash at the end; it downloads everything once)
import crypto from 'node:crypto'; import zlib from 'node:zlib'; import { FILES, BYTES, VERSION } from '../src/manifest.js';
const at = process.argv[2]; if (!at?.endsWith('/')) { console.error('the address, with a slash at the end, is needed'); process.exit(2); } let bad = 0; const say = (ok, f, t) => { if (!ok) bad++; console.log(ok ? '  ok ' : 'FAIL', f, t); }, from = { Origin: 'https://example.org' };
if (/resolve\/main\//.test(at)) say(false, 'address', 'it points to «main», which can change: use the one with the commit');
for (const f of FILES) {
  try {
    const u = new URL(f.file, at), half = await fetch(u, { headers: { ...from, Range: `bytes=${f.bytes - 10}-` } }), part = (await half.arrayBuffer()).byteLength, r = await fetch(u, { headers: from }), b = Buffer.from(await r.arrayBuffer()), open = b[0] === 0x1f && b[1] === 0x8b ? zlib.gunzipSync(b) : b;
    const hash = crypto.createHash('sha256').update(open).digest('hex') === f.sha256, cors = ['*', from.Origin].includes(r.headers.get('access-control-allow-origin')); say(r.ok && hash && cors, f.file, `${r.status} | hash ${hash ? 'right' : 'WRONG'} | other sites ${cors ? 'allowed' : 'NOT ALLOWED'} | goes on from the middle: ${half.status === 206 && part === 10 ? 'yes' : 'no (a cut file starts again)'}`);
  } catch (e) { say(false, f.file, e.message); }
}
console.log(bad ? `NOT GOOD: ${bad}` : `GOOD: version ${VERSION}, ${(BYTES / 1e6).toFixed(0)} MB. This is the address for FILES_AT.`); process.exit(bad ? 1 : 0);
