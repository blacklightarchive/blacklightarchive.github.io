# Blacklight Archive

Blacklight Archive is a security research group focused on malware analysis, threat research, and vulnerability discovery. The site is built with Jekyll and the Chirpy theme.

## Add a post

This works in the browser, on a computer or a phone.

1. Open `_drafts/`, choose a starter file and use **Copy raw file**. There is one for a malware write-up, a vulnerability advisory and a short note.
2. Open `_posts/`, choose **Add file**, then **Create new file**.
3. Name it like `2026-12-28-My-Title.md`. Use a new title each time, because two posts named `...-Monthly-Notes.md` would share one address.
4. Paste, then replace the example text.
5. Choose **Commit changes**. Saving to `main` publishes the post. Save to a new branch instead if you want someone to read it first.
6. Open **Actions**. A green tick means it is published. A red cross means the site stayed as it was; open it to see what to fix.

If you work on your own computer, add the file to `_posts/` and push to `main` as usual.

That is all you need. Everything below is optional.

**This repository is public, including `_drafts/` and old versions of files.** Never add live samples, victim data or unfixed vulnerabilities.

### Pictures

Put images in `assets/img/`. Subfolders are fine. To show one, write `![What it shows](/assets/img/name.png)`. Keep the first slash.

Leave `image:` as the logo and the home page shows the post by its title alone, in large type. Links shared in chat apps then get a picture with the title on it. Point `image:` at your own picture to show that instead.

### Highlighted notes and code

Put one of `prompt-tip`, `prompt-info`, `prompt-warning` or `prompt-danger` on the line under a quote:

```md
> Handle the sample only in an isolated virtual machine.
{: .prompt-danger }
```

Put HTML and script payloads in backticks or a code block, because plain HTML in the body runs on the page.

### Attach files

Put indicators or detection rules in a folder named after the sample, inside `assets/intel/`. On GitHub, open `assets/`, choose **Add file**, then **Upload files**, and drag a folder named `intel` in. Then add this to the settings at the top of the post, with your own names. Capital letters must match.

```yaml
files:
  - /assets/intel/sample-name/indicators.csv
  - /assets/intel/sample-name/rules.yar
```

### Correct a post

Add this to the settings at the top of the post. Readers see an "Updated" date that links to your notes. For a later correction, add another `- date:` and `note:` under the same `changes:` line.

```yaml
changes:
  - date: 2026-12-28
    note: Corrected the second hash.
  - date: 2027-01-05
    note: "Added a file: rules.yar"
```

Put quotes around a note that contains a colon.

### Case Files

Give finished research a number and it joins the Case Files page as `BLA-001`. The page and its menu link appear with your first case. Add this to the settings at the top of the post. Use the next free number and never reuse one. The Case Files page shows the highest one, but check `_posts/` too for cases that aren't published yet.

```yaml
case: 1
confidence: moderate
last_checked: 2026-12-28
```

Write `high`, `moderate` or `low` for the confidence. The Case Files page tells readers what each one means. Change `last_checked` when someone goes back over the findings and they still hold. If you withdraw a case, keep its page and say why.

### Invisible Ink

Any post can end with an optional puzzle that readers reveal with a blacklight button. Use made-up, harmless data. The answer is public, because this repository is. Add this to the settings at the top of the post.

```yaml
puzzle:
  text: "One byte hides this word. Which word is it?"
  code: "68 46 4B 49 41 46 43 4D 42 5E"
  hint: "Try XOR with one byte. The word starts with a capital B, which is 42."
  answer: "Blacklight. Each byte was XORed with 2A."
```

Only `text:` is required. Keep the quotes and the two spaces. If the code has a backslash, use single quotes. For several lines, write `code: |` and start each line under it with four spaces.

### If the post check complains

Each push is checked for common mistakes. **Errors** keep the site as it was until you fix them. **Warnings** are only notes.

If it reports a password key that is a harmless example, write `checked: true` in the first five lines of that file, as a comment if the file isn't a post. If the file can't hold a comment, list it in `_data/checked.yml`, like `- assets/intel/sample-name/config.json`.

The check can't catch everything, such as a victim's name in a screenshot. To run it yourself, use `ruby tools/check_posts.rb`.

### Other settings

- **Date:** leave `date:` out, or end it with your time zone, such as `2026-12-28 09:00:00 +0800`. A post dated in the future stays hidden until the next push after that date.
- **Writer:** `author: handle` shows a writer's name once it is listed in `_data/authors.yml`.
- **Tags:** two tags that differ only in symbols, such as `c` and `c++`, share one tag page, so write `cpp`.
- **Projects:** to link a project to its own code, change `repo_url` in its `_projects/` file.
- **Site colour:** set `accent:` in `_config.yml` to `green` or `purple`.
- Chirpy's `pin`, `math`, `mermaid`, `comments` and `media_subpath` settings do nothing in this design.

## Run locally

Install Ruby and Bundler, then run:

```sh
bundle install
bundle exec jekyll serve
```

Open `http://127.0.0.1:4000/` to preview the site.

## Deployment

The GitHub Actions workflow in `.github/workflows/pages.yml` builds the site and deploys it to GitHub Pages when changes are pushed to `main`. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**.
