# قوائم مخصّصة

تستطيع أنواعك أن تنضم. نفّذ `Enumerable<T>` لأي تسلسل، أو ورِّث `AbstractEnumerableList<T>` لقائمة للقراءة فقط فيها كل دوال [القوائم](lists.md).

## Enumerable { #enumerable }

`Enumerable<T>` هو `Iterable<T>` مع تحويلات. الدالة المجرّدة الوحيدة هي `iterator()`: نفّذها فيحصل النوع على `stream` و`toList` و`toSet` و`toMap` و`groupBy` و`count` و`isEmpty` و`findFirst`.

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

تمشي `count()` الافتراضية على التسلسل كله. أعد تعريفها (override) حين يعرف نوعك حجمه.

## AbstractEnumerableList { #abstractenumerablelist }

`AbstractEnumerableList<T>` صنف الأساس لقائمة `EnumerableList` للقراءة فقط. يقدّم الصنف الفرعي `get(int)` و`size()`، وتأتي معه دوال الإنشاء والبحث من [القوائم](lists.md).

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

ما يفعله صنف الأساس:

- كل دالة تغيير (`add` و`remove` و`set` و`clear` و`sort` و`removeIf` وغيرها) نهائية (`final`) وترمي `UnsupportedOperationException`، فلا يستطيع الصنف الفرعي أن يجعل القائمة قابلة للكتابة.
- تعيد `subList` عرضًا للقراءة فقط.
- على Java 21 وما بعدها، ترفض `removeFirst` و`removeLast` كبقية دوال التغيير، وتعيد `reversed()` عرض `List` عاديًا للقراءة فقط، لا `EnumerableList`.
- الصنف ليس `RandomAccess`. أضفه، كما في المثال، حين تعمل `get` عندك في زمن ثابت.
