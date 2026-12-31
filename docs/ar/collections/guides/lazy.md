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
| `where(key, value)`, `whereNull(key)`, `whereNotNull()`, `whereNotNull(key)`, `whereIn(key, values)`, `whereNotIn(key, values)`, `whereBetween(key, from, to)`, `whereNotBetween(key, from, to)`, `whereInstanceOf(type)`, `whereInstanceOf(types...)` | مثل `filter` أو `reject` باختبار مبني من المفتاح: يُختبر كل عنصر مرة واحدة بالترتيب، ولا يُقرأ شيء قبل طلب العنصر الأول. و`whereInstanceOf(type)` تعطي `LazyEnumerable` من ذلك النوع. |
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

## الاقتران مع zip { #pairing-with-zip }

تقرن `zip(other, combiner)` كل عنصر بعنصر `Iterable` آخر في الموضع نفسه وتدمج الاثنين. وتنتهي عند انتهاء أي من الطرفين، فتُترك العناصر الزائدة في الطرف الأطول، ويجوز أن يكون أحد الطرفين بلا نهاية. أما `zipAll(other, combiner)` فتستمر إلى نهاية الطرف الأطول، ويرى الدامج `null` عن كل عنصر ناقص. وبناء أي من الخطوتين لا يقرأ شيئًا.

- يُفتح `Iterable` الآخر عند أول سحب، ويُقرأ مرة واحدة في كل مرور ولا يُنسخ أبدًا. وأي تغيير فيه قبل بدء المرور يُرى.
- في كل جولة تسأل `zip` العرض أولًا، ولا تسأل الطرف الآخر إلا إذا كان لدى العرض عنصر. فإذا كان الطرف الآخر أقصر، قُرئ عنصر زائد واحد من العرض ثم تُرك.
- في كل جولة تسأل `zipAll` كل طرف لم ينتهِ مرة واحدة؛ والطرف المنتهي لا يُسأل ثانية.
- العرض الكسول من Diwan الممرَّر بوصفه `other` ينتهي مع المرور الخارجي. وأي `Iterable` آخر قابل للإغلاق لا تغلقه السلسلة.
- لا تقرن مروريْن على مصدر واحد قابل للإغلاق: أول مرور ينتهي يغلقه. استعمل `sliding(2)` للجيران، أو استدعِ `keepOpen()`.

`other` أو `combiner` بقيمة `null` يرمي `NullPointerException`.

=== "Java"

    ```java
    List<String> pairs = LazyEnumerable.range(1, 3)
        .zip(EnumerableList.make("a", "b"), (n, s) -> n + ":" + s)
        .toList();                                   // [1:a, 2:b]
    List<String> all = LazyEnumerable.range(1, 3)
        .zipAll(EnumerableList.make("a", "b"), (n, s) -> n + ":" + s)
        .toList();                                   // [1:a, 2:b, 3:null]
    ```

=== "Kotlin"

    ```kotlin
    val pairs = LazyEnumerable.range(1, 3)
        .zip(EnumerableList.make("a", "b")) { n, s -> "$n:$s" }
        .toList()                                    // [1:a, 2:b]
    val all = LazyEnumerable.range(1, 3)
        .zipAll(EnumerableList.make("a", "b")) { n, s -> "$n:$s" }
        .toList()                                    // [1:a, 2:b, 3:null]
    ```

في Kotlin، استدعاء مثل `a.lazy().zip(b) { x, y -> ... }` يرتبط بهذا العضو. ويتوقف عند الطرف الأقصر، مثل `zip` في مكتبة Kotlin القياسية.

## المجموعات { #groups }

أربع خطوات تقطع العرض إلى قوائم. كل قائمة للقراءة فقط ومستقلة بذاتها: خطوة لاحقة في المرور لا تغيّر قائمة بين يديك. والعناصر بترتيب المصدر.

