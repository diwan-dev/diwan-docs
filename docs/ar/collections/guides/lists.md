# القوائم

`EnumerableList<T>` قائمة `java.util.List` للقراءة فقط، وهي `Enumerable<T>` أيضًا. تقرؤها كأي قائمة، وتحوّلها إلى قائمة أو مجموعة (set) أو خريطة (map)، وتبحث عن عناصر فيها بدوال بحث تحدّد ما يحدث حين لا يطابق شيء.

هي جزء من الحزمة الجذر `org.aristonis.diwan.collection`.

## أنشئ قائمة { #create-a-list }

انسخ قائمة موجودة بـ `of`، أو سلّم قائمة بـ `adopt`، أو ابنِ واحدة بدالة إنشاء (factory):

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
| `adopt(list)` | قائمة للقراءة فقط تقرأ من `list` دون نسخها. أنت تسلّم القائمة: لا تغيّرها بعد ذلك. وقائمة صنعتها المكتبة، أو نتيجة `adopt` سابقة، تعود كما هي. |
| `make(items...)` | قائمة للقراءة فقط بالعناصر المعطاة بترتيبها. ودون عناصر تكون فارغة. |
| `empty()` | قائمة للقراءة فقط بلا عناصر. |
| `times(count, factory)` | من `factory(1)` إلى `factory(count)` بالترتيب. و`count` أقل من واحد يعطي قائمة فارغة. |
| `range(from, to)` | الأعداد الصحيحة من `from` إلى `to`، والطرفان داخلان. وتعدّ تنازليًا حين يكون `from` أكبر من `to`. |

الدوال `of` و`make` و`times` و`range` تنسخ مدخلها، فلا يظهر في النتيجة أي تغيير لاحق على القائمة أو المصفوفة المصدر. وتبقى عناصر `null`. وترمي `range` الاستثناء `DiwanCollectionsException` بالرمز `RANGE_TOO_LARGE` حين يزيد المدى على `Integer.MAX_VALUE` قيمة. والرسالة `Range from <from> to <to> has more than 2147483647 values.`

### لفّ قيمة واحدة { #wrap-one-value }

تصنع `wrap` قائمة من عنصر واحد انطلاقًا من قيمة. والقيمة `null` تعطي قائمة فارغة. وتُحفظ وسيطة من نوع `List` عنصرًا واحدًا، ولا تُفرد إلى عناصرها؛ ولنسخ عناصر قائمة استعمل `of`:

=== "Java"

    ```java
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> one = EnumerableList.wrap("Ada");                // [Ada]
    EnumerableList<String> none = EnumerableList.wrap(null);                // []
    EnumerableList<List<String>> nested = EnumerableList.wrap(List.of("Ada", "Grace")); // [[Ada, Grace]]
    EnumerableList<String> items = EnumerableList.of(List.of("Ada", "Grace")); // [Ada, Grace]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val one = EnumerableList.wrap("Ada")                 // [Ada]
    val none = EnumerableList.wrap<String>(null)         // []
    val nested = EnumerableList.wrap(listOf("Ada", "Grace")) // [[Ada, Grace]]
    val items = EnumerableList.of(listOf("Ada", "Grace")) // [Ada, Grace]
    ```

### سلّم قائمة { #hand-over-a-list }

حين تبني قائمة للتو ولن تلمسها بعد ذلك، تقرأ `adopt` منها دون نسخة ثانية:

=== "Java"

    ```java
    import java.util.ArrayList;
    import java.util.List;
    import org.aristonis.diwan.collection.EnumerableList;

    List<Integer> built = new ArrayList<>(List.of(1, 2, 3));
    EnumerableList<Integer> handedOver = EnumerableList.adopt(built); // [1, 2, 3]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val handedOver = EnumerableList.adopt(arrayListOf(1, 2, 3)) // [1, 2, 3]
    ```

تحتفظ النتيجة بنوع عناصر القائمة التي تمرّرها. تأخذ `adopt` قائمة `List<T>` وتعيد `EnumerableList<T>`؛ ولتحصل على `EnumerableList<Number>` من `List<Integer>` استعمل `of`، فهي تنسخ. القواعد:

- لا تغيّر القائمة بعد الاستدعاء.
- لا تحتفظ بمرجع يغيّرها.
- لا تمرّر عرضًا (view) لقائمة أخرى، مثل `subList`.
- أي تغيير لاحق في القائمة يظهر في النتيجة، وما تعيده النتيجة عندها غير محدّد. ولا يُرمى `ConcurrentModificationException`.
- استعمل `of` حين تحتفظ بالقائمة.
- مرّر قائمة مدعومة بمصفوفة مثل `ArrayList`. و`LinkedList` تعمل، لكن كل قراءة بطيئة.
- عناصر `null` تبقى.
- قائمة `null` ترمي `NullPointerException` باسم `elements`.
- لاستعمال النتيجة في خيط (thread) آخر، سلّمها عبر نشر آمن (safe publication).

مصفوفة ملفوفة بـ `Arrays.asList` تعمل أيضًا. تكتب النتيجة عبرها إلى المصفوفة، فيجب ألا تتغير المصفوفة بعد ذلك:

=== "Java"

    ```java
    import java.util.Arrays;
    import org.aristonis.diwan.collection.EnumerableList;

    String[] array = {"Ada", "Grace"};
    EnumerableList<String> fromArray = EnumerableList.adopt(Arrays.asList(array)); // [Ada, Grace]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val fromArray = EnumerableList.adopt(java.util.Arrays.asList("Ada", "Grace")) // [Ada, Grace]
    ```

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
    EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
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
| `groupBy(key)` | `EnumerableMap` جديدة للقراءة فقط من كل مفتاح إلى `EnumerableList` للقراءة فقط بعناصره، بترتيب القائمة. |
| `groupBy(key, value)` | المجموعات نفسها، لكن كل مجموعة تحمل `value(item)` بدل العنصر. ويجوز أن تكون المفاتيح والقيم `null`. |
| `count()` | عدد العناصر، ويساوي `size()`. |
| `isEmpty()` | `true` حين تخلو القائمة من العناصر. |
| `findFirst()` | العنصر الأول داخل `Optional`. |

تعيد `toList` و`toSet` و`toMap` نسخًا، لا عروضًا حيّة، وتبقي عناصر `null`. وتعيد `groupBy` `EnumerableMap` جديدة للقراءة فقط، مجموعاتها نسخ `EnumerableList` للقراءة فقط. وفي `toMap` يحلّ العنصر اللاحق ذو المفتاح نفسه محلّ القيمة السابقة، ويبقى المفتاح في موضع ظهوره الأول. ويجوز أن تكون مفاتيح الخريطة وقيمها `null`.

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
| `firstOrFail()` | العنصر الأول. | ترمي `DiwanCollectionsItemNotFoundException` لقائمة فارغة. |
| `firstOrFail(test)` | أول عنصر مطابق. | ترمي `DiwanCollectionsItemNotFoundException`. |
| `sole()` | العنصر الوحيد. | ترمي `DiwanCollectionsItemNotFoundException` لقائمة فارغة، و`DiwanCollectionsMultipleItemsFoundException` لأكثر من عنصر. |
| `sole(test)` | العنصر المطابق الوحيد. | ترمي `DiwanCollectionsItemNotFoundException` حين لا يطابق شيء، و`DiwanCollectionsMultipleItemsFoundException` حين يطابق أكثر من عنصر. |
| `containsWhere(test)` | `true` حين يطابق عنصر. | `false`. |
| `doesntContainWhere(test)` | `true` حين لا يطابق أي عنصر. | `true`. |
| `isNotEmpty()` | `true` حين تحوي القائمة عنصرًا. | `false` لقائمة فارغة. |
| `search(test)` | موضع أول عنصر مطابق، بدءًا من الصفر. | `-1`. |

تتوقف `findFirst` و`firstOrFail` و`containsWhere` و`search` عند أول تطابق، وتمشي `lastWhere` من النهاية. وتقرأ `sole(test)` القائمة كلها لتعدّ التطابقات.

لا يستطيع `Optional` أن يحمل `null`، فدالة البحث التي تعيد `Optional` وعنصرها `null` تعيد `Optional` فارغًا. أما `firstOrFail` و`sole` فتعيدان عنصر `null` كما هو. استعملهما، أو اقرأ العنصر بموضعه، حين قد تحوي القائمة `null`.

## رتّب { #sort }

يرتّب `sortedBy` القائمة بمفتاح، من الأصغر. وتأخذ `sortUsing` مقارنًا `Comparator` حين تحتاج ترتيبًا تنازليًا أو بأكثر من مفتاح أو يراعي `null`:

