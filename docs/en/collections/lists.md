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
result. `null` items are kept. `range` throws `DiwanCollectionsException` with code `RANGE_TOO_LARGE` when the
range has more than `Integer.MAX_VALUE` values. The message is
`Range from <from> to <to> has more than 2147483647 values.`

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

## Sort

`sortBy` orders the list by a key, smallest first. `sortUsing` takes a `Comparator` when you need a
descending, multi-key or null-aware order:

=== "Java"

    ```java
    import java.util.Comparator;
    import org.aristonis.diwan.collection.SortDirection;

    EnumerableList<String> words = EnumerableList.make("pear", "fig", "apple", "kiwi");

    EnumerableList<String> byLength = words.sortBy(String::length);
    // [fig, pear, kiwi, apple]
    EnumerableList<String> longestFirst = words.sortBy(String::length, SortDirection.DESC);
    // [apple, pear, kiwi, fig]
    EnumerableList<String> lengthThenName = words.sortUsing(
            Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
    // [fig, kiwi, pear, apple]
    EnumerableList<String> longestThenName = words.sortUsing(
            Comparator.comparing(String::length).reversed().thenComparing(Comparator.naturalOrder()));
    // [apple, kiwi, pear, fig]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.SortDirection

    val words = EnumerableList.make("pear", "fig", "apple", "kiwi")

    val byLength = words.sortBy { it.length }
    // [fig, pear, kiwi, apple]
    val longestFirst = words.sortBy({ it.length }, SortDirection.DESC)
    // [apple, pear, kiwi, fig]
    val lengthThenName = words.sortUsing(compareBy<String>({ it.length }, { it }))
    // [fig, kiwi, pear, apple]
    val longestThenName = words.sortUsing(compareByDescending<String> { it.length }.thenBy { it })
    // [apple, kiwi, pear, fig]
    ```

| Method | Result |
|---|---|
| `sortBy(key)` | A new list in ascending key order. The key type must be `Comparable`. |
| `sortBy(key, direction)` | A new list in the key order of `direction`, `SortDirection.ASC` or `SortDirection.DESC`. |
| `sortUsing(comparator)` | A new list in the order of `comparator`. |

The sort is stable: items with equal keys keep their order, also with `SortDirection.DESC`. `sortBy`
computes the key once per item. If the key is `null` for an item, `sortBy` throws
`DiwanCollectionsException` with code `NULL_SORT_KEY`, and the message `sortBy key is null at index N`
names the index of that item. To sort `null` items, pass a
comparator such as `Comparator.nullsFirst(Comparator.naturalOrder())` to `sortUsing`; the comparator
decides where `null` goes.

Every method in this and the next sections returns a new read-only list and leaves the original
unchanged. On a subtype of `EnumerableList`, the result is a plain `EnumerableList` and keeps none of
the subtype's extra members.

## Remove and find repeats

Two items are the same when `equals` and `hashCode` agree, so the `Integer` `1` and the `Long` `1`
differ, and a `null` item counts as one value:

=== "Java"

    ```java
    EnumerableList<String> words = EnumerableList.make("pear", "fig", "kiwi", "plum");

    EnumerableList<String> uniqueLengths = words.unique(String::length); // [pear, fig]
    EnumerableList<Integer> repeats = words.duplicates(String::length);  // [4, 4]
    EnumerableList<Integer> once = EnumerableList.make(1, 2, 2, 3, 2).unique();    // [1, 2, 3]
    EnumerableList<Integer> again = EnumerableList.make(1, 2, 2, 3, 2).duplicates(); // [2, 2]
    ```

=== "Kotlin"

    ```kotlin
    val words = EnumerableList.make("pear", "fig", "kiwi", "plum")

    val uniqueLengths = words.unique { it.length }  // [pear, fig]
    val repeats = words.duplicates { it.length }    // [4, 4]
    val once = EnumerableList.make(1, 2, 2, 3, 2).unique()      // [1, 2, 3]
    val again = EnumerableList.make(1, 2, 2, 3, 2).duplicates() // [2, 2]
    ```

