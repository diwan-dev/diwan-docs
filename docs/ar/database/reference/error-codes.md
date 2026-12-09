# رموز الأخطاء

تسرد هذه الصفحة كل رمز يشحنه Diwan Database. الرمز الذي شُحن لا يتغيّر ولا يزول. الرموز مسرودة بترتيب إضافتها. لمعرفة كيف تلتقطها وتقرؤها انظر [الأخطاء](../errors.md).

التقط `DiwanException` لكل خطأ من Diwan، ثم اقرأ `errorCode().code()` والتصنيف (kind) و`context()`. عمود DWN يعطي رمز `DWN-` الذي يقابل رمز المشغّل في `error().code()`؛ وقيمته `—` لرموز الحزمة.

| الرمز | التصنيف | مفاتيح السياق | DWN | المعنى | ماذا تفعل |
|---|---|---|---|---|---|
| `diwan.database.INVALID_CONFIG` | `CONFIG` | لا يوجد | — | يرميها `DatabaseConfigException`. الإعداد غير صالح. تذكر الرسالة المفتاح ولا تذكر قيمته أبدًا. | صحّح الإعداد الذي تسميه الرسالة. |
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
| `diwan.database.JSON_ENCODE_FAILED` | `USAGE` | لا يوجد | — | يرميها `JsonException`. تعذّرت كتابة قيمة كـ JSON. | تحقق من القيمة التي تمرّرها. |
| `diwan.database.JSON_DECODE_FAILED` | `DATA` | لا يوجد | — | يرميها `JsonException`. تعذّرت قراءة نص JSON. | تعامل مع النص المخزّن أو المستلَم كبيانات تالفة. |
| `diwan.database.CAST_FAILED` | `USAGE` | `key`, `cast` | — | يرميها `InvalidCastException`. تعذّر تطبيق cast بسبب مدخل المستدعي. يسمّي `key` و`cast` السمة والـ cast. | غيّر القيمة التي تضبطها. |
| `diwan.database.CAST_DATA_UNREADABLE` | `DATA` | `key`, `cast` | — | يرميها `InvalidCastException`. تعذّرت قراءة بيانات مخزّنة بواسطة الـ cast الخاص بها. | أصلح القيمة المخزّنة. |
| `diwan.database.UNIQUE_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0001` | يرميها `UniqueConstraintViolationException`. كُسر مفتاح فريد أو أساسي. | أخبر المستخدم أن القيمة مكررة، أو استعمل `upsert`. |
| `diwan.database.FOREIGN_KEY_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0002` | يرميها `ForeignKeyViolationException`. كُسر مفتاح أجنبي. على PostgreSQL يشمل حالة SQL رقم 23503 و23001. | أدخل الأب أولًا، أو احذف الأبناء. |
| `diwan.database.CHECK_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0003` | تصل كـ `QueryException` أو `DriverException`. كُسر قيد check. | صحّح القيمة. |
| `diwan.database.NOT_NULL_VIOLATION` | `DATA` | لا يوجد | `DWN-CST-0004` | تصل كـ `QueryException` أو `DriverException`. تلقّى عمود NOT NULL قيمة null. | أعطِ العمود قيمة. |
| `diwan.database.CONCURRENCY_FAILURE` | `TRANSIENT` | لا يوجد | `DWN-TXN-0001` | تصل كـ `QueryException` أو `DriverException`. deadlock أو فشل serialization أو قاعدة بيانات مشغولة. | أعد العمل بـ `transaction(callback, attempts)`. |
| `diwan.database.COMMIT_OUTCOME_UNKNOWN` | `ENVIRONMENT` | لا يوجد | `DWN-TXN-0003` | تصل كـ `QueryException` أو `DriverException`. فشل commit بسبب انقطاع الاتصال، فقد يكون تمّ. | افحص قاعدة البيانات قبل أن تعيد المحاولة أو تتراجع. |
| `diwan.database.CONNECTION_LOST` | `TRANSIENT` | لا يوجد | `DWN-CNX-0001` | تصل كـ `QueryException` أو `DriverException`. انقطع الاتصال بقاعدة البيانات. تُنفَّذ القراءة خارج المعاملة مرة أخرى ولا تتكرر الكتابة؛ انظر [الاتصالات المفقودة](../connections.md#lost-connections). | أعد العمل لاحقًا. |
| `diwan.database.QUERY_CANCELLED` | `USAGE` | لا يوجد | `DWN-QRY-0001` | تصل كـ `QueryException` أو `DriverException`. ألغت قاعدة البيانات جملة بعد انتهاء المهلة أو طلب إلغاء. | ضيّق الاستعلام أو ارفع المهلة؛ لا يعيده Diwan من تلقاء نفسه. |
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | `DWN-UNK-0000` | يصل كـ `QueryException` أو `DriverException`. فشل من المشغّل لم يستطع Diwan ربطه برمز. يحمل `causeType` اسم صنف السبب. | بلّغ عنه ليحصل على رمزه الخاص.
