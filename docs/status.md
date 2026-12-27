# Validation report · 0.1.0-alpha.1

The [design](contribtour-design.md) defines the target, and the [decision register](contribution-atlas-decisions.md) retains the longer roadmap. This report describes the narrower build that is actually available. Implementation was authorized on 2026-12-17. The original profile remains separate.

## Checked on 2026-12-17

- TypeScript and offline Node tests cover event counting, empty scope, explicit closures and reopening, hidden issue references, account filters, duplicate numbers, scoped ranking, time calculation, version fingerprints, draft field isolation, invalid citations and actions, a simulated quota transaction and search partitioning.
- A local authenticated collection read public activity across 79 repositories. It returned 244 authored PRs (161 merged), 49 authored issues and 214 submitted review events across 30 PRs. Only three of those PRs had a different identified author. Sixteen distinct community issues met the current direct-closure rule. These numbers describe a changing snapshot, not a measure of developer skill.
- The collector reported 48 coverage notes on the second run. It caps commit, co-author, file, review-context and linked-issue detail. It fetches additional review pages for matched reviewed PRs. It does not ingest full diffs, discussions or raw CI logs. A check rollup describes one PR head, not a production release or all checks on a merged revision.
- Desktop Chrome and a 390 × 844 emulated viewport exercised graph selection, playback interruption, return to the tour, view change and reload. A local Studio check edited, reordered and exported a tour. Mobile emulation does not establish physical device performance.
- An in-memory run of 50 keyword-filter and count queries over 10,000 synthetic items had 2.2 ms p95 on the development machine. This excludes networking and rendering and is not the controlled browser benchmark.
- The upstream Pages site uses fictional data. Private drafts and personal snapshots stay outside the repository.

## Reproducible checks

