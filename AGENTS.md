# Repository Guidelines

## Project Overview

Personal academic site for `https://goreil.github.io`: publications, talks, CV-driven content and hosted interactive articles. Built with Jekyll 3.10 (Academic Pages derivative) from `site/` into `_site/`, deployed by GitHub Pages.

The one hosted article is `site/blog/reverse-bleichenbacher/`: a static, dependency-free explorable explanation of the Reverse-Bleichenbacher RSA padding-oracle attack (13 widgets doing real modular arithmetic on toy moduli).

## Architecture & Data Flow

```
../reversebleichenbacher.com ──scripts/import_post──▶ site/blog/<slug>/   (committed)
../<talk>/slides             ──scripts/import_talk──▶ site/talks/<slug>/  (committed)
blog_and_cv/ (private submodule, LaTeX CV) ──scripts/import_cv──▶ site/_data/cv.json, site/files/cv.pdf (gitignored)
site/ ──jekyll build──▶ _site/ ──GitHub Actions──▶ Pages
```

- **Imported artifacts are not the source of truth.** `site/blog/reverse-bleichenbacher/` is a copy of the sibling repo `../reversebleichenbacher.com`. `import_post` uses `rsync --delete-excluded`: a re-import overwrites `index.html` and deletes anything not on its allow-list. Make article changes upstream, then re-import. The same applies to `site/talks/<slug>/`.
- `import_post` transforms `index.html`: strips HTML comments, rewrites `href="rb_eprint.pdf"` to `../../files/papers/reverse-bleichenbacher.pdf`, injects a home-link byline after `<header class="hero">` (aborts if that exact tag is missing), and aborts on relative links to file types it will not copy.
- Copied file types: `*.css *.js *.woff2 *.png *.jpg *.jpeg *.webp *.svg *.gif *.mp4 *.webm LICENSE*`. Dotfiles, `/test/`, `/node_modules/` are excluded.
- Article folders have no front matter; Jekyll copies them verbatim. They use no layouts, includes, Sass or `site/assets/`.
- `/blog/` (`site/blog.html`) merges `site/_data/writing.yml` with `cv.json`'s `writing`. Other blog entries are external links from the CV.

### Article internals (`site/blog/reverse-bleichenbacher/`)

- One entry point: `<script type="module" src="js/main.js">`. Import graph: `main.js` → `cells.js`, `lab.js`, `math.js`; `cells.js`, `lab.js` → `math.js`. No globals, no CDN.
- `js/math.js`: pure functions, no DOM (`parseMultiplier`, `analyze`, `knownBits`, `bestSplit`, `findQuery`, `nextQuery`, `modInv`, ...). Contains a recursive-descent expression parser; BigInt is used only there.
- `js/lab.js`: `createLab(root, cfg)`, the SVG number-line widget. `js/cells.js`: `createCells(root, cfg)`, token rows for tiny N.
- `js/main.js`: `widget(id, {goal, build, check, solved, hints, status, action, presets})` mounts a component into `<figure class="widget" id="w-…">` and wires goal/hint/preset UI.
- Update cycle: any change → `refresh()` (`update()` in cells) → `parseMultiplier` → `analyze` → redraw via `innerHTML` templates → `cfg.onUpdate(api)` → `check(api.state)` toggles `.solved` on the figure and `.revealed` on every `[data-after="<id>"]`.
- State lives in a closure object `st` per component. Candidate arrays are replaced by `filter`, never mutated; `st.history` snapshots give undo.
- Events are delegated on the container and dispatched by the element's `name` attribute; `data-*` attributes (`data-drag`, `data-preset`, `data-expr`, `data-x`, ...) are behaviour hooks.

## Key Directories

| Path | Purpose |
|---|---|
| `site/` | Jekyll source: `_config.yml`, `_layouts/`, `_includes/`, `_sass/`, `_data/`, `images/`, `files/papers/` |
| `site/blog/<slug>/` | Imported self-contained articles |
| `site/talks/<slug>/` | Imported reveal.js decks, listed in `site/talks.html` |
| `scripts/` | `build`, `import_cv`, `import_post`, `import_talk` |
| `blog_and_cv/` | Private submodule (LaTeX CV); has its own `AGENTS.md` |
| `_site/`, `vendor/bundle/`, `.sass-cache/`, `.bundle/` | Generated, gitignored. Never edit |
| `content/`, `static/`, `archetypes/`, `layouts/`, `themes/`, `defs/`, `custom.js` | Legacy Hugo blog and Phaser games. Not built, not published |
| `_tmp/` | Gitignored scratch |

## Development Commands

```sh
# First-time setup (needs access to the private CV repo)
git submodule update --init blog_and_cv
bundle install

# Build and preview the whole site
scripts/build                                   # import_cv, then jekyll build → _site/
python3 -m http.server 4000 --directory _site   # http://localhost:4000

# Publish or refresh an article / a talk
scripts/import_post ../reversebleichenbacher.com reverse-bleichenbacher
scripts/import_talk ../2026_12_kuleuven/slides 2026-kuleuven

# Article development happens upstream, in ../reversebleichenbacher.com
npm test         # node --test
npm run serve    # python3 -m http.server 8137
```

