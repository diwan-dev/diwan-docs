# Error codes

Every error the collections package throws on purpose is a `DiwanCollectionsException`, which is a
`DiwanException`. One catch of either type covers all of them. The code, the kind and the context
come from the shared base: `errorCode()` returns the code, `errorCode().code()` its full text, and
`context()` the values the code declares.

## The codes

Every code starts with `diwan.collections.`.

| Code | Kind | Context keys | Thrown by |
|---|---|---|---|
| `diwan.collections.ITEM_NOT_FOUND` | data | none | `firstOrFail()` and `sole()` on an empty list, `firstOrFail(Predicate)` and `sole(Predicate)` when no item matches. It is thrown as `ItemNotFoundException`. |
| `diwan.collections.MULTIPLE_ITEMS_FOUND` | data | `count` | `sole()` when the list holds more than one item, `sole(Predicate)` when more than one item matches. It is thrown as `MultipleItemsFoundException`. |
| `diwan.collections.RANGE_TOO_LARGE` | usage | `from`, `to` | `range(from, to)` when the range holds more values than a list can contain. |
| `diwan.collections.PAD_SIZE_TOO_LARGE` | usage | `size` | `pad(size, value)` when the requested size is too large to build. |
| `diwan.collections.NULL_SORT_KEY` | usage | `index` | `sortBy` and `sortKeys` when the key function returns null for an item. `index` is the position of that item. For `sortKeys`, it is the position of the entry with the null key. |
| `diwan.collections.NULL_FLAT_MAP_RESULT` | usage | `index` | `flatMap` when the function returns null for an item. `index` is the position of that item. |
| `diwan.collections.NULL_CALLBACK_RESULT` | usage | `member`, `argument` | `applyWhen` and `applyUnless` when the callback or `otherwise` returns null, `sumDecimal` when the value function returns null, `mapWithKeys` when the mapper returns null, `mode()`, `groupBy` and any other list operation of a custom list whose `newList` hook returns null. `member` is the operation and `argument` the callback. |
| `diwan.collections.GROUP_COUNT_TOO_SMALL` | usage | `groups` | `split(groups)` and `splitIn(groups)` when `groups` is below 1. `groups` holds the value you passed. |
| `diwan.collections.STEP_TOO_SMALL` | usage | `step` | `nth(step)` when `step` is below 1, and `sliding(size, step)` when `step` is below 1 and `size` is valid. `step` holds the value you passed. |
| `diwan.collections.SIZE_TOO_SMALL` | usage | `size` | `chunk(size)` and `sliding(size, step)` when `size` is below 1, and `forPage(page, perPage)` when `perPage` is below 1. `size` holds that value. |
| `diwan.collections.SUM_OVERFLOW` | data | none | `sum` when the exact total of all values does not fit a long, after every value was read. |
| `diwan.collections.SCALE_TOO_SMALL` | usage | `scale` | `percentage(test, scale)`, `percentageDecimal` and `sumDecimal` in both forms, when `scale` is below 0. `scale` holds the value you passed. |
| `diwan.collections.PATH_VALUE_TYPE_MISMATCH` | data | `member`, `expected`, `actual` | `getAs` when the value at the path is not an instance of the requested type. `member` names the operation, `expected` is the requested class and `actual` the class found; both are class names, never the value. |
| `diwan.collections.EMPTY_PATH` | usage | `member` | `dataGet` and `dataSet` with an empty list of segments. `member` names the operation. |
| `diwan.collections.PATH_MALFORMED` | usage | `member`, `position` | A `String` path is empty or has an empty segment. `position` is the index of the empty segment. Fix the path. |
| `diwan.collections.PATH_SET_CONFLICT` | data | `member`, `position`, `actual` | A write meets a value it cannot write into, such as a scalar or a stored null, or a list index past the end. `position` is the segment and `actual` the class name of the value met. Check the data or write at a shorter path. |
| `diwan.collections.PATH_KEY_NOT_SEGMENT` | data | `member`, `depth` | `dot` met a key that is empty or holds a dot. `depth` is the nesting depth. Rename the key or read it with the segment-list form. |
| `diwan.collections.PATH_CYCLE` | data | `member`, `depth` | `dot` met a map or list that contains itself. `depth` is where the cycle closed. Remove the cycle. |

Context values are numbers or names, never an item of the list.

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

## Errors that stay JDK types

Some failures keep the standard type because they are the contract of `java.util.List` or plain
argument checks:

- A change to the list (`add`, `remove`, `set`, `clear` and the like) throws
  `UnsupportedOperationException`, because an `EnumerableList` is read-only.
- `get` and `subList` with a bad index or range throw the `IndexOutOfBoundsException` of
  `java.util.List`.
- A null argument where a value is required throws `NullPointerException`, named by the parameter.
- A non-String nested key in `dot` and `undot` throws `ClassCastException`.

## Catch an error

Catch `DiwanCollectionsException` and read the code and the context:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;
    import org.aristonis.diwan.collection.EnumerableList;

    try {
        EnumerableList.<String>empty().sole();
    } catch (DiwanCollectionsException e) {
        String code = e.errorCode().code();   // diwan.collections.ITEM_NOT_FOUND
        Object context = e.context();         // {}
    }

    try {
        EnumerableList.make(1, 2, 3).sole();
    } catch (DiwanCollectionsException e) {
        Object count = e.context().get("count"); // 3
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException
    import org.aristonis.diwan.collection.EnumerableList

    try {
        EnumerableList.empty<String>().sole()
    } catch (e: DiwanCollectionsException) {
        val code = e.errorCode().code()   // diwan.collections.ITEM_NOT_FOUND
        val context = e.context()         // {}
    }

    try {
        EnumerableList.make(1, 2, 3).sole()
    } catch (e: DiwanCollectionsException) {
        val count = e.context()["count"]  // 3
    }
    ```

## JSON writer errors { #json-writer-errors }

`toJson`, `toPrettyJson` and `StrictJsonEncoder` do not throw a collections exception. They throw
the `JsonEncodingException` of `diwan-contracts`, and its codes are the contracts `JSON_*` codes.
No collections code is added for them. Catch `JsonEncodingException` to handle them, and read the
context keys the code declares. The codes are described in the [Errors](json.md#errors)
section of the JSON page.

| Code | When | What to do |
|---|---|---|
| [`JSON_UNSUPPORTED_TYPE`](json.md#errors) | A value, or a `Jsonable` text or `Arrayable` map, is `null` or outside the value model. The context key `type` holds the class name. | Convert the value to one of the types the writer accepts before you encode it. |
| [`JSON_NOT_FINITE`](json.md#errors) | A `Float` or `Double` is `NaN` or infinite. | Replace it with a finite number, or with `null`, before you encode it. |
| [`JSON_KEY_NOT_STRING`](json.md#errors) | A map key is `null` or not a `String`. The context key `type` holds the class name. | Use `String` keys only. |
| [`JSON_INVALID_TEXT`](json.md#errors) | A string or key holds a lone or reversed surrogate. | Fix the text so every surrogate is part of a valid pair before you encode it. |
| [`JSON_TOO_DEEP`](json.md#errors) | The nesting passes the depth limit. The context keys `depth` and `limit` hold the numbers. | Flatten the structure or split it into smaller values. |
