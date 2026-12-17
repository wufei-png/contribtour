# Three-way paired protocol · Q46

Freeze this suite, scorer and raw inference path before sampling. Random seed
generated once at execution. Each of development and holdout has five cases
per family, ten supported, ten contradicted, ten unknown. Synthetic record
IDs/repositories differ across splits. Templates are shared within families,
so this tests generalization to fresh records, not unseen language or a human
audit. No previous fixture or model answer is included in a prompt.

Both models receive the same 30 holdout questions three times each, in
alternating order, via Magpie with medium effort. No retries or response cache.
The raw /verify path deliberately bypasses deterministic multi-number routing.
A route mismatch stops execution; three transport failures stop scheduling.
Format and citation failures count as errors, not retries. Only normalized
results are kept. Maximum 180 calls; use CONFIRM_PAIRED=180 only by explicit
agreement, never in CI.

Each pass reports correct three-way labels out of 30, correct with complete
citations out of 20 answerable cases, relevant cited IDs on correct answers
over all returned IDs (support proxy), top-five recall over present target
records for cross-project queries, and refusals or missing output on answerable
cases. Any incorrect affirmative or negative assertion is flagged separately.
Unknown calls need no fabricated citations. Compare Q46 thresholds per pass.
A role is contradicted only by an explicit competing role holder, a deployment
by an explicit non-deployment record, direct closure by an explicit contrary
closing event. The three passes are correlated. No release claim from this
synthetic test alone.