=== "Java"

    ```java
    import java.util.Comparator;
    import org.aristonis.diwan.collection.SortDirection;

    EnumerableList<String> words = EnumerableList.make("pear", "fig", "apple", "kiwi");

    EnumerableList<String> byLength = words.sortedBy(String::length);
    // [fig, pear, kiwi, apple]
    EnumerableList<String> longestFirst = words.sortedBy(String::length, SortDirection.DESC);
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

    val byLength = words.sortedBy { it.length }
    // [fig, pear, kiwi, apple]
    val longestFirst = words.sortedBy({ it.length }, SortDirection.DESC)
    // [apple, pear, kiwi, fig]
    val lengthThenName = words.sortUsing(compareBy<String>({ it.length }, { it }))
    // [fig, kiwi, pear, apple]
    val longestThenName = words.sortUsing(compareByDescending<String> { it.length }.thenBy { it })
    // [apple, kiwi, pear, fig]
    ```

| الدالة | النتيجة |
|---|---|
| `sortedBy(key)` | قائمة جديدة بترتيب المفتاح تصاعديًا. ويجب أن يكون نوع المفتاح `Comparable`. |
| `sortedBy(key, direction)` | قائمة جديدة بترتيب المفتاح وفق `direction`، أي `SortDirection.ASC` أو `SortDirection.DESC`. |
| `sortUsing(comparator)` | قائمة جديدة بترتيب `comparator`. |

الفرز مستقر: العناصر ذات المفاتيح المتساوية تحتفظ بترتيبها، حتى مع `SortDirection.DESC`. وتحسب `sortedBy` المفتاح مرة واحدة لكل عنصر. وإن كان المفتاح `null` لعنصر ما ترمي `sortedBy` الاستثناء `DiwanCollectionsException` بالرمز `NULL_SORT_KEY`، وتذكر رسالته `sortedBy key is null at index N` موضع ذلك العنصر. ولفرز عناصر `null` مرّر إلى `sortUsing` مقارنًا مثل `Comparator.nullsFirst(Comparator.naturalOrder())`؛ فالمقارن يقرّر أين يقع `null`.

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
    import org.aristonis.diwan.collection.list.Partition;

    Partition<Integer> parts = EnumerableList.range(1, 6).partition(i -> i % 2 == 0);

    EnumerableList<Integer> passed = parts.passed(); // [2, 4, 6]
    EnumerableList<Integer> failed = parts.failed(); // [1, 3, 5]
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.Partition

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

## رشّح وحوّل { #filter-and-map }

تُبقي `filter` العناصر التي تنجح في اختبار، وتُبقي `reject` العناصر التي تفشل فيه. وتحوّل `map` كل عنصر إلى قيمة واحدة، وتحوّل `flatMap` كل عنصر إلى كائن قابل للتكرار وتضم النتائج معًا. كل نتيجة في هذا القسم قائمة جديدة للقراءة فقط، إلا حيث تذكر الدالة أنها تعيد القائمة نفسها، وتبقى الأصلية دون تغيير:

=== "Java"

    ```java
    import java.util.Arrays;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> withA = names.filter(n -> n.startsWith("A"));  // [Ada, Alan]
    EnumerableList<String> withoutA = names.reject(n -> n.startsWith("A")); // [Grace]
    EnumerableList<Integer> lengths = names.map(String::length);          // [3, 5, 4]
    EnumerableList<String> words = EnumerableList.make("Ada Lovelace", "Alan Turing")
            .flatMap(n -> Arrays.asList(n.split(" ")));
    // [Ada, Lovelace, Alan, Turing]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val withA = names.filter { it.startsWith("A") }    // [Ada, Alan]
    val withoutA = names.reject { it.startsWith("A") } // [Grace]
    val lengths = names.map { it.length }              // [3, 5, 4]
    val words = EnumerableList.make("Ada Lovelace", "Alan Turing")
        .flatMap { it.split(" ") }
    // [Ada, Lovelace, Alan, Turing]
    ```

| الدالة | النتيجة |
|---|---|
| `filter(test)` | العناصر التي تنجح في `test`، بالترتيب. |
| `reject(test)` | العناصر التي تفشل في `test`، بالترتيب. |
| `map(mapper)` | نتيجة `mapper(item)` لكل عنصر، بالترتيب. وهي نفسها `pluck`. |
| `flatMap(mapper)` | عناصر كل كائن قابل للتكرار تعيده `mapper(item)`، بالترتيب. يُقرأ كل واحد منها مرة واحدة. |

عنصر `null` يذهب إلى الاختبار أو الدالة مثل أي عنصر آخر. ونتيجة `null` من `map` تبقى في القائمة. وكائن `null` قابل للتكرار من `flatMap` يرمي `DiwanCollectionsException` بالرمز `NULL_FLAT_MAP_RESULT` وبرسالة `flatMap result is null at index N`، حيث `N` فهرس العنصر بدءًا من الصفر.

### المرشّحات المسمّاة { #named-filters }

عائلة `where` ترشّح بمفتاح تقرؤه دالة من كل عنصر. كل اسم صيغة مختصرة من `filter` أو `reject`، فتعيد كل واحدة قائمة جديدة للقراءة فقط بالترتيب الأصلي. تعرض التعليقات أدناه كل مستخدم باسمه.

=== "Java"

    ```java
    record User(String name, Integer age, Long id) {}

    EnumerableList<User> users = EnumerableList.make(
        new User("Ada", 36, 1L), new User("Grace", 45, 2L), new User("Alan", null, 3L));

    users.where(User::name, "Ada");                       // [Ada]
    users.whereNull(User::age);                           // [Alan]
    users.whereNotNull(User::age);                        // [Ada, Grace]
    users.whereIn(User::id, List.of(1L, 3L));             // [Ada, Alan]
    users.whereNotIn(User::id, List.of(1L, 3L));          // [Grace]
    users.whereBetween(User::id, 2L, 3L);                 // [Grace, Alan]
    users.whereNotBetween(User::id, 2L, 3L);              // [Ada]

    EnumerableList<Object> mixed = EnumerableList.make("a", 1, null, 2);
    EnumerableList<Integer> numbers = mixed.whereInstanceOf(Integer.class);   // [1, 2]
    EnumerableList<Object> some = mixed.whereInstanceOf(Integer.class, String.class); // [a, 1, 2]
    EnumerableList<Object> present = mixed.whereNotNull();                    // [a, 1, 2]
    ```

=== "Kotlin"

    ```kotlin
    data class User(val name: String, val age: Int?, val id: Long)

    val users = EnumerableList.make(User("Ada", 36, 1L), User("Grace", 45, 2L), User("Alan", null, 3L))

    users.where({ it.name }, "Ada")                       // [Ada]
    users.whereNull { it.age }                            // [Alan]
    users.whereNotNull { it.age }                         // [Ada, Grace]
    users.whereIn({ it.id }, listOf(1L, 3L))              // [Ada, Alan]
    users.whereNotIn({ it.id }, listOf(1L, 3L))           // [Grace]
    users.whereBetween({ it.id }, 2L, 3L)                 // [Grace, Alan]
    users.whereNotBetween({ it.id }, 2L, 3L)              // [Ada]

    val mixed = EnumerableList.make<Any?>("a", 1, null, 2)
    val numbers = mixed.whereInstanceOf(Int::class.javaObjectType)                 // [1, 2]
    val some = mixed.whereInstanceOf(Int::class.javaObjectType, String::class.java) // [a, 1, 2]
    val present = mixed.whereNotNull()                                             // [a, 1, 2]
    ```

| الدالة | النتيجة |
|---|---|
| `where(key, value)` | العناصر التي يساوي مفتاحها `value`. |
| `whereNull(key)` | العناصر التي مفتاحها `null`. |
| `whereNotNull(key)` | العناصر التي مفتاحها ليس `null`. |
| `whereNotNull()` | العناصر التي ليست `null`. |
| `whereIn(key, values)` | العناصر التي يساوي مفتاحها إحدى `values`. |
| `whereNotIn(key, values)` | العناصر التي لا يساوي مفتاحها أيًّا من `values`. |
| `whereBetween(key, from, to)` | العناصر التي مفتاحها من `from` إلى `to`، والطرفان داخلان. |
| `whereNotBetween(key, from, to)` | العناصر التي مفتاحها خارج هذا المدى. |
| `whereInstanceOf(type)` | العناصر التي هي نسخ من `type`، في قائمة عادية من ذلك النوع. |
| `whereInstanceOf(types...)` | العناصر التي هي نسخ من أي من `types`، بنوع القائمة نفسها. |

