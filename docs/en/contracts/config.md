# Config

The config contracts describe where a Diwan library reads its settings from. They give one way to
ask for a value by a dot-separated key and get it back as a typed result, without knowing whether
the settings come from a file, the environment or a map in memory.

They live in package `org.aristonis.diwan.contracts.config`. They were added in 0.3.0.

## The types

| Type | What it is |
|---|---|
| `ConfigSource` | A read-only source of values. An implementation writes three methods, `get`, `keys` and `snapshot`. Every typed read is built on `get` and `keys`. |
| `ConfigRepository` | A `ConfigSource` that can also be changed at run time while other threads read it. It adds `has`, `set`, `setAll`, `prepend`, `push` and `toMap`. |
| `ConfigKeys` | Static checks for keys, prefixes and list indexes, and `join` and `joinPrefix` for a snapshot. Implementations call them first. |
| `ConfigValues` | The value rules every repository calls: check and copy a written value, and give the native text of a scalar. It is for the author of a repository. |
| `ConfigFile` | The config definition of one package: its key and one nested map of every key with its default. |
| `DiwanContractsConfigException` | The abstract base of the config errors. Each error code has its own public final class in `org.aristonis.diwan.contracts.config.exception`. |

## Keys

A key looks like `database.connections.main.host`. These rules hold for every source:

- The dot is the only separator. A segment never contains a dot.
- A key with dots is always walked one segment at a time. It is never taken as a flat key that
  happens to contain dots.
- An empty key, or a key with an empty segment (`a..b`, `.a`, `a.`), is rejected with
  `CONFIG_KEY_MALFORMED`.
- `keys(prefix)` lists the names one level below a prefix. The empty prefix lists the top level.
  The names come in natural `String` order, which compares UTF-16 code units, so `"10"` comes
  before `"2"`.
- A `null` key or prefix fails at once with a `NullPointerException`.

For the keys `a.b.x`, `a.b.y.z` and `a.c`, the prefix `a` gives `b` and `c`, and the prefix `a.b`
gives `x` and `y`.

A source built from flat keys keeps both a key's value and the keys below it: with `a` = `x` and `a.b` = `y`, `get("a")` returns `x` and `keys("a")` lists `b`. A repository refuses that shape, and `setAll` reports `CONFIG_KEYS_CLASH`. `require` on a key that has only children and no value, or that holds a list, fails with `CONFIG_KEY_MISSING`, although `has` on a repository is `true` for the same key, so the two answers differ on purpose.

### Snapshot of a branch

`snapshot(prefix)` returns a read-only `ConfigSource` over one branch, so a package can take its own
part of the settings and read it without the prefix:

- The keys of the result are relative to the prefix. `snapshot(p).get(k)` acts like `get(p + "." + k)`
  on the source, and so does every other read, the typed reads and their errors included.
- An error names the full key, such as `database.connections.main.host`, never the relative key.
- `prefix()` gives the full dot-separated path of the branch. A root source has the empty prefix, and
  a snapshot of a snapshot joins the two prefixes.
- The result has the same `maxKeyDepth()` as the source. A key counts the prefix plus the key, so a
  prefix at the limit is valid and every key below it is too deep.
- The empty prefix gives the whole source. A `null` prefix fails with a `NullPointerException`, and a
  malformed or too deep prefix fails like the prefix of `keys`.
- A prefix that is missing, holds only a value or holds a stored `null` gives an empty source. No
  error code is added for it.
- The value of the prefix itself stays on the parent: with `a` = `x` and `a.b` = `y`, the snapshot of
  `a` has `b` and the value `x` is read with `get("a")` on the source.
- The values are fixed at the call. A later change of the source never shows in the result. To see
  it, take a new snapshot. Take the snapshot where its values are used, not once at startup.

=== "Java"
    ```java
    ConfigSource main = source.snapshot("database.connections.main");

    String prefix = main.prefix();            // database.connections.main
    String host = main.require("host");       // reads database.connections.main.host
    // main.require("port") fails with a message that names database.connections.main.port
    ```
=== "Kotlin"
    ```kotlin
    val main: ConfigSource = source.snapshot("database.connections.main")

    val prefix: String = main.prefix()        // database.connections.main
    val host: String = main.require("host")   // reads database.connections.main.host
    // main.require("port") fails with a message that names database.connections.main.port
    ```

### Key depth

A key or prefix holds at most `maxKeyDepth()` segments. `ConfigSource.DEFAULT_MAX_KEY_DEPTH` is 32,
and an implementation can set another value from 3 to 1024 in its own configuration. Every read and
write refuses a longer key or prefix with `CONFIG_KEY_TOO_DEEP` before it reads anything. A key of
exactly the limit works. A list index counts as a segment: a list's elements are read as `key.0`,
`key.1` and so on, so `set(key, List)` is refused when `key` already has the limit's segments. A
malformed key is still reported first, as `CONFIG_KEY_MALFORMED`.

