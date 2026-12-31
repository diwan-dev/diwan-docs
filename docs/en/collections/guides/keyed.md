# Keyed maps

`EnumerableMap<K, V>` is a read-only `java.util.Map` ordered by its source. It extends `Map` and
nothing else. Keys and values may be `null`, and keys are never coerced: the `Integer` 1, the
`Long` 1 and the `String` "1" are three different keys.

It is part of the root package `org.aristonis.diwan.collection`. The keyed operations of
[Lists](lists.md) return it. The path helpers of `Arr` return an `EnumerableMap` too, see
[Path helpers](paths.md).

## Make a map

Copy a map with `of`, hand one over with `adopt`, or start empty:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableMap<String, Integer> fromMap = EnumerableMap.of(Map.of("a", 1)); // {a=1}
    Map<String, Integer> built = new LinkedHashMap<>();
    built.put("a", 1);
    EnumerableMap<String, Integer> adopted = EnumerableMap.adopt(built);       // {a=1}
    EnumerableMap<String, Integer> none = EnumerableMap.empty();               // {}
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val fromMap = EnumerableMap.of(mapOf("a" to 1, "b" to 2)) // {a=1, b=2}
    val adopted = EnumerableMap.adopt(linkedMapOf("a" to 1)) // {a=1}
    val none = EnumerableMap.empty<String, Int>() // {}
    ```

| Factory | Result |
|---|---|
| `of(map)` | A read-only copy of `map`. Passing a map that `of` already returned gives it back without copying. |
| `adopt(map)` | A read-only map that reads from `map` without copying it. A map the library made, or an earlier `adopt` result, comes back unchanged. |
| `empty()` | A read-only map with no entries. |

`of` copies, so a later change to the source map does not show in the result. A `null` map throws
`NullPointerException` named `entries`.

### Hand over a map

`adopt` reads from the map you give it. You hand the map over, so:

- Do not change the map after the call.
- Do not keep a reference that changes it.
- Do not pass a view of another map, such as a `keySet` or a `subMap`.
- A later change to the map shows through in the result, and what the result returns then is
  unspecified. There is no `ConcurrentModificationException`.
- Use `of` when you keep the map.
- To use the result in another thread, hand it over through a safe publication.

The order is the order of the map you pass. A `HashMap` has no promised order, so a map made from
one has none either. Pass a `LinkedHashMap` or a `TreeMap` when the order matters.

## Read a map

An `EnumerableMap` is a `Map`, so `get`, `containsKey`, `size`, `keySet`, `entrySet` and the other
read methods work as usual. Every method that would change the map (`put`, `remove`, `clear` and
the rest) throws `UnsupportedOperationException` with the message `read-only`. `keySet` and
`entrySet` refuse changes too.

`values()` is the one difference. It returns a new `EnumerableList` each time: a snapshot, not a
live view.

=== "Java"

    ```java
    EnumerableMap<String, Integer> map = EnumerableMap.of(Map.of("a", 1));

    Integer one = map.get("a");                  // 1
    EnumerableList<Integer> values = map.values(); // [1]
    for (Map.Entry<String, Integer> entry : map.entrySet()) {
        System.out.println(entry.getKey() + "=" + entry.getValue()); // a=1
    }
    ```

=== "Kotlin"

    ```kotlin
    val e = EnumerableMap.of(mapOf("a" to 1))
    val one = e["a"] // 1
    val values = e.values // [1]
    val pairs = ArrayList<String>()
    for ((k, v) in e) {
        pairs.add("$k=$v")
    }
    ```

Kotlin sees the type as a `MutableMap`, so a call to `put` compiles. It throws `read-only` at run
time:

=== "Java"

    ```java
    EnumerableMap<String, Integer> map = EnumerableMap.of(Map.of("a", 1));
    map.put("z", 1); // throws UnsupportedOperationException: read-only
    ```

=== "Kotlin"

    ```kotlin
    val e = EnumerableMap.of(mapOf("a" to 1))
    try {
        (e as MutableMap<String, Int>).put("z", 1)
    } catch (x: UnsupportedOperationException) {
        println(x.message) // read-only
    }
    ```

## Build a map from a list

These members of `EnumerableList` return an `EnumerableMap`:

| Member | Result |
|---|---|
| `flip()` | Each item as a key, its index as the value. |
| `keyBy(key)` | Each item under the key the function computes. A later equal key replaces the value and keeps its first position. |
| `mapWithKeys(mapper)` | The pairs the mapper returns for each item, in order. |
| `groupBy(key)` | Each computed key with the `EnumerableList` of its items, in list order. |
| `countBy()` | Each item with how many times it occurs, as a `Long`. |
| `countBy(key)` | Each computed key with how many items give it, as a `Long`. |

Keys keep the order in which they are first seen.

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableMap<String, Integer> flipped = names.flip();      // {Ada=0, Grace=1, Alan=2}
    EnumerableMap<Integer, String> byLength = names.keyBy(String::length);
    // {3=Ada, 5=Grace, 4=Alan}
    EnumerableMap<String, Long> counts = names.countBy();       // {Ada=1, Grace=1, Alan=1}
    EnumerableMap<Integer, Long> countsByLength = names.countBy(String::length);
    // {3=1, 5=1, 4=1}
    EnumerableMap<Integer, String> mapped = names.mapWithKeys(n -> Map.of(n.length(), n));
    // {3=Ada, 5=Grace, 4=Alan}
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val flipped = names.flip() // {Ada=0, Grace=1, Alan=2}
    val byLength = names.keyBy { it.length } // {3=Ada, 5=Grace, 4=Alan}
    val counts = names.countBy() // {Ada=1, Grace=1, Alan=1}
    val countsByLength = names.countBy { it.length } // {3=1, 5=1, 4=1}
    val mapped = names.mapWithKeys { n -> mapOf(n.length to n) } // {3=Ada, 5=Grace, 4=Alan}
    ```

