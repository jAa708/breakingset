// node api/build.ts -> api/dist/cloudflare/worker.js and api/dist/vercel/: one file each, no packages.
// Each module becomes a function that gives back its exports; types are stripped by Node.
import { stripTypeScriptTypes } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

export function bundle(entry: string): string {
  const done: string[] = [], code: string[] = [], open: string[] = [], exported = new Map<string, string[]>();
  const id = (file: string) => '$' + relative(root, file).replace(/\.ts$/, '').replace(/[^A-Za-z0-9]+/g, '_');
  const names = (list: string) => list.split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s+as\s+/) as [string, string?]);
  const visit = (file: string): void => {
    if (done.includes(file)) return;
    if (open.includes(file)) throw new Error('Circular import: ' + [...open, file].map((f) => relative(root, f)).join(' > '));
    open.push(file);
    const out: string[] = [];
    const from = (path: string) => { const f = resolve(dirname(file), path); visit(f); return id(f); };
    // a name that a file asks for and the other one does not give would be undefined in the published file, without a word: the build stops
    const asks = (path: string, list: [string, string?][]) => { from(path); const given = exported.get(resolve(dirname(file), path))!; for (const [a] of list) if (!given.includes(a)) throw new Error(`${relative(root, file)} asks ${path} for ${a}, and the published file would not have it`); };
    let js = stripTypeScriptTypes(readFileSync(file, 'utf8'));
    // «export const A = 1, B = 2;» gives two names: one line each
    js = js.replace(/^export\s+(const|let)\s+((?:[A-Za-z_$][\w$]*\s*=\s*[\w.'"]+\s*,\s*)+[A-Za-z_$][\w$]*\s*=\s*[\w.'"]+)\s*;/gm, (_, kind, list) => list.split(',').map((x: string) => `export ${kind} ${x.trim()};`).join('\n'));
    js = js.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, list, path) => { asks(path, names(list)); return `const { ${names(list).map(([a, b]) => (b ? `${a}: ${b}` : a)).join(', ')} } = ${from(path)};`; });
    js = js.replace(/^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, list, path) => { asks(path, names(list)); const m = from(path); for (const [a, b] of names(list)) out.push(`${b ?? a}: ${m}.${a}`); return ''; });
    js = js.replace(/^export\s*\{([^}]*)\};?/gm, (_, list) => { for (const [a, b] of names(list)) out.push(b ? `${b}: ${a}` : a); return ''; });
    js = js.replace(/^export\s+default\s+/gm, () => { out.push('default: $default'); return 'const $default = '; });
    js = js.replace(/^export\s+((?:async\s+)?function\*?|class|const|let)\s+([A-Za-z_$][\w$]*)/gm, (_, kind, name) => { out.push(name); return `${kind} ${name}`; });
    if (/^\s*(?:import|export)\s/m.test(js.replace(/`(?:[^`\\]|\\.)*`/g, ''))) throw new Error('An import or export was not understood in ' + relative(root, file));
    code.push(`// ${relative(root, file).replaceAll('\\', '/')}\nconst ${id(file)} = (() => {\n${js.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()}\nreturn { ${out.join(', ')} };\n})();`);
    exported.set(file, out.map((x) => x.split(':')[0].trim()));
    open.pop(); done.push(file);
  };
  const main = join(root, entry);
  visit(main);
  const others = exported.get(main)!.filter((n) => n !== 'default');
  return `// Made by api/build.ts. Do not edit: change api/src or ai/src and build again.\n${code.join('\n\n')}\n\nexport default ${id(main)}.default;\n${others.map((n) => `export const ${n} = ${id(main)}.${n};\n`).join('')}`;
}

/** Off by default: without `HOSTED_AI` in web/config.js nobody calls it. On the free plan Cloudflare stops at 10,000 neurons a day; the limits here stop one visitor before that, and the money (dollars of its price list) is a wall in case the account is ever on the paid plan. */
const WRANGLER = `name = "breakingset-ai"
main = "worker.js"
compatibility_date = "2026-12-01"

# Counts the free answers and the money, one at a time
[[durable_objects.bindings]]
name = "COUNTER"
class_name = "Counter"

# Asks the model and checks its answer
[[durable_objects.bindings]]
name = "DESK"
class_name = "Desk"

[exports.Counter]
type = "durable-object"
storage = "sqlite"

[exports.Desk]
type = "durable-object"
storage = "sqlite"

# The models of Cloudflare, without a key
[ai]
binding = "AI"

[vars]
ALLOWED_ORIGINS = "https://jaa708.github.io"
MODEL_NAME = "@cf/google/gemma-4-26b-a4b-it"
MODEL_EXTRA = '{"chat_template_kwargs":{"enable_thinking":false}}'
PRICE_IN = "0.10"
PRICE_OUT = "0.30"
BUDGET_USD = "3"
VISITOR_PER_DAY = "40"
PER_DAY = "160"
TOTAL = "5000"

# The other model to try: put these five in the place of the four above
# MODEL_NAME = "@cf/openai/gpt-oss-120b"
# MODEL_EXTRA = '{"reasoning_effort":"low"}'
# THINKING_TOKENS = "1500"
# PRICE_IN = "0.35"
# PRICE_OUT = "0.75"
`;

if (import.meta.main) {
  const at = (p: string) => join(root, 'api/dist', p);
  rmSync(at(''), { recursive: true, force: true });
  mkdirSync(at('cloudflare'), { recursive: true }); mkdirSync(at('vercel/api'), { recursive: true });
  const worker = bundle('api/src/cloudflare.ts'), vercel = bundle('api/src/vercel.ts');
  writeFileSync(at('cloudflare/worker.js'), worker);
  writeFileSync(at('cloudflare/wrangler.toml'), WRANGLER);
  // Vercel reads this line without running the file: it has to be written out
  writeFileSync(at('vercel/api/ask.js'), vercel.replace(/^export const config = .*$/m, 'export const config = { maxDuration: 60 };'));
  writeFileSync(at('vercel/package.json'), '{ "private": true, "type": "module" }\n');
  console.log(`api/dist: worker.js ${(worker.length / 1e3).toFixed(0)} kB, vercel/api/ask.js ${(vercel.length / 1e3).toFixed(0)} kB`);
}
