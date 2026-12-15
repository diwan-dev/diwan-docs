# رموز الأخطاء

تسرد هذه الصفحة كل رمز تشحنه Diwan Contracts. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. الرموز مرتبة بحسب ترتيب إضافتها. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md).

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | وصل فشل خارجي إلى حزمة Diwan وليس للحزمة رمز له. يحمل `causeType` اسم صنف السبب. | بلّغ عنه ليأخذ رمزه الخاص. وللتتبّع المحلي اقرأ `rootCause()` و`originalMessage()`. |
| `diwan.contracts.CONFIG_KEY_MISSING` | `CONFIG` | `key` | كانت القيمة مطلوبة والمفتاح غير موجود أو يحمل قيمة null مخزّنة. يحمل `key` المفتاح المطلوب. | اضبط المفتاح، أو اقرأه بقيمة افتراضية أو بقراءة اختيارية. |
| `diwan.contracts.CONFIG_VALUE_INVALID` | `CONFIG` | `key`, `type` | لا يمكن تحويل نص مخزّن أو قيمة أصلية إلى النوع المطلوب: صياغة خاطئة، أو خارج المدى، أو اسم enum غير معروف، أو مدة سالبة أو بغير صيغة ISO، أو رقم لا يناسب النوع. يحمل `key` المفتاح الذي قُرئ، ويحمل `type` اسم صنف النوع المطلوب. | صحّح القيمة المخزّنة، أو اطلب نوعًا يناسبها. |
| `diwan.contracts.CONFIG_NOT_A_LIST` | `CONFIG` | `key` | قُرئت قائمة أو أُضيف إليها في مفتاح لا يحمل قائمة: قيمة مفردة، أو null مخزّن، أو مفتاح خريطة، أو أبناء مفهرسون فيهم فجوة أو فهرس غير قياسي أو شقيق غير رقمي. يحمل `key` مفتاح القائمة. | خزّن المفتاح قائمةً بفهارس متتالية من 0، أو اقرأه قيمةً مفردة. |
| `diwan.contracts.CONFIG_SET_CONFLICT` | `CONFIG` | `key` | تتعارض الكتابة مع الحالة المخزّنة: المفتاح تحت قيمة مفردة، أو للمفتاح نفسه أبناء. يحمل `key` المفتاح الذي كُتب. | أزل القيمة أو الأبناء المتعارضين أولًا، أو اكتب في مفتاح آخر. |
| `diwan.contracts.CONFIG_UNSUPPORTED_TYPE` | `USAGE` | `type` | طلبت قراءة محدّدة النوع صنفًا خارج المجموعة المدعومة، مثل صنف قائمة. يحمل `type` اسم صنف النوع المطلوب. | اطلب نوعًا مدعومًا. واقرأ القوائم بدوال قراءة القوائم. |
| `diwan.contracts.CONFIG_UNSUPPORTED_VALUE` | `USAGE` | `key`, `type` | أُعطيت الكتابة قيمة خارج المجموعة المقبولة، مثل خريطة أو كائن مخصص أو قائمة متداخلة أو عنصر قائمة null أو double غير محدود. يحمل `key` المفتاح الذي كُتب، ويحمل `type` اسم صنف القيمة. | حوّل القيمة إلى نوع مدعوم قبل كتابتها. |
| `diwan.contracts.CONFIG_KEY_MALFORMED` | `USAGE` | `key` | المفتاح فارغ أو فيه مقطع فارغ. يحمل `key` المفتاح المعيب، وفي قراءة البادئة يحمل البادئة. | مرّر مفتاحًا غير فارغ كل مقاطعه غير فارغة. |
| `diwan.contracts.CONFIG_KEYS_CLASH` | `USAGE` | `key`, `otherKey` | تحمل الكتابة الجماعية مفتاحين على مسار واحد، أحدهما بادئة للآخر. يحمل `key` المفتاح الأول، ويحمل `otherKey` المفتاح الذي يتعارض معه. | أبقِ أحد المفتاحين فقط في الكتابة الجماعية. |
| `diwan.contracts.CONFIG_ENUM_AMBIGUOUS` | `USAGE` | `type` | في نوع enum ثابتان يختلفان في حالة الأحرف فقط، فلا يستطيع النص اختيار أحدهما. يحمل `type` اسم صنف نوع enum. | غيّر اسم أحد الثابتين، أو تجنّب قراءة هذا enum من نص. |
| `diwan.contracts.CONFIG_ENUM_UNAVAILABLE` | `CONFIG` | `type` | لا يمكن سرد ثوابت نوع enum لأن أداة التقليص (shrinker) أزالت `values()`. يحمل `type` اسم صنف نوع enum. | أبقِ `values()` الخاصة بالـ enum في قواعد أداة التقليص. |
| `diwan.contracts.VALIDATION_FAILED` | `DATA` | `fieldCount`, `errorCount` | شُغّلت `validate()` أو `validated()` أو `validateResolved()` وفشلت قاعدة واحدة على الأقل. | اقرأ `errors()` من الاستثناء واعرض الرسائل. هذه حالة عادية لا علة. |
| `diwan.contracts.VALIDATION_ALREADY_RUN` | `USAGE` | لا شيء | استُدعيت `sometimes` أو `after` بعد أول نتيجة. | سجّل `sometimes` و`after` قبل استدعاء `fails()` أو `errors()` أو `validate()` أو أي دالة نتيجة أخرى. |
| `diwan.contracts.VALIDATION_VERIFIER_UNAVAILABLE` | `TRANSIENT` | لا شيء | لم يصل المتحقّق (verifier) إلى مصدره، فلا تُقبل القيمة. | أعد المحاولة لاحقًا، أو اعرض رسالة بأن الفحص غير متاح. لا تعدّ القيمة آمنة. |
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | أُعطيت `add` أو `merge` رسالة فارغة. يحمل `key` المفتاح. | مرّر رسالة غير فارغة. |
| `diwan.contracts.VALIDATION_RUN_IN_PROGRESS` | `USAGE` | لا شيء | استُدعيت دالة نتيجة (`fails()` أو `errors()` أو `validate()` وغيرها) والتشغيل جارٍ، مثلًا من داخل قاعدة. | لا تقرأ النتيجة من داخل قاعدة. استعمل الخاصية والقيمة و`Failures` التي تُعطاها القاعدة. |
| `diwan.contracts.JSON_UNSUPPORTED_TYPE` | `USAGE` | `type` | صادف المشفِّر (encoder) قيمة نوعها خارج نموذج القيم، مثل كائن مخصص. يحمل `type` اسم صنف ذلك النوع. يرمي المشفِّر `JsonEncodingException`. | اجعل الصنف `Jsonable` أو `Arrayable`، أو حوّل القيمة إلى نوع مدعوم أولًا. راجع [JSON](../json.md). |
| `diwan.contracts.JSON_NOT_FINITE` | `USAGE` | لا شيء | قيمة `Float` أو `Double` تساوي NaN أو لا نهائية، وJSON لا يستطيع حملها. يرمي المشفِّر `JsonEncodingException`. | استبدل القيمة برقم محدود قبل الكتابة. راجع [JSON](../json.md). |
| `diwan.contracts.JSON_KEY_NOT_STRING` | `USAGE` | `type` | مفتاح خريطة يساوي `null` أو ليس `String`. يحمل `type` اسم صنف المفتاح، أو `null` عند مفتاح null. يرمي المشفِّر `JsonEncodingException`. | استعمل مفاتيح `String` فقط. راجع [JSON](../json.md). |
| `diwan.contracts.JSON_TOO_DEEP` | `USAGE` | `depth` | تتداخل قيمة أعمق من الحد: 512 مستوى من قيم `Map` و`List` و`Arrayable`. يحمل `depth` العمق الذي توقف عنده المشفِّر، 513 على الأقل. يرمي المشفِّر `JsonEncodingException`. | قلّل التداخل إلى 512 مستوى أو أقل. راجع [JSON](../json.md). |
| `diwan.contracts.JSON_INVALID_TEXT` | `USAGE` | لا شيء | نص قيمة أو مفتاح خريطة يحمل نصف زوج UTF-16 (surrogate) منفردًا أو معكوسًا، وهذا ليس نصًا صالحًا. لا يستبدله المشفِّر أبدًا ويرمي `JsonEncodingException`. | أصلح النص عند مكان بنائه، ليقع كل نصف زوج UTF-16 (surrogate) في زوج صالح. راجع [JSON](../json.md). |

## استثناءات Java الأصلية

تُطلق هذه الحالات استثناءً قياسيًا من Java لا خطأً من Diwan، فلا رمز لها.

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط المفتاح أو البادئة أو النوع أو الخريطة أو القيمة أو الرسالة أو القاعدة أو البيانات يساوي null. |
| `IllegalArgumentException` | العتبة المعطاة للمتحقّق (verifier) سالبة. |
| `UnsupportedOperationException` | يعدّل المستدعي نتيجة غير قابلة للتعديل: المفاتيح، أو قائمة، أو الخريطة من `toMap`، أو قائمة أو مجموعة أو خريطة نتيجة. |
