# القوائم

`EnumerableList<T>` قائمة `java.util.List` للقراءة فقط، وهي `Enumerable<T>` أيضًا. تقرؤها كأي قائمة، وتحوّلها إلى قائمة أو مجموعة (set) أو خريطة (map)، وتبحث عن عناصر فيها بدوال بحث تحدّد ما يحدث حين لا يطابق شيء.

توجد في الحزمة `org.aristonis.diwan.collection`.

## أنشئ قائمة { #create-a-list }

انسخ قائمة موجودة بـ `of`، أو ابنِ واحدة بدالة إنشاء (factory):

=== "Java"

    ```java
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> copied = EnumerableList.of(List.of("Ada", "Grace"));
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    EnumerableList<String> none = EnumerableList.empty();
    EnumerableList<Integer> tens = EnumerableList.times(3, i -> i * 10); // [10, 20, 30]
    EnumerableList<Integer> up = EnumerableList.range(1, 4);             // [1, 2, 3, 4]
    EnumerableList<Integer> down = EnumerableList.range(3, 1);           // [3, 2, 1]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val copied = EnumerableList.of(listOf("Ada", "Grace"))
    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val none = EnumerableList.empty<String>()
    val tens = EnumerableList.times(3) { it * 10 } // [10, 20, 30]
    val up = EnumerableList.range(1, 4)            // [1, 2, 3, 4]
    val down = EnumerableList.range(3, 1)          // [3, 2, 1]
    ```

| دالة الإنشاء | النتيجة |
|---|---|
| `of(list)` | نسخة للقراءة فقط من `list`. وتمرير قائمة أعادتها `of` من قبل يعيدها نفسها دون نسخ. |
| `make(items...)` | قائمة للقراءة فقط بالعناصر المعطاة بترتيبها. ودون عناصر تكون فارغة. |
| `empty()` | قائمة للقراءة فقط بلا عناصر. |
| `times(count, factory)` | من `factory(1)` إلى `factory(count)` بالترتيب. و`count` أقل من واحد يعطي قائمة فارغة. |
| `range(from, to)` | الأعداد الصحيحة من `from` إلى `to`، والطرفان داخلان. وتعدّ تنازليًا حين يكون `from` أكبر من `to`. |

كل دالة إنشاء تنسخ مدخلها، فلا يظهر في النتيجة أي تغيير لاحق على القائمة أو المصفوفة المصدر. وتبقى عناصر `null`. وترمي `range` الاستثناء `IllegalArgumentException` حين يزيد المدى على `Integer.MAX_VALUE` قيمة.

## اقرأها { #read-it }

`EnumerableList` قائمة `List`، فتعمل `get` و`size` و`indexOf` و`contains` و`iterator` وبقية دوال القراءة كالمعتاد. وكل دالة تغيّر القائمة (`add` و`remove` و`set` و`clear` و`sort` وغيرها) ترمي `UnsupportedOperationException`، وتعيد `subList` عرضًا (view) للقراءة فقط.

