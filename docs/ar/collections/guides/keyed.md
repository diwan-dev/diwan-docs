# الخرائط المفتاحية

`EnumerableMap<K, V>` خريطة `java.util.Map` للقراءة فقط، ترتيبها هو ترتيب مصدرها. وهي تمتد من `Map` ولا شيء غيرها. يجوز أن تكون المفاتيح والقيم `null`، ولا تُحوَّل المفاتيح أبدًا من نوع إلى آخر: العدد `Integer` 1 والعدد `Long` 1 والنص `String` "1" ثلاثة مفاتيح مختلفة.

هي جزء من الحزمة الجذر `org.aristonis.diwan.collection`. والعمليات المفتاحية في [القوائم](lists.md) تعيدها، وتعيد دوال المسارات في `Arr` خريطة `EnumerableMap` أيضًا، انظر [دوال المسارات](paths.md).

## أنشئ خريطة { #make-a-map }

انسخ خريطة بـ `of`، أو سلّم واحدة بـ `adopt`، أو ابدأ بخريطة فارغة:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableMap<String, Integer> fromMap = EnumerableMap.of(Map.of("a", 1)); // {a=1}
    Map<String, Integer> built = new LinkedHashMap<>();
    built.put("a", 1);
    EnumerableMap<String, Integer> adopted = EnumerableMap.adopt(built);       // {a=1}
    EnumerableMap<String, Integer> none = EnumerableMap.empty();               // {}
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val fromMap = EnumerableMap.of(mapOf("a" to 1, "b" to 2)) // {a=1, b=2}
    val adopted = EnumerableMap.adopt(linkedMapOf("a" to 1)) // {a=1}
    val none = EnumerableMap.empty<String, Int>() // {}
    ```

| دالة الإنشاء | النتيجة |
|---|---|
| `of(map)` | نسخة للقراءة فقط من `map`. وتمرير خريطة أعادتها `of` من قبل يعيدها نفسها دون نسخ. |
| `adopt(map)` | خريطة للقراءة فقط تقرأ من `map` دون نسخها. وخريطة صنعتها المكتبة، أو نتيجة `adopt` سابقة، تعود كما هي. |
| `empty()` | خريطة للقراءة فقط بلا مدخلات. |

`of` تنسخ، فلا يظهر في النتيجة أي تغيير لاحق على الخريطة المصدر. وخريطة `null` ترمي `NullPointerException` باسم `entries`.

### سلّم خريطة { #hand-over-a-map }

`adopt` تقرأ من الخريطة التي تعطيها. أنت تسلّم الخريطة، لذلك:

- لا تغيّر الخريطة بعد الاستدعاء.
- لا تحتفظ بمرجع يغيّرها.
- لا تمرّر عرضًا (view) لخريطة أخرى، مثل `keySet` أو `subMap`.
- أي تغيير لاحق في الخريطة يظهر في النتيجة، وما تعيده النتيجة عندها غير محدّد. ولا يُرمى `ConcurrentModificationException`.
- استعمل `of` حين تحتفظ بالخريطة.
- لاستعمال النتيجة في خيط (thread) آخر، سلّمها عبر نشر آمن (safe publication).

الترتيب هو ترتيب الخريطة التي تمرّرها. و`HashMap` لا تَعِد بترتيب، فالخريطة المبنية منها لا ترتيب لها أيضًا. مرّر `LinkedHashMap` أو `TreeMap` حين يهمّك الترتيب.

## اقرأ خريطة { #read-a-map }

`EnumerableMap` خريطة `Map`، فتعمل `get` و`containsKey` و`size` و`keySet` و`entrySet` وبقية دوال القراءة كالمعتاد. وكل دالة تغيّر الخريطة (`put` و`remove` و`clear` وغيرها) ترمي `UnsupportedOperationException` بالرسالة `read-only`. و`keySet` و`entrySet` ترفضان التغيير أيضًا.

`values()` هي الفرق الوحيد. تعيد `EnumerableList` جديدة في كل مرة: لقطة (snapshot) لا عرضًا حيًّا.

=== "Java"

    ```java
    EnumerableMap<String, Integer> map = EnumerableMap.of(Map.of("a", 1));

    Integer one = map.get("a");                  // 1
    EnumerableList<Integer> values = map.values(); // [1]
    for (Map.Entry<String, Integer> entry : map.entrySet()) {
        System.out.println(entry.getKey() + "=" + entry.getValue()); // a=1
    }
    ```

=== "Kotlin"

    ```kotlin
    val e = EnumerableMap.of(mapOf("a" to 1))
    val one = e["a"] // 1
    val values = e.values // [1]
    val pairs = ArrayList<String>()
    for ((k, v) in e) {
        pairs.add("$k=$v")
    }
    ```

ترى Kotlin النوع على أنه `MutableMap`، فيُترجَم استدعاء `put` دون خطأ. لكنه يرمي `read-only` وقت التشغيل:

=== "Java"

    ```java
    EnumerableMap<String, Integer> map = EnumerableMap.of(Map.of("a", 1));
    map.put("z", 1); // throws UnsupportedOperationException: read-only
    ```

=== "Kotlin"

    ```kotlin
    val e = EnumerableMap.of(mapOf("a" to 1))
    try {
        (e as MutableMap<String, Int>).put("z", 1)
    } catch (x: UnsupportedOperationException) {
        println(x.message) // read-only
    }
    ```

## ابنِ خريطة من قائمة { #build-a-map-from-a-list }

هذه الأعضاء في `EnumerableList` تعيد `EnumerableMap`:

| العضو | النتيجة |
|---|---|
| `flip()` | كل عنصر مفتاحًا، وفهرسه قيمةً. |
| `keyBy(key)` | كل عنصر تحت المفتاح الذي تحسبه الدالة. والمفتاح المساوي اللاحق يستبدل القيمة ويبقى في موضعه الأول. |
| `mapWithKeys(mapper)` | الأزواج التي يعيدها المحوّل لكل عنصر، بالترتيب. |
| `groupBy(key)` | كل مفتاح محسوب مع `EnumerableList` بعناصره، بترتيب القائمة. |
| `countBy()` | كل عنصر مع عدد مرات ظهوره، من النوع `Long`. |
| `countBy(key)` | كل مفتاح محسوب مع عدد العناصر التي تعطيه، من النوع `Long`. |

تحتفظ المفاتيح بالترتيب الذي ظهرت به أول مرة.

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");

    EnumerableMap<String, Integer> flipped = names.flip();      // {Ada=0, Grace=1, Alan=2}
    EnumerableMap<Integer, String> byLength = names.keyBy(String::length);
    // {3=Ada, 5=Grace, 4=Alan}
    EnumerableMap<String, Long> counts = names.countBy();       // {Ada=1, Grace=1, Alan=1}
    EnumerableMap<Integer, Long> countsByLength = names.countBy(String::length);
    // {3=1, 5=1, 4=1}
    EnumerableMap<Integer, String> mapped = names.mapWithKeys(n -> Map.of(n.length(), n));
    // {3=Ada, 5=Grace, 4=Alan}
    ```

