// Keeps every answer of a model by the exact question. A run repeated with the same prompts asks for nothing,
// and the tests of the prompts can go on when the model is not there.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AskOptions, Message, Provider } from './src/types.ts';

export const requests = { asked: 0, fromRecord: 0 };

export function recorded(p: Provider, folder: string, max: number): Provider {
  mkdirSync(folder, { recursive: true });
  return {
    ...p,
    async ask(messages: Message[], o?: AskOptions) {
      const id = createHash('sha256').update(JSON.stringify([messages.map((m) => [m.role, m.content]), o?.maxTokens ?? 0])).digest('hex').slice(0, 24);
      const file = join(folder, id + '.txt');
      if (process.env.RECORD_USED) appendFileSync(process.env.RECORD_USED, id + '\n');            // to drop answers to old prompts
      if (existsSync(file)) { requests.fromRecord++; return readFileSync(file, 'utf8'); }
      if (requests.asked >= max) throw new Error('limit of new requests for this run');
      requests.asked++;
      const text = await p.ask(messages, o);
      writeFileSync(file, text);
      return text;
    },
  };
}