| Method | Result |
|---|---|
| `unique()` | Each item once, at the place of its first occurrence. |
| `unique(key)` | The first item for each distinct key. The result holds the original items. |
| `duplicates()` | Every occurrence after the first of an item, in order. |
| `duplicates(key)` | The mapped values of every occurrence after the first. The result holds the keys, not the items. |

## Compare with another list

`diff` keeps the items that are not in another collection. `intersection` keeps the items that are.
Both take any `Iterable`, keep the order and the repeats of the list, and match with `equals` and
`hashCode`:

=== "Java"

    ```java
    import java.util.List;

    EnumerableList<Integer> left = EnumerableList.make(1, 2, 2, 3, 4).diff(List.of(2, 4));
    // [1, 3]
    EnumerableList<String> both = EnumerableList.make("a", "b", "b", "c")
            .intersection(List.of("b", "c", "d"));
    // [b, b, c]
    ```

=== "Kotlin"

    ```kotlin
    val left = EnumerableList.make(1, 2, 2, 3, 4).diff(listOf(2, 4))
    // [1, 3]
    val both = EnumerableList.make("a", "b", "b", "c")
        .intersection(listOf("b", "c", "d"))
    // [b, b, c]
    ```

The argument is walked once. A `null` in it matches `null` items. `null` as the argument throws
`NullPointerException`.

## Split

`partition` splits the list by a test into the items that pass and the items that fail. Both parts
keep the original order and both always exist, even when one is empty:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.Partition;

    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);

    EnumerableList<Integer> passed = parts.passed(); // [2, 4, 6]
    EnumerableList<Integer> failed = parts.failed(); // [1, 3, 5]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.Partition

    val parts: Partition<Int> = EnumerableList.range(1, 6).partition { it % 2 == 0 }

    val passed = parts.passed() // [2, 4, 6]
    val failed = parts.failed() // [1, 3, 5]
    ```

`Partition` has two members, `passed()` and `failed()`. The test is called once per item.

## Take one property

`pluck` reads one value from every item and keeps the results in order. A `null` result stays in the
list:

=== "Java"

    ```java
    EnumerableList<Integer> lengths = EnumerableList.make("Ada", "Grace", "Alan").pluck(String::length);
    // [3, 5, 4]
    ```

=== "Kotlin"

    ```kotlin
    val lengths = EnumerableList.make("Ada", "Grace", "Alan").pluck { it.length }
    // [3, 5, 4]
    ```

## Join into text

`implode` writes every item as text with one glue between neighbours. `join` uses a different glue
before the last item:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    String all = names.implode(", ");                        // "Ada, Grace, Alan"
    String initials = names.implode(n -> n.substring(0, 1), ""); // "AGA"
    String sentence = names.join(", ", " and ");             // "Ada, Grace and Alan"
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val all = names.implode(", ")                           // "Ada, Grace, Alan"
    val initials = names.implode({ it.substring(0, 1) }, "") // "AGA"
    val sentence = names.join(", ", " and ")                // "Ada, Grace and Alan"
    ```

| Method | Result |
|---|---|
| `implode(glue)` | The text of every item, joined with `glue`. |
| `implode(text, glue)` | The text that `text` gives for every item, joined with `glue`. |
| `join(glue, finalGlue)` | Like `implode(glue)`, but `finalGlue` goes before the last item. |

A `null` item, or a `null` result of `text`, is written as the text `null`. An empty list gives an
empty string and one item gives its own text. `join` uses the final glue as given, even when it is
empty, so it adds no spaces or commas of its own. A `null` glue throws `NullPointerException`.

## Filter and map

`filter` keeps the items that pass a test and `reject` keeps the items that fail it. `map` turns
every item into one value, and `flatMap` turns every item into an iterable and joins the results.
Every result in this section is a new read-only list, except where a member says it returns the same list, and the original stays unchanged:

