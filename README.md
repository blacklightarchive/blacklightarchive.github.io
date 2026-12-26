# Blacklight Archive

Blacklight Archive is a security research group focused on malware analysis, threat research, and vulnerability discovery. The site is built with Jekyll and the Chirpy theme.

## Run locally

Install Ruby and Bundler, then run:

```sh
bundle install
bundle exec jekyll serve
```

Open `http://127.0.0.1:4000/` to preview the site.

## Deployment

The GitHub Actions workflow in `.github/workflows/pages.yml` builds the site and deploys it to GitHub Pages when changes are pushed to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
