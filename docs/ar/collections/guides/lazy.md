# العروض الكسولة

العرض الكسول (lazy view) تسلسل لا تعمل خطواته إلا حين يقرؤه شيء. يمتد `LazyEnumerable<T>` من `Enumerable<T>`. تُسجَّل كل خطوة (`filter` و`map` و`take` وغيرها) عند استدعائها، ويجري العمل في مرور واحد على المصدر، عنصرًا بعد عنصر.

استعمل العرض الكسول حين يكون المصدر كبيرًا أو لا نهائيًا أو قراءته مكلفة، وتحتاج بضعة عناصر فقط. لا تستعمله حين تحتاج القائمة كلها على أي حال، أو حين تقرأ النتيجة مرات كثيرة، أو حين يكون المصدر قائمة صغيرة في الذاكرة: `EnumerableList` أبسط ولها المجموعة الكاملة من دوال القوائم.

## ابدأ عرضًا كسولًا { #start-a-lazy-view }

لكل `Enumerable` الدالة `lazy()`. لا تقرأ شيئًا؛ إنما تغلّف المصدر فقط. ولـ `LazyEnumerable` أربعة مصانع أيضًا.

| العضو | النتيجة |
|---|---|
| `enumerable.lazy()` | عرض كسول فوق أي `Enumerable`. وعلى عرض كسول تعيد العرض نفسه. |
| `LazyEnumerable.from(iterable)` | عرض كسول فوق أي `Iterable`؛ والعرض الكسول الممرَّر يُعاد كما هو. |
| `LazyEnumerable.range(from, to)` | الأعداد الصحيحة من `from` إلى `to` شاملةً الطرفين، تصاعديًا أو تنازليًا. |
| `LazyEnumerable.times(count, factory)` | من `factory(1)` إلى `factory(count)`؛ والموضع يبدأ من 1. إن كان `count` أقل من واحد فالعرض فارغ. |
| `LazyEnumerable.empty()` | عرض بلا عناصر. |

