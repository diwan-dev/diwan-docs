# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Build a source once and keep it. | A `MapConfigSource` is immutable: a later change to the map, the file or the environment is not seen. A `LayeredConfigSource` is as fixed as its layers. | [Sources](../guides/source.md) |
| Build the config tree once at startup, from `ConfigFile` objects (`of(env, files...)`) or a nested map (`of(Map)`). | A change to a source file needs a restart to apply. The repository is then read like any other `ConfigSource`. | [Repository](../guides/store.md) |
| Read through the `ConfigSource` getters. Typed getters return an `Optional`; `require` throws. | A missing key is an empty `Optional`, not an error, unless you ask with `require`. | [Getting started](../getting-started.md#read-typed-values) |
| Pass the repository to read-only code as a `ConfigSource`. | Code that only reads does not need the write methods. | [Repository](../guides/store.md) |
| Expect a stored `null` to read as empty, the same as a missing key: use `orElse` for a default. `has` still returns `true` for it. | Only `set(key, null)` stores a `null`; `of(Map)` leaves it out. | [Repository](../guides/store.md#stored-null) |
| Use dot names such as `db.host`. | A key is walked segment by segment. An empty key or empty segment is malformed and throws. | [Sources](../guides/source.md#mapconfigsource) |
| Expect every source to keep a value and the names below it: `FOO` and `FOO.BAR` are two names. No source throws `CONFIG_KEYS_CLASH`. The repository throws it, from `setAll` when one key lies below another and from `of(env, files...)` when two `ConfigFile` objects share a key. | Each name is its own entry in a source, so the clash only shows up in a bulk write to the repository. | [Sources](../guides/source.md) |
| Expect `LayeredConfigSource` to be a plain overwrite. | The first layer that has a name wins, names from all layers merge, and `getStringList` asks one layer. There are no list or map rules and no check at build. | [Sources](../guides/source.md#layeredconfigsource) |
| Treat the sources as the input side, not as the application's config. | A package's config class reads them by exact name, for example `env.getString("DB_HOST")`, and puts each value under its own config key. | [Sources](../guides/source.md) |
| Use `MapConfigSource.environment()` names exactly as the environment has them. | There is no case folding and no `_` to `.` mapping, so `get("db.host")` never finds `DB_HOST`. A package's config class reads `DB_HOST` by that exact name. | [Sources](../guides/source.md#environment) |
| Expect `MapConfigSource.environment()` not to fail on bad names; read `skippedNames()`. | It skips only names that are not valid keys. `MapConfigSource.of(Map)` is strict and throws. | [Sources](../guides/source.md#environment) |
| Expect `MapConfigSource.interpolated(source, variables)` to resolve every value at build. | A bad reference fails at build, not at the first read. | [Sources](../guides/source.md#interpolated) |
| Hand a plug-in or a sub-part its branch with `snapshot(prefix)`, not your own view class. | The result is a read-only `ConfigSource` with keys relative to the prefix and errors that name the full key. Its values are fixed at the call, so a later `set` is not seen: take a new snapshot. | [Repository](../guides/store.md#read-a-branch) |
| Use `set` only for tests and rare changes at run time. | `set`, `setAll`, `prepend` and `push` change a repository that was built once. | [Repository](../guides/store.md) |
| Catch the specific class (`DiwanConfigReadFailedException`, `DiwanConfigInterpolationSyntaxException`, `DiwanConfigInterpolationVariableMissingException`, `DiwanConfigFileNullResultException`, `DiwanConfigLimitOutOfRangeException`, or `DiwanContractsConfigException` for contracts codes). Catch `DiwanConfigException` or `DiwanException` only for a wide net. | All are unchecked. The class is stable; the message text can change. The code is for logs and support. | [Errors](../errors.md#codes-of-this-package) |
| Expect messages and context to name keys, variables and file names, never a value. | A configuration value can be a secret. | [Errors](../errors.md) |

## Never

| Rule | Why | Read |
|---|---|---|
| Put a secret in code or in a properties file you commit. | Read it from the environment or a file outside the repository. | [Sources](../guides/source.md#environment) |
| Print or log a value you read with `require` in a message of your own. | The library's messages hold no value, so keep yours the same. | [Errors](../errors.md) |
| Change a map after passing it to a source and expect the source to follow. | The map was copied at build. | [Sources](../guides/source.md#mapconfigsource) |
| Rely on `MapConfigSource.environment()` being case-insensitive, even on Windows. | It never folds case. | [Sources](../guides/source.md#environment) |
| Use reflection or annotations to load configuration through this library. | There is none. | [Diwan Config](../index.md) |
| Write a second `ConfigSource` for a job one of these sources already does. | Layering and `${NAME}` references cover the common cases. | [Sources](../guides/source.md) |
| Store a `float` or a `short`. Write `1.5`, not `1.5f`. | The repository refuses them with `CONFIG_UNSUPPORTED_VALUE`. In Kotlin, `1.5f` is a `Float`. | [Repository](../guides/store.md) |
| Look for `getMany` on the repository, or add a bulk read or another helper the API does not have. | There is none. Read each key with `get`. | [Repository](../guides/store.md) |
| Put secrets or personal data in an issue or a report. | Issues are public. | [Report an issue](report-issue.md) |