تقارن `where` و`whereIn` و`whereNotIn` بـ`equals`، فلا تتطابق قيم من أنواع مختلفة: معرّف `Long` لا يساوي `Integer` ‏`5` أبدًا، فاكتب `5L`. وقيمة `null` تطابق مفتاحًا `null`. وتنسخ `whereIn` و`whereNotIn` القيم `values` عند استدعائها، فلا يغيّر تعديلٌ لاحق في مجموعتك النتيجة.

تقارن `whereBetween` و`whereNotBetween` المفتاح بـ`compareTo`، والطرفان داخلان. ومفتاح `String` يُقارن بـ`String.compareTo`، فيأتي `"10"` قبل `"9"`. والعنصر ذو المفتاح `null` ليس بين الطرفين أبدًا، فتُبقيه `whereNotBetween`. وإذا كان `from` أكبر من `to` فلا شيء بينهما. ودالة مفتاح أو طرف `null` يرمي `NullPointerException`. وفي Kotlin يجب أن تعيد دالة المفتاح في هاتين نوعًا لا يقبل `null`، مثل `Long` لا `Int?`.

تعيد `whereInstanceOf(type)` قائمة `EnumerableList<R>` عادية للقراءة فقط من العناصر بعد تحويلها إلى `type`. وتحتفظ `whereInstanceOf(types...)` بنوع القائمة نفسها وتعطي قائمة فارغة إن لم تمرّر أي صنف. وكلتاهما تُسقط عناصر `null`. والصنف البدائي مثل `int.class` لا يطابق شيئًا، فاستخدم `Integer.class`؛ وفي Kotlin اكتب `Int::class.javaObjectType`، لأن `Int::class.java` هو `int` البدائي.

## كرّر على العناصر { #loop-over-items }

تشغّل `each` إجراءً على كل عنصر. وتشغّل `eachWhile` اختبارًا على العناصر وتتوقف بعد أول عنصر يعيد `false`. وتمرّر `tap` القائمة كلها إلى إجراء، وتمرّرها `pipe` إلى دالة وتعيد ما تعيده الدالة. وتعيد `each` و`eachWhile` و`tap` القائمة نفسها، لا نسخة منها:

=== "Java"

    ```java
    import java.util.ArrayList;
    import java.util.List;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    List<String> seen = new ArrayList<>();
    List<Integer> sizes = new ArrayList<>();

    names.each(n -> seen.add(n));              // seen is [Ada, Grace, Alan]

    List<String> stopped = new ArrayList<>();
    names.eachWhile(n -> {
        stopped.add(n);
        return !n.equals("Grace");
    });                                        // stopped is [Ada, Grace]

    EnumerableList<String> same = names.tap(l -> sizes.add(l.size())); // sizes is [3]
    String path = names.pipe(l -> l.implode("/"));                     // "Ada/Grace/Alan"
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val seen = mutableListOf<String>()
    val sizes = mutableListOf<Int>()

    names.each { seen.add(it) }                // seen is [Ada, Grace, Alan]

    val stopped = mutableListOf<String>()
    names.eachWhile {
        stopped.add(it)
        it != "Grace"
    }                                          // stopped is [Ada, Grace]

    val same = names.tap { sizes.add(it.size) }  // sizes is [3]
    val path = names.pipe { it.implode("/") }    // "Ada/Grace/Alan"
    ```

| الدالة | النتيجة |
|---|---|
| `each(action)` | هذه القائمة، بعد أن شُغّل `action` على كل عنصر بالترتيب. |
| `eachWhile(test)` | هذه القائمة، بعد أن شُغّل `test` على العناصر بالترتيب حتى أول عنصر يعيد `false`، وهو معها. |
| `tap(action)` | هذه القائمة، بعد أن استلم `action` القائمة. |
| `pipe(callback)` | ما يعيده `callback` لهذه القائمة كما هو، حتى لو كان `null`. |

الاستثناء الذي يرميه إجراء يصل إلى المستدعي. و`each` لا تستطيع التوقف مبكرًا، فاستعمل `eachWhile` لذلك.

## شغّل خطوة بشرط { #run-a-step-on-a-condition }

تشغّل `applyWhen` دالة على القائمة عندما يكون الشرط `true`، وتشغّلها `applyUnless` عندما يكون الشرط `false`. والشرط `boolean` عادي. وإذا لم يُشغَّل شيء تعود القائمة نفسها. ويعطي وسيط ثالث الخطوة التي تُشغَّل في الفرع الآخر:

=== "Java"

    ```java
    boolean onlyLong = true;
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> long1 = names.applyWhen(onlyLong, l -> l.filter(n -> n.length() > 3));
    // [Grace]
    EnumerableList<String> kept = names.applyWhen(!onlyLong, l -> l.filter(n -> n.length() > 3));
    // [Ada, Grace, Alan], the same list
    EnumerableList<String> either = names.applyWhen(
            !onlyLong, l -> l.filter(n -> n.length() > 3), l -> l.reverse());
    // [Alan, Grace, Ada]
    EnumerableList<String> unless = names.applyUnless(onlyLong, l -> l.reverse());
    // [Ada, Grace, Alan], the same list
    EnumerableList<String> filled = EnumerableList.<String>empty().applyWhenEmpty(l -> l.concat(List.of("none")));
    // [none]
    EnumerableList<String> notEmpty = names.applyWhenEmpty(l -> l.concat(List.of("none")));
    // [Ada, Grace, Alan], the same list
    ```

=== "Kotlin"

    ```kotlin
    val onlyLong = true
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val long1 = names.applyWhen(onlyLong) { it.filter { n -> n.length > 3 } }
    // [Grace]
    val kept = names.applyWhen(!onlyLong) { it.filter { n -> n.length > 3 } }
    // [Ada, Grace, Alan], the same list
    val either = names.applyWhen(
        !onlyLong, { it.filter { n -> n.length > 3 } }, { it.reverse() })
    // [Alan, Grace, Ada]
    val unless = names.applyUnless(onlyLong) { it.reverse() }
    // [Ada, Grace, Alan], the same list
    val filled = EnumerableList.empty<String>().applyWhenEmpty { it.concat(listOf("none")) }
    // [none]
    val notEmpty = names.applyWhenEmpty { it.concat(listOf("none")) }
    // [Ada, Grace, Alan], the same list
    ```

| الدالة | النتيجة |
|---|---|
| `applyWhen(condition, callback)` | `callback(list)` عندما يكون `condition` هو `true`، وإلا القائمة نفسها. |
| `applyWhen(condition, callback, otherwise)` | `callback(list)` عندما يكون `condition` هو `true`، وإلا `otherwise(list)`. |
| `applyUnless(condition, callback)` | `callback(list)` عندما يكون `condition` هو `false`، وإلا القائمة نفسها. |
| `applyUnless(condition, callback, otherwise)` | `callback(list)` عندما يكون `condition` هو `false`، وإلا `otherwise(list)`. |
| `applyWhenEmpty(callback)` | `callback(list)` عندما تكون القائمة فارغة، وإلا القائمة نفسها. |
| `applyWhenEmpty(callback, otherwise)` | `callback(list)` عندما تكون القائمة فارغة، وإلا `otherwise(list)`. |

يجب أن تعيد الدالة قائمة. وعندما تعيد الدالة التي تعمل `null` يرمي الاستدعاء `DiwanCollectionsException` بالرمز `NULL_CALLBACK_RESULT` وبرسالة `applyWhen callback returned null` (و`applyUnless callback returned null` مع `applyUnless`)، أو `applyWhen otherwise returned null` (و`applyUnless otherwise returned null`) للدالة الثانية. وللآثار الجانبية استعمل `tap`. وتُفحص الدوال بحثًا عن `null` قبل قراءة الشرط، فدالة `null` ترمي حتى في الفرع الذي لن يعمل.

تتبع `applyWhenEmpty` القواعد نفسها، وشرطها كون القائمة فارغة. ورسالتاها `applyWhenEmpty callback returned null` و`applyWhenEmpty otherwise returned null`.

الاسم `applyWhen` وليس `when`، حتى تستدعيه Kotlin دون علامات الاقتباس العكسية.

## اجمع القوائم { #combine-lists }

تضيف `concat` عناصر أي `Iterable` بعد عناصر القائمة. وتقرن `zip` القائمة بكائن آخر قابل للتكرار وتبني نتيجة واحدة من كل زوج، حتى نهاية الجانب الأقصر. وتستمر `zipAll` إلى نهاية الجانب الأطول:

=== "Java"

    ```java
    import java.util.Arrays;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> more = names.concat(Arrays.asList("Edsger"));
    // [Ada, Grace, Alan, Edsger]
    EnumerableList<String> numbered = names.zip(Arrays.asList(1, 2), (n, i) -> n + ":" + i);
    // [Ada:1, Grace:2]
    EnumerableList<String> all = names.zipAll(Arrays.asList(1, 2), (n, i) -> n + ":" + i);
    // [Ada:1, Grace:2, Alan:null]
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val more = names.concat(listOf("Edsger"))
    // [Ada, Grace, Alan, Edsger]
    val numbered = names.zip(listOf(1, 2)) { n, i -> "$n:$i" }
    // [Ada:1, Grace:2]
    val all = names.zipAll(listOf(1, 2)) { n, i -> "$n:$i" }
    // [Ada:1, Grace:2, Alan:null]
    ```

| الدالة | النتيجة |
|---|---|
| `concat(items)` | عناصر القائمة، ثم عناصر `items`. يُقرأ `items` مرة واحدة. |
| `zip(other, combiner)` | `combiner(left, right)` لكل زوج. الجانب الأقصر يحدد الطول، وتُترك العناصر الزائدة في الجانب الأطول. يُقرأ `other` مرة واحدة، وبقدر الحاجة فقط. |
| `zipAll(other, combiner)` | `combiner(left, right)` لكل زوج. الجانب الأطول يحدد الطول، والجانب الذي انتهى يعطي `null`. يُقرأ `other` مرة واحدة. |

عنصر `null` يبقى. ووسيط `null` يرمي `NullPointerException`. ولضم أكثر من قائمتين اربط استدعاءات `zip` بعضها ببعض.

## اجمع كخريطة { #combine-as-a-map }

تستعمل `combine(values)` القائمة مفاتيحَ و`values` قيمًا، بحسب الموضع. ويجب أن يتطابق الحجمان، وإلا رمت `DiwanCollectionsSizeMismatchException` (`SIZE_MISMATCH`). أما `zip` فتختلف: تترك العناصر الزائدة دون خطأ. والمفتاح المكرّر اللاحق يبقى في موضعه الأول ويأخذ القيمة اللاحقة. ومفاتيح `null` وقيمها مدخلات عادية. ويُقرأ `values` مرة واحدة، عند الاستدعاء.

=== "Java"

    ```java
    EnumerableList<String> keys = EnumerableList.make("a", "b");

    EnumerableMap<String, Integer> map = keys.combine(List.of(1, 2));
    // {a=1, b=2}
    ```

=== "Kotlin"

    ```kotlin
    val keys = EnumerableList.make("a", "b")

    val map = keys.combine(listOf(1, 2))
    // {a=1, b=2}
    ```

## الضرب الديكارتي { #cross-join }

تأخذ `crossJoin(lists)` قائمة من القوائم وتعيد كل صف فيه عنصر من هذه القائمة وعنصر من كل قائمة ممرَّرة. وتتغير هذه القائمة أبطأ من غيرها. وبلا قوائم يكون كل عنصر صفًّا من عنصر واحد. وإن كان أي مُدخل فارغًا فالنتيجة فارغة. وإن زاد عدد الصفوف على `Integer.MAX_VALUE - 8` رمت `DiwanCollectionsProductTooLargeException` (`PRODUCT_TOO_LARGE`)، قبل إنشاء أي صف. وتُبنى النتيجة في الذاكرة، قائمة لكل صف، وعدد الصفوف هو حاصل ضرب الأحجام، فبضع قوائم من بضعة آلاف عنصر تحتاج إلى غيغابايتات. والحد الأقصى هو أكبر قائمة تستطيع Java حملها، لا ميزانية ذاكرة.

=== "Java"

    ```java
    EnumerableList<String> sizes = EnumerableList.make("S", "M");
    List<String> colors = List.of("red", "blue");
    List<String> styles = List.of("plain");

    EnumerableList<EnumerableList<String>> rows = sizes.crossJoin(List.of(colors, styles));
    // [[S, red, plain], [S, blue, plain], [M, red, plain], [M, blue, plain]]
    ```

=== "Kotlin"

    ```kotlin
    val sizes = EnumerableList.make("S", "M")
    val colors = listOf("red", "blue")
    val styles = listOf("plain")

    val rows = sizes.crossJoin(listOf(colors, styles))
    // [[S, red, plain], [S, blue, plain], [M, red, plain], [M, blue, plain]]
    ```

`combine` و`crossJoin` على `EnumerableList` فقط. والعرض الكسول يستدعي `eager()` أولًا.

## اقلب وبعثر وأتمّ { #reverse-and-pad }

تعطي `reverse` العناصر بترتيب معكوس. وتعطيها `shuffled` بترتيب عشوائي. وتكبّر `pad` القائمة إلى حجم بقيمة معينة: الحجم الموجب يضيف في النهاية، والحجم السالب يضيف في البداية:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableList<String> backwards = names.reverse(); // [Alan, Grace, Ada]
    EnumerableList<String> atEnd = names.pad(5, "-");   // [Ada, Grace, Alan, -, -]
    EnumerableList<String> atStart = names.pad(-5, "-"); // [-, -, Ada, Grace, Alan]
    EnumerableList<String> copy = names.pad(2, "-");    // [Ada, Grace, Alan]

    EnumerableList<Integer> seeded = EnumerableList.range(1, 10).shuffled(new Random(42));
    // [5, 7, 3, 2, 8, 10, 9, 6, 4, 1]
    EnumerableList<String> mixed = names.shuffled();    // the same names, any order
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val backwards = names.reverse()  // [Alan, Grace, Ada]
    val atEnd = names.pad(5, "-")    // [Ada, Grace, Alan, -, -]
    val atStart = names.pad(-5, "-") // [-, -, Ada, Grace, Alan]
    val copy = names.pad(2, "-")     // [Ada, Grace, Alan]

    val seeded = EnumerableList.range(1, 10).shuffled(java.util.Random(42))
    // [5, 7, 3, 2, 8, 10, 9, 6, 4, 1]
    val mixed = names.shuffled()     // the same names, any order
    ```

| الدالة | النتيجة |
|---|---|
| `reverse()` | قائمة جديدة بالعناصر، من الأخير إلى الأول. |
| `shuffled(random)` | قائمة جديدة بالعناصر بالترتيب الذي يختاره `Random` المعطى. والبذرة نفسها على القائمة نفسها تعطي الترتيب نفسه. |
| `shuffled()` | قائمة جديدة بالعناصر بترتيب عشوائي، من `Random` جديد في كل استدعاء. |
| `pad(size, value)` | قائمة فيها على الأقل عدد من العناصر يساوي القيمة المطلقة لـ `size`. الحجم الموجب يضيف `value` في النهاية، والسالب يضيفها في البداية. |

تنسخ `shuffled` القائمة وتترك الأصل دون تغيير. و`Random` الذي تمرّره هو المستعمل نفسه، فيتقدّم. وعنصر `null` يبقى، والقائمة الفارغة تعطي قائمة فارغة. و`random` بقيمة `null` يرمي `NullPointerException`.

عندما لا يكون `size`، دون إشارته، أكبر من القائمة، تعطي `pad` نسخة. و`value` قد تكون `null`. وحجم أكبر مما تتسع له قائمة، مثل `Integer.MIN_VALUE` أو `Integer.MAX_VALUE`، يرمي `DiwanCollectionsException` بالرمز `PAD_SIZE_TOO_LARGE` وبرسالة مثل `pad size 2147483647 is too large`.

## خذ وتخطَّ وقطّع { #take-skip-and-slice }

تُبقي هذه الدوال جزءًا من القائمة أو تستبعده. كل دالة تعيد قائمة جديدة للقراءة فقط ولا تغيّر الأصلية. وعنصر `null` يبقى.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5, 6);

    numbers.take(2);                 // [1, 2]
    numbers.skip(2);                 // [3, 4, 5, 6]
    numbers.slice(1, 2);             // [2, 3]
    numbers.slice(2);                // [3, 4, 5, 6]
    numbers.nth(4);                  // [1, 5]
    numbers.nth(4, 1);               // [2, 6]
    numbers.forPage(2, 2);           // [3, 4]
    numbers.takeUntil(x -> x == 3);  // [1, 2]
    numbers.takeWhile(x -> x < 4);   // [1, 2, 3]
    numbers.skipUntil(x -> x == 3);  // [3, 4, 5, 6]
    numbers.skipWhile(x -> x < 4);   // [4, 5, 6]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5, 6)

    numbers.take(2)                // [1, 2]
    numbers.skip(2)                // [3, 4, 5, 6]
    numbers.slice(1, 2)            // [2, 3]
    numbers.slice(2)               // [3, 4, 5, 6]
    numbers.nth(4)                 // [1, 5]
    numbers.nth(4, 1)              // [2, 6]
    numbers.forPage(2, 2)          // [3, 4]
    numbers.takeUntil { it == 3 }  // [1, 2]
    numbers.takeWhile { it < 4 }   // [1, 2, 3]
    numbers.skipUntil { it == 3 }  // [3, 4, 5, 6]
    numbers.skipWhile { it < 4 }   // [4, 5, 6]
    ```