الوسيط `null` يفشل فورًا بـ `NullPointerException` تسمّي المعامل.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.LazyEnumerable;

    LazyEnumerable<Integer> fromList = EnumerableList.make(1, 2, 3).lazy();
    LazyEnumerable<Integer> countdown = LazyEnumerable.range(5, 1);        // 5, 4, 3, 2, 1
    LazyEnumerable<String> rows = LazyEnumerable.times(3, i -> "row " + i); // row 1 .. row 3
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.LazyEnumerable

    val fromList = EnumerableList.make(1, 2, 3).lazy()
    val countdown = LazyEnumerable.range(5, 1)                       // 5, 4, 3, 2, 1
    val rows = LazyEnumerable.times(3) { i -> "row $i" }             // row 1 .. row 3
    ```

## الخطوات { #the-steps }

كل خطوة تعيد `LazyEnumerable` جديدًا ولا تقرأ شيئًا عند استدعائها. وتقول قاعدة القراءة ما يحدث حين يُقرأ العرض.

| الخطوة | قاعدة القراءة |
|---|---|
| `filter(test)` | تقرأ الأصل عنصرًا بعد عنصر؛ وتُبقي العناصر التي تجتاز الاختبار. |
| `reject(test)` | تقرأ الأصل عنصرًا بعد عنصر؛ وتُسقط العناصر التي تجتاز الاختبار. |
| `map(mapper)` | تقرأ الأصل عنصرًا بعد عنصر؛ والنتيجة `null` تبقى. |
| `flatMap(mapper)` | تقرأ كل `Iterable` مُعاد فقط حين تُستنفد العناصر التي قبله. والإرجاع `null` يرمي `DiwanCollectionsNullFlatMapResultException`. |
| `tapEach(action)` | تشغّل الإجراء مرة لكل عنصر يُسحب؛ والعنصر الذي لا يُسحب لا يناله إجراء. |
| `concat(items)` | تقرأ الأصل حتى نهايته، ثم العناصر المضافة. |
| `take(n)` | تقرأ `n` عنصرًا بالضبط ولا تطلب من المصدر عنصرًا زائدًا. و`take(0)` لا تفتح المصدر أبدًا. |
| `skip(n)` | تقرأ `n` عنصرًا وتتجاهلها، ثم تعطي الباقي كما يأتي. |
| `takeWhile(test)` | تتوقف عند أول عنصر يفشل في الاختبار؛ ويُسقط ذلك العنصر. |
| `takeUntil(test)` | تتوقف عند أول عنصر يجتاز الاختبار؛ ويُسقط ذلك العنصر. |
| `skipWhile(test)` | تُسقط العناصر الأولى ما دام الاختبار صحيحًا، ثم تعطي الباقي دون اختبار آخر. |
| `skipUntil(test)` | تُسقط العناصر حتى يجتاز أحدها الاختبار، ثم تعطي ذلك العنصر والباقي. |

=== "Java"

    ```java
    List<Integer> firstEvenSquares = LazyEnumerable.range(1, 1_000_000)
        .filter(n -> n % 2 == 0)
        .map(n -> n * n)
        .take(3)
        .toList();                                   // [4, 16, 36]
    ```

=== "Kotlin"

    ```kotlin
    val firstEvenSquares = LazyEnumerable.range(1, 1_000_000)
        .filter { it % 2 == 0 }
        .map { it * it }
        .take(3)
        .toList()                                    // [4, 16, 36]
    ```

تُقرأ هنا الأعداد الستة الأولى فقط، لأن `take(3)` تتوقف عن الطلب بعد عنصرها الثالث.

## اقرأ النتيجة { #read-the-result }

تقرأ `eager()` مرورًا واحدًا حتى النهاية إلى `EnumerableList` للقراءة فقط، فتستعمل دوال القوائم كاملة. والنهايات (terminals) أدناه تقرأ العرض أيضًا.

| النهاية | النتيجة |
|---|---|
| `eager()` | `EnumerableList` للقراءة فقط بكل العناصر، بما فيها `null`. |
| `toList()`, `toSet()` | قائمة أو مجموعة غير قابلة للتعديل. |
| `toMap(key)`, `toMap(key, value)` | خريطة غير قابلة للتعديل. |
| `groupBy(key)` | خريطة من قوائم للقراءة فقط. |
| `count()` | عدد العناصر دون الاحتفاظ بها. |
| `isEmpty()` | تقرأ عنصرًا واحدًا على الأكثر. |
| `findFirst()` | العنصر الأول في `Optional`، وتقرأ عنصرًا واحدًا على الأكثر. والعنصر الأول `null` يعطي نتيجة فارغة. |
| `stream()` | تيار متسلسل؛ ولا يُقرأ شيء حتى عمليته النهائية. |

يُغلق المصدر قبل أن تعمل أي `hashCode` أو `equals` أو دالة مفتاح في `toSet` و`toMap` و`groupBy`.

## اقرأ العرض مرة أخرى { #read-the-view-again }

كل استدعاء لـ `iterator()` يبدأ مرورًا جديدًا بحالته الخاصة، والمروران مستقلان. والعرض قابل لإعادة المرور بقدر مصدره: مصدر القائمة يُقرأ من جديد في كل مرور. أما مصدر `AutoCloseable` فيُغلق عند انتهاء المرور، فالمرور الثاني عليه يقرأ مصدرًا مغلقًا. لتقرأ مرتين استدعِ `keepOpen()` وأغلق المصدر بنفسك، أو انسخ العناصر مرة واحدة بـ `eager()`. والمصدر ذو المرور الواحد يفشل في مروره الثاني كما يفشل في حلقة مباشرة.

## حين يُغلق المصدر { #when-the-source-is-closed }

حين يكون المصدر `AutoCloseable` يغلقه المرور مرة واحدة عند انتهائه. وينتهي المرور حين:

- ينفد المصدر من العناصر؛
- لا تستطيع السلسلة إعطاء عناصر أخرى: سلّمت `take(n)` عنصرها رقم n، أو توقفت `takeWhile` أو `takeUntil`؛
- يرمي استدعاء راجع (callback) أو المصدر استثناءً؛
- تحصل `findFirst()` أو `isEmpty()` على إجابتها.

تتوقف `findFirst()` و`isEmpty()` بعد عنصر واحد وتغلقان مصدر `AutoCloseable`. وبناء السلسلة لا يقرأ ولا يغلق شيئًا، والتوقف بين السحبات لا يغلق شيئًا. و`take(0)` لا تستدعي `iterator()` للمصدر ولا تغلقه. والمصدر الذي ترمي `iterator()` فيه استثناءً لا يُغلق. يُغلق مصدر السلسلة نفسها فقط: أي `AutoCloseable` يُمرَّر إلى `concat` أو يعيده المحوِّل في `flatMap` لا تغلقه السلسلة أبدًا؛ تغلقه أنت. أما `LazyEnumerable` الممرَّر إلى `concat` أو `flatMap` فيغلق مصدره بنفسه حين ينتهي المرور الخارجي.

يُغلق المصدر لحظة سحب آخر عنصر مطلوب، فيصلك العنصر رقم n من `take(n)` بعد الإغلاق. ويجب ألا يكون العنصر عرضًا حيًّا فوق المصدر، مثل كائن صف يقرأ من ملف مفتوح. انسخ ما تحتاجه داخل خطوة `map`.

الحلقة التي تنتهي بـ `break` لا تراها السلسلة، فأبقِ `try`-with-resources حول المصدر حين تكرّر بيدك، وابنِ السلسلة بـ `keepOpen()` ليكون `try`-with-resources المالك الوحيد فيُغلق المصدر مرة واحدة. تستعمل الأمثلة هنا وفيما يلي مصدرًا تملكه:

=== "Java"

    ```java
    class Lines implements Enumerable<String>, AutoCloseable {
        public Iterator<String> iterator() { /* read lines from a file */ }
        public void close() { /* release the file */ }
    }

    try (Lines lines = new Lines()) {
        for (String line : lines.lazy().keepOpen().map(String::trim).take(10)) {
            if (line.isEmpty()) {
                break;                               // the chain cannot see this stop
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    class Lines : Enumerable<String>, AutoCloseable {
        override fun iterator(): MutableIterator<String> =
            Collections.unmodifiableList(listOf(" a ", "")).iterator()   // read lines from a file
        override fun close() { /* release the file */ }
    }

    Lines().use { lines ->
        for (line in lines.lazy().keepOpen().map { it.trim() }.take(10)) {
            if (line.isEmpty()) break                // the chain cannot see this stop
        }
    }
    ```

تعيد `lazy()` على عرض كسول العرض نفسه. و`stream()` تفتح المصدر عند عمليتها النهائية فقط، وإغلاق التيار ينهي المرور ويغلق المصدر. والتيار غير المغلق لا يغلق المصدر بعد عملية قصيرة الدائرة، فضع التيار في `try`-with-resources أو اقرأ بـ `toList()` أو `findFirst()` فهما تغلقان المصدر بنفسيهما. والفشل الذي ترميه دالة داخل التيار (`map` أو `forEach`) لا يمر عبر السلسلة، فأغلق التيار بـ `try`-with-resources.

### أبقِ المصدر مفتوحًا { #keep-the-source-open }

تعيد `keepOpen()` سلسلة جديدة يتعطل فيها الإغلاق التلقائي، وكل خطوة تُبنى بعدها تحتفظ بهذا الإعداد. وتغلق أنت المصدر بعد آخر مرور.

=== "Java"

    ```java
    try (Lines lines = new Lines()) {
        LazyEnumerable<String> view = lines.lazy().keepOpen();
        Optional<String> first = view.findFirst();   // the source stays open
    }
    ```

=== "Kotlin"

    ```kotlin
    Lines().use { lines ->
        val view = lines.lazy().keepOpen()
        val first = view.findFirst()                 // the source stays open
    }
    ```

## الأعداد السالبة { #negative-counts }

`take(-n)` تُبقي آخر `n` عنصرًا، و`skip(-n)` تُسقط آخر `n`، والنتيجة كما على `EnumerableList`. ولإيجاد العناصر الأخيرة يقرأ العرض المصدر كله قبل أن يعطي العنصر الأول. والمصدر الذي يقرأ صفوفًا يسحبها كلها، والمصدر اللانهائي لا يعود أبدًا.

## الأخطاء { #errors }

حين ترمي `close()` استثناءً مُعلَنًا (checked) تحصل على `DiwanCollectionsSourceCloseFailedException` برمز الخطأ `SOURCE_CLOSE_FAILED` والاستثناء الأصلي سببًا له. أما الاستثناء غير المُعلَن أو `Error` من `close()` فيمر دون تغيير. وحين يكون `Throwable` آخر في الطريق أصلًا يُضاف فشل الإغلاق إليه كاستثناء مكبوت (suppressed). راجع [رموز الأخطاء](../reference/error-codes.md).

الـ `Throwable` الذي يرميه استدعاء راجع أو المصدر ينهي المرور: يُغلق المصدر ويُعاد رمي الاستثناء. وإن التقطته وواصلت استدعاء المكرِّر نفسه تعيد `hasNext()` القيمة `false`. المتابعة بعد الالتقاط غير مدعومة.

## غير آمن للخيوط { #not-thread-safe }

يجب ألا يُشارك العرض، ولا المكرِّرات المأخوذة منه، بين الخيوط. وسلسلة من آلاف استدعاءات `concat` تُقرأ دون فيضان في المكدس؛ أما كل خطوة أخرى فتضيف مستوى استدعاء إلى كل سحب، فسلسلة من خطوات أخرى كثيرة جدًا قد تفيض المكدس.

## Kotlin { #kotlin }

على `Enumerable` عادي أو قائمة Kotlin تبقى `filter` و`map` و`take` دوال Kotlin الحريصة نفسها وتعيد قائمة. ولا تنطبق الخطوات الكسولة في Diwan إلا بعد `lazy()`.

=== "Java"

    ```java
    // Java has no Kotlin extension functions; filter, map and take on an Enumerable
    // exist only after lazy(), on LazyEnumerable.
    LazyEnumerable<Integer> view = EnumerableList.make(1, 2, 3, 4).lazy().filter(n -> n > 1).take(2);
    ```

=== "Kotlin"

    ```kotlin
    val eager = enumerable.filter { it > 1 }.take(2)          // Kotlin: a List, read at once
    val lazy = enumerable.lazy().filter { it > 1 }.take(2)    // Diwan: a LazyEnumerable
    ```

العدد السالب في `take` الكسولة من Diwan يعطي آخر `n` عنصرًا ويقرأ المصدر كله قبل الأول.

هذه الاستدعاءات في Kotlin على `Iterable` تتوقف مبكرًا ولا تغلق المصدر: `first` و`firstOrNull` و`any` و`none` و`all` و`find` و`contains` و`elementAt`. استعمل بدلًا منها `findFirst()` أو `take(1).toList()` أو `toList()` أو `try`-with-resources.

=== "Java"

    ```java
    Optional<String> first = lines.lazy().findFirst();
    List<String> one = lines.lazy().take(1).toList();
    ```

=== "Kotlin"

    ```kotlin
    val first = lines.lazy().findFirst()
    val one = lines.lazy().take(1).toList()
    ```
