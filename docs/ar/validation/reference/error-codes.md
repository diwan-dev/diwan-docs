# رموز الأخطاء

تسرد هذه الصفحة كل رمز تشحنه Diwan Validation. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md). أصناف الاستثناءات في `org.aristonis.diwan.validation.exception`. قد تُضاف رموز جديدة، فيحتاج أي `switch` على `DiwanValidationErrorCode` إلى فرع default.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.validation.RULE_KEY_MALFORMED` | `USAGE` | `key` | يُطلق في صورة `DiwanValidationRuleKeyMalformedException` من `make` و`sometimes`. مفتاح قاعدة فارغ، أو يبدأ بنقطة أو ينتهي بها، أو فيه نقطتان متتاليتان. يحمل `key` مفتاح القاعدة كما كتبته. | أصلح مفتاح القاعدة: كل مقطع بين النقاط يحتاج حرفًا واحدًا على الأقل. |
| `diwan.validation.INPUT_KEY_TOO_LONG` | `DATA` | `key`, `length`, `limit` | يُطلق في صورة `DiwanValidationInputKeyTooLongException` من أول استدعاء للنتيجة وكل استدعاء لاحق. لقيت `*` مفتاح map أطول من [الحد](../guides/validator.md#key-length-limit). `key` مفتاح قاعدتك، و`length` طول مفتاح المرسل، و`limit` الحد المعمول به. | أجب عنه كأي إدخال سيئ آخر. ارفع حد المصنع فقط إن كانت بياناتك تحتاج مفاتيح أطول. |

## رموز من حزم Diwan أخرى { #codes-from-other-diwan-packages }

يطلق المدقق أيضًا هذه الرموز من Diwan Contracts. أصنافها تمتد من `DiwanContractsException`، لا من `DiwanValidationException`. الجدول الكامل في [رموز أخطاء العقود](../../contracts/reference/error-codes.md).

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.contracts.VALIDATION_FAILED` | `DATA` | `fieldCount`, `errorCount` | يُطلق في صورة `DiwanContractsValidationFailedException` من `validate()` و`validated()` حين تفشل قاعدة. | اقرأ حالات الفشل من `errors()` واعرضها على المستخدم. |
| `diwan.contracts.VALIDATION_ALREADY_RUN` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationAlreadyRunException`. استُدعي `sometimes` أو `after` أو `stopOnFirstFailure` بعد أن بدأ التشغيل. | أضف القواعد والخيارات قبل أول استدعاء للنتيجة، أو أنشئ مدققًا جديدًا. |
| `diwan.contracts.VALIDATION_RUN_IN_PROGRESS` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationRunInProgressException`. طُلبت نتيجة أثناء التشغيل، أو بعد أن أنهاه `VirtualMachineError`. | لا تستدعِ المدقق من قواعده. وبعد `VirtualMachineError` لا تستعمله ثانيةً. |
| `diwan.contracts.VALIDATION_TYPE_RULE_DUPLICATE` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationTypeRuleDuplicateException` من `make` و`sometimes`. قائمة قواعد تحمل أكثر من قاعدة نوع واحدة. | أبقِ قاعدة نوع واحدة لكل قائمة. |
| `diwan.contracts.VALIDATION_RULE_MISPLACED` | `USAGE` | `rule` | يُطلق في صورة `DiwanContractsValidationRuleMisplacedException`. اسم أو مسار نجومه أكثر من نجوم مفتاح القاعدة، أو `confirmed()` على مفتاح ينتهي بـ `*`، أو `distinct()` على مفتاح بلا `*`، أو قاعدة تعمل على حقل أُعطيت لـ `after`. يأتي من `make` أو `sometimes` أو `after`، أو أثناء التشغيل حين تطلب قاعدة مسارًا كهذا. يحمل `rule` اسم القاعدة. | لا تطلب نجومًا أكثر من نجوم مفتاح القاعدة، واستعمل `confirmed(name)` على مفتاح ينتهي بـ `*`، وأعط القاعدة التي تعمل على حقل إلى قائمة قواعد. |
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | يُطلق في صورة `DiwanContractsMessageEmptyException`. استدعت قاعدة `fail` برسالة فارغة، أو أُضيفت رسالة فارغة إلى حقيبة رسائل. يحمل `key` مفتاح الحقل أو الحقيبة. | أعط كل فشل رسالة. |

## استثناءات Java الأصلية { #native-java-exceptions }

تُطلق هذه الحالات استثناءً قياسيًا من Java، فلا رمز لها.

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط مطلوب يساوي null، مثل البيانات أو القواعد أو مفتاح أو قاعدة أُعطيت لـ `make`، أو اسم مفتاح أُعطي لـ `arrayKeys` أو `requiredArrayKeys` أو `inArrayKeys`، أو اسم حقل أُعطي لقاعدة وجود أو مقارنة أو حجم أو لـ `inArray`، أو حد عددي أو نمط أو نص أو مصفوفة قيم أُعطيت لقاعدة حجم أو مجموعة أو نص، أو مسار أُعطي لـ `FieldValues`، أو رسالة أُعطيت لـ `fail`. |
| `IllegalArgumentException` | أُعطيت `withMaxKeyLength` أو `withMaxLimit` قيمة أقل من 1، أو استُدعيت `arrayKeys` أو `requiredArrayKeys` دون اسم مفتاح، أو أُعطيت قاعدة وجود أو مقارنة اسم حقل فارغًا أو فيه مقطع فارغ أو قيمة لا تستطيع المقارنة بها، أو أُعطيت قاعدة حجم أو مجموعة أو نص حدًا أدنى أكبر من الأعلى، أو عددًا سالبًا، أو مقسومًا عليه يساوي صفرًا أو كبيرًا جدًا، أو لا قيمة، أو قيمة لا تستطيع المقارنة بها، أو اسم حقل فارغًا، أو نصًا فارغًا لقاعدة من قواعد `startsWith`، أو طُلب من `FieldValues` مسار فارغ أو فيه مقطع فارغ. |
| `IllegalStateException` | احتفظت قاعدة بكائن `Failures` أو `FieldValues` واستعملته بعد انتهاء استدعائه. |
| `UnsupportedOperationException` | يعدّل الكود نتيجة غير قابلة للتعديل، مثل البيانات المفحوصة أو قائمة أخطاء أو map قرأته قاعدة من `FieldValues`، أو تُستدعى `FieldAwareRule` دون عرض الحقول، أو تعمل `distinct` أو `inArray` تحت تطبيق آخر لـ `Validator`. |

الاستثناء الذي ترميه قاعدة أو شرط `sometimes` يصلك كما هو دون تغيير.
