# رموز الأخطاء

‏تسرد هذه الصفحة كل رمز تشحنه Diwan Config. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. الرموز مرتبة بحسب ترتيب إضافتها. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md). الأصناف في `org.aristonis.diwan.config.exception`.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.config.READ_FAILED` | `ENVIRONMENT` | `source` | يُطلق في صورة `DiwanConfigReadFailedException`. تعذّرت قراءة ملف properties أو stream أو مورد في class path، أو يحوي تسلسل `\u` معيبًا. يحمل `source` اسم الملف أو المورد، أو `stream`، وليس المسار الكامل أبدًا. الفشل الأصلي هو السبب (cause). | تأكد أن الملف موجود وقابل للقراءة بترميز UTF-8، أو أن المورد في class path. |
| `diwan.config.INTERPOLATION_SYNTAX` | `CONFIG` | `key` | يُطلق في صورة `DiwanConfigInterpolationSyntaxException`. مرجع `${...}` في قيمة غير مغلق أو فارغ أو متداخل أو باسم معيب. يحمل `key` مفتاح الإعداد الذي في قيمته المرجع. | أصلح المرجع في تلك القيمة. اكتب `$${` للنص الحرفي `${`. |
| `diwan.config.INTERPOLATION_VARIABLE_MISSING` | `CONFIG` | `key`, `variable` | يُطلق في صورة `DiwanConfigInterpolationVariableMissingException`. مرجع `${NAME}` بلا قيمة افتراضية يسمّي متغيرًا لا يوجد في مصدر المتغيرات. يحمل `key` مفتاح الإعداد الذي في قيمته المرجع، ويحمل `variable` اسم المتغير. | اضبط المتغير، أو اكتب قيمة افتراضية بالشكل `${NAME:-fallback}`. |
| `diwan.config.NULL_CONFIG_FILE_RESULT` | `USAGE` | `file`, `member` | يُطلق في صورة `DiwanConfigFileNullResultException`. أرجع `ConfigFile` القيمة null من `key()` أو من `values(env)`. يحمل `file` اسم صنف ملف الإعداد، ويحمل `member` القيمة `key` أو `values`. | أرجع مفتاحًا غير null و map غير null، فارغة إن لم يكن للملف قيم. |

## رموز من Diwan Contracts { #codes-from-diwan-contracts }

‏تطلق المصادر أيضًا `diwan.contracts.CONFIG_KEY_MALFORMED`. وهو مسرود في [رموز أخطاء العقود](../../contracts/reference/error-codes.md).

## استثناءات Java الأصلية { #native-java-exceptions }

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط دالة المصنع أو المفتاح أو البادئة أو الطبقة أو اسم في map يساوي null. |
