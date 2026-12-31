# دليل الترقية

تسرد هذه الصفحة التغييرات التي يلزم تحديثها عند الانتقال من 0.1.0 إلى 0.2.0. أعد تصريف كودك بعد الانتقال: الكود المصرَّف على 0.1.0 قد يفشل وقت التشغيل على 0.2.0.

## من 0.1.0 إلى 0.2.0

### مع Diwan Database 0.7.0 ابقَ على 0.1.0

صُرِّف Diwan Database 0.7.0 على Collections 0.1.0. ومع 0.2.0 يفشل وقت التشغيل بالخطأ `NoClassDefFoundError: org/aristonis/diwan/collection/AbstractEnumerableList`. إن كان تطبيقك يستعمل ذلك الإصدار فأبقِ Collections على 0.1.0 حتى تنتقل إلى إصدار من Diwan Database مبني على 0.2.0.

### نقل ثلاثة أنواع إلى حزمة أخرى وإعادة تسمية اثنين منها (تغيير يكسر التوافق)

نُقلت ثلاثة أنواع صدرت في 0.1.0 إلى حزمة جديدة، وأخذ الاستثناءان أيضًا البادئة `DiwanCollections`. غيّر سطر الاستيراد، وغيّر اسم الصنف حيث يذكر كودك الاستثناء (مثلًا في `catch`).

| النوع | قبل | بعد |
|---|---|---|
| `AbstractEnumerableList` | `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `ItemNotFoundException` | `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `MultipleItemsFoundException` | `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

استبدل سطر الاستيراد القديم بالسطر الجديد. أسطر الاستيراد الجديدة هي:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.AbstractEnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException
    ```

لا تغييرات أخرى في الاستيراد للأنواع التي صدرت في 0.1.0.

### تعيد `groupBy` قيمة `EnumerableMap` (تغيير يكسر التوافق)

تعيد `groupBy` النوع `EnumerableMap<K, EnumerableList<T>>` بدلًا من `Map<K, List<T>>`. في Java غيّر النوع المصرَّح به:

```java
// before
Map<Integer, List<String>> byLength = names.groupBy(String::length);
// after
EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
```

ويُترجَم أيضًا النوع `Map<Integer, ? extends List<String>>`. وكود Kotlin الذي يصرّح بـ `Map<K, List<T>>` لا يحتاج إلى تغيير.

### الأخطاء استثناءات Diwan تحمل رمزًا (تغيير يكسر التوافق)

| الحالة | ما كان يُرمى في 0.1.0 | ما يُرمى في 0.2.0 |
|---|---|---|
| `firstOrFail` و`sole` | `ItemNotFoundException` و`MultipleItemsFoundException`، وهما `RuntimeException` مباشرة | الصنفان بالاسمين الجديدين أعلاه. وهما يرثان `DiwanCollectionsException`، وهو ما زال `RuntimeException`. |
| `range` بعدد قيم أكبر من الحد | `IllegalArgumentException` | `DiwanCollectionsRangeTooLargeException` (`RANGE_TOO_LARGE`) |

تبدأ كل رسالة الآن بالرمز، مثل `diwan.collections.ITEM_NOT_FOUND: No item was found.` فقارن الرمز لا نص الرسالة. انظر [رموز الأخطاء](../reference/error-codes.md).

### اعتمادية تشغيل جديدة

تحتاج الحزمة الآن إلى `diwan-contracts` 0.4.0. يجلبها Gradle وMaven؛ ولا تضف ملف JAR بنفسك إلا إن كنت تدير ملفات JAR يدويًا.

### أصنافك التي تنفّذ `Enumerable` أو القوائم

الصنف الذي ينفّذ `Enumerable` أو `EnumerableList` ويعيد تعريف `groupBy` يجب أن يعيد `EnumerableMap<K, EnumerableList<T>>`. وصنف القائمة، ومنه ما يرث `AbstractEnumerableList`، الذي يصرّح من قبل بدالة تحمل اسم عضو جديد ومعاملاته، مثل `toJson()` أو `map` أو `filter`، يجب أن يطابق نوع الإرجاع الجديد أو يُعاد تسمية دالته.

### Kotlin: استدعاءات أكثر تصل إلى المكتبة (تغيير يكسر التوافق)

على قيمة من نوع `EnumerableList` كانت هذه الاستدعاءات تستعمل مكتبة Kotlin القياسية في 0.1.0، وهي تستعمل عضو المكتبة في 0.2.0:

| الاستدعاء | ما الذي يتغير |
|---|---|
| `map` و`filter` و`flatMap` و`takeWhile` و`zip` مع lambda | النتيجة `EnumerableList` للقراءة فقط. |
| `shuffled()` | النتيجة `EnumerableList` للقراءة فقط. |
| `take(n)` و`takeLast(n)` | مثل ما سبق. والعدد السالب يرمي `DiwanCollectionsCountTooSmallException` بدلًا من `IllegalArgumentException`. |
| `partition { }` | تعيد `Partition` لا `Pair`. ما زال `val (a, b) = list.partition { }` يعمل؛ أما التصريح بالنوع `Pair` فلا يُترجَم. |
| `sortedBy { }` | النتيجة `EnumerableList` للقراءة فقط. ومفتاح `null` يرمي `NULL_SORT_KEY`، بينما يضعه Kotlin أولًا. |
| `reverse()` | تعيد قائمة جديدة. وفي 0.1.0 كانت ترمي `UnsupportedOperationException` لعنصرين أو أكثر. |

دوال lambda في هذه الأعضاء ليست inline. فلا يُترجَم داخلها `return` من الدالة المحيطة ولا استدعاء دالة suspend. استدعِ `toList()` أولًا لتستعمل دالة Kotlin:

```kotlin
val lengths = names.toList().map { it.length } // Kotlin's own map
```
