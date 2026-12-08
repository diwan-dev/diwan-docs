# Lists

`EnumerableList<T>` is a read-only `java.util.List` that is also an `Enumerable<T>`. You read it
like any list, convert it to a list, set or map, and find items in it with lookups that say what
happens when nothing matches.

It lives in package `org.aristonis.diwan.collection`.

## Create a list

Copy an existing list with `of`, or build one with a factory:

=== "Java"

    ```java
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> copied = EnumerableList.of(List.of("Ada", "Grace"));
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    EnumerableList<String> none = EnumerableList.empty();
    EnumerableList<Integer> tens = EnumerableList.times(3, i -> i * 10); // [10, 20, 30]
    EnumerableList<Integer> up = EnumerableList.range(1, 4);             // [1, 2, 3, 4]
    EnumerableList<Integer> down = EnumerableList.range(3, 1);           // [3, 2, 1]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val copied = EnumerableList.of(listOf("Ada", "Grace"))
    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val none = EnumerableList.empty<String>()
    val tens = EnumerableList.times(3) { it * 10 } // [10, 20, 30]
    val up = EnumerableList.range(1, 4)            // [1, 2, 3, 4]
    val down = EnumerableList.range(3, 1)          // [3, 2, 1]
    ```

| Factory | Result |
|---|---|
| `of(list)` | A read-only copy of `list`. Passing a list that `of` already returned gives it back without copying. |
| `make(items...)` | A read-only list of the given items, in order. With no items it is empty. |
| `empty()` | A read-only list with no items. |
| `times(count, factory)` | `factory(1)` up to `factory(count)`, in order. A `count` below one gives an empty list. |
| `range(from, to)` | The integers from `from` to `to`, both included. It counts down when `from` is above `to`. |

Every factory copies its input, so a later change to the source list or array does not show in the
result. `null` items are kept. `range` throws `IllegalArgumentException` when the range has more
than `Integer.MAX_VALUE` values.

## Read it

An `EnumerableList` is a `List`, so `get`, `size`, `indexOf`, `contains`, `iterator` and the other
read methods work as usual. Every method that would change the list (`add`, `remove`, `set`,
`clear`, `sort` and the rest) throws `UnsupportedOperationException`, and `subList` returns a
read-only view.