| الخطوة | قاعدة القراءة |
|---|---|
| `chunk(size)` | تقرأ `size` عنصرًا بالضبط قبل أن تعطي قائمة، ولا تطلب من المصدر عنصرًا زائدًا. وقد تكون القائمة الأخيرة أقصر. تُحفظ قطعة واحدة في الذاكرة. و`chunk(5)` متبوعة بـ `take(3)` تسحب 15 عنصرًا. |
| `sliding(size)` | نوافذ من `size` عنصرًا تتحرك عنصرًا واحدًا في كل مرة. و`sliding(2)` تسحب عنصريْن للنافذة الأولى وعنصرًا واحدًا إضافيًا لكل نافذة تالية. |
| `sliding(size, step)` | نوافذ من `size` عنصرًا، تبدأ كل واحدة بعد التي قبلها بمقدار `step`. تُعطى النافذة حالما تمتلئ، وتُقرأ العناصر الواقعة بين نافذتيْن عند السحب التالي. و`sliding(3, 5)` متبوعة بـ `take(3)` تسحب 13 عنصرًا. كل نافذة نسخة. |
| `chunkWhile(test)` | تقرأ عنصرًا، وتختبره مقابل التتابع القائم، ولا تعطي تتابعًا إلا حين يرفض الاختبار عنصرًا أو ينتهي المصدر: نظرة استباقية واحدة، وكل عنصر يُقرأ مرة واحدة. |
| `chunkBy(key)` | تقرأ عنصرًا، وتأخذ مفتاحه مرة واحدة، ولا تعطي تتابعًا إلا حين يختلف مفتاح العنصر التالي أو ينتهي المصدر: نظرة استباقية واحدة، والمفتاح يُستدعى مرة لكل عنصر في كل مرور. وتُقارن المفاتيح بـ `equals`. |

`chunk(0)` ترمي `DiwanCollectionsSizeTooSmallException` (`SIZE_TOO_SMALL`)، وكذلك `sliding` بحجم أقل من 1. و`step` أقل من 1 يرمي `DiwanCollectionsStepTooSmallException` (`STEP_TOO_SMALL`). يأتي الخطأ عند بناء الخطوة، قبل قراءة أي عنصر. راجع [رموز الأخطاء](../reference/error-codes.md).

يستلم اختبار `chunkWhile(test)` العنصر التالي والتتابع القائم، ويعيد `true` ليُبقي العنصر في التتابع. والتتابع الذي يستلمه عرض حي للقراءة فقط للتتابع الجاري بناؤه، فلا يجوز للاختبار الاحتفاظ به. والاختبار الصحيح دائمًا لا ينهي تتابعًا أبدًا، فعلى مصدر لا نهائي لا يعطي شيئًا. والاختبار `null` يرمي `NullPointerException`.

=== "Java"

    ```java
    List<EnumerableList<Integer>> chunks = LazyEnumerable.range(1, 5).chunk(2).toList();
    // [[1, 2], [3, 4], [5]]

    List<EnumerableList<Integer>> windows = LazyEnumerable.range(1, 4).sliding(2).toList();
    // [[1, 2], [2, 3], [3, 4]]

    List<EnumerableList<Integer>> strides = LazyEnumerable.range(1, 7).sliding(3, 2).toList();
    // [[1, 2, 3], [3, 4, 5], [5, 6, 7]]

    List<EnumerableList<Integer>> runs = EnumerableList.make(1, 2, 4, 5, 7).lazy()
        .chunkWhile((n, current) -> n == current.get(current.size() - 1) + 1)
        .toList();                                   // [[1, 2], [4, 5], [7]]
    ```

=== "Kotlin"

    ```kotlin
    val chunks = LazyEnumerable.range(1, 5).chunk(2).toList()
    // [[1, 2], [3, 4], [5]]

    val windows = LazyEnumerable.range(1, 4).sliding(2).toList()
    // [[1, 2], [2, 3], [3, 4]]

    val strides = LazyEnumerable.range(1, 7).sliding(3, 2).toList()
    // [[1, 2, 3], [3, 4, 5], [5, 6, 7]]

    val runs = EnumerableList.make(1, 2, 4, 5, 7).lazy()
        .chunkWhile { n, current -> n == current[current.size - 1] + 1 }
        .toList()                                    // [[1, 2], [4, 5], [7]]
    ```

في Kotlin اسما المكتبة القياسية لهاتين الخطوتين `chunked` و`windowed`؛ وهما يبقيان لـ Kotlin وتعملان على قائمة لا على عرض كسول. وعلى العرض الكسول استدعِ `chunk` و`sliding`.

