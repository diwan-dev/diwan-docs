# Lists

`EnumerableList<T>` is a read-only `java.util.List` that is also an `Enumerable<T>`. You read it
like any list, convert it to a list, set or map, and find items in it with lookups that say what
happens when nothing matches.

It is part of the root package `org.aristonis.diwan.collection`.

## Create a list

Copy an existing list with `of`, hand over a list with `adopt`, or build one with a factory:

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
| `adopt(list)` | A read-only list that reads from `list` without copying it. You hand the list over: do not change it afterwards. A list the library made, or an earlier `adopt` result, comes back unchanged. |
| `make(items...)` | A read-only list of the given items, in order. With no items it is empty. |
| `empty()` | A read-only list with no items. |
| `times(count, factory)` | `factory(1)` up to `factory(count)`, in order. A `count` below one gives an empty list. |
| `range(from, to)` | The integers from `from` to `to`, both included. It counts down when `from` is above `to`. |

The factories `of`, `make`, `times` and `range` copy their input, so a later change to the source list or array does not show in the
result. `null` items are kept. `range` throws `DiwanCollectionsException` with code `RANGE_TOO_LARGE` when the
range has more than `Integer.MAX_VALUE` values. The message is
`Range from <from> to <to> has more than 2147483647 values.`

### Wrap one value

`wrap` makes a one-element list from a value. A `null` value gives an empty list. A `List` argument
is held as one element, not spread into its items; to copy the items of a list, use `of`:

=== "Java"

    ```java
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> one = EnumerableList.wrap("Ada");                // [Ada]
    EnumerableList<String> none = EnumerableList.wrap(null);                // []
    EnumerableList<List<String>> nested = EnumerableList.wrap(List.of("Ada", "Grace")); // [[Ada, Grace]]
    EnumerableList<String> items = EnumerableList.of(List.of("Ada", "Grace")); // [Ada, Grace]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val one = EnumerableList.wrap("Ada")                 // [Ada]
    val none = EnumerableList.wrap<String>(null)         // []
    val nested = EnumerableList.wrap(listOf("Ada", "Grace")) // [[Ada, Grace]]
    val items = EnumerableList.of(listOf("Ada", "Grace")) // [Ada, Grace]
    ```

### Hand over a list

When you have just built a list and will not touch it again, `adopt` reads from it without a
second copy:

=== "Java"

    ```java
    import java.util.ArrayList;
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    List<Integer> built = new ArrayList<>(List.of(1, 2, 3));
    EnumerableList<Integer> handedOver = EnumerableList.adopt(built); // [1, 2, 3]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val handedOver = EnumerableList.adopt(arrayListOf(1, 2, 3)) // [1, 2, 3]
    ```

The result keeps the element type of the list you pass. `adopt` takes a `List<T>` and returns an `EnumerableList<T>`; to get an `EnumerableList<Number>` from a `List<Integer>`, use `of`, which copies. The rules:

- Do not change the list after the call.
- Do not keep a reference that changes it.
- Do not pass a view of another list, such as `subList`.
- A later change to the list shows through in the result, and what the result returns then is
  unspecified. There is no `ConcurrentModificationException`.
- Use `of` when you keep the list.
- Pass an array-backed list such as `ArrayList`. A `LinkedList` works, but every read is slow.
- `null` elements are kept.
- A `null` list throws `NullPointerException` named `elements`.
- To use the result in another thread, hand it over through a safe publication.

An array wrapped with `Arrays.asList` works too. The result writes through to the array, so the
array must not change afterwards:

=== "Java"

    ```java
    import java.util.Arrays;
    import org.aristonis.diwan.collection.EnumerableList;

    String[] array = {"Ada", "Grace"};
    EnumerableList<String> fromArray = EnumerableList.adopt(Arrays.asList(array)); // [Ada, Grace]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val fromArray = EnumerableList.adopt(java.util.Arrays.asList("Ada", "Grace")) // [Ada, Grace]
    ```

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
    EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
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
| `groupBy(key)` | A new read-only `EnumerableMap` from each key to a read-only `EnumerableList` of its items, in list order. |
| `groupBy(key, value)` | The same groups, but each group holds `value(item)` instead of the item. Keys and values may be `null`. |
| `count()` | The number of items, the same as `size()`. |
| `isEmpty()` | `true` when the list has no items. |
| `findFirst()` | The first item as an `Optional`. |

`toList`, `toSet` and `toMap` return copies, never live views, and keep `null` items. `groupBy` returns
a new read-only `EnumerableMap` whose groups are read-only `EnumerableList` copies. In `toMap`, a later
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
| `firstOrFail()` | The first item. | Throws `DiwanCollectionsItemNotFoundException` for an empty list. |
| `firstOrFail(test)` | The first matching item. | Throws `DiwanCollectionsItemNotFoundException`. |
| `sole()` | The only item. | Throws `DiwanCollectionsItemNotFoundException` for an empty list, `DiwanCollectionsMultipleItemsFoundException` for more than one item. |
| `sole(test)` | The only matching item. | Throws `DiwanCollectionsItemNotFoundException` when none matches, `DiwanCollectionsMultipleItemsFoundException` when more than one does. |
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

`sortedBy` orders the list by a key, smallest first. `sortUsing` takes a `Comparator` when you need a
descending, multi-key or null-aware order:

=== "Java"

    ```java
    import java.util.Comparator;
    import org.aristonis.diwan.collection.SortDirection;

    EnumerableList<String> words = EnumerableList.make("pear", "fig", "apple", "kiwi");

    EnumerableList<String> byLength = words.sortedBy(String::length);
    // [fig, pear, kiwi, apple]
    EnumerableList<String> longestFirst = words.sortedBy(String::length, SortDirection.DESC);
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

    val byLength = words.sortedBy { it.length }
    // [fig, pear, kiwi, apple]
    val longestFirst = words.sortedBy({ it.length }, SortDirection.DESC)
    // [apple, pear, kiwi, fig]
    val lengthThenName = words.sortUsing(compareBy<String>({ it.length }, { it }))
    // [fig, kiwi, pear, apple]
    val longestThenName = words.sortUsing(compareByDescending<String> { it.length }.thenBy { it })
    // [apple, kiwi, pear, fig]
    ```