It also has the `Enumerable` conversions:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import java.util.Set;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    List<String> list = names.toList();                                   // [Ada, Grace, Alan]
    Set<Character> initials = EnumerableList.make('A', 'G', 'A').toSet(); // [A, G]
    Map<Character, String> byInitial = names.toMap(n -> n.charAt(0));     // {A=Alan, G=Grace}
    Map<Integer, List<String>> byLength = names.groupBy(String::length);
    // {3=[Ada], 5=[Grace], 4=[Alan]}
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val list = names.toList()                                 // [Ada, Grace, Alan]
    val initials = EnumerableList.make('A', 'G', 'A').toSet() // [A, G]
    val byInitial = names.toMap { it[0] }                     // {A=Alan, G=Grace}
    val byLength = names.groupBy { it.length }
    // {3=[Ada], 5=[Grace], 4=[Alan]}
    ```

| Method | Result |
|---|---|
| `stream()` | A sequential stream over the items, in list order. |
| `toList()` | A new unmodifiable list, in list order. |
| `toSet()` | A new unmodifiable set, in first-seen order. |
| `toMap(key)` | A new unmodifiable map from `key(item)` to the item. |
| `toMap(key, value)` | A new unmodifiable map from `key(item)` to `value(item)`. |
| `groupBy(key)` | A new unmodifiable map from each key to an unmodifiable list of its items, in list order. |
| `count()` | The number of items, the same as `size()`. |
| `isEmpty()` | `true` when the list has no items. |
| `findFirst()` | The first item as an `Optional`. |

Each conversion returns a new copy, never a live view, and keeps `null` items. In `toMap`, a later
item with the same key replaces the earlier value, and the key keeps the place where it first
appeared. Map keys and values may be `null`.

## Find items

The lookups take a test, a `Predicate` of the item:

=== "Java"

    ```java
    import java.util.Optional;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    String grace = names.sole(n -> n.startsWith("G"));                // "Grace"
    String first = names.firstOrFail(n -> n.length() > 3);            // "Grace"
    Optional<String> lastA = names.lastWhere(n -> n.startsWith("A")); // Optional[Alan]
    boolean hasAlan = names.containsWhere(n -> n.equals("Alan"));     // true
    int index = names.search(n -> n.equals("Alan"));                  // 2
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val grace = names.sole { it.startsWith("G") }      // "Grace"
    val first = names.firstOrFail { it.length > 3 }    // "Grace"
    val lastA = names.lastWhere { it.startsWith("A") } // Optional[Alan]
    val hasAlan = names.containsWhere { it == "Alan" } // true
    val index = names.search { it == "Alan" }          // 2
    ```

| Method | Returns | When nothing matches |
|---|---|---|
| `findFirst(test)` | The first matching item, as an `Optional`. | An empty `Optional`. |
| `findLast()` | The last item, as an `Optional`. | An empty `Optional` for an empty list. |
| `lastWhere(test)` | The last matching item, as an `Optional`. | An empty `Optional`. |
| `firstOrFail()` | The first item. | Throws `ItemNotFoundException` for an empty list. |
| `firstOrFail(test)` | The first matching item. | Throws `ItemNotFoundException`. |
| `sole()` | The only item. | Throws `ItemNotFoundException` for an empty list, `MultipleItemsFoundException` for more than one item. |
| `sole(test)` | The only matching item. | Throws `ItemNotFoundException` when none matches, `MultipleItemsFoundException` when more than one does. |
| `containsWhere(test)` | `true` when an item matches. | `false`. |
| `doesntContainWhere(test)` | `true` when no item matches. | `true`. |
| `isNotEmpty()` | `true` when the list has an item. | `false` for an empty list. |
| `search(test)` | The zero-based index of the first matching item. | `-1`. |

`findFirst`, `firstOrFail`, `containsWhere` and `search` stop at the first match, and `lastWhere`
walks from the end. `sole(test)` reads the whole list to count the matches.

An `Optional` cannot hold `null`, so an `Optional` lookup whose item is `null` returns an empty
`Optional`. `firstOrFail` and `sole` return a `null` item as it is. Use them, or read the item by
index, when the list may hold `null`.

## Errors

Both exceptions extend `RuntimeException`:

- `ItemNotFoundException`: no item was found. Its message is `No item was found.`
- `MultipleItemsFoundException`: `sole` found more than one item. `getCount()` returns how many,
  and the message is `<count> items were found.`

=== "Java"

    ```java
    import org.aristonis.diwan.collection.MultipleItemsFoundException;

    try {
        names.sole(n -> n.startsWith("A"));
    } catch (MultipleItemsFoundException e) {
        int found = e.getCount(); // 2
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.MultipleItemsFoundException

    try {
        names.sole { it.startsWith("A") }
    } catch (e: MultipleItemsFoundException) {
        val found = e.count // 2
    }
    ```

## From Kotlin

Kotlin calls every method above by name, with a lambda for each test. Member calls win over Kotlin
extensions, so `toList()`, `groupBy { }` and `count()` reach the library and return unmodifiable
results.

The Kotlin standard library functions with other names stay available and do not call the library:
`first()`, `last()`, `single()`, `firstOrNull()` and `find { }`, and the lambda forms `count { }` and
`findLast { }`. `first()` on an empty list throws `NoSuchElementException`, not
`ItemNotFoundException`. Use `firstOrFail`, `sole`, `findFirst` and `lastWhere` for the library
behavior. The library lookups return `Optional`, not a nullable value.

## Next steps

- [Custom lists](custom-lists.md): make your own `Enumerable` or `EnumerableList`.
