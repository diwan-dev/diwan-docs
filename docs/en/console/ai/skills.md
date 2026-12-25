# Skills

A skill is a folder with one `SKILL.md`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-console-usage` | You add Diwan Console, define a command with `Command`, `CommandSpec` and `CommandBody`, declare inputs with `Argument`, `Option`, `Values` or `ValueType`, run commands with `CommandKernel` (`handle`, `call`, `terminate`, `atBootstrap`, `atTerminate`, `onFailure`), write with `run.output()` and `run.errors()`, use quiet and verbose (`Verbosity`), call another command with `run.call`, run `console:check`, or handle the `DiwanConsoleException` classes and the `diwan.console` error codes. |
| `diwan-console-report-issue` | A Diwan Console call fails or behaves differently from the docs, or you ask to report a bug. |

The usage skill has task steps, the real API, a minimal example, the error codes and a list of pitfalls.

The names start with `diwan-console-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/diwan-console-* .claude/skills/

# Claude Code, every project
cp -r ai/skills/diwan-console-* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each one whole, with its `SKILL.md` inside.

When you upgrade Diwan Console, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
