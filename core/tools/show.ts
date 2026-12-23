// Prints the whole answer for one example, as a person would read it: node core/tools/show.ts transport
import { readFileSync } from 'node:fs';
import * as core from '../src/index.ts';
const name = process.argv[2] ?? 'transport';
const ex = JSON.parse(readFileSync(new URL(`../../data/examples/${name}.json`, import.meta.url), 'utf8'));
console.log(Object.keys(core).join(' '), '|', Object.keys(ex).join(' '));
