import { stripTypeScriptTypes } from 'node:module'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

// The browser needs JavaScript URLs, including inside the module worker.
const source = new URL('./src/', import.meta.url)
const output = new URL('./browser/', import.meta.url)
mkdirSync(output, { recursive: true })
for (const file of readdirSync(source)) {
  if (!file.endsWith('.ts')) continue
  const input = readFileSync(new URL(file, source), 'utf8')
  const js = stripTypeScriptTypes(input)
    .replaceAll(/(from '\.\/[\w-]+)\.ts'/g, "$1.js'")
    .replaceAll(/[ \t]+$/gm, '').replaceAll(/\n{3,}/g, '\n\n').trimStart()
  writeFileSync(new URL(file.slice(0, -3) + '.js', output), js)
}
