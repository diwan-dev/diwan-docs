# رموز الأخطاء

‏تسرد هذه الصفحة كل رمز تشحنه Diwan Config. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. الرموز مرتبة بحسب ترتيب إضافتها. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md). الأصناف في `org.aristonis.diwan.config.exception`.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.config.READ_FAILED` | `ENVIRONMENT` | `source` | يُطلق في صورة `DiwanConfigReadFailedException`. تعذّرت قراءة ملف properties أو stream أو مورد في class path، أو ليس UTF-8 صالحًا، أو يحوي تسلسل `\u` معيبًا. يحمل `source` اسم الملف، أو اسم المورد كما أعطيته، أو `stream`. الفشل الأصلي هو السبب (cause)، وقد يحمل المسار الكامل للملف. | تأكد أن الملف موجود وقابل للقراءة بترميز UTF-8، أو أن المورد في class path. |
| `diwan.config.INTERPOLATION_SYNTAX` | `CONFIG` | `key` | يُطلق في صورة `DiwanConfigInterpolationSyntaxException`. مرجع `${...}` في قيمة غير مغلق أو فارغ أو متداخل أو باسم معيب. يحمل `key` مفتاح الإعداد الذي في قيمته المرجع. | أصلح المرجع في تلك القيمة. اكتب `$${` للنص الحرفي `${`. |
| `diwan.config.INTERPOLATION_VARIABLE_MISSING` | `CONFIG` | `key`, `variable` | يُطلق في صورة `DiwanConfigInterpolationVariableMissingException`. مرجع `${NAME}` بلا قيمة افتراضية يسمّي متغيرًا لا يوجد في مصدر المتغيرات. يحمل `key` مفتاح الإعداد الذي في قيمته المرجع، ويحمل `variable` اسم المتغير. | اضبط المتغير، أو اكتب قيمة افتراضية بالشكل `${NAME:-fallback}`. |
| `diwan.config.NULL_CONFIG_FILE_RESULT` | `USAGE` | `file`, `member` | يُطلق في صورة `DiwanConfigFileNullResultException`. أرجع `ConfigFile` القيمة null من `key()` أو من `values(env)`. يحمل `file` اسم صنف ملف الإعداد، ويحمل `member` القيمة `key` أو `values`. | أرجع مفتاحًا غير null و map غير null، فارغة إن لم يكن للملف قيم. |
| `diwan.config.LIMIT_OUT_OF_RANGE` | `CONFIG` | `key`, `min`, `max` | يُطلق في صورة `DiwanConfigLimitOutOfRangeException`. حد عمق المفاتيح `config.max_key_depth` المقروء عند بناء المستودع خارج النطاق من 3 إلى 1024. لا تظهر القيمة التي قُرئت في الرسالة ولا في السياق أبدًا. | اضبط `CONFIG_MAX_KEY_DEPTH`، أو القيمة في نسختك من `ConfigConfigFile`، على عدد صحيح من 3 إلى 1024. |

## رموز من حزم Diwan الأخرى { #codes-from-diwan-contracts }

‏يطلق المستودع هذه الرموز من Diwan Contracts عند بنائه أو قراءته أو الكتابة إليه. المصادر ورموز العقود الأخرى في [رموز أخطاء العقود](../../contracts/reference/error-codes.md)؛ والرموز المشحونة المثبتة لهذه الحزمة هي رموز `diwan.config` أعلاه فقط.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.contracts.CONFIG_SET_CONFLICT` | `CONFIG` | `key` | كتابة تتعارض مع الحالة المخزنة: المفتاح تحت قيمة مفردة أو null مخزن، أو هو في موضع من قائمة مخزنة ليس فهرسًا أو بعد نهاية القائمة. انظر [الأخطاء](../errors.md). | أزل القيمة المخزنة أولًا، أو اكتب في مفتاح آخر. اكتب عنصر القائمة بفهرس داخل القائمة أو بفهرس يساوي حجمها. |
| `diwan.contracts.CONFIG_UNSUPPORTED_VALUE` | `USAGE` | `key`, `type` | قيمة خارج المجموعة المقبولة، أو مفتاح تحت فهرس قائمة: القائمة لا تحمل map ولا قائمة. انظر [الأخطاء](../errors.md). | حوّل القيمة إلى نوع مدعوم، أو اكتب المفتاح خارج القائمة. |
| `diwan.contracts.CONFIG_KEYS_CLASH` | `USAGE` | `key`, `otherKey` | مفتاحان في `setAll` واحدة على مسار واحد، أو ملفا إعدادات لهما المفتاح نفسه. انظر [الأخطاء](../errors.md). | أبقِ أحد المفتاحين، أو أعطِ كل ملف مفتاحه. |
| `diwan.contracts.CONFIG_NOT_A_LIST` | `CONFIG` | `key` | وجدت `getStringList` أو `prepend` أو `push` مفتاحًا لا يحمل قائمة. وتطلقه المصادر أيضًا من `getStringList`. انظر [الأخطاء](../errors.md). | اقرأ المفتاح بدالة أخرى، أو خزّن فيه قائمة أولًا. |

‏وتطلق المصادر والمستودع أيضًا `diwan.contracts.CONFIG_KEY_MALFORMED`. وهو مسرود في [رموز أخطاء العقود](../../contracts/reference/error-codes.md).

‏وتطلق كذلك `diwan.contracts.CONFIG_KEY_TOO_DEEP` (`USAGE`) حين يكون للمفتاح أو للبادئة مقاطع أكثر من الحد. يُطلق في صورة `DiwanContractsConfigKeyTooDeepException`، ومفتاحا السياق `depth`، وهو عدد مقاطع المفتاح المرفوض، و`limit`، وهو الحد المعمول به. قصّر المفتاح، أو ارفع حد المستودع `config.max_key_depth` حتى 1024. انظر [المستودع](../guides/store.md#key-depth-limit).

## استثناءات Java الأصلية { #native-java-exceptions }

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط دالة المصنع أو المفتاح أو البادئة أو الطبقة أو اسم في map يساوي null. |
