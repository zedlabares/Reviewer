# College Reviewer (Phase 1: Foundation)

## Run locally
The app uses JavaScript modules, so double-clicking index.html will not work.

    cd reviewer
    python -m http.server 8000      (or: py -m http.server 8000 on Windows)

Open http://localhost:8000. VS Code's "Live Server" extension also works.

To try it on a phone on the same Wi-Fi, open http://<laptop-IP>:8000.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` publishes the site on every push to `main`.

1. Create a repository on GitHub. On a free account it must be public for Pages.
2. In the repository, open Settings > Pages and set Source to **GitHub Actions**.
3. From this folder (the one containing index.html), run:

       git init
       git add .
       git commit -m "Phase 1: foundation"
       git branch -M main
       git remote add origin https://github.com/USERNAME/REPOSITORY.git
       git push -u origin main

4. Open the Actions tab and wait for a green check.
5. Visit https://USERNAME.github.io/REPOSITORY/

To publish later changes:

    git add .
    git commit -m "Describe the change"
    git push

### Troubleshooting
- Workflow failed before you set the Source: set it, then re-run the workflow from the Actions tab.
- 404 page: check that index.html is at the top level of the repository.
- File works locally but not online: check capitalization. GitHub Pages is case-sensitive.
- Keep paths relative (`css/base.css`, not `/css/base.css`).

Anything published here is public, including course materials and answers added later.

## Content (Phase 2)
`data/index.json` lists each `subject.json`, which lists chapters, topics and their files.
Each subject folder has `summaries/` (per topic), `questions/` and `flashcards/` (per chapter).

New items are `"status": "draft"`. After checking the answer, explanation and source, set
`"status": "verified"` and add `"verifiedBy"` and `"verifiedOn"` (YYYY-MM-DD).

Run tests with `npm test` (Node 20 or later; nothing to install).
