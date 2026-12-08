<p align="center"><img src="assets/logo/diwan.svg" alt="Diwan logo" width="128"></p>

# diwan-docs

Documentation for every [Diwan](https://github.com/diwan-dev) package: one site, one home page and
one section per package.

| Package | Pages | Code |
|---|---|---|
| Database | `docs/<lang>/database/` | [diwan-database](https://github.com/diwan-dev/diwan-database) |
| Collections | `docs/<lang>/collections/` | [diwan-collections](https://github.com/diwan-dev/diwan-collections) |
| Contracts | `docs/<lang>/contracts/` | [diwan-contracts](https://github.com/diwan-dev/diwan-contracts) |

The pages live under `docs/en` (English) and `docs/ar` (Arabic); `docs/<lang>/index.md` is the
Diwan home page. They are built with MkDocs and the Material theme. This repo is only the source;
the published site pulls from it.

The database pages moved here from `diwan-database-docs`, with their history. That repository is
archived and keeps the older versions.

## Branches

- `main`: the docs of the latest release of every package.
- `dev`: work merged for the next release.
- `<package>/vX.Y` (for example `database/v0.7`): the docs work for one package version. It merges
  into `dev`, then `main`, when that package is released.

Before 1.0, each package keeps one set of docs for its 0.x line.

## Local preview

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
mkdocs serve   # http://127.0.0.1:8000
mkdocs build --strict
```

## Translation

The Arabic pages under `docs/ar` follow the English pages. A page with no Arabic copy falls back to
English.

## License

MIT. See [LICENSE](LICENSE).