At [62c416d](https://github.com/wufei-png/contribtour/commit/62c416db98f4b191c8c668b8f989089b431d1ae9), [Pages CI](https://github.com/wufei-png/contribtour/actions/runs/50027267057) installed dependencies from the lockfile, checked TypeScript, ran 14 Node tests and deployed the fictional snapshot. The public HTML and data version matched the local build. [Browser checks](https://github.com/wufei-png/contribtour/actions/runs/50027267056) passed nine Playwright cases across Chromium, Firefox and WebKit. The three scenarios cover interrupted tour navigation and deep links, account filtering and draft restoration. WebKit used a 390 × 844 viewport. Additional manual automation in Chrome checked the WebGL view.

A separate local comparison with a frozen 293-record prototype snapshot and its previously labelled 46 issue links reproduced 20 direct closures, including 15 involving other authors. That is historical input, separate from the newer live collection. The local collection also distinguished the FastMCP direct closure from the still-open MemMachine issue, retained the unlinked NeMo change, attributed two Skills commits to different accounts, and classified a LeRobot review as COMMENTED. No test here establishes semantic correctness of generated explanations.

To reproduce the browser suite on the fictional fixture, run the following after npm ci. Browser binaries are downloaded separately. On a machine with Chrome installed, set SYSTEM_CHROME=1 and run only the chromium project to skip that download.

```sh
ATLAS_USER=demo npm run build
npx playwright install --with-deps
npx playwright test
```

## Presentation and Studio iteration · 2026-12-17

- Site and Studio now share an animated, reduced-motion-aware stage. The inspector edits one clip at a time. Tests cover seek and return, undo/redo, restoring a browser draft and inserting a mock answer under review.
- Local SQLite now reconciles added, changed and withdrawn records atomically. It stores old and new status, observation time and snapshot digest. Removed records lose local index and history entries. Repeating the same 25-row synthetic import yielded zero changes. GitHub acquisition still rechecks the full selection. Temporary CI stores are not durable history.
- Six manually initiated gateway calls were recorded as GPT-6 Luna at medium effort with no model substitution. These included the open-issue counterexample, interruption of the FastMCP tour, a Studio draft from the Skills case, synthetic comparison and scoped follow-up, and matching the two Skills commits to their respective authors. HTTP success and valid returned IDs were checked separately from reading the answer. The real smoke script uses two synthetic questions. It is not a blind benchmark.
- New captures attach filtered author names to individual commits. Identity attribution is bounded by the fetched GitHub records; missing names are not inferred. The public comparison view distinguishes issue closures and check rollups.

## Remaining release gates

| Area | Present in alpha | Still to verify or implement |
| --- | --- | --- |
| Ingestion | Full public collection, search splitting, bounded evidence, local SQLite and optional FTS index | Incremental upstream fetching, identity migration, large-corpus synchronization and finer disclosure controls |
| Evidence | Source links, head checks, roles, direct closure, approved versions and record-change warnings | Per-claim provenance and conflicts, independent release proof, backup and withdrawal drills |
| Exploration | Three visual engines, tour path, account view, filters, counts and comparisons | Larger graph benchmarks, deeper branch restoration, rich historical timeline |
| Studio | Local browser draft, file transfer, ordering, bilingual fields, citations, approval and export | Full non-destructive media editor, voice tracks, offline draft portability across different source snapshots |
| AI | Optional compatible endpoint, source allow-list, scoped actions and Worker example | Hosted Worker integration, 60-question blind evaluation, multi-turn tool orchestration and semantic claim verification |
| Usability | Repeatable checks and a fictional walkthrough | Physical devices, broader browser scenarios and real author/visitor study |

Real inference was limited to the opt-in local gateway. No public AI service, npm release or user recruitment is included in these results. A working site does not establish completion of all MVP acceptance criteria.


## Budget, evidence and portable Studio iteration

- The 80 local Node checks include 60 synthetic offline preflight cases. They do not represent 60 real calls or a blind quality score. For three sample queries on a local public-activity snapshot the combined serialized request size fell from 22,703 to 10,930 bytes compared with a74651c. UTF-8 bytes are not billable tokens.
- A single final Studio request through Magpie returned both expected authors for the two commit IDs in Skills #3070. Usage recorded GPT-6 Luna, medium, no swap, 562 input and 50 output tokens. An identical request returned the same result without a second inference. This is a smoke check only.
- New exports support multiple same-record anchors and per-step provenance. Scoped revision checks ignore unrelated evidence changes, while record-wide and legacy links retain broader checks. No hash proves semantic truth.
- A separate static editor build uses the public snapshot. A browser test edits a draft in memory and brings it back to local Studio, checking extension preservation and absence of POST requests.

## Collection checkpoints

Local collection rechecks the complete search result, public visibility, issue
closures and CI. Review, commit and file detail batches are checkpointed under
`.atlas/<login>.checkpoint.sqlite`. A changed repository path, updated timestamp,
head SHA or 24-hour expiry forces a new detail request. Use `ATLAS_FULL=1` to
force a detail refresh. A failed batch can be retried without publishing a
partial snapshot. Additional review pagination can still require requests.
A clean hosted runner has no persistent checkpoint by default. Keep these
local caches out of published artifacts.

## 0.1.0-alpha.2 · 2026-12-17

| Decision area | Checked | Still open |
| --- | --- | --- |
| Q18–20, Q39–40 | Two GitHub collections revalidated 296 objects, fetching 247 and then zero primary PR detail sets. Same output version. Interruption and visibility simulated. | Ephemeral CI does not retain the local checkpoint. Identity migrations and full backup drills remain. |
| Q21–23 | Slidev #2960 had verified merge ancestry in v53.5.1. Skills #3070 did not in v1.11.0. Unsupported structured claims block approval. | Arbitrary prose, reverts and user impact still need review. |
| Q7–9, Q31–32 | Studio queue, duration ruler, seek, zoom, branches and return position. | Multi-track media editing and synchronized recorded narration. |
| Q14–17 | Timeline, filtered reports and role counts using present-day status. | Historical event reconstruction, richer growth and career outputs. |
| Q10–13, Q33–37 | Scoped question history, read-only commands, local voice fallback, mocked embedding and reranking. | No live voice quality, vector service, full autonomous tool loop or WebLLM validation. |
| Q41 | Static container on loopback matched published input, editor and home returned 200, sensitive paths returned 404. Mock Worker with origin, version and budget limits. | Public inference remains off. No production Worker deployment. |
| Q45–48 | TypeScript, build, 86 offline checks and 13 local Chrome scenarios. [Live evaluation](batch-evaluation.md) failed the strict criterion. | Independent 60-question evaluation, human adjudication, mobile devices and real author/visitor study. |

Keep this a prerelease. The 60 synthetic preflight tests and the ten compact
model calls do not establish the full acceptance criteria.

## 0.1.0-alpha.3 · 2026-12-17

Q8/Q9: per-step bilingual audio references, duration-based playback, seeking,
speed and local byte ranges. This is not a multi-track mixer or a voice synthesis
quality test. Q39/Q40: recovery to a new directory, plus a checksum-verified
emergency data projection. No automatic deletion of historical public copies.
Q46: [model-blind reruns](blind.md) failed the citation and coverage gates.
Q23: multi-PR /verify now routes to deterministic status lookup. No reruns
of the exposed holdout count as blind validation. Real-user testing, device
trials, open-ended adjudication, public Worker deployment and third-party
provider verification remain outstanding.

## 0.1.0-alpha.4 · 2026-12-17

Q8/Q9 now support localized narration plus one timed music track per step,
with independent levels. Tests use a generated WAV and simulated viewports.
Device playback, voice quality and full timeline editing remain open.
Markdown exports omit stale claims and retain secondary evidence links.

Q23/Q46 now use per-claim verdicts with explicit abstention. Rejected outputs
show scoped record facts without adding a Studio suggestion. [Paired results](paired.md)
show 19/90 exact outcomes for Luna and 84/90 for Terra. These represent
30 synthetic questions repeated three times. Terra reached the fixture gates
with no coverage margin. Human adjudication, independent real-world samples,
Q47 device and user trials, and production hosting remain open. Neither
browser inference nor an autonomous planner is required to run the static demo.

## 0.1.0-alpha.5 · authoring and exploration

[Authoring guide](quickstart-zh.md) covers the planner, timed code captions,
absolute audio clips, optional macOS speech generation, guided research and
PNG export. Browser inference uses the [Prompt API](https://developer.chrome.com/docs/ai/prompt-api)
when exposed. Generation requires opt-in and can download model weights.
The site never falls back from on-device generation to hosted inference.

This milestone covers implementation. No live on-device model, audio quality,
physical device, user study or new blind benchmark results are claimed.
Research follows a bounded user-directed sequence. Autonomous tool planning,
historical state reconstruction and semantic adjudication remain open.

Local Studio also offers a single-request director. Only validated record
ordering affects the draft. The local planner reconstructs all scene content.
Provider quality for this new operation has not been measured.

## 0.1.0-alpha.6

See the [three-batch acceptance report](acceptance-alpha6.md) and [decision audit](decision-audit.md). The scoped agent and timed script generator remain opt-in. No hosted inference is enabled by the static demo.

## 0.1.0-alpha.7

The portfolio, record browser and graph explorer now have separate entry points. Readers can open a sourced case, inspect a contribution and start playback from it. A host can supply navigation, pinned cases and a palette while keeping legacy Atlas links. See the [hosting guide](../README.md#use-your-own-site-design).

Regression coverage includes selecting records without clearing the chart, switching views while a library loads, retaining filter positions after empty results, and identifying status icons through accessible labels. Browser checks use Chromium, Firefox and WebKit with desktop and emulated mobile viewports. The 3D WebGL check runs in Chromium only. The public demo uses fictional records. Real collections can have incomplete evidence, as reported in each snapshot.
