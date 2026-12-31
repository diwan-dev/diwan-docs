# Error codes

Every error the collections package throws on purpose carries one of the codes below. To catch an error and read its code and context, see [Errors](../errors.md).

## Diwan errors { #the-codes }

Every code starts with `diwan.collections.`. Every code has its own exception class in `org.aristonis.diwan.collection.exception`, and the Meaning column names it. Catch the class; the code is for logs.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.collections.ITEM_NOT_FOUND` | data | none | `firstOrFail()` and `sole()` on an empty list or lazy view, `firstOrFail(Predicate)` and `sole(Predicate)` when no item matches, on a list or a lazy view. Thrown as `DiwanCollectionsItemNotFoundException`. | Check the list before you call it, or use `first()` for an optional result. |
| `diwan.collections.MULTIPLE_ITEMS_FOUND` | data | `count` | `sole()` when the list holds more than one item, `sole(Predicate)` when more than one item matches, and the same two on a lazy view. A lazy view stops at the second item or match, so its count is 2: the number found before the search stopped. Thrown as `DiwanCollectionsMultipleItemsFoundException`. | Narrow the predicate so one item matches, or use `first()`. |
| `diwan.collections.RANGE_TOO_LARGE` | usage | `from`, `to` | `range(from, to)` when the range holds more values than a list can contain. Thrown as `DiwanCollectionsRangeTooLargeException`. | Pass a smaller range. |
| `diwan.collections.PAD_SIZE_TOO_LARGE` | usage | `size` | `pad(size, value)` when the requested size is too large to build. Thrown as `DiwanCollectionsPadSizeTooLargeException`. | Pass a smaller size. |
| `diwan.collections.NULL_SORT_KEY` | usage | `index` | `sortedBy` when the key function returns null for an item, and `sortKeys()` and `sortKeys(direction)` when a key is null. `index` is the position of that item or entry. `sortKeys(order)` never throws it: the comparator decides. Thrown as `DiwanCollectionsNullSortKeyException`. | Return a non-null key for every item. |
| `diwan.collections.NULL_FLAT_MAP_RESULT` | usage | `index` | `flatMap` when the function returns null for an item. `index` is the position of that item. Thrown as `DiwanCollectionsNullFlatMapResultException`. | Return a list, never null, from the function. |
| `diwan.collections.NULL_CALLBACK_RESULT` | usage | `member`, `argument` | `applyWhen`, `applyUnless` and `applyWhenEmpty` when the callback or `otherwise` returns null, `sumDecimal`, on a list or a lazy view, when the value function returns null, `mapWithKeys` when the mapper returns null, `mode()`, `groupBy`, `chunkBy` and `shuffled` (the last two only through a custom list) and any other list operation of a custom list whose `newList` hook returns null. `member` is the operation and `argument` the callback. Thrown as `DiwanCollectionsNullCallbackResultException`. | Return a value from the callback, never null. |
| `diwan.collections.GROUP_COUNT_TOO_SMALL` | usage | `groups` | `split(groups)` and `splitIn(groups)` when `groups` is below 1. `groups` holds the value you passed. Thrown as `DiwanCollectionsGroupCountTooSmallException`. | Pass a group count of 1 or more. |
| `diwan.collections.STEP_TOO_SMALL` | usage | `step` | `nth(step)` when `step` is below 1, and `sliding(size, step)`, on a list or a lazy view, when `step` is below 1 and `size` is valid. `step` holds the value you passed. Thrown as `DiwanCollectionsStepTooSmallException`. | Pass a step of 1 or more. |
| `diwan.collections.COUNT_TOO_SMALL` | usage | `count` | `take(count)`, `takeLast(count)` and `skip(count)`, on a list or a lazy view, when `count` is below 0. `count` holds the value you passed. Thrown as `DiwanCollectionsCountTooSmallException`. | Pass a count of 0 or more. For the items at the end, call `takeLast`. |
| `diwan.collections.SIZE_TOO_SMALL` | usage | `size` | `chunk(size)` and `sliding(size, step)`, on a list or a lazy view, when `size` is below 1, and `forPage(page, perPage)` when `perPage` is below 1. `size` holds that value. Thrown as `DiwanCollectionsSizeTooSmallException`. | Pass a size of 1 or more. |
| `diwan.collections.SUM_OVERFLOW` | data | none | `sum`, on a list or a lazy view, when the exact total of all values does not fit a long, after every value was read. Thrown as `DiwanCollectionsSumOverflowException`. | Sum smaller parts, or use `sumDecimal`. |
| `diwan.collections.SCALE_TOO_SMALL` | usage | `scale` | `percentage(test, scale)`, `percentageDecimal` and `sumDecimal` in both forms, on a list or a lazy view, when `scale` is below 0. `scale` holds the value you passed. Thrown as `DiwanCollectionsScaleTooSmallException`. | Pass a scale of 0 or more. |
| `diwan.collections.PATH_VALUE_TYPE_MISMATCH` | data | `member`, `expected`, `actual` | `getAs` when the value at the path is not an instance of the requested type. `member` names the operation, `expected` is the requested class and `actual` the class found; both are class names, never the value. Thrown as `DiwanCollectionsPathValueTypeMismatchException`. | Request the type the value holds, or check the data. |
| `diwan.collections.EMPTY_PATH` | usage | `member` | `dataGet`, `dataSet`, `dataFill` and `dataForget` with an empty list of segments. `member` names the operation. Thrown as `DiwanCollectionsEmptyPathException`. | Pass at least one segment. |
| `diwan.collections.PATH_MALFORMED` | usage | `member`, `position` | A `String` path is empty or has an empty segment. `position` is the index of the empty segment. Thrown as `DiwanCollectionsPathMalformedException`. | Fix the path. |
| `diwan.collections.PATH_SET_CONFLICT` | data | `member`, `position`, `actual` | `dataSet` and `dataFill` when a write meets a value it cannot write into, such as a scalar root, a scalar or a stored null in the way, a list index past the end, or a list segment that is not an index. `dataForget` never throws it. `position` is the segment and `actual` the class name of the value met. Thrown as `DiwanCollectionsPathSetConflictException`. | Check the data or write at a shorter path. |
| `diwan.collections.PATH_KEY_NOT_SEGMENT` | data | `member`, `depth` | `dot` or `undot` met a key that is `null`, not a `String`, empty or holds a dot. `depth` is the nesting depth. Thrown as `DiwanCollectionsPathKeyNotSegmentException`. | Rename the key or read it with the segment-list form. |
| `diwan.collections.PATH_CYCLE` | data | `member`, `depth` | `dot` met a map or list that contains itself. `depth` is where the cycle closed. Thrown as `DiwanCollectionsPathCycleException`. | Remove the cycle. |
| `diwan.collections.SOURCE_CLOSE_FAILED` | environment | none | A checked exception came out of `close()` when a lazy chain closed its source, including every terminal member of a lazy view that closes its source; the cause is the original exception. Thrown as `DiwanCollectionsSourceCloseFailedException`. | Fix the source `close()` so it does not throw a checked exception. |
| `diwan.collections.SIZE_MISMATCH` | usage | `keyCount`, `valueCount` | `combine(values)` when the values list has a different size than the key list. Thrown as `DiwanCollectionsSizeMismatchException`. | Pass a values list with one value per key. |
| `diwan.collections.PRODUCT_TOO_LARGE` | usage | `sizes` | `crossJoin(...)` when the result would have more rows than a list can hold; `sizes` holds every input list size, this list first. Thrown as `DiwanCollectionsProductTooLargeException`. | Join fewer or smaller lists. |

Context values are numbers, lists of numbers or names, never an item of the list.

## The message

The message of every error reads `<code>: <text>`. The text never holds an item of the list. For
example:

```text
diwan.collections.PAD_SIZE_TOO_LARGE: pad size 2147483647 is too large
```

A code with no context keys puts only its text after the code. For example:

```text
diwan.collections.SUM_OVERFLOW: sum overflows a long
```

A code that rejects a number below 1 uses the form `<member> <argument> must be at least 1: <value>`.
For example:

```text
diwan.collections.GROUP_COUNT_TOO_SMALL: split groups must be at least 1: 0
```

A code that rejects a number below 0 uses the form `<member> scale must be at least 0: <value>`.
For example:

```text
diwan.collections.SCALE_TOO_SMALL: percentage scale must be at least 0: -1
```

A code that rejects a value of the wrong type or an empty path names the value and the expected
class, or the operation. For example:

```text
diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value is java.lang.Integer, expected java.lang.String
```

```text
diwan.collections.EMPTY_PATH: dataGet segments must not be empty
```

A path error names the member and a position or depth, never a key, the path text or a value:

```text
diwan.collections.PATH_MALFORMED: dataGet path has an empty segment at position 1
```

## Native Java exceptions { #errors-that-stay-jdk-types }

Some failures keep the standard type because they are the contract of `java.util.List` or plain
argument checks.

| Type | Where | Why it stays a Java type |
|---|---|---|
| `UnsupportedOperationException` | A change to the list (`add`, `remove`, `set`, `clear` and the like). | Read-only change, `java.util.List` contract: an `EnumerableList` is read-only. |
| `IndexOutOfBoundsException` | `get` and `subList` with a bad index or range. | `java.util.List` contract. |
| `NullPointerException` | A null argument where a value is required, named by the parameter. | Null argument. |

These stay JDK types until the shared Diwan classes exist, a contracts question tracked for the
next release.

## JSON writer errors { #json-writer-errors }

`toJson`, `toPrettyJson` and `StrictJsonEncoder` do not throw a collections exception. They throw
the exception classes of `diwan-contracts`, and their codes are the contracts `JSON_*` codes. No
collections code is added for them. Each code has its own class, named in its row; all of them
extend `DiwanContractsJsonEncodingException`, so catch that base to handle every JSON error at once,
and read the context keys the code declares. The codes are described in the
[Errors](../guides/json.md#errors) section of the JSON page.

| Code | When | What to do |
|---|---|---|
| [`JSON_UNSUPPORTED_TYPE`](../guides/json.md#errors) | A value, or a `Jsonable` text or `Arrayable` map, is `null` or outside the value model. The context key `type` holds the class name. Thrown as `DiwanContractsJsonUnsupportedTypeException`. | Convert the value to one of the types the writer accepts before you encode it. |
| [`JSON_NOT_FINITE`](../guides/json.md#errors) | A `Float` or `Double` is `NaN` or infinite. Thrown as `DiwanContractsJsonNotFiniteException`. | Replace it with a finite number, or with `null`, before you encode it. |
| [`JSON_KEY_NOT_STRING`](../guides/json.md#errors) | A map key is `null` or not a `String`. The context key `type` holds the class name. Thrown as `DiwanContractsJsonKeyNotStringException`. | Use `String` keys only. |
| [`JSON_INVALID_TEXT`](../guides/json.md#errors) | A string or key holds a lone or reversed surrogate. Thrown as `DiwanContractsJsonInvalidTextException`. | Fix the text so every surrogate is part of a valid pair before you encode it. |
| [`JSON_TOO_DEEP`](../guides/json.md#errors) | The nesting passes the depth limit. The context keys `depth` and `limit` hold the numbers. Thrown as `DiwanContractsJsonTooDeepException`. | Flatten the structure or split it into smaller values. |
