// The four jobs as a name and its variables. The page sends these to the hosted function, and the function builds
// the messages here, with our prompts: nobody can send it a message of their own.

import { roundMessages, type RoundVars } from './adversary.ts';
import { adviceMessages, type AdviceVars } from './adviser.ts';
import { writeAgain, type Again } from './again.ts';
import { askMessages, type AskVars } from './interviewer.ts';
import { PROMPTS } from './prompts.ts';
import { readerMessages } from './reader.ts';
import type { Message } from './types.ts';

export interface ReadVars {
  input: string;             // what ownerInput() makes: the words and the tables between their marks
  again?: Again;             // second look
}
export type Job =
  | { name: 'read'; vars: ReadVars } | { name: 'ask'; vars: AskVars } | { name: 'adversary'; vars: RoundVars } | { name: 'advise'; vars: AdviceVars };
export type JobName = Job['name'];

/** Longest answer of each job, in tokens. */
export const ANSWER_TOKENS: Record<JobName, number> = { read: 1500, ask: 120, adversary: 1200, advise: 500 };

export function messagesOf(job: Job): Message[] {
  switch (job.name) {
    case 'ask': return askMessages(job.vars);
    case 'adversary': return roundMessages(job.vars);
    case 'advise': return adviceMessages(job.vars);
    case 'read': {
      const system = readerMessages([])[0].content;
      const { input, again } = job.vars;
      return [
        { role: 'system', content: again === undefined ? system : system + '\n\n---\n\n' + PROMPTS['reader-again'] },
        { role: 'user', content: input },
        ...(again === undefined ? [] : [{ role: 'user' as const, content: writeAgain(again) }]),
      ];
    }
  }
}
