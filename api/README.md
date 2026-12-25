# The hosted model: one small function

Optional, and off: the page works without it, and shows its recordings. It does two jobs for any company, `adversary` (blows that nobody listed) and `cause` (one thing that would bring two blows at once).
**What an owner writes never comes here.** The function has no code to receive it: it takes sectors, kinds and countries of our own lists, labels (C1, S1) and figures, and refuses the rest. The page shows what it will send before it sends it.

It writes the messages with **our** prompts, asks the model, passes the answer through the same rules as the page and sends back only what is left. It keeps and logs no text. The adversary asks the model twice in one request (ideas, then events). Before each request it reserves its place and the most it can cost, both questions included; when a limit is reached, or there is no answer in 22 seconds, it says so and the page shows the recording.

## Put it on (only the owner of the account can do it)
**With the models of Cloudflare: no key, and on the free plan it stops instead of charging.** 10,000 neurons a day: about 50 searches of the adversary with Gemma 4 26B, or 15 with gpt-oss-120b, by the published prices. They come back at 00:00 UTC.
1. `node api/build.ts` from the root (Node 26). In `api/dist/cloudflare`: `npx wrangler login`, `npx wrangler deploy`. Everything it needs is in `wrangler.toml`.
2. Open the address in the browser: `{"on":true}`.
3. **The exam, before anybody sees it:** `node api/exam.ts --url <address> --model gemma`. It asks for the examples twice, and says how many answered, in how many seconds and how many causes are fatal alone. The causes go to the blind readers of `evidence/cause/PLAN.md`, like those of the other models.
4. Only then, the address in `web/config.js` as `HOSTED_AI`, and build the page.

**Never tried on the real platform**: this account does not exist yet. What was tried is the published file in Node, with the binding, the objects and their errors pretended.

**With a model of somebody else and its key**, on Cloudflare or on Vercel (`api/dist/vercel`, `npx vercel deploy --prod`, and Upstash Redis from the Marketplace to count; the address ends in `/api/ask`): put a spending cap on the key first, in the service that gives it, and use one that does not train on what it receives. An address in `MODEL_URL` goes before the models of Cloudflare. The key is a secret: `npx wrangler secret put MODEL_KEY`.

**Variables** (dashboard → Settings → Variables and Secrets, or Environment Variables; then deploy again):

| Name | Value |
|---|---|
| `MODEL_NAME` | the model. With the binding of Cloudflare: `@cf/google/gemma-4-26b-a4b-it` |
| `MODEL_URL` · `MODEL_KEY` | only with a model of somebody else: any address of the OpenAI kind, and its key as a **secret** |
| `MODEL_EXTRA` | what that model needs so as not to think at length, as JSON. For one that always thinks: `{"reasoning_effort":"low"}` and `THINKING_TOKENS` = `1500` |
| `MODEL_MS` | 22000 when missing: the page gives up at 25 seconds |
| `PRICE_IN` · `PRICE_OUT` · `BUDGET_USD` | dollars per million tokens, as the service publishes them (Gemma 4 26B on Cloudflare: `0.10` · `0.30` on 25-Dec-2026), and the most you accept to spend in all. On the free plan nothing is charged, and it is a second wall |
| `ALLOWED_ORIGINS` | the address of the page, without a path: `https://name.github.io`. Several, with commas |
| `VISITOR_PER_DAY` · `PER_DAY` · `TOTAL` | 60 · 600 · 5000 when missing. Shared by all the copies of the function. `TOTAL` and `BUDGET_USD` are of the whole life: they never start again by themselves |
| `VISITOR_PER_MINUTE` | 12 when missing. Counted by each copy of the function in its own memory: it stops a burst, it is not a cap. With several copies running, one visitor may pass it; the limits of the day still hold |
| `COUNT_ROUND` | leave it out. Another word (`spring`) starts `TOTAL` and `BUDGET_USD` again from zero: check the bill of the service first |

## What it can cost
No request is made if its highest cost (all the bytes of the question as tokens, and the longest answer with its thinking) does not fit in what is left of `BUDGET_USD`; what was not used comes back when the service says what it
counted. So the total does not pass `BUDGET_USD` **as long as the prices you wrote are right and the service respects the length asked for**. If you change the model, change the prices.

## Switch it off
Variable `OFF` = `1` and deploy: the page goes on without AI. For good: `npx wrangler delete`, or delete the key in the service that gave it.

## What it does not stop
Another program can pretend to be the page, because the origin is written by whoever calls. It would still get only the two jobs, their short answers and one visitor's limits. `COUNT_IN_MEMORY` = `1` lets it run without a store,
and then each copy counts by itself and the limits are not shared: only for a trial. A Worker of the free plan has 10 ms of processor for each request, and our rules take more the first time: with the models of Cloudflare the work is done in a Durable Object, which has 30 seconds by its documents. That is one of the things to look at in the real platform.

Tests: `node --test api/tests/*.test.ts` (a fake model on a local server, attempts to misuse it, twenty at the same instant).