## ابحث عن عنصر واحد { #find-one-item }

هذه النهايات تبحث عن عنصر واحد. كل واحدة تتوقف حالما تُعرف إجابتها وتغلق مصدر `AutoCloseable` مرة واحدة. وحين تحتاج الإجابة إلى نهاية العرض (لا تطابق، أو `every` صحيحة) تقرأ حتى النهاية، فعلى مصدر لا نهائي لا تعود أبدًا.

| النهاية | النتيجة وقاعدة القراءة |
|---|---|
| `findFirst(test)` | أول عنصر يجتاز الاختبار، في `Optional`. تتوقف عند أول تطابق. والتطابق على `null` يعطي نتيجة فارغة. |
| `firstOrFail()` | العنصر الأول، وقد يكون `null`. تقرأ عنصرًا واحدًا على الأكثر. |
| `firstOrFail(test)` | أول عنصر يجتاز الاختبار. تتوقف عند أول تطابق. |
| `sole()` | العنصر الوحيد. تتوقف عند العنصر الثاني. |
| `sole(test)` | العنصر الوحيد الذي يجتاز الاختبار. تتوقف عند التطابق الثاني. |
| `containsWhere(test)` | `true` حين يجتاز عنصر الاختبار. تتوقف عند أول تطابق. |
| `every(test)` | `true` حين لا يفشل أي عنصر في الاختبار؛ والعرض الفارغ يعطي `true`. تتوقف عند أول رفض. |
| `search(test)` | موضع أول عنصر يجتاز الاختبار، في `OptionalLong`. تتوقف عند أول تطابق. |

`firstOrFail` ترمي `DiwanCollectionsItemNotFoundException` (`ITEM_NOT_FOUND`) حين لا يوجد شيء. و`sole` ترمي الخطأ نفسه عند عدم التطابق، وترمي `DiwanCollectionsMultipleItemsFoundException` (`MULTIPLE_ITEMS_FOUND`) حين يوجد أكثر من واحد. و`sole` تتوقف عند التطابق الثاني، فالعدد في ذلك الخطأ هو ما وُجد قبل التوقف: 2. والاختبار `null` يرمي `NullPointerException` قبل قراءة أي شيء.

الموضع من `search` يُعدّ من الصفر داخل العرض، بعد أي خطوة سابقة؛ وليس مفتاحًا في المصدر. وعلى `OptionalLong` استعمل `isPresent()` أو `orElse(long)` أو `getAsLong()`.

=== "Java"

    ```java
    LazyEnumerable<Integer> numbers = LazyEnumerable.times(Integer.MAX_VALUE, i -> i);

    Optional<Integer> firstBig = numbers.findFirst(n -> n > 3);      // Optional[4]
    int firstEven = numbers.firstOrFail(n -> n % 2 == 0);            // 2
    boolean hasBig = numbers.containsWhere(n -> n > 10);             // true
    boolean allSmall = numbers.every(n -> n < 5);                    // false, stops at 5

    OptionalLong position = numbers.search(n -> n == 4);
    if (position.isPresent()) {
        long at = position.getAsLong();                              // 3
    }
    long missing = LazyEnumerable.range(1, 3).search(n -> n > 9).orElse(-1);   // -1
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.LazyEnumerable

    val numbers = LazyEnumerable.times(Int.MAX_VALUE) { i -> i }

    val firstBig = numbers.findFirst { it > 3 }                     // Optional[4]
    val firstEven = numbers.firstOrFail { it % 2 == 0 }             // 2
    val hasBig = numbers.containsWhere { it > 10 }                  // true
    val allSmall = numbers.every { it < 5 }                         // false, stops at 5

    val position = numbers.search { it == 4 }
    if (position.isPresent) {
        val at = position.asLong                                    // 3
    }
    val missing = LazyEnumerable.range(1, 3).search { it > 9 }.orElse(-1)   // -1
    ```

## اطوِ العرض { #fold-the-view }

