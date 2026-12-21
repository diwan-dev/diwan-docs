# Upgrade guide

This page lists the changes between releases of Diwan Contracts, with the steps to take.
Start from [Getting started](../getting-started.md).

## 0.3 to 0.4

`ConfigSource` gains a third method, and five rules of `ConfigRepository` changed. All of them are
breaking. The rules are on the [Config](../config.md) page.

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

### Type rules

`TypeRule<T>` is new. A rule of this type turns the input into the type the other rules of its list
check, with `cast(attribute, value, fail)`. A `Validator` implementation now runs the type rule of a
list first at each path. A failed cast skips the other rules of that list at that path, and the
other rules get the cast value. `validate()` and `validated()` return the cast value for such a path,
so an implementation that returned the input value there must change. A list with two type rules is
refused with the new code `VALIDATION_TYPE_RULE_DUPLICATE`, class
`DiwanContractsValidationTypeRuleDuplicateException`, thrown by `make` and `sometimes`. The kit has
the new group `validator.type`, so run it again. The rules are on the
[Validation](../validation.md#type-rules) page.

=== "Java"
    ```java
    // 0.3
    // every rule gets the input value; validated() holds the input value
    rules.put("age", Arrays.<ValidationRule>asList(new IsNumeric()));

    // 0.4
    // the type rule runs first; the other rules and validated() get the cast value
    rules.put("age", Arrays.<ValidationRule>asList(new ToInteger()));
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    // every rule gets the input value; validated() holds the input value
    rules["age"] = listOf(IsNumeric())

    // 0.4
    // the type rule runs first; the other rules and validated() get the cast value
    rules["age"] = listOf(ToInteger())
    ```