| Method | Result |
|---|---|
| `sortedBy(key)` | A new list in ascending key order. The key type must be `Comparable`. |
| `sortedBy(key, direction)` | A new list in the key order of `direction`, `SortDirection.ASC` or `SortDirection.DESC`. |
| `sortUsing(comparator)` | A new list in the order of `comparator`. |

The sort is stable: items with equal keys keep their order, also with `SortDirection.DESC`. `sortedBy`
computes the key once per item. If the key is `null` for an item, `sortedBy` throws
`DiwanCollectionsException` with code `NULL_SORT_KEY`, and the message `sortedBy key is null at index N`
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
    import org.aristonis.diwan.collection.list.Partition;

    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);

    EnumerableList<Integer> passed = parts.passed(); // [2, 4, 6]
    EnumerableList<Integer> failed = parts.failed(); // [1, 3, 5]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.Partition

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

### Named filters

The `where` family filters by a key that a function reads from each item. Each name is a short form
of `filter` or `reject`, so each returns a new read-only list in the original order. The comments
below show each user by name.

=== "Java"

    ```java
    record User(String name, Integer age, Long id) {}

    EnumerableList<User> users = EnumerableList.make(
        new User("Ada", 36, 1L), new User("Grace", 45, 2L), new User("Alan", null, 3L));

    users.where(User::name, "Ada");                       // [Ada]
    users.whereNull(User::age);                           // [Alan]
    users.whereNotNull(User::age);                        // [Ada, Grace]
    users.whereIn(User::id, List.of(1L, 3L));             // [Ada, Alan]
    users.whereNotIn(User::id, List.of(1L, 3L));          // [Grace]
    users.whereBetween(User::id, 2L, 3L);                 // [Grace, Alan]
    users.whereNotBetween(User::id, 2L, 3L);              // [Ada]

    EnumerableList<Object> mixed = EnumerableList.make("a", 1, null, 2);
    EnumerableList<Integer> numbers = mixed.whereInstanceOf(Integer.class);   // [1, 2]
    EnumerableList<Object> some = mixed.whereInstanceOf(Integer.class, String.class); // [a, 1, 2]
    EnumerableList<Object> present = mixed.whereNotNull();                    // [a, 1, 2]
    ```

=== "Kotlin"

    ```kotlin
    data class User(val name: String, val age: Int?, val id: Long)

    val users = EnumerableList.make(User("Ada", 36, 1L), User("Grace", 45, 2L), User("Alan", null, 3L))

    users.where({ it.name }, "Ada")                       // [Ada]
    users.whereNull { it.age }                            // [Alan]
    users.whereNotNull { it.age }                         // [Ada, Grace]
    users.whereIn({ it.id }, listOf(1L, 3L))              // [Ada, Alan]
    users.whereNotIn({ it.id }, listOf(1L, 3L))           // [Grace]
    users.whereBetween({ it.id }, 2L, 3L)                 // [Grace, Alan]
    users.whereNotBetween({ it.id }, 2L, 3L)              // [Ada]

    val mixed = EnumerableList.make<Any?>("a", 1, null, 2)
    val numbers = mixed.whereInstanceOf(Int::class.javaObjectType)                 // [1, 2]
    val some = mixed.whereInstanceOf(Int::class.javaObjectType, String::class.java) // [a, 1, 2]
    val present = mixed.whereNotNull()                                             // [a, 1, 2]
    ```

| Method | Result |
|---|---|
| `where(key, value)` | The items whose key equals `value`. |
| `whereNull(key)` | The items whose key is `null`. |
| `whereNotNull(key)` | The items whose key is not `null`. |
| `whereNotNull()` | The items that are not `null`. |
| `whereIn(key, values)` | The items whose key equals one of `values`. |
| `whereNotIn(key, values)` | The items whose key equals none of `values`. |
| `whereBetween(key, from, to)` | The items whose key is from `from` to `to`, both included. |
| `whereNotBetween(key, from, to)` | The items whose key is outside that range. |
| `whereInstanceOf(type)` | The items that are instances of `type`, as a plain list of that type. |
| `whereInstanceOf(types...)` | The items that are instances of any of `types`, in the list's own type. |

`where`, `whereIn` and `whereNotIn` compare with `equals`, so values of different types never
match: a `Long` id never equals the `Integer` `5`, so write `5L`. A `null` value matches a `null`
key. `whereIn` and `whereNotIn` copy `values` when they are called, so a later change to your
collection does not change the result.

`whereBetween` and `whereNotBetween` compare the key with `compareTo`, and both bounds are
included. A `String` key compares by `String.compareTo`, so `"10"` sorts before `"9"`. An item whose
key is `null` is never between, so `whereNotBetween` keeps it. If `from` is greater than `to`,
nothing is between. A `null` key function or bound throws `NullPointerException`. In Kotlin
the key function of these two must return a non-null type, such as `Long` rather than `Int?`.

