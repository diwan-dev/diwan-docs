# JSON

An `EnumerableList` and an `EnumerableMap` write themselves as JSON text with `toJson()` and
`toPrettyJson()`. The text comes from a built-in writer, `StrictJsonEncoder`, that accepts a closed
set of value types and fails with an error on anything else. It never guesses a format for a type
it does not know, and it never parses text.

Both collection types implement the `Jsonable` contract, so one can sit inside another list, map
or `Jsonable` value and write its own text there. `StrictJsonEncoder` lives in the package
`org.aristonis.diwan.collection.json` and implements the `JsonEncoder` contract, so any code can
use it without a collection.

## Write a list or a map

`toJson()` gives compact text with no whitespace. `toPrettyJson()` gives the same value indented.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableList<Object> list = EnumerableList.make("a", 1, true, null);
    String compact = list.toJson();         // ["a",1,true,null]
    String pretty = list.toPrettyJson();
    // [
    //   "a",
    //   1,
    //   true,
    //   null
    // ]

    EnumerableMap<String, Integer> map = EnumerableList.make("x", "y").flip();
    String object = map.toJson();           // {"x":0,"y":1}
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val list = EnumerableList.make<Any?>("a", 1, true, null)
    val compact = list.toJson()         // ["a",1,true,null]
    val pretty = list.toPrettyJson()
    // [
    //   "a",
    //   1,
    //   true,
    //   null
    // ]

    val map = EnumerableList.make("x", "y").flip()
    val obj = map.toJson()              // {"x":0,"y":1}
    ```

Elements are read once, in order. The text does not change the collection.

## Choose the encoder

Each write has a second form that takes a `JsonEncoder`. Use it to write with your own encoder, or
to write with the built-in one through the same call.

| Member | Result |
|---|---|
| `toJson()` | Compact text from `StrictJsonEncoder`. |
| `toPrettyJson()` | Indented text from `StrictJsonEncoder`. |
| `toJson(encoder)` | Calls `encoder.encode` and returns its text. |
| `toPrettyJson(encoder)` | Calls `encoder.encodePretty` and returns its text. |

The encoder receives a read-only view of the elements, never the collection itself. Passing `null`
as the encoder throws a `NullPointerException` with the message `encoder`, before any element is
read.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.json.StrictJsonEncoder;
    import org.aristonis.diwan.contracts.support.JsonEncoder;

    JsonEncoder encoder = new StrictJsonEncoder();
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3);

    String compact = numbers.toJson(encoder);       // [1,2,3]
    String pretty = numbers.toPrettyJson(encoder);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.json.StrictJsonEncoder

    val encoder = StrictJsonEncoder()
    val numbers = EnumerableList.make(1, 2, 3)

    val compact = numbers.toJson(encoder)       // [1,2,3]
    val pretty = numbers.toPrettyJson(encoder)
    ```

## Use the writer directly

