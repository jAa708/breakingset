// Vercel function. With a Redis store of the marketplace (KV_REST_API_URL, KV_REST_API_TOKEN) the counts are kept; without it the function stays off.
import { handle } from './handler.ts';
import { memoryStore, redisStore } from './limits.ts';

declare const process: { env: Record<string, string | undefined> };
export const config = { maxDuration: 60 };
const near = memoryStore();
export default {
  fetch(request: Request): Promise<Response> {
    const env = process.env, url = env.KV_REST_API_URL, token = env.KV_REST_API_TOKEN;
    // Vercel writes x-real-ip itself and drops the one a visitor sends
    return handle(request, env, { address: request.headers.get('x-real-ip') ?? '', near, store: url && token ? redisStore(url, token, (u, i) => fetch(u, i)) : null });
  },
};