`whereInstanceOf(type)` returns a plain read-only `EnumerableList<R>` of the items cast to `type`.
`whereInstanceOf(types...)` keeps the list's own type and gives an empty list when you pass no
classes. Both drop `null` items. A primitive class such as `int.class` matches nothing, so use
`Integer.class`; in Kotlin write `Int::class.javaObjectType`, because `Int::class.java` is the
primitive `int`.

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
    EnumerableList<String> filled = EnumerableList.<String>empty().applyWhenEmpty(l -> l.concat(List.of("none")));
    // [none]
    EnumerableList<String> notEmpty = names.applyWhenEmpty(l -> l.concat(List.of("none")));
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
    val filled = EnumerableList.empty<String>().applyWhenEmpty { it.concat(listOf("none")) }
    // [none]
    val notEmpty = names.applyWhenEmpty { it.concat(listOf("none")) }
    // [Ada, Grace, Alan], the same list
    ```

| Method | Result |
|---|---|
| `applyWhen(condition, callback)` | `callback(list)` when `condition` is `true`, otherwise the same list. |
| `applyWhen(condition, callback, otherwise)` | `callback(list)` when `condition` is `true`, otherwise `otherwise(list)`. |
| `applyUnless(condition, callback)` | `callback(list)` when `condition` is `false`, otherwise the same list. |
| `applyUnless(condition, callback, otherwise)` | `callback(list)` when `condition` is `false`, otherwise `otherwise(list)`. |
| `applyWhenEmpty(callback)` | `callback(list)` when the list is empty, otherwise the same list. |
| `applyWhenEmpty(callback, otherwise)` | `callback(list)` when the list is empty, otherwise `otherwise(list)`. |

A callback must return a list. When the callback that runs returns `null`, the call throws
`DiwanCollectionsException` with code `NULL_CALLBACK_RESULT` and the message `applyWhen callback returned null` (`applyUnless callback
returned null` for `applyUnless`), or `applyWhen otherwise returned null` (`applyUnless otherwise returned null`) for the second
callback. For side
effects, use `tap`. The callbacks are checked for `null` before the condition is read, so a
`null` callback throws even on the branch that would not run.

`applyWhenEmpty` follows the same rules, with the emptiness of the list as the condition. Its
messages read `applyWhenEmpty callback returned null` and `applyWhenEmpty otherwise returned null`.

The name is `applyWhen`, not `when`, so Kotlin calls it without backticks.

## Combine lists

`concat` appends the items of any `Iterable` after the items of the list. `zip` pairs the list with
another iterable and builds one result from each pair, up to the end of the shorter side. `zipAll`
goes on to the end of the longer side:

=== "Java"

    ```java
    import java.util.Arrays;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> more = names.concat(Arrays.asList("Edsger"));
    // [Ada, Grace, Alan, Edsger]
    EnumerableList<String> numbered = names.zip(Arrays.asList(1, 2), (n, i) -> n + ":" + i);
    // [Ada:1, Grace:2]
    EnumerableList<String> all = names.zipAll(Arrays.asList(1, 2), (n, i) -> n + ":" + i);
    // [Ada:1, Grace:2, Alan:null]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val more = names.concat(listOf("Edsger"))
    // [Ada, Grace, Alan, Edsger]
    val numbered = names.zip(listOf(1, 2)) { n, i -> "$n:$i" }
    // [Ada:1, Grace:2]
    val all = names.zipAll(listOf(1, 2)) { n, i -> "$n:$i" }
    // [Ada:1, Grace:2, Alan:null]
    ```

| Method | Result |
|---|---|
| `concat(items)` | The items of the list, then the items of `items`. `items` is read once. |
| `zip(other, combiner)` | `combiner(left, right)` for every pair. The shorter side decides the length, and the extra items of the longer side are left out. `other` is read once, only as far as needed. |
| `zipAll(other, combiner)` | `combiner(left, right)` for every pair. The longer side decides the length, and the side that has run out gives `null`. `other` is read once. |

A `null` item is kept. A `null` argument throws `NullPointerException`. To zip more than two lists,
chain `zip` calls.

## Combine as a map

`combine(values)` uses the list as keys and `values` as the values, by position. The two sizes must
match, or it throws `DiwanCollectionsSizeMismatchException` (`SIZE_MISMATCH`). `zip` is different: it
leaves out the extra items without an error. A later duplicate key keeps its first position and takes the later
value. `null` keys and values are ordinary entries. `values` is read once, at the call.

=== "Java"

    ```java
    EnumerableList<String> keys = EnumerableList.make("a", "b");

    EnumerableMap<String, Integer> map = keys.combine(List.of(1, 2));
    // {a=1, b=2}
    ```

=== "Kotlin"

    ```kotlin
    val keys = EnumerableList.make("a", "b")

    val map = keys.combine(listOf(1, 2))
    // {a=1, b=2}
    ```

## Cross join

`crossJoin(lists)` takes a list of lists and returns every row with one item from this list and one
from each list given. This list varies slowest. With no lists, each item is a one-item row. If any
input is empty, the result is empty. If the row count is above `Integer.MAX_VALUE - 8`, it throws
`DiwanCollectionsProductTooLargeException` (`PRODUCT_TOO_LARGE`), before any row is built. The result is built in memory, one list per row, and the
row count is the product of the sizes, so a few lists of a few thousand items already need gigabytes.
The ceiling is the largest list Java can hold, not a memory budget.

=== "Java"

    ```java
    EnumerableList<String> sizes = EnumerableList.make("S", "M");
    List<String> colors = List.of("red", "blue");
    List<String> styles = List.of("plain");

    EnumerableList<EnumerableList<String>> rows = sizes.crossJoin(List.of(colors, styles));
    // [[S, red, plain], [S, blue, plain], [M, red, plain], [M, blue, plain]]
    ```

=== "Kotlin"

    ```kotlin
    val sizes = EnumerableList.make("S", "M")
    val colors = listOf("red", "blue")
    val styles = listOf("plain")

    val rows = sizes.crossJoin(listOf(colors, styles))
    // [[S, red, plain], [S, blue, plain], [M, red, plain], [M, blue, plain]]
    ```

`combine` and `crossJoin` are on `EnumerableList` only. A lazy view calls `eager()` first.

## Reverse, shuffle and pad { #reverse-and-pad }

`reverse` gives the items in the opposite order. `shuffled` gives them in random order. `pad` grows the list to a size with a value: a
positive size adds at the end and a negative size adds at the start:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> backwards = names.reverse(); // [Alan, Grace, Ada]
    EnumerableList<String> atEnd = names.pad(5, "-");   // [Ada, Grace, Alan, -, -]
    EnumerableList<String> atStart = names.pad(-5, "-"); // [-, -, Ada, Grace, Alan]
    EnumerableList<String> copy = names.pad(2, "-");    // [Ada, Grace, Alan]

    EnumerableList<Integer> seeded = EnumerableList.range(1, 10).shuffled(new Random(42));
    // [5, 7, 3, 2, 8, 10, 9, 6, 4, 1]
    EnumerableList<String> mixed = names.shuffled();    // the same names, any order
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val backwards = names.reverse()  // [Alan, Grace, Ada]
    val atEnd = names.pad(5, "-")    // [Ada, Grace, Alan, -, -]
    val atStart = names.pad(-5, "-") // [-, -, Ada, Grace, Alan]
    val copy = names.pad(2, "-")     // [Ada, Grace, Alan]

    val seeded = EnumerableList.range(1, 10).shuffled(java.util.Random(42))
    // [5, 7, 3, 2, 8, 10, 9, 6, 4, 1]
    val mixed = names.shuffled()     // the same names, any order
    ```

