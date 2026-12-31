# Lazy views

A lazy view is a sequence whose steps run only while something reads it. `LazyEnumerable<T>`
extends `Enumerable<T>`. Each step (`filter`, `map`, `take` and the others) is recorded when you
call it, and the work happens during one pass over the source, one element at a time.

Use a lazy view when the source is large, endless, or costs something to read,
and you need only a few elements. Do not use it when you need the whole list anyway, when you read
the result many times, or when the source is a small in-memory list: an `EnumerableList` is
simpler and has the full set of list methods.

## Start a lazy view

Every `Enumerable` has `lazy()`. It reads nothing; it only wraps the source.
`LazyEnumerable` also has four factories.

| Member | Result |
|---|---|
| `enumerable.lazy()` | A lazy view over any `Enumerable`. On a lazy view it returns the view itself. |
| `LazyEnumerable.from(iterable)` | A lazy view over any `Iterable`; a lazy view passed in is returned as is. |
| `LazyEnumerable.range(from, to)` | The integers from `from` to `to`, both included, counting up or down. |
| `LazyEnumerable.times(count, factory)` | `factory(1)` up to `factory(count)`; the position is 1-based. A `count` below one gives an empty view. |
| `LazyEnumerable.empty()` | A view with no elements. |

A `null` argument fails at once with a `NullPointerException` that names the parameter.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.LazyEnumerable;

    LazyEnumerable<Integer> fromList = EnumerableList.make(1, 2, 3).lazy();
    LazyEnumerable<Integer> countdown = LazyEnumerable.range(5, 1);        // 5, 4, 3, 2, 1
    LazyEnumerable<String> rows = LazyEnumerable.times(3, i -> "row " + i); // row 1 .. row 3
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.LazyEnumerable

    val fromList = EnumerableList.make(1, 2, 3).lazy()
    val countdown = LazyEnumerable.range(5, 1)                       // 5, 4, 3, 2, 1
    val rows = LazyEnumerable.times(3) { i -> "row $i" }             // row 1 .. row 3
    ```

## The steps

Each step returns a new `LazyEnumerable` and reads nothing when you call it. The Read rule says
what happens when the view is read.

| Step | Read rule |
|---|---|
| `filter(test)` | Reads the parent one element at a time; keeps the elements that pass. |
| `reject(test)` | Reads the parent one element at a time; drops the elements that pass. |
| `where(key, value)`, `whereNull(key)`, `whereNotNull()`, `whereNotNull(key)`, `whereIn(key, values)`, `whereNotIn(key, values)`, `whereBetween(key, from, to)`, `whereNotBetween(key, from, to)`, `whereInstanceOf(type)`, `whereInstanceOf(types...)` | The same as `filter` or `reject` with a test built from the key: each element is tested once, in order, and nothing is read before the first element is asked for. `whereInstanceOf(type)` gives a `LazyEnumerable` of that type. |
| `map(mapper)` | Reads the parent one element at a time; a `null` result is kept. |
| `flatMap(mapper)` | Reads each returned iterable only when the elements before it are used up. A `null` return throws `DiwanCollectionsNullFlatMapResultException`. |
| `tapEach(action)` | Runs the action once per element that is pulled; an element never pulled gets no action. |
| `concat(items)` | Reads the parent to its end, then the items. |
| `take(n)` | Reads exactly `n` elements and never asks the source for one more. `take(0)` never opens the source. |
| `skip(n)` | Reads and discards `n` elements, then gives the rest as they come. |
| `takeWhile(test)` | Stops at the first element that fails the test; that element is dropped. |
| `takeUntil(test)` | Stops at the first element that passes the test; that element is dropped. |
| `skipWhile(test)` | Drops leading elements while the test holds, then gives the rest without testing again. |
| `skipUntil(test)` | Drops elements until the test passes, then gives that element and the rest. |

=== "Java"

    ```java
    List<Integer> firstEvenSquares = LazyEnumerable.range(1, 1_000_000)
        .filter(n -> n % 2 == 0)
        .map(n -> n * n)
        .take(3)
        .toList();                                   // [4, 16, 36]
    ```

=== "Kotlin"

    ```kotlin
    val firstEvenSquares = LazyEnumerable.range(1, 1_000_000)
        .filter { it % 2 == 0 }
        .map { it * it }
        .take(3)
        .toList()                                    // [4, 16, 36]
    ```

Only the first six numbers are read here, because `take(3)` stops asking after its third element.

## Pairing with zip

`zip(other, combiner)` pairs each element with the element of another iterable at the same
position and combines the two. It ends when either side is used up, so the extra elements of the
longer side are left out and one side may be endless. `zipAll(other, combiner)` runs to the end of
the longer side, and the combiner sees a `null` for each missing element. Building either step reads
nothing.

- The other iterable is opened at the first pull, read once per pass and never copied. A change
  to it before the pass starts is seen.
- In each round `zip` asks the view first, and the other side only when the view has an element. When
  the other side is shorter, one extra element of the view is read and dropped.
- In each round `zipAll` asks every side that is not finished once; a finished side is never asked
  again.
- A Diwan lazy view passed as `other` ends with the outer pass. Any other closeable iterable is
  not closed by the chain.
- Do not zip two passes of one closeable source: the first pass to end closes it. Use
  `sliding(2)` for neighbours, or call `keepOpen()`.

A `null` `other` or `combiner` throws a `NullPointerException`.

=== "Java"

    ```java
    List<String> pairs = LazyEnumerable.range(1, 3)
        .zip(EnumerableList.make("a", "b"), (n, s) -> n + ":" + s)
        .toList();                                   // [1:a, 2:b]
    List<String> all = LazyEnumerable.range(1, 3)
        .zipAll(EnumerableList.make("a", "b"), (n, s) -> n + ":" + s)
        .toList();                                   // [1:a, 2:b, 3:null]
    ```

=== "Kotlin"

    ```kotlin
    val pairs = LazyEnumerable.range(1, 3)
        .zip(EnumerableList.make("a", "b")) { n, s -> "$n:$s" }
        .toList()                                    // [1:a, 2:b]
    val all = LazyEnumerable.range(1, 3)
        .zipAll(EnumerableList.make("a", "b")) { n, s -> "$n:$s" }
        .toList()                                    // [1:a, 2:b, 3:null]
    ```

In Kotlin, a call such as `a.lazy().zip(b) { x, y -> ... }` binds to this member. It stops at the
shorter side, like the Kotlin standard library `zip`.

## Groups

Four steps cut a view into lists. Every list is read-only and its own: a later step of the pass
does not change a list you already hold. The elements are in source order.

| Step | Read rule |
|---|---|
| `chunk(size)` | Reads exactly `size` elements before it gives a list, and never asks the source for one beyond it. The last list may be shorter. One chunk is held in memory. `chunk(5)` followed by `take(3)` pulls 15 elements. |
| `sliding(size)` | Windows of `size` elements that move one element at a time. `sliding(2)` pulls 2 elements for the first window and one more for each next one. |
| `sliding(size, step)` | Windows of `size` elements, each starting `step` after the one before. A window is given as soon as it is full, and the elements between two windows are read on the next pull. `sliding(3, 5)` followed by `take(3)` pulls 13 elements. Each window is a copy. |
| `chunkWhile(test)` | Reads one element, tests it against the run so far and gives a run only when the test refuses an element or the source ends: one look-ahead, each element read once. |
| `chunkBy(key)` | Reads one element, takes its key once and gives a run only when the key of the next element differs or the source ends: one look-ahead, the key called once per element in each pass. Keys are compared with `equals`. |

`chunk(0)` throws `DiwanCollectionsSizeTooSmallException` (`SIZE_TOO_SMALL`), and `sliding` with a
size below 1 does too. A `step` below 1 throws `DiwanCollectionsStepTooSmallException`
(`STEP_TOO_SMALL`). The error comes when the step is built, before any element is read. See the
[error codes](../reference/error-codes.md).

The test of `chunkWhile(test)` gets the next element and the run so far, and returns `true` to
keep the element in the run. The run it receives is a live read-only view of the run being built,
so the test must not keep it. An always-true test never ends a run, so on an endless source it
never gives one. A `null` test throws a `NullPointerException`.

=== "Java"

    ```java
    List<EnumerableList<Integer>> chunks = LazyEnumerable.range(1, 5).chunk(2).toList();
    // [[1, 2], [3, 4], [5]]

    List<EnumerableList<Integer>> windows = LazyEnumerable.range(1, 4).sliding(2).toList();
    // [[1, 2], [2, 3], [3, 4]]

    List<EnumerableList<Integer>> strides = LazyEnumerable.range(1, 7).sliding(3, 2).toList();
    // [[1, 2, 3], [3, 4, 5], [5, 6, 7]]

    List<EnumerableList<Integer>> runs = EnumerableList.make(1, 2, 4, 5, 7).lazy()
        .chunkWhile((n, current) -> n == current.get(current.size() - 1) + 1)
        .toList();                                   // [[1, 2], [4, 5], [7]]
    ```

=== "Kotlin"

    ```kotlin
    val chunks = LazyEnumerable.range(1, 5).chunk(2).toList()
    // [[1, 2], [3, 4], [5]]

    val windows = LazyEnumerable.range(1, 4).sliding(2).toList()
    // [[1, 2], [2, 3], [3, 4]]

    val strides = LazyEnumerable.range(1, 7).sliding(3, 2).toList()
    // [[1, 2, 3], [3, 4, 5], [5, 6, 7]]

    val runs = EnumerableList.make(1, 2, 4, 5, 7).lazy()
        .chunkWhile { n, current -> n == current[current.size - 1] + 1 }
        .toList()                                    // [[1, 2], [4, 5], [7]]
    ```

In Kotlin the standard library names for these are `chunked` and `windowed`; they stay Kotlin's
own and work on a list, not on a lazy view. On a lazy view, call `chunk` and `sliding`.

## Find one item

These terminals look for one element. Each stops as soon as its answer is known and closes an
`AutoCloseable` source once. When the answer needs the end of the view (no match, or `every` that
holds), they read to the end, so on an endless source they never return.

| Terminal | Result and read rule |
|---|---|
| `findFirst(test)` | The first element that passes, as an `Optional`. Stops at the first match. A matching `null` gives an empty result. |
| `firstOrFail()` | The first element, which may be `null`. Reads at most one element. |
| `firstOrFail(test)` | The first element that passes. Stops at the first match. |
| `sole()` | The only element. Stops at the second element. |
| `sole(test)` | The only element that passes. Stops at the second match. |
| `containsWhere(test)` | `true` when an element passes. Stops at the first match. |
| `every(test)` | `true` when no element fails the test; an empty view gives `true`. Stops at the first refusal. |
| `search(test)` | The position of the first element that passes, as an `OptionalLong`. Stops at the first match. |

`firstOrFail` throws `DiwanCollectionsItemNotFoundException` (`ITEM_NOT_FOUND`) when nothing is
found. `sole` throws the same error for no match, and
`DiwanCollectionsMultipleItemsFoundException` (`MULTIPLE_ITEMS_FOUND`) when there is more than one.
`sole` stops at the second match, so the count in that error is the number found before it
stopped: 2. A `null` test throws a `NullPointerException` before anything is read.

The position from `search` counts from zero in the view, after any earlier step; it is not a key of
the source. On the `OptionalLong`, use `isPresent()`, `orElse(long)` or `getAsLong()`.

=== "Java"

    ```java
    LazyEnumerable<Integer> numbers = LazyEnumerable.times(Integer.MAX_VALUE, i -> i);

    Optional<Integer> firstBig = numbers.findFirst(n -> n > 3);      // Optional[4]
    int firstEven = numbers.firstOrFail(n -> n % 2 == 0);            // 2
    boolean hasBig = numbers.containsWhere(n -> n > 10);             // true
    boolean allSmall = numbers.every(n -> n < 5);                    // false, stops at 5

    OptionalLong position = numbers.search(n -> n == 4);
    if (position.isPresent()) {
        long at = position.getAsLong();                              // 3
    }
    long missing = LazyEnumerable.range(1, 3).search(n -> n > 9).orElse(-1);   // -1
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.LazyEnumerable

    val numbers = LazyEnumerable.times(Int.MAX_VALUE) { i -> i }

    val firstBig = numbers.findFirst { it > 3 }                     // Optional[4]
    val firstEven = numbers.firstOrFail { it % 2 == 0 }             // 2
    val hasBig = numbers.containsWhere { it > 10 }                  // true
    val allSmall = numbers.every { it < 5 }                         // false, stops at 5

    val position = numbers.search { it == 4 }
    if (position.isPresent) {
        val at = position.asLong                                    // 3
    }
    val missing = LazyEnumerable.range(1, 3).search { it > 9 }.orElse(-1)   // -1
    ```

## Fold the view

These terminals read the view to the end in one pass and close the source once. On an endless
source they never return; the same holds for `count()`. A close failure in the middle of the pass
does not stop it: the rest of the pass is read first, then the failure is reported. A `null`
argument throws a `NullPointerException` before anything is read.

| Terminal | Result |
|---|---|
| `sum(value)` | The `long` total of `value(element)`. An empty view gives 0. |
| `sumDouble(value)` | The `double` total. An empty view gives 0.0. |
| `sumDecimal(value, scale)` | The `BigDecimal` total, added exactly and rounded once at the end, half up, at `scale`. |
| `sumDecimal(value, scale, mode)` | The same, rounded with `mode`. `UNNECESSARY` throws the JDK `ArithmeticException` when rounding is needed. |
| `avg(value)` | An `OptionalDouble`; empty for an empty view. |
| `min(key)`, `max(key)` | The smallest or largest key value, not the element, as an `Optional`. A `null` key is skipped; the first of equal keys is returned. Empty when there is no key. |
| `reduce(initial, step)` | Folds the elements into one value, starting from `initial`; an empty view gives `initial`. |
| `implode(glue)` | The elements written with `String.valueOf`, with `glue` between them. |
| `implode(text, glue)` | The same, using the text `text(element)` gives for each element. |
| `join(glue, finalGlue)` | Like `implode(glue)`, but `finalGlue` goes before the last element. |

`sum` is exact: the running total may leave the `long` range and come back, and only the exact
total is checked once every element was read. A total outside the range throws
`DiwanCollectionsSumOverflowException` (`SUM_OVERFLOW`).

`sumDecimal` adds the values exactly and rounds once. A scale below 0 throws
`DiwanCollectionsScaleTooSmallException` (`SCALE_TOO_SMALL`) before the source is read; scale 0 is
accepted, and a very large scale may take long or use much memory. A `null` value from the callback
throws `DiwanCollectionsNullCallbackResultException` (`NULL_CALLBACK_RESULT`) and ends the pass.

=== "Java"

    ```java
    import java.math.BigDecimal;

    LazyEnumerable<Integer> view = LazyEnumerable.range(1, 4);

    long total = view.sum(n -> n);                                   // 10
    boolean hasAverage = view.avg(n -> n).isPresent();               // true
    Optional<Integer> largestSquare = view.max(n -> n * n);          // Optional[16]
    int product = view.reduce(1, (acc, n) -> acc * n);               // 24
    String list = view.implode(", ");                                // 1, 2, 3, 4
    String words = view.join(", ", " and ");                         // 1, 2, 3 and 4

    BigDecimal money = LazyEnumerable.from(List.of("1.005", "2.5"))
        .sumDecimal(BigDecimal::new, 2);                             // 3.51
    ```

=== "Kotlin"

    ```kotlin
    import java.math.BigDecimal
    import org.aristonis.diwan.collection.LazyEnumerable

    val view = LazyEnumerable.range(1, 4)

    val total = view.sum { it.toLong() }                             // 10
    val hasAverage = view.avg { it.toDouble() }.isPresent            // true
    val largestSquare = view.max { it * it }                         // Optional[16]
    val product = view.reduce(1) { acc, n -> acc * n }               // 24
    val list = view.implode(", ")                                    // 1, 2, 3, 4
    val words = view.join(", ", " and ")                             // 1, 2, 3 and 4

    val money = LazyEnumerable.from(listOf("1.005", "2.5"))
        .sumDecimal({ s -> BigDecimal(s) }, 2)                       // 3.51
    ```

In Kotlin, `sum`, `min`, `max` and `reduce` share a name with Kotlin standard library functions
that take a different number of arguments, so a call reaches one of them only. `view.sum()`,
`view.min()` and `view.max()` with no argument stay Kotlin's. `view.reduce { a, b -> ... }` with one
argument stays Kotlin's; the Diwan `reduce(initial) { ... }` is Kotlin's `fold`. `first`,
`contains`, `chunked` and `windowed` also stay Kotlin's own.

## Close timing of the terminals

Every terminal above closes an `AutoCloseable` source once, when its pass ends, at the same points
as in the rest of this guide; `keepOpen()` turns the close off. A pass that stops early closes at
the moment of the answer.

- If a coded error is thrown (`ITEM_NOT_FOUND`, `MULTIPLE_ITEMS_FOUND`, `SUM_OVERFLOW`,
  `NULL_CALLBACK_RESULT`), it comes first. A failure of `close()` is added to it as suppressed and
  may carry the source's own text.
- If `close()` fails and no error is pending, you get `SOURCE_CLOSE_FAILED`, as described under
  [Errors](#errors).
- If `close()` fails in the middle of a fold, the rest of the pass is read first, then the failure
  is reported.

The error codes are listed on the [error codes](../reference/error-codes.md) page.

## Read the result

`eager()` reads one pass to the end into a read-only `EnumerableList`, so you can use the full list
methods. The terminals below read the view too.

| Terminal | Result |
|---|---|
| `eager()` | A read-only `EnumerableList` of all elements, `null` included. |
| `toList()`, `toSet()` | An unmodifiable list or set. |
| `toMap(key)`, `toMap(key, value)` | An unmodifiable map. |
| `groupBy(key)` | A map of read-only lists. |
| `groupBy(key, value)` | A map of read-only lists of `value(element)`. |
| `count()` | The number of elements, without keeping them. |
| `isEmpty()` | Reads at most one element. |
| `findFirst()` | The first element as an `Optional`, reading at most one. A `null` first element gives an empty result. |
| `stream()` | A sequential stream; nothing is read until its terminal operation. |

The source is closed before any `hashCode`, `equals` or key function of `toSet`, `toMap` and
`groupBy` runs.

`combine` and `crossJoin` are on `EnumerableList` only: call `eager()` first, for example
`view.eager().combine(values)`.

## Read the view again

Each `iterator()` call starts a new pass with its own state, and two passes are independent. A
view is as re-iterable as its source: a list source is read again on each pass. An `AutoCloseable`
source is closed when a pass ends, so a second pass over it reads a closed source.
To read twice, call `keepOpen()` and close the source yourself, or copy the
elements once with `eager()`. A one-shot source fails on its second pass as it would in a direct
loop.

## When the source is closed

When the source is an `AutoCloseable`, the pass closes it once, when the pass ends. The pass ends
when:

- the source runs out of elements;
- the chain can give no more items: `take(n)` handed out its n-th element, or `takeWhile` or
  `takeUntil` stopped;
- a callback or the source throws;
- `findFirst()` or `isEmpty()` has its answer.

`findFirst()` and `isEmpty()` stop after one element and close an `AutoCloseable` source. Building
a chain reads and closes nothing, and pausing between pulls closes nothing. `take(0)` never calls
the source's `iterator()` and never closes it. A source whose `iterator()` throws is not closed.
Only the source of the chain itself is closed: an `AutoCloseable` passed to
`concat`, or returned by the mapper of `flatMap`, is never closed by the chain; you close it. A
`LazyEnumerable` passed to `concat` or `flatMap` closes its own source when the outer pass ends.

The source is closed at the moment the last needed element is pulled, so the n-th element of
`take(n)` reaches you after the close. An element must not be a live view over the source, such as
a row object that reads from an open file. Copy what you need inside a `map` step.

A loop that breaks is not seen by the chain, so keep `try`-with-resources around the source when
you loop by hand, and build the chain with `keepOpen()` so that `try`-with-resources is the only
owner and the source is closed once. The examples here and below use a source you own:

=== "Java"

    ```java
    class Lines implements Enumerable<String>, AutoCloseable {
        public Iterator<String> iterator() { /* read lines from a file */ }
        public void close() { /* release the file */ }
    }

    try (Lines lines = new Lines()) {
        for (String line : lines.lazy().keepOpen().map(String::trim).take(10)) {
            if (line.isEmpty()) {
                break;                               // the chain cannot see this stop
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    class Lines : Enumerable<String>, AutoCloseable {
        override fun iterator(): MutableIterator<String> =
            Collections.unmodifiableList(listOf(" a ", "")).iterator()   // read lines from a file
        override fun close() { /* release the file */ }
    }

    Lines().use { lines ->
        for (line in lines.lazy().keepOpen().map { it.trim() }.take(10)) {
            if (line.isEmpty()) break                // the chain cannot see this stop
        }
    }
    ```

`lazy()` on a lazy view returns the same view. `stream()` opens the source only at its terminal
operation, and closing the stream ends the pass and closes the source. A stream that is not closed does not close the source after a short-circuit operation, so put the stream in
`try`-with-resources or read with `toList()` or `findFirst()`, which close the source themselves.
A failure thrown by a stream lambda (`map`, `forEach`) does not pass through the chain, so close
the stream with `try`-with-resources.

### Keep the source open

`keepOpen()` returns a new chain on which the automatic close is off, and every step built after it
keeps the setting. You close the source yourself after the last pass.

=== "Java"

    ```java
    try (Lines lines = new Lines()) {
        LazyEnumerable<String> view = lines.lazy().keepOpen();
        Optional<String> first = view.findFirst();   // the source stays open
    }
    ```

=== "Kotlin"

    ```kotlin
    Lines().use { lines ->
        val view = lines.lazy().keepOpen()
        val first = view.findFirst()                 // the source stays open
    }
    ```

## The last elements

`takeLast(n)` keeps the last `n` elements, the same result as on an `EnumerableList`. To find them the
view reads the whole source before it gives the first element. A source that reads rows pulls every one, and an endless source never returns.

A count below 0 in `take`, `takeLast` or `skip` throws `DiwanCollectionsCountTooSmallException`
(`COUNT_TOO_SMALL`) when the step is built.

## Errors

When `close()` throws a checked exception, you get `DiwanCollectionsSourceCloseFailedException`,
error code `SOURCE_CLOSE_FAILED`, with the original exception as its cause. An unchecked exception or an
`Error` from `close()` passes unchanged. While another `Throwable` is already in flight, the close
failure is added to it as suppressed. See the [error codes](../reference/error-codes.md).

A `Throwable` thrown by a callback or by the source ends the pass: the source is closed and the
exception is rethrown. If you catch it and keep calling the same iterator, `hasNext()` returns
`false`. Catch-and-continue is not supported.

## Not thread safe

A view, and the iterators taken from it, must not be shared between threads. A chain of thousands
of `concat` calls reads without a stack overflow; every other step adds one call level to each
pull, so a chain of very many other steps can overflow the stack.

## Kotlin

On a plain `Enumerable` or a Kotlin list, `filter`, `map` and `take` stay Kotlin's own eager
functions and return a list. The Diwan lazy steps apply only after `lazy()`.

=== "Java"

    ```java
    // Java has no Kotlin extension functions; filter, map and take on an Enumerable
    // exist only after lazy(), on LazyEnumerable.
    LazyEnumerable<Integer> view = EnumerableList.make(1, 2, 3, 4).lazy().filter(n -> n > 1).take(2);
    ```

=== "Kotlin"

    ```kotlin
    val eager = enumerable.filter { it > 1 }.take(2)          // Kotlin: a List, read at once
    val lazy = enumerable.lazy().filter { it > 1 }.take(2)    // Diwan: a LazyEnumerable
    ```

These Kotlin calls on an `Iterable` stop early and do not close the source:
`first`, `firstOrNull`, `any`, `none`, `all`, `find`, `contains` and `elementAt`. Use
`findFirst()`, `take(1).toList()`, `toList()` or `try`-with-resources instead.

=== "Java"

    ```java
    Optional<String> first = lines.lazy().findFirst();
    List<String> one = lines.lazy().take(1).toList();
    ```

=== "Kotlin"

    ```kotlin
    val first = lines.lazy().findFirst()
    val one = lines.lazy().take(1).toList()
    ```
