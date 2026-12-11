# Config

The config contracts describe where a Diwan library reads its settings from. They give one way to
ask for a value by a dot-separated key and get it back as a typed result, without knowing whether
the settings come from a file, the environment or a map in memory.

They live in package `org.aristonis.diwan.contracts.config`.

## The types

| Type | What it is |
|---|---|
| `ConfigSource` | A read-only source of values. An implementation writes two methods, `get` and `keys`. Every typed read is built on them. |
| `ConfigRepository` | A `ConfigSource` that can also be changed at run time while other threads read it. It adds `has`, `set`, `setAll`, `prepend`, `push` and `toMap`. |
| `ConfigKeys` | Static checks for keys, prefixes and list indexes. Implementations call them first. |
| `ConfigValues` | The value rules every repository calls: check and copy a written value, and give the native text of a scalar. It is for the author of a repository. |
| `ConfigException` | The error of the config area. It carries a `DiwanContractsErrorCode` and is built only through its static factories. |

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

## Read typed values

`get(key)` returns the stored text as an `Optional<String>`. A missing key gives an empty result.
An empty string is a value, so it is returned as `Optional.of("")`. The text of a key that has
children is empty.

The named getters turn the text into a typed value. Each returns an `Optional`, empty when the key
has no value. `require(key)` returns the text and throws when there is none. Use the named getters
first. From Kotlin, call `getInt("x")`, not `get("x", Int::class.java)`.

=== "Java"
    ```java
    import java.time.Duration;
    import java.util.List;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    enum LogLevel { DEBUG, INFO, WARN }

    static void read(ConfigSource config) {
        String host = config.require("database.host");
        int port = config.getInt("database.port").orElse(5432);
        long maxRows = config.getLong("database.maxRows").orElse(1000L);
        double ratio = config.getDouble("pool.ratio").orElse(0.5);
        boolean isEnabled = config.getBoolean("cache.enabled").orElse(false);
        Duration timeout = config.getDuration("database.timeout").orElse(Duration.ofSeconds(5));
        LogLevel level = config.getEnum("log.level", LogLevel.class).orElse(LogLevel.INFO);
        List<String> servers = config.getStringList("cache.servers");
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.contracts.config.ConfigSource

    enum class LogLevel { DEBUG, INFO, WARN }

    fun read(config: ConfigSource) {
        val host: String = config.require("database.host")
        val port: Int = config.getInt("database.port").orElse(5432)
        val maxRows: Long = config.getLong("database.maxRows").orElse(1000L)
        val ratio: Double = config.getDouble("pool.ratio").orElse(0.5)
        val isEnabled: Boolean = config.getBoolean("cache.enabled").orElse(false)
        val timeout: Duration = config.getDuration("database.timeout").orElse(Duration.ofSeconds(5))
        val level: LogLevel = config.getEnum("log.level", LogLevel::class.java).orElse(LogLevel.INFO)
        val servers: List<String> = config.getStringList("cache.servers")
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

A list is stored as indexed children: `servers.0`, `servers.1`, up to `servers.n-1`, with no gap
and each index in canonical form. `getStringList("servers")` returns the element texts in numeric
index order, so `servers.10` comes after `servers.2`. The result is never `null` and is
unmodifiable.

- The text of each child is one element. It is never split on commas, so `a,b` is one element.
- A key with neither a value nor children gives an empty list.
- A key that holds a single value is not a list. It fails with `CONFIG_NOT_A_LIST`, and so do a gap,
  an index with a leading zero such as `01`, a negative index, a child that is not an index, and a
  child that has no text.

## Errors

`ConfigException` extends `DiwanException`, so it carries the code, the kind and the context
described in [Errors](errors.md). Its codes belong to `DiwanContractsErrorCode`, namespace
`diwan.contracts`.

| Code | Kind | When |
|---|---|---|
| `CONFIG_KEY_MISSING` | `CONFIG` | `require` found no value. |
| `CONFIG_VALUE_INVALID` | `CONFIG` | The stored text does not fit the asked type. |
| `CONFIG_NOT_A_LIST` | `CONFIG` | The key does not hold a well-formed list. |
| `CONFIG_SET_CONFLICT` | `CONFIG` | A write would put a key below a single value, or over a key with children. |
| `CONFIG_UNSUPPORTED_TYPE` | `USAGE` | The asked class is not supported. |
| `CONFIG_UNSUPPORTED_VALUE` | `USAGE` | A write gave a value outside the accepted forms. |
| `CONFIG_KEY_MALFORMED` | `USAGE` | The key or prefix is empty or has an empty segment. |
| `CONFIG_KEYS_CLASH` | `USAGE` | Two keys of one `setAll` map lie on one path, such as `a` and `a.b`. |
| `CONFIG_ENUM_AMBIGUOUS` | `USAGE` | An enum type has two constants whose names differ only by case. |
| `CONFIG_ENUM_UNAVAILABLE` | `CONFIG` | The constants of an enum type cannot be listed, because a shrinker removed `values()`. |

A `CONFIG` error means the settings are wrong, so fix the config. A `USAGE` error means the calling
code is wrong, so fix the code.

Errors are value-free. The message and the context name the key and the type, never the stored
text, because the text may be a password or a token. The error also has no cause attached, since
the text of a parse failure quotes its input.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.config.ConfigException;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    static int readPort(ConfigSource config) {
        try {
            return config.getInt("database.port").orElse(5432);
        } catch (ConfigException e) {
            String code = e.errorCode().caseName();
            Object key = e.context().get("key");
            throw new IllegalStateException("Bad setting " + key + " (" + code + ")");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigException
    import org.aristonis.diwan.contracts.config.ConfigSource

    fun readPort(config: ConfigSource): Int {
        try {
            return config.getInt("database.port").orElse(5432)
        } catch (e: ConfigException) {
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
| `setAll(map)` | Stores many values in one call, all or nothing. The keys are dot keys, so `servers.0` and `servers.1` write a list. |
| `prepend(key, value)` | Puts a scalar first in the list under the key. A missing key gets a new list. |
| `push(key, value)` | Puts a scalar last in the list under the key. |
| `toMap()` | Returns the content as a nested, unmodifiable snapshot with keys in sorted order. |

`prepend` and `push` copy the list, so each costs time in proportion to the list length. Building a long list by repeated `push` takes quadratic time. To load many elements, build the list and call `set`, or call `setAll` with the keys `key.0` to `key.n-1`: one call, linear time. A repository sets no limit on the length of a list or the number of keys, so the caller bounds its own input.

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

`set` copies a list, so changing the caller's list afterwards changes nothing in the repository.
A conflict (a key below a single value, a stored `null` or a stored list, or a key that already has
children) fails with `CONFIG_SET_CONFLICT` and changes nothing. A write that fails changes nothing.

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
keeps every element. `getStringList` and `toMap` each read one snapshot, and a later write never
changes a map or list already returned.

### Implement a repository

A `ConfigRepository` adds `has`, `set`, `setAll`, `prepend`, `push` and `toMap` to the two methods of a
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

A `ConfigSource` needs two methods, `get` and `keys`. Call `ConfigKeys.requireKey` or
`ConfigKeys.requirePrefix` first in each, so a malformed key is one error everywhere. Return empty
results, never `null`. Return the children in an unmodifiable sorted set.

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

        public MapSource(Map<String, String> values) {
            this.values = new LinkedHashMap<>(values);
        }

        @Override
        public Optional<String> get(String key) {
            ConfigKeys.requireKey(key);
            return Optional.ofNullable(values.get(key));
        }

        @Override
        public Set<String> keys(String prefix) {
            ConfigKeys.requirePrefix(prefix);
            String start = prefix.isEmpty() ? "" : prefix + ".";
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

    class MapSource(values: Map<String, String?>) : ConfigSource {
        private val values: Map<String, String?> = LinkedHashMap(values)

        override fun get(key: String): Optional<String> {
            ConfigKeys.requireKey(key)
            return Optional.ofNullable(values[key])
        }

        override fun keys(prefix: String): Set<String> {
            ConfigKeys.requirePrefix(prefix)
            val start = if (prefix.isEmpty()) "" else "$prefix."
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

        override fun toString(): String = "MapSource"
    }
    ```