=== "Kotlin"

    ```kotlin
    val names = EnumerableList.make("Ada", "Grace", "Alan")

    val flipped = names.flip() // {Ada=0, Grace=1, Alan=2}
    val byLength = names.keyBy { it.length } // {3=Ada, 5=Grace, 4=Alan}
    val counts = names.countBy() // {Ada=1, Grace=1, Alan=1}
    val countsByLength = names.countBy { it.length } // {3=1, 5=1, 4=1}
    val mapped = names.mapWithKeys { n -> mapOf(n.length to n) } // {3=Ada, 5=Grace, 4=Alan}
    ```

`groupBy` تعيد `EnumerableMap<K, EnumerableList<T>>`. وكل مجموعة قائمة للقراءة فقط:

=== "Java"

    ```java
    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan", "Bob");

    EnumerableMap<Integer, EnumerableList<String>> groups = names.groupBy(String::length);
    // {3=[Ada, Bob], 5=[Grace], 4=[Alan]}
    ```

=== "Kotlin"

    ```kotlin
    val byLength: Map<Int, List<String>> = names.groupBy { it.length } // {3=[Ada, Bob], 5=[Grace], 4=[Alan]}
    ```

في Kotlin تُسنَد النتيجة إلى `Map<K, List<T>>` كما هي. وفي Java النوع المعلن هو `EnumerableMap<K, EnumerableList<T>>`.

