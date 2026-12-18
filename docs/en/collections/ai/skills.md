# Skills

A skill is a folder with one `SKILL.md`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-collections-usage` | You add Diwan Collections, make a read-only `EnumerableList`, find one or many items, handle `DiwanCollectionsItemNotFoundException` or `DiwanCollectionsMultipleItemsFoundException`, read or write nested maps and lists by dot path (`Arr` get, `getAs`, `has`, `set`, `forget`, `dot`, `undot`, `dataGet`, `dataSet`, `dataFill`, `dataForget`, `EnumerableList.wrap`), write a list or map as JSON (`toJson`, `toPrettyJson`, `StrictJsonEncoder`), write a custom `Enumerable`, or call the library from Kotlin. |
| `diwan-collections-report-issue` | A Diwan Collections call fails or behaves differently from the docs, or you ask to report a bug. |

Every skill has the same parts: task steps, the real API, a minimal example and a list of pitfalls.

The names start with `diwan-collections-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` inside.

When you upgrade Diwan Collections, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
