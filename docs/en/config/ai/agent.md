# Diwan Config rules

Diwan Config (`org.aristonis:diwan-config`) gives Java ready-made sources of configuration values
for the `ConfigSource` contract of `org.aristonis:diwan-contracts`: `MapConfigSource`
(factories `of`, `system`, `properties`, `propertiesFromClasspath` and `interpolated`),
`LayeredConfigSource`, and the application's config tree `MapConfigRepository`, a
`ConfigRepository`. Errors extend the abstract `DiwanConfigException`; each error code has its own
exception class. It runs on Java 17 or later and on Android 9 (API 28) or later, and its
runtime dependencies are `org.aristonis:diwan-contracts` and `org.aristonis:diwan-collections`
(an implementation dependency; Gradle and Maven bring both in). Public types are in five packages:
`org.aristonis.diwan.config` (the abstract `DiwanConfigException`), `org.aristonis.diwan.config.config`
(`ConfigConfigFile`, the file that sets the key depth limit), `org.aristonis.diwan.config.exception`
(one class per error code), `org.aristonis.diwan.config.source` (the sources)
and `org.aristonis.diwan.config.store` (`MapConfigRepository`).

These sources are the input side: the process environment and properties files. A
package's config class reads them by exact name, for example `env.getString("DB_HOST")`, and puts
each value under its own config key. They are not the application's config tree; never present a
properties file or a layered source as the application's config.

Diwan Config is optional. Every Diwan package reads its settings through its own config class and
a `ConfigSource`; a package never needs Diwan Config to work. Use this library when you want one of
the sources below, or the config tree, instead of writing your own `ConfigSource`.

## Entry points

Every source is built once with a static factory and never changes afterwards. You read it through
the `ConfigSource` interface.

```java
ConfigSource map = MapConfigSource.of(Map.of("db.host", "localhost", "db.port", "5432"));
MapConfigSource env = MapConfigSource.system();                         // copy of System.getenv()
MapConfigSource fixedEnv = MapConfigSource.of(Map.of("DB_HOST", "db1")); // for tests, no real environment
Set<String> dropped = env.skippedNames();                              // names that were not valid keys, never values
ConfigSource file = MapConfigSource.properties(Path.of("app.properties"));       // UTF-8
ConfigSource stream = MapConfigSource.properties(inputStream);                   // UTF-8, you close the stream
ConfigSource bundled = MapConfigSource.propertiesFromClasspath("diwan.properties");
ConfigSource layered = LayeredConfigSource.of(map, file);              // first source with a name wins
ConfigSource resolved = MapConfigSource.interpolated(file, env);      // ${NAME} in file values read from env

Optional<Integer> port = env.getInt("DB_PORT");                        // a name, read by exact spelling
String host = env.require("DB_HOST");                                  // throws when missing

ConfigRepository config = MapConfigRepository.of(env, new DatabaseConfig()); // config tree, built once
ConfigRepository fromMap = MapConfigRepository.of(Map.of("database", Map.of("host", "localhost")));
ConfigRepository none = MapConfigRepository.empty();

ConfigSource db = config.snapshot("database.connections.main");       // read-only branch, keys relative
String dbHost = db.getString("host").orElseThrow();                    // an error names database.connections.main.host
```

`MapConfigRepository` is built once at startup, from `ConfigFile` objects (`of(env, files...)`) or
from a nested map (`of(Map)`). `set`, `setAll`, `prepend` and `push` are for tests and rare changes
at run time. Code that only reads takes the repository as a `ConfigSource`.

Write rules of the repository:

- A `set` on a key that has children replaces the whole branch below it.
- A stored list is written by index: index 0 to size-1 replaces that element, and index size appends.
- A key below a list index is refused with `CONFIG_UNSUPPORTED_VALUE`.
- `CONFIG_SET_CONFLICT` is thrown for a write below a single value or a stored `null`, or for a
  non-index or past-the-end position of a list.