| Method | Result |
|---|---|
| `reverse()` | A new list with the items, last to first. |
| `shuffled(random)` | A new list with the items in the order the given `Random` picks. The same seed on the same list gives the same order. |
| `shuffled()` | A new list with the items in random order, from a new `Random` on each call. |
| `pad(size, value)` | A list of at least the absolute value of `size` items. A positive `size` adds `value` at the end, a negative `size` adds it at the start. |

`shuffled` copies the list and leaves it unchanged. The `Random` you pass is the one used, so it
advances. A `null` item is kept, and an empty list gives an empty list. A `null` `random` throws
`NullPointerException`.

When `size`, taken without its sign, is not larger than the list, `pad` gives a copy. `value` may be
`null`. A size that is too large for a list, such as `Integer.MIN_VALUE` or `Integer.MAX_VALUE`,
throws `DiwanCollectionsException` with code `PAD_SIZE_TOO_LARGE` and a message such as
`pad size 2147483647 is too large`.

## Take, skip and slice

These methods keep or leave out a part of the list. Each one returns a new read-only list and never
changes the original. A `null` item is kept.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5, 6);

    numbers.take(2);                 // [1, 2]
    numbers.skip(2);                 // [3, 4, 5, 6]
    numbers.slice(1, 2);             // [2, 3]
    numbers.slice(2);                // [3, 4, 5, 6]
    numbers.nth(4);                  // [1, 5]
    numbers.nth(4, 1);               // [2, 6]
    numbers.forPage(2, 2);           // [3, 4]
    numbers.takeUntil(x -> x == 3);  // [1, 2]
    numbers.takeWhile(x -> x < 4);   // [1, 2, 3]
    numbers.skipUntil(x -> x == 3);  // [3, 4, 5, 6]
    numbers.skipWhile(x -> x < 4);   // [4, 5, 6]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5, 6)

    numbers.take(2)                // [1, 2]
    numbers.skip(2)                // [3, 4, 5, 6]
    numbers.slice(1, 2)            // [2, 3]
    numbers.slice(2)               // [3, 4, 5, 6]
    numbers.nth(4)                 // [1, 5]
    numbers.nth(4, 1)              // [2, 6]
    numbers.forPage(2, 2)          // [3, 4]
    numbers.takeUntil { it == 3 }  // [1, 2]
    numbers.takeWhile { it < 4 }   // [1, 2, 3]
    numbers.skipUntil { it == 3 }  // [3, 4, 5, 6]
    numbers.skipWhile { it < 4 }   // [4, 5, 6]
    ```

| Method | Result |
|---|---|
| `take(count)` | The first `count` items, or fewer when the list is shorter. |
| `takeLast(count)` | The last `count` items in list order, or fewer when the list is shorter. |
| `skip(count)` | The list without its first `count` items. |
| `slice(offset)` | The items from `offset` to the end. |
| `slice(offset, length)` | At most `length` items from `offset`. |
| `nth(step)` | Every `step`-th item: positions 0, `step`, 2 * `step` and so on. |
| `nth(step, offset)` | The same, starting at `offset`. |
| `forPage(page, perPage)` | The items of one page of `perPage` items. |
| `takeUntil(test)` | The items before the first one the test accepts. |
| `takeWhile(test)` | The leading items the test accepts. |
| `skipUntil(test)` | The first item the test accepts and everything after it. |
| `skipWhile(test)` | The list without its leading items the test accepts. |

`slice` follows one rule for both arguments:

- An `offset` below 0 counts from the end of the list.
- A `length` below 0 stops that many items before the end.
- A value past either end is clamped, so `slice` never throws for its position or length.

A negative `offset` in `nth` counts from the end, as in `slice`. A `count` below 0 in `take`,
`takeLast` or `skip` is an error.

!!! warning
    A computed negative `offset` or `length` reads from the end of the list. It is not an error. If the
    value comes from a calculation that can go below 0, check it first.

A page starts at 1. A `page` of 0 or less gives the first page, so `forPage(0, 2)` equals
`forPage(1, 2)`. The last page may be shorter, and a page past the end is an empty list.

`nth` and `forPage` reject a size below 1. They throw `DiwanCollectionsException`:

| Method | Code | Message |
|---|---|---|
| `take(count)`, `takeLast(count)`, `skip(count)` | `COUNT_TOO_SMALL` | `take count must be at least 0: -1` |
| `nth(step)` | `STEP_TOO_SMALL` | `nth step must be at least 1: 0` |
| `forPage(page, perPage)` | `SIZE_TOO_SMALL` | `forPage perPage must be at least 1: 0` |

The test of `takeUntil`, `takeWhile`, `skipUntil` and `skipWhile` is called once per item, in
order, and stops being called as soon as the result is known. A `null` test throws
`NullPointerException`.

Every method here reads the list from the start to find its position, so the cost grows with the
offset or count you give.

## Group and window

These methods cut a list into smaller lists. Each one returns an `EnumerableList<EnumerableList<T>>`:
a new read-only outer list that holds new read-only inner lists. Nothing changes in the original,
and a `null` item is kept. An empty list gives an empty list.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.range(1, 7);
    EnumerableList<Integer> gaps = EnumerableList.make(1, 2, 4, 5, 6, 9);

    numbers.chunk(3);       // [[1, 2, 3], [4, 5, 6], [7]]
    numbers.split(3);       // [[1, 2, 3], [4, 5], [6, 7]]
    numbers.splitIn(3);     // [[1, 2, 3], [4, 5, 6], [7]]
    gaps.chunkWhile((value, chunk) -> value == chunk.get(chunk.size() - 1) + 1);
                            // [[1, 2], [4, 5, 6], [9]]
    EnumerableList.range(1, 5).sliding(2, 3);  // [[1, 2], [4, 5]]
    EnumerableList.range(1, 5).sliding(2);     // [[1, 2], [2, 3], [3, 4], [4, 5]]
    EnumerableList.make(1, 1, 2, 2, 3, 3, 3).chunkBy(n -> n);
                            // [[1, 1], [2, 2], [3, 3, 3]]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.range(1, 7)
    val gaps = EnumerableList.make(1, 2, 4, 5, 6, 9)

    numbers.chunk(3)       // [[1, 2, 3], [4, 5, 6], [7]]
    numbers.split(3)       // [[1, 2, 3], [4, 5], [6, 7]]
    numbers.splitIn(3)     // [[1, 2, 3], [4, 5, 6], [7]]
    gaps.chunkWhile { value, chunk -> value == chunk.last() + 1 }
                           // [[1, 2], [4, 5, 6], [9]]
    EnumerableList.range(1, 5).sliding(2, 3)  // [[1, 2], [4, 5]]
    EnumerableList.range(1, 5).sliding(2)     // [[1, 2], [2, 3], [3, 4], [4, 5]]
    EnumerableList.make(1, 1, 2, 2, 3, 3, 3).chunkBy { it }
                           // [[1, 1], [2, 2], [3, 3, 3]]
    ```