=== "Java"

    ```java
    import java.util.Arrays;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> withA = names.filter(n -> n.startsWith("A"));  // [Ada, Alan]
    EnumerableList<String> withoutA = names.reject(n -> n.startsWith("A")); // [Grace]
    EnumerableList<Integer> lengths = names.map(String::length);          // [3, 5, 4]
    EnumerableList<String> words = EnumerableList.make("Ada Lovelace", "Alan Turing")
            .flatMap(n -> Arrays.asList(n.split(" ")));
    // [Ada, Lovelace, Alan, Turing]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val withA = names.filter { it.startsWith("A") }    // [Ada, Alan]
    val withoutA = names.reject { it.startsWith("A") } // [Grace]
    val lengths = names.map { it.length }              // [3, 5, 4]
    val words = EnumerableList.make("Ada Lovelace", "Alan Turing")
        .flatMap { it.split(" ") }
    // [Ada, Lovelace, Alan, Turing]
    ```

| Method | Result |
|---|---|
| `filter(test)` | The items that pass `test`, in order. |
| `reject(test)` | The items that fail `test`, in order. |
| `map(mapper)` | The result of `mapper(item)` for every item, in order. It is the same as `pluck`. |
| `flatMap(mapper)` | The items of every iterable that `mapper(item)` returns, in order. Each iterable is read once. |

A `null` item goes to the test or function like any other. A `null` result of `map` stays in the
list. A `null` iterable from `flatMap` throws `DiwanCollectionsException` with code
`NULL_FLAT_MAP_RESULT` and the message `flatMap result is null at index N`, where `N` is the
zero-based index of the item.

## Loop over items

`each` runs an action on every item. `eachWhile` runs a test on the items and stops after the first
one that returns `false`. `tap` hands the whole list to an action, and `pipe` hands it to a function
and returns what the function returns. `each`, `eachWhile` and `tap` return the same list, not a
copy:

=== "Java"

    ```java
    import java.util.ArrayList;
    import java.util.List;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    List<String> seen = new ArrayList<>();
    List<Integer> sizes = new ArrayList<>();

    names.each(n -> seen.add(n));              // seen is [Ada, Grace, Alan]

    List<String> stopped = new ArrayList<>();
    names.eachWhile(n -> {
        stopped.add(n);
        return !n.equals("Grace");
    });                                        // stopped is [Ada, Grace]

    EnumerableList<String> same = names.tap(l -> sizes.add(l.size())); // sizes is [3]
    String path = names.pipe(l -> l.implode("/"));                     // "Ada/Grace/Alan"
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val seen = mutableListOf<String>()
    val sizes = mutableListOf<Int>()

    names.each { seen.add(it) }                // seen is [Ada, Grace, Alan]

    val stopped = mutableListOf<String>()
    names.eachWhile {
        stopped.add(it)
        it != "Grace"
    }                                          // stopped is [Ada, Grace]

    val same = names.tap { sizes.add(it.size) }  // sizes is [3]
    val path = names.pipe { it.implode("/") }    // "Ada/Grace/Alan"
    ```

| Method | Result |
|---|---|
| `each(action)` | This list, after `action` ran on every item in order. |
| `eachWhile(test)` | This list, after `test` ran on the items in order up to and including the first one that returns `false`. |
| `tap(action)` | This list, after `action` received the list. |
| `pipe(callback)` | What `callback` returns for this list, as it is, including `null`. |

An exception that an action throws reaches the caller. `each` cannot stop early, so use `eachWhile`
for that.

## Run a step on a condition

`applyWhen` runs a callback on the list when a condition is `true`, and `applyUnless` runs it when
the condition is `false`. The condition is a plain `boolean`. When nothing runs, the same list comes
back. A third argument gives the step to run on the other branch:

