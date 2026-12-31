# Skills

A skill is a folder with a `SKILL.md`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-contracts-usage` | You are adding Diwan Contracts, or implementing, calling or testing one of its types: `Arrayable`, configuration (`ConfigSource`, `ConfigRepository`, `ConfigFile`), validation (`ValidationRule`, `Validator`, `Factory`), `MessageBag`, JSON (`Jsonable`, `JsonEncoder`), `ConsoleKernel`, or errors (`DiwanException`, a package's error codes, `ErrorCodePin`). |
| `diwan-contracts-report-issue` | A Diwan Contracts type behaves differently from the docs, or you ask to report a bug. |

Every skill has task steps, an example and a list of pitfalls.

`diwan-contracts-usage` is split. `SKILL.md` holds the steps, `Arrayable`, the import table, the full error-code table and the general pitfalls. The agent opens a topic file only when the task needs it:

| File in `references/` | Topic |
|---|---|
| `config.md` | `ConfigSource`, `ConfigRepository`, `ConfigFile` and the config test kits. |
| `validation.md` | Rules, validators, errors, verifiers and their test kits. |
| `message-bag.md` | `MessageBag` and its test kit. |
| `json.md` | `Jsonable`, `JsonEncoder`, `JSON_*` codes and the JSON test kits. |
| `console.md` | `ConsoleKernel` and `KernelContract`. |
| `errors.md` | `DiwanException`, error kinds, a package's error codes and `ErrorCodePin`. |

The names start with `diwan-contracts-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` and `references/` inside.

When you upgrade Diwan Contracts, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
