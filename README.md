# sbmadhav.com

Personal site of Madhav Srinivasan, served by GitHub Pages at [sbmadhav.com](https://sbmadhav.com). Every page works for two audiences: a grown-up mode for recruiters and engineers, and a kid mode that says the same things in plainer words.

## Pages

| Path | What it is | Source |
|---|---|---|
| `/` | Home: what I do, career journey, projects and writing, ideas, and the games (Brain Lab, Bug Hunt, Design Lab) | `index.html`, `assets/app.js` |
| `/word-chain/` | Promo page for Word Chain, the voice word game in development, with a typed chain to play against Bolt | `word-chain/index.html` |
| `/themes/` | The three themes of the design system (Harbor, Kalvettu, Call Santa) on one live app, with the same markup in each | `themes/index.html` |
| `/design-system/` | Tokens, type, components and guidelines behind every page | the [`design-system`](https://github.com/sbmadhav/design-system) repo, served under this domain |
| `/state-of-voice-agents/` | Report on conversational voice AI in healthcare and banking | the [`state-of-voice-agents`](https://github.com/sbmadhav/state-of-voice-agents) repo, served under this domain |

`404.html` handles every unknown path.

## How it is built

Static HTML, CSS and JavaScript. No framework, no bundler, no `package.json` for the site itself.

- **Design system.** Lives in its own repo, [sbmadhav/design-system](https://github.com/sbmadhav/design-system), published at `/design-system/`. Its `tokens.json` is the source of truth for colors (light "Daybreak" and dark "Deep Space"), type, spacing and radii; its `build.py` generates `tokens.css` (including the `@font-face` rules for the self-hosted fonts in this repo's `assets/fonts/`) and the reference page. Every release is also published at an immutable `/design-system/v/<version>/`, and this site pins one (`DS_VERSION` in `site-build.py`, now 2.1.0): the pages link `/design-system/v/2.1.0/tokens.css`, `components.css` and `header.js`, with Subresource Integrity hashes of byte-for-byte copies vendored in `scripts/design-system/`, and take every color, type style, spacing step and font from them, with no inline copies. `scripts/design-tokens.json` is that release's `tokens.json`.
- **Build and cache stamping.** Git holds unstamped source. `python3 site-build.py --out _site` copies the publishable files into `_site/` and stamps the copies: `?v=<hash>` on the shared scripts in every page, and a cache `VERSION` in `sw.js`. CI runs it and publishes `_site/`, so version numbers never appear in diffs.
- **Offline.** `sw.js` precaches the site so repeat visits load instantly and work offline; `manifest.webmanifest` makes it installable.
- **Content-Security-Policy.** The build also writes a `<meta http-equiv="Content-Security-Policy">` (and `<meta name="referrer">`) into every published page, with the sha256 of each inline script, so never hand-write either tag or a hash. The policy is `CSP` in `site-build.py`: this origin plus GoatCounter's beacon host. A new origin, frame or worker needs a change there, and the build fails on inline event handlers (`onclick="..."`) and `javascript:` URLs. `e2e/tests/csp.spec.ts` fails on any violation; run it against a build (`python3 site-build.py --out _site && node e2e/local-server.mjs 8123 _site`).
- **Shared header.** The header is the design system's (`md-header`: Bolt and the name linking home, the page's section links, Explore, the sun/moon theme button, the Music pill and the kid mode switch). `scripts/design-system/` holds the pinned release's `header.html`, `music.html` and `compose.py`; each page keeps its own parts between `<!-- slot:... -->` markers, and the rest is composed in and committed, so the header shows without JavaScript and on a plain branch deploy. `site-build.py` fails when a page's header is out of step with the pinned partial; `python3 site-build.py --compose` re-renders it. The theme button is run by the pinned `header.js` (the home page's Bolt reacts through its `sitetheme` event).
- **Shared chrome.** Every page loads `assets/explore.js` (the site-wide Explore menu; pages are listed in `PAGES` at its top) and `assets/analytics.js` (GoatCounter, cookieless, loaded after the page is idle). GoatCounter's `count.js` is vendored as `assets/count.js`, so no third-party script runs on the site; its header names the upstream commit and sha384, which `site-build.py` checks. To update it, replace the body and the header together.
- **Other repos under this domain.** `/state-of-voice-agents/` and `/design-system/` are GitHub project Pages from their own repos. They load the shared files above by absolute URL, and the service worker leaves the report's path to the network. Learn Vedic Math used to live at `/vedic-math/`; it moved to its own site, https://learnvedicmath.com/. The old address is retired: the 404 page there says the app moved and links to the new site, and the Explore menu and the home page link to it too.

Repo-only files (this README, `CLAUDE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE`, `LICENSE-CONTENT.md`, build scripts, `scripts/`, `e2e/`) are kept out of the published site by `exclude` in `_config.yml`, the one list both `site-build.py` and Jekyll read. Paths starting with `.` or `_` are always left out.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. The source is unstamped and the service worker only registers over https, so a plain local server always shows your latest edits. To see what visitors get, run `python3 site-build.py` and serve `_site/` instead. Pages use absolute paths (`/assets/...`, `/design-system/...`), so serve from the repo root. For styles, clone the design-system repo next to this one and link it in once: `ln -s ../design-system design-system`. To try `/vedic-math/` locally, do the same with `sbmadhav/vedic-math`: `ln -s ../vedic-math vedic-math`. Git ignores both links.

## Checks

| Check | Command |
|---|---|
| The site builds, and the source has no cache stamps | `python3 site-build.py --out _site` |
| The pages define none of the design-system tokens themselves, and the pins agree | `python3 scripts/check-tokens.py` (`--upstream` also compares the vendored files with the published release; `--latest` reports a newer one) |
| The shared header matches the pinned design system | part of `site-build.py`; `python3 site-build.py --compose` fixes it |

A pre-commit hook in `.githooks/` runs both (well under a second). Enable it once per clone:

```sh
git config core.hooksPath .githooks
```

CI (`.github/workflows/site.yml`) runs the same checks on every push and pull request to `master`, plus a check that `_site/` is stamped and holds no repo-only files.

## Deploy

On a push to `master`, CI builds `_site/` and its `deploy` job publishes it to GitHub Pages. That needs two settings: **Settings > Pages > Source** set to "GitHub Actions", and the repository variable `PAGES_VIA_ACTIONS` set to `true` (Settings > Secrets and variables > Actions > Variables). Without them Pages deploys the `master` branch with Jekyll, which publishes the unstamped source: the site still works, but browsers are not told when scripts change and the service worker runs in its no-cache `'dev'` mode.

## How it is maintained

Most changes are made with AI coding agents working from `CLAUDE.md`, the project rules file, and the design system README. The token check, the hook and CI are there so those rules are enforced by tools rather than by memory.

`master` is protected: every change from someone else arrives as a pull request, needs the owner's review and passing checks, and nothing merges without approval. `scripts/secure-repos.sh` applies the same protection and security settings to all four repos behind sbmadhav.com (run it after `gh auth login`; `--dry-run` shows what it would change).

## Contributing

Bug fixes and accessibility improvements are welcome. The home page copy is personal and not open to edits. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to propose a change, and [SECURITY.md](SECURITY.md) to report a security problem privately.

## License

The code in this repo is released under the [MIT License](LICENSE). The profile text is licensed under CC BY 4.0. Photos, and Madhav's name and likeness, are not licensed. Details are in [LICENSE-CONTENT.md](LICENSE-CONTENT.md).

The self-hosted fonts in `assets/fonts/` (Fredoka, Nunito Sans, Space Grotesk, JetBrains Mono) are not covered by either; they keep their own license, the SIL Open Font License 1.1.

## Thank you, Claude

Built with Claude: much of this site was designed and written together with Claude, Anthropic's AI assistant, through Claude Code. Thank you, Claude.