هذه النهايات تقرأ العرض حتى نهايته في مرور واحد وتغلق المصدر مرة واحدة. وعلى مصدر لا نهائي لا تعود أبدًا؛ وكذلك `count()`. وفشل الإغلاق في وسط المرور لا يوقفه: يُقرأ باقي المرور أولًا، ثم يُبلَّغ بالفشل. والوسيط `null` يرمي `NullPointerException` قبل قراءة أي شيء.

| النهاية | النتيجة |
|---|---|
| `sum(value)` | المجموع من نوع `long` لقيم `value(element)`. والعرض الفارغ يعطي 0. |
| `sumDouble(value)` | المجموع من نوع `double`. والعرض الفارغ يعطي 0.0. |
| `sumDecimal(value, scale)` | المجموع `BigDecimal`، يُجمع بدقة ويُقرَّب مرة واحدة في النهاية، نصفًا لأعلى، عند `scale`. |
| `sumDecimal(value, scale, mode)` | الشيء نفسه، بالتقريب وفق `mode`. و`UNNECESSARY` ترمي `ArithmeticException` من JDK حين يلزم التقريب. |
| `avg(value)` | `OptionalDouble`؛ فارغ للعرض الفارغ. |
| `min(key)`, `max(key)` | أصغر قيمة مفتاح أو أكبرها، لا العنصر، في `Optional`. والمفتاح `null` يُتخطى؛ ويُعاد أول المفاتيح المتساوية. فارغ حين لا يوجد مفتاح. |
| `reduce(initial, step)` | تطوي العناصر في قيمة واحدة بدءًا من `initial`؛ والعرض الفارغ يعطي `initial`. |
| `implode(glue)` | العناصر مكتوبة بـ `String.valueOf`، و`glue` بينها. |
| `implode(text, glue)` | الشيء نفسه، بالنص الذي تعطيه `text(element)` لكل عنصر. |
| `join(glue, finalGlue)` | مثل `implode(glue)`، لكن `finalGlue` يوضع قبل العنصر الأخير. |

`sum` دقيقة: قد يخرج المجموع الجاري من نطاق `long` ويعود إليه، ولا يُفحص إلا المجموع الدقيق بعد قراءة كل عنصر. والمجموع خارج النطاق يرمي `DiwanCollectionsSumOverflowException` (`SUM_OVERFLOW`).

`sumDecimal` تجمع القيم بدقة وتقرّب مرة واحدة. و`scale` أقل من 0 يرمي `DiwanCollectionsScaleTooSmallException` (`SCALE_TOO_SMALL`) قبل قراءة المصدر؛ و`scale` يساوي 0 مقبول، و`scale` كبير جدًا قد يطول أو يستهلك ذاكرة كثيرة. والقيمة `null` من الدالة الراجعة ترمي `DiwanCollectionsNullCallbackResultException` (`NULL_CALLBACK_RESULT`) وتنهي المرور.

=== "Java"

    ```java
    import java.math.BigDecimal;

    LazyEnumerable<Integer> view = LazyEnumerable.range(1, 4);

    long total = view.sum(n -> n);                                   // 10
    boolean hasAverage = view.avg(n -> n).isPresent();               // true
    Optional<Integer> largestSquare = view.max(n -> n * n);          // Optional[16]
    int product = view.reduce(1, (acc, n) -> acc * n);               // 24
    String list = view.implode(", ");                                // 1, 2, 3, 4
    String words = view.join(", ", " and ");                         // 1, 2, 3 and 4

    BigDecimal money = LazyEnumerable.from(List.of("1.005", "2.5"))
        .sumDecimal(BigDecimal::new, 2);                             // 3.51
    ```

=== "Kotlin"

    ```kotlin
    import java.math.BigDecimal
    import org.aristonis.diwan.collection.LazyEnumerable

    val view = LazyEnumerable.range(1, 4)

    val total = view.sum { it.toLong() }                             // 10
    val hasAverage = view.avg { it.toDouble() }.isPresent            // true
    val largestSquare = view.max { it * it }                         // Optional[16]
    val product = view.reduce(1) { acc, n -> acc * n }               // 24
    val list = view.implode(", ")                                    // 1, 2, 3, 4
    val words = view.join(", ", " and ")                             // 1, 2, 3 and 4

    val money = LazyEnumerable.from(listOf("1.005", "2.5"))
        .sumDecimal({ s -> BigDecimal(s) }, 2)                       // 3.51
    ```

