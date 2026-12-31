# Upgrade guide

This page lists the changes to update when you move from 0.1.0 to 0.2.0. Recompile your code after the
change: code compiled against 0.1.0 may fail at run time on 0.2.0.

## 0.1.0 to 0.2.0

### With Diwan Database 0.7.0, stay on 0.1.0

Diwan Database 0.7.0 is compiled against Collections 0.1.0. With 0.2.0 it fails at run time with
`NoClassDefFoundError: org/aristonis/diwan/collection/AbstractEnumerableList`. If your app uses that
version, keep Collections 0.1.0 until you move to a Diwan Database release that is built on 0.2.0.

### Three types moved package, two of them renamed (breaking)

Three types released in 0.1.0 moved to a new package, and the two exceptions also got the
`DiwanCollections` prefix. Change the import, and the class name where
your code names an exception (for example in a `catch`).

| Type | Before | After |
|---|---|---|
| `AbstractEnumerableList` | `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `ItemNotFoundException` | `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `MultipleItemsFoundException` | `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

Replace the old import with the new one. The new import lines are:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.AbstractEnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException
    ```

No other import changes for types released in 0.1.0.

### `groupBy` returns an `EnumerableMap` (breaking)

`groupBy` returns `EnumerableMap<K, EnumerableList<T>>` instead of `Map<K, List<T>>`. In Java, change
the declared type:

```java
// before
Map<Integer, List<String>> byLength = names.groupBy(String::length);
// after
EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
```

`Map<Integer, ? extends List<String>>` also compiles. Kotlin code that declares `Map<K, List<T>>`
needs no change.

### Errors are Diwan exceptions with a code (breaking)

| Case | Threw in 0.1.0 | Throws in 0.2.0 |
|---|---|---|
| `firstOrFail`, `sole` | `ItemNotFoundException`, `MultipleItemsFoundException`, direct `RuntimeException`s | The renamed classes above. They extend `DiwanCollectionsException`, which is still a `RuntimeException`. |
| `range` with too many values | `IllegalArgumentException` | `DiwanCollectionsRangeTooLargeException` (`RANGE_TOO_LARGE`) |

Every message now starts with the code, for example
`diwan.collections.ITEM_NOT_FOUND: No item was found.` Compare the code, not the message text. See
[Error codes](../reference/error-codes.md).

### New runtime dependency

The package now needs `diwan-contracts` 0.4.0. Gradle and Maven bring it in; add the JAR yourself only
if you manage JARs by hand.

### Your own `Enumerable` and list classes

A class that implements `Enumerable` or `EnumerableList` and overrides `groupBy` must return
`EnumerableMap<K, EnumerableList<T>>`. A list class, including a subclass of
`AbstractEnumerableList`, that already declares a method with the name and parameters of a new member, such as
`toJson()`, `map` or `filter`, must match the new return type or be renamed.

### Kotlin: more calls reach the library (breaking)

On a value typed as `EnumerableList`, these calls used the Kotlin standard library in 0.1.0 and use the
library member in 0.2.0:

| Call | What changes |
|---|---|
| `map`, `filter`, `flatMap`, `takeWhile`, `zip` with a lambda | The result is a read-only `EnumerableList`. |
| `shuffled()` | The result is a read-only `EnumerableList`. |
| `take(n)`, `takeLast(n)` | The same. A negative count throws `DiwanCollectionsCountTooSmallException` instead of `IllegalArgumentException`. |
| `partition { }` | Returns a `Partition`, not a `Pair`. `val (a, b) = list.partition { }` still works; a declared `Pair` does not compile. |
| `sortedBy { }` | The result is a read-only `EnumerableList`. A `null` key throws `NULL_SORT_KEY`; Kotlin sorts it first. |
| `reverse()` | Returns a new list. In 0.1.0 it threw `UnsupportedOperationException` for two or more items. |

The lambdas of these members are not inline. A `return` from the enclosing function, or a call to a
suspend function, no longer compiles inside them. Call `toList()` first to use the Kotlin function:

```kotlin
val lengths = names.toList().map { it.length } // Kotlin's own map
```
