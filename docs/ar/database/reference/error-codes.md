# رموز الأخطاء

تسرد هذه الصفحة كل رمز يشحنه Diwan Database. الرمز المنشور لا يتغيّر ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. الرموز مسرودة بترتيب إضافتها. لمعرفة كيف تلتقطها وتقرؤها انظر [الأخطاء](../errors.md).

التقط `DiwanException` لكل خطأ من Diwan، ثم اقرأ `errorCode().code()` والتصنيف (kind) و`context()`. عمود DWN يعطي رمز `DWN-` الذي يقابل رمز المشغّل في `error().code()`؛ وقيمته `—` لرموز الحزمة.

## أخطاء Diwan { #diwan-errors }

كل خطأ يرفعه Diwan Database بنفسه يحمل واحدًا من هذه الرموز أو واحدًا من رموز المشغّل أدناه. خطأ الحزمة يُرمى كـ `DiwanDatabaseException` أو إحدى فئاته الفرعية؛ وفشل المشغّل يُرمى كـ `QueryException` أو `DriverException`، وكلاهما `DiwanDatabaseDriverException`.

تتوزع رموز الحزمة بحسب من يستطيع رفعها. يحمل `DiwanDatabaseErrorCode` 143 رمزًا يمكن لأي قاعدة بيانات أو وحدة رفعها. ورموز الـ migrations والـ seeding العشرون ثوابت في `MigrationErrorCode` (`org.aristonis.diwan.database.migrations`، في وحدة النواة). أما الرمز الذي لا تستطيع رفعه إلا وحدة واحدة فهو ثابت في enum عام لتلك الوحدة: `EloquentErrorCode` (Eloquent، 86 رمزًا)، و`TestingErrorCode` (الاختبار، 21)، و`AndroidErrorCode` (Android، 3)، و`SqliteErrorCode` (SQLite، 4)، و`PostgresErrorCode` (PostgreSQL، 1). نصوص الرموز كلها `diwan.database.<NAME>` أيًّا كان الـ enum الذي يحمل الثابت.

