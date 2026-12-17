# رموز الأخطاء

كل خطأ ترميه حزمة collections عن قصد هو `DiwanCollectionsException`، وهو بدوره `DiwanException`. يكفي `catch` واحد لأيٍّ من النوعين ليشملها كلها. ويأتي الرمز والنوع والسياق من الأساس المشترك: `errorCode()` تعيد الرمز، و`errorCode().code()` نصه الكامل، و`context()` القيم التي يعلنها الرمز.

## الرموز { #the-codes }

كل رمز يبدأ بـ `diwan.collections.`.

| الرمز | النوع | مفاتيح السياق | يرميه |
|---|---|---|---|
| `diwan.collections.ITEM_NOT_FOUND` | بيانات | لا شيء | `firstOrFail()` و`sole()` على قائمة فارغة، و`firstOrFail(Predicate)` و`sole(Predicate)` حين لا يطابق أي عنصر. ويُرمى بصيغة `ItemNotFoundException`. |
| `diwan.collections.MULTIPLE_ITEMS_FOUND` | بيانات | `count` | `sole()` حين تحوي القائمة أكثر من عنصر، و`sole(Predicate)` حين يطابق أكثر من عنصر. ويُرمى بصيغة `MultipleItemsFoundException`. |
| `diwan.collections.RANGE_TOO_LARGE` | استخدام | `from`, `to` | `range(from, to)` حين يحوي المدى قيمًا أكثر مما تتسع له قائمة. |
| `diwan.collections.PAD_SIZE_TOO_LARGE` | استخدام | `size` | `pad(size, value)` حين يكون الحجم المطلوب أكبر من أن يُبنى. |
| `diwan.collections.NULL_SORT_KEY` | استخدام | `index` | `sortBy` و`sortKeys` حين ترجع دالة المفتاح `null` لعنصر. و`index` موضع ذلك العنصر. وفي `sortKeys` هو موضع الإدخال الذي مفتاحه `null`. |
| `diwan.collections.NULL_FLAT_MAP_RESULT` | استخدام | `index` | `flatMap` حين ترجع الدالة `null` لعنصر. و`index` موضع ذلك العنصر. |
| `diwan.collections.NULL_CALLBACK_RESULT` | استخدام | `member`, `argument` | `applyWhen` و`applyUnless` حين ترجع الدالة أو `otherwise` القيمة `null`، و`sumDecimal` حين ترجع دالة القيمة `null`، و`mapWithKeys` حين ترجع دالة التحويل `null`، و`mode()` و`groupBy` وأي عملية قائمة أخرى في قائمة مخصصة ترجع دالة `newList` فيها `null`. و`member` هو العملية و`argument` الدالة المرجعة. |
| `diwan.collections.GROUP_COUNT_TOO_SMALL` | استخدام | `groups` | `split(groups)` و`splitIn(groups)` حين تكون `groups` أقل من 1. و`groups` تحمل القيمة التي مررتها. |
| `diwan.collections.STEP_TOO_SMALL` | استخدام | `step` | `nth(step)` حين تكون `step` أقل من 1، و`sliding(size, step)` حين تكون `step` أقل من 1 و`size` صالحة. و`step` تحمل القيمة التي مررتها. |
| `diwan.collections.SIZE_TOO_SMALL` | استخدام | `size` | `chunk(size)` و`sliding(size, step)` حين تكون `size` أقل من 1، و`forPage(page, perPage)` حين تكون `perPage` أقل من 1. و`size` تحمل تلك القيمة. |
| `diwan.collections.SUM_OVERFLOW` | بيانات | لا شيء | `sum` حين لا يتسع المجموع الدقيق لكل القيم في `long`، بعد قراءة كل القيم. |
| `diwan.collections.SCALE_TOO_SMALL` | استخدام | `scale` | `percentage(test, scale)` و`percentageDecimal` و`sumDecimal` بصيغتيهما، حين تكون `scale` أقل من 0. و`scale` تحمل القيمة التي مررتها. |
| `diwan.collections.PATH_VALUE_TYPE_MISMATCH` | بيانات | `member`, `expected`, `actual` | `getAs` حين لا تكون القيمة في المسار نسخة من النوع المطلوب. و`member` يسمّي العملية، و`expected` الصنف المطلوب و`actual` الصنف الموجود؛ وكلاهما اسم صنف، لا القيمة نفسها. |
| `diwan.collections.EMPTY_PATH` | استخدام | `member` | `dataGet` و`dataSet` بقائمة مقاطع فارغة. و`member` يسمّي العملية. |
| `diwan.collections.PATH_MALFORMED` | استخدام | `member`, `position` | مسار `String` فارغ أو فيه مقطع فارغ. و`position` فهرس المقطع الفارغ. أصلح المسار. |
| `diwan.collections.PATH_SET_CONFLICT` | بيانات | `member`, `position`, `actual` | كتابة تصادف قيمة لا تستطيع الكتابة فيها، مثل قيمة مفردة أو `null` مخزّنة، أو فهرس قائمة بعد النهاية. و`position` هو المقطع و`actual` اسم صنف القيمة التي صودفت. افحص البيانات أو اكتب عند مسار أقصر. |
| `diwan.collections.PATH_KEY_NOT_SEGMENT` | بيانات | `member`, `depth` | صادفت `dot` مفتاحًا فارغًا أو فيه نقطة. و`depth` عمق التداخل. غيّر اسم المفتاح أو اقرأه بصيغة قائمة المقاطع. |
| `diwan.collections.PATH_CYCLE` | بيانات | `member`, `depth` | صادفت `dot` خريطة أو قائمة تحوي نفسها. و`depth` هو الموضع الذي أُغلقت فيه الدورة. أزل الدورة. |