## أعد تشكيل خريطة { #reshape-a-map }

كل واحدة من هذه تعيد خريطة جديدة للقراءة فقط وتترك الأصلية كما كانت.

| العضو | النتيجة |
|---|---|
| `flip()` | كل قيمة مفتاحًا وكل مفتاح قيمةً. وحين يشترك مفتاحان في قيمة يفوز المفتاح الأخير، في الموضع الذي كانت فيه القيمة أول مرة. |
| `sortKeys()` | المدخلات مرتبة بالمفتاح، تصاعديًا. |
| `sortKeys(direction)` | المدخلات مرتبة بالمفتاح بحسب `SortDirection` المعطى. |
| `sortKeys(order)` | المدخلات مرتبة بالمفتاح بالمقارِن `Comparator` الذي تعطيه. |
| `only(keys)` | المدخلات التي مفاتيحها مذكورة، بترتيب المصدر. |
| `except(keys)` | المدخلات التي مفاتيحها غير مذكورة، بترتيب المصدر. |

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Set;
    import org.aristonis.diwan.collection.SortDirection;

    Map<String, Integer> source = new LinkedHashMap<>();
    source.put("b", 2);
    source.put("a", 1);
    source.put("c", 3);
    EnumerableMap<String, Integer> m = EnumerableMap.of(source);

    EnumerableMap<Integer, String> flipped = m.flip();            // {2=b, 1=a, 3=c}
    EnumerableMap<String, Integer> sorted = m.sortKeys();         // {a=1, b=2, c=3}
    EnumerableMap<String, Integer> sortedDesc = m.sortKeys(SortDirection.DESC); // {c=3, b=2, a=1}
    EnumerableMap<String, Integer> picked = m.only(List.of("a")); // {a=1}
    EnumerableMap<String, Integer> rest = m.except(Set.of("b"));  // {a=1, c=3}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf("b" to 2, "a" to 1, "c" to 3))
    val flipped = m.flip() // {2=b, 1=a, 3=c}
    val sorted = m.sortKeys() // {a=1, b=2, c=3}
    val sortedDesc = m.sortKeys(SortDirection.DESC) // {c=3, b=2, a=1}
    val picked = m.only(listOf("a")) // {a=1}
    val rest = m.except(setOf("b")) // {a=1, c=3}
    ```

الترتيب مستقر (stable). ومع `sortKeys()` و`sortKeys(direction)` يرمي مفتاح `null` الاستثناء `DiwanCollectionsException` بالرمز `NULL_SORT_KEY`. والمفاتيح التي لا يمكن مقارنة بعضها ببعض ترمي `ClassCastException`؛ والمترجم لا يفحص ذلك، وخريطة بمفتاح واحد لا تقارن شيئًا. المفتاح قيمة عادية: `only` و`except` تعاملان `"a.b"` مفتاحًا واحدًا لا مسارًا. والمفاتيح المذكورة التي لا توجد في الخريطة تُتجاهل.

## رتّب المفاتيح بمقارِن { #order-keys-with-a-comparator }

تأخذ `sortKeys(order)` مقارِنًا `Comparator` على المفاتيح. والمقارِن هو الذي يقرّر موضع مفتاح `null`، فـ`Comparator.nullsFirst` تضعه أولًا. تبقى كل المفاتيح، والمفاتيح التي يعدّها المقارِن متساوية تحتفظ بترتيبها في الخريطة. والمقارِن `null` يرمي `NullPointerException`. وأي فشل داخل المقارِن، مثل مفتاح `null` لا يقبله، يصلك كما هو.

=== "Java"

    ```java
    import java.util.Comparator;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Integer> mixed = new LinkedHashMap<>();
    mixed.put("b", 2);
    mixed.put("A", 1);
    mixed.put("c", 3);
    EnumerableMap<String, Integer> byName =
            EnumerableMap.of(mixed).sortKeys(String.CASE_INSENSITIVE_ORDER); // {A=1, b=2, c=3}

    Map<String, Integer> withNull = new LinkedHashMap<>();
    withNull.put("b", 2);
    withNull.put(null, 0);
    withNull.put("a", 1);
    EnumerableMap<String, Integer> nullFirst = EnumerableMap.of(withNull)
            .sortKeys(Comparator.nullsFirst(Comparator.<String>naturalOrder())); // {null=0, a=1, b=2}
    ```

=== "Kotlin"

    ```kotlin
    val mixed = EnumerableMap.of(linkedMapOf("b" to 2, "A" to 1, "c" to 3))
    val byName = mixed.sortKeys(String.CASE_INSENSITIVE_ORDER) // {A=1, b=2, c=3}

    val withNull = EnumerableMap.of(linkedMapOf<String?, Int>("b" to 2, null to 0, "a" to 1))
    val nullFirst = withNull.sortKeys(Comparator.nullsFirst(Comparator.naturalOrder<String>())) // {null=0, a=1, b=2}
    ```

الترتيب هو ترتيب المقارِن كما هو. وتحت `String.CASE_INSENSITIVE_ORDER` يأتي المفتاح `"10"` قبل `"2"`.

## صفِّ المدخلات { #filter-entries }

تعيد `filter(test)` خريطة جديدة للقراءة فقط بالمدخلات التي يقبلها الاختبار. ويستلم الاختبار المفتاح أولًا والقيمة ثانيًا. تحتفظ المدخلات بترتيب المصدر، ومفاتيحها وكائنات قيمها هي نفسها التي في المصدر، والمصدر لا يتغير. ومفاتيح `null` وقيم `null` تصل إلى الاختبار كغيرها. والاختبار `null` يرمي `NullPointerException`.

يُبقي هذا المثال من خريطة مفاتيحها منقّطة (dot keys)، مثل التي تعيدها `Arr.dot`، المدخلات التي يبدأ مفتاحها ببادئة:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, String> source = new LinkedHashMap<>();
    source.put("user.name", "Ada");
    source.put("app.name", "Diwan");
    source.put("user.role", null);
    EnumerableMap<String, String> dots = EnumerableMap.of(source);

    EnumerableMap<String, String> user = dots.filter((k, v) -> k.startsWith("user."));
    // {user.name=Ada, user.role=null}
    ```

