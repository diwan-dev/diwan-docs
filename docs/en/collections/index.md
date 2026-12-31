# Diwan Collections

Diwan Collections gives read-only lists and sequences that turn into plain JDK collections when you
need them. It depends on the JDK and diwan-contracts.

## Types

The public types live in five packages: `org.aristonis.diwan.collection` holds the core types and
the root exception, `.exception` the specific errors, `.list` the list base class and `Partition`,
`.path` the `Arr` helper and `.json` the strict JSON encoder.

| Type | What it is |
|---|---|
| [`EnumerableList<T>`](guides/lists.md) | A read-only `List` that is also an `Enumerable`, with factories and lookups. |
| [`EnumerableMap<K, V>`](guides/keyed.md) | A read-only `Map` that keeps the order of its source, with keyed operations. |
| [`Enumerable<T>`](guides/custom-lists.md#enumerable) | A read-only sequence that converts to a list, set or map. |
| [`AbstractEnumerableList<T>`](guides/custom-lists.md#abstractenumerablelist) | A base class for your own read-only `EnumerableList`. |
| [`DiwanCollectionsItemNotFoundException`](reference/error-codes.md) | A `DiwanCollectionsException` thrown when a lookup finds no item. |
| [`DiwanCollectionsMultipleItemsFoundException`](reference/error-codes.md) | A `DiwanCollectionsException` thrown when `sole` finds more than one item. |
| [`DiwanCollectionsException`](reference/error-codes.md) | The root of the errors the package throws on purpose. |
| [`DiwanCollectionsErrorCode`](reference/error-codes.md) | The error codes of the package. |
| [`SortDirection`](guides/lists.md) | The direction of `sortedBy` and `sortKeys`: `ASC` or `DESC`. |
| [`Partition<T>`](guides/lists.md) | The result of `partition`: the items that passed and the items that failed. |
| [`Arr`](guides/paths.md) and `EnumerableList.wrap` | Path helpers: `Arr` reads, writes and removes values by dot path in nested maps and lists, and copies or guards a whole tree; `wrap` puts one value in a list. |

`groupBy` returns an [`EnumerableMap<K, V>`](guides/keyed.md), a read-only map whose groups are `EnumerableList` values.

A short example:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
    String grace = names.sole(n -> n.startsWith("G"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val byLength: Map<Int, List<String>> = names.groupBy { it.length }
    val grace = names.sole { it.startsWith("G") }
    ```

A path lookup with `Arr`:

=== "Java"

    ```java
    import java.util.HashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.path.Arr;

    Map<String, Object> app = new HashMap<>();
    app.put("name", "Diwan");
    Map<String, Object> config = new HashMap<>();
    config.put("app", app);
    Object name = Arr.get(config, "app.name", null);       // Diwan
    Object host = Arr.get(config, "app.host", "localhost"); // localhost
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.path.Arr

    val config = mapOf("app" to mapOf("name" to "Diwan"))
    val name = Arr.get(config, "app.name", null)           // Diwan
    val host = Arr.get(config, "app.host", "localhost")    // localhost
    ```

## Next steps

- [Getting started](getting-started.md): install the package and add the module.
- [Lists](guides/lists.md): create a read-only list, convert it and find items in it.
- [Custom lists](guides/custom-lists.md): make your own `Enumerable` or `EnumerableList`.
- [JSON](guides/json.md): write a list or map as JSON with `toJson()` and `toPrettyJson()`.
- [Lazy](guides/lazy.md): a lazy view (`lazy()`) that reads a source only as far as a chain needs and closes an `AutoCloseable` source when the chain is done.
- [AI agents](ai/index.md): give your coding agent the Diwan Collections rules and skills.

## Source

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
