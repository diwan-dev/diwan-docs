# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Treat every `EnumerableList` as read-only. Copy to a new list to change data. | Every change method throws `UnsupportedOperationException`. | [Lists](../guides/lists.md#read-it) |
| Expect `toList`, `toSet` and `toMap` to return unmodifiable copies. | They are new copies, not live views, so a later change to the source does not show in them. | [Lists](../guides/lists.md#read-it) |
| Expect `groupBy` to return an `EnumerableMap` of `EnumerableList` values. | The map and each group are read-only, so a group is not an unmodifiable JDK copy. | [Lists](../guides/lists.md#keyed-maps-from-a-list) |
| On an `EnumerableMap`, write the key first in a function that takes a key and its value. | It is the order of `Map.forEach`, and it holds for `filter`, `mapWithKeys`, `keyBy`, `countBy` and `groupBy`. | [Keyed maps](../guides/keyed.md#build-a-map-from-a-map) |
| Expect `sortedBy` and `sortKeys(direction)` to be stable and to throw `NULL_SORT_KEY` on a null key. On a map, `sortKeys(Comparator)` keeps every key and leaves null keys to the comparator. | A null key has no place in a natural or direction order, so the sort stops. A comparator keeps every key and decides where a null key goes; use `sortUsing` on a list or `sortKeys(Comparator)` on a map for descending, multi-key or null-aware orders. | [Keyed maps](../guides/keyed.md#order-keys-with-a-comparator) |
| Use `findFirst`, `findLast` and `lastWhere` when no match is a normal result; use `firstOrFail` or `sole` when it is an error. | The first group returns an empty `Optional`; the second throws. | [Lists](../guides/lists.md#find-items) |
| Catch the exception class of each error you handle, such as `DiwanCollectionsItemNotFoundException` or `DiwanCollectionsRangeTooLargeException`. | The classes are unchecked, so the compiler does not remind you. Read `errorCode()` only for logs. `getCount()` on `DiwanCollectionsMultipleItemsFoundException` says how many items `sole` found. | [Error codes](../reference/error-codes.md) |
| Pass a non-null test or function. | A `null` one throws `NullPointerException`. | [Lists](../guides/lists.md#find-items) |
| In Kotlin, use `firstOrFail`, `sole`, `findFirst` and `lastWhere`. | Kotlin's `first()`, `last()` and `single()` are standard library functions: on an empty list they throw `NoSuchElementException`, not the library exceptions. | [Lists](../guides/lists.md#from-kotlin) |
| Declare `RandomAccess` on an `AbstractEnumerableList` subclass only when `get` runs in constant time. | Code that sees `RandomAccess` reads the list by index in loops. | [Custom lists](../guides/custom-lists.md#abstractenumerablelist) |
| Import each type from its package in the table at the top; never from `internal`. | `internal` and `ListBridge` are library internals. | [Getting started](../getting-started.md#modules) |
| Expect `Arr.get` and `Arr.has` to tell a missing path from a stored `null`. | Only a missing path gets the fallback; a stored `null` is returned as `null`. | [Paths](../guides/paths.md#read-a-value) |
| Expect `Arr.set`, `forget`, `dataFill`, `dataForget`, `dot` and `undot` to leave the input unchanged. | Untouched branches are the same objects as in the input, so do not change the input afterwards. | [Paths](../guides/paths.md#write-and-remove) |
| Expect a `String` path to split on every dot. Reach a key that holds a dot with the segment-list form. | `Arr.dataGet(root, List.of("a.b"), null)` and `Arr.dataSet(root, List.of("a.b"), value)` use each segment as given. | [Paths](../guides/paths.md#keys-that-contain-dots) |
| Expect an empty path or an empty segment to throw `PATH_MALFORMED`. | `""`, `"."`, `"a."`, `".a"` and `"a..b"` are rejected, never read as a key. | [Paths](../guides/paths.md#how-a-path-is-read) |
| Expect a write through a scalar or a stored `null` to throw `PATH_SET_CONFLICT`. | The input is unchanged; a write at the last segment replaces the value. | [Paths](../guides/paths.md#a-write-that-cannot-continue) |
| Expect a `Map` you pass to stay a `Map` and a `List` to stay a `List`. | On a list, the index equal to the size appends, a larger index throws, and `forget` shifts the rest. | [Paths](../guides/paths.md#list-or-map) |
| Expect `Arr.undot` to build a list only when the keys are `0` to `n-1` in order. | Any other nested node is a map. | [Paths](../guides/paths.md#list-or-map) |
| Expect `Arr.dot` to throw `PATH_KEY_NOT_SEGMENT` for a bad key and `PATH_CYCLE` for a cycle. | It flattens deep nesting without a depth limit. | [Paths](../guides/paths.md#flatten-and-expand) |
| Expect an `Arr` error to carry no key, path text or value. | It holds only the member name, a position or depth and class names. | [Error codes](../reference/error-codes.md#the-codes) |
| Expect `*` in `Arr.dataGet`, `Arr.dataSet`, `Arr.dataFill` and `Arr.dataForget` to match every element. | There is no way to name a literal key `*`. | [Paths](../guides/paths.md#wildcard-paths) |
| Expect `Arr.dataFill` to keep a stored `null` and every falsy value. | It writes only where the last segment is missing; `null`, `0`, `""` and `false` count as present. | [Paths](../guides/paths.md#fill-only-where-missing) |
| Expect `Arr.dataForget` and `Arr.dataFill` with a trailing `*` to change nothing. | A `*` at the end has no element below it to remove or fill. | [Paths](../guides/paths.md#wildcard-paths) |
| Expect `Arr.dataFill` through a scalar or a stored `null` to throw `PATH_SET_CONFLICT`. | A fill never replaces a value that is in the way. | [Paths](../guides/paths.md#fill-only-where-missing) |
| Expect `Arr.dataForget` on a list to shift the later elements. | The removed element is gone and every later element moves down by one. | [Paths](../guides/paths.md#remove-with) |
| Do not change the source after `Arr.deepUnmodifiable`; pass it an `Arr.deepCopy` when the source may change. | The cover copies nothing, so a later change to the source shows through. | [Paths](../guides/paths.md#copy-and-guard-a-whole-tree) |
| Call `lazy()` first on a large, slow or cursor source, and end with `eager()`, `toList()`, `findFirst(test)` or a one-pass fold (`sum`, `reduce`, `implode` and the rest). | `filter`, `map` and `take` on a plain `Enumerable` are eager, so only a lazy view reads the source one element at a time. | [Lazy views](../guides/lazy.md#start-a-lazy-view) |
| Expect a lazy pass to close an `AutoCloseable` source once when it ends, stops early or fails; every terminal does this. | `take(0)` never opens it, a coded error wins over a close failure, and a `break` out of a loop needs try-with-resources. | [Lazy views](../guides/lazy.md#when-the-source-is-closed) |
| Never zip two passes of one closeable source; expect `zip` to stop at the shorter side and `zipAll` to pad it with `null`. | The first pass to end closes the source, so the second pass reads a closed source. | [Lazy views](../guides/lazy.md#pairing-with-zip) |
| Expect a close that throws a checked exception to give `SOURCE_CLOSE_FAILED`. | The error carries the original exception as its cause; fix the source's `close()` so it does not throw a checked exception. | [Error codes](../reference/error-codes.md#the-codes) |

## Never

| Rule | Why | Read |
|---|---|---|
| Cast an `EnumerableList` to a writable list, or wrap it to write through. | It does not accept writes. | [Lists](../guides/lists.md#read-it) |
| Override a change method in an `AbstractEnumerableList` subclass. | They are `final`, so a subclass cannot make the list writable. | [Custom lists](../guides/custom-lists.md#abstractenumerablelist) |
| Rely on a `null` item coming back inside an `Optional`. | An `Optional` cannot hold `null`, so the result is empty. `firstOrFail` and `sole` return the item as `null`. | [Lists](../guides/lists.md#find-items) |
| Call `Map.merge`, `put`, `putAll` or `putIfAbsent` on an `EnumerableMap` to combine maps. | The map is read-only, so every change method throws. `mergeWith` lets the other map win; `union` lets this map win and keeps a stored `null`. | [Keyed maps](../guides/keyed.md#combine-two-maps) |
| Pair two lists into a map with `zip` or `Collectors.toMap`. | `zip` drops the extra items without an error and `toMap` throws on a duplicate key; `combine` throws `SIZE_MISMATCH` on different sizes and lets a later duplicate key win. | [Lists](../guides/lists.md#combine-as-a-map) |
| Put secrets or personal data in an issue or a report. | Issues are public. | [Report an issue](report-issue.md) |