| Method | Result |
|---|---|
| `chunk(size)` | Lists of `size` items. The last one is smaller when the items do not divide evenly. |
| `chunkWhile(test)` | One list per run. The test gets the next item and the chunk so far. |
| `chunkBy(key)` | One list per run of adjacent items with equal keys. |
| `split(groups)` | At most `groups` lists, the larger ones first. |
| `splitIn(groups)` | At most `groups` lists of equal size, filled from the front. |
| `sliding(size)` | Overlapping windows of `size` items, moving one item each time. |
| `sliding(size, step)` | Windows of `size` items that start every `step` items. |

`split` and `splitIn` give at most `groups` lists, never an empty one, so a list with fewer items
than `groups` gives one list per item. They differ in how they spread the items. For 10 items:

| Call | List sizes |
|---|---|
| `split(3)` | 4, 3, 3 |
| `splitIn(3)` | 4, 4, 2 |
| `split(6)` | 2, 2, 2, 2, 1, 1 |
| `splitIn(6)` | 2, 2, 2, 2, 2 (five lists, not six) |

`split` shares the items out so the lists differ by at most one item. `splitIn` fills each list to
`ceil(count / groups)` items from the front, so it can give fewer lists than you asked for.

`chunkWhile` closes a chunk when the test returns `false` for the next item, and that item starts the
next chunk. The first item only starts a chunk, so the test is not called for it. The second argument
is an unmodifiable view of the chunk so far, not a copy, and it grows as items are added. Read it
inside the test and do not keep it.

`chunkBy` calls `key` once per item, in order, and compares each key with the key of the item
before it using `equals`. Two `null` keys are equal, `NaN` equals `NaN`, `0.0` and `-0.0` differ, and
`BigDecimal` values `1.0` and `1.00` differ. Equal keys that are not next to each other start a new
list. The key may be `null`.

`sliding` gives full windows only. A list shorter than `size` gives no windows, and a window that
would run past the end is left out. With the default step of 1 a list of `count` items gives
`count - size + 1` windows. With a step it gives `(count - size) / step + 1`.

Each window is a copy, so `sliding` uses memory for about the number of windows times `size`.

`chunk` and `sliding` reject a size below 1, `split` and `splitIn` reject a group count below 1, and
`sliding` rejects a step below 1. They throw `DiwanCollectionsException`:

| Method | Code | Message |
|---|---|---|
| `chunk(size)` | `SIZE_TOO_SMALL` | `chunk size must be at least 1: 0` |
| `sliding(size)`, `sliding(size, step)` | `SIZE_TOO_SMALL` | `sliding size must be at least 1: 0` |
| `split(groups)` | `GROUP_COUNT_TOO_SMALL` | `split groups must be at least 1: 0` |
| `splitIn(groups)` | `GROUP_COUNT_TOO_SMALL` | `splitIn groups must be at least 1: 0` |
| `sliding(size, step)` | `STEP_TOO_SMALL` | `sliding step must be at least 1: 0` |

`sliding` checks `size` before `step`. A `null` test in `chunkWhile` and a `null` function in
`chunkBy` throw `NullPointerException`.

## Keyed maps from a list

