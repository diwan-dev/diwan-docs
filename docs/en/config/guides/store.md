# Repository { #repository }

`MapConfigRepository` is the config tree of your application. It holds the values of every package
in one tree of dot keys, and it is itself a `ConfigSource`, so all the typed getters of
[Config](../../contracts/config.md#read-typed-values) work on it. It implements the `ConfigRepository`
contract, which adds `has`, `set`, `setAll`, `prepend`, `push` and `toMap`. The rules of those
methods are in the contracts docs, [The repository](../../contracts/config.md#the-repository), and are
not repeated here.

The [sources](source.md) are the input side: they hold names such as `DB_HOST`. The repository is
the output side: each package's `ConfigFile` reads the names it needs from the sources and the
repository keeps the result under the package's own key, such as `database.host`.

## Build it { #build-it }

### From config files { #of-env-files }

`MapConfigRepository.of(env, files...)` takes a `ConfigSource` with the environment and one or more
`ConfigFile` objects. A source alone does not compile, because without a file the repository would have
no keys. A `ConfigFile` names its top key with `key()` and returns its nested map
of values with `values(env)`. The repository calls `key()` and `values(env)` once for each file and
stores the map under that key. Files are never merged: every file has its own key, and two files
with the same key fail with `CONFIG_KEYS_CLASH`.

A config file reads from the environment with literal defaults:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class DatabaseConfig implements ConfigFile {
        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            return Map.of(
                    "host", env.get("DB_HOST").orElse("localhost"),
                    "port", env.getInt("DB_PORT").orElse(5432),
                    "pool", Map.of("size", env.getInt("DB_POOL_SIZE").orElse(10)));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class DatabaseConfig : ConfigFile {
        override fun key(): String = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to env.get("DB_HOST").orElse("localhost"),
            "port" to env.getInt("DB_PORT").orElse(5432),
            "pool" to mapOf("size" to env.getInt("DB_POOL_SIZE").orElse(10)),
        )
    }
    ```

Build the repository from the environment of the [previous page](../getting-started.md) and the files:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config =
            MapConfigRepository.of(MapConfigSource.environment(), new DatabaseConfig());

    int port = config.getInt("database.port").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(MapConfigSource.environment(), DatabaseConfig())

    val port: Int = config.getInt("database.port").orElse(5432)
    ```

The `env` argument is required, even when you pass no file. A `null` file, or a `null` result of
`key()` or `values(env)`, is a mistake of the file: a `null` result fails with
`NULL_CONFIG_FILE_RESULT`, thrown as `DiwanConfigFileNullResultException`. An exception thrown inside `values(env)` reaches you unchanged.

### From a map { #of-map }

`MapConfigRepository.of(map)` builds the tree from a nested map. Keys are single segments, never
dotted, and a nested map is a level of the tree:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(Map.of(
            "app", Map.of("name", "Billing", "debug", false),
            "hosts", List.of("a.example.org", "b.example.org")));

    String name = config.get("app.name").orElse("");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        mapOf(
            "app" to mapOf("name" to "Billing", "debug" to false),
            "hosts" to listOf("a.example.org", "b.example.org"),
        )
    )

    val name: String = config.get("app.name").orElse("")
    ```

The map is copied once when the repository is built. Later changes to your map do not reach the
repository. The accepted values are the ones listed in the contracts docs: `String`, `Int`, `Long`,
`Double`, `Boolean`, an enum constant, a non-negative `Duration`, and a list of those. A key that
is empty or has a dot fails with `CONFIG_KEY_MALFORMED`, and a value outside the accepted forms
fails with `CONFIG_UNSUPPORTED_VALUE`.

The tree keeps the order of your map: `toMap()` returns the maps in the order they were written.
Pass a map with a defined order, such as a `LinkedHashMap` or `mapOf`. A `HashMap` or a
`Properties` gives no defined order. The same holds for `setAll`: it writes the entries in the
order of the map, and with an unordered map the result has no defined shape where one entry decides
how another is written. The keys that `keys(prefix)` returns stay sorted, at O(n log n) per call.
A write on a key that has children replaces it, and a stored list is written by index: an index
inside the list replaces the item, and the list size appends.

### Empty { #empty }

`MapConfigRepository.empty()` returns a new repository with no keys, to be filled with `set` and
`setAll`, usually in a test:

=== "Java"

    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.empty();
    config.set("app.name", "Billing");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.empty()
    config.set("app.name", "Billing")
    ```

## Several env sources { #several-env-sources }

`of(env, files...)` takes one environment. To read from several, build one source with
`LayeredConfigSource` and pass that. The first source that has a name answers:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource file = MapConfigSource.propertiesFromClasspath("env.properties");
    ConfigSource env = LayeredConfigSource.of(MapConfigSource.environment(), file);

    MapConfigRepository config = MapConfigRepository.of(env, new DatabaseConfig());
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository
    import org.aristonis.diwan.contracts.config.ConfigSource

    val file: ConfigSource = MapConfigSource.propertiesFromClasspath("env.properties")
    val env: ConfigSource = LayeredConfigSource.of(MapConfigSource.environment(), file)

    val config = MapConfigRepository.of(env, DatabaseConfig())
    ```

## Values are read at startup { #read-at-startup }

The repository reads its values once, when you build it. A change to the environment or to a file
after that is not seen: restart the application to apply it. A repository is a handle on one
tree, so build it once at startup and pass it around.

`set`, `setAll`, `prepend` and `push` are for tests and for rare changes at run time. Their rules
are in [The repository](../../contracts/config.md#the-repository) of the contracts docs.

## Read it { #read-it }

The reads are the ones of `ConfigSource`. A missing key gives an empty `Optional`, and `orElse`
gives the default:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import java.util.Set;

    String host = config.get("database.host").orElse("localhost");
    int port = config.getInt("database.port").orElse(5432);
    List<String> hosts = config.getStringList("hosts");
    Set<String> names = config.keys("database");
    Map<String, Object> all = config.toMap();
    ```

=== "Kotlin"

    ```kotlin
    val host: String = config.get("database.host").orElse("localhost")
    val port: Int = config.getInt("database.port").orElse(5432)
    val hosts: List<String> = config.getStringList("hosts")
    val names: Set<String> = config.keys("database")
    val all: Map<String, Any> = config.toMap()
    ```

- `keys(prefix)` lists the names one level below the prefix. The empty prefix lists the top level.
- `getStringList(key)` returns an empty list for a key with nothing stored, and fails with
  `CONFIG_NOT_A_LIST` for a key that holds a single value or a map that is not a list.
- `toMap()` returns the tree as nested maps and lists, in the order they were written. It is a snapshot: a later write does not
  change a map you already hold, and you cannot change the maps and lists it returns.

## Pass it as ConfigSource { #pass-as-config-source }

Code that only reads should ask for a `ConfigSource`, not for the repository. Then it cannot write,
and a test can hand it any source:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.config.ConfigSource;

    static String describe(ConfigSource config) {
        return config.get("app.name").orElse("unnamed");
    }

    String text = describe(config);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource

    fun describe(config: ConfigSource): String = config.get("app.name").orElse("unnamed")

    val text = describe(config)
    ```

## Read a branch { #read-a-branch }

`snapshot(prefix)` returns a read-only `ConfigSource` over one branch of the tree. Use it to give a
plug-in or a sub-part only its own settings:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource db = config.snapshot("database.connections.main");
    String host = db.getString("host").orElse("localhost");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource

    val db: ConfigSource = config.snapshot("database.connections.main")
    val host = db.getString("host").orElse("localhost")
    ```

The rules:

- Keys are relative to the prefix: `db.getString("host")` reads `database.connections.main.host`.
  Every read works on it: `get`, `require`, the typed getters, `keys` and `getStringList`.
- An error names the full key. A missing `host` read with `require` fails naming
  `database.connections.main.host`.
- `maxKeyDepth()` is the repository's. The depth of a read counts the prefix plus the key.
- `prefix()` names the branch. It is empty for a whole source, and `snapshot("")` is the whole
  source.
- The values are fixed at the call. The snapshot shares the tree the repository holds at that
  moment and copies nothing. A later `set`, `setAll`, `prepend` or `push` is not seen: take a new
  snapshot to see a change.
- A prefix that is missing, that holds only a value, or that holds a stored `null` gives an empty
  source, not an error. The value stays readable on the repository. A prefix that holds a list gives
  the children `0` to `n-1`.
- The result is never a `ConfigRepository`: it has no write methods.
- It adds no error code. A malformed or too deep prefix fails like any other key.

## Read several keys { #read-several-keys }

There is no method that reads many keys at once. Read them in a loop and keep the result in a map.
Use `orElse(null)` for a key that may be missing, and a map that accepts `null` values:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;

    List<String> keys = List.of("database.host", "database.port", "app.name");
    Map<String, String> values = new LinkedHashMap<>();
    for (String key : keys) {
        values.put(key, config.get(key).orElse(null));
    }
    ```

=== "Kotlin"

    ```kotlin
    val keys = listOf("database.host", "database.port", "app.name")
    val values = LinkedHashMap<String, String?>()
    for (key in keys) {
        values[key] = config.get(key).orElse(null)
    }
    ```

## Null leaves and empty maps { #null-leaves }

When you build from a map, a `null` leaf and an empty nested map are left out: the key is not set,
as if you had not written it. An empty list stays, and `getStringList` returns an empty list for
it. A `null` is stored only when you call `set(key, null)`, as the next section shows.

=== "Java"

    ```java
    import java.util.HashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    Map<String, Object> tree = new HashMap<>();
    tree.put("a", null);
    tree.put("b", Map.of());
    tree.put("c", List.of());

    MapConfigRepository config = MapConfigRepository.of(tree);
    boolean hasA = config.has("a"); // false
    boolean hasB = config.has("b"); // false
    boolean hasC = config.has("c"); // true
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val tree = hashMapOf<String, Any?>(
        "a" to null,
        "b" to mapOf<String, Any>(),
        "c" to listOf<String>(),
    )

    val config = MapConfigRepository.of(tree)
    val hasA = config.has("a") // false
    val hasB = config.has("b") // false
    val hasC = config.has("c") // true
    ```

## Stored null, missing, empty string and branch { #stored-null }

`get` and `has` answer differently for four cases. Take a repository where `set("n", null)` was
called, `x` was never written, `e` holds the empty string, and `b.c` holds a value:

| Case | Key | `has` | `get` |
|---|---|---|---|
| Stored null | `n` | `true` | empty |
| Missing | `x` | `false` | empty |
| Empty string | `e` | `true` | `Optional.of("")` |
| Branch (has keys below) | `b` | `true` | empty |

`get` gives an empty result for a stored null, so `orElse` gives your default, and `has` stays
`true` so you can tell the key was written. The result is
never the text `null`.

## Kotlin and the Float trap { #float-trap }

In Kotlin, `1.5f` is a `Float`, and a `Float` is not an accepted value. The repository refuses it
with `CONFIG_UNSUPPORTED_VALUE`. Write `1.5`, which is a `Double`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository ok = MapConfigRepository.of(Map.of("ratio", 1.5));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val ok = MapConfigRepository.of(mapOf("ratio" to 1.5))
    // mapOf("ratio" to 1.5f) fails with CONFIG_UNSUPPORTED_VALUE
    ```

## Thread safety { #thread-safety }

Any number of threads can read and write the same repository at the same time without a lock of
yours. A read sees the state before a write or the state after it, never a mix. Each write takes
effect as a whole: a write that fails changes nothing. The map from `toMap()` is a snapshot of the
state at the moment of the call.

## Key depth limit { #key-depth-limit }

A key has a fixed number of segments: `database.pool.size` has three. The repository refuses a key or
a prefix with more segments than its limit, in a build, a read or a write. A list index counts as one
segment, so `hosts.0.name` has three.

Without a config file or a `config.max_key_depth` entry in the map, the limit is 32. The key is
`config.max_key_depth`, which `ConfigConfigFile` reads from the environment name
`CONFIG_MAX_KEY_DEPTH`; its type, default and range are in
[Configuration keys](../reference/configuration.md). The repository reads the limit once, when it
is built: from the config file passed to `of(env, files...)`, or from the map passed to `of(Map)`.
Without `new ConfigConfigFile()` among the files, the environment name is ignored.
The value must be a whole number from 3 to 1024.

The limit is fixed for the life of the repository. A later `set("config.max_key_depth", 100)` stores
the value, but the limit stays the one read at build; `maxKeyDepth()` returns the limit in force.

To change the default in code, copy `ConfigConfigFile` into your own config folder and change the
literal. Pass your copy in place of the package's file, never next to it: two files with the key
`config` fail with `CONFIG_KEYS_CLASH`. The Java and Kotlin copies below use 64 as the default:

=== "Java"

    ```java
    package com.example.app.config;

    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class AppConfigConfigFile implements ConfigFile {
        @Override
        public String key() {
            return "config";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> values = new LinkedHashMap<>();
            values.put("max_key_depth", env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64));
            return values;
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppConfigConfigFile : ConfigFile {
        override fun key(): String = "config"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "max_key_depth" to env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64),
        )
    }
    ```

Pass the copy to the repository like any other config file:

=== "Java"

    ```java
    import com.example.app.config.AppConfigConfigFile;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config =
            MapConfigRepository.of(MapConfigSource.environment(), new AppConfigConfigFile());
    ```

=== "Kotlin"

    ```kotlin
    import com.example.app.config.AppConfigConfigFile
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(MapConfigSource.environment(), AppConfigConfigFile())
    ```

The limit can fail in three ways:

- A key or a prefix with more segments than the limit fails with `CONFIG_KEY_TOO_DEEP` (`USAGE`), in a
  build, a read or a write. A refused write changes nothing.
- A limit outside 3 to 1024 fails the build with `LIMIT_OUT_OF_RANGE` (`CONFIG`). The context keys are
  `key`, `min` and `max`; the value that was read is never in the message.
- An environment value that is not a whole number fails the build with `CONFIG_VALUE_INVALID`.

## Errors { #errors }

Every error is a Diwan Contracts config exception (a subclass of `DiwanContractsConfigException`) unless noted. Most are `USAGE`
errors: fix the call. `CONFIG_SET_CONFLICT`, `CONFIG_NOT_A_LIST` and `LIMIT_OUT_OF_RANGE` are `CONFIG`
errors: fix the settings or the stored state. The context names keys, never a value. The full tables are in [Errors](../errors.md).

| Code | When the repository raises it |
|---|---|
| `CONFIG_KEY_MALFORMED` | A key is empty or has an empty segment, in a map, in a read or in a write. A name in a nested map holds a dot. A `key()` with a dot, a space or a control character. |
| `CONFIG_KEY_TOO_DEEP` | A key or a prefix has more segments than the limit, or a map is nested deeper than the limit or holds itself, in a build, a read or a write. See [Key depth limit](#key-depth-limit). |
| `CONFIG_UNSUPPORTED_VALUE` | A value outside the accepted forms (such as a Kotlin `Float`), a key that is not text, or a key below a list index (a list holds no map and no list). |
| `CONFIG_KEYS_CLASH` | Two config files with the same `key()`, or two keys on one path in `setAll`. |
| `CONFIG_SET_CONFLICT` | A write below a single value or a stored null, or at a position of a stored list that is not an index or is past the end of the list. |
| `CONFIG_NOT_A_LIST` | `getStringList`, `prepend` or `push` on a key that is not a list. |
| `NULL_CONFIG_FILE_RESULT` | `key()` or `values(env)` of a config file returned `null`. This code is in the `diwan.config` namespace and is raised as a `DiwanConfigFileNullResultException`. |
| `LIMIT_OUT_OF_RANGE` | The key depth limit read at build is outside 3 to 1024. This code is in the `diwan.config` namespace and is raised as a `DiwanConfigLimitOutOfRangeException`. |

The typed reads add the conversion codes of [Config](../../contracts/config.md#errors), such as
`CONFIG_VALUE_INVALID`.

## Next steps

- [Sources](source.md): the rules of each source.
- [Errors](../errors.md): all the codes of this package.
