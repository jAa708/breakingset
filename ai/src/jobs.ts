// The two jobs of the hosted function (propose blows, look for one cause) as a name and its variables. The page sends these, and the function builds the
// messages here, with our prompts: nobody can send it a message of their own. Reading is not among them: the words of the owner never go to the hosted
// model, and the function has no code to receive them.

import { EVENT_TOKENS, eventMessages, goodIdeas, IDEA_LENGTH, IDEA_TOKENS, ideaMessages, MOST_IDEAS, parseList, type RoundVars } from './adversary.ts';
import { CAUSE_TOKENS, causeMessages, type CauseVars } from './cause.ts';
import type { Message } from './types.ts';

export type Job = { name: 'adversary'; vars: RoundVars } | { name: 'cause'; vars: CauseVars };
export type JobName = Job['name'];

/** Longest answer of each job, in tokens. */
export const ANSWER_TOKENS: Record<JobName, number> = { adversary: IDEA_TOKENS, cause: CAUSE_TOKENS };

export const messagesOf = (job: Job): Message[] => (job.name === 'cause' ? causeMessages(job.vars) : ideaMessages(job.vars));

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
