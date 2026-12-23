// node web/serve.ts [port] [prefix]  ->  serves web/dist/ at http://127.0.0.1:port/prefix/, as a plain static host would: compressed, and with 404.html for what is missing.
//   KBPS=1600 DELAY=150   a slow line: that many kilobits a second for everything together, and that many milliseconds before each answer
import { createServer, type ServerResponse } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const port = Number(process.argv[2] ?? 8130)
const prefix = '/' + (process.argv[3] ?? '').replaceAll('/', '')
const dist = process.env.DIST ?? fileURLToPath(new URL('./dist/', import.meta.url))
const kbps = Number(process.env.KBPS ?? 0), delay = Number(process.env.DELAY ?? 0)
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
}
const wait = (ms: number) => new Promise((go) => setTimeout(go, ms))

/** One line for everybody: each piece of 4 kB waits for its turn. */
let free = 0
async function send(res: ServerResponse, body: Buffer) {
  if (!kbps) { res.end(body); return }
  for (let at = 0; at < body.length; at += 4096) {
    const piece = body.subarray(at, at + 4096), from = Math.max(performance.now() - 40, free)   // a clock that wakes up late is made up for
    free = from + piece.length * 8 / kbps
    const rest = free - performance.now()
    if (rest > 5) await wait(rest)
    res.write(piece)
  }
  res.end()
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
  const inside = prefix === '/' ? path : path.startsWith(prefix + '/') ? path.slice(prefix.length) : null
  const file = inside === null ? null : normalize(join(dist, inside.endsWith('/') ? inside + 'index.html' : inside))
  if (delay) await wait(delay)
  const answer = async (status: number, name: string) => {
    const type = types[extname(name)] ?? 'application/octet-stream', raw = await readFile(name), small = /text|json|svg/.test(type) && /gzip/.test(String(req.headers['accept-encoding']))
    // a slow line is measured with the memory of the browser on, as in the real host; without it, every change is seen at once
    res.writeHead(status, { 'content-type': type, 'cache-control': kbps ? 'max-age=600' : 'no-store', ...(small ? { 'content-encoding': 'gzip' } : {}) })
    await send(res, small ? gzipSync(raw) : raw)
  }
  try {
    if (file === null || !file.startsWith(normalize(dist))) throw new Error('outside')
    await answer(200, file)
  } catch { await answer(404, join(dist, '404.html')).catch(() => res.writeHead(404).end('Not found')) }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${prefix === '/' ? '/' : prefix + '/'}`))
