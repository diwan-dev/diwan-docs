# Skills

A skill is a folder with one `SKILL.md`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-contracts-usage` | You add Diwan Contracts, implement `Arrayable` on a class, read an `Arrayable` and convert nested values, read configuration through `ConfigSource` or `ConfigRepository` with typed reads (`getInt`, `getEnum`, `getDuration`, `getStringList`), implement a config source or repository, run the config test kit (`ConfigSourceContract`, `ConfigRepositoryContract`, from `diwan-contracts-testing`), write a `ConfigFile` (the "Write a ConfigFile" section), check its keys with `ConfigValues.copyTree`, limit key depth with `maxKeyDepth()` (`CONFIG_KEY_TOO_DEEP`), test it with `ConfigFileContract`, catch `DiwanException`, read error codes, define a package's error codes, pin a package's shipped error codes with `ErrorCodePin`, write a validation rule (the "Write a rule" section), read other input fields from a rule with `FieldAwareRule` and `FieldValues`, run a `Validator` from a `Factory` (`Factory.make(data, rules)`), handle a throwing rule, add an `after` rule and read its `ValidationErrors` ("Validate and read errors"), test your own `Factory` with the `ValidatorContract` kit, implement or test an `UncompromisedVerifier` (`UncompromisedVerifierContract`), write an input object with `ValidatesWhenResolved`, or use a `MessageBag` and its `MessageBagContract` kit ("Message bag"), implement `Jsonable` or call `toJson()`, write a `JsonEncoder` adapter, catch `DiwanContractsJsonEncodingException`, test with `JsonEncoderContract` or `JsonableContract`, or read a `JSON_*` error code ("JSON" section), or implement `ConsoleKernel`, run a command by name with `call` or `handle`, write the command-line entry that ends with `terminate`, list command names, or test a `ConsoleKernel` with the `KernelContract` kit ("Console" section). |
| `diwan-contracts-report-issue` | A Diwan Contracts type behaves differently from the docs, or you ask to report a bug. |

Every skill has the same parts: task steps, the real API, a minimal example and a list of pitfalls.

The names start with `diwan-contracts-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` inside.

When you upgrade Diwan Contracts, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
