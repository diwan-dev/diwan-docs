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

## الخطوات التالية { #next-steps }

- [قوائم مخصّصة](custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