وفيها أيضًا تحويلات `Enumerable`:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import java.util.Set;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    List<String> list = names.toList();                                   // [Ada, Grace, Alan]
    Set<Character> initials = EnumerableList.make('A', 'G', 'A').toSet(); // [A, G]
    Map<Character, String> byInitial = names.toMap(n -> n.charAt(0));     // {A=Alan, G=Grace}
    Map<Integer, List<String>> byLength = names.groupBy(String::length);
    // {3=[Ada], 5=[Grace], 4=[Alan]}
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val list = names.toList()                                 // [Ada, Grace, Alan]
    val initials = EnumerableList.make('A', 'G', 'A').toSet() // [A, G]
    val byInitial = names.toMap { it[0] }                     // {A=Alan, G=Grace}
    val byLength = names.groupBy { it.length }
    // {3=[Ada], 5=[Grace], 4=[Alan]}
    ```

| الدالة | النتيجة |
|---|---|
| `stream()` | تدفّق (stream) تسلسلي على العناصر بترتيب القائمة. |
| `toList()` | قائمة جديدة غير قابلة للتعديل بترتيب القائمة. |
| `toSet()` | مجموعة جديدة غير قابلة للتعديل بترتيب أول ظهور. |
| `toMap(key)` | خريطة جديدة غير قابلة للتعديل من `key(item)` إلى العنصر. |
| `toMap(key, value)` | خريطة جديدة غير قابلة للتعديل من `key(item)` إلى `value(item)`. |
| `groupBy(key)` | خريطة جديدة غير قابلة للتعديل من كل مفتاح إلى قائمة غير قابلة للتعديل بعناصره، بترتيب القائمة. |
| `count()` | عدد العناصر، ويساوي `size()`. |
| `isEmpty()` | `true` حين تخلو القائمة من العناصر. |
| `findFirst()` | العنصر الأول داخل `Optional`. |

كل تحويل يعيد نسخة جديدة، لا عرضًا حيًّا، ويبقي عناصر `null`. وفي `toMap` يحلّ العنصر اللاحق ذو المفتاح نفسه محلّ القيمة السابقة، ويبقى المفتاح في موضع ظهوره الأول. ويجوز أن تكون مفاتيح الخريطة وقيمها `null`.

## ابحث عن عناصر { #find-items }

تأخذ دوال البحث اختبارًا، وهو `Predicate` على العنصر:

=== "Java"

    ```java
    import java.util.Optional;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    String grace = names.sole(n -> n.startsWith("G"));                // "Grace"
    String first = names.firstOrFail(n -> n.length() > 3);            // "Grace"
    Optional<String> lastA = names.lastWhere(n -> n.startsWith("A")); // Optional[Alan]
    boolean hasAlan = names.containsWhere(n -> n.equals("Alan"));     // true
    int index = names.search(n -> n.equals("Alan"));                  // 2
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val grace = names.sole { it.startsWith("G") }      // "Grace"
    val first = names.firstOrFail { it.length > 3 }    // "Grace"
    val lastA = names.lastWhere { it.startsWith("A") } // Optional[Alan]
    val hasAlan = names.containsWhere { it == "Alan" } // true
    val index = names.search { it == "Alan" }          // 2
    ```

| الدالة | تعيد | حين لا يطابق شيء |
|---|---|---|
| `findFirst(test)` | أول عنصر مطابق داخل `Optional`. | `Optional` فارغ. |
| `findLast()` | آخر عنصر داخل `Optional`. | `Optional` فارغ لقائمة فارغة. |
| `lastWhere(test)` | آخر عنصر مطابق داخل `Optional`. | `Optional` فارغ. |
| `firstOrFail()` | العنصر الأول. | ترمي `ItemNotFoundException` لقائمة فارغة. |
| `firstOrFail(test)` | أول عنصر مطابق. | ترمي `ItemNotFoundException`. |
| `sole()` | العنصر الوحيد. | ترمي `ItemNotFoundException` لقائمة فارغة، و`MultipleItemsFoundException` لأكثر من عنصر. |
| `sole(test)` | العنصر المطابق الوحيد. | ترمي `ItemNotFoundException` حين لا يطابق شيء، و`MultipleItemsFoundException` حين يطابق أكثر من عنصر. |
| `containsWhere(test)` | `true` حين يطابق عنصر. | `false`. |
| `doesntContainWhere(test)` | `true` حين لا يطابق أي عنصر. | `true`. |
| `isNotEmpty()` | `true` حين تحوي القائمة عنصرًا. | `false` لقائمة فارغة. |
| `search(test)` | موضع أول عنصر مطابق، بدءًا من الصفر. | `-1`. |

تتوقف `findFirst` و`firstOrFail` و`containsWhere` و`search` عند أول تطابق، وتمشي `lastWhere` من النهاية. وتقرأ `sole(test)` القائمة كلها لتعدّ التطابقات.

لا يستطيع `Optional` أن يحمل `null`، فدالة البحث التي تعيد `Optional` وعنصرها `null` تعيد `Optional` فارغًا. أما `firstOrFail` و`sole` فتعيدان عنصر `null` كما هو. استعملهما، أو اقرأ العنصر بموضعه، حين قد تحوي القائمة `null`.

## رتّب { #sort }

يرتّب `sortBy` القائمة بمفتاح، من الأصغر. وتأخذ `sortUsing` مقارنًا `Comparator` حين تحتاج ترتيبًا تنازليًا أو بأكثر من مفتاح أو يراعي `null`:

=== "Java"

    ```java
    import java.util.Comparator;
    import org.aristonis.diwan.collection.SortDirection;

    EnumerableList<String> words = EnumerableList.make("pear", "fig", "apple", "kiwi");

    EnumerableList<String> byLength = words.sortBy(String::length);
    // [fig, pear, kiwi, apple]
    EnumerableList<String> longestFirst = words.sortBy(String::length, SortDirection.DESC);
    // [apple, pear, kiwi, fig]
    EnumerableList<String> lengthThenName = words.sortUsing(
            Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder()));
    // [fig, kiwi, pear, apple]
    EnumerableList<String> longestThenName = words.sortUsing(
            Comparator.comparing(String::length).reversed().thenComparing(Comparator.naturalOrder()));
    // [apple, kiwi, pear, fig]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.SortDirection

    val words = EnumerableList.make("pear", "fig", "apple", "kiwi")

    val byLength = words.sortBy { it.length }
    // [fig, pear, kiwi, apple]
    val longestFirst = words.sortBy({ it.length }, SortDirection.DESC)
    // [apple, pear, kiwi, fig]
    val lengthThenName = words.sortUsing(compareBy<String>({ it.length }, { it }))
    // [fig, kiwi, pear, apple]
    val longestThenName = words.sortUsing(compareByDescending<String> { it.length }.thenBy { it })
    // [apple, kiwi, pear, fig]
    ```

| الدالة | النتيجة |
|---|---|
| `sortBy(key)` | قائمة جديدة بترتيب المفتاح تصاعديًا. ويجب أن يكون نوع المفتاح `Comparable`. |
| `sortBy(key, direction)` | قائمة جديدة بترتيب المفتاح وفق `direction`، أي `SortDirection.ASC` أو `SortDirection.DESC`. |
| `sortUsing(comparator)` | قائمة جديدة بترتيب `comparator`. |

الفرز مستقر: العناصر ذات المفاتيح المتساوية تحتفظ بترتيبها، حتى مع `SortDirection.DESC`. وتحسب `sortBy` المفتاح مرة واحدة لكل عنصر. وإن كان المفتاح `null` لعنصر ما ترمي `sortBy` الاستثناء `NullPointerException` وتذكر رسالته موضع ذلك العنصر. ولفرز عناصر `null` مرّر إلى `sortUsing` مقارنًا مثل `Comparator.nullsFirst(Comparator.naturalOrder())`؛ فالمقارن يقرّر أين يقع `null`.

كل دالة في هذا القسم والأقسام التالية تعيد قائمة جديدة للقراءة فقط وتترك الأصلية دون تغيير. وعلى نوع فرعي من `EnumerableList` تكون النتيجة `EnumerableList` عادية، ولا تحتفظ بأي من الأعضاء الإضافية للنوع الفرعي.

## أزل المكرّر وابحث عنه { #remove-and-find-repeats }

يكون العنصران متماثلين حين تتفق `equals` و`hashCode`، فالعدد `Integer` `1` يختلف عن `Long` `1`، وعنصر `null` يُعدّ قيمة واحدة:

=== "Java"

    ```java
    EnumerableList<String> words = EnumerableList.make("pear", "fig", "kiwi", "plum");

    EnumerableList<String> uniqueLengths = words.unique(String::length); // [pear, fig]
    EnumerableList<Integer> repeats = words.duplicates(String::length);  // [4, 4]
    EnumerableList<Integer> once = EnumerableList.make(1, 2, 2, 3, 2).unique();    // [1, 2, 3]
    EnumerableList<Integer> again = EnumerableList.make(1, 2, 2, 3, 2).duplicates(); // [2, 2]
    ```

=== "Kotlin"

    ```kotlin
    val words = EnumerableList.make("pear", "fig", "kiwi", "plum")

    val uniqueLengths = words.unique { it.length }  // [pear, fig]
    val repeats = words.duplicates { it.length }    // [4, 4]
    val once = EnumerableList.make(1, 2, 2, 3, 2).unique()      // [1, 2, 3]
    val again = EnumerableList.make(1, 2, 2, 3, 2).duplicates() // [2, 2]
    ```

| الدالة | النتيجة |
|---|---|
| `unique()` | كل عنصر مرة واحدة، في موضع أول ظهور له. |
| `unique(key)` | أول عنصر لكل مفتاح مميّز. وتحوي النتيجة العناصر الأصلية. |
| `duplicates()` | كل ظهور لعنصر بعد الأول، بالترتيب. |
| `duplicates(key)` | القيم المحوّلة لكل ظهور بعد الأول. وتحوي النتيجة المفاتيح لا العناصر. |

## قارن بقائمة أخرى { #compare-with-another-list }

تُبقي `diff` العناصر التي ليست في مجموعة أخرى، وتُبقي `intersection` العناصر التي فيها. وكلتاهما تقبل أي `Iterable`، وتحفظ ترتيب القائمة وتكرارها، وتطابق بـ `equals` و`hashCode`:

=== "Java"

    ```java
    import java.util.List;

    EnumerableList<Integer> left = EnumerableList.make(1, 2, 2, 3, 4).diff(List.of(2, 4));
    // [1, 3]
    EnumerableList<String> both = EnumerableList.make("a", "b", "b", "c")
            .intersection(List.of("b", "c", "d"));
    // [b, b, c]
    ```

=== "Kotlin"

    ```kotlin
    val left = EnumerableList.make(1, 2, 2, 3, 4).diff(listOf(2, 4))
    // [1, 3]
    val both = EnumerableList.make("a", "b", "b", "c")
        .intersection(listOf("b", "c", "d"))
    // [b, b, c]
    ```

يُمرّ على المدخل مرة واحدة. و`null` فيه يطابق عناصر `null`. وتمرير `null` نفسه مدخلًا يرمي `NullPointerException`.

## قسّم { #split }

تقسم `partition` القائمة باختبار إلى العناصر التي نجحت والعناصر التي فشلت. ويحفظ الجزآن الترتيب الأصلي، ويوجدان دائمًا حتى لو كان أحدهما فارغًا:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.Partition;

    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);

    EnumerableList<Integer> passed = parts.passed(); // [2, 4, 6]
    EnumerableList<Integer> failed = parts.failed(); // [1, 3, 5]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.Partition

    val parts: Partition<Int> = EnumerableList.range(1, 6).partition { it % 2 == 0 }

    val passed = parts.passed() // [2, 4, 6]
    val failed = parts.failed() // [1, 3, 5]
    ```

