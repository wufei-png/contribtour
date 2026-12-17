# Validation report · 0.1.0-alpha.1

The [design](contribtour-design.md) defines the target, and the [decision register](contribution-atlas-decisions.md) retains the longer roadmap. This report describes the narrower build that is actually available. Implementation was authorized on 2026-12-17. The original profile remains separate.

## Checked on 2026-12-17

- TypeScript and offline Node tests cover event counting, empty scope, explicit closures and reopening, hidden issue references, account filters, duplicate numbers, scoped ranking, time calculation, version fingerprints, draft field isolation, invalid citations and actions, a simulated quota transaction and search partitioning.
- A local authenticated collection read public activity across 79 repositories. It returned 244 authored PRs (161 merged), 49 authored issues and 214 submitted review events across 30 PRs. Only three of those PRs had a different identified author. Sixteen distinct community issues met the current direct-closure rule. These numbers describe a changing snapshot, not a measure of developer skill.
- The collector reported 48 coverage notes on the second run. It caps commit, co-author, file, review-context and linked-issue detail. It fetches additional review pages for matched reviewed PRs. It does not ingest full diffs, discussions or raw CI logs. A check rollup describes one PR head, not a production release or all checks on a merged revision.
- Desktop Chrome and a 390 × 844 emulated viewport exercised graph selection, playback interruption, return to the tour, view change and reload. A local Studio check edited, reordered and exported a tour. Mobile emulation does not establish physical device performance.
- An in-memory run of 50 keyword-filter and count queries over 10,000 synthetic items had 2.2 ms p95 on the development machine. This excludes networking and rendering and is not the controlled browser benchmark.
- The upstream Pages site uses fictional data. Private drafts and personal snapshots stay outside the repository.

## Remaining release gates

| Area | Present in alpha | Still to verify or implement |
| --- | --- | --- |
| Ingestion | Full public collection, search splitting, bounded evidence, local SQLite and optional FTS index | Durable incremental replay, identity migration, large-corpus synchronization and finer disclosure controls |
| Evidence | Source links, head checks, roles, direct closure, approved versions and record-change warnings | Per-claim provenance and conflicts, independent release proof, backup and withdrawal drills |
| Exploration | Three visual engines, tour path, account view, filters, counts and comparisons | Larger graph benchmarks, deeper branch restoration, rich historical timeline |
| Studio | Local browser draft, file transfer, ordering, bilingual fields, citations, approval and export | Full non-destructive media editor, voice tracks, standalone browser authoring |
| AI | Optional compatible endpoint, source allow-list, scoped actions and Worker example | Real inference, hosted Worker integration, 60-question blind evaluation, multi-turn tool orchestration and semantic claim verification |
| Usability | Repeatable checks and a fictional walkthrough | Physical devices, cross-browser matrix and real author/visitor study |

No paid inference, public AI service, npm release or user recruitment is included in these results. A working site does not establish completion of all MVP acceptance criteria.