قيم الإعداد الغائبة أو المشوّهة هي رموز contracts: `diwan.contracts.CONFIG_KEY_MISSING` و`diwan.contracts.CONFIG_VALUE_INVALID` و`diwan.contracts.CONFIG_KEY_MALFORMED` (انظر رموز الأخطاء في diwan-contracts، و[أخطاء الإعدادات](../errors.md#configuration-errors)).

أخطاء كتابة JSON هي رموز contracts: `diwan.contracts.JSON_UNSUPPORTED_TYPE` و`JSON_NOT_FINITE` و`JSON_KEY_NOT_STRING` و`JSON_TOO_DEEP` و`JSON_INVALID_TEXT`، انظر [أخطاء كتابة JSON](../errors.md#json-write-errors).

| الرمز | التصنيف | مفاتيح السياق | DWN | المعنى | ماذا تفعل |
|---|---|---|---|---|---|
| `diwan.database.INVALID_CONFIG` | `CONFIG` | لا يوجد | — | يرميها `DatabaseConfigException`. إعداد يخالف قاعدة: عدد خارج المدى، أو driver فارغ، أو اتصال افتراضي غير معروف، أو url فارغ أو غير مدعوم، أو إعدادان متعارضان، أو إعداد مطلوب لأحد الـ drivers غير موجود. ترجع `key()` المفتاح الكامل حين يكون للمشكلة مفتاح. ولا تعرض الرسالة قيمة أبدًا، إلا اسم اتصال أو driver. | صحّح الإعداد الذي تسميه الرسالة. |
| `diwan.database.MULTIPLE_COLUMNS_SELECTED` | `USAGE` | لا يوجد | — | يرميها `MultipleColumnsSelectedException`. قرأت `scalar` صفًا فيه عدة أعمدة. | اختر عمودًا واحدًا. |
| `diwan.database.LISTENER_FAILED` | `USAGE` | `causeType` | — | يرميها `ListenerFailedException`. رمى مستمع (listener) استثناءً بعد نجاح الجملة. يحمل `causeType` اسم صنف فشل المستمع. لا تُلغى الجملة. | أصلح المستمع. |
| `diwan.database.MIGRATION_FAILED` | `ENVIRONMENT` | `migration`, `direction`, `phase` | — | يرميها `MigrationFailedException`. فشل migration. تقول `phase` هل فشل الـ migration أم سجلّه فقط. تبقى الـ migrations السابقة مطبّقة. | اقرأ السبب، وأصلح الـ migration، ثم شغّله مرة أخرى. |
| `diwan.database.FOREIGN_KEY_CHECK_FAILED` | `DATA` | `table`, `referencedTable`, `rowCount` | — | يرميها `ForeignKeyCheckException`. كسرت صفوف مفتاحًا أجنبيًا بعد إعادة بناء جدول. يُلغى التغيير. تذكر الرسالة الجداول والأعداد ولا تذكر قيم الصفوف. | أصلح الصفوف التي تشير إلى أب مفقود، ثم شغّل الـ migration مرة أخرى. |
| `diwan.database.FOREIGN_KEYS_OFF_REQUIRED` | `USAGE` | `table` | — | يرميها `ForeignKeysOffRequiredException`. تحتاج إعادة بناء جدول في SQLite إلى إيقاف المفاتيح الأجنبية. | اترك الـ migrator يتولى ذلك، أو استعمل `Schema.withoutForeignKeyConstraints`. |
| `diwan.database.MIGRATION_CHECKSUM_MISMATCH` | `USAGE` | `count` | — | يرميها `MigrationChecksumException`. عُدّل migration سبق تشغيله. لم يُشغَّل شيء. `count` هو عدد الـ migrations المتغيّرة. | استعد الملف وغيّر المخطط بـ migration جديد. `repairChecksums` للإصلاح فقط. |
| `diwan.database.MIGRATIONS_MISSING` | `CONFIG` | `count` | — | يرميها `MissingMigrationsException`. كان التراجع (rollback) أو إعادة الضبط (reset) سيصل إلى سجلات لا يملك الـ migrator الـ migrations الخاصة بها. `count` هو عدد الـ migrations المفقودة. | انشر الشيفرة الأحدث، أو ابنِ باستعمال `allowMissingOnRollback()`. |
| `diwan.database.MODEL_NOT_FOUND` | `DATA` | `model`, `count` | — | يرميها `ModelNotFoundException`. لم تجد `findOrFail` وأخواتها صفًا. `count` هو عدد المعرّفات المطلوبة؛ اقرأها بـ `getIds()`. | تعامل معها كسجل مفقود عادي. |
| `diwan.database.MULTIPLE_RECORDS_FOUND` | `DATA` | `count` | — | يرميها `MultipleRecordsFoundException`. طابقت `sole()` أكثر من صف. | ضيّق الاستعلام. |
| `diwan.database.RELATION_NOT_FOUND` | `USAGE` | `model`, `relation` | — | يرميها `RelationNotFoundException`. اسم علاقة ليس في الصنف. تسرد الرسالة الأسماء المعروفة. | استعمل علاقة يعرّفها النموذج. |
| `diwan.database.INVALID_RELATION` | `USAGE` | `model` | — | يرميها `InvalidRelationException`. علاقة معرّفة بطريقة لا يمكن أن تعمل. | أصلح تعريف العلاقة. |
| `diwan.database.MODEL_NOT_REGISTERED` | `USAGE` | `model` | — | يرميها `UnregisteredModelException`. تسمّي علاقة صنف نموذج لا يوجد له إدخال `ModelQuery.of(...)`. | سجّل النموذج. |
| `diwan.database.LAZY_LOADING_VIOLATION` | `USAGE` | `model`, `relation` | — | يرميها `LazyLoadingViolationException`. حُمّلت علاقة كسولًا (lazy) بينما `preventLazyLoading(true)` مفعّلة. | حمّل العلاقة مسبقًا. |
| `diwan.database.MASS_ASSIGNMENT` | `USAGE` | `model`, `attributes` | — | يرميها `MassAssignmentException`. سمّت `fill` مفاتيح لا يسمح بها النموذج. تحمل `attributes` أسماء المفاتيح ولا تحمل قيمها أبدًا. تُذكر عشرة أسماء على الأكثر، يُقصّ كل منها إلى 64 حرفًا، ثم "and N more". | اسمح بالمفاتيح في النموذج، أو لا تمرّرها. |
| `diwan.database.MORPH_NOT_MAPPED` | `CONFIG` | `model` | — | يرميها `ClassMorphViolationException`. التقت علاقة متعددة الأشكال (polymorphic) بصنف بلا اسم مستعار (alias)، أو بنوع مخزّن لا يطابق أي اسم، بينما خريطة الـ morph مطلوبة. | أضف الصنف إلى خريطة الـ morph. |
| `diwan.database.JSON_DECODE_FAILED` | `DATA` | لا يوجد | — | يرميها `JsonException`، وهو للقراءة فقط. تعذّرت قراءة نص JSON، ومنه رقم حرفي أطول من 10,000 محرف. | تعامل مع النص المخزّن أو المستلَم كبيانات تالفة. |
| `diwan.database.CAST_FAILED` | `USAGE` | `key`, `cast` | — | يرميها `InvalidCastException`. تعذّر تطبيق cast بسبب مدخل المستدعي. يسمّي `key` و`cast` السمة والـ cast. وحين يتعذّر على cast من نوع JSON كتابة القيمة يكون السبب (cause) خطأ JSON من contracts. | غيّر القيمة التي تضبطها. |
| `diwan.database.CAST_DATA_UNREADABLE` | `DATA` | `key`, `cast` | — | يرميها `InvalidCastException`. تعذّرت قراءة بيانات مخزّنة بواسطة الـ cast الخاص بها. | أصلح القيمة المخزّنة. |
| `diwan.database.UNEXPECTED_DRIVER_RESULT` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. أعاد المشغّل نتيجة لا يستطيع Diwan استعمالها (شكل أو نوع خاطئ). | أبلغ عنها، وتحقق من المشغّل وإصدار قاعدة البيانات. |
| `diwan.database.INVALID_COLUMN_LIST` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قائمة أعمدة فارغة، أو فيها اسم فارغ أو null، أو تكرر اسمًا. | صحّح القائمة. |
| `diwan.database.INVALID_DECIMAL_SCALE` | `USAGE` | `scale` | — | يرميها `DiwanDatabaseException`. مقياس (scale) عشري سالب. | مرّر 0 أو أكثر. |
| `diwan.database.INVALID_WHERE_OPERATOR` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عامل (operator) مجهول أو لا تدعمه قاعدة البيانات، أو غير صالح لصيغة القيمة أو قيمة الصف أو الوجود. | استعمل عاملًا صالحًا. |
| `diwan.database.WHERE_VALUE_NOT_SCALAR` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مُرّرت قائمة أو استعلام فرعي حيث تلزم قيمة واحدة. | استعمل whereIn أو دالة الاستعلام الفرعي. |
| `diwan.database.INVALID_DATE_PART` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيمة اليوم أو الشهر ليست عددًا صحيحًا. | مرّر عددًا صحيحًا. |
| `diwan.database.INVALID_BETWEEN_VALUES` | `USAGE` | `count` | — | يرميها `DiwanDatabaseException`. لم تأخذ جملة between قيمتين بالضبط. | مرّر قيمتين. |
| `diwan.database.INVALID_CHUNK_SIZE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. حجم الدفعة (chunk) أقل من 1. | مرّر 1 أو أكثر. |
| `diwan.database.ORDER_BY_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تحتاج العملية إلى order by. | أضف orderBy. |
| `diwan.database.KEY_COLUMN_MISSING` | `USAGE` | `column` | — | يرميها `DiwanDatabaseException`. عمود المفتاح غير موجود في نتيجة chunk أو صفحة keyset. | اختر عمود المفتاح. |
| `diwan.database.UNSUPPORTED_CURSOR_VALUE` | `USAGE` | `type` | — | يرميها `DiwanDatabaseException`. لا يستطيع المؤشر (cursor) حمل قيمة من هذا النوع. | رتّب بعمود من نوع مدعوم. |
| `diwan.database.INVALID_CURSOR_TOKEN` | `DATA` | لا يوجد | — | يرميها `DiwanDatabaseException`. نص رمز المؤشر لا يمكن فك ترميزه. | ارفض الرمز واطلب من العميل صفحة جديدة. |
| `diwan.database.UTF8_UNAVAILABLE` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. الـ JVM لا تدعم UTF-8. | أصلح بيئة التشغيل. |
| `diwan.database.ROW_LOCK_IN_UNION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. union أو جزء منه يحمل قفل صفوف. | أزل القفل. |
| `diwan.database.INVALID_WHERE_GROUP_INDEX` | `USAGE` | `count` | — | يرميها `DiwanDatabaseException`. فهرس مجموعة where خارج قائمة where. | استعمل فهرسًا ضمن النطاق. |
| `diwan.database.WRITE_TABLE_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بدأت عملية كتابة على استعلام بلا اسم جدول. | استدعِ table(...) أولًا. |
| `diwan.database.UNSUPPORTED_COLUMN_TYPE` | `USAGE` | `type` | — | يرميها `DiwanDatabaseException`. العمود ليس String ولا Expression. | مرّر String أو Expression. |
| `diwan.database.CURSOR_ORDER_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ترقيم الصفحات بالمؤشر يحتاج ترتيبًا بعمود. | أضف ترتيبًا. |
| `diwan.database.CURSOR_ORDER_MISMATCH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. صُنع المؤشر لأعمدة ترتيب أخرى. | استعمل مؤشرًا من الاستعلام نفسه. |
| `diwan.database.EMPTY_CURSOR` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بُني مؤشر بلا أي معامل. | أعطه معاملًا. |
| `diwan.database.CURSOR_PARAMETER_NOT_FOUND` | `USAGE` | `parameter` | — | يرميها `DiwanDatabaseException`. لا يملك المؤشر معاملًا بهذا الاسم. | اطلب معاملًا يحمله. |
| `diwan.database.TABLE_PREFIX_MISMATCH` | `CONFIG` | لا يوجد | — | يرميها `DiwanDatabaseException`. يستعمل الـ grammar والاتصال بادئتي جداول مختلفتين. | وحّدهما. |
| `diwan.database.INVALID_TABLE_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم الجدول null أو فارغ. | مرّر اسمًا. |
| `diwan.database.DRIVER_MISMATCH` | `CONFIG` | `expected`, `actual` | — | يرميها `DiwanDatabaseException`. قاعدة بيانات الاتصال تختلف عن التي يكتب لها الـ grammar أو المخطط (schema) أوامر SQL. | استعمل اتصالًا و grammar متطابقين. |
| `diwan.database.AGGREGATE_NOT_COMPILED` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. لم يُنتج الـ grammar أي تجميع (aggregate) لاستعلام تجميعي. | أبلغ عنها. |
| `diwan.database.INSERT_NOT_COMPILED` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. لم تُترجم جملة إدراج صف واحد. | أبلغ عنها. |
| `diwan.database.UNKNOWN_CLAUSE_TYPE` | `INTERNAL` | `type` | — | يرميها `DiwanDatabaseException`. صادف الـ grammar نوع having أو order أو where لا يملك له حالة. | أبلغ عنها. |
| `diwan.database.INVALID_INSERT_ROWS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. صفوف الإدراج غير متسقة (صف فارغ بينها، أو أعمدة مختلفة). | أعطِ صفوفًا بالأعمدة نفسها. |
| `diwan.database.EMPTY_UPDATE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تحديث بلا أي عمود. | أعطِ عمودًا. |
| `diwan.database.NUL_IN_STRING` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نص يحتوي NUL لا يمكن كتابته كقيمة SQL حرفية. | أزل NUL أو مرّره كقيمة مربوطة (binding). |
| `diwan.database.EMPTY_RAW_SQL` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعبير خام أو استعلام فرعي خام بلا SQL. | أعطِ SQL. |
| `diwan.database.INVALID_PAGE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. رقم الصفحة أو عدد الصفوف في الصفحة أقل من 1. | مرّر 1 أو أكثر. |
| `diwan.database.INVALID_ORDER_DIRECTION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اتجاه الترتيب ليس asc ولا desc. | استعمل asc أو desc. |
| `diwan.database.INVALID_ALIAS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الاسم المستعار ليس بصيغة "name as alias". | صحّح الاسم المستعار. |
| `diwan.database.INVALID_INCREMENT_AMOUNT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مقدار الزيادة ليس عددًا قياسيًا منتهيًا. | مرّر Number منتهيًا. |
| `diwan.database.NOT_AN_INTEGER` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيمة where يجب أن تكون عددًا صحيحًا وليست كذلك. | مرّر عددًا صحيحًا. |
| `diwan.database.ROW_VALUE_COUNT_MISMATCH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عدد أعمدة قيمة الصف وعدد قيمها مختلفان. | طابق بينهما. |
| `diwan.database.INVALID_UPSERT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. upsert بلا عمود فريد أو بصف بلا أعمدة. | أعطِ ما ينقصه. |
| `diwan.database.SEARCH_VALUE_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيمة البحث null. | مرّر قيمة. |
| `diwan.database.INVALID_SCHEMA_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم جدول أو عمود أو فهرس أو collation أو check أو قاعدة بيانات فارغ أو فيه محارف غير مسموحة. | مرّر اسمًا صالحًا. |
| `diwan.database.INVALID_COLUMN_DEFINITION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عمود بوسيط نوع خاطئ أو بمزيج معدِّلات غير صالح. | صحّح التعريف. |
| `diwan.database.INVALID_INDEX_DEFINITION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. فهرس باسم أو أعمدة أو تعبير أو شرط غير صالح. | صحّح التعريف. |
| `diwan.database.INVALID_FOREIGN_KEY_DEFINITION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مفتاح أجنبي معرَّف ناقصًا أو بتناقض. | صحّح التعريف. |
| `diwan.database.INVALID_CHECK_DEFINITION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيد check بقاعدة أو قيم غير صالحة. | صحّح التعريف. |
| `diwan.database.INVALID_BLUEPRINT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الـ blueprint غير صالح في مجمله (بلا عمود، أو عمود مكرر، أو استدعاء خاص بالإنشاء فقط أو بالتعديل فقط في غير موضعه). | صحّح الـ blueprint. |
| `diwan.database.DEFINITION_FROZEN` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عُدِّل عمود أو فهرس أو مفتاح أجنبي أو blueprint بعد أن استُعمل. | أنهِ التعريف أولًا. |
| `diwan.database.COLUMN_IN_USE` | `USAGE` | `column` | — | يرميها `DiwanDatabaseException`. لا يمكن حذف العمود أو تغييره لأن مفتاحًا أو فهرسًا أو مفتاحًا أجنبيًا يستعمله. | احذف المستعمِل أولًا. |
| `diwan.database.FOREIGN_KEYS_TOGGLE_IN_TRANSACTION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. أُوقف فرض المفاتيح الأجنبية داخل transaction. | بدّله خارج الـ transaction. |
| `diwan.database.INTERNAL_SCHEMA_COMMAND` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. وصل أمر مخطط (schema) مشوّه إلى الـ grammar. | أبلغ عنها. |
| `diwan.database.MISSING_DIGEST_ALGORITHM` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا تملك بيئة التشغيل SHA-256. | استعمل JRE قياسيًا. |
| `diwan.database.CHECKSUMS_UNSUPPORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يحتفظ المستودع (repository) بـ checksums. | استعمل مستودعًا يحتفظ بها. |
| `diwan.database.INVALID_LOCK_WAIT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مدة انتظار القفل خارج النطاق. | مرّر مدة صالحة. |
| `diwan.database.MIGRATION_LOCK_ALREADY_HELD` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. كائن القفل هذا ممسوك أصلًا. | حرّره قبل أن تحصل عليه مرة أخرى. |
| `diwan.database.MIGRATION_LOCK_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعذّر أخذ ملف القفل. | تحقق من المكان والأذونات. |
| `diwan.database.MIGRATION_LOCK_INTERRUPTED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. قُطع انتظار القفل (يبقى علَم المقاطعة مضبوطًا). | أعد المحاولة. |
| `diwan.database.MIGRATION_LOCK_RELEASE_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعذّر تحرير ملف القفل. | افحص ملف القفل. |
| `diwan.database.MIGRATION_LOCK_TIMEOUT` | `TRANSIENT` | `waitMillis` | — | يرميها `DiwanDatabaseException`. أمسكت عملية أخرى القفل أطول من مدة الانتظار. | أعد المحاولة لاحقًا. |
| `diwan.database.MIGRATION_LOCK_LOST` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. لم تعد الجلسة تمسك القفل الاستشاري (advisory lock) عند التحرير (انتهت الجلسة أو أعاد الـ pool تدويرها). | افحص إعدادات الـ pool والجلسة. |
| `diwan.database.MIGRATION_LOCK_POOL_HINT` | `CONFIG` | لا يوجد | — | يرميها `DiwanDatabaseException`. تلميح يُرفق كاستثناء مكبوت (suppressed): قد يُسقط الـ pool جلسة القفل. | اضبط الـ pool. |
| `diwan.database.FRESH_REFUSED_WITH_GROUP` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُدعيت fresh() على migrator مجمَّع. | استعمل migrator غير مجمَّع. |
| `diwan.database.INVALID_STEPS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. خطوات التراجع (rollback) أقل من 1. | مرّر 1 أو أكثر. |
| `diwan.database.MIGRATION_IN_TRANSACTION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بدأت الـ migrations داخل transaction مفتوحة. | أغلقها أولًا. |
| `diwan.database.DUPLICATE_CONNECTION_NAME` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. أُضيف اتصال مرتين إلى الـ migrator. | أضفه مرة واحدة. |
| `diwan.database.DUPLICATE_MIGRATION_NAME` | `USAGE` | `migration` | — | يرميها `DiwanDatabaseException`. لـ migrationين الاسم نفسه. | غيّر اسم أحدهما. |
| `diwan.database.UNKNOWN_MIGRATION_CONNECTION` | `USAGE` | `migration`, `connection` | — | يرميها `DiwanDatabaseException`. يسمّي migration اتصالًا لا يملكه الـ migrator. | أضف الاتصال. |
| `diwan.database.INVALID_BATCH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. رقم الدفعة (batch) أقل من 1. | مرّر 1 أو أكثر. |
| `diwan.database.MIGRATION_ALREADY_RECORDED` | `DATA` | `migration` | — | يرميها `DiwanDatabaseException`. الاسم مسجَّل أصلًا في مجموعة أخرى. | اجعل الأسماء فريدة عبر المجموعات. |
| `diwan.database.MIGRATIONS_TABLE_OUTDATED` | `CONFIG` | `table`, `column` | — | يرميها `DiwanDatabaseException`. ينقص جدول الـ migrations عمود مطلوب. | أضف العمود. |
| `diwan.database.MIGRATIONS_TABLE_UNREADABLE` | `DATA` | `table` | — | يرميها `DiwanDatabaseException`. يحمل جدول الـ migrations اسم migration فارغًا. | أصلح الجدول. |
| `diwan.database.INVALID_MIGRATION_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم migration فارغ أو طويل جدًا أو فيه محارف تحكم. | صحّح الاسم. |
| `diwan.database.INVALID_MIGRATIONS_TABLE_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم جدول الـ migrations يخالف النمط. | صحّح الاسم. |
| `diwan.database.INVALID_MIGRATION_GROUP_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم المجموعة يخالف النمط. | صحّح الاسم. |
| `diwan.database.INVALID_MIGRATION_CHECKSUM` | `USAGE` | `migration` | — | يرميها `DiwanDatabaseException`. أعلن migration عن checksum غير صالح. | صحّح الإعلان. |
| `diwan.database.UNSUPPORTED_BY_DRIVER` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يستطيع المشغّل أو الـ grammar أو الاتصال تنفيذ العملية المطلوبة (cursor، انتظار القفل، العزل أو القراءة فقط، مسار JSON، upsert، truncate cascade، change()، ...). | تخلَّ عن الميزة أو استعمل مشغّلًا يدعمها. |
| `diwan.database.UNSUPPORTED_SERVER_VERSION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. إصدار الخادم قديم جدًا (أو غير مقروء) للميزة المطلوبة. | حدّث الخادم أو تجنّب الميزة. |
| `diwan.database.JOINED_TRANSACTION_UNSUPPORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الـ transactions المنضمة موجودة على الاتصال الجذر فقط. | استدعها على الاتصال الجذر. |
| `diwan.database.UNSUPPORTED_IN_PRETEND_MODE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. طُلب cursor في وضع pretend. | تجنّب الـ cursors أثناء pretend. |
| `diwan.database.TRANSACTION_API_NOT_AVAILABLE_IN_SESSION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُدعيت beginTransaction على اتصال جلسة. | استعمل transaction(callback). |
| `diwan.database.TRANSACTION_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. يحتاج الاستدعاء إلى transaction مفتوحة (قفل صفوف، انتظار قفل، savepoint، إنهاء). | افتح واحدة أولًا. |
| `diwan.database.CURSOR_ALREADY_ITERATED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تكرّر المرور على cursor ذي مرور واحد مرتين. | افتح cursor جديدًا. |
| `diwan.database.CURSOR_CLOSED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعمل cursor بعد إغلاقه. | لا تستعمله بعد الإغلاق. |
| `diwan.database.CURSOR_ALREADY_OPEN` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نُفّذت جملة ثانية بينما cursor مفتوح. | أغلق الـ cursor أولًا. |
| `diwan.database.CURSOR_WRONG_THREAD` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعمل cursor على Android في غير الخيط (thread) الذي يملكه. | استعمله على الخيط الذي فتحه. |
| `diwan.database.CALLBACK_CONNECTION_ENDED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعمل اتصال أو نطاق أو جلسة أو مسجِّل بعد انتهاء الـ callback الخاص به. | لا تحتفظ بالمقبض بعد انتهاء الـ callback. |
| `diwan.database.NULL_BINDINGS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قائمة الـ bindings أو مصفوفتها null. | مرّر قائمة. |
| `diwan.database.UNSUPPORTED_BINDING_TYPE` | `USAGE` | `bindingType` | — | يرميها `DiwanDatabaseException`. قيمة ربط (binding) من نوع لا يستطيع المشغّل ربطه. | حوّل القيمة. |
| `diwan.database.TRANSACTION_SETTINGS_NOT_OUTERMOST` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ضُبط انتظار القفل أو العزل أو القراءة فقط على transaction متداخلة. | اضبطه على الخارجية. |
| `diwan.database.EXTERNAL_TRANSACTION_SETTINGS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تغيّرت الإعدادات في transaction لم يبدأها Diwan. | ابدأها عبر Diwan. |
| `diwan.database.COLUMN_NOT_IN_ROW` | `USAGE` | `column` | — | يرميها `DiwanDatabaseException`. العمود المطلوب غير موجود في الصف. | صحّح الاسم. |
| `diwan.database.ROW_VALUE_TYPE_MISMATCH` | `USAGE` | `column`, `actualType`, `expectedType` | — | يرميها `DiwanDatabaseException`. قيمة الصف ليست من النوع المطلوب. | اطلب النوع الصحيح. |
| `diwan.database.CONCURRENCY_CAUSE_MISSING` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. فشل تزامن بلا سبب من المشغّل. | أبلغ عنها. |
| `diwan.database.TRANSACTION_ABORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نُفّذت جملة بعد أن أجهضت جملة فاشلة الـ transaction. | تراجع (roll back) أولًا. |
| `diwan.database.TRANSACTION_ROLLBACK_ONLY` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا تستطيع الـ transaction إلا التراجع. | دع الفشل يصل إلى الأخيرة الخارجية. |
| `diwan.database.AFTER_COMMIT_IN_EXTERNAL_TRANSACTION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعمل afterCommit في transaction يملكها طرف خارجي. | ابدأها عبر Diwan. |
| `diwan.database.INNER_SCOPE_STILL_OPEN` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بُدئ نطاق (scope) بينما نطاق داخلي مفتوح. | أنهِ الداخلي أولًا. |
| `diwan.database.ROOT_CONNECTION_IN_TRANSACTION` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. استُعمل الاتصال الجذر داخل معاملة له لا يرتبط بها الخيط، في [الوضع الصارم](../connections.md#strict-transactions). | استعمل اتصال الـ callback أو النطاق. |
| `diwan.database.TRANSACTION_ALREADY_BOUND` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. لدى الخيط transaction مرتبطة أصلًا. | أنهِها أولًا. |
| `diwan.database.EXTERNAL_TRANSACTION_ACTIVE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الجلسة داخل transaction لا يملكها Diwan. | أنهِها. |
| `diwan.database.EXTERNAL_TRANSACTION_NOT_ENDED` | `USAGE` | `attempts` | — | يرميها `DiwanDatabaseException`. ترك SQL خام transaction لم تنتهِ ضمن الحد المسموح. | أصلح الـ SQL الخام. |
| `diwan.database.TRANSACTION_WRONG_THREAD` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. أُنهيت transaction في غير الخيط الذي يملكها. | استعمل الخيط المالك. |
| `diwan.database.SESSION_CLOSED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعملت جلسة بعد إغلاقها. | افتح جلسة جديدة. |
| `diwan.database.INVALID_SAVEPOINT_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم savepoint لا يطابق الصيغة. | اختر اسمًا صالحًا. |
| `diwan.database.SAVEPOINT_ALREADY_EXISTS` | `USAGE` | `savepoint` | — | يرميها `DiwanDatabaseException`. اسم savepoint مستعمل أصلًا. | استعمل اسمًا آخر. |
| `diwan.database.SAVEPOINT_NOT_FOUND` | `USAGE` | `savepoint` | — | يرميها `DiwanDatabaseException`. لا يوجد savepoint بهذا الاسم. | استعمل اسمًا موجودًا. |
| `diwan.database.UNHANDLED_ISOLATION_LEVEL` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. مستوى عزل بلا تعيين. | أبلغ عنها. |
| `diwan.database.UNEXPECTED_CHECKED_FAILURE` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. وصل استثناء من النوع المفحوص (checked) إلى نهاية transaction. | أبلغ عنها. |
| `diwan.database.UNKNOWN_CONNECTION` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. اسم الاتصال غير مُعدّ أو غير مسجَّل. | صحّح الاسم أو سجّله. |
| `diwan.database.INVALID_CONNECTION_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم اتصال فارغ. | أعطِ اسمًا. |
| `diwan.database.INVALID_TRANSACTION_LEVEL` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مستوى transaction في حدث خارج النطاق. | مرّر مستوى صالحًا. |
| `diwan.database.INVALID_DURATION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مدة حدث سالبة. | مرّر 0 أو أكثر. |
| `diwan.database.INVALID_QUERY_LOG_LIMIT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. حد سجل الاستعلامات أقل من 1. | مرّر 1 أو أكثر. |
| `diwan.database.UNHANDLED_TRANSACTION_PHASE` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. صادف switch مرحلة transaction غير معروفة. | أبلغ عنها. |
| `diwan.database.DRIVER_SOURCE_ALREADY_SET` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ضُبط مصدر المشغّل في الـ builder مرتين. | اضبطه مرة واحدة. |
| `diwan.database.INVALID_TABLE_PREFIX` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بادئة الجداول فيها محارف غير مسموحة. | استعمل حروفًا وأرقامًا وشرطة سفلية. |
| `diwan.database.CONNECTION_NAME_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الـ builder بلا اسم. | اضبط اسمًا. |
| `diwan.database.DRIVER_SOURCE_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الـ builder بلا مصدر مشغّل. | اضبط واحدًا. |
| `diwan.database.INVALID_ATTEMPTS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عدد المحاولات خارج النطاق. | مرّر أعدادًا صالحة. |
| `diwan.database.SEEDER_CYCLE` | `USAGE` | `seeder` | — | يرميها `DiwanDatabaseException`. تستدعي الـ seeders بعضها في حلقة دائرية. | أزل الحلقة. |
| `diwan.database.INSTANT_NOT_REPRESENTABLE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يمكن تخزين لحظة (instant) بدقة الميكروثانية. | اقتطعها أو تحقق من نطاقها. |
| `diwan.database.INSTANT_DATA_UNREADABLE` | `DATA` | لا يوجد | — | يرميها `DiwanDatabaseException`. القيمة المخزّنة ليست لحظة (instant). | أصلح البيانات المخزّنة. |
| `diwan.database.NON_FINITE_BINDING` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. رُبط NaN أو ما لا نهاية. | اربط قيمة منتهية. |
| `diwan.database.DATE_NOT_REPRESENTABLE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تاريخ خارج السنوات 0000-9999. | استعمل تاريخًا ضمن النطاق. |
| `diwan.database.NO_CONNECTOR_REGISTERED` | `CONFIG` | `connection` | — | يرميها `DiwanDatabaseException`. لا يوجد connector مسجَّل لمشغّل الاتصال. | سجّل واحدًا. |
| `diwan.database.MANAGER_CLOSED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعمل الـ manager بعد إغلاقه. | أنشئ واحدًا جديدًا. |
| `diwan.database.DRIVER_ALREADY_REGISTERED` | `USAGE` | `driver` | — | يرميها `DiwanDatabaseException`. سُجّل مشغّل مرتين. | سجّله مرة واحدة. |
| `diwan.database.DATA_SOURCE_ALREADY_REGISTERED` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. سُجّل مصدر بيانات (data source) مرتين. | سجّله مرة واحدة. |
| `diwan.database.CONNECTION_REQUESTED_WHILE_BUILDING` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. طلب مستمع (listener) الاتصال أثناء بنائه. | استعمل اتصال الحدث. |
| `diwan.database.DATA_SOURCE_SUPPLIER_RETURNED_NULL` | `CONFIG` | `connection` | — | يرميها `DiwanDatabaseException`. أعاد مزوّد مصدر البيانات null. | أصلح المزوّد. |
| `diwan.database.DATA_SOURCE_CLOSE_FAILED` | `ENVIRONMENT` | `connection` | — | يرميها `DiwanDatabaseException`. فشل إغلاق مصدر البيانات. | افحص السبب. |
| `diwan.database.SEARCH_PATH_EMPTY` | `CONFIG` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يسمّي search_path أي مخطط (schema) موجود. | أنشئ المخطط أو صحّح المسار. |
| `diwan.database.INSERT_RETURNING_MISSING` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. إدراج مع RETURNING لم يُعد صفًا أو عمود مفتاح (يحدث أيضًا حين يكتفي الاتصال بالمحاكاة). | أبلغ عنها، أو لا تستعمل pretend في هذا الاستدعاء. |
| `diwan.database.IN_MEMORY_DATABASE_HAS_NO_FILE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. طُلبت عملية ملفات على قاعدة بيانات في الذاكرة. | استعمل قاعدة بيانات ملفية. |
| `diwan.database.TEMPLATE_FILE_NOT_FOUND` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ملف قاعدة بيانات القالب (template) غير موجود. | وجّه إلى ملف موجود. |
| `diwan.database.INVALID_FILE_PATH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. النص ليس مسار ملف صالحًا. | صحّح المسار. |
| `diwan.database.FOREIGN_KEYS_RESTORE_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعذّرت إعادة تشغيل فرض المفاتيح الأجنبية؛ أُهمل الاتصال. | أعد الفتح وافحص قاعدة البيانات. |
| `diwan.database.AUTO_INCREMENT_PRIMARY_KEY_CONFLICT` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. عمود auto-increment هو المفتاح الأساسي أصلًا. | احذف المفتاح الزائد. |
| `diwan.database.RAW_COLUMN_WITHOUT_DEFINITION` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. عمود RAW بلا SQL. | أبلغ عنها. |
| `diwan.database.UNSUPPORTED_SCHEMA_CHANGE` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. لا تستطيع إعادة بناء جدول SQLite حمل هذا الجزء من الجدول أو إعادة كتابته (جدول مؤقت، عمود خام، فهرس تعبير، حذف مفتاح أجنبي بلا اسم، عمود مذكور في check أو فهرس أو مفتاح أجنبي). ومنه عبارة `on conflict` أو `deferrable initially deferred`. | احذف ذلك الجزء أو غيّره أولًا. |
| `diwan.database.TABLE_NOT_FOUND` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. الجدول المراد تغييره غير موجود (غالبًا في تشغيل pretend). | أنشئه أولًا. |
| `diwan.database.COLUMN_ALREADY_EXISTS` | `USAGE` | `table`, `column` | — | يرميها `DiwanDatabaseException`. اسم العمود مأخوذ. | اختر اسمًا آخر. |
| `diwan.database.COLUMN_NOT_FOUND` | `USAGE` | `table`, `column` | — | يرميها `DiwanDatabaseException`. العمود غير موجود. | صحّح الاسم. |
| `diwan.database.AUTO_INCREMENT_COLUMN_LOCKED` | `USAGE` | `table`, `column` | — | يرميها `DiwanDatabaseException`. لا يمكن تغيير عمود auto-increment. | لا تغيّره. |
| `diwan.database.CHECK_ALREADY_EXISTS` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. اسم الـ check مستعمل. | اختر اسمًا آخر. |
| `diwan.database.CHECK_NOT_FOUND` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. لا يوجد check بهذا الاسم. | صحّح الاسم. |
| `diwan.database.PRIMARY_KEY_ALREADY_EXISTS` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. للجدول مفتاح أساسي أصلًا. | احذفه أولًا. |
| `diwan.database.PRIMARY_KEY_NOT_FOUND` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. لا مفتاح أساسي للجدول. | لا تحذفه. |
| `diwan.database.FOREIGN_KEY_NOT_FOUND` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. لا مفتاح أجنبي على هذه الأعمدة. | صحّح الأعمدة. |
| `diwan.database.INDEX_NOT_FOUND` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. لا يوجد فهرس بهذا الاسم. | صحّح الاسم. |
| `diwan.database.MALFORMED_TABLE_DEFINITION` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. SQL الجدول المخزّن بشكل لا يستطيع المحلّل قراءته. | أبلغ عنها. |
| `diwan.database.INVALID_TIMEOUT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مهلة سالبة. | مرّر 0 أو أكثر. |
| `diwan.database.OPTION_NOT_APPLICABLE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. خيار اختبار لا يناسب وضع التحديث (refresh) أو المشغّل المختار. | أزله أو غيّر الوضع. |
| `diwan.database.PARALLEL_RUN_UNSUPPORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يستطيع الوضع أو الخيار تشغيل الاختبارات بالتوازي. | غيّر الوضع. |
| `diwan.database.MIGRATION_LIST_CONFLICT` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. رُحِّل اتصال بقائمة migrations مختلفة. | قائمة واحدة لكل قاعدة بيانات. |
| `diwan.database.TEMPLATE_OPTIONS_CONFLICT` | `USAGE` | `template` | — | يرميها `DiwanDatabaseException`. أُعدّ قالب (template) بخيارات أخرى. | مجموعة خيارات واحدة لكل قاعدة بيانات. |
| `diwan.database.TEMPLATE_DIRECTORY_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. وضع القالب على SQLite في الذاكرة يحتاج مجلدًا. | أعطِ directory(Path). |
| `diwan.database.TEMPLATE_DRIVER_UNSUPPORTED` | `USAGE` | `driver` | — | يرميها `DiwanDatabaseException`. وضع القالب لا يدعم هذا المشغّل. | استعمل وضعًا آخر. |
| `diwan.database.TEMPLATE_PROVIDER_CONFLICT` | `CONFIG` | `driver`، `providers` | — | يرميها `DiwanDatabaseException`. محرّكا قوالب (template) يدّعيان قاعدة البيانات نفسها. | أبقِ محرّكًا واحدًا على class path. |
| `diwan.database.TEMPLATE_PROVIDER_FAILED` | `CONFIG` | `provider` | — | يرميها `DiwanDatabaseException`. تعذّر تحميل محرّك قوالب (template). | أصلح وحدة المحرّك على class path. |
| `diwan.database.INVALID_COPY_NUMBER` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. رقم نسخة سالب. | مرّر 0 أو أكثر. |
| `diwan.database.INVALID_RUN_ID` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. معرّف التشغيل بشكل خاطئ. | استعمل الشكل الثابت. |
| `diwan.database.UNSAFE_DATABASE_NAME` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم قاعدة بيانات مولَّد فشل في فحص الأمان. | أبلغ عنها. |
| `diwan.database.PER_DATABASE_RETURNED_NULL` | `USAGE` | `database` | — | يرميها `DiwanDatabaseException`. أعادت perDatabase قيمة null. | أعد manager. |
| `diwan.database.PER_DATABASE_WRONG_PATH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. فتحت perDatabase قاعدة بيانات أو ملفًا غير المعطى لها. لا يُحذف شيء. | افتح قاعدة البيانات أو المسار الممرَّر. |
| `diwan.database.COPY_OUTSIDE_TEMPLATE_DIRECTORY` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نسخة ليست في مجلد القالب. | مرّر نسخة منه. |
| `diwan.database.TEMPLATE_FILE_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. فشلت خطوة على ملف أو مجلد القالب في القرص. | تحقق من القرص والأذونات. |
| `diwan.database.TEMPLATE_LOCK_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعذّر إمساك ملف قفل التشغيل أو تحريره. | تحقق من القرص والأذونات. |
| `diwan.database.ROLE_CANNOT_CREATE_DATABASE` | `CONFIG` | لا يوجد | — | يرميها `DiwanDatabaseException`. دور PostgreSQL لا يملك CREATEDB. | امنحه CREATEDB. |
| `diwan.database.TEMPLATE_IN_USE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. جلسة مفتوحة على قاعدة بيانات القالب. | أغلق الجلسات عليها. |
| `diwan.database.WAIT_INTERRUPTED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. قُطع الخيط أثناء انتظار قاعدة بيانات (أُعيد العلَم). | أعد المحاولة. |
| `diwan.database.EMPTY_COMPARISON_VALUES` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لم يحصل التأكيد (assertion) على قيم للمقارنة. | مرّر قيمًا. |
| `diwan.database.TEST_MANAGER_NOT_OPENED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لم يُفتح manager على النسخة. | افتح واحدًا أولًا. |
| `diwan.database.INVALID_COMPOSITE_KEY` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. CompositeKey بلا قيمة أو بقيمة null. | مرّر قيمًا غير null. |
| `diwan.database.MODEL_HAS_COMPOSITE_KEY` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. استُعملت واجهة المفتاح الواحد على نموذج بمفتاح مركّب. | استعمل واجهة المفتاح المركّب. |
| `diwan.database.RELATION_USES_COMPOSITE_KEY` | `USAGE` | `model`, `relation` | — | يرميها `DiwanDatabaseException`. استُعملت ميزة تحتاج عمود مفتاح واحدًا على علاقة متعددة الأعمدة. | استعمل علاقة بعمود واحد. |
| `diwan.database.COMPOSITE_KEY_VALUE_MISSING` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. عمود مفتاح بلا قيمة عند الإدراج أو قراءة المفتاح. | اضبط كل أعمدة المفتاح. |
| `diwan.database.KEY_SHAPE_MISMATCH` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. المفتاح الممرَّر بشكل لا يناسب النموذج. | مرّر مفتاحًا مطابقًا. |
| `diwan.database.INVALID_KEY_DECLARATION` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. أعمدة مفتاح النموذج معلنة بشكل خاطئ. | صحّح الإعلان. |
| `diwan.database.QUERY_BINDING_LIMIT_EXCEEDED` | `DATA` | لا يوجد | — | يرميها `DiwanDatabaseException`. استعلام مفاتيح أو قيد سيتجاوز حد الـ bindings لكل استعلام. | استعمل مفاتيح أقل أو قيدًا أبسط. |
| `diwan.database.LIMIT_SPANS_QUERIES` | `USAGE` | `count` | — | يرميها `DiwanDatabaseException`. لا يمكن تطبيق limit/offset لأن المفاتيح تحتاج عدة استعلامات. | احذفه أو استعمل مفاتيح أقل. |
| `diwan.database.SINGLE_KEY_REQUIRED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تلقّت find أو findSole أكثر من مفتاح. | مرّر مفتاحًا واحدًا. |
| `diwan.database.MODEL_FACTORY_MISMATCH` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. المُنشئ الممرَّر إلى ModelQuery.of أعاد null أو نوعًا خاطئًا. | صحّح المزوّد (supplier). |
| `diwan.database.SOFT_DELETES_NOT_ENABLED` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. استُعملت عملية حذف ناعم على نموذج لا يحذف حذفًا ناعمًا. | فعّل softDeletes أو احذف الاستدعاء. |
| `diwan.database.INVALID_SOFT_DELETE_COLUMN` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. عمود deleted-at null أو فارغ. | صحّح الاسم. |
| `diwan.database.INVALID_GLOBAL_SCOPE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نطاق عام (global scope) باسم فارغ أو غير ثابت، أو غيّر أكثر من الجمل (clauses). | سمِّه ولا تضف إلا جملًا. |
| `diwan.database.INVARIANT_BROKEN` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. حالة وصول أو حدث داخلية لم يتوقعها Diwan. | أبلغ عنها. |
| `diwan.database.UNIQUE_ID_NOT_ENABLED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. طُلب معرّف فريد من نموذج لا يولّد أي معرّف. | فعّل UUID/ULID. |
| `diwan.database.NO_PRIMARY_KEY` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. تحتاج العملية إلى مفتاح أساسي لا يملكه النموذج. | أعلن واحدًا. |
| `diwan.database.EMPTY_INSERT` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. أُدرج نموذج بلا سمات (attributes) وبلا مفتاح. | اضبط سمة. |
| `diwan.database.MODEL_NOT_PERSISTED` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. تحتاج العملية إلى نموذج محفوظ. | احفظه أولًا. |
| `diwan.database.NO_CONNECTION_FOR_MODEL` | `CONFIG` | `model` | — | يرميها `DiwanDatabaseException`. لا اتصال مربوط أو مثبّت للنموذج. | اربط واحدًا أو ثبّت resolver. |
| `diwan.database.RESOLVER_READ_ONLY` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُدعيت عملية كتابة على resolver للقراءة فقط. | غيّر الـ manager. |
| `diwan.database.ATTRIBUTE_OUT_OF_RANGE` | `DATA` | لا يوجد | — | يرميها `DiwanDatabaseException`. رقم مخزّن خارج نطاق int. | اقرأه كـ long أو أصلح البيانات. |
| `diwan.database.AFTER_COMMIT_UNAVAILABLE` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. للنموذج مستمعات after-commit واتصاله لا يستطيع انتظار الـ commit: معاملة خارجية، أو اتصال جلسة تعمل معاملته، أو الجذر في الوضع الصارم داخل معاملة لا يرتبط بها الخيط. لا يُكتب شيء، وتذكر الرسالة السبب. | اربط النموذج بالاتصال الذي يملك المعاملة. |
| `diwan.database.AFTER_COMMIT_EVENT_UNSUPPORTED` | `USAGE` | `event` | — | يرميها `DiwanDatabaseException`. لا يستطيع الحدث انتظار الـ commit. | استعمل حدثًا مدعومًا. |
| `diwan.database.RELATION_NOT_LOADED` | `USAGE` | `model`, `relation` | — | يرميها `DiwanDatabaseException`. قُرئت علاقة قبل تحميلها. | حمّلها أولًا. |
| `diwan.database.INVALID_RELATION_VALUE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيمة علاقة ليست نموذجًا ولا مجموعة نماذج ولا null. | مرّر قيمة مدعومة. |
| `diwan.database.APPEND_ACCESSOR_MISSING` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. سمة مُلحقة (appended) بلا accessor. | أضفه أو أزل الإلحاق. |
| `diwan.database.UNSUPPORTED_KEY_TYPE` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. تلقّت foreignIdFor نوع مفتاح لا تدعمه. | استعمل integer أو UUID أو ULID. |
| `diwan.database.CURSOR_EAGER_LOAD_UNSUPPORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. جُمع التحميل المسبق (eager loading) مع cursor(). | استعمل lazy(). |
| `diwan.database.INVALID_EAGER_LOAD_PATH` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مسار تحميل مسبق يذكر عمودًا فارغًا. | صحّح المسار. |
| `diwan.database.FACTORY_SAVE_FAILED` | `DATA` | `model` | — | يرميها `DiwanDatabaseException`. أوقف hook حفظ الـ factory أو لم يخزّن أي صف. | افحص hooks أحداث النموذج. |
| `diwan.database.RELATION_TYPE_MISMATCH` | `USAGE` | `model`, `relation` | — | يرميها `DiwanDatabaseException`. استعمل استدعاء factory علاقة من نوع خاطئ. | استعمل علاقة مطابقة. |
| `diwan.database.RAW_CANNOT_CREATE_RELATED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعملت raw() حيث يجب إنشاء نموذج مرتبط. | استعمل make() أو create(). |
| `diwan.database.INVALID_FACTORY_ATTRIBUTE` | `USAGE` | `model`, `attribute` | — | يرميها `DiwanDatabaseException`. دالة قيمة سمة لم تقبل خريطة السمات. | صحّح نوع الدالة. |
| `diwan.database.FACTORY_RECURSION_LIMIT` | `USAGE` | `limit` | — | يرميها `DiwanDatabaseException`. تنشئ الـ factories بعضها بعمق يتجاوز الحد. | اكسر الحلقة. |
| `diwan.database.EMPTY_FACTORY_INPUT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تلقّت دالة مساعدة في factory قائمة أو تسلسلًا فارغًا. | مرّر مدخلًا واحدًا على الأقل. |
| `diwan.database.SEQUENCE_TOO_LARGE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نتيجة crossJoin تتجاوز أكبر تسلسل. | استعمل قوائم أصغر. |
| `diwan.database.MODEL_KEY_MISSING` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. نموذج مطلوب كمصدر مفتاح بلا قيمة مفتاح. | احفظه أو اضبط المفتاح أولًا. |
| `diwan.database.MODEL_CLASS_MISMATCH` | `USAGE` | `expectedModel`, `actualModel` | — | يرميها `DiwanDatabaseException`. مُرّرت نماذج من صنف خاطئ إلى علاقة أو محمِّل، أو استُدعيت `load` أو `fresh` على قائمة من صنفي نماذج. | مرّر الصنف المتوقع، أو استدعها على صنف واحد في كل مرة. |
| `diwan.database.RELATION_QUERY_ALREADY_BUILT` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. ضُبط خيار علاقة بعد بناء استعلامها. | اضبطه قبل أول قراءة. |
| `diwan.database.INVALID_OFMANY_ALIAS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. الاسم المستعار لـ ofMany فارغ. | أعطِ اسمًا مستعارًا. |
| `diwan.database.INVALID_OFMANY_COLUMNS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ofMany بلا عمود أو بعمود غير بسيط. | أعطِ أسماء أعمدة بسيطة. |
| `diwan.database.INVALID_OFMANY_AGGREGATE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تجميع ofMany ليس MIN ولا MAX. | استعمل MIN أو MAX. |
| `diwan.database.RELATION_KEY_LIST_TOO_SHORT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. علاقة بقائمة مفاتيح فيها أقل من زوجين. | أعطِ زوجين أو استعمل صيغة المفتاح الواحد. |
| `diwan.database.ASSOCIATE_KEY_EXPECTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. تلقّت associate(Object) نموذجًا بدل مفتاح. | مرّر المفتاح أو استعمل overload النموذج. |
| `diwan.database.UNSUPPORTED_RELATION_CONSTRAINT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيد وجود يستعمل groupBy/having/distinct/union. | أزله. |
| `diwan.database.UNKNOWN_AGGREGATE_FUNCTION` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. اسم دالة التجميع غير معروف. | استعمل اسمًا من المسرودة. |
| `diwan.database.INVALID_AGGREGATE_COLUMN` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. عمود التجميع ليس String ولا Expression. | مرّر أحدهما. |
| `diwan.database.INVALID_MORPH_TARGET` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. هدف whereMorphedTo ليس نموذجًا ولا صنفًا ولا اسمًا مستعارًا ولا مجموعة نماذج. | مرّر هدفًا صالحًا. |
| `diwan.database.EMPTY_MODEL_COLLECTION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مجموعة نماذج مُرّرت إلى مرشِّح فارغة. | تجاوز الاستدعاء عند الفراغ. |
| `diwan.database.INVALID_RELATION_NAME` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استعلام morph تلقّى مسار علاقات لا اسمًا واحدًا. | مرّر اسمًا واحدًا. |
| `diwan.database.INVALID_MORPH_TYPE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نوع morph ليس صنف نموذج ولا اسمًا مستعارًا. | مرّر صنفًا أو اسمًا مستعارًا. |
| `diwan.database.INVALID_MORPH_ALIAS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم morph المستعار أو اسمه null أو فارغ. | أعطِ اسمًا مستعارًا غير فارغ. |
| `diwan.database.MORPH_ALIAS_CONFLICT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم مستعار أو صنف مربوط أصلًا في خريطة morph. | استعمل اسمًا مستعارًا أو صنفًا حرًّا. |
| `diwan.database.INVALID_RELATION_KEY_TYPE` | `USAGE` | `model`, `relation` | — | يرميها `DiwanDatabaseException`. مفتاح نموذج ليس عددًا صحيحًا حيث يلزم ذلك. | استعمل مفتاحًا صحيحًا أو محمِّلًا آخر. |
| `diwan.database.INVALID_PIVOT_COLUMN` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم عمود pivot فيه نقطة. | سمِّه بلا اسم جدول. |
| `diwan.database.INVALID_PIVOT_VALUE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. قيمة عمود pivot هي null. | أعطِ قيمة. |
| `diwan.database.PIVOT_MORPH_TYPE_CONFLICT` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. صف pivot يضبط عمود نوع morph على قيمة غير قيمة العلاقة. | أزله أو طابقه. |
| `diwan.database.INVALID_PIVOT_ACCESSOR` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. اسم accessor الـ pivot فارغ. | أعطِ اسمًا. |
| `diwan.database.INVALID_PIVOT_CLASS` | `USAGE` | `pivotClass` | — | يرميها `DiwanDatabaseException`. صنف pivot لا يمتد من MorphPivot. | امدد MorphPivot. |
| `diwan.database.INVALID_PIVOT_ATTRIBUTES` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. سمات pivot ليست خرائط، أو تختلف بين الصفوف، أو لا تطابق عدد السجلات. | صحّح الشكل. |
| `diwan.database.INVALID_PIVOT_ID` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. معرّف pivot هو null. | مرّر معرّفًا حقيقيًا. |
| `diwan.database.UNHANDLED_PIVOT_CLAUSE` | `INTERNAL` | لا يوجد | — | يرميها `DiwanDatabaseException`. نوع جملة pivot بلا معالج. | أبلغ عنها. |
| `diwan.database.UNSUPPORTED_MORPH_TO_EXISTENCE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يملك morphTo جدول مالك واحدًا لاستعلامات الوجود. | استعمل whereHasMorph. |
| `diwan.database.THROUGH_KEY_NOT_RECORDED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. نتيجة through بلا مفتاح مسجَّل. | استعمل نتائج قرأتها هذه العلاقة. |
| `diwan.database.INVALID_THROUGH_MODEL` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. الجدول المرتبط وجدول through هما نفسه. | استعمل نموذج through آخر. |
| `diwan.database.LIMIT_IN_EAGER_CONSTRAINT` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. قيد تحميل مسبق يضبط limit/offset، وهو يقطع عبر الآباء. | أزله. |
| `diwan.database.UNSUPPORTED_CURSOR_ORDER` | `USAGE` | `model` | — | يرميها `DiwanDatabaseException`. رتّبت cursorPaginate بعمود لا يستطيع المؤشر قراءته. | رتّب بعمود علاقة أو اسم مستعار. |
| `diwan.database.DUPLICATE_RELATION` | `USAGE` | `model`, `relation` | — | يرميها `DiwanDatabaseException`. اسم العلاقة موجود أصلًا في خريطة العلاقات. | استعمل اسمًا آخر. |
| `diwan.database.INVALID_CAST_DEFINITION` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. مواصفة cast أو وسيط factory أو enum غير صالح. | صحّح الإعلان. |
| `diwan.database.CAST_HOOK_MISSING` | `CONFIG` | `key`, `cast` | — | يرميها `DiwanDatabaseException`. لا يوفّر النموذج مشفِّرًا أو hasher يحتاجه الـ cast. | أعد تعريف دالة الـ hook. |
| `diwan.database.CAST_NOT_RESOLVED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. استُعملت مواصفة cast غير محلولة قبل Casts.resolve. | حلّها أولًا. |
| `diwan.database.INVALID_BINARY_ID` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. UUID أو ULID مُرّر إلى دالة البايتات null أو مشوّه أو بحجم خاطئ. | مرّر معرّفًا صالحًا. |
| `diwan.database.VALUE_NOT_CONVERTIBLE` | `DATA` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يمكن قراءة قيمة خام كرقم أو منطقي أو لحظة. | افحص القيمة. |
| `diwan.database.INVALID_CAST_COLUMNS` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. خريطة CastColumns فارغة أو فيها اسم عمود فارغ. | مرّر أعمدة مسمّاة. |
| `diwan.database.ROW_VALUE_OUT_OF_RANGE` | `DATA` | `column`, `expectedType` | — | يرميها `DiwanDatabaseException`. قيمة صف لا تتسع في النوع الذي تُقرأ به، مثل رقم يتجاوز نطاق long. | اقرأ العمود بنوع أوسع، مثل BigDecimal. |
| `diwan.database.DATABASE_FILE_FAILED` | `ENVIRONMENT` | لا يوجد | — | يرميها `DiwanDatabaseException`. تعذّر إنشاء ملف قاعدة بيانات SQLite أو حذفه. سببها فشل الإدخال/الإخراج. | تحقق من المجلد وأذوناته. |
| `diwan.database.DATE_VALUE_NOT_STORABLE` | `USAGE` | `model`, `column` | — | يرميها `DiwanDatabaseException`. قيمة مربوطة بعمود تاريخ في نموذج لا يمكن وضعها في الشكل الذي يخزّنه العمود. إما أنها أدق من الشكل المخزّن وتُقارن بـ `=` أو `<>` أو `in` أو `not in`، أو يستخدم النطاق نمط تاريخ لا يُرتّب كنص، أو أن العمود لا يخزّن الأرقام. ويُرفع أيضًا حين يتكرر الوقت المحلي للقيمة مرتين ولا يحمل تنسيق التاريخ إزاحة. | اربط قيمة يستطيع العمود تخزينها، مثل قيمة مقصوصة إلى الدقة المخزّنة، أو استخدم شكل تخزين يناسب المقارنة. |
| `diwan.database.DIALECT_MODULE_MISSING` | `CONFIG` | `database`, `artifact` | — | يرميها `DiwanDatabaseException`. منتج JDBC قاعدة بيانات يدعمها Diwan لكن لا توجد لها لهجة في مسار الأصناف. تسمّي الرسالة الحزمة المطلوب إضافتها. | أضف الحزمة المذكورة، مثل `diwan-database-pgsql`، إلى الاعتماديات. |
| `diwan.database.DIALECT_PROVIDER_FAILED` | `CONFIG` | `provider` | — | يرميها `DiwanDatabaseException`. فشل تحميل مزوّد لهجة مدرج للتحميل عبر الخدمات. سببها فشل التحميل. | تحقق من صنف المزوّد وسجل الخدمة ثم أصلحه أو أزله. |
| `diwan.database.DIALECT_WITHOUT_JDBC_DRIVER` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. ضُبطت لهجة على اتصال يستخدم مشغّلاً غير JDBC فلا يمكن تطبيقها. | أزل `dialect(...)` من المنشئ، أو استخدم مصدر JDBC. |
| `diwan.database.ROW_KEY_MISSING` | `USAGE` | `table` | — | يرميها `DiwanDatabaseException`. جدول يراقبه [row hook](../connections.md#row-changes) (خطّاف الصفوف) بلا مفتاح صالح: الـ primary key فيه يسمح بـ null، أو لا primary key له ولا unique index صالح. وكذلك جدول غير موجود أو view. تُرفض الكتابة. وكذلك جدول SQLite المعرَّف `without rowid`، حتى مع primary key. | تحقق من اسم الجدول، أو أضف مفتاحًا، أو تخطَّ الجدول بـ `onRowsChangedExcept`. |
| `diwan.database.ROW_KEY_CHANGED` | `USAGE` | `table`، `column` | — | يرميها `DiwanDatabaseException`. كتابة تضبط عمود مفتاح في جدول يراقبه row hook. تُرفض الكتابة. | أخرج المفتاح من أعمدة التحديث في `upsert`، أو احذف الصف ثم أدرجه. |
| `diwan.database.ROW_CHANGE_UNSUPPORTED` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. لا يمكن إبلاغ الـ row hooks بالصفوف المتغيّرة: الاتصال ليس من اتصالات Diwan، أو قاعدة البيانات لا تستطيع الإبلاغ عنها، أو هذه الكتابة لا تستطيع، مثل update تخطى SQLite بعض صفوفه. ولا تبقى الكتابة. | اقرأ الرسالة؛ تخطَّ الجدول بـ `onRowsChangedExcept`، أو اكتب بطريقة أخرى. |
| `diwan.database.TRANSACTION_ALREADY_ACTIVE` | `USAGE` | لا يوجد | — | يرميها `DiwanDatabaseException`. بدأت transaction بينما واحدة مفتوحة، ويشمل ذلك اتصال `session(...)` الذي تعمل معاملته. | استخدم الاتصال الذي يستلمه callback المعاملة، أو أنهِ المفتوحة أولًا. |
| `diwan.database.UNSUPPORTED_WRITE_CLAUSE` | `USAGE` | `clause` | — | يرميها `DiwanDatabaseException`. في `delete` أو `update` بلا limit أو join يوجد offset أكبر من 0 أو `groupBy` أو `having` أو union. لا يتغيّر أي صف. | أضف limit، أو انقل البند إلى subquery داخل `whereIn`. |
| `diwan.database.CALLBACK_ON_WRONG_CONNECTION` | `USAGE` | `connection` | — | يرميها `DiwanDatabaseException`. استُدعيت `afterCommit` أو `afterRollback` على اتصال `session(...)` ومعاملته الخاصة تعمل. | سجّلها على الاتصال الذي يستلمه callback المعاملة. |
| `diwan.database.DUPLICATE_COLUMN_LABEL` | `USAGE` | `column` | — | يرميها `DiwanDatabaseException`. عمودان في النتيجة لهما الاسم نفسه. | أعطِ الأعمدة أسماء مستعارة مختلفة. |
| `diwan.database.BINDING_COUNT_MISMATCH` | `USAGE` | `expected`, `actual` | — | يرميها `DiwanDatabaseException`. في SQLite وAndroid، وصلت العبارةَ قيمٌ أكثر أو أقل من مواضعها (placeholders). ولم تُنفَّذ. | مرّر قيمة واحدة لكل موضع. |
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | `DWN-UNK-0000` | يصل كـ `QueryException` أو `DriverException`. فشل من المشغّل لم يستطع Diwan ربطه برمز. يحمل `causeType` اسم صنف السبب. | بلّغ عنه ليحصل على رمزه الخاص.

## رموز المشغّل { #driver-codes }

تقع أخطاء المشغّل في ستة عشر رمزًا. هي ثوابت `DiwanDatabaseDriverErrorCode`، وهو enum منفصل في النطاق نفسه (`diwan.database`) الذي فيه رموز الحزمة أعلاه، وهي ثوابت `DiwanDatabaseErrorCode` أو ثوابت enum وحدة. يعطي `code()` نص `diwan.database.`، ويعطي عمود DWN القيمة `dwnCode()`.

| الرمز | التصنيف | مفاتيح السياق | DWN | المعنى | ماذا تفعل |
|---|---|---|---|---|---|
| `diwan.database.UNIQUE_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0001` | يرميها `UniqueConstraintViolationException`. كُسر مفتاح فريد أو أساسي. | أخبر المستخدم أن القيمة مكررة، أو استعمل `upsert`. |
| `diwan.database.FOREIGN_KEY_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0002` | يرميها `ForeignKeyViolationException`. كُسر مفتاح أجنبي. على PostgreSQL يشمل حالة SQL رقم 23503 و23001. | أدخل الأب أولًا، أو احذف الأبناء. |
| `diwan.database.CHECK_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0003` | تصل كـ `QueryException` أو `DriverException`. كُسر قيد check. | صحّح القيمة. |
| `diwan.database.NOT_NULL_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0004` | تصل كـ `QueryException` أو `DriverException`. تلقّى عمود NOT NULL قيمة null. | أعطِ العمود قيمة. |
| `diwan.database.CONCURRENCY_FAILURE` | `TRANSIENT` | لا يوجد | `DWN-TXN-0001` | تصل كـ `QueryException` أو `DriverException`. deadlock أو فشل serialization أو قاعدة بيانات مشغولة. | أعد العمل بـ `transaction(callback, attempts)`. |
| `diwan.database.COMMIT_OUTCOME_UNKNOWN` | `ENVIRONMENT` | لا يوجد | `DWN-TXN-0003` | تصل كـ `QueryException` أو `DriverException`. فشل commit بسبب انقطاع الاتصال، فقد يكون تمّ. | افحص قاعدة البيانات قبل أن تعيد المحاولة أو تتراجع. |
| `diwan.database.CONNECTION_LOST` | `TRANSIENT` | لا يوجد | `DWN-CNX-0001` | تصل كـ `QueryException` أو `DriverException`. انقطع الاتصال بقاعدة البيانات. تُنفَّذ القراءة خارج المعاملة مرة أخرى ولا تتكرر الكتابة؛ انظر [الاتصالات المفقودة](../connections.md#lost-connections). | أعد العمل لاحقًا. |
| `diwan.database.QUERY_CANCELLED` | `USAGE` | لا يوجد | `DWN-QRY-0001` | تصل كـ `QueryException` أو `DriverException`. ألغت قاعدة البيانات جملة بعد انتهاء المهلة أو طلب إلغاء. | ضيّق الاستعلام أو ارفع المهلة؛ لا يعيده Diwan من تلقاء نفسه. |
| `diwan.database.DATA_EXCEPTION` | `DATA` | لا يوجد | `DWN-DAT-0001` | تصل كـ `QueryException` أو `DriverException`. رفضت قاعدة البيانات قيمة بسبب شكلها أو حجمها: أطول من المسموح، أو خارج المدى، أو قسمة على صفر، أو بصيغة غير صحيحة. يسمّي `dataReason()` السبب حين يعطيه المشغّل. | غيّر القيمة؛ إعادة تنفيذ البيانات نفسها تفشل مرة أخرى. |
| `diwan.database.READ_ONLY` | `ENVIRONMENT` | لا يوجد | `DWN-ACC-0001` | تصل كـ `QueryException` أو `DriverException`. رُفضت كتابة لأن الاتصال أو قاعدة البيانات للقراءة فقط. | استخدم اتصالًا يقبل الكتابة؛ إعادة المحاولة لا تفيد. |
| `diwan.database.INSUFFICIENT_RESOURCES` | `ENVIRONMENT` | لا يوجد | `DWN-RES-0001` | تصل كـ `QueryException` أو `DriverException`. نفدت من قاعدة البيانات الذاكرة أو مساحة القرص أو مورد آخر تحتاجه. والخادم الذي لا خانة اتصال فيه يبلّغ `CONNECTION_UNAVAILABLE`. | حرّر المورد أو ارفع الحد، ثم أعد تنفيذ العمل. |
| `diwan.database.LOCK_WAIT_TIMEOUT` | `TRANSIENT` | لا يوجد | `DWN-TXN-0002` | تصل كـ `QueryException` أو `DriverException`. قفل لم يصبح متاحًا في الوقت المسموح: قاعدة SQLite مشغولة بعد مهلة الانتظار، أو مهلة قفل في PostgreSQL (SQL state 55P03). وهو أيضًا فشل تزامن، فإعادة المحاولة تعمل كما مع `CONCURRENCY_FAILURE`. | أعد العمل بـ `transaction(callback, attempts)`. |
| `diwan.database.ACCESS_DENIED` | `CONFIG` | لا يوجد | `DWN-ACC-0002` | تصل كـ `QueryException` أو `DriverException`. الدور أو الاتصال لا يملك صلاحية يحتاجها الاستعلام. | امنح الصلاحية أو أصلح صلاحيات الملف؛ إعادة المحاولة لا تفيد. |
| `diwan.database.IO_ERROR` | `ENVIRONMENT` | لا يوجد | `DWN-STO-0001` | تصل كـ `QueryException` أو `DriverException`. فشل التخزين تحت قاعدة البيانات أثناء القراءة أو الكتابة، مثل خطأ في القرص. | افحص القرص؛ قد تفشل إعادة المحاولة مجددًا حتى يُفحص. |
| `diwan.database.CORRUPTION` | `ENVIRONMENT` | لا يوجد | `DWN-STO-0002` | تصل كـ `QueryException` أو `DriverException`. ملف قاعدة البيانات أو فهرس فيه تلف، أو الملف ليس ملف قاعدة بيانات. | استعد قاعدة البيانات من نسخة احتياطية؛ إعادة المحاولة لا تفيد. |
| `diwan.database.CONNECTION_UNAVAILABLE` | `TRANSIENT` | لا يوجد | `DWN-CNX-0002` | تصل كـ `QueryException` أو `DriverException`. لم يمكن تسليم اتصال في الوقت المحدد، والمعتاد أن الخادم أو الـ pool ممتلئ، فلم تُنفَّذ أي جملة. وDiwan لا يعيد المحاولة من نفسه؛ انظر [التجميع](../connections.md#pooling). | انتظر ثم أعد تنفيذ العمل. |

## استثناءات Java الأصلية { #native-java-exceptions }

بعض حالات الفشل تحتفظ بنوعها القياسي في Java، لأن واجهة Java أو اللغة نفسها تحدّدها. لا تحمل رمزًا من Diwan.

| النوع | أين | لماذا يبقى نوع Java |
|---|---|---|
| `NullPointerException` | أي دالة تُعطى `null` حيث تلزم قيمة. | العقد القياسي في Java لوسيط مفقود. |
| `UnsupportedOperationException` | `RowCursor.remove()`، وأي تغيير في نتيجة للقراءة فقط مثل `Rows` أو `ModelCollection` أو خريطة مُعادة. | عقد `Iterator.remove` ومجموعات القراءة فقط. |
| `NoSuchElementException` | `next()` على cursor أو قراءة كسولة لم يبقَ فيها صفوف. | عقد `Iterator.next`. |
| `IndexOutOfBoundsException` | `get(index)` أو `subList` على قائمة نتيجة، و`CompositeKey.get(index)`. | عقد `java.util.List`. |
| `IllegalArgumentException` | بناء `InvalidCastException` أو `JsonException` برمز من نوع آخر، أو `MassAssignmentException` بلا سمات. | فحوص داخل فئات هذه الاستثناءات؛ لا يراها إلا الكود الذي يبنيها. |
| `SQLException` | `DriverManagerDataSource` و`SingleConnectionDataSource`، مصدرا البيانات اللذان يوفّرهما Diwan. | دوال `javax.sql.DataSource` تعلنه. |
| `AssertionError` | `DatabaseAssertions` و`ModelAssertions` في وحدة الاختبار. | أطر الاختبار تبلّغ عن فشل التأكيد بـ `AssertionError`. |
| `InvalidObjectException` | قراءة استثناء Diwan أو قيمة خطأ مسلسَلة تالفة. | عقد التسلسل (serialization) في Java. |
| `ParameterResolutionException` | امتداد JUnit في وحدة الاختبار. | عقد امتدادات JUnit. |
