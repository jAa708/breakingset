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
    let js = stripTypeScriptTypes(readFileSync(file, 'utf8'));
    js = js.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, list, path) => `const { ${names(list).map(([a, b]) => (b ? `${a}: ${b}` : a)).join(', ')} } = ${from(path)};`);
    js = js.replace(/^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, list, path) => { const m = from(path); for (const [a, b] of names(list)) out.push(`${b ?? a}: ${m}.${a}`); return ''; });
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

if (import.meta.main) {
  const at = (p: string) => join(root, 'api/dist', p);
  rmSync(at(''), { recursive: true, force: true });
  mkdirSync(at('cloudflare'), { recursive: true }); mkdirSync(at('vercel/api'), { recursive: true });
  const worker = bundle('api/src/cloudflare.ts'), vercel = bundle('api/src/vercel.ts');
  writeFileSync(at('cloudflare/worker.js'), worker);
  writeFileSync(at('cloudflare/wrangler.toml'), 'name = "stress-ai"\nmain = "worker.js"\ncompatibility_date = "2026-12-01"\n\n# The object that counts the free answers and the money, one at a time\n[[durable_objects.bindings]]\nname = "COUNTER"\nclass_name = "Counter"\n\n[exports.Counter]\ntype = "durable-object"\nstorage = "sqlite"\n');
  // Vercel reads this line without running the file: it has to be written out
  writeFileSync(at('vercel/api/ask.js'), vercel.replace(/^export const config = .*$/m, 'export const config = { maxDuration: 60 };'));
  writeFileSync(at('vercel/package.json'), '{ "private": true, "type": "module" }\n');
  console.log(`api/dist: worker.js ${(worker.length / 1e3).toFixed(0)} kB, vercel/api/ask.js ${(vercel.length / 1e3).toFixed(0)} kB`);
}
