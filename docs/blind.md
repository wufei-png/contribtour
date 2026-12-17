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