قيم السياق أعداد أو أسماء، ولا تكون أبدًا عنصرًا من القائمة.

## الرسالة { #the-message }

رسالة كل خطأ بالصيغة `<code>: <text>`. ولا يحوي النص أي عنصر من القائمة. مثال:

```text
diwan.collections.PAD_SIZE_TOO_LARGE: pad size 2147483647 is too large
```

الرمز الذي لا يملك مفاتيح سياق لا يضع بعد الرمز إلا نصه. مثال:

```text
diwan.collections.SUM_OVERFLOW: sum overflows a long
```

الرمز الذي يرفض عددًا أقل من 1 يستخدم الصيغة `<member> <argument> must be at least 1: <value>`. مثال:

```text
diwan.collections.GROUP_COUNT_TOO_SMALL: split groups must be at least 1: 0
```

الرمز الذي يرفض عددًا أقل من 0 يستخدم الصيغة `<member> scale must be at least 0: <value>`. مثال:

```text
diwan.collections.SCALE_TOO_SMALL: percentage scale must be at least 0: -1
```

الرمز الذي يرفض قيمة من نوع خاطئ أو مسارًا فارغًا يذكر القيمة والصنف المتوقع، أو العملية. مثال:

```text
diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value is java.lang.Integer, expected java.lang.String
```

```text
diwan.collections.EMPTY_PATH: dataGet segments must not be empty
```

خطأ المسار يذكر العضو وموضعًا أو عمقًا، ولا يذكر مفتاحًا ولا نص المسار ولا قيمة:

```text
diwan.collections.PATH_MALFORMED: dataGet path has an empty segment at position 1
```

## أخطاء تبقى من أنواع JDK { #errors-that-stay-jdk-types }

بعض حالات الفشل تبقى بالنوع القياسي لأنها من عقد `java.util.List` أو من فحوص الوسائط البسيطة:

- أي تغيير في القائمة (`add` و`remove` و`set` و`clear` وما شابهها) يرمي `UnsupportedOperationException`، لأن `EnumerableList` للقراءة فقط.
- `get` و`subList` بفهرس أو مدى غير صالح ترميان `IndexOutOfBoundsException` الخاص بـ `java.util.List`.
- وسيط `null` حيث تلزم قيمة يرمي `NullPointerException`، ويُذكر فيه اسم المعامل.
- مفتاح متداخل غير `String` في `dot` و`undot` يرمي `ClassCastException`.

## التقط خطأ { #catch-an-error }

التقط `DiwanCollectionsException` واقرأ الرمز والسياق:


=== "Java"

    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;
    import org.aristonis.diwan.collection.EnumerableList;

    try {
        EnumerableList.<String>empty().sole();
    } catch (DiwanCollectionsException e) {
        String code = e.errorCode().code();   // diwan.collections.ITEM_NOT_FOUND
        Object context = e.context();         // {}
    }

    try {
        EnumerableList.make(1, 2, 3).sole();
    } catch (DiwanCollectionsException e) {
        Object count = e.context().get("count"); // 3
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException
    import org.aristonis.diwan.collection.EnumerableList

    try {
        EnumerableList.empty<String>().sole()
    } catch (e: DiwanCollectionsException) {
        val code = e.errorCode().code()   // diwan.collections.ITEM_NOT_FOUND
        val context = e.context()         // {}
    }

    try {
        EnumerableList.make(1, 2, 3).sole()
    } catch (e: DiwanCollectionsException) {
        val count = e.context()["count"]  // 3
    }
    ```

## أخطاء كاتب JSON { #json-writer-errors }

ترمي `toJson` و`toPrettyJson` و`StrictJsonEncoder` استثناء `JsonEncodingException` من حزمة
`diwan-contracts`، وليس استثناءً من collections. ورموزه هي رموز `JSON_*` في العقود. لم تُضَف
لهذه الحالات أي رموز في collections. التقط `JsonEncodingException` لمعالجتها، واقرأ مفاتيح السياق
التي يعلنها كل رمز. وصفحة كل رمز هي قسم [Errors](json.md#errors) في صفحة كاتب JSON.

| الرمز | متى يحدث | ما يُفعل |
|---|---|---|
| [`JSON_UNSUPPORTED_TYPE`](json.md#errors) | قيمة، أو نص `Jsonable` أو خريطة `Arrayable`، تساوي `null` أو خارج نموذج القيم. ويحمل مفتاح السياق `type` اسم الصنف. | حوّل القيمة إلى أحد الأنواع التي يقبلها الكاتب قبل الترميز. |
| [`JSON_NOT_FINITE`](json.md#errors) | قيمة `Float` أو `Double` تساوي `NaN` أو لانهائية. | استبدلها بعدد منتهٍ، أو بـ `null`، قبل الترميز. |
| [`JSON_KEY_NOT_STRING`](json.md#errors) | مفتاح خريطة يساوي `null` أو ليس `String`. ويحمل مفتاح السياق `type` اسم الصنف. | استخدم مفاتيح `String` فقط. |
| [`JSON_INVALID_TEXT`](json.md#errors) | نص أو مفتاح يحوي بديلًا منفردًا أو معكوسًا. | أصلح النص بحيث يكون كل بديل جزءًا من زوج صالح قبل الترميز. |
| [`JSON_TOO_DEEP`](json.md#errors) | يتجاوز التداخل حد العمق. ويحمل مفتاحا السياق `depth` و`limit` الأعداد. | سطّح البنية أو قسّمها إلى قيم أصغر. |
