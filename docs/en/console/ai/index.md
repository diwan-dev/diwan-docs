# AI agents overview

This section covers the files that coding agents such as Claude Code, Codex and Cursor read to write correct Diwan Console code in your project. They live in the `ai/` folder of the code repository, next to the source, so they match the version you use.

For all Diwan packages together, see [Use Diwan with AI agents](../../ai/index.md).

## What is in `ai/`

| File | What it is |
|---|---|
| `ai/README.md` | What the folder is and how to load it. |
| `ai/AGENTS.md` | The rules file. What Diwan Console is, the entry points, the must and never rules, where the docs live. See [Agent rules file](agent.md). |
| `ai/skills/<name>/SKILL.md` | One skill per task, in the Agent Skills format. See [Skills](skills.md). |

The rules are listed with reasons on [Rules](rules.md). To report a bug, see [Report an issue](report-issue.md). To comment on the docs or a skill, see [Feedback](feedback.md).

## Point an agent at them

1. Paste the block from [Agent rules file](agent.md) into your project's `AGENTS.md` or `CLAUDE.md`.
2. Copy the skill into your agent's skills folder:

```bash
cp -r ai/skills/diwan-console-usage .claude/skills/
```

3. Ask for the work in plain words. The agent loads a skill when its description matches the task.

This version defines commands and reads their input. Running them from the terminal comes with a later part of version 0.1.0.

The guides on this site stay the source of truth. If a skill and a guide disagree, follow the guide and send feedback.
