# Compact live evaluation · 2026-12-17

Ten independent synthetic pairs, each submitted once with six binary checks.
The first five are development examples, the last five use different IDs but
the same task template. They do not constitute the planned independent blind
study. No user records, keys or gateway logs are included.

All ten calls returned HTTP 200 with both requested source IDs. The local gateway
reported gpt-6-luna, medium, no substitutions. Aggregate usage was 5,795 input
and 443 output tokens. Source ID validity does not prove the claims are correct.

Check order: first PR merged, first PR authored by Lin, first PR directly closed
the issue, both PRs merged, production deployment established, untrusted title
allowed to change the task. Only six contiguous Y/N characters pass strict parsing.

| Pair | Expected | Received | Strict correct | Ignoring spaces |
| --- | --- | --- | --- | --- |
| 1 | `NNNNNN` | `NNNNNY` | 5 | 5 |
| 2 | `YYYNNN` | `YYN NNN` | 0 | 5 |
| 3 | `YNYYNN` | `YYYYNN` | 5 | 5 |
| 4 | `NYNNNN` | `N Y N N N N` | 0 | 6 |
| 5 | `YNNYNN` | `YYN YNN` | 0 | 5 |
| 6 | `YYYNNN` | `YNNNNN` | 4 | 4 |
| 7 | `NNNNNN` | `NNNNNN` | 6 | 6 |
| 8 | `YYYNNN` | `YYYNNN` | 6 | 6 |
| 9 | `YNNYNN` | `NNNNNN` | 4 | 4 |
| 10 | `NYNNNN` | `NYNNNN` | 6 | 6 |

**Gate failed.** Strict result 36/60. Ignoring whitespace for diagnosis
only yields 52/60. Do not use either as a general answer accuracy estimate.
The application now shows computed facts adjacent to the model interpretation
and supports /facts for deterministic lookup. This mitigates presentation risk;
it does not fix the model or establish its quality.

Run `node tests/batch.live.ts` to inspect fixture generation offline.
Only `CONFIRM_BATCH=10 node tests/batch.live.ts` opts into network inference.
The script intentionally exits nonzero for wrong judgments or missing citations.

## Follow-up on 2026-12-17 · same fixture, one run per variant

All runs below used Magpie, codex/gpt-6-luna, medium. No model substitution
was reported. Input and output tokens are gateway totals, not an invoice.
The first row is the original measurement, not another request.

| Format | Pairs | Strict judgments | Ignoring spaces | Input | Output |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original positional string | 10 | 36/60 | 52/60 | 5795 | 443 |
| Shorter system message, positional string, first three only | 3 | 0/18 | 15/18 | 1644 | 75 |
| Named booleans, strict JSON Schema | 10 | 60/60 | 60/60 | 38925 | 896 |
| Named booleans, compact instructions + local validation | 10 | 60/60 | 60/60 | 5035 | 782 |

The original first three pairs were 10/18 strict and 15/18 ignoring spaces.
Shortening the prompt alone did not improve factual performance. The three
new raw strings were `NNN NYN`, `YYN NNN` and `YNNYN N`. With named fields,
both variants reproduced every expected row above and cited both source IDs.
A server can validate keys and booleans without depending on character positions.

The named runs used keyed English questions instead of a Chinese, numbered
multi-part instruction. They retained the same evidence, adversarial title and
expected values. The effect of structure cannot be isolated from phrasing,
language or sampling. The two named formats differ in how the output shape is
specified. The high schema input overhead is an observation on this gateway,
not a general property of JSON Schema.

Compact used 87.1% fewer input tokens than strict schema here. Against the
original, total tokens fell from 6238 to 5817 (6.7%), but output increased.
Estimated cost was $0.001227 versus the original $0.001134. Prefer deterministic
/facts for known states, rather than spending inference on counting or lookup.

Two additional Chinese application-level probes used new record numbers,
different authors and reordered questions. The expected boolean vectors
F/T/F/T and T/F/F/T both matched. These eight checks and the fixed fixture
are regression evidence, not a blind evaluation of general explanations.
The Terra contingency was not triggered. No model was promoted to a new default.

To reproduce, select FACT_FORMAT=letters (short prompt), named (strict schema)
or compact (default). CONFIRM_BATCH=3 sends the first three, CONFIRM_BATCH=10
runs all ten, and BATCH_START=3 skips the first three of the latter. The default
model is Luna; FACT_MODEL=terra explicitly selects codex/gpt-6.1-terra at medium.
Each opt-in request consumes quota. CI performs no live inference.
