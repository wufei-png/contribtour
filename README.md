# ContribTour

**Explore the work. Follow the evidence.** Build a portfolio from the pull requests, issues and reviews you contribute to other GitHub repositories. Walk a reader from a problem to the people involved, the changes, and the recorded outcome.

[Real portfolio](https://wufei-png.github.io/wufei-png/contributions/) · [Play the fictional demo](https://wufei-png.github.io/contribtour/#lang=en&view=path&tour=pr101&version=1&step=problem) · [中文演示](https://wufei-png.github.io/contribtour/#lang=zh) · [Create from template](https://github.com/wufei-png/contribtour/generate) · [中文指南](docs/quickstart-zh.md) · [Validation and limits](docs/status.md)

**0.1.0-alpha.6.** The live demo uses fictional examples. The site runs without a model, account system or hosted database. No hosted AI is enabled in this repository.

## Make a portfolio

1. Create a repository from this template. Edit `content/config.json` before publishing. Set `user` to your GitHub login. In Actions, `auto` uses the repository owner except in the upstream demo. For an organization, choose a specific user. Local `auto` builds use the demo unless you set `ATLAS_USER`.
2. Review the scope. Public names in the People view are on by default. Disable aggregation with `network: false`, filter accounts with `excludedAccounts`, or use `repos` as an exact array of allowed owner/repo names. The original attribution on individual records can remain public. Inspect all source links and text before publishing.
3. Enable **Settings → Pages → GitHub Actions**, allow Actions and run **ContribTour Pages**. It also runs on pushes to main and every six hours. Check the displayed snapshot time. Scheduling can be delayed or disabled for inactive public repositories. Rerun manually after correcting failed or incomplete data.
4. Only the static `apps/site/dist` directory is deployed. The job does not commit your snapshot or use any model. The generated repository has its own code history. Review upstream changes and back up content before upgrades.

## Use your own site design

Publish the visitor build at its own URL and link to it from your site. It loads its snapshot and chart libraries from that directory. The fictional demo links to an example portfolio. A real deployment uses the configured account and includes a ContribTour credit.

For a custom palette, add a stylesheet after the visitor CSS and override the properties in [theme.css](packages/player/theme.css). Use resolved hex colors for the canvas palette. The visitor styles include document-wide rules for headings, buttons and layout. Use a separate page or an iframe to isolate them from a host application. An iframe needs fullscreen permission for the fullscreen control.

## Edit in a browser

[Open portable Studio](https://wufei-png.github.io/contribtour/studio/) or follow **Studio** on your own site. It loads that portfolio’s public records. You can import an existing single-tour draft, edit, preview and download without installing software. Changes stay in memory until download. There is no server-side save, automatic publication or model connection in this mode. Import drafts only on a site you trust. Private extension fields are preserved in a draft; reviewed exports use a separate allow-list.

## Local setup

Use Node.js 24.15+ and npm. A real collection uses the authenticated GitHub CLI (`gh`), or a GitHub Actions token. Keep credentials out of site files.

```sh
npm ci --ignore-scripts
npm run check
npm test
npm run build
npm run studio
```

Open [Studio](http://127.0.0.1:4218/) or [the local portfolio](http://127.0.0.1:4218/preview/). For live public data, set your login in the config and rebuild. A one-off local snapshot can also stay outside the deployable directory:

```sh
ATLAS_USER=YOUR_LOGIN ATLAS_OUTPUT=.atlas/profile.json npm run collect
ATLAS_SNAPSHOT=.atlas/profile.json npm run studio
```

This last example uses a POSIX shell. On Windows, set the same environment variables in PowerShell. Build the site at least once before starting Studio.

## Explore a portfolio

Start with the featured case and read its chapters, or play the portfolio for an overview. Search [All records](https://wufei-png.github.io/contribtour/#view=records) by number, title or repository. [Explore](https://wufei-png.github.io/contribtour/#view=explore) ranks repositories in the current selection. Open [Evidence map](https://wufei-png.github.io/contribtour/#lang=en&view=focus) to inspect one contribution. Pick a node to see its source, then switch to Network, 3D, Sunburst or People for the wider context. The selected graph shows a subset of the captured evidence. Use Evidence for the full recorded list. The overview links to the recorded issue and pull request when sources are available. The optional Studio link is in the footer.

Network and 3D limit the number of nodes to keep labels readable. The 3D view starts still. Drag to orbit or use Rotate. Sunburst counts every record in the current scope. The inner ring ranks repositories, with those below the top ten grouped as Other. Select any repository in the ranked list to see its contribution types and individual records. The outer ring shows status, grouping records by status within each segment above 36 records. People shows up to six accounts and eight linked records, with a grouped list on narrow screens.

## Present a tour

Hover over an icon or focus it with Tab for its name and available shortcut. Use **Present** to hide portfolio navigation and bring the current evidence into focus. The stage shows the current source, record state, step clock and elapsed time across the tour. Use the chapter seek bar, speed control or named chapter strip. In fullscreen, the controls stay with the scene. With focus outside form controls, Space toggles playback, left/right move between steps and Escape closes the evidence panel or leaves presentation mode. Switching browser tabs pauses playback. Reduced motion keeps the static cues and timing controls.

## Write and share a tour

Search by repository, title or #number. Add a case or a single step, adjust bilingual narration, duration, scene and source in the inspector, and preview the same stage visitors see. Drag a clip or use the arrows to reorder. Outside text fields, use Ctrl/⌘+Z to undo and Ctrl/⌘+Shift+Z to redo. Undo and redo keep up to 60 edits in memory. All edits clear approval. Local Studio saves the latest working draft for the selected user. **Save draft** exports a separate backup that can preserve extension fields. Keep private drafts out of Git.

Review the text and links, then export the approved tours. Inspect the downloaded JSON, replace `content/tours.json` with it and rebuild. Keep the same account configuration when editing and publishing. Increase the version when editing a prior tour. A change to the associated record flags reviewed steps for another look. Share a particular version and step with **Share**. Markdown export is available from **↓ MD**.

The default automated cards are derived from source metadata. They aren't independent verification of engineering impact. Topic names are rule-based suggestions.

## Optional AI

Studio can call an explicitly configured OpenAI-compatible Chat Completions endpoint using server-side `MODEL_URL` (including the API prefix), `MODEL` and optional `MODEL_KEY`. This can include an existing Magpie, Ollama or LM Studio endpoint. A loopback gateway may still route requests to cloud providers. Verify routing and cost first. No inference occurs until you ask.

For the opt-in local GPT-6 Luna preset, run `npm run studio:magpie` instead of `npm run studio`. It requires a running loopback Magpie gateway and checks that `codex/gpt-6-luna` advertises medium reasoning. For an explicit GPT-6.1 Terra medium session use `npm run studio:terra`. See [paired verification results and costs](docs/paired.md). Neither preset switches models automatically. Both Studio and its local site preview can ask questions. The public demo remains disconnected. [Configuration and live verification](docs/ask.md).

For a public read-only endpoint see [Ask setup](docs/ask.md). Keep personal gateways private.

## Project

[Design](docs/contribtour-design.md) · [Decision history](docs/contribution-atlas-decisions.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Original software is licensed under [Apache-2.0](LICENSE). The [vendored libraries](apps/site/public/vendor) have their own notices. The license does not cover users' portfolios, third-party GitHub content or model weights.

## Static container

Build and review your public snapshot with `npm run build`, then run
`docker build -t contribtour:local .` and
`docker run --rm -p 127.0.0.1:4268:8080 contribtour:local`.
Open http://127.0.0.1:4268/ or /studio/. The container serves only
apps/site/dist, without local drafts, SQLite, inference credentials or a model server.
Rebuild it after updating the data or withdrawing content.

## Recorded narration and recovery

Put approved audio under `content/audio/`. Use a filename such as `intro-en.wav`
in Studio, one per language per step (mp3, wav, ogg, m4a). Only referenced
tracks are copied into the build. Each step can also mix a background track with its own start time and separate music and narration levels. The step duration controls the cut. A missing
language or unavailable voice leaves the text controls usable. Never commit
private recordings to a public template.

Back up the public source configuration and approved tours outside the
repository with `npm run recovery -- backup /path/to/new-backup.json`.
Use `npm run recovery -- restore /path/to/new-backup.json /path/to/new-directory`.
Review differences before copying files, especially exclusions. Export browser
drafts separately and back up audio separately. The checksum detects accidental
changes; it is not authentication or encryption.

If collection is unavailable, edit withdraw in the current config, then use
`npm run recovery -- withdraw /trusted/public/data.json /new/restricted.json`.
Use only your own previously published snapshot. This creates a restricted
candidate with no authored tours, Ask or collaboration network. Check it before
replacing data.json in a clean static build. Remove old audio and other assets
separately. Stop serving sensitive content immediately when appropriate.
Normal builds collect again and do not automatically use this recovery file.

See [the independent structured evaluation](docs/blind.md) before enabling AI.
Use /facts or /stats for state and counts. Multi-PR /verify with explicit
numbers now returns recorded states without model inference. This safeguard
does not turn the original model score into a pass.
