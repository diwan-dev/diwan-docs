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
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;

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
    import org.aristonis.diwan.collection.list.AbstractEnumerableList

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

## Keep your own type and decide what is the same

By default an operation that keeps elements returns a plain read-only `EnumerableList`. Two
protected methods of `AbstractEnumerableList<T>` change that. Neither is on the `EnumerableList`
interface, and a subclass that overrides neither behaves as before.

- `newList(List<T> elements)` builds the result of an operation, so the result can be your own type.
- `sameness(Object element)` returns the key that decides whether two elements count as the same.

=== "Java"

    ```java
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;

    public final class Names extends AbstractEnumerableList<String> {
        private final List<String> values;

        public Names(List<String> values) {
            this.values = List.copyOf(values);
        }

        @Override
        public String get(int index) {
            return values.get(index);
        }

        @Override
        public int size() {
            return values.size();
        }

        @Override
        protected EnumerableList<String> newList(List<String> elements) {
            return new Names(elements);
        }

        @Override
        protected Object sameness(Object element) {
            if (element instanceof String text) {
                return text.toLowerCase();
            }
            return super.sameness(element);
        }
    }

    EnumerableList<String> unique = new Names(List.of("a", "A", "b")).unique();
    // [a, b], and unique is a Names

    EnumerableList<String> rest = new Names(List.of("a", "B", "c")).diff(List.of("A", "b"));
    // [c], and rest is a Names
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.list.AbstractEnumerableList

    class Names(values: List<String>) : AbstractEnumerableList<String>() {
        private val values = values.toList()

        override fun get(index: Int): String = values[index]

        override val size: Int
            get() = values.size

        override fun newList(elements: MutableList<String>): EnumerableList<String> {
            return Names(elements)
        }

        override fun sameness(element: Any?): Any? {
            if (element is String) {
                return element.lowercase()
            }
            return super.sameness(element)
        }
    }

    val unique = Names(listOf("a", "A", "b")).unique()
    // [a, b], and unique is a Names

    val rest = Names(listOf("a", "B", "c")).diff(listOf("A", "b"))
    // [c], and rest is a Names
    ```

### Which operations use the hooks

`newList` builds the result of `sortedBy`, `sortUsing`, `unique` (both forms), `duplicates()`,
`diff`, `intersection`, `filter`, `reject`, `concat`, `reverse`, `partition`, `take`, `takeLast`, `skip`,
`slice`, `nth`, `forPage`, `takeUntil`, `takeWhile`, `skipUntil`, `skipWhile`, `shuffled` (both forms), `groupBy`, `where`,
`whereNull`, `whereNotNull` (both forms), `whereIn`, `whereNotIn`, `whereBetween`, `whereNotBetween`
and `whereInstanceOf(Class...)`.
`whereInstanceOf(Class<R>)` returns a plain list of `R` and never calls `newList`, because the
element type changes.
`partition` calls it once for each half.

### Groups

`groupBy` calls `newList` once for each group, in key order, and each call receives a fresh list. Only the one-function `groupBy(key)` uses the hook; `groupBy(key, value)` never calls `newList`, because its groups hold the mapped values, not the elements. The
outer map is a plain map and never calls it.

A `newList` that returns `null` makes `groupBy` throw a `DiwanCollectionsException` with the code
`NULL_CALLBACK_RESULT`, the member set to `groupBy` and the argument set to `newList`.

`chunk`, `chunkWhile`, `chunkBy`, `split`, `splitIn` and `sliding` call `newList` once for each inner list.
The outer list is a plain list and does not call it. An empty result calls it for no inner list.

`mode()` calls `newList` once per call, also for an empty result.

`sameness` is used by `unique()`, `duplicates()`, `diff`, `intersection` and `mode()`. `mode()`
calls it once for each non-null element.

These operations never call `newList`: `pad`, `applyWhenEmpty`, `map`, `pluck`, `flatMap`, `zip`, `zipAll`, `duplicates(function)`
and `mode(function)`. The scalar aggregates `sum`, `sumDouble`,
`sumDecimal`, `avg`, `median`, `min`, `max`, `percentage`, `percentageDecimal`, `reduce` and `every`
call neither hook either.

`unique(function)`, `duplicates(function)` and `mode(function)` never call `sameness`, and neither
do the scalar aggregates, `contains`, `indexOf` and `equals`.

### Rules

- `newList` receives a working list that holds exactly the result elements in order, possibly
  including `null`. Return a read-only list with exactly those elements in that order. Do not
  return this list or change it. The default `newList` keeps the argument as the storage of the
  result, without a copy. If you call `super.newList(list)`, pass a list that nothing else changes.
  An override may use the argument as its own storage, but must not keep another reference that
  changes it later.
- `newList` must not return `null`. A `null` result throws a `DiwanCollectionsException` with the
  code `NULL_CALLBACK_RESULT`, the member set to the operation name and the argument set to
  `newList`.
- `sameness` is a pure function of the element. It accepts any object, including `null` and objects
  of other types.
- Keys are compared with `equals` and `hashCode`. A `null` key is replaced by the element itself.
- `unique` keeps the first element of each group of the same key.
- `mode()` keeps the first element of each group of the same key and returns every group with the highest count.
- `diff` and `intersection` apply `sameness` to the elements of the other iterable too.