- `scripts/build` passes extra arguments to `jekyll build` (CI uses `--baseurl`).
- No lint or format command exists.
- Deploy: push to `main` (or manual dispatch) runs `.github/workflows/pages.yaml`, which builds with `JEKYLL_ENV=production` and uploads `_site`.

## Code Conventions & Common Patterns

Article code (follow these upstream too):

- **JS:** 2-space indent, double quotes, semicolons, trailing commas in multi-line literals; long lines are left unwrapped. `const` arrows for helpers, `function` for larger units. camelCase, `UPPER_SNAKE` constants, single-letter maths names (`N`, `B`, `D`) are deliberate. JSDoc on exports and cfg contracts. Section banners: `// ── Title ───`.
- **Component pattern:** factory `createX(root, cfg)` returning an `api` with a `state` getter; dependencies and callbacks (`onUpdate`) are passed in `cfg`. No framework, no global state.
- **Rendering:** full re-render with template strings into `innerHTML`. All user-derived text goes through `esc()` first.
- **Errors:** the parser throws `Error` with reader-facing sentences. The only `try/catch` is in `lab.js` `refresh()`, which keeps the last valid multiplier and renders `<p class="error">`. "Not found" is a `null` return (`modInv`, `asFraction`, `findQuery`, `nextQuery`). Inputs are clamped, not rejected.
- **Async:** only `wait(ms)` and widget `action.run` loops in `main.js`; animation uses `requestAnimationFrame`, cancelled on `refresh`, skipped under `prefers-reduced-motion`.
- **HTML:** one paragraph per line; `<i class="v">` for maths variables; `<b class="yes|no|high|low">` for semantic colour; `<h2 id><small>part N</small>Title</h2>`; reveal blocks are `class="after" data-after="w-…"`.
- **CSS:** kebab-case with component prefixes (`lab-*`, `cells-*`, `goal-*`, `bit-*`), widget ids `w-*`, state classes `solved`, `revealed`, `on`. Colours only via custom properties (`--bg`, `--surface`, `--fg`, `--muted`, ...); group colour via `--k` and `.k0`–`.k7`. Dark mode is `prefers-color-scheme` only, no toggle.

Invariants that are easy to break:

- `MAX_N = 94906265` keeps `x * s < 2^53`; all `(x * s) % N` arithmetic depends on it.
- Candidate arrays must stay sorted ascending (first/last are read as min/max).
- Oracle windows are half-open `[lo, hi)`; `B` implies `[2B, 3B)`.
- `onUpdate` fires inside the component constructor, before `widget`'s `api` exists; `solved` is therefore deferred with `queueMicrotask`.
- Prose in `index.html` hard-codes numbers produced by the fixtures in `main.js` (`BAR`, `ALL`, `CLASSIC`, secrets). Change both together; the upstream tests pin the quoted numbers.
- Any new asset type must be on the `import_post` allow-list, or the import aborts.

Site code: Ruby scripts start with strict guards and `abort` with a message on bad input; `scripts/build` uses `set -euo pipefail`. Commit messages are short and descriptive, no prefix.

## Important Files

- `scripts/import_post`: import transforms, allow-list and the `HOSTED` PDF mapping.
- `scripts/build`, `scripts/import_cv`: build entry point and CV → `cv.json` conversion.
- `site/_config.yml`: Jekyll config (kramdown, rouge, compressed Sass, `jekyll-feed`).
- `site/_data/writing.yml`: lists hosted articles (add new slugs here).
- `site/_data/writing_details.yml` (keyed by article URL), `site/_data/paper_details.yml` (keyed by bib key): preview images and extra links.
- `.github/workflows/pages.yaml`: the only workflow.
- `site/blog/reverse-bleichenbacher/index.html`, `js/main.js`: article entry points.
- `README.md`: human-facing workflows.

## Runtime/Tooling Preferences

- Ruby 3.2 with Bundler (lockfile: 2.4.19); gems install to `vendor/bundle`. Gems: `jekyll ~> 3.10.0`, `jekyll-feed`, `bibtex-ruby`, `webrick`.
- `rsync` is required by the import scripts; `python3` only as a static file server.
- No Node tooling in this repo: no `package.json`, bundler or transpiler. Article JS must run as-is in the browser as ES modules, so preview over HTTP, never `file://`.
- Keep articles dependency-free and self-contained (fonts are vendored under `assets/fonts/` with their licence).
- A full build needs the private `blog_and_cv` submodule; without it `import_cv` fails.

## Testing & QA

- This repo has no tests, linters or link checkers, and CI only builds and deploys.
- The only tests are upstream: `../reversebleichenbacher.com/test/math.test.js` (`node:test`, `node:assert/strict`) covering `js/math.js` and the puzzle solutions.
- Guards that act as checks: `import_post` aborts on dead relative links, a bad slug or a missing hero header; `import_talk` aborts if speaker notes or comments survive; `scripts/build` fails on any Jekyll error.
- Verifying an article change:
  1. Edit upstream; run `npm test` there.
  2. `npm run serve`, solve the affected widgets, confirm `.solved` and `data-after` reveals, check the browser console.
  3. Re-import with `scripts/import_post`; expect `Published …`.
  4. Optionally `scripts/build` and open `/blog/reverse-bleichenbacher/`; the `../../` home link and paper PDF link only resolve in the built site.