`groupBy` returns an `EnumerableMap<K, EnumerableList<T>>`. Each group is a read-only list:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan", "Bob");

    EnumerableMap<Integer, EnumerableList<String>> groups = names.groupBy(String::length);
    // {3=[Ada, Bob], 5=[Grace], 4=[Alan]}
    ```

=== "Kotlin"

    ```kotlin
    val byLength: Map<Int, List<String>> = names.groupBy { it.length } // {3=[Ada, Bob], 5=[Grace], 4=[Alan]}
    ```

In Kotlin the result still assigns to a `Map<K, List<T>>`. In Java the declared type is
`EnumerableMap<K, EnumerableList<T>>`.

## Reshape a map

Each of these returns a new read-only map and leaves the original as it was.

| Member | Result |
|---|---|
| `flip()` | Each value as a key and each key as a value. When two keys share a value, the last key wins, at the position the value had first. |
| `sortKeys()` | The entries ordered by key, ascending. |
| `sortKeys(direction)` | The entries ordered by key in the given `SortDirection`. |
| `sortKeys(order)` | The entries ordered by key with your `Comparator`. |
| `only(keys)` | The entries whose keys are listed, in source order. |
| `except(keys)` | The entries whose keys are not listed, in source order. |

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Set;
    import org.aristonis.diwan.collection.SortDirection;

    Map<String, Integer> source = new LinkedHashMap<>();
    source.put("b", 2);
    source.put("a", 1);
    source.put("c", 3);
    EnumerableMap<String, Integer> m = EnumerableMap.of(source);

    EnumerableMap<Integer, String> flipped = m.flip();            // {2=b, 1=a, 3=c}
    EnumerableMap<String, Integer> sorted = m.sortKeys();         // {a=1, b=2, c=3}
    EnumerableMap<String, Integer> sortedDesc = m.sortKeys(SortDirection.DESC); // {c=3, b=2, a=1}
    EnumerableMap<String, Integer> picked = m.only(List.of("a")); // {a=1}
    EnumerableMap<String, Integer> rest = m.except(Set.of("b"));  // {a=1, c=3}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf("b" to 2, "a" to 1, "c" to 3))
    val flipped = m.flip() // {2=b, 1=a, 3=c}
    val sorted = m.sortKeys() // {a=1, b=2, c=3}
    val sortedDesc = m.sortKeys(SortDirection.DESC) // {c=3, b=2, a=1}
    val picked = m.only(listOf("a")) // {a=1}
    val rest = m.except(setOf("b")) // {a=1, c=3}
    ```

The sort is stable. With `sortKeys()` and `sortKeys(direction)`, a `null` key throws `DiwanCollectionsException` with code `NULL_SORT_KEY`.
Keys that cannot be compared with each other throw `ClassCastException`; the compiler does not
check this, and a map of one key never compares. A key is a plain value: `only` and `except` treat
`"a.b"` as one key, not as a path. Listed keys the map does not hold are ignored.

