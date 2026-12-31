# Upgrade guide

This page lists the changes between releases of Diwan Contracts, with the steps to take.
Start from [Getting started](../getting-started.md).

## 0.3 to 0.4

`ConfigSource` gains a third method, the config error types changed, the one-argument `ConfigKeys`
checks limit the key depth, seven rules of `ConfigRepository` changed, and the test kit renamed checks
and moved its classes. All of them are breaking. The config rules are on the [Config](../config.md) page.

### ConfigSource gains snapshot

`ConfigSource` has a new abstract method, `snapshot(String prefix)`, and the default method `prefix()`.
Every class that implements `ConfigSource` or `ConfigRepository` must add `snapshot`, or it no longer
compiles. The method returns a read-only source over one branch, with its keys relative to the prefix and
its values fixed at the call. Check the prefix first, build full keys with `ConfigKeys.join(prefix(), key)`
and full prefixes with `ConfigKeys.joinPrefix(prefix(), child)`, name the full key in errors, and return
the full path of the branch from `prefix()`. A repository snapshot reads one root.

=== "Java"
    ```java
    // 0.3
    // get and keys only

    // 0.4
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
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    // get and keys only

    // 0.4
    override fun snapshot(prefix: String): ConfigSource {
        val full = ConfigKeys.joinPrefix(this.prefix, prefix)
        ConfigKeys.requirePrefix(full, maxKeyDepth())
        return MapSource(values, full)
    }

    override fun prefix(): String = prefix
    ```