- `toMap` keeps write order, and keys stay sorted.
- `setAll` and `of(map)` follow the map's order. Pass an ordered map such as `LinkedHashMap`; a
  `HashMap` or `Properties` gives no defined order.

`${...}` grammar in `MapConfigSource.interpolated`: `${NAME}` takes the value of `NAME` from the
variables source, `${NAME:-fallback}` uses the fallback when `NAME` is missing or empty, and `$${`
is the literal text `${`. A `$` not followed by `{` is plain text. Replacement text is not scanned
again and references do not nest.

## Rules

Always:

- Build a source once and keep it. Every source is immutable and safe to read from many threads.
  A change to the map, the file or the environment after the build is not seen; build a new source.
- Build the config tree once at startup and pass it to read-only code as a `ConfigSource`. A change
  to a source file needs a restart to apply. `set`, `setAll`, `prepend` and `push` are for tests and
  rare run-time changes; the write rules are in Entry points.
- Read through the `ConfigSource` getters: `get`, `require`, `getString`, `getInt`, `getLong`,
  `getDouble`, `getBoolean`, `getEnum`, `getDuration` and `getStringList`. The typed getters return
  an `Optional`, empty for a missing key. `require` throws instead.
- Expect a stored `null` to read as empty, the same as a missing key: use `orElse` for a default.
  `has` still returns `true` for it. Only `set(key, null)` stores a `null`; `of(Map)` leaves it out.
- Use dot names such as `db.host`. A key is walked segment by segment. An empty key, an empty
  segment (`a..b`, a leading or trailing dot) is malformed and throws.
- Expect every source to keep a value and the names below it: `FOO` and `FOO.BAR` are two names.
  No source throws `CONFIG_KEYS_CLASH`. The repository throws it, from `setAll` when one key lies
  below another and from `of(env, files...)` when two `ConfigFile` objects share a key.
- Hand a plug-in or a sub-part its branch with `snapshot(prefix)`, never your own scoped view class.
  It returns a read-only `ConfigSource` over one branch: keys are relative to the prefix, every
  read works on it (`get`, `require`, the typed getters, `keys`, `getStringList`), and an error
  names the full key (prefix, a dot, the key). `maxKeyDepth()` is the parent's and the depth counts
  the prefix plus the key. `prefix()` names the branch, empty for a whole source, and
  `snapshot("")` is the whole source. Values are fixed at the call: a later `set`, `setAll`,
  `prepend` or `push` on `MapConfigRepository` is not seen, so take a new snapshot to see it.
  `MapConfigRepository` shares its current tree and copies nothing; `LayeredConfigSource` fixes
  each layer at its own moment; `MapConfigSource` is fixed after the build anyway. A missing
  prefix, a prefix that holds only a value and a stored `null` give an empty source, with no
  error; the value stays readable on the parent. A list prefix gives the children `0` to `n-1`.
  The result is never a `ConfigRepository` and has no write method. There is no new error code.
- Expect `LayeredConfigSource` to be a plain overwrite: the first layer that has a name wins, names
  from all layers merge, and `getStringList` asks one layer. There are no list or map rules and no
  check at build.
- Use `MapConfigSource.system()` names exactly as the environment has them. There is no case folding and no
  `_` to `.` mapping, so `get("db.host")` never finds `DB_HOST`. To read an environment name as a
  config key, put the environment under `MapConfigSource.interpolated` as the variables source, or
  read `env.getString("DB_HOST")` yourself and put the value under your own config key.
- Expect `MapConfigSource.system()` not to fail on bad environment names. It skips only names that
  are not valid keys; read `skippedNames()` to see what was skipped. `MapConfigSource.of(Map)` is strict and throws.
- Expect `MapConfigSource.interpolated(source, variables)` to resolve every value at build, so a
  bad reference fails there and not at the first read.
