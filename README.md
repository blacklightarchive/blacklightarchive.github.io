# Blacklight Archive

Blacklight Archive is a security research group focused on malware analysis, threat research, and vulnerability discovery. The site is built with Jekyll and the Chirpy theme.

## Run locally

Install Ruby and Bundler, then run:

```sh
bundle install
bundle exec jekyll serve
```

Open `http://127.0.0.1:4000/` to preview the site.

## Add a post

1. Put images in `assets/img/`. Subfolders are fine.
2. Copy a file in `_posts/`, rename it `YYYY-MM-DD-Title.md`, and change the text at the top and the body.
3. Push to `main`. The site updates by itself.

Leave `image:` as the logo and the post gets a cover drawn from its title. Point it at your own picture to use that instead.

Starter files for a malware write-up and a vulnerability advisory are in `_drafts/`. Files in that folder are never published. Copy one into `_posts/` with a dated name to use it.

Put HTML and script payloads in backticks or a code block, because plain HTML in the body runs on the page. Two tags that differ only in symbols, such as `c` and `c++`, share one tag page, so write `cpp`.

Optional: `author: handle` shows a writer's name once it is listed in `_data/authors.yml`. To link a project to its own code, change `repo_url` in its `_projects/` file.

## Deployment

The GitHub Actions workflow in `.github/workflows/pages.yml` builds the site and deploys it to GitHub Pages when changes are pushed to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