A list can build a map from its own items. Each method returns a new read-only `EnumerableMap` and
leaves the list unchanged. The [keyed maps page](keyed.md) describes the map type.

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableMap<String, Integer> flipped = names.flip();             // {Ada=0, Grace=1, Alan=2}
    EnumerableMap<Integer, String> byLength = names.keyBy(String::length); // {3=Ada, 5=Grace, 4=Alan}
    EnumerableMap<String, Long> counts = names.countBy();              // {Ada=1, Grace=1, Alan=1}
    EnumerableMap<Integer, Long> countsByLength = names.countBy(String::length); // {3=1, 5=1, 4=1}
    EnumerableMap<Integer, String> mapped =
            names.mapWithKeys(n -> Map.of(n.length(), n));             // {3=Ada, 5=Grace, 4=Alan}
    ```

=== "Kotlin"

    ```kotlin
    val flipped = names.flip() // {Ada=0, Grace=1, Alan=2}
    val byLength = names.keyBy { it.length } // {3=Ada, 5=Grace, 4=Alan}
    val counts = names.countBy() // {Ada=1, Grace=1, Alan=1}
    val countsByLength = names.countBy { it.length } // {3=1, 5=1, 4=1}
    val mapped = names.mapWithKeys { n -> mapOf(n.length to n) } // {3=Ada, 5=Grace, 4=Alan}
    ```

| Method | Result |
|---|---|
| `flip()` | A map from each item to its index. A repeated item keeps the later index. See [keyed maps](keyed.md). |
| `mapWithKeys(function)` | A map of the pairs the function returns for each item. A later equal key replaces the value. See [keyed maps](keyed.md). |
| `keyBy(function)` | A map from `function(item)` to the item. See [keyed maps](keyed.md). |
| `groupBy(function)` | A map from `function(item)` to a read-only list of the items with that key. See [keyed maps](keyed.md). |
| `groupBy(key, value)` | A map from `key(item)` to a read-only list of `value(item)`, in first-seen key order. |
| `combine(values)` | A map from each item to the value at the same position. |
| `crossJoin(lists)` | Every row that takes one item from this list and one from each list in `lists`. |
| `countBy()` | A map from each distinct item to how many times it appears. See [keyed maps](keyed.md). |
| `countBy(function)` | A map from `function(item)` to how many items share that key. See [keyed maps](keyed.md). |

## Aggregates

Aggregates turn a list into one number. Each one takes a function that gives the number for an
element, and none of them changes the list.

### Totals

`sum` adds `long` values, `sumDouble` adds `double` values, and `sumDecimal` adds `BigDecimal`
values and rounds once at the end.

=== "Java"

    ```java
    record SaleRow(String id, long cents) {}

    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);
    long total = numbers.sum(n -> n);  // 15

    EnumerableList<SaleRow> sales = EnumerableList.make(new SaleRow("a", 1_500L), new SaleRow("b", 2_500L));
    long cents = sales.sum(SaleRow::cents);  // 4000

    double ratio = EnumerableList.make(1, 2, 3, 4).sumDouble(n -> n * 0.5);  // 5.0

    EnumerableList<String> prices = EnumerableList.make("1.10", "2.25", "3.005");
    BigDecimal priceTotal = prices.sumDecimal(BigDecimal::new, 2);  // 6.36

    EnumerableList<String> parts = EnumerableList.make("0.100", "0.025");
    BigDecimal halfEven = parts.sumDecimal(BigDecimal::new, 2, RoundingMode.HALF_EVEN);  // 0.12
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val total = numbers.sum { it.toLong() }
    // 15

    val sales = EnumerableList.make(SaleRow("a", 1_500L), SaleRow("b", 2_500L))
    val cents = sales.sum { it.cents }
    // 4000

    val ratio = EnumerableList.make(1, 2, 3, 4).sumDouble { it * 0.5 }
    // 5.0

    val prices = EnumerableList.make("1.10", "2.25", "3.005")
    val priceTotal = prices.sumDecimal({ BigDecimal(it) }, 2)
    // 6.36

    val parts = EnumerableList.make("0.100", "0.025")
    val halfEven = parts.sumDecimal({ BigDecimal(it) }, 2, RoundingMode.HALF_EVEN)
    // 0.12
    ```

- `sum` is exact. A running total may pass the `long` range and come back, and only the exact total
  is checked. It throws `SUM_OVERFLOW` when the exact total does not fit in a `long`. The callback
  must return a `long`. An empty list gives 0.
- `sumDouble` uses plain IEEE addition from 0.0, so the order of the items matters: 0.1 and 0.2 give
  0.30000000000000004. A `long` above 2^53 loses its last digits. For money use `sumDecimal`.
- `sumDecimal` adds the values exactly and rounds the total once, to `scale` digits. The default
  mode is `HALF_UP`, so `0.100` and `0.025` give 0.13 at scale 2. Pass a `RoundingMode` as the third
  argument to change it. With `UNNECESSARY` a total that needs rounding throws `ArithmeticException`.
- The scale is your size request and is not capped. A huge scale may take long or exhaust memory.
  A negative scale throws `SCALE_TOO_SMALL`, and a `null` value from the callback throws
  `NULL_CALLBACK_RESULT`. An empty list gives zero at the scale.

### Average and middle

`avg` and `median` always give a `double`, wrapped in an `OptionalDouble`. An empty list gives an
empty `OptionalDouble`.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.avg(n -> n);                                  // OptionalDouble[3.0]
    EnumerableList.<Integer>empty().avg(n -> n);          // OptionalDouble.empty
    EnumerableList.make(5, 1, 4, 2).median(n -> n);       // OptionalDouble[3.0]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val average = numbers.avg { it.toDouble() }
    // OptionalDouble[3.0]
    EnumerableList.empty<Int>().avg { it.toDouble() }
    // OptionalDouble.empty

    val middle = EnumerableList.make(5, 1, 4, 2).median { it.toDouble() }
    // OptionalDouble[3.0]
    ```

`median` sorts the values in `Double` order, so `NaN` sorts last. An odd count gives the middle
value. An even count gives the mean of the two middle values, worked out so that no pair of finite
values overflows. Two opposite infinities in the middle give `NaN`. An infinity paired with a
finite middle value gives that infinity.

