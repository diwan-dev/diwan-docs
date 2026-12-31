# رموز الأخطاء

كل خطأ ترميه حزمة collections عن قصد يحمل أحد الرموز أدناه. لالتقاط خطأ وقراءة رمزه وسياقه، راجع [الأخطاء](../errors.md).

## أخطاء Diwan { #the-codes }

كل رمز يبدأ بـ `diwan.collections.`. ولكل رمز صنف استثناء خاص به في `org.aristonis.diwan.collection.exception`، وعمود المعنى يسمّيه. التقط الصنف؛ والرمز للسجلات.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يُفعل |
|---|---|---|---|---|
| `diwan.collections.ITEM_NOT_FOUND` | بيانات | لا شيء | `firstOrFail()` و`sole()` على قائمة فارغة أو عرض كسول، و`firstOrFail(Predicate)` و`sole(Predicate)` حين لا يطابق أي عنصر، في القائمة أو في العرض الكسول. يُرمى كـ `DiwanCollectionsItemNotFoundException`. | افحص القائمة قبل الاستدعاء، أو استخدم `first()` لنتيجة اختيارية. |
| `diwan.collections.MULTIPLE_ITEMS_FOUND` | بيانات | `count` | `sole()` حين تحوي القائمة أكثر من عنصر، و`sole(Predicate)` حين يطابق أكثر من عنصر، وكذلك الاثنان على عرض كسول. يتوقف العرض الكسول عند العنصر الثاني أو المطابق الثاني، فعدده 2: هو العدد الموجود قبل أن يتوقف البحث. يُرمى كـ `DiwanCollectionsMultipleItemsFoundException`. | ضيّق الشرط ليطابق عنصرًا واحدًا، أو استخدم `first()`. |
| `diwan.collections.RANGE_TOO_LARGE` | استخدام | `from`, `to` | `range(from, to)` حين يحوي المدى قيمًا أكثر مما تتسع له قائمة. يُرمى كـ `DiwanCollectionsRangeTooLargeException`. | مرّر مدى أصغر. |
| `diwan.collections.PAD_SIZE_TOO_LARGE` | استخدام | `size` | `pad(size, value)` حين يكون الحجم المطلوب أكبر من أن يُبنى. يُرمى كـ `DiwanCollectionsPadSizeTooLargeException`. | مرّر حجمًا أصغر. |
| `diwan.collections.NULL_SORT_KEY` | استخدام | `index` | `sortedBy` حين ترجع دالة المفتاح `null` لعنصر، و`sortKeys()` و`sortKeys(direction)` حين يكون مفتاح `null`. و`index` موضع ذلك العنصر أو الإدخال. أما `sortKeys(order)` فلا ترميه أبدًا: المقارِن هو من يقرّر. يُرمى كـ `DiwanCollectionsNullSortKeyException`. | أرجع مفتاحًا غير `null` لكل عنصر. |
| `diwan.collections.NULL_FLAT_MAP_RESULT` | استخدام | `index` | `flatMap` حين ترجع الدالة `null` لعنصر. و`index` موضع ذلك العنصر. يُرمى كـ `DiwanCollectionsNullFlatMapResultException`. | أرجع قائمة من الدالة، لا `null`. |
| `diwan.collections.NULL_CALLBACK_RESULT` | استخدام | `member`, `argument` | `applyWhen` و`applyUnless` و`applyWhenEmpty` حين ترجع الدالة أو `otherwise` القيمة `null`، و`sumDecimal`، على قائمة أو عرض كسول، حين ترجع دالة القيمة `null`، و`mapWithKeys` حين ترجع دالة التحويل `null`، و`mode()` و`groupBy` و`chunkBy` و`shuffled` (الأخيرتان عبر قائمة مخصصة فقط) وأي عملية قائمة أخرى في قائمة مخصصة ترجع دالة `newList` فيها `null`. و`member` هو العملية و`argument` الدالة المرجعة. يُرمى كـ `DiwanCollectionsNullCallbackResultException`. | أرجع قيمة من الدالة، لا `null`. |
| `diwan.collections.GROUP_COUNT_TOO_SMALL` | استخدام | `groups` | `split(groups)` و`splitIn(groups)` حين تكون `groups` أقل من 1. و`groups` تحمل القيمة التي مررتها. يُرمى كـ `DiwanCollectionsGroupCountTooSmallException`. | مرّر عدد مجموعات 1 أو أكثر. |
| `diwan.collections.STEP_TOO_SMALL` | استخدام | `step` | `nth(step)` حين تكون `step` أقل من 1، و`sliding(size, step)` على قائمة أو عرض كسول، حين تكون `step` أقل من 1 و`size` صالحة. و`step` تحمل القيمة التي مررتها. يُرمى كـ `DiwanCollectionsStepTooSmallException`. | مرّر خطوة 1 أو أكثر. |
| `diwan.collections.COUNT_TOO_SMALL` | استخدام | `count` | `take(count)` و`takeLast(count)` و`skip(count)`، على قائمة أو عرض كسول، حين تكون `count` أقل من 0. و`count` تحمل القيمة التي مررتها. يُرمى كـ `DiwanCollectionsCountTooSmallException`. | مرّر عددًا 0 أو أكثر. وللعناصر الأخيرة استدعِ `takeLast`. |
| `diwan.collections.SIZE_TOO_SMALL` | استخدام | `size` | `chunk(size)` و`sliding(size, step)`، على قائمة أو عرض كسول، حين تكون `size` أقل من 1، و`forPage(page, perPage)` حين تكون `perPage` أقل من 1. و`size` تحمل تلك القيمة. يُرمى كـ `DiwanCollectionsSizeTooSmallException`. | مرّر حجمًا 1 أو أكثر. |
| `diwan.collections.SUM_OVERFLOW` | بيانات | لا شيء | `sum`، على قائمة أو عرض كسول، حين لا يتسع المجموع الدقيق لكل القيم في `long`، بعد قراءة كل القيم. يُرمى كـ `DiwanCollectionsSumOverflowException`. | اجمع أجزاء أصغر، أو استخدم `sumDecimal`. |
| `diwan.collections.SCALE_TOO_SMALL` | استخدام | `scale` | `percentage(test, scale)` و`percentageDecimal` و`sumDecimal` بصيغتيهما، على قائمة أو عرض كسول، حين تكون `scale` أقل من 0. و`scale` تحمل القيمة التي مررتها. يُرمى كـ `DiwanCollectionsScaleTooSmallException`. | مرّر `scale` يساوي 0 أو أكثر. |
| `diwan.collections.PATH_VALUE_TYPE_MISMATCH` | بيانات | `member`, `expected`, `actual` | `getAs` حين لا تكون القيمة في المسار نسخة من النوع المطلوب. و`member` يسمّي العملية، و`expected` الصنف المطلوب و`actual` الصنف الموجود؛ وكلاهما اسم صنف، لا القيمة نفسها. يُرمى كـ `DiwanCollectionsPathValueTypeMismatchException`. | اطلب النوع الذي تحمله القيمة فعلًا، أو افحص البيانات. |
| `diwan.collections.EMPTY_PATH` | استخدام | `member` | `dataGet` و`dataSet` و`dataFill` و`dataForget` بقائمة مقاطع فارغة. و`member` يسمّي العملية. يُرمى كـ `DiwanCollectionsEmptyPathException`. | مرّر مقطعًا واحدًا على الأقل. |
| `diwan.collections.PATH_MALFORMED` | استخدام | `member`, `position` | مسار `String` فارغ أو فيه مقطع فارغ. و`position` فهرس المقطع الفارغ. يُرمى كـ `DiwanCollectionsPathMalformedException`. | أصلح المسار. |
| `diwan.collections.PATH_SET_CONFLICT` | بيانات | `member`, `position`, `actual` | `dataSet` و`dataFill` عند كتابة تصادف قيمة لا تستطيع الكتابة فيها، مثل جذر مفرد، أو قيمة مفردة أو `null` مخزّنة في الطريق، أو فهرس قائمة بعد النهاية، أو مقطع قائمة ليس فهرسًا. و`dataForget` لا يرميها أبدًا. و`position` هو المقطع و`actual` اسم صنف القيمة التي صودفت. يُرمى كـ `DiwanCollectionsPathSetConflictException`. | افحص البيانات أو اكتب عند مسار أقصر. |
| `diwan.collections.PATH_KEY_NOT_SEGMENT` | بيانات | `member`, `depth` | صادفت `dot` أو `undot` مفتاحًا `null` أو غير `String` أو فارغًا أو فيه نقطة. و`depth` عمق التداخل. يُرمى كـ `DiwanCollectionsPathKeyNotSegmentException`. | غيّر اسم المفتاح أو اقرأه بصيغة قائمة المقاطع. |
| `diwan.collections.PATH_CYCLE` | بيانات | `member`, `depth` | صادفت `dot` خريطة أو قائمة تحوي نفسها. و`depth` هو الموضع الذي أُغلقت فيه الدورة. يُرمى كـ `DiwanCollectionsPathCycleException`. | أزل الدورة. |
| `diwan.collections.SOURCE_CLOSE_FAILED` | بيئة | لا شيء | ألقت `close()` استثناءً مُعلَنًا حين أغلقت سلسلة كسولة مصدرها، ومنها كل عضو طرفي في عرض كسول يغلق مصدره؛ والسبب هو الاستثناء الأصلي. يُرمى كـ `DiwanCollectionsSourceCloseFailedException`. | أصلح `close()` الخاص بالمصدر بحيث لا يرمي استثناءً مُعلَنًا. |
| `diwan.collections.SIZE_MISMATCH` | استخدام | `keyCount`, `valueCount` | `combine(values)` حين يختلف حجم قائمة القيم عن حجم قائمة المفاتيح. يُرمى كـ `DiwanCollectionsSizeMismatchException`. | مرّر قائمة قيم فيها قيمة لكل مفتاح. |
| `diwan.collections.PRODUCT_TOO_LARGE` | استخدام | `sizes` | `crossJoin(...)` حين تكون نتيجة الضرب أكثر صفوفًا مما تتسع له قائمة؛ و`sizes` تحمل حجم كل قائمة مدخلة، وهذه القائمة أولًا. يُرمى كـ `DiwanCollectionsProductTooLargeException`. | اضرب قوائم أقل أو أصغر. |

