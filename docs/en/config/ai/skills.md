# Skills

A skill is a folder with one `SKILL.md`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-config-usage` | You add Diwan Config, build a `MapConfigSource` (`of`, `environment`, `properties`, `propertiesFromClasspath`, `interpolated`), `LayeredConfigSource` or `MapConfigRepository`, read typed values, use `${NAME}` references, set the key depth limit with `ConfigConfigFile`, or handle `DiwanConfigException`, its exception classes and its error codes, such as `CONFIG_KEY_TOO_DEEP` and `diwan.config.LIMIT_OUT_OF_RANGE`. |
| `diwan-config-report-issue` | A Diwan Config call fails or behaves differently from the docs, or you ask to report a bug. |

Every skill has the same parts: task steps, the real API, a minimal example and a list of pitfalls.

The names start with `diwan-config-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` inside.

When you upgrade Diwan Config, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
