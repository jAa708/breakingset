// Cloudflare Worker. Bind a KV namespace with the name LIMITS to keep the counts; without it they live in memory.
import { handle, type Env } from './handler.ts';
import { kvStore, memoryStore, type KV } from './limits.ts';

const near = memoryStore();
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const kv = env.LIMITS as KV | undefined;
    return handle(request, env, { address: request.headers.get('cf-connecting-ip') ?? '', near, store: kv && typeof kv.get === 'function' ? kvStore(kv) : near });
  },
};
