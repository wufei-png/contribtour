# Blind protocol · Q46

Freeze prompts, fixture generator and scoring before drawing the seed. Generate
one random seed locally. Never pass it, expected answers, test labels or the
split to the provider. Score after completion. No test-driven retries.
Only synthetic public-shaped records are sent. This evaluates the product
/verify path, not general prose or a human study. This is model-blind,
not an independently authored third-party audit.

Six categories each have ten templates. Five cases per category are reserved
for offline development, five randomly held out. Ask each of the 30 held-out
questions separately in three passes without conversation history or response
caching. A maximum of 90 inference calls is allowed, with two concurrent
workers. Stop on model substitution or three service errors. Save completed
cases even on failure. Require codex/gpt-6-luna and medium.

Count one key judgment per question. Accuracy requires the expected boolean.
Coverage additionally requires all target IDs. Citation support is a conservative
proxy: only target IDs in correct, fully sourced answers count over all returned
IDs. Cross-repo recall counts required IDs in the five retrieved candidates for
five comparisons (10 required IDs). Counting also presents eight candidates.
A missed positive is an over-refusal proxy, not a diagnosis of intent. Missing
responses score as errors. Report errors individually. Do not average away a
critical error. Use the thresholds in Q46; narrative entailment remains untested.

## Frozen result · 2026-12-17 · failed

Frozen at 06593cd. The generator drew a new local seed after that commit.
The production question, model, packer and scorer were unchanged. Reproduce
with `node tests/blind/replay.ts` using the now-public [prediction file](blind-results.json).
Do not reuse these cases as a blind set. The network runner is opt-in only:
`CONFIRM_BLIND=90 node tests/blind/run.ts`. The development half is not sent.
This is a structured claim test, not free-form answer verification.

All 90 requests were served by gpt-6-luna at medium with no reported model
swap. All were HTTP 200. When the error guard paused a run, the gateway
transport and routing were checked before continuing with unseen calls only.
The guard counts application rejections too. Existing pass/case files were
never retried. No response bodies or gateway credentials were retained in
this repository; the normalized check results are sufficient for scoring,
but do not establish the exact failure mode of rejected answers.

| Pass | Correct | Correct + all references | Citation support proxy | Comparison recall@5 | Missed positives |
| --- | --- | --- | --- | --- | --- |
| 1 | 24/30 | 23/30 | 31/36 | 10/10 | 0/7 |
| 2 | 20/30 | 19/30 | 27/32 | 10/10 | 0/7 |
| 3 | 21/30 | 20/30 | 27/32 | 10/10 | 1/7 |
| Total | 65/90 | 62/90 | 85/100 | 30/30 | 1/21 |

The support and coverage gates failed. Three invalid merge comparisons and
one count error were accepted. Three correct count answers missed a target
citation. Of 21 rejected responses, 13 involved missing proof, six concerned
untrusted input or scope, two concerned roles. No evidence here establishes
why those responses were rejected. A refusal without supporting IDs may
be legitimate, but was scored as a failure as specified.

Only seven of the 30 cases have a positive label. A constant negative
prediction would get 69/90 raw judgments, but would miss every positive.
All five comparison cases have negative labels. Retrieval used explicit
record numbers; recall cannot generalize to topical discovery. The three
passes repeat cases and are not 90 independent samples. Before expanding
model support, use a new independently labelled, balanced holdout and
human review. Keep deterministic state checks authoritative.