| الدالة | النتيجة |
|---|---|
| `take(count)` | أول `count` عنصر، أو أقل حين تكون القائمة أقصر. |
| `takeLast(count)` | آخر `count` عنصرًا بترتيب القائمة، أو أقل إن كانت القائمة أقصر. |
| `skip(count)` | القائمة دون أول `count` عنصر. |
| `slice(offset)` | العناصر من `offset` إلى النهاية. |
| `slice(offset, length)` | `length` عنصر على الأكثر بدءًا من `offset`. |
| `nth(step)` | كل عنصر رقمه من مضاعفات `step`: المواضع 0 و`step` و2 * `step` وهكذا. |
| `nth(step, offset)` | الشيء نفسه، بدءًا من `offset`. |
| `forPage(page, perPage)` | عناصر صفحة واحدة من `perPage` عنصر. |
| `takeUntil(test)` | العناصر التي قبل أول عنصر يقبله الاختبار. |
| `takeWhile(test)` | العناصر الأولى التي يقبلها الاختبار. |
| `skipUntil(test)` | أول عنصر يقبله الاختبار وكل ما بعده. |
| `skipWhile(test)` | القائمة دون عناصرها الأولى التي يقبلها الاختبار. |

تتبع `slice` قاعدة واحدة للوسيطين:

- `offset` أقل من 0 يُعدّ من نهاية القائمة.
- `length` أقل من 0 يتوقف قبل النهاية بهذا العدد من العناصر.
- القيمة التي تتجاوز أحد الطرفين تُقصّ إلى الحد، فلا ترمي `slice` أبدًا بسبب الموضع أو الطول.

و`offset` سالب في `nth` يُعدّ من النهاية، كما في `slice`. أما `count` أقل من 0 في `take` أو `takeLast` أو `skip` فخطأ.

!!! warning
    قيمة `offset` أو `length` السالبة الناتجة عن حساب تقرأ من نهاية القائمة، وليست خطأ. إذا كانت القيمة ناتجة عن حساب قد ينزل عن 0، فافحصها أولًا.

تبدأ الصفحات من 1. و`page` يساوي 0 أو أقل يعطي الصفحة الأولى، فـ `forPage(0, 2)` تساوي `forPage(1, 2)`. وقد تكون الصفحة الأخيرة أقصر، والصفحة بعد النهاية قائمة فارغة.

ترفض `nth` و`forPage` حجمًا أقل من 1. وترميان `DiwanCollectionsException`:

| الدالة | الرمز | الرسالة |
|---|---|---|
| `take(count)`، `takeLast(count)`، `skip(count)` | `COUNT_TOO_SMALL` | `take count must be at least 0: -1` |
| `nth(step)` | `STEP_TOO_SMALL` | `nth step must be at least 1: 0` |
| `forPage(page, perPage)` | `SIZE_TOO_SMALL` | `forPage perPage must be at least 1: 0` |

يُستدعى اختبار `takeUntil` و`takeWhile` و`skipUntil` و`skipWhile` مرة واحدة لكل عنصر، بالترتيب، ويتوقف الاستدعاء بمجرد أن تُعرف النتيجة. واختبار `null` يرمي `NullPointerException`.

كل دالة هنا تقرأ القائمة من بدايتها لتجد موضعها، فتزداد الكلفة مع الموضع أو العدد الذي تعطيه.

## جمّع ونوافذ { #group-and-window }

تقطع هذه الدوال القائمة إلى قوائم أصغر. كل دالة تعيد `EnumerableList<EnumerableList<T>>`: قائمة خارجية جديدة للقراءة فقط تحوي قوائم داخلية جديدة للقراءة فقط. ولا يتغير شيء في الأصلية، وعنصر `null` يبقى. والقائمة الفارغة تعطي قائمة فارغة.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.range(1, 7);
    EnumerableList<Integer> gaps = EnumerableList.make(1, 2, 4, 5, 6, 9);

    numbers.chunk(3);       // [[1, 2, 3], [4, 5, 6], [7]]
    numbers.split(3);       // [[1, 2, 3], [4, 5], [6, 7]]
    numbers.splitIn(3);     // [[1, 2, 3], [4, 5, 6], [7]]
    gaps.chunkWhile((value, chunk) -> value == chunk.get(chunk.size() - 1) + 1);
                            // [[1, 2], [4, 5, 6], [9]]
    EnumerableList.range(1, 5).sliding(2, 3);  // [[1, 2], [4, 5]]
    EnumerableList.range(1, 5).sliding(2);     // [[1, 2], [2, 3], [3, 4], [4, 5]]
    EnumerableList.make(1, 1, 2, 2, 3, 3, 3).chunkBy(n -> n);
                            // [[1, 1], [2, 2], [3, 3, 3]]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.range(1, 7)
    val gaps = EnumerableList.make(1, 2, 4, 5, 6, 9)

    numbers.chunk(3)       // [[1, 2, 3], [4, 5, 6], [7]]
    numbers.split(3)       // [[1, 2, 3], [4, 5], [6, 7]]
    numbers.splitIn(3)     // [[1, 2, 3], [4, 5, 6], [7]]
    gaps.chunkWhile { value, chunk -> value == chunk.last() + 1 }
                           // [[1, 2], [4, 5, 6], [9]]
    EnumerableList.range(1, 5).sliding(2, 3)  // [[1, 2], [4, 5]]
    EnumerableList.range(1, 5).sliding(2)     // [[1, 2], [2, 3], [3, 4], [4, 5]]
    EnumerableList.make(1, 1, 2, 2, 3, 3, 3).chunkBy { it }
                           // [[1, 1], [2, 2], [3, 3, 3]]
    ```

| الدالة | النتيجة |
|---|---|
| `chunk(size)` | قوائم من `size` عنصر. والأخيرة أصغر حين لا تنقسم العناصر بالتساوي. |
| `chunkWhile(test)` | قائمة لكل تتابع. يستلم الاختبار العنصر التالي والجزء المبني حتى الآن. |
| `chunkBy(key)` | قائمة لكل تتابع من عناصر متجاورة مفاتيحها متساوية. |
| `split(groups)` | `groups` قائمة على الأكثر، الأكبر أولًا. |
| `splitIn(groups)` | `groups` قائمة على الأكثر بحجم متساوٍ، تُملأ من الأمام. |
| `sliding(size)` | نوافذ متداخلة من `size` عنصر، تتحرك عنصرًا واحدًا كل مرة. |
| `sliding(size, step)` | نوافذ من `size` عنصر تبدأ كل `step` عنصر. |

تعطي `split` و`splitIn` `groups` قائمة على الأكثر، ولا تعطيان قائمة فارغة أبدًا، فالقائمة التي عناصرها أقل من `groups` تعطي قائمة لكل عنصر. وتختلفان في طريقة توزيع العناصر. لعشرة عناصر:

| الاستدعاء | أحجام القوائم |
|---|---|
| `split(3)` | 4, 3, 3 |
| `splitIn(3)` | 4, 4, 2 |
| `split(6)` | 2, 2, 2, 2, 1, 1 |
| `splitIn(6)` | 2, 2, 2, 2, 2 (خمس قوائم لا ست) |

توزّع `split` العناصر بحيث تختلف القوائم بعنصر واحد على الأكثر. أما `splitIn` فتملأ كل قائمة حتى `ceil(count / groups)` عنصر من الأمام، فقد تعطي قوائم أقل مما طلبت.

تغلق `chunkWhile` الجزء حين يعيد الاختبار `false` للعنصر التالي، ويبدأ ذلك العنصر الجزء الذي بعده. والعنصر الأول يبدأ جزءًا فقط، فلا يُستدعى الاختبار له. والوسيط الثاني عرض غير قابل للتعديل للجزء المبني حتى الآن، وليس نسخة، ويكبر كلما أُضيفت عناصر. اقرأه داخل الاختبار ولا تحتفظ به.

تستدعي `chunkBy` الدالة `key` مرة لكل عنصر بالترتيب، وتقارن كل مفتاح بمفتاح العنصر الذي قبله بـ `equals`. ومفتاحان `null` متساويان، و`NaN` يساوي `NaN`، و`0.0` يخالف `-0.0`، وقيمتا `BigDecimal` هما `1.0` و`1.00` مختلفتان. والمفاتيح المتساوية غير المتجاورة تبدأ قائمة جديدة. ويجوز أن يكون المفتاح `null`.

تعطي `sliding` نوافذ كاملة فقط. والقائمة الأقصر من `size` لا تعطي نوافذ، والنافذة التي تتجاوز النهاية تُترك. ومع الخطوة الافتراضية 1 تعطي قائمة من `count` عنصر `count - size + 1` نافذة. ومع خطوة تعطي `(count - size) / step + 1`.

كل نافذة نسخة، فتستهلك `sliding` ذاكرة بقدر عدد النوافذ مضروبًا في `size` تقريبًا.

ترفض `chunk` و`sliding` حجمًا أقل من 1، وترفض `split` و`splitIn` عدد مجموعات أقل من 1، وترفض `sliding` خطوة أقل من 1. وترمي `DiwanCollectionsException`:

| الدالة | الرمز | الرسالة |
|---|---|---|
| `chunk(size)` | `SIZE_TOO_SMALL` | `chunk size must be at least 1: 0` |
| `sliding(size)`, `sliding(size, step)` | `SIZE_TOO_SMALL` | `sliding size must be at least 1: 0` |
| `split(groups)` | `GROUP_COUNT_TOO_SMALL` | `split groups must be at least 1: 0` |
| `splitIn(groups)` | `GROUP_COUNT_TOO_SMALL` | `splitIn groups must be at least 1: 0` |
| `sliding(size, step)` | `STEP_TOO_SMALL` | `sliding step must be at least 1: 0` |

تفحص `sliding` قيمة `size` قبل `step`. واختبار `null` في `chunkWhile` ودالة `null` في `chunkBy` يرميان `NullPointerException`.

## خرائط مفتاحية من قائمة { #keyed-maps-from-a-list }

تبني القائمة خريطة من عناصرها. وتعيد كل دالة `EnumerableMap` جديدة للقراءة فقط وتترك القائمة دون تغيير. وتصف [صفحة الخرائط المفتاحية](keyed.md) نوع الخريطة.

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableMap<String, Integer> flipped = names.flip();             // {Ada=0, Grace=1, Alan=2}
    EnumerableMap<Integer, String> byLength = names.keyBy(String::length); // {3=Ada, 5=Grace, 4=Alan}
    EnumerableMap<String, Long> counts = names.countBy();              // {Ada=1, Grace=1, Alan=1}
    EnumerableMap<Integer, Long> countsByLength = names.countBy(String::length); // {3=1, 5=1, 4=1}
    EnumerableMap<Integer, String> mapped =
            names.mapWithKeys(n -> Map.of(n.length(), n));             // {3=Ada, 5=Grace, 4=Alan}
    ```

