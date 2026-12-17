# Upgrade guide

This page lists the changes to update when you move from 0.1.0 to the next release.

## 0.1.0 to the next release

### Three types moved package, two of them renamed (breaking)

Three types released in 0.1.0 moved to a new package, and the two exceptions also got the
`DiwanCollections` prefix. The behaviour is unchanged. Change the import, and the class name where
your code names an exception (for example in a `catch`).

| Type | Before | After |
|---|---|---|
| `AbstractEnumerableList` | `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `ItemNotFoundException` | `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `MultipleItemsFoundException` | `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

Replace the old import with the new one. The new import lines are:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.AbstractEnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException
    ```

No other import changes for types released in 0.1.0.
