# Use Diwan with AI agents

Every Diwan package ships files that coding agents such as Claude Code, Codex and Cursor read, so
the agent writes correct Diwan code in your project. This page shows how to add them to your
project, for one package or several.

## What each package ships

Each package has an `ai/` folder in its code repository, next to the source, so the files match the
version you use. Nothing in it runs at build time or is needed at run time.

| File | What it is |
|---|---|
| `ai/AGENTS.md` | The rules file: what the package is, its entry points, the must and never rules, where the docs live. |
| `ai/skills/<name>/SKILL.md` | One skill per task, in the Agent Skills format. The agent loads a skill when its description matches the task. |
| `ai/README.md` | What the folder is and how to load it. |

| Package | Repository | Skills | Details |
|---|---|---|---|
| Database | [diwan-database](https://github.com/diwan-dev/diwan-database) | `diwan-usage`, `diwan-change-events`, `diwan-query-builder`, `diwan-migrations`, `diwan-models-relations`, `diwan-android`, `diwan-report-issue` | [AI agents](../database/ai/index.md) |
| Collections | [diwan-collections](https://github.com/diwan-dev/diwan-collections) | `diwan-collections-usage`, `diwan-collections-report-issue` | [AI agents](../collections/ai/index.md) |
| Contracts | [diwan-contracts](https://github.com/diwan-dev/diwan-contracts) | `diwan-contracts-usage`, `diwan-contracts-report-issue` | [AI agents](../contracts/ai/index.md) |
| Config | [diwan-config](https://github.com/diwan-dev/diwan-config) | `diwan-config-usage`, `diwan-config-report-issue` | [AI agents](../config/ai/index.md) |
| Console | [diwan-console](https://github.com/diwan-dev/diwan-console) | `diwan-console-usage`, `diwan-console-report-issue` | [AI agents](../console/ai/index.md) |
| Validation | [diwan-validation](https://github.com/diwan-dev/diwan-validation) | `diwan-validation-usage`, `diwan-validation-report-issue` | [AI agents](../validation/ai/index.md) |

Skill names never repeat across packages, so the skills of every package can sit in one skills
folder.

## Set up your project

1. Take the `ai/` folder of each Diwan package your code uses, from the release tag of the version
   you depend on.
2. Add each package's rules to the rules file your agent reads: `AGENTS.md` for most agents,
   `CLAUDE.md` for Claude Code. Give each package its own heading.
3. Copy the skills into the folder your agent reads skills from.
4. Ask for the work in plain words. The agent loads a skill when the task matches it.

A Diwan package can bring another one along as a dependency. Add that package's rules and skills
too when your own code uses its types.

## Keep the files in your repository

The simplest setup keeps one copy of each package's `ai/` folder in your repository, under one
folder per package:

```text
your-project/
├── AGENTS.md                 # or CLAUDE.md
├── docs/ai/diwan-database/   # copy of diwan-database's ai/
├── docs/ai/diwan-contracts/  # copy of diwan-contracts's ai/
└── .claude/skills/           # skills copied from each package
```

Fetch a package's folder at the tag you use, then copy its skills:

```bash
git clone --depth 1 --branch v0.8.0 https://github.com/diwan-dev/diwan-database /tmp/diwan-database
mkdir -p docs/ai .claude/skills
cp -r /tmp/diwan-database/ai docs/ai/diwan-database
cp -r docs/ai/diwan-database/skills/* .claude/skills/
```

Then reference the rules files from your own. Claude Code reads another file when `CLAUDE.md`
holds a line that starts with `@`:

```markdown
## Diwan

@docs/ai/diwan-database/AGENTS.md
@docs/ai/diwan-contracts/AGENTS.md
```

An agent that does not follow references needs the rules pasted in. Paste the body of each
`AGENTS.md` under its own heading. Each package's "Agent rules file" page shows the block.

## Where skills go

| Agent | Skills folder |
|---|---|
| Claude Code, one project | `.claude/skills/` in the project |
| Claude Code, every project | `~/.claude/skills/` |
| Another agent that supports the Agent Skills format | its own skills folder |

Keep each skill folder whole, with its `SKILL.md` inside. An agent without skill support still
gets the rules file; point it at the docs pages for the task steps.

## When you upgrade

The rules and skills are versioned with the code. When you move a package to a new version, fetch
its `ai/` folder again at the new tag and replace your copy and its skills. An old copy can teach
the agent an API that changed.

## When a skill and the docs disagree

The guides on this site are the source of truth. Follow the guide, and send feedback on the
package's AI agents page so the skill gets fixed.

## Feedback and issues

| About | Where |
|---|---|
| A rule or skill of one package, or a bug in it | The issues of that package's repository. Each package's "Report an issue" page has the template. |
| This site | Issues on [diwan-docs](https://github.com/diwan-dev/diwan-docs) |
| A security problem | Privately, as the package's `SECURITY.md` says. Never a public issue. |

Leave secrets, passwords and personal data out of every report. Use placeholders.