=== "Kotlin"

    ```kotlin
    val dots = EnumerableMap.of(
        linkedMapOf<String, String?>("user.name" to "Ada", "app.name" to "Diwan", "user.role" to null),
    )
    val user = dots.filter { k, _ -> k.startsWith("user.") } // {user.name=Ada, user.role=null}
    ```

في Kotlin، اكتب الـ lambda بمعاملين، `{ k, v -> v > 1 }`، لتستدعي هذا العضو وتحصل على `EnumerableMap`. أما الـ lambda ذات المعامل الواحد، المكتوبة `{ (k, v) -> v > 1 }` أو `{ it.value > 1 }` أو `{ e -> e.value > 1 }`، فتستدعي `filter` الخاصة بـ Kotlin، وهي تعيد `Map` عادية بالمدخلات نفسها.

## ادمج خريطتين { #combine-two-maps }

تعيد `mergeWith(other)` و`union(other)` خريطة جديدة للقراءة فقط ولا تغيّران أيًّا من الخريطتين. تحتفظ مفاتيح هذه الخريطة بترتيبها، وتُلحَق المفاتيح الموجودة في `other` فقط بالترتيب الذي في `other`. وتختلفان في المفتاح المشترك: مع `mergeWith` تفوز قيمة `other`، حتى لو كانت `null`؛ ومع `union` تفوز هذه الخريطة، وتبقى القيمة `null` أو `0` أو النص الفارغ أو `false` التي تخزنها. تتطابق المفاتيح بـ `equals`، فالعدد `Integer` 1 والنص `String` `"1"` مفتاحان. يُقرأ المعامل مرة واحدة عند الاستدعاء، ولا يظهر في النتيجة أي تغيير لاحق عليه. والمعامل `null` يرمي `NullPointerException`.

