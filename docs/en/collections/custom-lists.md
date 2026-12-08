# Custom lists

Your own types can join in. Implement `Enumerable<T>` for any sequence, or extend
`AbstractEnumerableList<T>` for a read-only list with every method from [Lists](lists.md).

## Enumerable

`Enumerable<T>` is an `Iterable<T>` with conversions. Only `iterator()` is abstract: implement it
and the type gets `stream`, `toList`, `toSet`, `toMap`, `groupBy`, `count`, `isEmpty` and
`findFirst`.

=== "Java"

    ```java
    import java.util.ArrayList;
    import java.util.Collections;
    import java.util.Iterator;
    import java.util.List;
    import java.util.Set;
    import org.aristonis.diwan.collection.Enumerable;

    public final class Tags implements Enumerable<String> {
        private final List<String> values;

        public Tags(List<String> values) {
            this.values = new ArrayList<>(values);
        }

        @Override
        public Iterator<String> iterator() {
            return Collections.unmodifiableList(values).iterator();
        }
    }

    Set<String> unique = new Tags(List.of("java", "sql", "java")).toSet(); // [java, sql]
    ```

=== "Kotlin"

    ```kotlin
    import java.util.Collections
    import org.aristonis.diwan.collection.Enumerable

    class Tags(values: List<String>) : Enumerable<String> {
        private val values = ArrayList(values)

        override fun iterator(): MutableIterator<String> {
            return Collections.unmodifiableList(values).iterator()
        }
    }

    val unique = Tags(listOf("java", "sql", "java")).toSet() // [java, sql]
    ```

The default `count()` walks the whole sequence. Override it when your type knows its size.

## AbstractEnumerableList

`AbstractEnumerableList<T>` is the base class for a read-only `EnumerableList`. A subclass supplies
`get(int)` and `size()`; the factories and lookups from [Lists](lists.md) come with it.

=== "Java"

    ```java
    import java.util.RandomAccess;
    import org.aristonis.diwan.collection.AbstractEnumerableList;

    public final class Squares extends AbstractEnumerableList<Integer> implements RandomAccess {
        private final int count;

        public Squares(int count) {
            this.count = count;
        }

        @Override
        public Integer get(int index) {
            if (index < 0 || index >= count) {
                throw new IndexOutOfBoundsException("Index: " + index);
            }
            return index * index;
        }

        @Override
        public int size() {
            return count;
        }
    }

    int nine = new Squares(5).firstOrFail(n -> n > 5); // 9
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.AbstractEnumerableList

    class Squares(private val count: Int) : AbstractEnumerableList<Int>(), RandomAccess {

        override fun get(index: Int): Int {
            if (index < 0 || index >= count) {
                throw IndexOutOfBoundsException("Index: $index")
            }
            return index * index
        }

        override val size: Int
            get() = count
    }

    val nine = Squares(5).firstOrFail { it > 5 } // 9
    ```

What the base class does:

- Every change method (`add`, `remove`, `set`, `clear`, `sort`, `removeIf` and the rest) is `final`
  and throws `UnsupportedOperationException`, so a subclass cannot make the list writable.
- `subList` returns a read-only view.
- On Java 21 and later, `removeFirst` and `removeLast` refuse like the other change methods, and
  `reversed()` returns a plain read-only `List` view, not an `EnumerableList`.
- The class is not `RandomAccess`. Add it, as above, when your `get` runs in constant time.
