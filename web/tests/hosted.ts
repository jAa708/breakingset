// The hosted function of api/ on this computer, in front of a model of this computer: the page is tried as a visitor will use it.
//   MODEL_URL=http://127.0.0.1:18080/v1 node web/tests/hosted.ts [port] [origin of the page]
import { createServer } from 'node:http'
import { handle } from '../../api/src/handler.ts'
import { memoryStore } from '../../api/src/limits.ts'

const port = Number(process.argv[2] ?? 8141), origin = process.argv[3] ?? 'http://127.0.0.1:8133'
const env = { MODEL_URL: process.env.MODEL_URL ?? 'http://127.0.0.1:18080/v1', MODEL_NAME: 'local', MODEL_EXTRA: '{"chat_template_kwargs":{"enable_thinking":false}}', ALLOWED_ORIGINS: origin, VISITOR_PER_MINUTE: '60', TOTAL: process.env.TOTAL ?? '60' }
const near = memoryStore(), store = memoryStore()
let calls = 0

createServer(async (req, res) => {
  const parts: Buffer[] = []
  for await (const p of req) parts.push(p as Buffer)
  const body = Buffer.concat(parts), t0 = Date.now()
  const headers = Object.fromEntries(Object.entries(req.headers).filter(([, v]) => typeof v === 'string')) as Record<string, string>
  const answer = await handle(new Request(`http://127.0.0.1:${port}${req.url}`, { method: req.method, headers, ...(body.length ? { body } : {}) }), env, { address: '127.0.0.1', near, store })
  const text = await answer.text()
  if (req.method === 'POST') console.log(++calls, JSON.parse(body.toString()).job, answer.status, `${Date.now() - t0} ms`)
  res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(text)
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/ for ${origin}`))
