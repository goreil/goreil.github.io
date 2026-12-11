# goreil.github.io

Youheng Lü’s research portfolio, built with [Academic Pages](https://github.com/academicpages/academicpages.github.io). The [reference portfolio](https://github.com/jovanbulck/jovanbulck.github.io) inspired the separation of publication data from presentation.

## Build locally

With Ruby 3.2, Bundler, and access to the CV repository:

```sh
git submodule update --init blog_and_cv
bundle install
scripts/build
python3 -m http.server 4000 --directory _site
```

Open <http://localhost:4000>. Each build reads the pinned `blog_and_cv` checkout: research interests from `00-summary.tex`, publications from `own-bib.bib`, and blog links from `05-technical-writing.tex` and `05-blogposts.tex`. Edit those sources upstream, then update the submodule revision here. The downloadable CV comes from `cv-llt.pdf`; the sidebar portrait lives separately at `site/images/profile.jpg`.

Publication logos and related links live in `site/_data/paper_details.yml`, keyed by bibliography key. Blog previews and related links live in `site/_data/writing_details.yml`, keyed by the original article URL. Images are served locally; adding a CV entry without these extras still produces a text listing.

## Talks

Slide decks are committed under `site/talks/<slug>/` and listed in `site/talks.html`. To publish or refresh a reveal.js deck:

```sh
scripts/import_talk ../2026_12_kuleuven/slides 2026-kuleuven
```

The script copies only what the browser loads and removes speaker notes and HTML comments from `index.html`.

## Interactive articles

Self-contained articles are committed under `site/blog/<slug>/` and listed in `site/_data/writing.yml`. To publish or refresh one:

```sh
scripts/import_post ../reversebleichenbacher.com reverse-bleichenbacher
```

The script copies only what the browser loads, points the article's paper links at the PDF this site already serves, and adds a link back to the homepage.

## Deployment

Select **GitHub Actions** in **Settings → Pages → Build and deployment**. The workflow checks out the pinned private CV with a read-only SSH deploy key: its public key belongs in `goreil/blog_and_cv` under **Settings → Deploy keys**, and its private key in this site's `CV_DEPLOY_KEY` Actions secret. The workflow builds on pushes to `main` and uploads only `_site/`. The CV source checkout, historical drafts, and previous Hugo blog are not published.