- Expect every read and write to check key depth: a key or prefix with more segments than
  `maxKeyDepth()` throws `CONFIG_KEY_TOO_DEEP`. The limit is 32 by default. Set it with
  `config.max_key_depth` (environment `CONFIG_MAX_KEY_DEPTH`, range 3 to 1024) through
  `ConfigConfigFile` passed to `MapConfigRepository.of(env, ...)`. A layered or interpolating source
  uses the smallest limit of the sources under it.
- Catch `DiwanContractsConfigException` (diwan-contracts) for key and value problems, its case
  class such as `DiwanContractsConfigKeyTooDeepException` for a deep key, the specific exception
  class of this library (`DiwanConfigReadFailedException`, `DiwanConfigInterpolationSyntaxException`,
  `DiwanConfigInterpolationVariableMissingException`, `DiwanConfigFileNullResultException`,
  `DiwanConfigLimitOutOfRangeException`) for its errors, or `DiwanException` for the errors of every
  Diwan package. `DiwanConfigException` is the abstract base: catch it to handle the library's errors
  at once; it is never thrown itself. All are unchecked. Catch the class, not the code; the code is
  for logs and support. The codes:
  - `diwan.config.READ_FAILED` (context `source`): a properties file or resource is missing or
    cannot be read or decoded. The context holds the file or resource name without a directory.
  - `diwan.config.INTERPOLATION_SYNTAX` (context `key`): a `${...}` reference is unclosed, nested,
    empty or has a malformed name.
  - `diwan.config.INTERPOLATION_VARIABLE_MISSING` (context `key`, `variable`): `${NAME}` has no
    fallback and the variables source has no `NAME`.
  - `CONFIG_KEY_MALFORMED` comes from diwan-contracts (`DiwanContractsConfigKeyMalformedException`).
  - `CONFIG_KEY_TOO_DEEP` comes from diwan-contracts (`DiwanContractsConfigKeyTooDeepException`): a
    key or prefix has more segments than the source's `maxKeyDepth()`.
  - `diwan.config.LIMIT_OUT_OF_RANGE` (`DiwanConfigLimitOutOfRangeException`; context `key`, `min`,
    `max`): `config.max_key_depth` is outside 3 to 1024.
  - `diwan.config.NULL_CONFIG_FILE_RESULT` (context `file`, `member`): a `ConfigFile` returns `null`
    from `key()` or `values(env)`.
  - The repository also throws the contracts codes `CONFIG_KEYS_CLASH`, `CONFIG_UNSUPPORTED_VALUE`
    (a float or short, or a key below a list index), `CONFIG_SET_CONFLICT` (a write below a single
    value or a stored `null`, or a non-index or past-the-end list position) and `CONFIG_NOT_A_LIST`.
- Expect messages, context and `toString` to name keys, variable names and file names, and never a
  configuration value.

Never:

- Never put a secret in code or in a properties file you commit. Read it from the environment or a
  file outside the repository.
- Never print or log a value in a message of your own that you read with `require`; the library's
  own messages hold no value, so keep yours the same.
- Never change a map after passing it to a source and expect the source to follow. It was copied.
- Never rely on `MapConfigSource.system()` being case-insensitive, even on Windows.
- Never use reflection or annotations to load configuration through this library; there is none.
- Never store a `float` or a `short`: the repository refuses them with `CONFIG_UNSUPPORTED_VALUE`.
  Write `1.5`, not `1.5f`. Accepted scalars are `String`, `Integer`, `Long`, a finite `Double`,
  `Boolean`, an enum constant and a non-negative `Duration`.
- Never look for `getMany` on the repository; there is none. Read each key with `get`.
- Never write a second `ConfigSource` for a job one of these sources already does.

## Docs

The guides are in https://github.com/diwan-dev/diwan-docs under `docs/en/config/`. The Javadoc is
the exact reference for every type. A skill that matches the task is in `skills/`:
`diwan-config-usage` for writing code and `diwan-config-report-issue` for reporting a bug.