=== "Kotlin"

    ```kotlin
    val flipped = names.flip() // {Ada=0, Grace=1, Alan=2}
    val byLength = names.keyBy { it.length } // {3=Ada, 5=Grace, 4=Alan}
    val counts = names.countBy() // {Ada=1, Grace=1, Alan=1}
    val countsByLength = names.countBy { it.length } // {3=1, 5=1, 4=1}
    val mapped = names.mapWithKeys { n -> mapOf(n.length to n) } // {3=Ada, 5=Grace, 4=Alan}
    ```

| الدالة | النتيجة |
|---|---|
| `flip()` | خريطة من كل عنصر إلى فهرسه. والعنصر المكرّر يحتفظ بالفهرس اللاحق. انظر [الخرائط المفتاحية](keyed.md). |
| `mapWithKeys(function)` | خريطة من الأزواج التي تعيدها الدالة لكل عنصر. والمفتاح المساوي اللاحق يحلّ محلّ القيمة. انظر [الخرائط المفتاحية](keyed.md). |
| `keyBy(function)` | خريطة من `function(item)` إلى العنصر. انظر [الخرائط المفتاحية](keyed.md). |
| `groupBy(function)` | خريطة من `function(item)` إلى قائمة للقراءة فقط بالعناصر ذات هذا المفتاح. انظر [الخرائط المفتاحية](keyed.md). |
| `groupBy(key, value)` | خريطة من `key(item)` إلى قائمة للقراءة فقط من `value(item)`، بترتيب أول ظهور للمفاتيح. |
| `combine(values)` | خريطة من كل عنصر إلى القيمة في الموضع نفسه. |
| `crossJoin(lists)` | كل صف يأخذ عنصرًا من هذه القائمة وعنصرًا من كل قائمة في `lists`. |
| `countBy()` | خريطة من كل عنصر مميّز إلى عدد مرات ظهوره. انظر [الخرائط المفتاحية](keyed.md). |
| `countBy(function)` | خريطة من `function(item)` إلى عدد العناصر التي تشترك في هذا المفتاح. انظر [الخرائط المفتاحية](keyed.md). |

## التجميعات { #aggregates }

تحوّل التجميعات القائمة إلى رقم واحد. كل واحدة تأخذ دالة تعطي الرقم لكل عنصر، ولا تغيّر أي منها القائمة.

### المجاميع { #totals }

تجمع `sum` قيم `long`، وتجمع `sumDouble` قيم `double`، وتجمع `sumDecimal` قيم `BigDecimal` وتقرّب مرة واحدة في النهاية.

=== "Java"

    ```java
    record SaleRow(String id, long cents) {}

    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);
    long total = numbers.sum(n -> n);  // 15

    EnumerableList<SaleRow> sales = EnumerableList.make(new SaleRow("a", 1_500L), new SaleRow("b", 2_500L));
    long cents = sales.sum(SaleRow::cents);  // 4000

    double ratio = EnumerableList.make(1, 2, 3, 4).sumDouble(n -> n * 0.5);  // 5.0

    EnumerableList<String> prices = EnumerableList.make("1.10", "2.25", "3.005");
    BigDecimal priceTotal = prices.sumDecimal(BigDecimal::new, 2);  // 6.36

    EnumerableList<String> parts = EnumerableList.make("0.100", "0.025");
    BigDecimal halfEven = parts.sumDecimal(BigDecimal::new, 2, RoundingMode.HALF_EVEN);  // 0.12
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val total = numbers.sum { it.toLong() }
    // 15

    val sales = EnumerableList.make(SaleRow("a", 1_500L), SaleRow("b", 2_500L))
    val cents = sales.sum { it.cents }
    // 4000

    val ratio = EnumerableList.make(1, 2, 3, 4).sumDouble { it * 0.5 }
    // 5.0

    val prices = EnumerableList.make("1.10", "2.25", "3.005")
    val priceTotal = prices.sumDecimal({ BigDecimal(it) }, 2)
    // 6.36

    val parts = EnumerableList.make("0.100", "0.025")
    val halfEven = parts.sumDecimal({ BigDecimal(it) }, 2, RoundingMode.HALF_EVEN)
    // 0.12
    ```

- `sum` دقيقة. قد يتجاوز المجموع الجاري نطاق `long` ثم يعود، ولا يُفحص إلا المجموع الدقيق. وترمي `SUM_OVERFLOW` حين لا يتسع المجموع الدقيق في `long`. ويجب أن تعيد الدالة `long`. والقائمة الفارغة تعطي 0.
- تستخدم `sumDouble` الجمع العادي وفق IEEE بدءًا من 0.0، فيهم ترتيب العناصر: 0.1 و0.2 تعطيان 0.30000000000000004. وقيمة `long` فوق 2^53 تفقد آخر أرقامها. وللمال استخدم `sumDecimal`.
- تجمع `sumDecimal` القيم بدقة وتقرّب المجموع مرة واحدة إلى `scale` رقم. والنمط الافتراضي `HALF_UP`، فتعطي `0.100` و`0.025` القيمة 0.13 عند المقياس 2. مرّر `RoundingMode` وسيطًا ثالثًا لتغييره. ومع `UNNECESSARY` يرمي المجموع الذي يحتاج تقريبًا `ArithmeticException`.
- المقياس هو حجم تطلبه أنت، وليس له سقف. وقد يطول المقياس الضخم أو يستنفد الذاكرة. والمقياس السالب يرمي `SCALE_TOO_SMALL`، وقيمة `null` من الدالة ترمي `NULL_CALLBACK_RESULT`. والقائمة الفارغة تعطي صفرًا عند المقياس.

### المتوسط والوسيط { #average-and-middle }

