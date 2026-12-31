# رموز الأخطاء

تسرد هذه الصفحة كل رمز تشحنه Diwan Validation. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md). أصناف الاستثناءات في `org.aristonis.diwan.validation.exception`. قد تُضاف رموز جديدة، فيحتاج أي `switch` على `DiwanValidationErrorCode` إلى فرع default.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.validation.RULE_KEY_MALFORMED` | `USAGE` | `key` | يُطلق في صورة `DiwanValidationRuleKeyMalformedException` من `make` و`sometimes`. مفتاح قاعدة فارغ، أو يبدأ بنقطة أو ينتهي بها، أو فيه نقطتان متتاليتان. يحمل `key` مفتاح القاعدة كما كتبته. | أصلح مفتاح القاعدة: كل مقطع بين النقاط يحتاج حرفًا واحدًا على الأقل. |
| `diwan.validation.INPUT_KEY_TOO_LONG` | `DATA` | `key`, `length`, `limit` | يُطلق في صورة `DiwanValidationInputKeyTooLongException` من أول استدعاء للنتيجة وكل استدعاء لاحق. لقيت `*` مفتاح map أطول من [الحد](../guides/validator.md#key-length-limit). `key` مفتاح قاعدتك، و`length` طول مفتاح المرسل، و`limit` الحد المعمول به. | أجب عنه كأي إدخال سيئ آخر. ارفع حد المصنع فقط إن كانت بياناتك تحتاج مفاتيح أطول. |
| `diwan.validation.INVALID_CONFIG` | `CONFIG` | `key` | يُطلق في صورة `DiwanValidationConfigException` من [`ValidatorFactory.from`](../guides/configuration.md). `max_key_length` أقل من 1، أو ملف الإعدادات مفتاحه غير `validation`. يحمل `key` مفتاح الإعداد الكامل، ولا يحمل القيمة أبدًا. | أعط طولًا لا يقل عن 1، واستعمل `validation` مفتاحًا للملف. |
| `diwan.validation.RULES_NESTED_TOO_DEEP` | `USAGE` | `key`, `limit` | يُطلق في صورة `DiwanValidationRulesNestedTooDeepException` أثناء التشغيل. [القواعد التي تحمل قواعد](../guides/holding-rules.md) تتداخل دون بيانات أعمق من `limit` مستوى، مثل `forEach` تُرجع نفسها، أو خيارات قائمة في `anyOf` و`onError` بعضها داخل بعض. `key` مفتاح قاعدتك. | أرجع قواعد تنتهي؛ واكتب مستويات أقل. |
| `diwan.validation.INPUT_NESTED_TOO_DEEP` | `DATA` | `key`, `limit` | يُطلق في صورة `DiwanValidationInputNestedTooDeepException` أثناء التشغيل. بيانات المرسل تتداخل أعمق مما يجوز لـ maps قواعد [`anyOf`](../guides/holding-rules.md#where) أن تتبعه: أكثر من 32 مستوى من maps، أو إعادة فحص حقول كثيرة جدًا بـ maps تقف داخل maps أخرى (100,000، و16 أخرى لكل حقل يُفحص أول مرة). `key` مفتاح قاعدتك. | أجب عنه كأي إدخال سيئ آخر، وحدّد عمق البيانات قبل أن تتحقق منها. |
| `diwan.validation.CAST_CYCLE` | `USAGE` | `key` | يُطلق في صورة `DiwanValidationCastCycleException` أثناء التشغيل. حقلان فيهما [`anyOf`](../guides/holding-rules.md#any-of) يطلب كل منهما القيمة المحوّلة للآخر. `key` مفتاح قاعدتك. | اجعل واحدًا منهما فقط يقرأ تحويل الآخر، أو اقرأ قيمة إدخاله بـ `get`. |

## رموز من حزم Diwan أخرى { #codes-from-other-diwan-packages }

يطلق المدقق أيضًا هذه الرموز من Diwan Contracts. أصنافها تمتد من `DiwanContractsException`، لا من `DiwanValidationException`. الجدول الكامل في [رموز أخطاء العقود](../../contracts/reference/error-codes.md).

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.contracts.VALIDATION_FAILED` | `DATA` | `fieldCount`, `errorCount` | يُطلق في صورة `DiwanContractsValidationFailedException` من `validate()` و`validated()` حين تفشل قاعدة. | اقرأ حالات الفشل من `errors()` واعرضها على المستخدم. |
| `diwan.contracts.VALIDATION_ALREADY_RUN` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationAlreadyRunException`. استُدعي `sometimes` أو `after` أو `stopOnFirstFailure` بعد أن بدأ التشغيل. | أضف القواعد والخيارات قبل أول استدعاء للنتيجة، أو أنشئ مدققًا جديدًا. |
| `diwan.contracts.VALIDATION_RUN_IN_PROGRESS` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationRunInProgressException`. طُلبت نتيجة أثناء التشغيل، أو بعد أن أنهاه `VirtualMachineError`. | لا تستدعِ المدقق من قواعده. وبعد `VirtualMachineError` لا تستعمله ثانيةً. |
| `diwan.contracts.VALIDATION_TYPE_RULE_DUPLICATE` | `USAGE` | لا شيء | يُطلق في صورة `DiwanContractsValidationTypeRuleDuplicateException` من `make` و`sometimes`. قائمة قواعد تحمل أكثر من قاعدة نوع واحدة. | أبقِ قاعدة نوع واحدة لكل قائمة. |
| `diwan.contracts.VALIDATION_RULE_MISPLACED` | `USAGE` | `rule` | يُطلق في صورة `DiwanContractsValidationRuleMisplacedException`. اسم أو مسار نجومه أكثر من نجوم مفتاح القاعدة، أو `confirmed()` على مفتاح ينتهي بـ `*`، أو `distinct()` على مفتاح بلا `*`، أو قاعدة تعمل على حقل، ومنها `forEach` و`onlyWhen` و`anyOf`، أُعطيت لـ `after`. يأتي من `make` أو `sometimes` أو `after`، أو أثناء التشغيل حين تطلب قاعدة مسارًا كهذا. يحمل `rule` اسم القاعدة. | لا تطلب نجومًا أكثر من نجوم مفتاح القاعدة، واستعمل `confirmed(name)` على مفتاح ينتهي بـ `*`، وأعط القاعدة التي تعمل على حقل إلى قائمة قواعد. |
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | يُطلق في صورة `DiwanContractsMessageEmptyException`. استدعت قاعدة `fail` برسالة فارغة، أو أُضيفت رسالة فارغة إلى حقيبة رسائل. يحمل `key` مفتاح الحقل أو الحقيبة. | أعط كل فشل رسالة. |

