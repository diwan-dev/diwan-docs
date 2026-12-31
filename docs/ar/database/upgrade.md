# دليل الترقية

تسرد هذه الصفحة التغييرات بين الإصدارات مع الخطوات المطلوبة. ابدأ من [البدء](getting-started.md).

## من 0.7.0 إلى 0.8.0 { #070-to-080 }

يغيّر هذا الإصدار أنواع الاستثناءات (كسر). كل خطأ من Diwan يحمل الآن رمزًا ثابتًا. اقرأ [الأخطاء](errors.md) وصفحة [رموز الأخطاء](reference/error-codes.md).

- يتطلب `diwan-database` 0.8.0 الوحدة `diwan-contracts` 0.4.0 التي فيها `DiwanException`، والوحدة `diwan-collections` 0.2.0. يجلبهما Gradle وMaven مع وحدة قاعدة البيانات.
- حُذف `DatabaseException` و`EloquentException`. التقط `DiwanException` لكل خطأ من Diwan، أو أحد الجذرين: `DiwanDatabaseException` لأخطاء الحزمة و`DiwanDatabaseDriverException` لأخطاء المشغّل (`QueryException` وفئاتها الفرعية و`DriverException`).
- `DatabaseConfigException` و`InvalidCastException` و`MigrationChecksumException` و`MissingMigrationsException` و`ForeignKeysOffRequiredException` و`InvalidRelationException` و`UnregisteredModelException` لم تعد ترث `IllegalArgumentException` ولا `IllegalStateException`. فـ `catch` لنوعي JDK هذين لم يعد يلتقطها؛ التقط الاستثناء نفسه أو أحد الجذرين.
- كسر: النماذج وcasts الـ JSON تكتب JSON بكاتب جديد، والنص المخزَّن يتغيّر. اقرأ [نص JSON](#json-text-breaking).
- كسر: حيث يعطي accessor أو cast أو قيمة خاصية نموذجًا، وحده أو داخل قائمة أو خريطة، صارت `toMap()` تحمل خريطة بدل النموذج الحيّ. وتنطبق قائمة الإخفاء الخاصة بذلك النموذج. الشيفرة التي تحوّل القيمة عائدةً إلى نموذج يجب أن تتغير.
- كل رسالة تبدأ برمزها، مثل `diwan.database.MODEL_NOT_FOUND: ...`. الشيفرة التي تطابق بداية الرسالة يجب أن تتغيّر؛ اقرأ `errorCode().code()` بدلًا منها.
- رسالة `ModelNotFoundException` لم تعد تسرد المعرّفات. صارت تعطي عددها. اقرأ المعرّفات بـ `getIds()`.
- تغيّرت دوال البناء (constructors) في `ForeignKeysOffRequiredException` و`MassAssignmentException`. الأولى تأخذ الجدول والرسالة. والثانية تأخذ صنف النموذج وقائمة أسماء السمات.
- تعيد `QueryException.error()` الـ `DiwanError` مباشرة، فيصير `((DriverException) e.getCause()).error()` هو `e.error()`.
- رموز الأخطاء جديدة. لكل خطأ رمز `diwan.database.*`، ولفشل المشغّل الذي لا رمز خاصًا له `diwan.core.UNKNOWN`. يحمل `DiwanDatabaseErrorCode` الرموز التي يمكن لأي قاعدة بيانات أو وحدة رفعها. والرموز التي لا يرفعها إلا جزء واحد في `EloquentErrorCode` و`TestingErrorCode` و`AndroidErrorCode` و`SqliteErrorCode` و`PostgresErrorCode` و`MigrationErrorCode` (الـ migrations والـ seeding). ويحمل `DiwanDatabaseDriverErrorCode` رموز المشغّل. وكلها مسرودة في صفحة [رموز الأخطاء](reference/error-codes.md).
- كل خطأ كان Diwan يرميه كـ `IllegalArgumentException` أو `IllegalStateException` أو `UnsupportedOperationException` عادية بسبب سوء استعمال أو إعداد أو حالة أو بيئة صار الآن `DiwanDatabaseException` برمز. و`catch (IllegalArgumentException | IllegalStateException e)` لم يعد يراها. التقط `DiwanException` أو `DiwanDatabaseException` واقرأ `errorCode()`. أنواع JDK التي تبقى مسرودة في [استثناءات Java الأصلية](reference/error-codes.md#native-java-exceptions).
- قراءة `Row` لا تتسع في النوع المطلوب ترمي `ROW_VALUE_OUT_OF_RANGE` بدل `ArithmeticException`.
- ملف قاعدة بيانات SQLite تعذّر إنشاؤه أو حذفه يرمي `DATABASE_FILE_FAILED`، بدل `UncheckedIOException`.
- علاقة من نوع خاطئ في استدعاء factory ترمي `RELATION_TYPE_MISMATCH` بدل `ClassCastException`.
- كسر: يُقرأ `timezone` الآن لكل driver، وتكتب النماذج التواريخ والأوقات وتقرؤها به (انظر [المنطقة الزمنية](models.md#time-zone)). تطبيق PostgreSQL يضبط `timezone` غير UTC صارت طوابع نماذجه تُكتب وتُقرأ بتلك المنطقة. للإبقاء على التخزين القديم، تجاوز دالة النموذج `timeZone()` لتعيد `ZoneOffset.UTC`، أو رحّل الصفوف.
- اتصالات SQLite وAndroid صارت تتحقق من `timezone` وترمي عند قيمة سيئة.
- على PostgreSQL الإزاحة مثل `+03:00` تعني الآن UTC+3. وكانت تعطي UTC-3 قبل ذلك.
- كسر: فشل الانتظار على قفل حين ينتهي يبلّغ `DWN-TXN-0002` بدل `DWN-TXN-0001`، ورمزه `diwan.database.LOCK_WAIT_TIMEOUT`. ويشمل ذلك قاعدة SQLite المشغولة ومهلة قفل في PostgreSQL (SQL state `55P03`). و`isConcurrencyFailure()` وإعادة المحاولة في المعاملة لم يتغيّرا، فالأثر يقع فقط على الشيفرة التي تطابق الرمز نفسه.
- كسر: أُزيل الثابت `DiwanErrorCodes.LOCK_WAIT_RESERVED`. اقرأ الرمز من `DiwanDatabaseDriverErrorCode.LOCK_WAIT_TIMEOUT.dwnCode()`.
- كسر: أُزيلت من النواة قواعد الأخطاء والقدرات الخاصة بـ MySQL/MariaDB وSQL Server وOracle. تدعم Diwan SQLite وPostgreSQL وAndroid. مع قواعد البيانات الثلاث الأخرى تُترجم الأخطاء بمعيار SQLSTATE القياسي وحده، فراجع أي معالجة أخطاء لها تعتمد على رموز خاصة بالمورّد.
- كسر: اتصال `DataSource` عادي مع PostgreSQL يحتاج الوحدة `diwan-database-pgsql` على الـ class path أو الـ module path. بدونها يفشل أول استخدام بالخطأ `diwan.database.DIALECT_MODULE_MISSING`. واللهجة هي `org.aristonis.diwan.database.pgsql.PostgresDialect` (`PostgresDialect.INSTANCE`).
- كسر: أُزيلت `ConstraintDetails.postgres(...)` و`ConstraintDetails.sqlite(String)` و`ConstraintDetails.hasServerError(...)`. تقرأ اللهجة الأسماء بنفسها وتمررها إلى `ConstraintDetails.of(...)`، التي تُسقط الآن اسمًا فارغًا أو أطول من 128 حرفًا أو يحوي محارف تحكم.
- كسر: أُزيلت `DriverFailureMessages.sqliteCodeName(int)`.
- كسر: أُزيل المُنشئ (constructor) `JsonException(String)`. الشيفرة التي تنشئ هذا الاستثناء يجب أن تتغير.
- كسر: المشغّل المخصص الذي يبلّغ حالة إيقاف أو إعادة تشغيل في PostgreSQL (`57P01` و`57P02` و`57P03` و`57P05`) يجب أن يضبط `DriverFailureKind.CONNECTION_LOST` ليحصل على إعادة المحاولة التلقائية. تعامل النواة وحدها الفئة `08` من SQL state كاتصال مفقود فقط؛ ولهجة PostgreSQL تعلّم هذه الحالات لاتصالات JDBC. ومع `DataSource` عادي، يتبع الفشل في أول اتصال، قبل معرفة قاعدة البيانات، القواعد العامة (الفئة `08` فقط).
- كسر: التطبيقات على JVM التي تستعمل SQLite تستبدل `diwan-database-sqlite` بـ `diwan-database-sqlite-jdbc`. الـ artifact الجديد يعتمد على `diwan-database-sqlite` ويجلب مشغّل xerial `org.xerial:sqlite-jdbc` بالإصدار 3.54.1.0 اعتماديةً لوقت التشغيل، فيمكنك حذف سطر `sqlite-jdbc` الخاص بك. ويأتي `SQLiteConnector` الآن من `diwan-database-sqlite-jdbc`. تطبيقات Android لا تتغير: تبقى على `diwan-database-android` و`diwan-database-sqlite`.
- كسر: ينتقل `SQLiteConnector` إلى `org.aristonis.diwan.database.sqlite.jdbc`. غيّر الاستيراد من `org.aristonis.diwan.database.sqlite.SQLiteConnector` إلى `org.aristonis.diwan.database.sqlite.jdbc.SQLiteConnector`. يتغير اسم المسجِّل (logger) في `java.util.logging` بالطريقة نفسها، فالإعداد الذي يذكر المسجِّل القديم يجب أن يذكر الجديد.
- كسر: ينتقل `FileMigrationLock` إلى `org.aristonis.diwan.database.sqlite` ويأتي في `diwan-database-sqlite`. غيّر الاستيراد من `org.aristonis.diwan.database.migrations.FileMigrationLock`.
- كسر: ينتقل نوعا SQLite، أي `SQLiteText` و`SQLiteScripts`، من `org.aristonis.diwan.database.driver.sqlite` إلى `org.aristonis.diwan.database.sqlite`. يتأثر فقط الكود الذي استعملهما.
- كسر: يحتاج `DataSource` عادي على SQLite إلى الوحدة `diwan-database-sqlite-jdbc` على الـ class path أو الـ module path. بدونها يفشل أول استخدام بالخطأ `diwan.database.DIALECT_MODULE_MISSING`، وتسمّي الرسالة هذه الوحدة. لهجة SQLite هي `org.aristonis.diwan.database.sqlite.jdbc.XerialDialect`.
- كسر: يقبل الـ builder فقط العوامل التي تدعمها قاعدة بيانات الاتصال (اقرأ [منشئ الاستعلامات](query-builder.md)). العامل المجهول أو غير المدعوم في `where` و`whereColumn` و`on` في الـ join و`having` وشروط التاريخ و`whereAll` و`whereAny` و`whereNone` وصيغ الاستعلام الفرعي و`whereRowValues` يرمي `diwan.database.INVALID_WHERE_OPERATOR` قبل إضافة الشرط. لم يعد يُعامل كأنه القيمة. أما `where(column, value)` فلم تتغيّر.
- كسر: القيمة `null` تُستعمل فقط مع `=` و`<>` و`!=`. أي عامل آخر مع `null` يرمي `INVALID_WHERE_OPERATOR`، ومنه `like` الذي كان يتحوّل إلى `is not null`. العامل `<=>` ليس عاملًا: استعمل `whereNullSafeEquals`.
- كسر: لم يعد الـ grammar المخصص يعيد تعريف `getOperators()`، فقد صارت final. أعد تعريف `unsupportedOperators()` للعوامل القياسية التي لا تنفذها قاعدة بياناتك، و`extraOperators()` لعواملها الخاصة. والدالتان `eagerKeyChunkSize()` و`inlineKeyChunkSize()` صارتا abstract، وحُذفت `compileOnConflict`. اكتب نص `on conflict` في `compileUpsert` الخاصة بك.
- كسر: لم تعد SQLite تقبل `ilike` و`^`، لأن SQLite لا تنفذهما. ولم تعد PostgreSQL تقبل `^`، وهو فيها للأُس، ولا `is` ولا `is not`. وفي PostgreSQL يُكتب `where` أو `having` مع `&` أو `|` على الصورة `(column op ?) <> 0`، فيعمل الآن.
- كسر: صار `CopyStrategy` واجهة بعد أن كان enum. تنتقل الـ strategy القياسية إلى `StandardCopyStrategy.FILE_COPY` (الحزمة `org.aristonis.diwan.database.schema`)، ويصبح `CopyStrategy.WAL_LOG` هو `PostgresCopyStrategy.WAL_LOG` في `diwan-database-pgsql` (الحزمة `org.aristonis.diwan.database.pgsql`). غيّر الاستيرادات والثوابت. ويقبل `RefreshDatabase.strategy(...)` الواجهة نفسها.
- كسر: أُزيلت `SchemaGrammar.supportsCopyStrategy`. والـ strategy التي لا تدعمها قاعدة البيانات تُرفض بالخطأ `UNSUPPORTED_BY_DRIVER` قبل أن يُنفَّذ شيء.
- كسر: يجب على أي schema grammar مخصص أن ينفذ `maxIdentifierLength()` و`identifierLength(String)`، وهما تحددان حد المعرّفات وطريقة عدّ الاسم (PostgreSQL: 63 بايتًا بترميز UTF-8، وSQLite: بلا حد). اسم الفهرس الذي يتجاوز الحد يرمي `INVALID_INDEX_DEFINITION`، وتقول الرسالة "longer than the database's limit of N".
- كسر: على SQLite ترفض `createDatabase(name, template, strategy)` و`RefreshDatabase.strategy(...)` أي strategy غير `StandardCopyStrategy.FILE_COPY`. وكانتا تتجاهلانها قبل ذلك.
- كسر: لم يعد `RefreshDatabase.directory(Path)` يرمي خطأ على PostgreSQL؛ يُتجاهل هناك. ويجد وضع template الآن محرّك القوالب (template) الخاص بكل قاعدة بيانات على class path.
- كسر: صار `RefreshDatabase.truncate` على PostgreSQL مع `search_path` فارغ يرمي `SEARCH_PATH_EMPTY`. وكان يفترض `public`. ويُقرأ الـ schema الافتراضي الآن من قاعدة البيانات.
- كسر: يفشل `RefreshDatabase.truncate` مع `SchemaGrammar` مخصّص لا يعيد تعريف `defaultSchemaName(Connection)` بالخطأ `UNSUPPORTED_BY_DRIVER`. أعد تعريفها لتعيد الـ schema الافتراضي لقاعدة بياناتك.
- كسر: حُذفت `manager.migrator(name)`. استعمل `Migrator.of(manager, name)` (`org.aristonis.diwan.database.migrations.Migrator`) التي تعيد `Migrator.Builder` نفسه مع قفل الاتصال.
- كسر: حُذفت `DatabaseManager.Builder.migrationListener(...)`. أضف الـ listener على الـ migrator: `Migrator.of(manager, name).listener(...)`.
- كسر: حُذفت `manager.seed(supplier)` و`manager.seed(supplier, options)`. استعمل `Seeding.run(manager, supplier)` و`Seeding.run(manager, supplier, options)` (`org.aristonis.diwan.database.seeding.Seeding`).
- كسر: لم يعد `org.aristonis.diwan.database.seeding.SeedRunner` عامًا. استعمل `Seeding.run(manager, supplier)`.
- كسر: ينتقل `MigrationLock` من `org.aristonis.diwan.database.migrations` إلى `org.aristonis.diwan.database.manager`. وتنتقل `MigrationFailedException` و`MigrationChecksumException` و`MissingMigrationsException` من `org.aristonis.diwan.database.exception` إلى `org.aristonis.diwan.database.migrations`. غيّر الـ imports. والاستثناء الذي سلسله إصدار أقدم لا يمكن قراءته من جديد.
- كسر: حدّ اسم جدول الـ migrations يتبع قاعدة البيانات بدل 63 ثابتة: PostgreSQL ‏63 بايت وSQLite بلا حد. واسم الـ migration حتى 191 حرفًا تُعدّ بنقاط Unicode. وتُنفَّذ الـ migrations بترتيب النص العادي لأسمائها.
- كسر: حُذف `DatabaseFamily` (enum عام في `org.aristonis.diwan.database.driver`). اقرأ اسم المنتج من `DriverInfo.databaseName()` واسم اللهجة من `DriverInfo.dialect()`.
- تبقى الـ migrations والـ seeding في وحدة `diwan-database` ولا توجد dependency جديدة. ولا يعتمد عليها شيء آخر في النواة.
- كسر: في النموذج الذي يحمي أي مفتاح، لم يعد الإسناد الجماعي يضبط `rowid` أو `oid`، بأي حالة أحرف، إلا إذا سمّتهما `fillable()`. يعدّهما SQLite المفتاح الأساسي. والجدول الذي فيه عمود حقيقي بهذا الاسم يجب أن يدرجه.
- كسر: إعداد `database` في SQLite الذي يبدأ بـ `:resource:` يُرفض بـ `DatabaseConfigException`. أما `url` فيُستعمل كما كُتب.
- كسر: يرفض الـ JSON codec القياسي رقمًا حرفيًا أطول من 10,000 محرف بالرمز `JSON_DECODE_FAILED`.
- كسر: إعادة بناء جدول SQLite فيه `on conflict` (غير `abort`) على قيد primary key أو unique أو not null، أو فيه foreign key من نوع `deferrable initially deferred`، تُرفض بـ `UNSUPPORTED_SCHEMA_CHANGE`. ويبقى الجدول كما كان. والتغيير الذي يحذف المفتاح أو القيد أو العمود صاحب العبارة ما زال يعمل، وكذلك التغييرات التي يجريها SQLite في مكانه. وكانت إعادة البناء تُسقط العبارة.
- كسر: عمودا نتيجة بالاسم نفسه يرميان الآن `DiwanDatabaseException` بالرمز `DUPLICATE_COLUMN_LABEL` (مفتاح السياق `column`)، لا `QueryException`، ولا يُطلَق `queryFailed`. غيّر `catch (QueryException e)` الذي كان يعالجه.
- كسر: في SQLite وAndroid، العبارة التي يختلف فيها عدد القيم عن عدد مواضعها تُرفض قبل تنفيذها بـ `DiwanDatabaseException` و`BINDING_COUNT_MISMATCH`. وكانت القيمة الناقصة تصير `NULL`، والقيمة الزائدة ترمي `QueryException`. مرّر قيمة واحدة لكل موضع.
- كسر: الرقم المربوط بعمود تاريخ في نموذج يخزّن تاريخًا أو نص وقت محلي (في `where`، أو `update` مجمّع، أو `setAttribute` على `created_at` أو `updated_at` بلا cast) كان يُرسَل كما هو. وصار الآن يرمي `DATE_VALUE_NOT_STORABLE`، إلا أن `Long` أو `Integer` على cast من نوع `timestamp` يُقرأ ثواني epoch. مرّر قيمة `java.time`، أو `String` بالشكل المخزَّن.
- تقارن أسماء المخطط (الأعمدة والفهارس) الآن مع تجاهل حالة الأحرف ASCII فقط.
- تُبلّغ `transaction_mode` غير المعروفة على Android الآن بالرسالة `must be one of deferred, immediate, exclusive`. ولا يزال `deferred` مرفوضًا على Android برسالته الخاصة.

=== "Java"
    ```java
    // Before
    try {
        migrator.run();
    } catch (DatabaseException e) {
        report(e);
    }

    // After
    try {
        migrator.run();
    } catch (DiwanException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        migrator.run()
    } catch (e: DatabaseException) {
        report(e)
    }

    // After
    try {
        migrator.run()
    } catch (e: DiwanException) {
        report(e.errorCode().code())
    }
    ```

الشيفرة التي كانت تلتقط أنواع JDK تتغيّر بالطريقة نفسها:

=== "Java"
    ```java
    // Before
    try {
        query.table("users").first().getInt("age");
    } catch (IllegalArgumentException | IllegalStateException e) {
        report(e);
    }

    // After
    try {
        query.table("users").first().getInt("age");
    } catch (DiwanDatabaseException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        query.table("users").first().getInt("age")
    } catch (e: IllegalArgumentException) {
        report(e)
    } catch (e: IllegalStateException) {
        report(e)
    }

    // After
    try {
        query.table("users").first().getInt("age")
    } catch (e: DiwanDatabaseException) {
        report(e.errorCode().code())
    }
    ```

الشيفرة التي طابقت الرمز القديم لقاعدة بيانات مشغولة تتغيّر إلى الرمز الجديد:

=== "Java"
    ```java
    // Before
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        if ("DWN-TXN-0001".equals(e.error().code())) {
            return "Please try again.";
        }
        throw e;
    }

    // After
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        if ("DWN-TXN-0001".equals(e.error().code())
                || "DWN-TXN-0002".equals(e.error().code())) {
            return "Please try again.";
        }
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        if (e.error().code() == "DWN-TXN-0001") {
            return "Please try again."
        }
        throw e
    }

    // After
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        if (e.error().code() in setOf("DWN-TXN-0001", "DWN-TXN-0002")) {
            return "Please try again."
        }
        throw e
    }
    ```

### الإعداد (كسر) { #configuration-breaking }

صار الإعداد ملف إعداد ومصدرًا. تأخذ `DatabaseConfig.from(file, env)` الملف `DatabaseConfigFile`، الذي يحمل كل مفتاح وقيمة افتراضية، و`ConfigSource` من `diwan-contracts` يجيب عن أسماء البيئة مثل `DB_HOST`. وفي 0.7.0 كان المصدر يحمل المفاتيح نفسها، مثل `database.connections.main.driver`.

قبل، في 0.7.0:

```properties
# 0.7.0: database.properties
database.default=main
database.connections.main.driver=pgsql
database.connections.main.host=db.internal
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=secret
```

بعد، في 0.8.0، على صورة متغيرات بيئة. وهذا ليس ملفًا: فالكود أدناه يقرأ بيئة العملية، ولم يعد Diwan يقرأ أي ملف properties. استعمل مصدرًا من `diwan-config`، أو حمّل الملف بنفسك.

```bash
# 0.8.0: environment variables, not a properties file
DB_CONNECTION=pgsql
DB_HOST=db.internal
DB_DATABASE=shop
DB_USERNAME=shop
DB_PASSWORD=secret
```

=== "Java"
    ```java
    // 0.7.0
    DatabaseConfig config = DatabaseConfig.from(
            LayeredConfigSource.of(
                    EnvConfigSource.system(),
                    PropertiesConfigSource.of(Path.of("database.properties"))));

    // 0.8.0: MapSource is the class from "Your own source"
    // (or take a source from diwan-config)
    DatabaseConfig config = DatabaseConfig.from(
            new DatabaseConfigFile(), new MapSource(System.getenv()));
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    val config = DatabaseConfig.from(
        LayeredConfigSource.of(
            EnvConfigSource.system(),
            PropertiesConfigSource.of(Path.of("database.properties"))))

    // 0.8.0: MapSource is the class from "Your own source"
    // (or take a source from diwan-config)
    val config = DatabaseConfig.from(DatabaseConfigFile(), MapSource(System.getenv()))
    ```

يسمّي الملف المشحون اتصالاته `sqlite` و`pgsql` و`android`. فالكود الذي يطلب `connection("main")` يجب أن يطلب الاسم الجديد، أو تحتفظ بأسمائك بنسخ الملف، انظر [تغيير الإعداد](configuration.md#changing-the-config).

ما الذي ينكسر:

- تأخذ `DatabaseConfig.from` القيمتين `(ConfigFile, ConfigSource)`، أو، لتطبيق لديه مستودع `diwan-config`، [المستودع وحده](configuration.md#with-diwan-config). وفي الصيغة الأولى لم تعد المفاتيح التي في مصدرك تُقرأ، ولا صيغة البيئة القديمة مثل `DATABASE_CONNECTIONS_MAIN_HOST`. لا تُقرأ إلا أسماء البيئة التي في ملف الإعداد.
- حُذفت من `org.aristonis.diwan.database.config` الأصناف `ConfigSource` و`MapConfigSource` و`EnvConfigSource` و`PropertiesConfigSource` و`LayeredConfigSource` و`ConfigInterpolator` و`LockWaitOption`. وتحمل الحزمة الآن `DatabaseConfigFile`. المصادر الجاهزة من نصيب `diwan-config`؛ وإلا فاكتب مصدرك كما في [مصدرك الخاص](configuration.md#your-own-source).
- حُذفت `DatabaseConfig.from(source, vars)`. لم يعد `${VAR}` يُستبدل، ولا يقرأ Diwan ملفًا ولا بيئة من تلقاء نفسه: يصل هذا النص إلى الـ driver كما كُتب.
- حُذفت `DatabaseConfig.builder()` و`DatabaseConfig.Builder` و`ConnectionConfig.builder(...)` و`ConnectionConfig.Builder`.
- حُذف `ReadSide` و`ConnectionConfig.read()`. استعمل `ConnectionConfig.readConfig()`، وهي تعيد الإعداد الذي ينتهي إليه جانب القراءة.
- حُذفت `ConnectionConfig.options()`. تقرأ `option(name, type)` خيارًا واحدًا، وتعطي `key(name)` مفتاحه الكامل.
- تعيد `ConnectionConfig.prefix()` و`strictTransactions()` و`threadBoundTransactions()` قيمة `Optional`.
- تسرد `ConnectionConfig.toString()` أسماء الخيارات لا قيمها، ولم تعد تعرض جانب القراءة.
- حُذف `PostgresConnector.DEFAULT_PORT`. والاتصال الذي بلا منفذ لا يضع منفذًا في الـ URL، ويستعمل driver الخاص بـ PostgreSQL المنفذ 5432.
- غياب `database.default` أو `driver` يرمي `DiwanContractsConfigException` من contracts بالرمز `CONFIG_KEY_MISSING`، لا `DatabaseConfigException`.
- القيمة السيئة ترمي `DiwanContractsConfigException` من contracts (`CONFIG_VALUE_INVALID`)، وهو ليس `DiwanDatabaseException`. وقواعد المدى والمفاتيح المتقاطعة ما زالت ترمي `DatabaseConfigException` (`INVALID_CONFIG`).
- القائمة أو المجموعة (map) حيث يأخذ الإعداد قيمة واحدة تُرفض بـ `CONFIG_VALUE_INVALID` مع المفتاح الكامل. والقائمة أو المجموعة الفارغة تعني غير معيّن. ومدخل الاتصال الذي هو قيمة مفردة يفشل على أنه بلا `driver`. اكتب `search_path` نصًا، مثل `tenant,public`.
- `DatabaseConfigException.key()` هو المفتاح الكامل، والرسائل تغيّرت.
- القيمة التي داخل اتصال تُفحص حين تُقرأ، لا في `from`. و`DatabaseConfig.connection(name)` لا تقرأ شيئًا، فيأتي الخطأ حين يفتح الـ manager الاتصال. والإعداد الذي لا يقرؤه الـ connector لا يُفحص.
- الإعداد الذي بلا `foreign_keys` يشغّل SQLite والمفاتيح الأجنبية مطفأة. وفي 0.7.0 كانت مشغّلة. يشغّلها `DatabaseConfigFile`؛ ونسخته يجب أن تحتفظ بالمفتاح.
- لم تعد قيمة `database` في SQLite تُقصّ. ويُرفض `url` الفارغ، ويرفض اتصال SQLite كل `url` لا يبدأ بـ `jdbc:sqlite:`، إلا حين تقدّم data source.
- تُرفض قيمة `database` في SQLite إذا حوت `?`؛ ضع إعدادات الـ driver في `url`.
- جانب القراءة في SQLite للقراءة فقط دائمًا. ووجود `open_mode` في `read.url`، أو في `url` يرثه جانب القراءة، يُرفض بـ `DatabaseConfigException`. احذفه من `read.url`. وإن احتاج `url` الكتابة إلى `open_mode`، فأعط جانب القراءة `read.url` أو `read.database` خاصًا به.
- `busy_timeout` الأكبر من 2147483647 يُرفض.
- يُرفض `host` في PostgreSQL إذا حوى محارف عنوان (`/ ? # & ; = @`) أو مسافة أو محرف تحكّم.

تُقرأ القيم كما كُتبت تمامًا، بلا قصّ للمسافات. هذه الصيغ أضيق مما كانت:

| المفتاح | المقبول قبل | المقبول الآن |
|---|---|---|
| `port` و`read.port` | `+5432` و` 5432 ` | `5432` فقط |
| `strict_transactions` و`thread_bound_transactions` | ` true ` و`TRUE` | `true` أو `false`، حالة ASCII، بلا مسافة |
| `foreign_keys` | `true` و`false` و`1` و`0` و`on` و`off` ومسافات | `true` أو `false` فقط |
| `lock_wait` | `5s` و`500ms` و`250` ومسافات وأحرف كبيرة | ميلي ثانية كاملة: `5000` |
| `busy_timeout` | `+5` و` 5 ` وأرقام غير ASCII | ميلي ثانية كاملة: `5000`، صفر أو أكثر، حتى 2147483647 |
| `transaction_mode` | مسافات وأحرف تشبه الحروف اللاتينية من كتابات أخرى | `deferred` أو `immediate` أو `exclusive`، حالة ASCII |
| `timezone` | مسافات حول الاسم | بلا قصّ: ` Asia/Dubai ` تفشل، وكذلك القيمة الفارغة |

خطوات الانتقال:

1. استبدل استيرادات `org.aristonis.diwan.database.config.ConfigSource` بـ `org.aristonis.diwan.contracts.config.ConfigSource`. النواة تجلب `diwan-contracts` معها أصلًا.
2. اختر من أين تأتي القيم: مصدر من `diwan-config`، أو مصدرك الخاص، وفيه `get` و`keys` و`snapshot` (انظر [مصدرك الخاص](configuration.md#your-own-source)). قراءة الملفات والبيئة والتطبيق الطبقي و`${VAR}` يقوم بها المصدر أو شيفرتك.
3. غيّر أسماء مفاتيحك إلى أسماء البيئة في `DatabaseConfigFile`. وإن احتجت أسماء أخرى، أو اتصالات أكثر، أو مفتاحًا بلا اسم بيئة (`prefix` و`busy_timeout` و`transaction_mode` و`search_path` و`migration_lock` و`read.*` وخياراتك الخاصة)، فانسخ الصنف ومرّر نسختك.
4. استبدل `DatabaseConfig.builder()...` بنسخة من ملف الإعداد. في الاختبارات استعمل مصدرًا مبنيًا على Map.
5. غيّر القيم: `lock_wait=5s` تصير `DB_LOCK_WAIT=5000`؛ و`foreign_keys=on` أو `1` تصير `true`؛ واحذف المسافات وعلامات الزائد. واحذف الأسطر الفارغة مثل `DB_PORT=`.
6. التقط `DiwanContractsConfigException` بجانب `DatabaseConfigException`، حول `from(...)` وحول أول استعمال للاتصال.

=== "Java"
    ```java
    // 0.7.0
    try {
        DatabaseConfig.from(source);
    } catch (DatabaseConfigException e) {
        report(e);
    }

    // 0.8.0
    try {
        DatabaseManager db = DatabaseManager.builder()
                .config(DatabaseConfig.from(new DatabaseConfigFile(), env))
                .connector(new SQLiteConnector(), new PostgresConnector())
                .build();
        db.connection();   // reads the default connection's settings; PostgreSQL is not contacted
    } catch (DiwanContractsConfigException | DatabaseConfigException e) {
        report(e);
    }
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    try {
        DatabaseConfig.from(source)
    } catch (e: DatabaseConfigException) {
        report(e)
    }

    // 0.8.0
    try {
        val db = DatabaseManager.builder()
            .config(DatabaseConfig.from(DatabaseConfigFile(), env))
            .connector(SQLiteConnector(), PostgresConnector())
            .build()
        db.connection()   // reads the default connection's settings; PostgreSQL is not contacted
    } catch (e: DiwanContractsConfigException) {
        report(e)
    } catch (e: DatabaseConfigException) {
        report(e)
    }
    ```

يقرأ الـ connector المخصص خيارًا بـ `option(name, type)`. و`pool` هو كائن إعدادات الـ connection pool عندك. اجعل القيمة الافتراضية في نسختك من ملف الإعداد، لا في الـ connector:

=== "Java"
    ```java
    // 0.7.0
    String size = config.options().get("pool_size");

    // 0.8.0
    config.option("pool_size", Integer.class).ifPresent(pool::setMaximumPoolSize);   // applied only when set
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    val size = config.options()["pool_size"]

    // 0.8.0
    config.option("pool_size", Int::class.java).ifPresent { pool.maximumPoolSize = it }   // applied only when set
    ```

### المجموعات (كسر) { #collections-breaking }

ينقل `diwan-collections` 0.2.0 بعض الأصناف. غيّر الاستيرادات، وأسماء الأصناف حيث تذكرها شيفرتك:

| قبل | بعد |
|---|---|
| `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

- صار الاستثناءان يرثان `DiwanCollectionsException`، وهو `DiwanException`. وما زالا من `RuntimeException`، وتبدأ رسائلهما بالرمز، مثل `diwan.collections.ITEM_NOT_FOUND`.
- تعيد `groupBy` كائن `EnumerableMap<K, EnumerableList<T>>` بدل `Map<K, List<T>>`. في Java صرّح بالنتيجة على أنها `EnumerableMap<K, EnumerableList<T>>` أو `Map<K, ? extends List<T>>`. شيفرة Kotlin التي تسندها إلى `Map<K, List<T>>` ما زالت تُترجم. والخريطة للقراءة فقط. أعد ترجمة الشيفرة المبنية على الإصدار السابق.
- Kotlin: على قوائم النتائج، صارت `map` و`filter` و`flatMap` و`zip` و`take` و`takeLast` و`takeWhile` و`sortedBy` و`shuffled` و`reverse` تستدعي دوال القائمة نفسها، لا دوال Kotlin. ونتائجها `EnumerableList` للقراءة فقط، فأي تعديل على النتيجة يرمي `UnsupportedOperationException`. راجع هذه المواضع:
    - لم تعد دوال lambda مضمّنة (inline). فلا تُترجَم `return` التي تخرج من الدالة المحيطة، ولا استدعاء suspend، داخل إحداها. استخدم حلقة `for`، أو استدعِ `toList()` أولاً لتعمل دوال Kotlin.
    - تعيد `reverse()` قائمة جديدة وتترك القائمة كما كانت. استعمل القيمة المعادة.
    - ترمي `take(-n)` و`takeLast(-n)` الاستثناء `DiwanCollectionsCountTooSmallException`، لا `IllegalArgumentException`. للحصول على آخر `n` عنصرًا استدعِ `takeLast(n)`.
    - ترمي `sortedBy` الاستثناء `DiwanCollectionsNullSortKeyException` حين يكون مفتاحٌ `null`.
    - تتوقف `zip(other) { a, b -> }` عند الطرف الأقصر كما كانت. ولملء الطرف الأقصر بـ `null` استدعِ `zipAll`.
- Kotlin: تعيد `partition { }` على قائمة نتائج كائن `Partition` من `diwan-collections`، لا `Pair`. ما زال `val (passed, failed) = rows.partition { ... }` يعمل؛ ويجب تغيير الشيفرة التي تقرأ `.first` و`.second` أو تخزّن `Pair`.
- تكسب قوائم النتائج `toJson()` و`toPrettyJson()`. السمات المخفية في النماذج تبقى خارج النص. ومع الـ codec المدمج يكون عنصر قائمة النماذج هو نص `Model.toJson()` نفسه. والقيمة التي لا يستطيع الكاتب كتابتها ترمي `DiwanContractsJsonEncodingException`. وفي الصفوف وقيم `pluck` يكون التاريخ والوقت وUUID و`byte[]` من هذه القيم.

### نص JSON (كسر) { #json-text-breaking }

صار `Model` من نوع `Jsonable`، وصارت النماذج وcasts الـ JSON وقوائم النتائج تكتب JSON بالطريقة نفسها. ولا يوجد migration لتشغيله: تبقى الصفوف القديمة كما هي وتُقرأ.

**النص المخزَّن خام.** كانت casts من نوع `json` و`array` و`collection` و`object`، وصيغها `encrypted:`، تكتب الأحرف غير ASCII والرموز التعبيرية كتسلسلات هروب unicode. وهي الآن تخزّن الأحرف نفسها كنص UTF-8، كما يفعل `json:unicode`. ويبقى `json:unicode` ويتصرف الآن مثل `json`؛ ولم تعد U+2028 وU+2029 تُكتب كتسلسلات هروب. وتتغيّر `toJson()` بالطريقة نفسها، فيجب تغيير أي اختبار أو عميل يقارن النص حرفيًا.

**الصفوف القديمة والجديدة مختلطة.** لا يُعاد كتابة صف قديم إلا عندما تتغيّر قيمته. والقراءة وفحص التغيّر (dirty check) يقارنان بالبنية، فيبقى الصف القديم clean مع casts الـ JSON المدمجة. أما صنف cast من عندك يكتب JSON فيحتاج إلى `equals()` على قيمته أو إلى `CastComparator`؛ وإلا فإن قراءة صف قديم تعدّه متغيّرًا ويعيد الحفظ التالي كتابته. أما حيث تقارن قاعدة البيانات النص نفسه، فصيغتا القيمة الواحدة مختلفتان:

- في SQLite، وفي عمود نصي في PostgreSQL: `=` في `where`، والفهرس الفريد (unique index)، و`group by` و`distinct` و`order by` على العمود كاملًا. وينطبق ذلك على البحث النصي فيه (`like` و`whereContains`) وعلى البحث عن صف بنصه، مثل `firstOrCreate` أو عمود التعارض في `upsert`.
- عمود `jsonb` في PostgreSQL يعدّ الصيغتين متساويتين، فلا يحتاج إلى إعادة كتابة.
- عمود `json` في PostgreSQL يحتفظ بالنص كما هو.

**قواعد بيانات PostgreSQL غير UTF8** لا تستطيع حمل أحرف خارج ترميزها، فتفشل كتابة مثل هذا الحرف حيث كان النص المهرَّب مقبولًا. افحص `show server_encoding` وانتقل إلى قاعدة بيانات UTF8 قبل الترقية.

**أعد كتابة الصفوف القديمة** حين تقارن النص المخزَّن. تحميل النموذج ثم ضبط القيمة نفسها ثم الحفظ لا يعيد كتابتها، لأن النموذج يبقى clean. حدّث كل صف بالـ query builder بدلًا من ذلك، عمودًا واحدًا في كل مرة. لا تمس الوصفة إلا الصفوف التي تحوي تسلسل هروب؛ وقد يتغيّر في هذه الصفوف شكل كتابة عدد دون قيمته (`1.0E10` يصير `1.0E+10`):

=== "Java"
    ```java
    JsonCodec codec = JsonCodec.standard();

    db.table("users").chunkById(500, rows -> {
        for (Row row : rows) {
            String stored = row.getString("options");
            if (stored == null || !stored.contains("\\u")) {
                continue;
            }
            String raw = codec.encoder().encode(codec.decode(stored));
            if (!raw.equals(stored)) {
                db.table("users")
                        .where("id", row.getLong("id"))
                        .where("options", stored)   // leaves a row that changed since it was read
                        .update(Map.of("options", raw));
            }
        }
        return true;
    });
    ```
=== "Kotlin"
    ```kotlin
    val codec = JsonCodec.standard()

    db.table("users").chunkById(500) { rows ->
        for (row in rows) {
            val stored = row.getString("options")
            if (stored == null || !stored.contains("\\u")) {
                continue
            }
            val raw = codec.encoder().encode(codec.decode(stored))
            if (raw != stored) {
                db.table("users")
                    .where("id", row.getLong("id"))
                    .where("options", stored)   // leaves a row that changed since it was read
                    .update(mapOf("options" to raw))
            }
        }
        true
    }
    ```

يتطلب `where("options", stored)` نوع عمود له `=`. في عمود `json` في PostgreSQL احذف ذلك السطر وشغّل إعادة الكتابة بينما لا يكتب أحد غيرها في العمود. والعمود الفريد الذي يحمل أصلًا صيغتي قيمة واحدة يرمي `UniqueConstraintViolationException` عند إعادة الكتابة؛ ادمج تلك الصفوف أولًا. والنص الذي لا يستطيع الـ codec قراءته أو كتابته يرمي استثناءً ويوقف التشغيل.

**قوائم النماذج في الصيغة المنسّقة (pretty)** تضع كل نموذج في سطر واحد مضغوط. أما `toPrettyJson()` لنموذج واحد فمنسّقة بالكامل.

**النص ليس آمنًا لـ HTML.** اعمل له escape قبل وضعه في صفحة HTML أو كتلة script.

**الـ codecs المخصصة.** لم يعد `JsonCodec` يكتب بنفسه، بل يعيد `org.aristonis.diwan.contracts.support.JsonEncoder`:

1. انقل `encode` إلى صنف ينفّذ `JsonEncoder`، وأضف إليه `encodePretty(Object)`، وأعده من `encoder()`. الـ codec الذي لا يملك `encoder()` لم يعد يُترجَم. وحيث كنت تستدعي `codec.encode(value)` استدعِ `codec.encoder().encode(value)`.
2. احذف `encodeUnescaped`. فقد أُزيلت من الواجهة. دالة Java الباقية بلا `@Override` ما زالت تُترجَم لكنها لا تُستدعى أبدًا؛ أما `override` في Kotlin فلم يعد يُترجَم.
3. اتبع قواعد `JsonEncoder`: اكتب قيم `Jsonable` و`Arrayable`، والتزم بحد العمق، ولا تعِد `null` أبدًا، وافشل بأخطاء JSON الخاصة بـ contracts.
4. افحص الـ encoder بـ `JsonEncoderContract` من `org.aristonis:diwan-contracts-testing`، انظر [الـ JSON codec](models.md#json-codec).

**المرفوض عند الكتابة.** صار النص الذي فيه surrogate منفرد مرفوضًا برمز `diwan.contracts.JSON_INVALID_TEXT`، وكان يُكتب قبلًا ثم تتعذّر قراءته.

**الأخطاء التي تلتقطها.** صار `JsonException` للقراءة فقط. ترمي `toJson()` أخطاء contracts، التي لا يلتقطها `catch (JsonException e)` ولا `catch (DiwanDatabaseException e)`. وكتابة cast الفاشلة ما زالت ترمي `InvalidCastException` (`CAST_FAILED`)، وسببها خطأ contracts.

=== "Java"
    ```java
    // Before
    try {
        respond(user.toJson());
    } catch (JsonException e) {
        report(e);
    }

    // After
    try {
        respond(user.toJson());
    } catch (DiwanContractsJsonEncodingException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        respond(user.toJson())
    } catch (e: JsonException) {
        report(e)
    }

    // After
    try {
        respond(user.toJson())
    } catch (e: DiwanContractsJsonEncodingException) {
        report(e.errorCode().code())
    }
    ```


### أي صف يمثل النموذج، واتصاله (كسر) { #model-row-and-connection-breaking }

طريقة عمل قواعد الاتصال: [مقارنة النماذج](models.md#comparing-models) و[النموذج يبقى على اتصاله](connections.md#a-model-stays-on-its-connection).

| قبل، في 0.7.0 | الآن | ما عليك فعله |
|---|---|---|
| النموذج المحمَّل داخل `usingConnection("tenantB", ...)` والمحفوظ بعدها كان يُكتب في قاعدة البيانات الافتراضية. وهذا في كل الإصدارات منذ 0.1.0. | يبقى على الاتصال الذي حُمّل منه أو أُدرج عليه أول مرة، حتى بعد انتهاء الكتلة أو تغيير `setDefaultConnection` للافتراضي. | لنقله استدعِ `setConnection`. وافحص قاعدة البيانات الافتراضية بحثًا عن صفوف كُتبت فيها خطأً. |
| `parent.posts().save(new Post())` على أب مربوط بـ `on(...)` كانت تكتب الابن على الاتصال الافتراضي. | يُكتب الابن على اتصال الأب ويبقى مربوطًا به، كما في `create()`. | اربط الابن بنفسك لتكتبه في مكان آخر. وبعد انتهاء معاملة، حمّل الابن المحفوظ داخلها من جديد قبل حفظه. |
| كانت `is` تقارن اسم الاتصال الذي يعلنه الصنف، فقد يتطابق تحميلان للمفتاح نفسه من قاعدتي بيانات. | تقارن الاتصال الذي يستخدمه النموذج فعلًا. | أعطِ الاتصالات المختلفة أسماء مختلفة. |
| كانت `is` على نموذج بلا مفتاح تعيد `false` حتى مع النموذج نفسه. | النموذج هو نفسه دائمًا. | لا شيء، ما لم تعتمد على `isNot` لذلك. |
| كانت `indexOf` و`lastIndexOf` على قائمة نماذج تقارنان الكائنات. | تقارنان الصفوف كما تفعل `is`، وتقبلان مفتاحًا أيضًا. | قارن بـ `==` (`===` في Kotlin) حين تقصد الكائن. |
| كانت `load` ودوال التجميع و`fresh()` على قائمة نماذج تعمل على اتصال واحد للقائمة كلها. | تعمل مرة لكل اتصال، فيأخذ كل نموذج صفوف قاعدة بياناته. | لا شيء. القائمة من قاعدة بيانات واحدة تنفذ الاستعلامات نفسها كما كانت. |
| كانت `fresh()` على قائمة فيها صنفان من النماذج تنفذ استعلامًا. | ترمي `MODEL_CLASS_MISMATCH` قبل أي استعلام. | استدعها على صنف واحد في كل مرة. |

جديد في هذا الإصدار، على قوائم النماذج: تعطي `filter` وبقية الدوال التي تعيد جزءًا من القائمة قائمة نماذج، فتعمل `contains(key)` على الناتج وتقبله `setRelation`. وتحوّل `create` و`fillAndInsert` في الاستعلام التواريخ بحسب [المنطقة الزمنية](models.md#time-zone) لاتصال الاستعلام.

### معاملة ثانية على اتصال session مرفوضة (كسر) { #a-second-transaction-on-a-session-is-refused-breaking }

داخل `session(...)`، بدء transaction على اتصال الـ session بينما تعمل transaction لهذا الاتصال يرمي الآن `diwan.database.TRANSACTION_ALREADY_ACTIVE` على كل منصة. وعلى JDBC كان يثبّت كتابات المعاملة الخارجية. استخدم للتداخل الاتصال الذي يستلمه callback المعاملة، فيكوّن savepoint:

Java:

=== "قبل"
    ```java
    db.session(s -> s.transaction(outer -> {
        outer.update("update accounts set balance = balance - 10 where id = ?", 1);
        return s.transaction(inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2));
    }));
    ```
=== "بعد"
    ```java
    db.session(s -> s.transaction(outer -> {
        outer.update("update accounts set balance = balance - 10 where id = ?", 1);
        return outer.transaction(inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2));
    }));
    ```

ونفسه في Kotlin:

=== "قبل"
    ```kotlin
    db.session { s ->
        s.transaction { outer ->
            outer.update("update accounts set balance = balance - 10 where id = ?", 1)
            s.transaction { inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2)
            }
        }
    }
    ```
=== "بعد"
    ```kotlin
    db.session { s ->
        s.transaction { outer ->
            outer.update("update accounts set balance = balance - 10 where id = ?", 1)
            outer.transaction { inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2)
            }
        }
    }
    ```

ويشمل الرفض نفسه الاستدعاء الذي يمر عبر اتصال الـ session داخل تلك المعاملة ويفتح transaction بنفسه: الكتابة في جدول يراقبه row change hook، و`truncate` أو تغيير schema يحتاج عدة جمل، و`saveOrFail()` على نموذج مرتبط باتصال الـ session، وكتابة pivot من عدة جمل مثل `sync()`. أما الاستدعاء من جملة واحدة، مثل `truncate` بجملة واحدة أو `attach()`، فيعمل داخل المعاملة الخارجية ويتراجع معها. نفّذ كل استدعاء عبر الاتصال الذي يستلمه الـ callback. وبعد انتهاء المعاملة، وفي callbacks ‏`afterCommit` الخاصة بها، يستطيع اتصال الـ session بدء المعاملة التالية.

### الـ callbacks واستدعاءات الجذر داخل معاملة جلسة (كسر) { #session-transaction-calls-breaking }

1. `afterCommit` و`afterRollback` على اتصال `session(...)` ومعاملته الخاصة تعمل ترميان الآن `diwan.database.CALLBACK_ON_WRONG_CONNECTION`. سجّلهما على `tx`.
2. مع تفعيل المعاملات الصارمة (الافتراضي) تُعدّ المعاملة التي بدأت على اتصال جلسة معاملة الخيط. فجمل الجذر، ومنها القراءات، و`session` و`transaction` و`afterCommit` و`afterRollback` على الجذر بداخلها ترمي `ROOT_CONNECTION_IN_TRANSACTION`. وكذلك `afterCommit` و`afterRollback` على الجذر داخل نطاق `beginTransaction()`. ومع إطفاء المعاملات الصارمة يشغّل الجذر الـ callback فورًا كما كان.
3. الـ migration في SQLite التي تعيد بناء جدول تشير إليه جداول أخرى تعمل داخل معاملة كهذه. اقرأ واكتب عبر الاتصال المعطى للـ migration ([Migrations](migrations.md)).
4. على SQLite وAndroid يُرفض مستمع الاستعلام الذي يستعمل الاتصال الجذر أثناء إعادة بناء جدول أو truncate لجداول مرتبطة، لأن المكتبة تفتح له معاملة جلسة. وعلى PostgreSQL ينضم إلى المعاملة.
5. النموذج الذي له مستمعات after-commit يُرفض هناك بـ `AFTER_COMMIT_UNAVAILABLE` قبل كتابة أي صف.

=== "Java"

    ```java
    db.session(session -> session.transaction(tx -> {
        tx.update("update orders set paid = 1 where id = ?", orderId);   // not db or session
        tx.afterCommit(() -> mailer.sendReceipt(orderId));
        return null;
    }));
    ```

=== "Kotlin"

    ```kotlin
    db.session { session ->
        session.transaction { tx ->
            tx.update("update orders set paid = 1 where id = ?", orderId)   // not db or session
            tx.afterCommit { mailer.sendReceipt(orderId) }
        }
    }
    ```

### النموذج المرتبط الذي له `connectionName()` يتبع محلّل أبيه (كسر) { #related-model-resolver-breaking }

كان النموذج المرتبط الذي يسمّي صنفه اتصالًا يُبحث عنه في المحلّل الافتراضي. وهو الآن يُبحث عنه في محلّل أبيه، إن كان الأب من `using(resolver)`. واسم لا يعرفه ذلك المحلّل يرمي `UNKNOWN_CONNECTION`: أضف الاتصال إلى ذلك المحلّل.

=== "Java"

    ```java
    // Invoice declares connectionName() "billing"
    User ada = User.query.using(ConnectionResolver.of(tenantDb)).findOrFail(1);
    ada.load("invoices");     // reads "billing" of tenantDb, not of the default resolver
    ```

=== "Kotlin"

    ```kotlin
    // Invoice declares connectionName() "billing"
    val ada = User.query.using(ConnectionResolver.of(tenantDb)).findOrFail(1)
    ada.load("invoices")      // reads "billing" of tenantDb, not of the default resolver
    ```

### المصانع تكتب النماذج المتداخلة على الاتصال الخارجي (كسر) { #factories-nested-connection-breaking }

مع مصنع مبني على `using(resolver)` أو `on(factory)` كانت النماذج التي ينشئها معه (`has` و`hasAttached` و`forParent` والقيم المتداخلة) ولا اتصال خاص لها تُكتب على الاتصال الافتراضي. وهي الآن تُكتب على اتصال المصنع. ولإبقاء نموذج في مكان آخر أعطِ مصنعه `connection(connection)`.

### ‏`delete` و`update` يرفضان بنودًا لا يستطيعان كتابتها (كسر) { #delete-and-update-refuse-clauses-breaking }

بلا limit أو join لا تستطيع جملة `delete` أو `update` حمل offset أكبر من 0 ولا `groupBy` ولا `having` ولا union. كان Diwan يتجاهلها ويغيّر صفوفًا أكثر مما يطابقه الاستعلام. وهو الآن يرمي `diwan.database.UNSUPPORTED_WRITE_CLAUSE`، واسم البند تحت `clause`، ولا يغيّر أي صف. أما `orderBy` وحده و`offset(0)` والاستعلام الذي فيه limit أو join فتعمل كما كانت. وينطبق هذا أيضًا على الحذف الناعم و`increment` و`touch`.

القاعدة المخصصة (custom grammar) التي ترث `QueryGrammar` وتكتب هذه البنود بنفسها يجب أن تعيد `true` من `writesFullSelect`. والتي تتجاوز `compileDelete` أو `compileUpdate` دون استدعاء `super` لا تحصل على هذا الفحص.

لتخطي صفوف بـ offset أضف limit:

=== "قبل"
    ```java
    query.table("orders").where("status", "draft")
            .orderBy("id").offset(100).delete();
    ```
=== "بعد"
    ```java
    query.table("orders").where("status", "draft")
            .orderBy("id").offset(100).limit(500).delete();
    ```

ونفسه في Kotlin:

=== "قبل"
    ```kotlin
    query.table("orders").where("status", "draft")
        .orderBy("id").offset(100).delete()
    ```
=== "بعد"
    ```kotlin
    query.table("orders").where("status", "draft")
        .orderBy("id").offset(100).limit(500).delete()
    ```

وفي حالة `groupBy` أو `having` أو union، انقل البند إلى subquery داخل `whereIn` لتبقى شروط الكتابة نفسها بسيطة. يحدّث هذا طلبات كل زبون له أكثر من خمسة طلبات:

=== "Java"
    ```java
    query.table("orders")
            .whereIn("customer_id", sub -> sub.from("orders")
                    .select("customer_id")
                    .groupBy("customer_id")
                    .havingRaw("count(*) > ?", List.of(5)))
            .update(Map.of("flagged", true));
    ```
=== "Kotlin"
    ```kotlin
    query.table("orders")
        .whereIn("customer_id") { sub ->
            sub.from("orders")
                .select("customer_id")
                .groupBy("customer_id")
                .havingRaw("count(*) > ?", listOf(5))
        }
        .update(mapOf("flagged" to true))
    ```

## من 0.6.0 إلى 0.7.0 { #060-to-070 }

لا شيء يلزم تغييره في كودك.

- يصل `diwan-contracts` عبر `diwan-database` مع `diwan-collections`. التطبيقات على module path تقرأ الاثنين عبر `requires org.aristonis.diwan.database`.
- صار `Row` و`Model` من النوع `Arrayable<String, Object>`.
- اكتسبت `Rows` و`ModelCollection` والقوائم من `pluck` و`values` و`modelKeys` الدوال `findFirst(Predicate)` و`findLast()` و`lastWhere(Predicate)` و`firstOrFail()` و`sole()` و`containsWhere(Predicate)` و`doesntContainWhere(Predicate)` و`isNotEmpty()` و`search(Predicate)`.
- أنواع المجموعات (`Enumerable` و`EnumerableList` و`AbstractEnumerableList`) تأتي الآن من الوحدة `diwan-collections`، بأسماء الحزم نفسها والسلوك نفسه.

## من 0.5.0 إلى 0.6.0 { #050-to-060 }

### نتائج الاستعلام صارت `Rows` و`Row` (كسر) { #query-results-are-rows-and-row-breaking }

الدوال التي كانت تعيد الصفوف خرائط (maps) تعيد الآن أنواع نتائج للقراءة فقط.

| أين | قبل | بعد |
|---|---|---|
| `get()` | `List<Map<String, Object>>` | `Rows` |
| `first()` و`find(id)` | `Optional<Map<String, Object>>` | `Optional<Row>` |
| الـ callback في `chunk` و`chunkById` و`chunkByIdDesc` | `Predicate<List<Map<String, Object>>>` | `Predicate<Rows>` |
| الـ callback في `each` و`eachById` | `Predicate<Map<String, Object>>` | `Predicate<Row>` |
| المحوّل في `chunkMap` | `Function<Map<String, Object>, T>` | `Function<Row, T>` |
| `lazy` و`lazyById` و`lazyByIdDesc` | `Iterable<Map<String, Object>>` | `Enumerable<Row>` |
| `cursor()` | `QueryCursor<Map<String, Object>>` | `QueryCursor<Row>` |
| `items()` في `SimplePage` و`LengthAwarePage` و`CursorPage` | `List<Map<String, Object>>` | `Rows` |
| `Connection.select(...)` | `List<Map<String, Object>>` | `Rows` |
| `Connection.selectOne(...)` | `Optional<Map<String, Object>>` | `Optional<Row>` |
| `Connection.cursor(...)` | `QueryCursor<Map<String, Object>>` | `QueryCursor<Row>` |

سلوكان يختلفان:

1. قراءة عمود غير موجود في الصف ترمي `IllegalArgumentException`. وكانت الخريطة تعيد `null`.
   تحقق أولًا بـ `row.has(column)`.
2. صفوف الـ cursor للقراءة فقط. الصفوف القادمة من cursor ليست خرائط يمكنك تعديلها.

دون تغيير: `value` و`scalar` و`pluck` وكل دوال الكتابة (يظل الإدراج والتحديث والـ upsert يأخذ خرائط)
وخرائط خصائص الـ factory و`toMap()` في النموذج.

خطوات الترحيل:

1. غيّر النوع المعلن إلى `Rows` أو `Row`، أو استعمل `var`. الـ `Rows` قائمة `List<Row>` للقراءة فقط، فيعمل
   التكرار و`size()` و`get(i)` و`stream()` كما كان.
2. استبدل تحويلات النوع في `row.get("id")` بدوال جلب مُنمَّطة مثل `row.getLong("id")` و`row.getString("name")`.
   انظر [صفوف النتيجة](query-builder.md#result-rows).
3. حيث يحتاج الكود خريطة عادية، استعمل `row.toMap()` لصف واحد أو `rows.toMaps()` لكلها.
4. الكود الذي كان يعدّل قائمة أو خريطة معادة يرمي الآن `UnsupportedOperationException`. انسخها أولًا
   بـ `rows.toList()` أو `new LinkedHashMap<>(row.toMap())`.
5. الكود الذي كان يعتمد على `null` لعمود غير موجود يتحقق بـ `row.has(column)`.

### القراءة الكسولة والـ cursor و`pluck` تعيد أنواع `Enumerable` (كسر) { #lazy-reads-cursors-and-pluck-return-enumerable-types-breaking }

- تعيد `lazy` و`lazyById` و`lazyByIdDesc` كائن `Enumerable` (وكانت تعيد `Iterable`). كل حلقة أو تحويل يشغّل
  الاستعلام من جديد.
- الـ `QueryCursor` هو `Enumerable` يُقرأ مرة واحدة. أي دالة واحدة هي القراءة، وتغلقه `isEmpty()` و`findFirst()`،
  لذلك `if (!cursor.isEmpty()) cursor.toList()` ترمي استثناءً.
- تعيد `pluck(column)` و`Rows.values(column)` و`modelKeys()` كائن `EnumerableList<Object>` (وكانت تعيد
  `List<Object>`).

صار `ModelCollection` يرفض الآن كل استدعاء تعديل، حتى لو لم يغيّر شيئًا (مثل `clear()` على نتيجة فارغة، أو `addAll` بقائمة فارغة، أو `removeIf` لا تطابق شيئًا).

كود Java الذي يكتفي بالتكرار على هذه القيم أو قراءتها يُترجم دون تغيير. أعد ترجمة (recompile) كودك على 0.6.0.
انظر [صفوف النتيجة](query-builder.md#result-rows).

في Kotlin: لـ `Rows` و`ModelCollection` وقوائم `pluck` و`values` و`modelKeys` دالة `count()` خاصة بها تعيد `Long` (في Kotlin تُستعمل دالة الصنف نفسه قبل الدالة القياسية). استعمل `size` للحصول على `Int`. أما `first()` و`firstOrNull()` في Kotlin على هذه القوائم فتعملان كما كانتا.

### استدعاءات الجذر داخل المعاملة تنضم إليها الآن (كسر) { #root-calls-inside-a-transaction-now-join-it-breaking }

استدعاء `transaction(...)` على اتصال الجذر (root connection) يربط الخيط (thread) الذي استدعاه افتراضيًا.
استدعاءات الجذر من ذلك الخيط (النماذج والاستعلامات والعلاقات) تعمل الآن داخل المعاملة. هذا يغيّر
سلوكًا موثقًا، ولم تُزل أي دالة:

1. مع تفعيل المعاملات الصارمة (strict transactions)، لا يرمي هذا الاستدعاء استثناءً بعد الآن. بل ينضم إلى المعاملة.
2. مع `strict_transactions=false`، لم تعد الكتابة على الجذر داخل المعاملة تُثبَّت في جلستها الخاصة.
   بل تُلغى مع المعاملة (rollback).
3. مستمعو ما بعد التثبيت (after-commit) لهذه الكتابة ينتظرون تثبيت المعاملة الخارجية الأخيرة.
4. أحداث الاستعلام من هذه الاستدعاءات تُبلغ عن مستوى المعاملة بدلًا من 0.
5. استدعاء `transaction(cb, options)` على الجذر من داخل معاملة على الخيط نفسه صار نقطة حفظ
   (savepoint). خيار مهلة القفل في هذا الاستدعاء يرمي `IllegalStateException`. كان الاستدعاء سابقًا
   يعمل على جلسته الخاصة. قيم `attempts` الأكبر من 1 تُتجاهل، فلا تعيد المحاولة إلا المعاملة الخارجية الأخيرة.
6. استدعاء `session(cb)` على الجذر من داخل معاملة يعمل على جلسة المعاملة.
7. استدعاء `afterCommit(...)` على الجذر من داخل معاملة تربط الخيط ينتظر تثبيت المعاملة الخارجية الأخيرة بدلًا من
   التنفيذ فورًا.

للإبقاء على السلوك القديم، أوقف الربط بـ `thread_bound_transactions=false` تحت
`database.connections.<name>`، أو على الـ builder:

=== "Java"

    ```java
    Connection connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)
        .build();
    ```

=== "Kotlin"

    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)
        .build()
    ```

خطوات الترحيل إذا أبقيت الربط مفعّلًا:

1. للإبقاء على سجل تدقيق (audit row) خارج المعاملة، اكتبه على اتصال ثانٍ، أو في دالة رد
   `afterRollback` أو `afterCommit`.
2. احذف حلول `strict_transactions=false` التي وُجدت فقط للسماح للنماذج بالحفظ داخل المعاملة.
3. الاختبارات التي تتوقع خطأ الوضع الصارم تبني اتصالها مع إيقاف الربط.
4. العمل المُسلَّم إلى executor داخل المعاملة يعمل خارجها. مرّر `tx` إلى ذلك العمل.
5. في Kotlin، أبقِ نقاط التعليق (suspension points) خارج كتلة المعاملة.
6. استدعاءات الجذر داخل نطاق `beginTransaction()` ما زالت تتبع القواعد القديمة: الوضع الصارم يرفضها،
   لذا مرّر النطاق. انقل هذا الكود إلى `transaction(cb)` إن أردت الانضمام الضمني.
   ومن 0.8.0 يشمل الرفض أيضًا `afterCommit` و`afterRollback` على الجذر، والمعاملات التي بدأت
   على اتصال `session(...)`؛ انظر قسم 0.7.0 إلى 0.8.0.

### إزالة دوال البحث التي تأخذ علَم boolean (كسر) { #search-overloads-with-a-boolean-flag-are-removed-breaking }

كسر في المصدر وفي الـ binary. أُزيلت دوال البحث التي تأخذ `boolean caseSensitive`، وأُزيلت معها
`searchPattern(String, SearchWhere.Anchor, boolean)`. استخدم بدلًا منها الدوال التي تأخذ `SearchOptions`،
وهي تأخذ العمود والقيمة نفسيهما مع وسيط `SearchOptions`. الشيفرة المترجمة على 0.5.0 ترمي `NoSuchMethodError`
وقت التشغيل إلى أن تُعاد ترجمتها.

الأعضاء السبعة والعشرون المُزالة:

- `Builder`: 12 دالة `(String, String, boolean)`: `whereContains` و`orWhereContains`
  و`whereNotContains` و`orWhereNotContains` و`whereStartsWith` و`orWhereStartsWith`
  و`whereNotStartsWith` و`orWhereNotStartsWith` و`whereEndsWith` و`orWhereEndsWith`
  و`whereNotEndsWith` و`orWhereNotEndsWith`.
- `EloquentBuilder`: الدوال الاثنتا عشرة نفسها.
- `searchPattern(String, SearchWhere.Anchor, boolean)` في قواعد الاستعلام (query grammar)
  و`SQLiteQueryGrammar` و`PostgresQueryGrammar`.

خطوات الترحيل:

1. استبدل `true` بـ `SearchOptions.caseSensitive()`.
2. استبدل `false` بـ `SearchOptions.DEFAULT`، أو احذف الوسيط، فصيغة الوسيطين تستخدم القيمة الافتراضية.
3. إذا كان الخيار متغيرًا، استخدم `SearchOptions.DEFAULT.withCaseSensitive(flag)`.
4. أعد ترجمة كل الشيفرة المبنية على 0.5.0.
5. إذا كانت قاعدة مخصصة (custom grammar) تتجاوز `searchPattern`، فانقلها إلى صيغة `SearchOptions`
   وضع عليها `@Override`.

```java
import org.aristonis.diwan.database.query.SearchOptions;

// 0.5.0
query.whereContains("email", "@example", true);
query.whereStartsWith("name", "A", false);

// 0.6.0
query.whereContains("email", "@example", SearchOptions.caseSensitive());
query.whereStartsWith("name", "A");
```

القواعد المخصصة تحتاج التغيير نفسه. كانت القاعدة تتجاوز صيغة `boolean`:

```java
// 0.5.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, boolean caseSensitive) {
    return super.searchPattern(value, anchor, caseSensitive);
}
```

وبعد التغيير تتجاوز صيغة `SearchOptions`:

```java
// 0.6.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, SearchOptions options) {
    return super.searchPattern(value, anchor, options);
}
```

تحذير: الصنف الذي ما زال يعلن `searchPattern(String, SearchWhere.Anchor, boolean)` بلا `@Override`
يُترجم على 0.6.0، لكن هذه الدالة لا تُستدعى أبدًا. فالـ builder يستدعي صيغة `SearchOptions`،
فيمر البحث عبر الدالة الموروثة. احذف دالة `boolean`، وأعلن صيغة `SearchOptions` مع `@Override`
ليفحصها المترجم مقابل توقيع الأساس.

### إعادة محاولة فشل التسلسل عند الـ commit (كسر) { #a-serialization-failure-at-commit-is-retried-breaking }

مع `attempts` أكبر من 1، صار الـ `COMMIT` الذي يفشل بحالة SQL `40001` (فشل التسلسل) يعيد تشغيل
الـ callback كله، كما يحدث مع العبارة الفاشلة. يرفعه PostgreSQL عند الـ commit تحت `SERIALIZABLE`،
وقد ألغى المعاملة قبلها، فلم يُحفظ شيء. في السابق كان أي `COMMIT` فاشل يُرمى فورًا. أما أعطال
الـ commit الأخرى، مثل انقطاع الاتصال، فلا يُعاد تشغيلها أبدًا. هذا يغيّر سلوكًا موثقًا، ولا تُحذف
أي دالة.

خطوات الترحيل:

1. الآثار الجانبية خارج قاعدة البيانات داخل الـ callback (استدعاء HTTP، رسالة، ملف) تتكرر الآن
   في هذه الإعادة أيضًا. انقل هذا العمل إلى callback من نوع `afterCommit`، أو اجعله آمنًا للتكرار.
2. للإبقاء على السلوك القديم في معاملة واحدة، شغّلها بمحاولة واحدة: `transaction(cb)` أو
   `TransactionOptions.attempts(1)`، وعالج فشل `40001` بنفسك.

### يُطلق `softDeleted` فقط عندما يتغيّر صف (كسر) { #softdeleted-fires-only-when-a-row-changed-breaking }

الحذف المؤقت للنموذج يُطلق الحدث `softDeleted` الآن فقط عندما يغيّر الـ `UPDATE` صفًا. إذا كان الصف
غير موجود أصلًا، تستمر `deleting` و`deleted` في الإطلاق، ويبقى `delete()` يعيد `true`، لكن
`softDeleted` لا يُطلق. قبل 0.6.0 كان يُطلق في تلك الحالة أيضًا. هذا يغيّر سلوكًا موثقًا، ولا تُحذف
أي دالة.

خطوات الترحيل:

1. أي listener يجب أن يعمل عند الحذف المؤقت لصف غير موجود أصلًا يستمع إلى `deleted` بدلًا من ذلك.

### `or` المعلن في العلاقة يُجمَّع (كسر) { #a-relations-own-or-is-grouped-breaking }

شروط `where` المعلنة على العلاقة (`where` و`orWhere` و`wherePivot` و`orWherePivot`) تُضاف كمجموعة واحدة بعد شرط الأب كلما احتوت على `or`. العلاقة المعلنة بـ `.where("published", true).orWhere("pinned", true)` تنفذ `... and ("published" = ? or "pinned" = ?)`. القراءة الكسولة والتحميل المسبق و`has` و`whereHas` وعائلة `withCount` كلها تتبع ذلك، فلا تشمل نتائجها وأعدادها صفوف آباء آخرين. هذا يغيّر سلوكًا موثقًا، ولم تُزل أي دالة.

من يتأثر: العلاقات المعلنة بـ `orWhere` أو `orWherePivot` التي اعتمدت على المطابقة الواسعة. هذا نادر وغالبًا خطأ.

خطوات الترحيل:

1. الشيفرة الصحيحة لا تحتاج شيئًا.
2. للإبقاء على مطابقة واسعة، ضع الشرط على الاستعلام الخارجي بدل العلاقة.

### `pluck` و`value` في الموديل تقرآن عبر الـ casts (كسر) { #model-pluck-and-value-read-through-casts-breaking }

في الـ query builder الخاص بالموديل، تعيد `pluck(column)` و`pluck(column, key)` و`value(column)` الآن القيم كما يقرؤها `get()`: عبر الـ accessor، وإلا الـ cast، لاسم العمود في النتيجة. انظر [القيم المسحوبة تُقرأ عبر الـ casts](models.md#plucked-values-read-through-casts). الـ query builder نفسه لم يتغيّر: تبقى `pluck` و`value` فيه خامًا.

من يتأثر: الكود الذي توقّع نصوصًا أو أرقامًا خامًا من `pluck` أو `value` في الموديل، مثل مقارنة عمود enum cast بنص.

خطوات الترحيل:

1. قارن مع نوع الـ cast (الـ enum لعمود enum cast).
2. للحصول على قيم الـ driver الخام استدعِ `toBase().pluck(...)` أو `toBase().value(...)`.

### إعادة تسمية الـ aliases في SQL المولَّد (كسر) { #generated-sql-aliases-are-renamed-breaking }

تغيّرت أسماء الـ aliases التي يكتبها Diwan في SQL. الجدول المرتبط في استعلام الوجود لعلاقة ذاتية (`has` و`whereHas` و`withCount` وبقية الدوال التجميعية، وربط `belongsToMany` الذاتي) صار اسمه `diwan_self_N` بدل `laravel_reserved_N`، و`N` يبدأ من 0 لكل استعلام خارجي. وعمود المفتاح الأول المخفي في `hasOneThrough` و`hasManyThrough` صار `diwan_through_key` بدل `laravel_through_key`. ولا يظهر في الموديلات كـ attribute. التأثير على الـ SQL الخام فقط.

=== "قبل"
    ```java
    categories.query().has("children")
        .whereRaw("laravel_reserved_0.active = ?", true);
    ```
=== "بعد"
    ```java
    categories.query().has("children")
        .whereRaw("diwan_self_0.active = ?", true);
    ```

خطوات الترحيل:

1. ابحث في شيفرتك عن `laravel_reserved_` و`laravel_through_key`.
2. استبدل كل واحد بـ `diwan_self_` (بالرقم نفسه) أو `diwan_through_key`.
3. حدّث الاختبارات التي تقارن الـ SQL المولَّد أو سجل الاستعلامات أو تأكيدات SQL إلى الأسماء الجديدة.

### تغييرات سلوك أصغر { #smaller-behaviour-changes }

- على SQLite، يحصل عمود boolean جديد على check يسمح بـ 0 و1 فقط. أعمدة boolean الموجودة، حتى عند إعادة بناء الجدول، تبقى كما كانت. الكود الذي يخزّن قيمًا أخرى في عمود boolean جديد يفشل الآن.
- لم يعد انقطاع الاتصال ذو SQL state `08P01` أو `08004` يُعاد محاولته افتراضيًا (`RetryPolicy.DEFAULT`). اضبط `RetryPolicy` عبر `ConnectionBuilder.retryPolicy` لتغيير ذلك.
- على اتصال له جهة قراءة، تعيد `Schema.connection()` جهة الكتابة، فترى قراءات المخطط الكتابات فورًا. بلا جهة قراءة لا يتغيّر شيء.
- تُسقط `Connection.session(callback)` الـ session بدل إعادتها حين تبقى معاملة لم تبدأها المكتبة (`BEGIN` خام عبر `statement` أو `unprepared`) مفتوحة بعد عودة الـ callback.

## من 0.3.0 إلى 0.4.0 { #030-to-040 }

متوافق في المصدر. تعيد `index()` و`unique()` الآن `IndexDefinition` بدل `void`، فالشيفرة التي تتجاهل القيمة المُرجعة تُترجم كما هي. أما الشيفرة المترجمة على 0.3.0 فيجب إعادة ترجمتها، لأن توقيع الدالة تغيّر في الـ bytecode.

## من 0.2.0 إلى 0.3.0 { #020-to-030 }

لا حاجة لتغيير الشيفرة: الإصدار 0.3.0 يضيف واجهات فقط. تغيّر سلوك واحد قد يلاحظه اختبار:

- كل رسالة خطأ من المشغّل أو الاستعلام تنتهي الآن بخطأ Diwan، مثل
  `[DWN-CST-0001 unique violation: users_email_unique (email)]`. لا شيء يُستبدل: النص الأصلي و`sqlState()` و`vendorCode()` و`kinds()` و`databaseMessage()` كما هي. الاختبار الذي يقارن الرسالة كاملة يفشل؛ طابِق بدايتها، أو اقرأ `error().code()` بدلًا من ذلك.

## من 0.1.0 إلى 0.2.0 { #010-to-020 }

لا يلزم أي تغيير في الكود: الإصدار 0.2.0 يضيف واجهات فقط. تغيّر سلوك أربعة أشياء بطريقة قد يلاحظها اختبار:

- على SQLite صار `lock(LockStrength.NO_KEY_UPDATE)` و`lock(LockStrength.KEY_SHARE)` يعملان دون أن يكتبا شيئًا، كبقية قوى القفل، ولم يعودا يرميان استثناءً.
- رسالة `DriverException` تحتفظ بنصها القديم، وقد تضيف بعده `: ` مع الأنواع التي تعرّفها Diwan، واسم رمز النتيجة على SQLite. طابِق بداية الرسالة لا الرسالة كلها.
- رسالة `MigrationChecksumException` تنصح الآن بإرجاع الـ migration كما كانت، و`repairChecksums` للاسترداد فقط.
- خيار `busy_timeout`، إذا ضُبط، يسري الآن على ملفات قواعد SQLite أيضًا، فينتظر الكاتب المشغول تلك المدة بدل الثواني الثلاث الافتراضية للمشغّل.