=== "Java"

    ```java
    boolean onlyLong = true;
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> long1 = names.applyWhen(onlyLong, l -> l.filter(n -> n.length() > 3));
    // [Grace]
    EnumerableList<String> kept = names.applyWhen(!onlyLong, l -> l.filter(n -> n.length() > 3));
    // [Ada, Grace, Alan], the same list
    EnumerableList<String> either = names.applyWhen(
            !onlyLong, l -> l.filter(n -> n.length() > 3), l -> l.reverse());
    // [Alan, Grace, Ada]
    EnumerableList<String> unless = names.applyUnless(onlyLong, l -> l.reverse());
    // [Ada, Grace, Alan], the same list
    ```

=== "Kotlin"

    ```kotlin
    val onlyLong = true
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val long1 = names.applyWhen(onlyLong) { it.filter { n -> n.length > 3 } }
    // [Grace]
    val kept = names.applyWhen(!onlyLong) { it.filter { n -> n.length > 3 } }
    // [Ada, Grace, Alan], the same list
    val either = names.applyWhen(
        !onlyLong, { it.filter { n -> n.length > 3 } }, { it.reverse() })
    // [Alan, Grace, Ada]
    val unless = names.applyUnless(onlyLong) { it.reverse() }
    // [Ada, Grace, Alan], the same list
    ```

| Method | Result |
|---|---|
| `applyWhen(condition, callback)` | `callback(list)` when `condition` is `true`, otherwise the same list. |
| `applyWhen(condition, callback, otherwise)` | `callback(list)` when `condition` is `true`, otherwise `otherwise(list)`. |
| `applyUnless(condition, callback)` | `callback(list)` when `condition` is `false`, otherwise the same list. |
| `applyUnless(condition, callback, otherwise)` | `callback(list)` when `condition` is `false`, otherwise `otherwise(list)`. |

A callback must return a list. When the callback that runs returns `null`, the call throws
`DiwanCollectionsException` with code `NULL_CALLBACK_RESULT` and the message `applyWhen callback returned null` (`applyUnless callback
returned null` for `applyUnless`), or `applyWhen otherwise returned null` (`applyUnless otherwise returned null`) for the second
callback. For side
effects, use `tap`. The callbacks are checked for `null` before the condition is read, so a
`null` callback throws even on the branch that would not run.

The name is `applyWhen`, not `when`, so Kotlin calls it without backticks.

## Combine lists

`concat` appends the items of any `Iterable` after the items of the list. `zip` pairs the list with
another iterable and builds one result from each pair:

=== "Java"

    ```java
    import java.util.Arrays;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> more = names.concat(Arrays.asList("Edsger"));
    // [Ada, Grace, Alan, Edsger]
    EnumerableList<String> numbered = names.zip(Arrays.asList(1, 2), (n, i) -> n + ":" + i);
    // [Ada:1, Grace:2, Alan:null]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val more = names.concat(listOf("Edsger"))
    // [Ada, Grace, Alan, Edsger]
    val numbered = names.zip(listOf(1, 2)) { n, i -> "$n:$i" }
    // [Ada:1, Grace:2, Alan:null]
    ```

| Method | Result |
|---|---|
| `concat(items)` | The items of the list, then the items of `items`. `items` is read once. |
| `zip(other, combiner)` | `combiner(left, right)` for every pair. The longer side decides the length, and the side that has run out gives `null`. `other` is read once. |

A `null` item is kept. A `null` argument throws `NullPointerException`. To zip more than two lists,
chain `zip` calls.

## Reverse and pad

