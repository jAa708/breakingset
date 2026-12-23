// node web/serve.ts [port] [prefix]  ->  serves web/dist/ at http://127.0.0.1:port/prefix/, as a plain static host would.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const port = Number(process.argv[2] ?? 8130)
const prefix = '/' + (process.argv[3] ?? '').replaceAll('/', '')
const dist = process.env.DIST ?? fileURLToPath(new URL('./dist/', import.meta.url))
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8',
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
  const inside = prefix === '/' ? path : path.startsWith(prefix + '/') ? path.slice(prefix.length) : null
  if (inside === null) { res.writeHead(404).end(); return }
  const file = normalize(join(dist, inside.endsWith('/') ? inside + 'index.html' : inside))
  if (!file.startsWith(normalize(dist))) { res.writeHead(403).end(); return }
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body)
  } catch { res.writeHead(404).end('Not found') }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${prefix === '/' ? '/' : prefix + '/'}`))
