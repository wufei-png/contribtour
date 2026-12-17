# Optional read-only Ask

The default is off. Public callers can consume your quota. A CORS origin check is not authentication. Use an independent service identity with a provider-side spend limit and platform rate controls. Never expose your personal Magpie gateway or sign-ins.

1. Review `apps/ask/worker.ts`, its SQLite Durable Object and `wrangler.toml`. Use a separate Worker name per deployment. Configure SITE as the exact HTTPS portfolio directory with trailing slash. MODEL_URL is an HTTPS OpenAI-compatible API base including /v1. Choose MODEL and a positive integer DAILY_LIMIT for requests per UTC day. Set MODEL_KEY with Wrangler's secret manager, never as a Pages variable or in a committed file.
2. Test locally using a mock endpoint before deployment. With an authorized Cloudflare account and Wrangler installed, use `wrangler secret put MODEL_KEY` and `wrangler deploy` from apps/ask. Account plans, network routing and upstream inference can incur charges. This repository does not run those commands.
3. Set only the public Worker URL in the portfolio's `ask` config. Rebuild. The site sends the question, snapshot version and selected IDs. The Worker retrieves the configured public data, checks scope, reserves visitor and global quota, then sends up to eight public excerpts to the provider. No private drafts are needed. The model must return a JSON answer with source IDs and an action of none, focus or compare.
4. To stop access disable the Worker or set its daily limit to zero, then clear the site setting and rebuild. Disable the endpoint during sensitive withdrawals. Old public snapshots, logs held by providers and downloaded copies may outlive a deployment.

Scope checks verify cited IDs, not semantic correctness. This alpha does not offer verified model compatibility, a hard currency cap, or automatic safety classification. Turn off generation if validation fails.