سُمّيت الدالة `mergeWith` لأن `Map.merge` دالة JDK تغيّر الخريطة في مكانها، وترمي على خريطة للقراءة فقط.

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Integer> base = new LinkedHashMap<>();
    base.put("a", 1);
    base.put("b", null);
    base.put("c", 3);
    Map<String, Integer> other = new LinkedHashMap<>();
    other.put("b", 20);
    other.put("d", 4);
    EnumerableMap<String, Integer> m = EnumerableMap.of(base);

    EnumerableMap<String, Integer> merged = m.mergeWith(other); // {a=1, b=20, c=3, d=4}
    EnumerableMap<String, Integer> united = m.union(other);     // {a=1, b=null, c=3, d=4}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf<String, Int?>("a" to 1, "b" to null, "c" to 3))
    val other = linkedMapOf<String, Int?>("b" to 20, "d" to 4)

    val merged = m.mergeWith(other) // {a=1, b=20, c=3, d=4}
    val united = m.union(other) // {a=1, b=null, c=3, d=4}
    ```

كل استدعاء يعيد خريطة جديدة، لذلك يؤدي ضمّ خرائط كثيرة بـ `mergeWith` مكررًا إلى نسخ الخريطة كاملةً في كل استدعاء. ولضمّ خرائط كثيرة، املأ `LinkedHashMap` واحدة بمدخلاتها، ثم استدعِ `EnumerableMap.adopt` مرة واحدة.

مرّر خريطة لا يغيّرها أي خيط (thread) آخر أثناء الاستدعاء، لأن الخريطة المتزامنة (concurrent) قد تعطي خليطًا من المدخلات القديمة والجديدة، والخريطة العادية قد ترمي `ConcurrentModificationException`. ولتثبيت الخريطة، أمسِك قفل الخريطة المتزامنة (synchronized) حول الاستدعاء، أو مرّر نسخة منها.

## ابنِ خريطة من خريطة { #build-a-map-from-a-map }

الصيغ المفتاحية على الخريطة تستدعي دالتك مرة لكل مدخل، بالترتيب، والمفتاح أولًا والقيمة ثانيًا، كترتيب `Map.forEach`:

| العضو | النتيجة |
|---|---|
| `keyBy(key)` | كل قيمة تحت المفتاح الذي تحسبه الدالة. |
| `mapWithKeys(mapper)` | الأزواج التي يعيدها المحوّل لكل مدخل. |
| `countBy(key)` | كل مفتاح محسوب مع عدد المدخلات التي تعطيه، من النوع `Long`. |
| `groupBy(key)` | كل مفتاح محسوب مع `EnumerableList` بقيمه، بترتيب الخريطة. |

لا توجد في الخريطة `countBy()` بلا معامل. استعمل `values().countBy()` لعدّ القيم المتساوية.

=== "Java"

    ```java
    Map<String, Integer> source = new LinkedHashMap<>();
    source.put("a", 1);
    source.put("b", 2);
    source.put("c", 3);
    EnumerableMap<String, Integer> m = EnumerableMap.of(source);

    EnumerableMap<String, Integer> rekeyed = m.keyBy((k, v) -> k + v); // {a1=1, b2=2, c3=3}
    EnumerableMap<Integer, EnumerableList<Integer>> grouped = m.groupBy((k, v) -> v % 2);
    // {1=[1, 3], 0=[2]}
    EnumerableMap<Integer, Long> counted = m.countBy((k, v) -> v % 2); // {1=2, 0=1}
    ```

=== "Kotlin"

    ```kotlin
    val m = EnumerableMap.of(linkedMapOf("a" to 1, "b" to 2, "c" to 3))
    val rekeyed = m.keyBy { k, v -> k + v } // {a1=1, b2=2, c3=3}
    val grouped = m.groupBy { _, v -> v % 2 } // {1=[1, 3], 0=[2]}
    val counted = m.countBy { _, v -> v % 2 } // {1=2, 0=1}
    ```

`mapWithKeys` تقرأ أزواج كل خريطة معادة بترتيب تلك الخريطة، فأعِد `Collections.singletonMap` أو `LinkedHashMap` حين يهمّك الترتيب. والمفتاح المساوي اللاحق يستبدل القيمة ويبقى في موضعه الأول. والمحوّل الذي يعيد `null` يرمي `DiwanCollectionsException` بالرمز `NULL_CALLBACK_RESULT`.

## المجموعات تحتفظ بنوع قائمتك { #groups-keep-your-list-type }

حين تكون القائمة صنفًا فرعيًا من `AbstractEnumerableList` كتبتَه بنفسك، تبني `groupBy` كل مجموعة بدالة `newList` في القائمة، فتكون كل مجموعة من نوعك. أما الخريطة الخارجية فهي `EnumerableMap` عادية ولا تستدعيها. انظر [القوائم المخصصة](custom-lists.md#groups) لمعرفة نقطة الربط (hook).

## أمان الخيوط { #thread-safety }

الخريطة التي صنعتها المكتبة لا تتغير بعد بنائها، فيمكنك مشاركتها بين الخيوط متى نُشرت نشرًا آمنًا. والخريطة الناتجة عن `adopt` آمنة للخيوط بقدر أمان الخريطة التي سلّمتها.

## الأعضاء { #members }

| العضو | النتيجة |
|---|---|
| `of(map)` | نسخة للقراءة فقط من `map`. |
| `adopt(map)` | خريطة للقراءة فقط تقرأ من `map` دون نسخ. |
| `empty()` | خريطة للقراءة فقط بلا مدخلات. |
| `values()` | `EnumerableList` جديدة بالقيم بترتيب الخريطة. |
| `flip()` | القيم مفاتيح والمفاتيح قيم. |
| `sortKeys()` | المدخلات مرتبة بالمفتاح، تصاعديًا. |
| `sortKeys(direction)` | المدخلات مرتبة بالمفتاح بالاتجاه المعطى. |
| `sortKeys(order)` | المدخلات مرتبة بالمفتاح بمقارِن. |
| `mergeWith(other)` | مدخلات هذه الخريطة وفوقها مدخلات خريطة أخرى؛ تفوز الأخرى. |
| `union(other)` | مدخلات هذه الخريطة مع المفاتيح الناقصة منها من خريطة أخرى؛ تفوز هذه الخريطة. |
| `only(keys)` | المدخلات التي مفاتيحها مذكورة. |
| `except(keys)` | المدخلات التي مفاتيحها غير مذكورة. |
| `filter(test)` | المدخلات التي يقبلها الاختبار. |
| `mapWithKeys(mapper)` | الأزواج التي يعيدها المحوّل لكل مدخل. |
| `keyBy(key)` | القيم تحت مفاتيح محسوبة. |
| `countBy(key)` | عدد المدخلات التي تعطي كل مفتاح محسوب. |
| `groupBy(key)` | القيم مجمّعة تحت مفاتيح محسوبة. |