## Order keys with a comparator

`sortKeys(order)` takes a `Comparator` over the keys. The comparator decides how a `null` key sorts,
so `Comparator.nullsFirst` places it first. Every key is kept, and keys the comparator ties keep
their order in the map. A `null` comparator throws `NullPointerException`. A failure inside the
comparator, for example on a `null` key it does not accept, reaches you as it is.

=== "Java"

    ```java
    import java.util.Comparator;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Integer> mixed = new LinkedHashMap<>();
    mixed.put("b", 2);
    mixed.put("A", 1);
    mixed.put("c", 3);
    EnumerableMap<String, Integer> byName =
            EnumerableMap.of(mixed).sortKeys(String.CASE_INSENSITIVE_ORDER); // {A=1, b=2, c=3}

    Map<String, Integer> withNull = new LinkedHashMap<>();
    withNull.put("b", 2);
    withNull.put(null, 0);
    withNull.put("a", 1);
    EnumerableMap<String, Integer> nullFirst = EnumerableMap.of(withNull)
            .sortKeys(Comparator.nullsFirst(Comparator.<String>naturalOrder())); // {null=0, a=1, b=2}
    ```

=== "Kotlin"

    ```kotlin
    val mixed = EnumerableMap.of(linkedMapOf("b" to 2, "A" to 1, "c" to 3))
    val byName = mixed.sortKeys(String.CASE_INSENSITIVE_ORDER) // {A=1, b=2, c=3}

    val withNull = EnumerableMap.of(linkedMapOf<String?, Int>("b" to 2, null to 0, "a" to 1))
    val nullFirst = withNull.sortKeys(Comparator.nullsFirst(Comparator.naturalOrder<String>())) // {null=0, a=1, b=2}
    ```

The order is the plain comparator order. Under `String.CASE_INSENSITIVE_ORDER` the key `"10"` sorts
before `"2"`.

## Filter entries

`filter(test)` returns a new read-only map of the entries the test accepts. The test gets the key
first and the value second. The entries keep the source order, and their keys and value objects are
the same as in the source, which does not change. `null` keys and `null` values reach the test like
any other. A `null` test throws `NullPointerException`.

This example keeps the entries of a map of dot keys, such as one `Arr.dot` returns, whose key starts
with a prefix:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, String> source = new LinkedHashMap<>();
    source.put("user.name", "Ada");
    source.put("app.name", "Diwan");
    source.put("user.role", null);
    EnumerableMap<String, String> dots = EnumerableMap.of(source);

    EnumerableMap<String, String> user = dots.filter((k, v) -> k.startsWith("user."));
    // {user.name=Ada, user.role=null}
    ```

=== "Kotlin"

    ```kotlin
    val dots = EnumerableMap.of(
        linkedMapOf<String, String?>("user.name" to "Ada", "app.name" to "Diwan", "user.role" to null),
    )
    val user = dots.filter { k, _ -> k.startsWith("user.") } // {user.name=Ada, user.role=null}
    ```

In Kotlin, write the lambda with two parameters, `{ k, v -> v > 1 }`, to call this member and get an
`EnumerableMap`. A lambda with one parameter, written `{ (k, v) -> v > 1 }`, `{ it.value > 1 }` or
`{ e -> e.value > 1 }`, calls Kotlin's own `filter` instead, which returns a plain `Map` with the
same entries.

## Combine two maps

`mergeWith(other)` and `union(other)` return a new read-only map and change neither map. Keys of this
map keep their order, and keys only in `other` are appended in the order `other` has them. They differ
on a shared key: with `mergeWith` the value of `other` wins, a `null` too; with `union` this map wins,
and a `null`, `0`, empty string or `false` it stores stays. Keys match by `equals`, so the `Integer` 1
and the `String` `"1"` are two keys. The argument is read once, when you call; later changes to it do
not show in the result. A `null` argument throws `NullPointerException`.

The method is named `mergeWith` because `Map.merge` is the JDK method that changes a map in place, and
on a read-only map it throws.

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Integer> base = new LinkedHashMap<>();
    base.put("a", 1);
    base.put("b", null);
    base.put("c", 3);
    Map<String, Integer> other = new LinkedHashMap<>();
    other.put("b", 20);
    other.put("d", 4);
    EnumerableMap<String, Integer> m = EnumerableMap.of(base);

    EnumerableMap<String, Integer> merged = m.mergeWith(other); // {a=1, b=20, c=3, d=4}
    EnumerableMap<String, Integer> united = m.union(other);     // {a=1, b=null, c=3, d=4}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf<String, Int?>("a" to 1, "b" to null, "c" to 3))
    val other = linkedMapOf<String, Int?>("b" to 20, "d" to 4)

    val merged = m.mergeWith(other) // {a=1, b=20, c=3, d=4}
    val united = m.union(other) // {a=1, b=null, c=3, d=4}
    ```