لـ `Partition` عضوان: `passed()` و`failed()`. ويُستدعى الاختبار مرة واحدة لكل عنصر.

## خذ خاصية واحدة { #take-one-property }

تقرأ `pluck` قيمة واحدة من كل عنصر وتحفظ النتائج بالترتيب. ونتيجة `null` تبقى في القائمة:

=== "Java"

    ```java
    EnumerableList<Integer> lengths = EnumerableList.make("Ada", "Grace", "Alan").pluck(String::length);
    // [3, 5, 4]
    ```

=== "Kotlin"

    ```kotlin
    val lengths = EnumerableList.make("Ada", "Grace", "Alan").pluck { it.length }
    // [3, 5, 4]
    ```

## اربط في نص { #join-into-text }

تكتب `implode` كل عنصر نصًّا بفاصل واحد بين الجيران. وتستعمل `join` فاصلًا مختلفًا قبل العنصر الأخير:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    String all = names.implode(", ");                        // "Ada, Grace, Alan"
    String initials = names.implode(n -> n.substring(0, 1), ""); // "AGA"
    String sentence = names.join(", ", " and ");             // "Ada, Grace and Alan"
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val all = names.implode(", ")                           // "Ada, Grace, Alan"
    val initials = names.implode({ it.substring(0, 1) }, "") // "AGA"
    val sentence = names.join(", ", " and ")                // "Ada, Grace and Alan"
    ```

| الدالة | النتيجة |
|---|---|
| `implode(glue)` | نص كل عنصر، مربوطًا بـ `glue`. |
| `implode(text, glue)` | النص الذي تعطيه `text` لكل عنصر، مربوطًا بـ `glue`. |
| `join(glue, finalGlue)` | مثل `implode(glue)`، لكن `finalGlue` يوضع قبل العنصر الأخير. |

عنصر `null`، أو نتيجة `null` من `text`، يُكتب نص `null`. وقائمة فارغة تعطي نصًّا فارغًا، وعنصر واحد يعطي نصّه. وتستعمل `join` الفاصل الأخير كما أُعطي، حتى لو كان فارغًا، فلا تضيف مسافات ولا فواصل من عندها. وفاصل `null` يرمي `NullPointerException`.

## الأخطاء { #errors }

كلا الاستثناءين يرث `RuntimeException`:

- `ItemNotFoundException`: لم يوجد أي عنصر. ورسالته `No item was found.`
- `MultipleItemsFoundException`: وجدت `sole` أكثر من عنصر. تعيد `getCount()` عددها، والرسالة `<count> items were found.`

=== "Java"

    ```java
    import org.aristonis.diwan.collection.MultipleItemsFoundException;

    try {
        names.sole(n -> n.startsWith("A"));
    } catch (MultipleItemsFoundException e) {
        int found = e.getCount(); // 2
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.MultipleItemsFoundException

    try {
        names.sole { it.startsWith("A") }
    } catch (e: MultipleItemsFoundException) {
        val found = e.count // 2
    }
    ```

## من Kotlin { #from-kotlin }

يستدعي Kotlin كل دالة أعلاه باسمها، مع lambda لكل اختبار. والدالة العضو (member) تغلب امتدادات Kotlin، فتصل `toList()` و`groupBy { }` و`count()` إلى المكتبة وتعيد نتائج غير قابلة للتعديل.

وتبقى دوال مكتبة Kotlin القياسية ذات الأسماء الأخرى متاحة ولا تستدعي المكتبة: `first()` و`last()` و`single()` و`firstOrNull()` و`find { }`، وصيغ الـ lambda `count { }` و`findLast { }`. وترمي `first()` على قائمة فارغة `NoSuchElementException` لا `ItemNotFoundException`. استعمل `firstOrFail` و`sole` و`findFirst` و`lastWhere` لسلوك المكتبة. وتعيد دوال البحث في المكتبة `Optional` لا قيمة nullable.

ولـ `sortBy` و`partition` اسم يشاركهما فيه دالة في Kotlin، وتجيب دالة المكتبة العضو. وتعيد `sortBy` قائمة `EnumerableList` مرتّبة ولا ترتّب في مكانها. وتعيد `partition` كائن `Partition`، ويُفكَّك بـ `component1()` و`component2()`:

=== "Java"

    ```java
    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);
    EnumerableList<Integer> even = parts.passed();
    EnumerableList<Integer> odd = parts.failed();
    ```

=== "Kotlin"

    ```kotlin
    val (even, odd) = EnumerableList.range(1, 6).partition { it % 2 == 0 }
    // even is [2, 4, 6], odd is [1, 3, 5]
    ```

تسمّي المكتبة عمليات المجموعات `intersection` و`unique`، فتبقى `intersect` في Kotlin (وتعيد `Set`) و`distinct` (وتعيد `List`) تجيبان. ولاستدعاء نسخة مكتبة Kotlin القياسية من اسم مشترك استورده باسم آخر، مثل `import kotlin.collections.partition as kotlinPartition`، ثم استدعِ `list.kotlinPartition { }`. ويعيد هذا الاستدعاء `Pair` من Kotlin بقائمتين عاديتين.

## الخطوات التالية { #next-steps }

- [قوائم مخصّصة](custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