`reverse` gives the items in the opposite order. `pad` grows the list to a size with a value: a
positive size adds at the end and a negative size adds at the start:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> backwards = names.reverse(); // [Alan, Grace, Ada]
    EnumerableList<String> atEnd = names.pad(5, "-");   // [Ada, Grace, Alan, -, -]
    EnumerableList<String> atStart = names.pad(-5, "-"); // [-, -, Ada, Grace, Alan]
    EnumerableList<String> copy = names.pad(2, "-");    // [Ada, Grace, Alan]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val backwards = names.reverse()  // [Alan, Grace, Ada]
    val atEnd = names.pad(5, "-")    // [Ada, Grace, Alan, -, -]
    val atStart = names.pad(-5, "-") // [-, -, Ada, Grace, Alan]
    val copy = names.pad(2, "-")     // [Ada, Grace, Alan]
    ```

| Method | Result |
|---|---|
| `reverse()` | A new list with the items, last to first. |
| `pad(size, value)` | A list of at least the absolute value of `size` items. A positive `size` adds `value` at the end, a negative `size` adds it at the start. |

When `size`, taken without its sign, is not larger than the list, `pad` gives a copy. `value` may be
`null`. A size that is too large for a list, such as `Integer.MIN_VALUE` or `Integer.MAX_VALUE`,
throws `DiwanCollectionsException` with code `PAD_SIZE_TOO_LARGE` and a message such as
`pad size 2147483647 is too large`.

## Errors

Every error the list raises is a `DiwanCollectionsException`, which extends `DiwanException`. It
carries a code from `DiwanCollectionsErrorCode`, a message, and context values. The codes and their
context keys are listed on the [error codes](error-codes.md) page.

- `ItemNotFoundException` (`ITEM_NOT_FOUND`): no item was found. Its message is `No item was found.`
- `MultipleItemsFoundException` (`MULTIPLE_ITEMS_FOUND`): `sole` found more than one item.
  `getCount()` returns how many, and the message is `<count> items were found.`
- `DiwanCollectionsException` with `RANGE_TOO_LARGE`: `range` has too many values.
- `DiwanCollectionsException` with `PAD_SIZE_TOO_LARGE`: `pad` size is too large.
- `DiwanCollectionsException` with `NULL_SORT_KEY`: a `sortBy` key is `null`.
- `DiwanCollectionsException` with `NULL_FLAT_MAP_RESULT`: a `flatMap` result is `null`.
- `DiwanCollectionsException` with `NULL_CALLBACK_RESULT`: an `applyWhen` or `applyUnless`
  callback returned `null`.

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

`sortBy` and `partition` share a name with a Kotlin function, and the library member answers. `sortBy`
returns a sorted `EnumerableList` and does not sort in place. `partition` returns a `Partition`, which
destructures with `component1()` and `component2()`:

=== "Java"

    ```java
    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);
    EnumerableList<Integer> even = parts.passed();
    EnumerableList<Integer> odd = parts.failed();
    ```

=== "Kotlin"

    ```kotlin
    val (even, odd) = EnumerableList.range(1, 6).partition { it % 2 == 0 }
    // even is [2, 4, 6], odd is [1, 3, 5]
    ```

The library names the set operations `intersection` and `unique`, so Kotlin's `intersect` (which
returns a `Set`) and `distinct` (which returns a `List`) still answer. To call the Kotlin standard
library version of a shared name, import it under another name, for example
`import kotlin.collections.partition as kotlinPartition`, and call `list.kotlinPartition { }`. That
call returns a Kotlin `Pair` of plain lists.

On a receiver typed as `EnumerableList`, Kotlin also calls the library members, not its own
functions of the same name: `filter`, `reject`, `map`, `flatMap`, `concat`, `reverse()`,
`zip(other) { a, b -> ... }`, `pad`, `tap`, `applyWhen` and `applyUnless`. They return a read-only
`EnumerableList`. `applyWhen` is named so because `when` is a Kotlin keyword.

- `reverse()` returns a new reversed list and leaves the receiver as it was. Kotlin's in-place
  `reverse()` is not called.
- `zip` takes a combining lambda and pads the shorter side with `null`. There is no `Pair` form.
- A `flatMap` lambda that returns a `Sequence` does not compile on an `EnumerableList` receiver,
  because the member takes an `Iterable`. To use Kotlin's own `flatMap`, call it through a
  `List`-typed view. The result is a plain Kotlin list:

```kotlin
val names = EnumerableList.make("Ada", "Grace")
val asList: List<String> = names
val letters = asList.flatMap { it.asSequence() } // a plain Kotlin list
```

## Next steps

- [Custom lists](custom-lists.md): make your own `Enumerable` or `EnumerableList`.
