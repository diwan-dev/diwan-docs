# Errors

Every error the collections package throws on purpose is a `DiwanCollectionsException`, which is a
`DiwanException`. Every error code has its own exception class, so you catch the class that names
the case. Catch `DiwanCollectionsException` for any collections error, or `DiwanException` for any
Diwan error. `DiwanCollectionsException` is abstract and is never thrown itself.

## Where they live

| Type | Package | Holds |
|---|---|---|
| `DiwanCollectionsException` | `org.aristonis.diwan.collection` | The base of every collections error. |
| `DiwanCollectionsErrorCode` | `org.aristonis.diwan.collection` | The codes, all starting with `diwan.collections.`. |
| `DiwanCollectionsItemNotFoundException`, `DiwanCollectionsRangeTooLargeException` and one class per other code | `org.aristonis.diwan.collection.exception` | Every code has its own class here. The [Error codes](reference/error-codes.md) page lists the class of each code. |

Every exception class extends `DiwanCollectionsException`, so a catch of the base type covers them
all. Catch a specific class first when you handle one case on its own.

## Catch an error

Catch the class of the case you handle, and the base type for the rest:

=== "Java"
    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsRangeTooLargeException;

    try {
        EnumerableList.range(0, Integer.MAX_VALUE);
    } catch (DiwanCollectionsRangeTooLargeException e) {
        // handle this one case
    }

    try {
        EnumerableList.make(1, 2, 3).sole();
    } catch (DiwanCollectionsException e) {
        Object count = e.context().get("count"); // 3, for logs
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsRangeTooLargeException

    try {
        EnumerableList.range(0, Int.MAX_VALUE)
    } catch (e: DiwanCollectionsRangeTooLargeException) {
        // handle this one case
    }

    try {
        EnumerableList.make(1, 2, 3).sole()
    } catch (e: DiwanCollectionsException) {
        val count = e.context()["count"]  // 3
    }
    ```

## Read a code

Clients catch classes. `errorCode()` and `context()` are for logs: `errorCode().code()` returns the full
code text, such as `diwan.collections.MULTIPLE_ITEMS_FOUND`, and `context()` the values the code declares.
Every code has a kind, `data`, `usage` or `environment` (an outside failure that a retry will not fix, such as a source that fails to close), and declares the context keys it fills. Context values are
numbers or names, never an item of the list. The full list of codes, with the operation that throws
each one, is on the [Error codes](reference/error-codes.md) page.

## Errors that stay JDK types

Some failures keep the standard type because they are the contract of `java.util.List` or plain
argument checks. They are listed on the [Error codes](reference/error-codes.md#errors-that-stay-jdk-types)
page.