في Kotlin تشترك `sum` و`min` و`max` و`reduce` في الاسم مع دوال من مكتبة Kotlin القياسية تأخذ عددًا مختلفًا من الوسائط، فيصل الاستدعاء إلى واحدة منها فقط. و`view.sum()` و`view.min()` و`view.max()` بلا وسيط تبقى لـ Kotlin. و`view.reduce { a, b -> ... }` بوسيط واحد تبقى لـ Kotlin؛ أما `reduce(initial) { ... }` من Diwan فهي `fold` في Kotlin. و`first` و`contains` و`chunked` و`windowed` تبقى أيضًا لـ Kotlin.

## توقيت الإغلاق في النهايات { #close-timing-of-the-terminals }

كل نهاية أعلاه تغلق مصدر `AutoCloseable` مرة واحدة، عند انتهاء مرورها، في المواضع نفسها الواردة في بقية هذا الدليل؛ و`keepOpen()` توقف الإغلاق. والمرور الذي يتوقف مبكرًا يغلق لحظة الإجابة.

- إن رُمي خطأ برمز (`ITEM_NOT_FOUND` أو `MULTIPLE_ITEMS_FOUND` أو `SUM_OVERFLOW` أو `NULL_CALLBACK_RESULT`) فهو يأتي أولًا. وفشل `close()` يُضاف إليه كاستثناء مكبوت وقد يحمل نص المصدر نفسه.
- إن فشلت `close()` ولا خطأ معلّق، تحصل على `SOURCE_CLOSE_FAILED`، كما في [الأخطاء](#errors).
- إن فشلت `close()` في وسط الطي، يُقرأ باقي المرور أولًا، ثم يُبلَّغ بالفشل.

رموز الأخطاء مدرجة في صفحة [رموز الأخطاء](../reference/error-codes.md).

## اقرأ النتيجة { #read-the-result }

تقرأ `eager()` مرورًا واحدًا حتى النهاية إلى `EnumerableList` للقراءة فقط، فتستعمل دوال القوائم كاملة. والنهايات (terminals) أدناه تقرأ العرض أيضًا.

| النهاية | النتيجة |
|---|---|
| `eager()` | `EnumerableList` للقراءة فقط بكل العناصر، بما فيها `null`. |
| `toList()`, `toSet()` | قائمة أو مجموعة غير قابلة للتعديل. |
| `toMap(key)`, `toMap(key, value)` | خريطة غير قابلة للتعديل. |
| `groupBy(key)` | خريطة من قوائم للقراءة فقط. |
| `groupBy(key, value)` | خريطة من قوائم للقراءة فقط من `value(element)`. |
| `count()` | عدد العناصر دون الاحتفاظ بها. |
| `isEmpty()` | تقرأ عنصرًا واحدًا على الأكثر. |
| `findFirst()` | العنصر الأول في `Optional`، وتقرأ عنصرًا واحدًا على الأكثر. والعنصر الأول `null` يعطي نتيجة فارغة. |
| `stream()` | تيار متسلسل؛ ولا يُقرأ شيء حتى عمليته النهائية. |

يُغلق المصدر قبل أن تعمل أي `hashCode` أو `equals` أو دالة مفتاح في `toSet` و`toMap` و`groupBy`.

`combine` و`crossJoin` على `EnumerableList` فقط: استدعِ `eager()` أولًا، مثل `view.eager().combine(values)`.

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

## العناصر الأخيرة { #the-last-elements }

تُبقي `takeLast(n)` آخر `n` عنصرًا، والنتيجة كما على `EnumerableList`. ولإيجادها يقرأ العرض المصدر كله قبل أن يعطي العنصر الأول. والمصدر الذي يقرأ صفوفًا يسحبها كلها، والمصدر اللانهائي لا يعود أبدًا.

عدد أقل من 0 في `take` أو `takeLast` أو `skip` يرمي `DiwanCollectionsCountTooSmallException` (`COUNT_TOO_SMALL`) عند بناء الخطوة.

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
