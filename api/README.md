# The hosted model: one small function

Optional: without it the page works with no AI. It takes the name of a job (`read`, `ask`, `adversary`, `advise`) and its variables, writes the messages with **our** prompts, asks the model and sends back only what
that job may give. It keeps and logs no text, and it does not accept names of companies. The adversary asks the model twice in one request (ideas, then events), with our rules between the two. Before each request it reserves its place and the most it can cost, both questions included; when a limit is reached it says so and the page goes on without AI.

## Put it on (about 15 minutes, only the owner of the accounts can do it)
1. **Key with a cap.** Google AI Studio → API keys → create a key in a new project used for nothing else. Turn on billing: on the free tier Google uses what is sent to improve its products, on the paid one it does not.
   Then aistudio.google.com/spend → *Monthly spend cap* → *Edit spend cap* → 5 dollars. It can be passed by about ten minutes of use. Prepaid credit without automatic top-up is one more wall.
2. **Build:** `node api/build.ts` from the root (Node 26).
3. **Publish**, on one of the two:
   - *Cloudflare* (the free plan is enough): in `api/dist/cloudflare`, `npx wrangler login`, `npx wrangler deploy`, `npx wrangler secret put MODEL_KEY`. The object that counts is in `wrangler.toml` already.
   - *Vercel:* in `api/dist/vercel`, `npx vercel deploy --prod`; add Upstash Redis from the Marketplace, connect it to the project and deploy again. The address ends in `/api/ask`.
4. **Variables** (dashboard → Settings → Variables and Secrets, or Environment Variables; then deploy again):

| Name | Value |
|---|---|
| `MODEL_URL` · `MODEL_NAME` | `https://generativelanguage.googleapis.com/v1beta/openai` · `gemini-2.5-flash-lite` (any address of the OpenAI kind serves) |
| `MODEL_KEY` | the key, as a **secret** |
| `MODEL_EXTRA` | `{"reasoning_effort":"none"}`. For a model that always thinks: `{"reasoning_effort":"low"}` and `THINKING_TOKENS` = `2000` |
| `PRICE_IN` · `PRICE_OUT` · `BUDGET_USD` | dollars per million tokens, as the service publishes them (`0.10` · `0.40` on 23-Dec-2026), and the most you accept to spend in all: `5` |
| `ALLOWED_ORIGINS` | the address of the page, without a path: `https://name.github.io`. Several, with commas |
| `VISITOR_PER_DAY` · `PER_DAY` · `TOTAL` | 60 · 600 · 5000 when missing. Shared by all the copies of the function. `TOTAL` and `BUDGET_USD` are of the whole life: they never start again by themselves |
| `VISITOR_PER_MINUTE` | 12 when missing. Counted by each copy of the function in its own memory: it stops a burst, it is not a cap. With several copies running, one visitor may pass it; the limits of the day still hold |
| `COUNT_ROUND` | leave it out. Another word (`spring`) starts `TOTAL` and `BUDGET_USD` again from zero: check the bill of the service first |

5. **Try it:** open the address in the browser: `{"on":true}`. If it says `false`, a variable or the store is missing: it stays off until everything is there. Write the address in `web/config.js` as `HOSTED_AI`, build the
   page again and try the four jobs once: this was tested with an open model on a local server, not with Google's nor on the real platforms.

## What it can cost
No request is made if its highest cost (all the bytes of the question as tokens, and the longest answer with its thinking) does not fit in what is left of `BUDGET_USD`; what was not used comes back when the service says what it
counted. So the total does not pass `BUDGET_USD` **as long as the prices you wrote are right and the service respects the length asked for**. If you change the model, change the prices.

## Switch it off
Variable `OFF` = `1` and deploy: the page goes on without AI. For good: delete the key in AI Studio, which works even if everything else fails.

## What it does not stop
Another program can pretend to be the page, because the origin is written by whoever calls. It would still get only the four jobs, their short answers and one visitor's limits. `COUNT_IN_MEMORY` = `1` lets it run without a store,
and then each copy counts by itself and the limits are not shared: only for a trial. A very long text may pass the time that Cloudflare's free plan gives to a request: the page then goes on without AI.

Tests: `node --test api/tests/*.test.ts` (a fake model on a local server, attempts to misuse it, twenty at the same instant).