تعطي `avg` و`median` دائمًا `double` داخل `OptionalDouble`. والقائمة الفارغة تعطي `OptionalDouble` فارغًا.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.avg(n -> n);                                  // OptionalDouble[3.0]
    EnumerableList.<Integer>empty().avg(n -> n);          // OptionalDouble.empty
    EnumerableList.make(5, 1, 4, 2).median(n -> n);       // OptionalDouble[3.0]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val average = numbers.avg { it.toDouble() }
    // OptionalDouble[3.0]
    EnumerableList.empty<Int>().avg { it.toDouble() }
    // OptionalDouble.empty

    val middle = EnumerableList.make(5, 1, 4, 2).median { it.toDouble() }
    // OptionalDouble[3.0]
    ```

ترتّب `median` القيم بترتيب `Double`، فتأتي `NaN` أخيرًا. والعدد الفردي يعطي القيمة الوسطى. والعدد الزوجي يعطي متوسط القيمتين الوسطيين، بحساب لا يتجاوز فيه أي زوج من القيم المنتهية النطاق. وتعطي اللانهايتان المتعاكستتان NaN، وتعطي اللانهاية مع قيمة وسطى منتهية تلك اللانهاية.

### النسبة { #share }

تعطي `percentage` نسبة العناصر التي تجتاز اختبارًا، كنسبة مئوية. والمقياس مطلوب. وتعطي `percentageDecimal` النسبة نفسها كقيمة `BigDecimal` دقيقة داخل `Optional`، بعدد الأرقام المطلوب تمامًا.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.percentage(n -> n > 2, 2);  // OptionalDouble[60.0]

    EnumerableList.make(1, 2, 3).percentageDecimal(n -> n > 1, 2);  // Optional[66.67]
    EnumerableList.make(1, 2, 3).percentageDecimal(n -> n > 1, 2, RoundingMode.DOWN);  // Optional[66.66]
    ```

=== "Kotlin"

    ```kotlin
    val numbers = EnumerableList.make(1, 2, 3, 4, 5)
    val share = numbers.percentage({ it > 2 }, 2)
    // OptionalDouble[60.0]

    val shareDecimal = EnumerableList.make(1, 2, 3).percentageDecimal({ it > 1 }, 2)
    // Optional[66.67]
    val shareDown = EnumerableList.make(1, 2, 3).percentageDecimal({ it > 1 }, 2, RoundingMode.DOWN)
    // Optional[66.66]
    ```

- `percentage` و`percentageDecimal` افتراضيًا، تقرّبان النصف إلى الأعلى. وتُقرَّب القسمة الدقيقة مرة واحدة، فتعطي 23 مطابقة من 40 عنصرًا عند المقياس 0 القيمة 58.0.
- القائمة الفارغة تعطي نتيجة فارغة.
- المقياس السالب يرمي `SCALE_TOO_SMALL`، حتى للقائمة الفارغة.
- تعيد `percentage` قيمة `double`، فطلب أرقام أكثر مما يحمله `double` لا يغيّر شيئًا.
- تأخذ `percentageDecimal` قيمة `RoundingMode` وسيطًا ثالثًا. ومع `UNNECESSARY` ترمي النسبة التي تحتاج تقريبًا `ArithmeticException`. ومقياسها بلا سقف، وقد يطول المقياس الضخم أو يستنفد الذاكرة.

### الأصغر والأكبر { #smallest-and-largest }

تعطي `min` و`max` أصغر مفتاح في القائمة وأكبره، بترتيب `Comparable`، داخل `Optional`. وتحصل على المفتاح لا على العنصر.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    numbers.min(n -> n);  // Optional[1]
    EnumerableList.make("Ada", "Grace", "Alan").max(String::length);  // Optional[5]
    ```

=== "Kotlin"

    ```kotlin
    val smallest = numbers.min { it }
    // Optional[1]
    val longest = EnumerableList.make("Ada", "Grace", "Alan").max { it.length }
    // Optional[5]
    ```

- تعمل دالة المفتاح مرة واحدة لكل عنصر. و`min(x -> x)` تعطي أصغر عنصر عندما يكون نوع العناصر `Comparable`.
- المفتاح `null` يُتخطّى. والقائمة الفارغة، أو القائمة التي كل مفاتيحها `null`، تعطي `Optional` فارغًا.
- يُعاد أول المفاتيح المتساوية.
- الترتيب هو ترتيب `sortedBy`: في مفاتيح `Double` تكون `NaN` أكبر قيمة، وتأتي `-0.0` قبل `0.0`. والاستثناء الذي ترميه `compareTo` يمرّ كما هو.

### الأكثر تكرارًا { #most-common }

تعطي `mode()` العناصر التي تظهر أكثر من غيرها. وتفعل `mode(value)` الشيء نفسه للقيم التي تعطيها الدالة.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    EnumerableList.make(1, 2, 2, 3, 3).mode();  // [2, 3]
    numbers.mode(n -> n % 2);                   // [1]
    ```

=== "Kotlin"

    ```kotlin
    val modes = EnumerableList.make(1, 2, 2, 3, 3).mode()
    // [2, 3]
    val parity = numbers.mode { it % 2 }
    // [1]
    ```

- تجمّع `mode()` العناصر بـ `equals`. وتحمل النتيجة أول عنصر ظهر من كل مجموعة لها أعلى عدد، بترتيب الظهور الأول. وقائمة العناصر المختلفة تعطيها كلها.
- تجمّع `mode(value)` القيم المحوَّلة بـ `equals` وتعيد أول قيمة ظهرت من كل مجموعة عليا. وهي تعيد دائمًا قائمة عادية للقراءة فقط.
- العناصر `null` والقيم `null` تُتخطّى. والقائمة الفارغة، أو القائمة التي كلها `null`، تعطي قائمة فارغة.
- إن كتبت صنفًا فرعيًا من `AbstractEnumerableList`، فإن `mode()` تبني نتيجتها بـ `newList`، مرة واحدة في كل استدعاء، وكذلك للنتيجة الفارغة. وهي تجمّع بـ `sameness`، ويجب أن تكون دالة نقية. وبلا صنف فرعي تكون النتيجة قائمة عادية للقراءة فقط ولا تكون المستقبِل أبدًا.

### اطوِ وتحقّق { #fold-and-check }

تطوي `reduce` القائمة في قيمة واحدة. وتخبرك `every` هل تجتاز كل العناصر اختبارًا.

=== "Java"

    ```java
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3, 4, 5);

    int folded = numbers.reduce(0, (a, b) -> a + b);  // 15
    boolean allPositive = numbers.every(n -> n > 0);  // true
    ```

=== "Kotlin"

    ```kotlin
    val folded = numbers.reduce(0) { a, b -> a + b }
    // 15
    val allPositive = numbers.every { it > 0 }
    // true
    ```

- تحتاج `reduce` إلى قيمة أولية، ويجوز أن تكون `null`. وتأخذ الخطوة المحمول والعنصر التالي، بترتيب القائمة. ويجوز أن تعيد الخطوة `null`، وتصير هذه `null` هي المحمول التالي. والقائمة الفارغة تعيد القيمة الأولية ولا تستدعي الخطوة أبدًا.
- تتوقف `every` عند أول عنصر يرفضه الاختبار. والقائمة الفارغة تعطي `true`. ولتطلب وجود عنصر واحد على الأقل مع اجتياز الكل، أضف `isNotEmpty()`.

### القوائم الفارغة { #empty-lists }

| الدالة | النتيجة لقائمة فارغة |
|---|---|
| `sum` | `0` |
| `sumDouble` | `0.0` |
| `sumDecimal` | صفر بالمقياس المعطى |
| `avg` | `OptionalDouble` فارغ |
| `median` | `OptionalDouble` فارغ |
| `percentage` | `OptionalDouble` فارغ |
| `percentageDecimal` | `Optional` فارغ |
| `min` | `Optional` فارغ |
| `max` | `Optional` فارغ |
| `mode` | قائمة فارغة |
| `reduce` | القيمة الأولية |
| `every` | `true` |

ترى دالة الاستدعاء في التجميع العناصر `null`. و`Integer` من نوع `null` يُفكّ تغليفه داخل الدالة يرمي `NullPointerException`، فرشّح القائمة قبل أن تجمّع عمودًا يقبل `null`.

## الأخطاء { #errors }

كل خطأ تثيره القائمة هو `DiwanCollectionsException`، وهو يرث `DiwanException`. وهو يحمل رمزًا من `DiwanCollectionsErrorCode` ورسالة وقيم سياق. وتجد الرموز ومفاتيح سياقها في صفحة [رموز الأخطاء](../reference/error-codes.md).
ولقراءة هذه الأخطاء والتعامل معها، انظر [الأخطاء](../errors.md).

