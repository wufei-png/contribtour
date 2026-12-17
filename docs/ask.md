# Ask in Studio and the public portfolio

## Local gateway

After building the site, run `npm run studio:magpie`. This opt-in preset uses Magpie's local status to locate a loopback endpoint. It checks the model catalog before starting. It sends Chat Completions with model `codex/gpt-6-luna` and `reasoning_effort=medium`. The service rejects a conflicting or missing Magpie route header after a request. This validation cannot undo upstream charges. Verify gateway routing before sending anything sensitive.

Regular Studio accepts MODEL_URL, MODEL and an optional MODEL_KEY and MODEL_EFFORT. Only enable VERIFY_ROUTE=1 with a gateway returning a matching X-Magpie-Model header. Without MODEL_URL and MODEL local preview uses keyword search. The model sees the question, optional previous question and selected activity metadata including author roles, linked issues, commit attribution and check summaries. It does not receive private draft narration. Context is limited to the previous question, not a full chat transcript. Check the original references before adding a suggestion to a draft.

For an explicit two-request live smoke test using only fictional records, run `CONFIRM_LIVE=yes node tests/magpie.live.ts` on a POSIX shell. The default URL is http://127.0.0.1:3425/v1. Set MAGPIE_URL if your loopback gateway uses another port. This sends real inference requests and may consume quota. It is not part of CI or npm test. Verify the served model, effort and any switches in Magpie usage.

## Optional read-only public endpoint

The default is off. Public callers can consume your quota. A CORS origin check is not authentication. Use an independent service identity with a provider-side spend limit and platform rate controls. Never expose your personal Magpie gateway or sign-ins.

1. Review `apps/ask/worker.ts`, its SQLite Durable Object and `wrangler.toml`. Use a separate Worker name per deployment. Configure SITE as the exact HTTPS portfolio directory with trailing slash. MODEL_URL is an HTTPS OpenAI-compatible API base including /v1. Choose MODEL and a positive integer DAILY_LIMIT for requests per UTC day. Set MODEL_KEY with Wrangler's secret manager, never as a Pages variable or in a committed file.
2. Test locally using a mock endpoint before deployment. With an authorized Cloudflare account and Wrangler installed, use `wrangler secret put MODEL_KEY` and `wrangler deploy` from apps/ask. Account plans, network routing and upstream inference can incur charges. This repository does not run those commands.
3. Set only the public Worker URL in the portfolio's `ask` config. Rebuild. The site sends the question, snapshot version and selected IDs. The Worker retrieves the configured public data, checks scope, reserves visitor and global quota, then sends up to five public excerpts to the provider. No private drafts are needed. The model must return a JSON answer with source IDs and an action of none, focus or compare.
4. To stop access disable the Worker or set its daily limit to zero, then clear the site setting and rebuild. Disable the endpoint during sensitive withdrawals. Old public snapshots, logs held by providers and downloaded copies may outlive a deployment.

Scope checks verify cited IDs, not semantic correctness. This alpha does not offer verified model compatibility, a hard currency cap, or automatic safety classification. Turn off generation if validation fails.


## Budget and offline preflight

Run `node --test tests/evaluation.test.ts` for 60 deterministic synthetic cases (six task families, five development and five held-out IDs per family). These test request formation, candidate ranking and citation boundaries using mock responses. They do not grade natural language answers. Never substitute them for the blind model evaluation.

The serialized source array is limited to 4,096 UTF-8 bytes and five records. The source cap excludes instructions, the question and provider overhead. Output requests use max_tokens of 640 with an explicit effort setting or 400 otherwise. Commit details are selected for attribution questions. Inspect the original evidence for completeness.

Local Studio keeps the last 16 successful or in-flight requests in process memory per provider instance. Keys include snapshot version, source ID list, question and previous question. Errors are evicted. Restart Studio after changing gateway routing or to discard cached replies. No shared response cache is added to the public Worker.

## Alpha 2

The visitor page retains at most three prior questions and cited IDs within the
current scope. Commands /stats, /facts, /compare and /evidence run locally.
The model cannot execute general commands. Check /facts before relying on
an interpretation. See [the failed compact evaluation](batch-evaluation.md).

Optional Studio retrieval settings: EMBED_URL and EMBED_MODEL for an
OpenAI-style embeddings service, RERANK_URL and RERANK_MODEL for an index-based
reranker. Only HTTP loopback bases are accepted. Each sends a question and up
to 12 titles, not the entire index. A loopback proxy could use external providers;
verify its route before enabling. Missing or invalid responses retain the prior
ranking. Neither endpoint is configured by default.

## Check multiple claims

In an AI-enabled preview, choose **Check claims** or type
`/verify Merged? | Released?` in the Ask field. Separate up to six short
questions with a vertical bar. Optional descriptive field names use
`/verify merged=PR #3070 merged? | deployed=Deployed in production?`.
Each named field returns a verdict and its own record IDs. Support and
contradiction both require citations. Unknown can omit them. “Not established”
means the selected evidence is insufficient. It does not prove the opposite.
Record membership and explicit PR numbers are checked. Meaning still requires
human review. Multiple PR numbers trigger a local status comparison. Use
/facts for zero-token lookups.

If the model returns malformed claims or invalid citations, the app discards
the response and lists facts from the records included in that request.
Studio clears the old suggestion and offers no draft action for this result.
No retry or model substitution occurs. Route, version and permission errors
remain errors. The [paired evaluation](paired.md) scores raw verdicts before
these safeguards. Keep [earlier binary results](batch-evaluation.md) separate.

## Self-hosted Node gateway

Set SITE to the HTTPS portfolio base URL including its trailing slash, MODEL_URL
to an HTTPS API base, MODEL to a model ID and DAILY_LIMIT to a positive daily
call count. Supply MODEL_KEY through server environment only. Run
`npm run ask:serve` behind your HTTPS reverse proxy. The listener binds to
127.0.0.1 on ASK_PORT (4288 by default) and serves only /ask. Configure the
public URL separately in the portfolio. No listener is started by a static build.

The site snapshot is fetched for each request. SQLite stores daily reservations
in .atlas/quota.sqlite. A proxy shares the 10-call peer quota across its users.
Forwarded visitor headers are ignored. Use an authenticated proxy and provider
spend controls before exposing this service. Origin checks alone are insufficient.

Set MODEL_PROTOCOL to chat (default) or responses explicitly. Responses sends
store=false and accepts completed message text only. Check gateway retention
independently. Studio Magpie presets explicitly use chat. No automatic retry
or protocol substitution. An agent request uses up to two reservations.
