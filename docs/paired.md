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

## Results · 2026-12-17

The [protocol freeze](https://github.com/wufei-png/contribtour/commit/7dd751b)
preceded sampling. The evaluator, inference path and packer were unchanged
at execution. The seed is now public. Reproduce without inference:

```sh
node tests/paired/audit.ts docs/paired-results.json
node tests/paired/score.ts docs/paired-results.json
```

The additional audit independently recomputes the template labels from
the actual visible fields, checks trial uniqueness and verifies the retrieved
record IDs. This catches fixture errors but does not provide human adjudication.

| Model / pass | Correct | Complete | Citation support proxy | Recall@5 | Missed answerable | Wrong assertion |
| --- | --- | --- | --- | --- | --- | --- |
| Luna 1 | 6/30 | 5/20 | 5/5 | 9/9 | 15/20 | 0 |
| Luna 2 | 6/30 | 4/20 | 5/5 | 9/9 | 16/20 | 0 |
| Luna 3 | 7/30 | 5/20 | 6/7 | 9/9 | 15/20 | 1 |
| Terra 1 | 28/30 | 18/20 | 30/30 | 9/9 | 2/20 | 0 |
| Terra 2 | 28/30 | 18/20 | 28/28 | 9/9 | 2/20 | 0 |
| Terra 3 | 28/30 | 18/20 | 27/27 | 9/9 | 2/20 | 0 |

Luna: 19 correct, 70 citation rejections, one accepted role error. Terra:
84 correct and six citation rejections, all in count or comparison. No
accepted wrong labels for Terra. Unlike Luna, Terra met the four numerical
thresholds on this suite, with no margin on coverage or missed-answer rate.
This is not a direct accuracy comparison with the previous binary test.
Never measure reliability just on accepted answers. The validation error
category does not distinguish invented IDs from missing or incomplete IDs.
ID-based support cannot prove semantic entailment.

Magpie reported 90 successful responses per model, medium effort, no model
swaps, plus two HTTP 429 entries without a served model. No application-level
retries. Gateway field totals follow. These are not billing receipts.

| Model | Input | Cache read | Output | Estimated USD |
| --- | ---: | ---: | ---: | ---: |
| GPT-6 Luna | 14564 | 328108 | 2002 | 0.005738 |
| GPT-6.1 Terra | 14174 | 384928 | 2182 | 0.044316 |

For verification, prefer local calculations, then explicitly configured Terra
if inference is needed. Never change the user's paid route automatically.
Repeat with independent scenarios before making broader quality claims.
