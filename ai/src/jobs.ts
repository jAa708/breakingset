// The four jobs as a name and its variables. The page sends these to the hosted function, and the function builds
// the messages here, with our prompts: nobody can send it a message of their own.

import { EVENT_TOKENS, eventMessages, goodIdeas, IDEA_TOKENS, ideaMessages, IDEA_LENGTH, MOST_IDEAS, parseList, type RoundVars } from './adversary.ts';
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
export const ANSWER_TOKENS: Record<JobName, number> = { read: 1500, ask: 120, adversary: IDEA_TOKENS, advise: 500 };

export function messagesOf(job: Job): Message[] {
  switch (job.name) {
    case 'ask': return askMessages(job.vars);
    case 'adversary': return ideaMessages(job.vars);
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

/** The adversary asks twice: its ideas, once code has read them, are the second question. */
export const SECOND_STEP: Partial<Record<JobName, { tokens: number }>> = { adversary: { tokens: EVENT_TOKENS } };
/** The most bytes that the second question can have: the business, the prompt and twelve of the longest ideas. */
export function secondSize(job: Job): number {
  if (job.name !== 'adversary') return 0;
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  return eventMessages(job.vars, []).reduce((t, m) => t + bytes(m.content) + 50, 0) + MOST_IDEAS * (IDEA_LENGTH * 4 + 3);
}
/** The second question, or null when the first answer gives nothing to ask about. */
export function secondMessages(job: Job, answer: string): Message[] | null {
  if (job.name !== 'adversary') return null;
  const ideas = goodIdeas(parseList(answer), job.vars);
  return ideas.length === 0 ? null : eventMessages(job.vars, ideas);
}
