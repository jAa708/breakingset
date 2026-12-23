// answers {lang, text} lines with every number of the text; used by facts.py while it builds examples
import readline from 'node:readline'; import { readNumbers } from '../src/numbers.js';
for await (const l of readline.createInterface({ input: process.stdin })) { const { lang, text } = JSON.parse(l); process.stdout.write(JSON.stringify(readNumbers(text, lang)) + '\n'); }
