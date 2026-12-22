# Skills

A skill is a folder with a `SKILL.md` and, for a long skill, a `references/` folder. The frontmatter of `SKILL.md` has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-collections-usage` | You add Diwan Collections, make a read-only `EnumerableList` or `EnumerableMap`, filter or regroup a map, find items, slice, chunk or page a list, aggregate it (`sum`, `avg`, `median`, `percentage`), read, write, copy or guard nested maps and lists (`Arr`), write a list or map as JSON (`toJson`, `StrictJsonEncoder`), read a large source lazily (`lazy`, `LazyEnumerable`), write a custom `Enumerable` or `AbstractEnumerableList` (`newList`, `sameness`), handle `DiwanCollectionsException` and its error codes, or call the library from Kotlin. |
| `diwan-collections-report-issue` | A Diwan Collections call fails or behaves differently from the docs, or you ask to report a bug. |

Every skill starts with `SKILL.md`: task steps, a minimal example, the error codes and the pitfalls that apply everywhere. When a skill has `references/` files, `SKILL.md` lists them in a table, and the agent reads a reference file only when the task needs that topic (keyed maps, dot paths, aggregates, hooks, JSON, lazy views). Each reference file holds the real API, an example, errors and pitfalls of one topic.

The names start with `diwan-collections-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` and its `references/` folder inside.

When you upgrade Diwan Collections, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
