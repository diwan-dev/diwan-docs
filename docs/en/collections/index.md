# Diwan Collections

Diwan Collections gives read-only lists and sequences that turn into plain JDK collections when you
need them. It depends on the JDK only.

**In progress:** Diwan Collections is not published yet. These pages grow with the package.

## Types

Version 0.1.0 has five types, all in package `org.aristonis.diwan.collection`:

| Type | What it is |
|---|---|
| [`EnumerableList<T>`](lists.md) | A read-only `List` that is also an `Enumerable`, with factories and lookups. |
| [`Enumerable<T>`](custom-lists.md#enumerable) | A read-only sequence that converts to a list, set or map. |
| [`AbstractEnumerableList<T>`](custom-lists.md#abstractenumerablelist) | A base class for your own read-only `EnumerableList`. |
| [`ItemNotFoundException`](lists.md#errors) | Thrown when a lookup finds no item. |
| [`MultipleItemsFoundException`](lists.md#errors) | Thrown when `sole` finds more than one item. |

A short example:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    Map<Integer, List<String>> byLength = names.groupBy(String::length);
    String grace = names.sole(n -> n.startsWith("G"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val byLength: Map<Int, List<String>> = names.groupBy { it.length }
    val grace = names.sole { it.startsWith("G") }
    ```

## Next steps

- [Getting started](getting-started.md): install the package and add the module.
- [Lists](lists.md): create a read-only list, convert it and find items in it.
- [Custom lists](custom-lists.md): make your own `Enumerable` or `EnumerableList`.
- [AI agents](ai/index.md): give your coding agent the Diwan Collections rules and skills.

## Source

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