`StrictJsonEncoder` writes any value of the model below, not only a collection. It has no fields,
so one instance can be created once and shared.

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.json.StrictJsonEncoder;

    StrictJsonEncoder encoder = new StrictJsonEncoder();
    Map<String, Object> user = new LinkedHashMap<>();
    user.put("name", "Ada");
    user.put("tags", Arrays.asList("a", "b"));

    String compact = encoder.encode(user);        // {"name":"Ada","tags":["a","b"]}
    String pretty = encoder.encodePretty(user);
    int limit = encoder.maxDepth();               // 512
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.json.StrictJsonEncoder

    val encoder = StrictJsonEncoder()
    val user = linkedMapOf("name" to "Ada", "tags" to listOf("a", "b"))

    val compact = encoder.encode(user)        // {"name":"Ada","tags":["a","b"]}
    val pretty = encoder.encodePretty(user)
    val limit = encoder.maxDepth()            // 512
    ```

## What can be written

A value is tested against this list in order, so a value that is both a `Jsonable` and a `Map`
writes its own text.

| Java value | JSON |
|---|---|
| `null` | `null` |
| `Jsonable` | The text its `toJson(encoder)` returns, placed as it is. |
| `Arrayable` | An object built from its `toMap()`. |
| `Map` with `String` keys | An object, in the order of the map's own iterator. |
| `List` (including `EnumerableList`) | An array, in list order. |
| `String` | A quoted string. |
| `Boolean` | `true` or `false`. |
| `Byte`, `Short`, `Integer`, `Long`, `BigInteger`, `BigDecimal` | A number. |
| `Float`, `Double` | A number; `NaN` and infinity fail. |

Everything else fails with `JSON_UNSUPPORTED_TYPE`: enums, sets, arrays, characters, dates and
every other class. A map key that is `null` or not a `String` fails with `JSON_KEY_NOT_STRING`.
The error names the class, never the value. Convert such a value to one of the types above before
you write it.

A `LinkedHashMap` keeps its order. A map with the keys `"0"` and `"1"` stays an object, never an
array.

## Numbers

A whole number and a `BigDecimal` are written with their `toString()` text, so a `BigDecimal`
with a large exponent stays short, for example `1E+3`. A `Float` is written with
`Float.toString` and is never widened to a `double`, so `1.1f` is `1.1`, not `1.100000023841858`.
The decimal digits of a `Float` or a `Double` follow the JDK's `Float.toString` and
`Double.toString`, so they can differ between JDK versions.

`NaN` and infinity cannot be written in JSON and fail with `JSON_NOT_FINITE`.

## Strings

The writer escapes the quote, the backslash and every character below U+0020:

- `\b`, `\t`, `\n`, `\f` and `\r` use the short form.
- Every other control character is written as `\u00xx` with lowercase hex digits, for example
  `\u0001`.

Everything else is written raw: the slash `/`, non-ASCII text and the separators U+2028 and
U+2029. A string with a lone or reversed surrogate fails with `JSON_INVALID_TEXT`; nothing is
replaced.

!!! warning
    The text is data, not HTML-safe. Because `/`, U+2028 and U+2029 and non-ASCII text are
    written raw, JSON text put inside an HTML page or a `<script>` block can break out of it.
    Escape the text yourself before you place it in HTML.

## Pretty layout

`toPrettyJson()` indents two spaces per level, puts one space after each colon, starts every item
on its own line and has no trailing newline. An empty object stays `{}` and an empty array stays
`[]`.

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Object> source = new LinkedHashMap<>();
    source.put("id", 7);
    source.put("tags", Arrays.asList("a", "b"));
    source.put("empty", new LinkedHashMap<String, Object>());

    String pretty = EnumerableMap.of(source).toPrettyJson();
    // {
    //   "id": 7,
    //   "tags": [
    //     "a",
    //     "b"
    //   ],
    //   "empty": {}
    // }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val source = linkedMapOf(
        "id" to 7,
        "tags" to listOf("a", "b"),
        "empty" to linkedMapOf<String, Any?>(),
    )

    val pretty = EnumerableMap.of(source).toPrettyJson()
    // {
    //   "id": 7,
    //   "tags": [
    //     "a",
    //     "b"
    //   ],
    //   "empty": {}
    // }
    ```

The writer indents only the values it walks itself: maps, lists and `Arrayable` values. A nested
`Jsonable`, including a nested `EnumerableList` or `EnumerableMap`, is placed as its own compact
text. That text is never parsed, re-indented or checked, whichever encoder wrote it, so a custom
`Jsonable` that returns invalid JSON puts invalid JSON in the output.

## Errors

The writer throws the JSON exception classes of `diwan-contracts`, one class per code, all
extending `DiwanContractsJsonEncodingException`. Their codes are the contracts `JSON_*` codes; see
[Error codes](../reference/error-codes.md#json-writer-errors) for the class of each code.

| Code | When |
|---|---|
| `JSON_UNSUPPORTED_TYPE` | A value, or a `Jsonable` text or `Arrayable` map that is `null`, is outside the value model. The context key `type` holds the class name. |
| `JSON_KEY_NOT_STRING` | A map key is `null` or not a `String`. The context key `type` holds the class name. |
| `JSON_NOT_FINITE` | A `Float` or `Double` is `NaN` or infinite. |
| `JSON_INVALID_TEXT` | A string or key holds a lone or reversed surrogate. |
| `JSON_TOO_DEEP` | The nesting passes the depth limit. The context keys `depth` and `limit` hold the numbers. |

An exception thrown by your own `toJson` or `toMap` passes through unchanged.

## Depth limit

`maxDepth()` of `StrictJsonEncoder` is 512. Each nested map, list and `Arrayable` value is one
level; the text of a nested `Jsonable` is not counted. The count is kept per thread and shared by
every encoder instance, so a call that goes through another encoder continues the same count. A
collection that holds itself therefore fails with `JSON_TOO_DEEP` instead of a stack overflow.

## Thread safety

`StrictJsonEncoder` has no fields, so one instance is safe to share between threads. A collection
write is as thread-safe as the source it reads: a list or map that no thread changes can be
written from many threads.

## A changed adopted list

A list made with `adopt` reads from the list you handed over. If that source changes while
`toJson` reads it, the write throws a `ConcurrentModificationException`. Only the iterator and the
for-each loop of an adopted list are fail-fast, and the writer reads elements with the iterator;
`get(index)` and `size()` never check for a change. Do not change a handed-over list, as
[Create a list](lists.md#create-a-list) says.
