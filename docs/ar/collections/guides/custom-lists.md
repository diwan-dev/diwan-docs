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

ما يفعله صنف الأساس:

- كل دالة تغيير (`add` و`remove` و`set` و`clear` و`sort` و`removeIf` وغيرها) نهائية (`final`) وترمي `UnsupportedOperationException`، فلا يستطيع الصنف الفرعي أن يجعل القائمة قابلة للكتابة.
- تعيد `subList` عرضًا للقراءة فقط.
- على Java 21 وما بعدها، ترفض `removeFirst` و`removeLast` كبقية دوال التغيير، وتعيد `reversed()` عرض `List` عاديًا للقراءة فقط، لا `EnumerableList`.
- الصنف ليس `RandomAccess`. أضفه، كما في المثال، حين تعمل `get` عندك في زمن ثابت.

## احتفظ بنوعك وحدّد ما يُعدّ متماثلًا { #keep-your-own-type }

افتراضيًا تعيد الدالة التي تُبقي العناصر `EnumerableList` عاديًا للقراءة فقط. دالتان محميتان في `AbstractEnumerableList<T>` تغيّران ذلك. لا توجد أيّ منهما في الواجهة `EnumerableList`، والصنف الفرعي الذي لا يعيد تعريف أيٍّ منهما يعمل كما كان.

- `newList(List<T> elements)` تبني نتيجة العملية، فيمكن أن تكون النتيجة من نوعك أنت.
- `sameness(Object element)` تعيد المفتاح الذي يقرّر هل يُعدّ عنصران متماثلين.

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

### أي العمليات تستخدم الدالتين { #which-operations-use-the-hooks }

تبني `newList` نتيجة `sortedBy` و`sortUsing` و`unique` (بالشكلين) و`duplicates()` و`diff` و`intersection` و`filter` و`reject` و`concat` و`reverse` و`partition` و`take` و`takeLast` و`skip` و`slice` و`nth` و`forPage` و`takeUntil` و`takeWhile` و`skipUntil` و`skipWhile` و`shuffled` (بالشكلين) و`groupBy` و`where` و`whereNull` و`whereNotNull` (بالشكلين) و`whereIn` و`whereNotIn` و`whereBetween` و`whereNotBetween` و`whereInstanceOf(Class...)`.
و`whereInstanceOf(Class<R>)` تعيد قائمة عادية من `R` ولا تستدعي `newList` أبدًا، لأن نوع العنصر يتغيّر.
تستدعيها `partition` مرة لكل نصف.

### المجموعات { #groups }

تستدعي `groupBy` الدالة `newList` مرة لكل مجموعة، بترتيب المفاتيح، وتستلم كل استدعاءة قائمة جديدة. لا تستخدم الخطاف إلا `groupBy(key)` ذات الدالة الواحدة؛ أما `groupBy(key, value)` فلا تستدعي `newList` أبدًا، لأن مجموعاتها تحمل القيم المحوّلة لا العناصر. الخريطة الخارجية خريطة عادية ولا تستدعيها.

الدالة `newList` التي تعيد `null` تجعل `groupBy` يرمي `DiwanCollectionsException` بالرمز `NULL_CALLBACK_RESULT`، ويُضبط العضو على `groupBy` والوسيط على `newList`.

تستدعي `chunk` و`chunkWhile` و`chunkBy` و`split` و`splitIn` و`sliding` الدالة `newList` مرة لكل قائمة داخلية. القائمة الخارجية قائمة عادية ولا تستدعيها. النتيجة الفارغة لا تستدعيها لأي قائمة داخلية.

تستدعي `mode()` الدالة `newList` مرة في كل استدعاء، حتى لو كانت النتيجة فارغة.

تُستخدم `sameness` في `unique()` و`duplicates()` و`diff` و`intersection` و`mode()`. تستدعيها `mode()` مرة لكل عنصر غير `null`.

لا تستدعي هذه العمليات `newList` أبدًا: `pad` و`applyWhenEmpty` و`map` و`pluck` و`flatMap` و`zip` و`zipAll` و`duplicates(function)` و`mode(function)`. ولا تستدعي `mode(function)` أيًّا من الدالتين. والدوال الحسابية المفردة `sum` و`sumDouble` و`sumDecimal` و`avg` و`median` و`min` و`max` و`percentage` و`percentageDecimal` و`reduce` و`every` لا تستدعي أيًّا منهما.

لا تستدعي `unique(function)` و`duplicates(function)` و`mode(function)` الدالة `sameness`، ولا تستدعيها الدوال الحسابية المفردة، ولا `contains` و`indexOf` و`equals`.

### القواعد { #rules }

- تستلم `newList` قائمة عمل فيها عناصر النتيجة بالضبط وبترتيبها، وقد تتضمن `null`. أعد قائمة للقراءة فقط فيها هذه العناصر بالضبط وبهذا الترتيب. لا تعد القائمة نفسها ولا تغيّرها. تحتفظ `newList` الافتراضية بالوسيط مخزنًا للنتيجة دون نسخ. إذا استدعيت `super.newList(list)` فمرّر قائمة لا يغيّرها شيء آخر. يجوز للتجاوز أن يستخدم الوسيط مخزنًا خاصًا به، لكن لا يجوز أن يحتفظ بمرجع آخر يغيّره لاحقًا.
- يجب ألا تعيد `newList` القيمة `null`. النتيجة `null` ترمي `DiwanCollectionsException` بالرمز `NULL_CALLBACK_RESULT`، ويُضبط العضو على اسم العملية والوسيط على `newList`.
- `sameness` دالة نقية لا تعتمد إلا على العنصر. تقبل أي كائن، بما فيه `null` وكائنات من أنواع أخرى.
- تُقارن المفاتيح بـ`equals` و`hashCode`. المفتاح `null` يُستبدل بالعنصر نفسه.
- تُبقي `unique` أول عنصر من كل مجموعة مفاتيح متماثلة.
- تُبقي `mode()` أول عنصر من كل مجموعة مفاتيح متماثلة، وتعيد كل مجموعة لها أعلى عدد.
- تطبّق `diff` و`intersection` الدالة `sameness` على عناصر المجموعة الأخرى أيضًا.
