// Cloudflare Worker. The binding COUNTER is a Durable Object of the class Counter: it counts for all the copies, one at a time.
import { handle, type Env } from './handler.ts';
import { Counter, counterStore, memoryStore, type Namespace } from './limits.ts';

export { Counter };
const near = memoryStore();
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const space = env.COUNTER as Namespace | undefined;
    return handle(request, env, { address: request.headers.get('cf-connecting-ip') ?? '', near, store: space && typeof space.idFromName === 'function' ? counterStore(space) : null });
  },
};