### Share

`percentage` gives the share of items that pass a test, as a percentage. The scale is required.
`percentageDecimal` gives the same share as an exact `BigDecimal` in an `Optional`, with exactly the
asked number of digits.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.percentage(n -> n > 2, 2);  // OptionalDouble[60.0]

    EnumerableList.make(1, 2, 3).percentageDecimal(n -> n > 1, 2);  // Optional[66.67]
    EnumerableList.make(1, 2, 3).percentageDecimal(n -> n > 1, 2, RoundingMode.DOWN);  // Optional[66.66]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val share = numbers.percentage({ it > 2 }, 2)
    // OptionalDouble[60.0]

    val shareDecimal = EnumerableList.make(1, 2, 3).percentageDecimal({ it > 1 }, 2)
    // Optional[66.67]
    val shareDown = EnumerableList.make(1, 2, 3).percentageDecimal({ it > 1 }, 2, RoundingMode.DOWN)
    // Optional[66.66]
    ```

- `percentage`, and `percentageDecimal` by default, round half up. The exact division is rounded
  once, so 23 matches in 40 items at scale 0 give 58.0.
- An empty list gives an empty result.
- A negative scale throws `SCALE_TOO_SMALL`, even for an empty list.
- `percentage` returns a `double`, so asking for more digits than a `double` holds changes nothing.
- `percentageDecimal` takes a `RoundingMode` as a third argument. With `UNNECESSARY` a share that
  needs rounding throws `ArithmeticException`. Its scale is not capped, and a huge one may take
  long or exhaust memory.

### Smallest and largest

`min` and `max` give the smallest and largest key of the list, in `Comparable` order, wrapped in an
`Optional`. You get the key, not the element.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.min(n -> n);  // Optional[1]
    EnumerableList.make("Ada", "Grace", "Alan").max(String::length);  // Optional[5]
    ```

=== "Kotlin"

    ```kotlin
    val smallest = numbers.min { it }
    // Optional[1]
    val longest = EnumerableList.make("Ada", "Grace", "Alan").max { it.length }
    // Optional[5]
    ```

- The key function runs once per element. `min(x -> x)` gives the smallest element of a `Comparable`
  element type.
- A `null` key is skipped. An empty list, or a list where every key is `null`, gives an empty
  `Optional`.
- The first of equal keys is returned.
- The order is the one of `sortedBy`: for `Double` keys `NaN` is the largest value, and `-0.0` comes
  before `0.0`. An exception thrown by `compareTo` passes through.

### Most common

`mode()` gives the elements that appear most often. `mode(value)` does the same for the values the
function gives.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    EnumerableList.make(1, 2, 2, 3, 3).mode();  // [2, 3]
    numbers.mode(n -> n % 2);                   // [1]
    ```

=== "Kotlin"

    ```kotlin
    val modes = EnumerableList.make(1, 2, 2, 3, 3).mode()
    // [2, 3]
    val parity = numbers.mode { it % 2 }
    // [1]
    ```

- `mode()` groups elements by `equals`. The result holds the first-seen element of every group with
  the highest count, in first-seen order. A list of distinct elements gives all of them.
- `mode(value)` groups the mapped values by `equals` and returns the first-seen value of each top
  group. It always returns a plain read-only list.
- `null` elements and `null` values are skipped. An empty list, or a list of only `null`, gives an
  empty list.
- If you write a subclass of `AbstractEnumerableList`, `mode()` builds its result with `newList`,
  once per call, also for an empty result. It groups by `sameness`, which must be a pure function.
  Without a subclass the result is a plain read-only list and never the receiver.

### Fold and check

`reduce` folds the list into one value. `every` tells whether all items pass a test.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    int folded = numbers.reduce(0, (a, b) -> a + b);  // 15
    boolean allPositive = numbers.every(n -> n > 0);  // true
    ```

=== "Kotlin"

    ```kotlin
    val folded = numbers.reduce(0) { a, b -> a + b }
    // 15
    val allPositive = numbers.every { it > 0 }
    // true
    ```

- `reduce` needs an initial value, and it may be `null`. The step gets the carry and the next item, in
  list order. A step may return `null`, and that `null` is the next carry. An empty list returns the
  initial value and never calls the step.
- `every` stops at the first item the test rejects. An empty list gives `true`. To ask for at least
  one item and all of them passing, add `isNotEmpty()`.

### Empty lists

| Method | Result for an empty list |
|---|---|
| `sum` | `0` |
| `sumDouble` | `0.0` |
| `sumDecimal` | zero at the given scale |
| `avg` | empty `OptionalDouble` |
| `median` | empty `OptionalDouble` |
| `percentage` | empty `OptionalDouble` |
| `percentageDecimal` | empty `Optional` |
| `min` | empty `Optional` |
| `max` | empty `Optional` |
| `mode` | empty list |
| `reduce` | the initial value |
| `every` | `true` |

An aggregate callback sees `null` elements. A `null` `Integer` unboxed in the callback throws
`NullPointerException`, so filter the list before you aggregate a nullable column.

## Errors

Every error the list raises is a `DiwanCollectionsException`, which extends `DiwanException`. It
carries a code from `DiwanCollectionsErrorCode`, a message, and context values. The codes and their
context keys are listed on the [error codes](../reference/error-codes.md) page.
To catch and read these errors, see [Errors](../errors.md).

- `DiwanCollectionsItemNotFoundException` (`ITEM_NOT_FOUND`): no item was found. Its message is `No item was found.`
- `DiwanCollectionsMultipleItemsFoundException` (`MULTIPLE_ITEMS_FOUND`): `sole` found more than one item.
  `getCount()` returns how many, and the message is `<count> items were found.`