=== "Java"
    ```java
    import java.util.Collections;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.exception.DiwanContractsConfigKeyTooDeepException;

    static void readDeep(ConfigSource source) {
        String deep = String.join(".", Collections.nCopies(source.maxKeyDepth() + 1, "a"));
        try {
            source.get(deep);
        } catch (DiwanContractsConfigKeyTooDeepException e) {
            System.out.println("limit " + source.maxKeyDepth());
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.exception.DiwanContractsConfigKeyTooDeepException

    fun readDeep(source: ConfigSource) {
        val deep: String = List(source.maxKeyDepth() + 1) { "a" }.joinToString(".")
        try {
            source.get(deep)
        } catch (e: DiwanContractsConfigKeyTooDeepException) {
            println("limit " + source.maxKeyDepth())
        }
    }
    ```

## Read typed values

`get(key)` returns the stored text as an `Optional<String>`. A missing key gives an empty result.
An empty string is a value, so it is returned as `Optional.of("")`. A key that has only children
and no value of its own is empty, and `keys` still lists those children.

The named getters turn the text into a typed value. Each returns an `Optional`, empty when the key
has no value. `require(key)` returns the text and throws when there is none. Use the named getters
first. From Kotlin, call `getInt("x")`, not `get("x", Int::class.java)`.

In a package these reads live inside its `ConfigFile`, which reads the environment by exact name; the
literal in `orElse` is the key's one default (see [Config file](#config-file)). Code that reads the
package's copied map adds no default of its own.

A value that only one connection or store needs is the exception: it may stay text in the map, and the
typed getters convert it when it is used. A bad value then never stops an application that does not use it.

=== "Java"
    ```java
    import java.time.Duration;
    import java.util.List;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    enum LogLevel { DEBUG, INFO, WARN }

    static void read(ConfigSource env) {
        String host = env.getString("database.host").orElse("localhost");
        int port = env.getInt("database.port").orElse(5432);
        long maxRows = env.getLong("database.maxRows").orElse(1000L);
        double ratio = env.getDouble("pool.ratio").orElse(0.5);
        boolean isEnabled = env.getBoolean("cache.enabled").orElse(false);
        Duration timeout = env.getDuration("database.timeout").orElse(Duration.ofSeconds(5));
        LogLevel level = env.getEnum("log.level", LogLevel.class).orElse(LogLevel.INFO);
        List<String> servers = env.getStringList("cache.servers");
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.contracts.config.ConfigSource

    enum class LogLevel { DEBUG, INFO, WARN }

    fun read(env: ConfigSource) {
        val host: String = env.getString("database.host").orElse("localhost")
        val port: Int = env.getInt("database.port").orElse(5432)
        val maxRows: Long = env.getLong("database.maxRows").orElse(1000L)
        val ratio: Double = env.getDouble("pool.ratio").orElse(0.5)
        val isEnabled: Boolean = env.getBoolean("cache.enabled").orElse(false)
        val timeout: Duration = env.getDuration("database.timeout").orElse(Duration.ofSeconds(5))
        val level: LogLevel = env.getEnum("log.level", LogLevel::class.java).orElse(LogLevel.INFO)
        val servers: List<String> = env.getStringList("cache.servers")
    }
    ```

The general form `get(key, type)` accepts the same classes as the named getters: `String`, `int`,
`long`, `double`, `boolean` (each also as its boxed class), `Duration` and any enum type. A class
outside that set, such as `List`, fails with `CONFIG_UNSUPPORTED_TYPE` before the key is read.

### The rule for each type

The text must match the rule exactly. Anything else fails with `CONFIG_VALUE_INVALID`. A value is
never cut, rounded or guessed.

| Read | Accepted text | Rejected |
|---|---|---|
| `getString` | Any text, including the empty string. | Nothing. |
| `getInt` | An optional minus sign and ASCII digits, in the `int` range. `007` reads `7`. | A plus sign, spaces, digits of other scripts, hex, a type suffix, a decimal point, a value out of range. |
| `getLong` | The same grammar, in the `long` range. | The same list. |
| `getDouble` | An optional minus sign, ASCII digits, an optional fraction, an optional exponent. | A plus sign, spaces, hex, a type suffix, `NaN`, `Infinity`, a value that overflows to infinity, a non-zero value that underflows to zero. |
| `getBoolean` | `true` or `false` in any ASCII letter case. | `yes`, `1`, `on` and every other word. |
| `getEnum` | A constant name, compared without regard to ASCII letter case. | A text that names no constant. An enum with two constants whose names differ only by case fails with `CONFIG_ENUM_AMBIGUOUS`. |
| `getDuration` | An ISO-8601 duration in capital letters without a sign, such as `PT5S` or `P1DT2H`. | `5s`, lower case, a comma fraction, a negative duration. |