Rules for every implementation:

- `toString` never contains a configuration value.
- The instance is safe for concurrent reads with no locking by the caller.
- A stored `null` reads as empty everywhere.
- Every typed read derives from `get`, so a source that stores text needs no other method.

### Override `getStringList` in a changing source

The default `getStringList` makes one call to `get` for the key, one to `keys` and one to `get` per
element, so `n + 1` reads for `n` elements. That is correct only when the source does not change
between those calls. A source that can change, including one that wraps a repository, must override `getStringList` and build the list from
one snapshot, so the list is never a mix of two writes. A source that wraps a repository is a changing source. `ConfigRepository` declares the method again
without a default for this reason.

## Run the test kit

The kit checks every rule of the `ConfigSource` contract against your implementation. It is plain
Java. A broken rule is an `AssertionError`, so any test framework can run it, and it adds no
dependency. It is published as its own artifact, `org.aristonis:diwan-contracts-testing`, and the runtime jar
never holds it. Its classes are in the package `org.aristonis.diwan.contracts.testing`.

Add it to the test dependencies. `VERSION` and `<version>` stand for the diwan-contracts release you use:

=== "Gradle (Kotlin)"
    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:<version>")
    ```
=== "Gradle (Groovy)"
    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:<version>'
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>VERSION</version>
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
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract;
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
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract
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

The names of the checks have the shape `source.<group>.<rule>`. The checks of the group
`source.grammar.` hold the rejections that a later release may accept, so a kit of a newer version can
fail an implementation that passed an older one. To keep only the stable rules, filter that prefix out
of `checks()`. Check names outside `source.grammar.` never change once shipped; names under `source.grammar.` may change in a minor release. This runs the locale check too, so keep it out of parallel runs:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract;

    static void runWithoutGrammar() {
        new ConfigSourceContract(MapSource::new).checks().stream()
                .filter(check -> !check.name().startsWith("source.grammar."))
                .forEach(check -> check.run());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract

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

## Test a repository

`ConfigRepositoryContract` checks every rule of the `ConfigRepository` contract, including the
changes (`set`, `setAll`, `prepend`, `push`), the read-only `toMap()` view and reads while other
threads write. It comes from the same artifact and the same package. Give it a factory that returns a
new, empty repository on every call. `verifyAll()` and `checks()` work as they do for the source kit.

The `checks()` of the repository kit also hold the source checks, including the locale check
`source.typed.enumTurkishLocale`, which `verifyAll()` skips. Run that check on its own, as described
for the source kit. The source checks fill your repository with `setAll`, using flat dot keys and
text values, so the repository must accept that form.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.ConfigRepositoryContract;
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
    import org.aristonis.diwan.contracts.testing.ConfigRepositoryContract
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