- `DiwanCollectionsException` with `RANGE_TOO_LARGE`: `range` has too many values.
- `DiwanCollectionsException` with `PAD_SIZE_TOO_LARGE`: `pad` size is too large.
- `DiwanCollectionsException` with `COUNT_TOO_SMALL`: `take`, `takeLast` or `skip` got a count below 0.
  The context key is `count`.
- `DiwanCollectionsException` with `SIZE_TOO_SMALL`: `chunk`, `sliding` or `forPage` got a size below
  1. The message is `<method> <argument> must be at least 1: <value>`, and the context key is `size`.
- `DiwanCollectionsException` with `STEP_TOO_SMALL`: `nth` or `sliding` got a step below 1. The
  context key is `step`.
- `DiwanCollectionsException` with `GROUP_COUNT_TOO_SMALL`: `split` or `splitIn` got a group count
  below 1. The context key is `groups`.
- `DiwanCollectionsException` with `NULL_SORT_KEY`: a `sortedBy` key is `null`.
- `DiwanCollectionsException` with `NULL_FLAT_MAP_RESULT`: a `flatMap` result is `null`.
- `DiwanCollectionsException` with `NULL_CALLBACK_RESULT`: an `applyWhen`, `applyUnless` or
  `applyWhenEmpty` callback returned `null`, a `sumDecimal` callback returned `null`, or the `newList` of a subclass
  returned `null` for `mode()`.
- `DiwanCollectionsException` with `SUM_OVERFLOW`: the exact total of `sum` does not fit in a
  `long`. It has no context key.
- `DiwanCollectionsException` with `SCALE_TOO_SMALL`: `percentage`, `percentageDecimal` or
  `sumDecimal` got a scale below 0. The message is `<method> scale must be at least 0: <value>`, and
  the context key is `scale`.
- `DiwanCollectionsSizeMismatchException` (`SIZE_MISMATCH`): `combine` got a values list of a
  different size than the list. The message is `<keyCount> keys but <valueCount> values`, and the
  context keys are `keyCount` and `valueCount`.
- `DiwanCollectionsProductTooLargeException` (`PRODUCT_TOO_LARGE`): `crossJoin` would give more rows
  than a list can hold. The context key is `sizes`, the size of every input list, this list first.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;

    try {
        names.sole(n -> n.startsWith("A"));
    } catch (DiwanCollectionsMultipleItemsFoundException e) {
        int found = e.getCount(); // 2
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException

    try {
        names.sole { it.startsWith("A") }
    } catch (e: DiwanCollectionsMultipleItemsFoundException) {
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
`DiwanCollectionsItemNotFoundException`. Use `firstOrFail`, `sole`, `findFirst` and `lastWhere` for the library
behavior. The library lookups return `Optional`, not a nullable value.

`sortedBy` and `partition` share a name with a Kotlin function, and the library member answers. `sortedBy`
returns a sorted `EnumerableList`, and a `null` key throws where Kotlin sorts it first. Kotlin's in-place
`sortBy { }` also compiles on a list, but it throws `UnsupportedOperationException` because the list is
read-only. `partition` returns a `Partition`, which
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
`zip(other) { a, b -> ... }`, `zipAll`, `pad`, `tap`, `applyWhen`, `applyUnless`, `applyWhenEmpty` and
`shuffled`. They return a read-only
`EnumerableList`. `applyWhen` is named so because `when` is a Kotlin keyword.

- `reverse()` returns a new reversed list and leaves the receiver as it was. Kotlin's in-place
  `reverse()` is not called. Use it instead of `reversed()`: with Java 21 or later, Kotlin's own
  `reversed()` answers and returns a plain Kotlin `List`.
- `shuffled(random)` with a `java.util.Random` and `shuffled()` return an `EnumerableList`. A
  `kotlin.random.Random` argument goes to the Kotlin standard library `shuffled` and returns a plain
  Kotlin `List`; pass a `java.util.Random` to keep an `EnumerableList`.
- `zip` with a combining lambda stops at the shorter side, as in Kotlin, and returns an
  `EnumerableList`. `zip(other)` without a lambda is Kotlin's own and returns a plain list of `Pair`.
- A `flatMap` lambda that returns a `Sequence` does not compile on an `EnumerableList` receiver,
  because the member takes an `Iterable`. To use Kotlin's own `flatMap`, call it through a
  `List`-typed view. The result is a plain Kotlin list:

```kotlin
val names = EnumerableList.make("Ada", "Grace")
val asList: List<String> = names
val letters = asList.flatMap { it.asSequence() } // a plain Kotlin list
```

`take(Int)` and `takeWhile { }` are members of `EnumerableList`, so on an
`EnumerableList` receiver Kotlin calls the library members, not its own functions of the same name.
`take(2)`, `takeLast(2)` and `takeWhile { }` return an `EnumerableList`. A negative count throws, as
in Kotlin, with a Diwan error. `slice(IntRange)` and `slice(Iterable)` are not members and stay on the
Kotlin standard library, and they return a plain Kotlin list. The other new names, `skip`,
`takeUntil`, `skipUntil`, `skipWhile`, `nth`, `forPage`, `chunk`, `chunkWhile`, `chunkBy`, `split`, `splitIn`
and `sliding`, have no Kotlin clash. Kotlin's `drop`, `dropWhile`, `chunked` and `windowed` are
different names and stay available.

`sum`, `avg`, `min`, `max` and `reduce` are members with a different arity than the Kotlin functions
of the same name: Kotlin's `sum()`, `min()`, `max()` and `reduce(operation)` take no key or no
initial value, and `average()` is another name. Those Kotlin functions stay reachable. `sumDouble`,
`sumDecimal`, `median`, `mode`, `percentage` and `every` have no Kotlin name. A Kotlin `Int` lambda is
not widened for the `ToLongFunction` of `sum`, so write `{ it.toLong() }` or return a `Long`.

## Next steps

- [Custom lists](custom-lists.md): make your own `Enumerable` or `EnumerableList`.
