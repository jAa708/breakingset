// Cloudflare Worker. The binding COUNTER is a Durable Object of the class Counter: it counts for all the copies, one at a time.
// The binding AI is Workers AI, the models of Cloudflare itself: with it there is no address and no key to keep.
import { handle, type Env } from './handler.ts';
import { Counter, counterStore, memoryStore, type Namespace } from './limits.ts';

export { Counter };
const near = memoryStore();

interface Ai { run(model: string, question: object): Promise<any> }
/** The same question, asked inside Cloudflare. On the free plan a day has 10,000 neurons, and after them the service refuses (3036) and charges nothing: here that is a 402, and anything else a 502. */
const inside = (ai: Ai) => async (_url: string, init: RequestInit): Promise<Response> => {
  const { model, ...question } = JSON.parse(String(init.body));
  const late = new Promise<never>((_, no) => init.signal?.addEventListener('abort', () => no(new Error('late')), { once: true }));
  try {
    const out = await Promise.race([ai.run(model, question), late]);
    // the older models answer { response }, the newer ones the common chat format
    return Response.json(out?.choices ? out : { choices: [{ message: { content: typeof out?.response === 'string' ? out.response : JSON.stringify(out?.response) } }], usage: out?.usage });
  } catch (e) { return new Response(null, { status: /\b3036\b|daily free allocation/i.test(String((e as Error)?.message ?? e)) ? 402 : 502 }); }
};
function answer(request: Request, env: Env): Promise<Response> {
  const space = env.COUNTER as Namespace | undefined, ai = env.AI as Ai | undefined;
  const around = { address: request.headers.get('cf-connecting-ip') ?? '', near, store: space && typeof space.idFromName === 'function' ? counterStore(space) : null };
  // an address written by the owner (MODEL_URL) goes first; without it, the models of Cloudflare. The address of here is never opened
  return !env.MODEL_URL && typeof ai?.run === 'function' ? handle(request, { ...env, MODEL_URL: 'https://workers-ai.invalid', MODEL_KEY: 'none' }, { ...around, fetch: inside(ai) }) : handle(request, env, around);
}
/** A Worker of the free plan has 10 ms of processor for each request, and the rules that read an answer take more the first time. An object has 30 seconds: with the models of Cloudflare the whole request is worked out in this one. */
export class Desk {
  env: Env;
  constructor(_state: unknown, env: Env) { this.env = env; }
  fetch(request: Request): Promise<Response> { return answer(request, this.env); }
}
interface Desks { idFromName(name: string): unknown; get(id: unknown): { fetch(request: Request): Promise<Response> } }
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const desks = env.DESK as Desks | undefined;
    // questions about whether it is on, and pages that are not ours, never reach the object
    return request.method === 'POST' && desks && typeof desks.idFromName === 'function' ? desks.get(desks.idFromName('one')).fetch(request) : answer(request, env);
  },
};
