# The hosted model: one small function

Optional: without it the page works with no AI. It takes the name of a job (`read`, `ask`, `adversary`, `advise`) and its variables, writes the messages with **our** prompts, asks the model and sends back only what
that job may give. It keeps and logs no text. Limits per visitor, per day and in all; when one is reached it says so and the page goes on without AI.

## Put it on (about 15 minutes, only the owner of the accounts can do it)
1. **Key with a cap.** Google AI Studio → API keys → create a key in a new project used for nothing else. Turn on billing: on the free tier Google uses what is sent to improve its products, on the paid one it does not.
   Then aistudio.google.com/spend → *Monthly spend cap* → *Edit spend cap* → 5 dollars. The cap can be passed by about ten minutes of use. With prepaid credit and no automatic top-up, the credit is a second wall.
2. **Build:** `node api/build.ts` from the root (Node 26). It leaves one file for each platform in `api/dist/`.
3. **Publish**, on one of the two:
   - *Cloudflare:* Workers & Pages → Create application → Start with Hello World → Deploy → Edit code → paste `api/dist/cloudflare/worker.js` → Deploy. To keep the counts: Workers KV → Create instance; then in the
     Worker, Bindings → Add binding → KV namespace, with the variable name `LIMITS`.
   - *Vercel:* `npx vercel deploy --prod` inside `api/dist/vercel`. The address ends in `/api/ask`. To keep the counts: add Upstash Redis from the Marketplace, connect it to the project and deploy again.
4. **Variables** (Settings → Variables and Secrets, or Environment Variables; then deploy again):

| Name | Value |
|---|---|
| `MODEL_URL` | `https://generativelanguage.googleapis.com/v1beta/openai` (any address of the OpenAI kind serves) |
| `MODEL_NAME` | `gemini-2.5-flash-lite` |
| `MODEL_KEY` | the key, as a **secret** |
| `MODEL_EXTRA` | `{"reasoning_effort":"none"}`. For a model that always thinks: `{"reasoning_effort":"low"}` and `THINKING_TOKENS` = `2000` |
| `ALLOWED_ORIGINS` | the address of the page, without a path: `https://name.github.io`. Several, with commas. Without it the function stays off |
| `VISITOR_PER_MINUTE` · `VISITOR_PER_DAY` · `PER_DAY` · `TOTAL` | 12 · 60 · 600 · 5000 when missing |

5. **Try it:** open the address in the browser: `{"on":true}`. Write it in `web/config.js` as `HOSTED_AI` and build the page again.

At the prices of 23-Dec-2026 (0.10 dollars per million tokens in, 0.40 out) the longest request costs about a fifth of a cent, so the 5,000 of `TOTAL` cost 10 dollars at the very most and usually far less. The function was
tried with an open model on a local server, not yet with Google's: try the four jobs once after step 5.

## Switch it off
Variable `OFF` = `1` and deploy: the page goes on without AI. For good: delete the key in AI Studio, which works even if everything else fails.

## What it does not stop
Another program can pretend to be the page, because the origin is written by whoever calls. It would still get only the four jobs, their short answers and one visitor's limits. Without a store, each
copy of the function counts by itself; Cloudflare KV can miss requests of the same instant. The cap of the key is the last wall. On Cloudflare's free plan a very long text may pass the time allowed to a request: the page then goes on without AI.

Tests: `node --test api/tests/*.test.ts` (a fake model on a local server, and attempts to misuse it).