قيم السياق أعداد أو قوائم أعداد أو أسماء، ولا تكون أبدًا عنصرًا من القائمة.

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

## أخطاء Java الأصلية { #errors-that-stay-jdk-types }

بعض حالات الفشل تبقى بالنوع القياسي لأنها من عقد `java.util.List` أو من فحوص الوسائط البسيطة.

| النوع | أين | لماذا يبقى نوع Java |
|---|---|---|
| `UnsupportedOperationException` | أي تغيير في القائمة (`add` و`remove` و`set` و`clear` وما شابهها). | تغيير للقراءة فقط، من عقد `java.util.List`: فـ`EnumerableList` للقراءة فقط. |
| `IndexOutOfBoundsException` | `get` و`subList` بفهرس أو مدى غير صالح. | من عقد `java.util.List`. |
| `NullPointerException` | وسيط `null` حيث تلزم قيمة، ويُذكر فيه اسم المعامل. | وسيط `null`. |

تبقى هذه أنواع JDK إلى أن توجد أصناف Diwan المشتركة، وهي مسألة في العقود تُتابع في الإصدار القادم.

## أخطاء كاتب JSON { #json-writer-errors }

ترمي `toJson` و`toPrettyJson` و`StrictJsonEncoder` أصناف استثناءات من حزمة `diwan-contracts`،
وليس استثناءً من collections. ورموزها هي رموز `JSON_*` في العقود. لم تُضَف لهذه الحالات أي رموز في
collections. لكل رمز صنفه الخاص المذكور في سطره، وكلها ترث `DiwanContractsJsonEncodingException`،
فالتقط هذا الصنف الأساسي لمعالجة كل أخطاء JSON معًا، واقرأ مفاتيح السياق التي يعلنها كل رمز. وصفحة كل رمز هي قسم [Errors](../guides/json.md#errors) في صفحة كاتب JSON.

| الرمز | متى يحدث | ما يُفعل |
|---|---|---|
| [`JSON_UNSUPPORTED_TYPE`](../guides/json.md#errors) | قيمة، أو نص `Jsonable` أو خريطة `Arrayable`، تساوي `null` أو خارج نموذج القيم. ويحمل مفتاح السياق `type` اسم الصنف. يُرمى كـ `DiwanContractsJsonUnsupportedTypeException`. | حوّل القيمة إلى أحد الأنواع التي يقبلها الكاتب قبل الترميز. |
| [`JSON_NOT_FINITE`](../guides/json.md#errors) | قيمة `Float` أو `Double` تساوي `NaN` أو لانهائية. يُرمى كـ `DiwanContractsJsonNotFiniteException`. | استبدلها بعدد منتهٍ، أو بـ `null`، قبل الترميز. |
| [`JSON_KEY_NOT_STRING`](../guides/json.md#errors) | مفتاح خريطة يساوي `null` أو ليس `String`. ويحمل مفتاح السياق `type` اسم الصنف. يُرمى كـ `DiwanContractsJsonKeyNotStringException`. | استخدم مفاتيح `String` فقط. |
| [`JSON_INVALID_TEXT`](../guides/json.md#errors) | نص أو مفتاح يحوي بديلًا منفردًا أو معكوسًا. يُرمى كـ `DiwanContractsJsonInvalidTextException`. | أصلح النص بحيث يكون كل بديل جزءًا من زوج صالح قبل الترميز. |
| [`JSON_TOO_DEEP`](../guides/json.md#errors) | يتجاوز التداخل حد العمق. ويحمل مفتاحا السياق `depth` و`limit` الأعداد. يُرمى كـ `DiwanContractsJsonTooDeepException`. | سطّح البنية أو قسّمها إلى قيم أصغر. |
