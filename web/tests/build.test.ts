// The site is built from a copy of the repository without model/ (whoever downloads only the page) and with it.
//   node --test web/tests/build.test.ts
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
/** Builds in a folder of its own and hands over what came out. */
async function built(from: string, out: string, env = {}) {
  execFileSync(process.execPath, ['web/build.ts'], { cwd: from, env: { ...process.env, OUT: out, ...env }, stdio: 'pipe' })
  const page = readFileSync(join(out, 'index.html'), 'utf8'), { READING } = await import(pathToFileURL(join(out, 'app/reading.js')).href + '?' + Math.random()), config = await import(pathToFileURL(join(out, 'config.js')).href + '?' + Math.random())
  assert.doesNotMatch(page, /%[A-Z_]+%/); assert.ok(existsSync(join(out, 'evidence.html')) && existsSync(join(out, 'sw.js')))
  return { READING, config, reader: existsSync(join(out, 'reader')) }
}

test('T1 without model/ the page is built all the same, with no door to a reader that is not there', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'stress-build-'))
  try {
    for (const part of ['engine', 'core', 'ai', 'data', 'evidence', 'web']) cpSync(join(root, part), join(folder, part), { recursive: true, filter: from => !/[\\/](?:dist|shots|node_modules|__pycache__)(?:[\\/]|$)/.test(from) })
    for (const file of ['CLAIMS.md', 'package.json', 'LICENSE']) if (existsSync(join(root, file))) cpSync(join(root, file), join(folder, file))
    // and the test on small companies has its place whatever it says: here, words that are nobody's, with the figures of the real file
    const file = join(folder, 'evidence/private-companies/for_page.json'), own = JSON.parse(readFileSync(file, 'utf8')); own.sample.sentence = 'We also tried it on ZZ companies.'; own.ruler.sentence = 'It did badly there: ' + own.ruler.sentence; writeFileSync(file, JSON.stringify(own))
    const { READING, config, reader } = await built(folder, join(folder, 'out'))
    assert.equal(READING, null); assert.equal(config.READER_FILES, ''); assert.equal(reader, false)
    const evidence = readFileSync(join(folder, 'out/evidence.html'), 'utf8')
    assert.match(evidence, /We also tried it on ZZ companies\. It did badly there: Between/)
  } finally { rmSync(folder, { recursive: true, force: true }) }
})

test('T1 with model/ the recorded reading and the reader come with it', { skip: !existsSync(join(root, 'model/src/texts.js')) }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'stress-build-'))
  try {
    const { READING, config, reader } = await built(root, join(folder, 'out'))
    assert.ok(READING.said.includes('{date}') && READING.on); assert.match(config.READER_FILES, /^\/[\w-]+\/$/, 'an address, and not a path of a computer'); assert.equal(reader, true)
    const without = await built(root, join(folder, 'bare'), { READER_FILES: '' }); assert.equal(without.reader, false); assert.ok(without.READING, 'the recorded reading does not need the reader')
  } finally { rmSync(folder, { recursive: true, force: true }) }
})