The accepted forms may grow in a later release. A form rejected today may be accepted later, never
the other way round.

### Exact decimals

`getDouble` returns a binary `double`, which cannot hold every decimal exactly. For money or any
other exact decimal, read the `String` with `getString` or `require` and convert it yourself.
Diwan does not read decimals as a typed value.

=== "Java"
    ```java
    import java.math.BigDecimal;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    static BigDecimal readPrice(ConfigSource config) {
        return new BigDecimal(config.require("shop.price"));
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.math.BigDecimal
    import org.aristonis.diwan.contracts.config.ConfigSource

    fun readPrice(config: ConfigSource): BigDecimal {
        return BigDecimal(config.require("shop.price"))
    }
    ```

### Lists

A list reads as indexed children: `servers.0`, `servers.1`, up to `servers.n-1`, with no gap and
each index in canonical form. `getStringList("servers")` returns the element texts in numeric index
order, so `servers.10` comes after `servers.2`. The result is never `null` and is unmodifiable. A
repository stores a list as a `List`.

- The text of each child is one element. It is never split on commas, so `a,b` is one element.
- A key with neither a value nor children gives an empty list.
- A key that holds a single value is not a list. It fails with `CONFIG_NOT_A_LIST`, and so do a gap,
  an index with a leading zero such as `01`, a negative index, a child that is not an index, and a
  child that has no text.

## Errors

`DiwanContractsConfigException` is abstract and extends `DiwanException`, so it carries the code,
the kind and the context described in [Errors](errors.md). Each code has its own public final class
in `org.aristonis.diwan.contracts.config.exception`, built with `new`, and a catch of the base
covers all of them. The codes belong to `DiwanContractsErrorCode`, namespace `diwan.contracts`.

| Code | Class | Kind | When |
|---|---|---|---|
| `CONFIG_KEY_MISSING` | `DiwanContractsConfigKeyMissingException` | `CONFIG` | `require` found no value. |
| `CONFIG_VALUE_INVALID` | `DiwanContractsConfigValueInvalidException` | `CONFIG` | The stored text does not fit the asked type. |
| `CONFIG_NOT_A_LIST` | `DiwanContractsConfigNotAListException` | `CONFIG` | The key does not hold a well-formed list. |
| `CONFIG_SET_CONFLICT` | `DiwanContractsConfigSetConflictException` | `CONFIG` | A write would put a key below a single value or a stored `null`, or write a list index that is negative, not canonical or past the end of the list. |
| `CONFIG_UNSUPPORTED_TYPE` | `DiwanContractsConfigUnsupportedTypeException` | `USAGE` | The asked class is not supported. |
| `CONFIG_UNSUPPORTED_VALUE` | `DiwanContractsConfigUnsupportedValueException` | `USAGE` | A write gave a value outside the accepted forms. |
| `CONFIG_KEY_TOO_DEEP` | `DiwanContractsConfigKeyTooDeepException` | `USAGE` | A key, prefix or written tree has more segments than `maxKeyDepth()`. |
| `CONFIG_KEY_MALFORMED` | `DiwanContractsConfigKeyMalformedException` | `USAGE` | The key or prefix is empty or has an empty segment. |
| `CONFIG_KEYS_CLASH` | `DiwanContractsConfigKeysClashException` | `USAGE` | Two keys of one `setAll` map lie on one path, such as `a` and `a.b`. |
| `CONFIG_ENUM_AMBIGUOUS` | `DiwanContractsConfigEnumAmbiguousException` | `USAGE` | An enum type has two constants whose names differ only by case. |
| `CONFIG_ENUM_UNAVAILABLE` | `DiwanContractsConfigEnumUnavailableException` | `CONFIG` | The constants of an enum type cannot be listed, because a shrinker removed `values()`. |

A `CONFIG` error means the settings are wrong, so fix the config. A `USAGE` error means the calling
code is wrong, so fix the code.