Each call returns a new map, so folding many maps with repeated `mergeWith` copies the whole map on every call. To combine many maps, fill one `LinkedHashMap` with their entries and call `EnumerableMap.adopt` once.

Pass a map that no other thread changes during the call, because a concurrent map can give a mix of old and new entries and a plain map may throw `ConcurrentModificationException`. To keep the map steady, hold the lock of a synchronized map around the call, or pass a copy.

## Build a map from a map

The keyed forms on a map call your function once per entry, in order, with the key first and the
value second, the same order as `Map.forEach`:

| Member | Result |
|---|---|
| `keyBy(key)` | Each value under the key the function computes. |
| `mapWithKeys(mapper)` | The pairs the mapper returns for each entry. |
| `countBy(key)` | Each computed key with how many entries give it, as a `Long`. |
| `groupBy(key)` | Each computed key with the `EnumerableList` of its values, in map order. |

A map has no `countBy()` without an argument. Use `values().countBy()` to count equal values.

=== "Java"

    ```java
    Map<String, Integer> source = new LinkedHashMap<>();
    source.put("a", 1);
    source.put("b", 2);
    source.put("c", 3);
    EnumerableMap<String, Integer> m = EnumerableMap.of(source);

    EnumerableMap<String, Integer> rekeyed = m.keyBy((k, v) -> k + v); // {a1=1, b2=2, c3=3}
    EnumerableMap<Integer, EnumerableList<Integer>> grouped = m.groupBy((k, v) -> v % 2);
    // {1=[1, 3], 0=[2]}
    EnumerableMap<Integer, Long> counted = m.countBy((k, v) -> v % 2); // {1=2, 0=1}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf("a" to 1, "b" to 2, "c" to 3))
    val rekeyed = m.keyBy { k, v -> k + v } // {a1=1, b2=2, c3=3}
    val grouped = m.groupBy { _, v -> v % 2 } // {1=[1, 3], 0=[2]}
    val counted = m.countBy { _, v -> v % 2 } // {1=2, 0=1}
    ```

`mapWithKeys` reads the pairs of each returned map in that map's order, so return a
`Collections.singletonMap` or a `LinkedHashMap` when the order matters. A later equal key replaces
the value and keeps its first position. A mapper that returns `null` throws
`DiwanCollectionsException` with code `NULL_CALLBACK_RESULT`.

## Groups keep your list type

When the list is your own subclass of `AbstractEnumerableList`, `groupBy` builds each group with
the list's `newList` method, so every group is your type. The outer map is a plain
`EnumerableMap` and never calls it. See [Custom lists](custom-lists.md#groups) for the hook.

## Thread safety

A map the library made never changes after it is built, so you can share it between threads once it
is safely published. A map from `adopt` is as thread-safe as the map you handed over.

## Members

| Member | Result |
|---|---|
| `of(map)` | A read-only copy of `map`. |
| `adopt(map)` | A read-only map reading from `map` without copying. |
| `empty()` | A read-only map with no entries. |
| `values()` | A new `EnumerableList` of the values in map order. |
| `flip()` | Values as keys and keys as values. |
| `sortKeys()` | The entries ordered by key, ascending. |
| `sortKeys(direction)` | The entries ordered by key in the given direction. |
| `sortKeys(order)` | The entries ordered by key with a comparator. |
| `mergeWith(other)` | This map's entries with another map's entries on top; the other map wins. |
| `union(other)` | This map's entries plus the keys it lacks from another map; this map wins. |
| `only(keys)` | The entries whose keys are listed. |
| `except(keys)` | The entries whose keys are not listed. |
| `filter(test)` | The entries the test accepts. |
| `mapWithKeys(mapper)` | The pairs the mapper returns for each entry. |
| `keyBy(key)` | The values under computed keys. |
| `countBy(key)` | How many entries give each computed key. |
| `groupBy(key)` | The values grouped under computed keys. |