- `DiwanCollectionsItemNotFoundException` (`ITEM_NOT_FOUND`): لم يوجد أي عنصر. ورسالته `No item was found.`
- `DiwanCollectionsMultipleItemsFoundException` (`MULTIPLE_ITEMS_FOUND`): وجدت `sole` أكثر من عنصر. تعيد `getCount()` عددها، والرسالة `<count> items were found.`
- `DiwanCollectionsException` بالرمز `RANGE_TOO_LARGE`: في `range` قيم أكثر من اللازم.
- `DiwanCollectionsException` بالرمز `PAD_SIZE_TOO_LARGE`: حجم `pad` كبير جدًا.
- `DiwanCollectionsException` بالرمز `COUNT_TOO_SMALL`: أخذت `take` أو `takeLast` أو `skip` عددًا أقل من 0. ومفتاح السياق `count`.
- `DiwanCollectionsException` بالرمز `SIZE_TOO_SMALL`: أخذت `chunk` أو `sliding` أو `forPage` حجمًا أقل من 1. والرسالة `<method> <argument> must be at least 1: <value>`، ومفتاح السياق `size`.
- `DiwanCollectionsException` بالرمز `STEP_TOO_SMALL`: أخذت `nth` أو `sliding` خطوة أقل من 1. ومفتاح السياق `step`.
- `DiwanCollectionsException` بالرمز `GROUP_COUNT_TOO_SMALL`: أخذت `split` أو `splitIn` عدد مجموعات أقل من 1. ومفتاح السياق `groups`.
- `DiwanCollectionsException` بالرمز `NULL_SORT_KEY`: مفتاح `sortedBy` يساوي `null`.
- `DiwanCollectionsException` بالرمز `NULL_FLAT_MAP_RESULT`: نتيجة `flatMap` تساوي `null`.
- `DiwanCollectionsException` بالرمز `NULL_CALLBACK_RESULT`: أعادت دالة `applyWhen` أو `applyUnless` أو `applyWhenEmpty` القيمة `null`، أو أعادت دالة `sumDecimal` القيمة `null`، أو أعادت `newList` في صنف فرعي القيمة `null` لـ `mode()`.
- `DiwanCollectionsException` بالرمز `SUM_OVERFLOW`: المجموع الدقيق في `sum` لا يتسع في `long`. وليس له مفتاح سياق.
- `DiwanCollectionsException` بالرمز `SCALE_TOO_SMALL`: أخذت `percentage` أو `percentageDecimal` أو `sumDecimal` مقياسًا أقل من 0. والرسالة `<method> scale must be at least 0: <value>`، ومفتاح السياق `scale`.
- `DiwanCollectionsSizeMismatchException` (`SIZE_MISMATCH`): أخذت `combine` قائمة قيم بحجم مختلف عن حجم القائمة. والرسالة `<keyCount> keys but <valueCount> values`، ومفتاحا السياق `keyCount` و`valueCount`.
- `DiwanCollectionsProductTooLargeException` (`PRODUCT_TOO_LARGE`): ستعطي `crossJoin` صفوفًا أكثر مما تتسع له قائمة. ومفتاح السياق `sizes`، وهو حجم كل قائمة مدخلة، وهذه القائمة أولًا.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;

    try {
        names.sole(n -> n.startsWith("A"));
    } catch (DiwanCollectionsMultipleItemsFoundException e) {
        int found = e.getCount(); // 2
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException

    try {
        names.sole { it.startsWith("A") }
    } catch (e: DiwanCollectionsMultipleItemsFoundException) {
        val found = e.count // 2
    }
    ```

## من Kotlin { #from-kotlin }

يستدعي Kotlin كل دالة أعلاه باسمها، مع lambda لكل اختبار. والدالة العضو (member) تغلب امتدادات Kotlin، فتصل `toList()` و`groupBy { }` و`count()` إلى المكتبة وتعيد نتائج غير قابلة للتعديل.

وتبقى دوال مكتبة Kotlin القياسية ذات الأسماء الأخرى متاحة ولا تستدعي المكتبة: `first()` و`last()` و`single()` و`firstOrNull()` و`find { }`، وصيغ الـ lambda `count { }` و`findLast { }`. وترمي `first()` على قائمة فارغة `NoSuchElementException` لا `DiwanCollectionsItemNotFoundException`. استعمل `firstOrFail` و`sole` و`findFirst` و`lastWhere` لسلوك المكتبة. وتعيد دوال البحث في المكتبة `Optional` لا قيمة nullable.

ولـ `sortedBy` و`partition` اسم يشاركهما فيه دالة في Kotlin، وتجيب دالة المكتبة العضو. وتعيد `sortedBy` قائمة `EnumerableList` مرتّبة، ومفتاح `null` يرمي استثناءً بينما يضعه Kotlin أولًا. أما `sortBy { }` في Kotlin، التي تعمل في المكان، فتُترجَم على القائمة لكنها ترمي `UnsupportedOperationException` لأن القائمة للقراءة فقط. وتعيد `partition` كائن `Partition`، ويُفكَّك بـ `component1()` و`component2()`:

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

على مستقبِل من نوع `EnumerableList` يستدعي Kotlin أيضًا أعضاء المكتبة لا دوالّه التي تحمل الأسماء نفسها: `filter` و`reject` و`map` و`flatMap` و`concat` و`reverse()` و`zip(other) { a, b -> ... }` و`zipAll` و`pad` و`tap` و`applyWhen` و`applyUnless` و`applyWhenEmpty` و`shuffled`. وتعيد هذه الدوال `EnumerableList` للقراءة فقط. واسم `applyWhen` بهذا الشكل لأن `when` كلمة محجوزة في Kotlin.

- تعيد `reverse()` قائمة جديدة معكوسة وتترك المستقبِل كما كان. ولا تُستدعى `reverse()` في Kotlin التي تعمل في المكان. استعملها بدلًا من `reversed()`: مع Java 21 وما بعدها تجيب `reversed()` الخاصة بـ Kotlin وتعيد `List` عادية من Kotlin.
- تعيد `shuffled(random)` مع `java.util.Random` و`shuffled()` قيمة `EnumerableList`. أما وسيط `kotlin.random.Random` فيذهب إلى `shuffled` في مكتبة Kotlin القياسية ويعيد `List` عادية من Kotlin؛ فمرّر `java.util.Random` لتحتفظ بـ `EnumerableList`.
- تتوقف `zip` مع دالة lambda للدمج عند الجانب الأقصر، كما في Kotlin، وتعيد `EnumerableList`. أما `zip(other)` دون lambda فهي دالة Kotlin نفسها وتعيد قائمة عادية من `Pair`.
- لا تُترجَم دالة lambda في `flatMap` تعيد `Sequence` على مستقبِل `EnumerableList`، لأن العضو يأخذ `Iterable`. ولاستعمال `flatMap` الخاصة بـ Kotlin استدعِها عبر عرض من نوع `List`. والنتيجة قائمة Kotlin عادية:

```kotlin
val names = EnumerableList.make("Ada", "Grace")
val asList: List<String> = names
val letters = asList.flatMap { it.asSequence() } // a plain Kotlin list
```

`take(Int)` و`takeWhile { }` عضوان في `EnumerableList`، فعلى مستقبِل من نوع `EnumerableList` يستدعي Kotlin أعضاء المكتبة لا دوالّه التي تحمل الأسماء نفسها. و`take(2)` و`takeLast(2)` و`takeWhile { }` تعيد `EnumerableList`. والعدد السالب يرمي استثناءً كما في Kotlin، لكنه خطأ من Diwan. أما `slice(IntRange)` و`slice(Iterable)` فليستا عضوين وتبقيان على مكتبة Kotlin القياسية، وتعيدان قائمة Kotlin عادية. والأسماء الجديدة الأخرى، وهي `skip` و`takeUntil` و`skipUntil` و`skipWhile` و`nth` و`forPage` و`chunk` و`chunkWhile` و`chunkBy` و`split` و`splitIn` و`sliding`، لا تتعارض مع شيء في Kotlin. و`drop` و`dropWhile` و`chunked` و`windowed` في Kotlin أسماء مختلفة وتبقى متاحة.

`sum` و`avg` و`min` و`max` و`reduce` أعضاء بعدد وسائط يختلف عن دوال Kotlin التي تحمل الأسماء نفسها: فـ `sum()` و`min()` و`max()` و`reduce(operation)` في Kotlin لا تأخذ مفتاحًا أو لا تأخذ قيمة أولية، و`average()` اسم آخر. وتبقى دوال Kotlin هذه متاحة. أما `sumDouble` و`sumDecimal` و`median` و`mode` و`percentage` و`every` فليس لها اسم في Kotlin. ولا تُوسَّع دالة lambda من نوع `Int` في Kotlin لتناسب `ToLongFunction` في `sum`، فاكتب `{ it.toLong() }` أو أعد `Long`.

## الخطوات التالية { #next-steps }

- [قوائم مخصّصة](custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
