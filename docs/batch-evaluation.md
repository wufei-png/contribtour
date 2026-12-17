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