The kit has new checks for it. `ConfigSourceContract` runs the 13 checks `source.snapshot.*` and
`source.shape.snapshotKeepsParentValue`, and `ConfigRepositoryContract` adds `repository.snapshot.fixedAtTheCall`
and `repository.snapshot.neverHalfVisible`. A source that returns an always empty snapshot fails them all.
The full example source is on the [Config](../config.md#implement-a-source) page.

### ConfigException is now DiwanContractsConfigException

`ConfigException` is renamed to `DiwanContractsConfigException`, in the same package, and it is now
abstract. A `catch` of it still covers all its codes. Change the type name where you use it:

=== "Java"
    ```java
    // 0.3
    catch (ConfigException e) { ... }

    // 0.4
    catch (DiwanContractsConfigException e) { ... }
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    catch (e: ConfigException) { ... }

    // 0.4
    catch (e: DiwanContractsConfigException) { ... }
    ```

An exception serialized under the old class name `ConfigException` does not deserialize into the new
class.

### Each config code has its own class

The static factories of `ConfigException` are removed. Each error code has its own public final class
in `org.aristonis.diwan.contracts.config.exception`, and a throw site uses `new`. The codes, messages
and context keys are unchanged.

=== "Java"
    ```java
    // 0.3
    throw ConfigException.keyMissing("database.host");

    // 0.4
    throw new DiwanContractsConfigKeyMissingException("database.host");
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    throw ConfigException.keyMissing("database.host")

    // 0.4
    throw DiwanContractsConfigKeyMissingException("database.host")
    ```

Replace each factory with the constructor of its class, which takes the same arguments:

| 0.3 factory of `ConfigException` | 0.4 class | Constructor arguments |
|---|---|---|
| `keyMissing` | `DiwanContractsConfigKeyMissingException` | `String key` |
| `valueInvalid` | `DiwanContractsConfigValueInvalidException` | `String key, Class<?> type` |
| `notAList` | `DiwanContractsConfigNotAListException` | `String key` |
| `setConflict` | `DiwanContractsConfigSetConflictException` | `String key` |
| `unsupportedType` | `DiwanContractsConfigUnsupportedTypeException` | `Class<?> type` |
| `unsupportedValue` | `DiwanContractsConfigUnsupportedValueException` | `String key, String valueTypeName` |
| `keyMalformed` | `DiwanContractsConfigKeyMalformedException` | `String key` |
| `keysClash` | `DiwanContractsConfigKeysClashException` | `String key, String otherKey` |
| `enumAmbiguous` | `DiwanContractsConfigEnumAmbiguousException` | `Class<?> type` |
| `enumUnavailable` | `DiwanContractsConfigEnumUnavailableException` | `Class<?> type` |

### The one-argument ConfigKeys checks limit the depth

`ConfigKeys.requireKey(key)` and `ConfigKeys.requirePrefix(prefix)` now refuse a key or prefix of more
than 32 segments with `CONFIG_KEY_TOO_DEEP`. To apply another limit, use the two-argument forms and pass
the limit, normally `maxKeyDepth()`:

=== "Java"
    ```java
    // 0.3
    ConfigKeys.requireKey(key);
    ConfigKeys.requirePrefix(prefix);

    // 0.4, with the limit of this source
    ConfigKeys.requireKey(key, maxKeyDepth());
    ConfigKeys.requirePrefix(prefix, maxKeyDepth());
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    ConfigKeys.requireKey(key)
    ConfigKeys.requirePrefix(prefix)

    // 0.4, with the limit of this source
    ConfigKeys.requireKey(key, maxKeyDepth())
    ConfigKeys.requirePrefix(prefix, maxKeyDepth())
    ```

### Set on a key with children replaces the branch

`set` on a key that has children used to fail with `CONFIG_SET_CONFLICT`. It now replaces the whole
branch, a list included. A conflict stays only below a single value or a stored `null`.

=== "Java"
    ```java
    // 0.3
    repository.set("a.b", 1);
    repository.set("a", "x"); // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("a.b", 1);
    repository.set("a", "x"); // replaces the branch; a.b is gone
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("a.b", 1)
    repository.set("a", "x") // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("a.b", 1)
    repository.set("a", "x") // replaces the branch; a.b is gone
    ```

If you relied on the failure to protect a branch, check `has(key)` before you write.

### Set below a stored list writes by index

A key below a stored list used to fail. It now writes by index: `0` to `size-1` replaces an element,
the index equal to the size appends. A larger index, a negative index, a segment that is not an
index and a bad form such as `01` still fail with `CONFIG_SET_CONFLICT`.
A `null`, `List` or `Map` value written by index fails with `CONFIG_UNSUPPORTED_VALUE`.

=== "Java"
    ```java
    // 0.3
    repository.set("servers", List.of("a", "b"));
    repository.set("servers.1", "c"); // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("servers", List.of("a", "b"));
    repository.set("servers.1", "c"); // replaces element 1
    repository.set("servers.2", "d"); // appends
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("servers", listOf("a", "b"))
    repository.set("servers.1", "c") // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("servers", listOf("a", "b"))
    repository.set("servers.1", "c") // replaces element 1
    repository.set("servers.2", "d") // appends
    ```

### Indexed keys make a List

A node written through keys `0` to `n-1`, in that order, is stored as a `List`. Any other order
gives a map in write order.

=== "Java"
    ```java
    // 0.3
    repository.set("servers.0", "a");
    repository.set("servers.1", "b");
    // toMap().get("servers") is a Map with the keys "0" and "1"

    // 0.4
    repository.set("servers.0", "a");
    repository.set("servers.1", "b");
    // toMap().get("servers") is a List: ["a", "b"]
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("servers.0", "a")
    repository.set("servers.1", "b")
    // toMap()["servers"] is a Map with the keys "0" and "1"

    // 0.4
    repository.set("servers.0", "a")
    repository.set("servers.1", "b")
    // toMap()["servers"] is a List: ["a", "b"]
    ```

### toMap keeps write order

`toMap` used to sort the keys of every map. It now keeps the order in which the keys were written,
and `setAll` writes in the iteration order of the map you give, with no numeric sort. Pass an
ordered map such as `LinkedHashMap`; a `HashMap` or `Map.of` gives no defined order. `keys(prefix)`
stays in natural `String` order.

=== "Java"
    ```java
    // 0.3
    repository.setAll(Map.of("b", 1, "a", 2));
    repository.toMap(); // keys: a, b

    // 0.4
    Map<String, Object> values = new LinkedHashMap<>();
    values.put("b", 1);
    values.put("a", 2);
    repository.setAll(values);
    repository.toMap(); // keys: b, a
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.setAll(mapOf("b" to 1, "a" to 2))
    repository.toMap() // keys: a, b

    // 0.4
    repository.setAll(linkedMapOf("b" to 1, "a" to 2))
    repository.toMap() // keys: b, a
    ```

### A key below a list index is refused

A list never holds a map. A key below a list index, such as `redis.0.host`, is refused with
`CONFIG_UNSUPPORTED_VALUE` by `set`, `setAll`, `prepend` and `push`. Before, `setAll` stored a map
with the key `0`. A key below a list index is now refused; use a name like `redis.primary.host`.
`setAll` is the same as calling `set` for each entry in the map's order, all or nothing, so index
keys must come in order. To store a whole list, use `set(key, List)`.

=== "Java"
    ```java
    // 0.3
    repository.setAll(Map.of("redis.0.host", "a"));
    // stored a map with the key "0" under "redis"

    // 0.4
    repository.setAll(Map.of("redis.primary.host", "a"));
    // redis.0.host is refused with CONFIG_UNSUPPORTED_VALUE
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.setAll(mapOf("redis.0.host" to "a"))
    // stored a map with the key "0" under "redis"

    // 0.4
    repository.setAll(mapOf("redis.primary.host" to "a"))
    // redis.0.host is refused with CONFIG_UNSUPPORTED_VALUE
    ```

### setAll writes one entry at a time

`setAll` is now the same as calling `set` for each entry in the map's order, all or nothing. Keys that
skip a list index fail, and index keys out of order make a map, not a list:

=== "Java"
    ```java
    // 0.4, on a repository with no key under "w"
    Map<String, Object> ordered = new LinkedHashMap<>();
    ordered.put("w.0", "a");
    ordered.put("w.2", "c");
    repository.setAll(ordered); // fails with CONFIG_SET_CONFLICT, nothing is stored

    Map<String, Object> reversed = new LinkedHashMap<>();
    reversed.put("w.1", "b");
    reversed.put("w.0", "a");
    repository.setAll(reversed); // "w" is a map with the keys "1" and "0"
    ```
=== "Kotlin"
    ```kotlin
    // 0.4, on a repository with no key under "w"
    repository.setAll(linkedMapOf("w.0" to "a", "w.2" to "c")) // fails with CONFIG_SET_CONFLICT, nothing is stored

    repository.setAll(linkedMapOf("w.1" to "b", "w.0" to "a")) // "w" is a map with the keys "1" and "0"
    ```

`setAll` is no cheaper way to build a list, and each index write copies the list. To store a whole list,
call `set(key, List)`.

### prepend and push store an index map as a list

`prepend` and `push` accept a map whose keys are exactly `0` to `n-1`, in any order, as a list, and they
store the result as a `List`. A repository that kept a map there must now store a `List`.

=== "Java"
    ```java
    // 0.4, "w" is a map with the keys "1" and "0"
    repository.push("w", "c");
    // 0.3: toMap().get("w") could be a List or a Map
    // 0.4: toMap().get("w") is a List: ["a", "b", "c"]
    ```
=== "Kotlin"
    ```kotlin
    // 0.4, "w" is a map with the keys "1" and "0"
    repository.push("w", "c")
    // 0.3: toMap()["w"] could be a List or a Map
    // 0.4: toMap()["w"] is a List: ["a", "b", "c"]
    ```

### Test kit imports

The classes of `diwan-contracts-testing` moved from the one package
`org.aristonis.diwan.contracts.testing` into one package per group. Change the import of each kit
class you use. `ContractCheck` and all check names are unchanged.

| Class | New package |
|---|---|
| `ContractCheck` | `org.aristonis.diwan.contracts.testing` (unchanged) |
| `ConfigSourceContract`, `ConfigRepositoryContract`, `ConfigFileContract` | `org.aristonis.diwan.contracts.testing.config` |
| `KernelContract`, `KernelFixture`, `KitCommand` | `org.aristonis.diwan.contracts.testing.console` |
| `ErrorCodePin` | `org.aristonis.diwan.contracts.testing.error` |
| `MessageBagContract`, `JsonEncoderContract`, `JsonableContract` | `org.aristonis.diwan.contracts.testing.support` |
| `ValidatorContract`, `UncompromisedVerifierContract`, `VerifierSource` | `org.aristonis.diwan.contracts.testing.validation` |

=== "Java"
    ```java
    // 0.3
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract;

    // 0.4
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract

    // 0.4
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract
    ```

### Kit checks renamed

If you run the checks of `diwan-contracts-testing` against your own repository, three checks changed
with these rules: `setBelowStoredListConflicts` is now `setBelowStoredListWritesByIndex`,
`setOnKeyWithChildrenConflicts` is now `setOnKeyWithChildrenReplacesBranch`, and `toMapIsSorted` is
now `toMapKeepsWriteOrder`. A repository that follows the new rules passes them. The kit also has
new checks for these rules: `keyBelowListIndexRefused`, `setAllWritesInOrder`,
`createdNodeShapeFollowsWriteOrder`, `keysStaySorted`, `outOfOrderIndexMapBecomesList` and
`nonIndexMapNotAList`.
The check `branchReadsLikeList` now expects a `List` in `toMap()`.

=== "Java"
    ```java
    // 0.3
    checks.stream().filter(c -> c.name().endsWith("toMapIsSorted"));

    // 0.4
    checks.stream().filter(c -> c.name().endsWith("toMapKeepsWriteOrder"));
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    checks.filter { it.name().endsWith("toMapIsSorted") }

    // 0.4
    checks.filter { it.name().endsWith("toMapKeepsWriteOrder") }
    ```