Errors are value-free. The message and the context name the key and the type, never the stored
text, because the text may be a password or a token. The error also has no cause attached, since
the text of a parse failure quotes its input.

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.DiwanContractsConfigException;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Map<String, Object> readTree(ConfigFile file, ConfigSource env) {
        try {
            return ConfigValues.copyTree(file.values(env));
        } catch (DiwanContractsConfigException e) {
            String code = e.errorCode().caseName();
            Object key = e.context().get("key");
            throw new IllegalStateException("Bad setting " + key + " (" + code + ")");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.DiwanContractsConfigException
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun readTree(file: ConfigFile, env: ConfigSource): Map<String, Any?> {
        try {
            return ConfigValues.copyTree(file.values(env))
        } catch (e: DiwanContractsConfigException) {
            val code = e.errorCode().caseName()
            val key = e.context()["key"]
            throw IllegalStateException("Bad setting $key ($code)")
        }
    }
    ```

## The repository

A `ConfigRepository` is every read of a `ConfigSource` plus these methods:

| Method | What it does |
|---|---|
| `has(key)` | Tells whether anything is stored under the key: a value, a stored `null`, a list or children. After `set("a.b", 1)`, `has("a")` is `true`. |
| `set(key, value)` | Stores one value and replaces what was there. The path is created when missing. |
| `setAll(map)` | Stores many values in one call, all or nothing. The keys are dot keys, so `servers.0` and `servers.1`, given in that order, write a list. It is the same as calling `set` for each entry in the map's order. |
| `prepend(key, value)` | Puts a scalar first in the list under the key. A missing key gets a new list. |
| `push(key, value)` | Puts a scalar last in the list under the key. |
| `toMap()` | Returns the content as a nested, unmodifiable copy with keys in write order. |
| `snapshot(prefix)` | Returns a read-only source over one branch, fixed at the call. A repository reads one root for it, so the result is never a mix of two writes. |

`prepend` and `push` copy the list, so each costs time in proportion to the list length. Building a long list by repeated `push` takes quadratic time. An index write such as `servers.1` copies the list too, so its cost grows with the list length, and `setAll` with index keys is no cheaper. To load many elements, build the list and call `set(key, List)`. A repository sets no limit on the length of a list or the number of keys, so the caller bounds its own input.

A repository accepts these values:

- a `String`, `Integer`, `Long`, finite `Double`, `Boolean`, any enum constant, or `Duration`;
- `null` for `set` and `setAll` only, which stores a `null`;
- a `List` of those scalars for `set` and `setAll` only, with no `null` element and no nested list.

Anything else, such as a `Map`, a custom object, a `float`, a `short`, `NaN` or an infinite
`double`, fails with `CONFIG_UNSUPPORTED_VALUE`. To write a nested map, use `setAll` with dot keys.

A stored scalar reads as its native text: an `Integer` as its digits, a `Boolean` as `true` or
`false`, an enum constant as its name, a `Duration` as its ISO-8601 text. So `30` stored as an
`Integer`, as a `Long` and as the text `"30"` give the same text, the same `int` and the same
`long`. The typed reads keep every rule above: a stored `3.5` read as an `int` fails and is never
cut.

A stored `null` reads as empty in `get` and in every typed read, never as the text `null`, while
`has` is `true` for it. A `null` is a value, so setting a key below it is a conflict.

In a tree a repository is built from, a `null` leaf and an empty map mean not set: `has` is `false`
and a key below can be set. An empty list is a stored empty list. This differs from
`set(key, null)`, which stores a `null`.

`set` copies a list, so changing the caller's list afterwards changes nothing in the repository.
`set` on a key that has children replaces the whole branch, a list included. A conflict stays only
below a single value or a stored `null`: `set("a.b", 1)` fails with `CONFIG_SET_CONFLICT` when `a`
holds a single value or a stored `null`. A write that fails changes nothing.

A key below a stored list is a write by index. An index from `0` to `size-1` replaces that element
and an index equal to the size appends. A larger index, a negative index, a segment that is not an
index and a bad form such as `01` or `+1` fail with `CONFIG_SET_CONFLICT`. The value goes
through the list item check first, so `null`, a `List` or a `Map` fails with
`CONFIG_UNSUPPORTED_VALUE`.

A node written through indexed keys becomes a `List` only when its keys arrive as `0` to `n-1` in
that order. Otherwise it is a map in write order. `setAll` is the same as calling `set` for each
entry in the iteration order of the map you give, all or nothing, with no numeric sort, so pass an
ordered map such as `LinkedHashMap`. A `HashMap` or `Map.of` gives no defined order. So
`setAll(w.0, w.2)` fails with `CONFIG_SET_CONFLICT`, and `setAll(w.1, w.0)` makes a map.

A list never holds a map. A key below a list index, such as `redis.0.host` or `s.0.a`, is refused
with `CONFIG_UNSUPPORTED_VALUE` by `set`, `setAll`, `prepend` and `push`. Use a name such as
`redis.primary.host`. `prepend` and `push` accept a stored list or a map whose keys are exactly
`0` to `n-1`, and store the result as a `List`; any other map fails with `CONFIG_NOT_A_LIST`. They
never write by index: `push("servers.2", x)` on a stored list fails with `CONFIG_UNSUPPORTED_VALUE`,
because a list holds no list.

=== "Java"
    ```java
    import java.time.Duration;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigRepository;

    static void change(ConfigRepository repository) {
        repository.set("cache.ttl", Duration.ofMinutes(5));
        repository.set("cache.servers", List.of("a", "b"));
        repository.setAll(Map.of("database.host", "localhost", "database.port", 5432));
        repository.push("cache.servers", "c");
        repository.prepend("cache.servers", "z");

        boolean isPresent = repository.has("cache");
        List<String> servers = repository.getStringList("cache.servers");
        Map<String, Object> snapshot = repository.toMap();
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.contracts.config.ConfigRepository

    fun change(repository: ConfigRepository) {
        repository.set("cache.ttl", Duration.ofMinutes(5))
        repository.set("cache.servers", listOf("a", "b"))
        repository.setAll(mapOf("database.host" to "localhost", "database.port" to 5432))
        repository.push("cache.servers", "c")
        repository.prepend("cache.servers", "z")

        val isPresent: Boolean = repository.has("cache")
        val servers: List<String> = repository.getStringList("cache.servers")
        val snapshot: Map<String, Any?> = repository.toMap()
    }
    ```

### Thread safety

A repository is safe to read and write from several threads with no locking by the caller. A read
that runs during a write sees the state before the write or the state after it, never a mix and
never an error. Writes are applied one after the other and none is lost: `push` from four threads
keeps every element. `getStringList`, `toMap` and `snapshot` each read one root, and a later write
never changes a map, list or snapshot already returned. A snapshot of a source is fixed at the call,
so it is safe to read from several threads.

### Implement a repository

A `ConfigRepository` adds `has`, `set`, `setAll`, `prepend`, `push` and `toMap` to the three methods of a
source, and its writes have no default. `ConfigValues` holds the value rules, so every repository
applies the same ones. It has three static calls:

- `copyForSet(key, value)` checks a value for `set` and `setAll` and returns the form to store. A list
  is copied once, so a later change of the caller's list is not seen.
- `checkElement(key, value)` does the same for the single scalar of `push` and `prepend`.
- `nativeText(key, scalar)` gives the text a read returns for a stored scalar.

A value outside the accepted forms fails with `CONFIG_UNSUPPORTED_VALUE`, and a `null` key fails with a
`NullPointerException`. Call `copyForSet` and `checkElement` before you take your lock, so a bad value
fails before anything changes. The list copy calls the `toArray` of the caller's list, which is code
you do not control. If it throws a `RuntimeException`, the exception reaches the caller unchanged and
nothing is stored.

The text of a `Double` is `Double.toString` of the running JDK, so `2.0E23` prints differently before
and after JDK 19. The number reads back the same.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Object storeValue(String key, Object value) {
        return ConfigValues.copyForSet(key, value);
    }

    static Object storeElement(String key, Object element) {
        return ConfigValues.checkElement(key, element);
    }

    static String textOf(String key, Object scalar) {
        return ConfigValues.nativeText(key, scalar);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun storeValue(key: String, value: Any?): Any? = ConfigValues.copyForSet(key, value)

    fun storeElement(key: String, element: Any?): Any? = ConfigValues.checkElement(key, element)

    fun textOf(key: String, scalar: Any): String = ConfigValues.nativeText(key, scalar)
    ```

## Implement a source

A `ConfigSource` needs three methods, `get`, `keys` and `snapshot`. Call `ConfigKeys.requireKey` or
`ConfigKeys.requirePrefix` first in each, so a malformed key is one error everywhere. Return empty
results, never `null`. Return the children in an unmodifiable sorted set.

For `snapshot`, check the prefix, share the map, keep the prefix, and return a source
over it. Build the full key with `ConfigKeys.join(prefix(), key)` and the full prefix with
`ConfigKeys.joinPrefix(prefix(), child)`, and name the full key in every error. The prefix of the
result is the full path of the branch.

This source reads flat dot keys from a map. A `null` value in the map is a stored `null` and reads
as empty:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import java.util.Optional;
    import java.util.Set;
    import java.util.TreeSet;
    import org.aristonis.diwan.contracts.config.ConfigKeys;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public final class MapSource implements ConfigSource {
        private final Map<String, String> values;
        private final String prefix;

        public MapSource(Map<String, String> values) {
            this(Collections.unmodifiableMap(new LinkedHashMap<>(values)), "");
        }

        private MapSource(Map<String, String> values, String prefix) {
            this.values = values;
            this.prefix = prefix;
        }

        @Override
        public Optional<String> get(String key) {
            String full = ConfigKeys.join(prefix, key);
            ConfigKeys.requireKey(full, maxKeyDepth());
            return Optional.ofNullable(values.get(full));
        }

        @Override
        public Set<String> keys(String child) {
            String full = ConfigKeys.joinPrefix(prefix, child);
            ConfigKeys.requirePrefix(full, maxKeyDepth());
            String start = full.isEmpty() ? "" : full + ".";
            Set<String> names = new TreeSet<>();
            for (String stored : values.keySet()) {
                if (stored.startsWith(start)) {
                    String rest = stored.substring(start.length());
                    int dot = rest.indexOf('.');
                    names.add(dot < 0 ? rest : rest.substring(0, dot));
                }
            }
            return Collections.unmodifiableSet(names);
        }

        @Override
        public ConfigSource snapshot(String child) {
            String full = ConfigKeys.joinPrefix(prefix, child);
            ConfigKeys.requirePrefix(full, maxKeyDepth());
            return new MapSource(values, full);
        }

        @Override
        public String prefix() {
            return prefix;
        }

        @Override
        public String toString() {
            return "MapSource";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Collections
    import java.util.Optional
    import java.util.TreeSet
    import org.aristonis.diwan.contracts.config.ConfigKeys
    import org.aristonis.diwan.contracts.config.ConfigSource

    class MapSource private constructor(
        private val values: Map<String, String?>,
        private val prefix: String,
    ) : ConfigSource {

        constructor(values: Map<String, String?>) : this(
            Collections.unmodifiableMap(LinkedHashMap(values)),
            "",
        )

        override fun get(key: String): Optional<String> {
            val full = ConfigKeys.join(prefix, key)
            ConfigKeys.requireKey(full, maxKeyDepth())
            return Optional.ofNullable(values[full])
        }

        override fun keys(prefix: String): Set<String> {
            val full = ConfigKeys.joinPrefix(this.prefix, prefix)
            ConfigKeys.requirePrefix(full, maxKeyDepth())
            val start = if (full.isEmpty()) "" else "$full."
            val names = TreeSet<String>()
            for (stored in values.keys) {
                if (stored.startsWith(start)) {
                    val rest = stored.substring(start.length)
                    val dot = rest.indexOf('.')
                    names.add(if (dot < 0) rest else rest.substring(0, dot))
                }
            }
            return Collections.unmodifiableSet(names)
        }

        override fun snapshot(prefix: String): ConfigSource {
            val full = ConfigKeys.joinPrefix(this.prefix, prefix)
            ConfigKeys.requirePrefix(full, maxKeyDepth())
            return MapSource(values, full)
        }

        override fun prefix(): String = prefix

        override fun toString(): String = "MapSource"
    }
    ```

Rules for every implementation:

- `toString` never contains a configuration value.
- The instance is safe for concurrent reads with no locking by the caller.
- A stored `null` reads as empty everywhere.
- Every typed read derives from `get`, so a source that stores text needs no other read method.
- A snapshot is fixed at the call and reports the full path of its branch from `prefix()`. This source shares its
  private copy of the values, so every snapshot is already fixed.

### Override `getStringList` in a changing source

The default `getStringList` makes one call to `get` for the key, one to `keys` and one to `get` per
element, so `n + 1` reads for `n` elements. That is correct only when the source does not change
between those calls. A source that can change, including one that wraps a repository, must override
`getStringList` and build the list from one consistent state, so the list is never a mix of two writes. A source
that wraps a repository is a changing source. `ConfigRepository` declares the method again without a default for
this reason.

## Config file

A `ConfigFile` is the config definition of one package. It is a class the package ships, and it
holds every key the package reads together with the default of each key, in one place, written as
code. An application can read the class and copy it.

```java
public interface ConfigFile {
    String key();
    Map<String, Object> values(ConfigSource env);
}
```

- `key()` is the package prefix, one plain name such as `database`. It has no dot, no whitespace and
  no control character, and it gives the same text on every call.
- `values(env)` builds one nested map of every key the package reads. The map has the shape of
  `ConfigRepository.toMap()`: the keys are the first segments, a branch is a nested map, a list is a
  `List`, and the leaves are the types a repository accepts.

### Write a ConfigFile

Write one public, non-final class per package and build the whole map inside `values`.

- A default is a literal written in the class, such as `env.getInt("DB_PORT").orElse(5432)`. The
  literal is the one place the default lives.
- No value comes from a constant, a limit included: every value is written in the map, so a
  reader finds all of them in one place.
- The names you pass to `env` (`DB_PORT`) are lookups. The class reads each one by its exact name.
  They are not config keys, and the typed getters of `ConfigSource` are the only way the class reads
  the environment.
- A key with no default is left out of the map, or put as `null` in a `LinkedHashMap`, because
  `Map.of` cannot hold `null`.
- A correct `ConfigFile` never throws on an empty environment. It never calls `env.require()`. A
  required key fails in the package that is built from the file, not in the file itself.

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class DatabaseConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            return Map.of(
                "host", env.getString("DB_HOST").orElse("localhost"),
                "port", env.getInt("DB_PORT").orElse(5432),
                "pool", Map.of("max", env.getInt("DB_POOL_MAX").orElse(10)),
                "options", List.of("ssl", "pooled"),
                "maxRows", env.getInt("DB_MAX_ROWS").orElse(1000));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    open class DatabaseConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to env.getString("DB_HOST").orElse("localhost"),
            "port" to env.getInt("DB_PORT").orElse(5432),
            "pool" to mapOf("max" to env.getInt("DB_POOL_MAX").orElse(10)),
            "options" to listOf("ssl", "pooled"),
            "maxRows" to env.getInt("DB_MAX_ROWS").orElse(1000),
        )
    }
    ```

Config classes live in the `config` folder of the package root. This is organisation only, and
nothing checks it.

### Take a ConfigFile in a package

The package that takes a `ConfigFile` does two things. It checks that `file.key()` is its own prefix,
and it copies the tree once and reads only the copy:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Map<String, Object> readTree(ConfigFile file, ConfigSource env) {
        if (!"database".equals(file.key())) {
            throw new IllegalArgumentException("This is not the database config file");
        }
        return ConfigValues.copyTree(file.values(env));
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun readTree(file: ConfigFile, env: ConfigSource): Map<String, Any?> {
        require(file.key() == "database") { "This is not the database config file" }
        return ConfigValues.copyTree(file.values(env))
    }
    ```

`copyTree` copies the tree and then checks the copy. The result is unmodifiable, and its keys are
in the order of the source map at every level. A later change to the map the class returned does
not reach the copy. The depth limit is `ConfigSource.DEFAULT_MAX_KEY_DEPTH`, which is 32, and a list counts one level. A
tree nested deeper fails with `CONFIG_KEY_TOO_DEEP`. `copyTree(tree, maxDepth)` sets
another limit, from 3 to 1024.

| Error | When |
|---|---|
| `DiwanContractsConfigKeyMalformedException` | A key in the tree is empty or has a dot. |
| `DiwanContractsConfigUnsupportedValueException` | A key is not a `String`, or a value has an unsupported type. |
| `DiwanContractsConfigKeyTooDeepException` | The tree is deeper than the limit, which includes a map that holds itself. |
| `NullPointerException` | The tree, or a key in it, is `null`. |
| `IllegalArgumentException` | `maxDepth` is below 3 or above 1024. |

The first two errors name the full dotted key, such as `database.pool.max`, and never the
value, because a value may be a password or a token. A stored `null` leaf is kept.

### Override a ConfigFile

An application changes a package's config the way it would publish a config file: it copies the
class into its own config folder, keeps the key, and edits the values it wants to change. There is
no merge and no extension point, so the copy states every key the application wants. The
application then passes its copy wherever the package takes a `ConfigFile`.

=== "Java"
    ```java
    package com.example.app.config;

    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class AppDatabaseConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            return Map.of(
                "host", "db.internal",
                "port", env.getInt("DB_PORT").orElse(5433),
                "pool", Map.of("max", 20));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppDatabaseConfigFile : ConfigFile {

        override fun key() = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to "db.internal",
            "port" to env.getInt("DB_PORT").orElse(5433),
            "pool" to mapOf("max" to 20),
        )
    }
    ```

A subclass that replaces `values()` works the same way, because the package class is public and not
final; the replacement still states every key, since nothing is merged.

## Run the test kit

The kit checks every rule of the `ConfigSource` contract against your implementation. It is plain
Java. A broken rule is an `AssertionError`, so any test framework can run it, and it adds no
dependency. It is published as its own artifact, `org.aristonis:diwan-contracts-testing`, and the runtime jar
never holds it. Its config classes are in the package `org.aristonis.diwan.contracts.testing.config`.

Add it to the test dependencies:

=== "Gradle (Kotlin)"
    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```
=== "Gradle (Groovy)"
    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

Give the kit a factory from a map of flat dot keys and their text values to a new source. The map
value may be `null` for a stored `null`. The factory returns a fresh source on every call.

`verifyAll()` runs every check except the locale check, described below, and reports all the broken
rules together. `checks()` returns one `ContractCheck` per rule, with `name()` and `run()`, so a test
framework can report each rule on its own. With JUnit, use one test method, or one dynamic test per check:

=== "Java"
    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MapSourceContractTest {

        @Test
        void followsTheSourceContract() {
            new ConfigSourceContract(MapSource::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> eachRuleOnItsOwn() {
            return new ConfigSourceContract(MapSource::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MapSourceContractTest {

        @Test
        fun followsTheSourceContract() {
            ConfigSourceContract { MapSource(it) }.verifyAll()
        }

        @TestFactory
        fun eachRuleOnItsOwn(): List<DynamicTest> {
            return ConfigSourceContract { MapSource(it) }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
        }
    }
    ```

When your implementation throws an unexpected exception, the failure shows the class name and the
stack trace of that exception and never its message, because the message may quote a stored value.

The names of the checks have the shape `source.<group>.<rule>`. The snapshot rules are in the group
`source.snapshot.` (13 checks: reads equal the parent at the full key, errors name the full key, `prefix()`
and nesting, depth, the empty prefix, bad prefixes, empty branches, list order, children that are falsy
values, sibling prefixes, special names, read-only key sets, and a `toString` that hides values), and
`source.shape.snapshotKeepsParentValue` proves that the value of a prefix stays on the parent. The checks of the group
`source.grammar.` hold the rejections that a later release may accept, so a kit of a newer version can
fail an implementation that passed an older one. To keep only the stable rules, filter that prefix out
of `checks()`. Check names outside `source.grammar.` never change once shipped; names under `source.grammar.` may change in a minor release. This runs the locale check too, so keep it out of parallel runs:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;

    static void runWithoutGrammar() {
        new ConfigSourceContract(MapSource::new).checks().stream()
                .filter(check -> !check.name().startsWith("source.grammar."))
                .forEach(check -> check.run());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract

    fun runTheKitWithoutGrammar() {
        ConfigSourceContract { MapSource(it) }.checks()
            .filter { !it.name().startsWith("source.grammar.") }
            .forEach { check -> check.run() }
    }
    ```

Each check builds its own instance, so checks share no state and may run in any order. One check,
`source.typed.enumTurkishLocale`, changes the default locale for the whole process to prove that a
value is read the same way in every locale, and restores it afterwards. It is part of `checks()`, but
`verifyAll()` leaves it out. Run it on its own, never in parallel with tests that depend on the
default locale.

### Check a ConfigFile

`ConfigFileContract` checks a `ConfigFile` the same way. Give it a factory that returns a new
`ConfigFile`. It calls `values` with an env that holds no name at all, so a class that calls
`env.require()` fails `configFile.values.passesCopyTree`. `verifyAll()` runs the four checks and
reports every broken rule together, and `checks()` returns one `ContractCheck` per rule.

| Check | Rule |
|---|---|
| `configFile.key.oneSegment` | `key()` is one plain name: not null, not empty, no dot, no whitespace, no control character, checked untrimmed, and the same text on every call. |
| `configFile.values.neverNull` | `values(env)` never returns `null`. |
| `configFile.values.passesCopyTree` | The tree passes `ConfigValues.copyTree`. |
| `configFile.values.sameOnTwoCalls` | Two calls give two different map objects with equal content and the same entry order at every level. |

The names never change once shipped.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigFileContract;
    import org.junit.jupiter.api.Test;

    class DatabaseConfigFileTest {

        @Test
        void followsTheConfigFileContract() {
            new ConfigFileContract(DatabaseConfigFile::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigFileContract
    import org.junit.jupiter.api.Test

    class DatabaseConfigFileTest {

        @Test
        fun followsTheConfigFileContract() {
            ConfigFileContract { DatabaseConfigFile() }.verifyAll()
        }
    }
    ```

## Test a repository

`ConfigRepositoryContract` checks every rule of the `ConfigRepository` contract, including the
changes (`set`, `setAll`, `prepend`, `push`), the read-only `toMap()` view and reads while other
threads write. It comes from the same artifact and the same package. Give it a factory that returns a
new, empty repository on every call. `verifyAll()` and `checks()` work as they do for the source kit.

Two more checks, in the group `repository.snapshot.`, prove the repository rules of `snapshot`:
`fixedAtTheCall` (a later write never shows in a snapshot taken before it) and `neverHalfVisible` (a
snapshot taken while another thread writes shows the state before a write or after it, never a mix).

The `checks()` of the repository kit also hold the source checks, including the locale check
`source.typed.enumTurkishLocale`, which `verifyAll()` skips. Run that check on its own, as described
for the source kit. The source checks fill your repository with `setAll`, using flat dot keys and
text values, so the repository must accept that form.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigRepositoryContract;
    import org.junit.jupiter.api.Test;

    class MyRepositoryContractTest {

        @Test
        void followsTheRepositoryContract() {
            new ConfigRepositoryContract(MyRepository::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigRepositoryContract
    import org.junit.jupiter.api.Test

    class MyRepositoryContractTest {

        @Test
        fun followsTheRepositoryContract() {
            ConfigRepositoryContract { MyRepository() }.verifyAll()
        }
    }
    ```

## Android

If R8 shrinks your app, keep the `values()` method of every enum that you read with `getEnum`. Without it the read fails with
`CONFIG_ENUM_UNAVAILABLE`.
