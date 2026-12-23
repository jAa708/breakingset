// Copies ai/prompts/*.md into ai/src/prompts.ts, so that the page needs no file system.
// Run after editing a prompt: node ai/build-prompts.ts (a test fails if the copy is old).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

export function promptsModule(): string {
  const dir = new URL('./prompts/', import.meta.url);
  const names = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
  const body = names.map((f) => `  ${JSON.stringify(f.slice(0, -3))}: ${JSON.stringify(readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n').trim())},`);
  return `// Written by ai/build-prompts.ts from ai/prompts/*.md. Edit those files, not this one.\nexport const PROMPTS = {\n${body.join('\n')}\n} as const;\n`;
}
if (import.meta.main) writeFileSync(new URL('./src/prompts.ts', import.meta.url), promptsModule());
