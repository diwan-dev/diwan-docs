<p align="center"><img src="assets/logo/diwan.svg" alt="Diwan logo" width="128"></p>

# diwan-docs

Documentation for every [Diwan](https://github.com/diwan-dev) package: one site, one home page and
one section per package.

| Package | Pages | Code |
|---|---|---|
| Database | `docs/<lang>/database/` | [diwan-database](https://github.com/diwan-dev/diwan-database) |
| Collections | `docs/<lang>/collections/` | [diwan-collections](https://github.com/diwan-dev/diwan-collections) |
| Contracts | `docs/<lang>/contracts/` | [diwan-contracts](https://github.com/diwan-dev/diwan-contracts) |
| Config | `docs/<lang>/config/` | [diwan-config](https://github.com/diwan-dev/diwan-config) |
| Console | `docs/<lang>/console/` | [diwan-console](https://github.com/diwan-dev/diwan-console) |
| Validation | `docs/<lang>/validation/` | [diwan-validation](https://github.com/diwan-dev/diwan-validation) |

The pages live under `docs/en` (English) and `docs/ar` (Arabic); `docs/<lang>/index.md` is the
Diwan home page. They are built with MkDocs and the Material theme. This repo is only the source;
the published site pulls from it.

The database pages moved here from `diwan-database-docs`, with their history. That repository is
archived and keeps the older versions.

## Branches

- `main`: the docs of the latest release of every package.
- `dev`: work merged for the next release.
- `<package>/vX.Y` (for example `database/v0.7`): the docs work for one package version. It stays
  local (it is never pushed), merges into `dev`, then `main`, when that package is released, and is
  deleted after that.

Before 1.0, each package keeps one set of docs for its 0.x line.

## Versions and links

Pages are published at `/open-source/diwan-{package}/docs/{version}/{page}`. `{version}` is `main`
or one entry per major line, `X.x`, titled with the newest release in that line (for example `0.x`
shows `0.6.0`).
`docs.json` lists the packages, each package's default page and versions, and the git ref behind each
version. The site reads it for the package and version dropdowns.

When a package is released:

1. Merge its `<package>/vX.Y` branch into `dev`, then `main`, and delete the branch.
2. Move the `<package>/X.x` branch to `main` (for example `database/0.x`; create it for a new major
   line). The docs repository has no tags.
3. In `docs.json`, set that package's `X.x` entry title to the new release (add a new entry for a
   new major line).

## Page URLs

The site builds each page URL from its English nav title in `mkdocs.yml`, not from the file name:
`Query builder: database/query-builder.md` becomes
`/open-source/diwan-database/docs/main/query-builder`. Renaming a title changes the URL, and the old
URL returns 404: the site has no redirects, so links in READMEs, agent files, skills, published
Javadoc and search engines break. Keep titles stable; change one only when you accept the new URL.
Arabic labels in `nav_translations` are display only and safe to change.

| Change | URL breaks? |
|---|---|
| Rename the English nav title | Yes |
| Rename the `.md` file (and update the nav path) | No |
| Edit the Arabic title in `nav_translations` | No |
| Move a page to another section | No (sections are flattened) |
| Edit the page content or its H1 | No |

## Local preview

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
mkdocs serve   # pages at http://127.0.0.1:8000/<site_url path>/
mkdocs build --strict
```

## Translation

The Arabic pages under `docs/ar` follow the English pages. A page with no Arabic copy falls back to
English.

## License

MIT. See [LICENSE](LICENSE).