## استثناءات Java الأصلية { #native-java-exceptions }

تُطلق هذه الحالات استثناءً قياسيًا من Java، فلا رمز لها.

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط مطلوب يساوي null، مثل البيانات أو القواعد أو مفتاح أو قاعدة أُعطيت لـ `make`، أو اسم مفتاح أُعطي لـ `arrayKeys` أو `requiredArrayKeys` أو `inArrayKeys`، أو اسم حقل أُعطي لقاعدة وجود أو مقارنة أو حجم أو لـ `inArray`، أو حد عددي أو نمط أو نص أو مصفوفة قيم أُعطيت لقاعدة حجم أو مجموعة أو نص، أو مسار أُعطي لـ `FieldValues`، أو رسالة أُعطيت لـ `fail`. وكذلك شرط أو callback أو فحص أو سياسة أو مستمع أو قاعدة تساوي null أُعطيت لـ `onlyWhen` أو `forEach` أو `anyOf` أو `of` أو `onError` أو `ErrorPolicy.fail`، أو قائمة null يُرجعها callback الخاص بـ `forEach`. |
| `IllegalArgumentException` | أُعطيت `withMaxKeyLength` أو `withMaxLimit` قيمة أقل من 1، أو أُعطيت قاعدة وجود أو مقارنة اسم حقل فارغًا أو فيه مقطع فارغ أو قيمة لا تستطيع المقارنة بها، أو أُعطيت قاعدة حجم أو مجموعة أو نص حدًا أدنى أكبر من الأعلى، أو عددًا سالبًا، أو مقسومًا عليه يساوي صفرًا أو كبيرًا جدًا، أو لا قيمة، أو قيمة لا تستطيع المقارنة بها، أو اسم حقل فارغًا، أو نصًا فارغًا لقاعدة من قواعد `startsWith`، أو طُلب من `FieldValues` مسار فارغ أو فيه مقطع فارغ. وأيضًا: `Rules.of` باسم فارغ أو ليس حرفًا صغيرًا تليه أحرف صغيرة وأرقام وشرطات سفلية، و`anyOf` بخيار فارغ أو بخيار قائمة بلا قاعدة تفحص القيمة نفسها، و`withMaxAttempts` أقل من 1، و[قاعدة وُضعت حيث لا يجوز](../guides/holding-rules.md#where)، ومنها `distinct` داخل خيار من `anyOf`. |
| `IllegalStateException` | احتفظت قاعدة بكائن `Failures` أو `FieldValues` واستعملته بعد انتهاء استدعائه. |
| `UnsupportedOperationException` | يعدّل الكود نتيجة غير قابلة للتعديل، مثل البيانات المفحوصة أو قائمة أخطاء أو map قرأته قاعدة من `FieldValues`، أو تُستدعى `FieldAwareRule` دون عرض الحقول، أو يستدعي الكود بنفسه `validate` الخاصة بـ `anyOf` أو `onlyWhen` أو `forEach` أو `onError`، أو تعمل `distinct` أو `inArray` تحت تطبيق آخر لـ `Validator`. أو استدعى شرط `onlyWhen` أو callback الخاص بـ `forEach` `getCast` أو `hasCast`. |

الاستثناء الذي ترميه قاعدة أو شرط `sometimes` يصلك كما هو دون تغيير.
