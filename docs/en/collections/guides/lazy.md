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

## Read the result

`eager()` reads one pass to the end into a read-only `EnumerableList`, so you can use the full list
methods. The terminals below read the view too.

| Terminal | Result |
|---|---|
| `eager()` | A read-only `EnumerableList` of all elements, `null` included. |
| `toList()`, `toSet()` | An unmodifiable list or set. |
| `toMap(key)`, `toMap(key, value)` | An unmodifiable map. |
| `groupBy(key)` | A map of read-only lists. |
| `count()` | The number of elements, without keeping them. |
| `isEmpty()` | Reads at most one element. |
| `findFirst()` | The first element as an `Optional`, reading at most one. A `null` first element gives an empty result. |
| `stream()` | A sequential stream; nothing is read until its terminal operation. |

The source is closed before any `hashCode`, `equals` or key function of `toSet`, `toMap` and
`groupBy` runs.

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

## Negative counts

`take(-n)` keeps the last `n` elements and `skip(-n)` drops the last `n`, the same result as on an
`EnumerableList`. To find the last elements the view reads the whole source before it gives the
first element. A source that reads rows pulls every one, and an endless source never returns.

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

A negative count on the Diwan lazy `take` gives the last `n` elements and reads the whole source
before the first one.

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
