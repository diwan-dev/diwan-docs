# Android

تعمل Diwan على Android 9 (API 28) وما بعده عبر `diwan-database-android`. هو driver (مشغّل) فوق `SQLiteDatabase` الخاصة بـ Android،
فيعمل schema builder (باني المخطط) والـ migrations وquery builder (باني الاستعلامات) والنماذج كما على سطح المكتب. الوحدة JAR عادي بلا اعتماد خارجي وقت التشغيل.

=== "Gradle (Kotlin)"
    ```kotlin
    implementation("org.aristonis:diwan-database:0.8.0")
    implementation("org.aristonis:diwan-database-android:0.8.0")
    implementation("org.aristonis:diwan-database-sqlite:0.8.0")
    implementation("org.aristonis:diwan-database-eloquent:0.8.0")   // only if you use models
    ```
=== "Gradle (Groovy)"
    ```groovy
    implementation 'org.aristonis:diwan-database:0.8.0'
    implementation 'org.aristonis:diwan-database-android:0.8.0'
    implementation 'org.aristonis:diwan-database-sqlite:0.8.0'
    implementation 'org.aristonis:diwan-database-eloquent:0.8.0'   // only if you use models
    ```
=== "Maven"
    ```xml
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-android</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-sqlite</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-eloquent</artifactId>
        <version>0.8.0</version>
    </dependency>
    <!-- only if you use models -->
    ```

يصل `diwan-collections` و`diwan-contracts` عبر `diwan-database`، فلا تضف أسطر اعتماديات (dependency) أخرى. لا حاجة إلى module descriptor على Android.

## إعداد الـ driver { #set-up-the-driver }

مرّر `SQLiteOpenHelper` ودع الـ driver يفتح قاعدة البيانات عند أول استعمال، أو مرّر `SQLiteDatabase` مفتوحة:

=== "Java"
    ```java
    public final class AppDb extends SQLiteOpenHelper {
        AppDb(Context context) { super(context, "app.db", null, 1); }

        @Override public void onConfigure(SQLiteDatabase db) {
            db.setForeignKeyConstraintsEnabled(true);   // Android leaves foreign keys off
            db.enableWriteAheadLogging();
        }
        @Override public void onCreate(SQLiteDatabase db) { }
        @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }
    }

    Map<String, String> env = new HashMap<>();
    env.put("DB_CONNECTION", "android");
    env.put("DB_LOCK_WAIT", "5000");

    DatabaseConfig config = DatabaseConfig.from(new DatabaseConfigFile(), new MapSource(env));

    DatabaseManager manager = DatabaseManager.builder()
            .config(config)
            .connector(AndroidConnector.of(() -> new AppDb(context), SQLiteQuery::of, SQLiteSchema::of))
            .build();

    Migrator.of(manager, "android").migrations(migrations).build().run();
    QueryFactory db = manager.query();
    ```
=== "Kotlin"
    ```kotlin
    class AppDb(context: Context) : SQLiteOpenHelper(context, "app.db", null, 1) {
        override fun onConfigure(db: SQLiteDatabase) {
            db.setForeignKeyConstraintsEnabled(true)   // Android leaves foreign keys off
            db.enableWriteAheadLogging()
        }
        override fun onCreate(db: SQLiteDatabase) { }
        override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) { }
    }

    val env = mapOf(
        "DB_CONNECTION" to "android",
        "DB_LOCK_WAIT" to "5000",
    )

    val config = DatabaseConfig.from(DatabaseConfigFile(), MapSource(env))

    val manager = DatabaseManager.builder()
        .config(config)
        .connector(AndroidConnector.of({ AppDb(context) }, SQLiteQuery::of, SQLiteSchema::of))
        .build()

    Migrator.of(manager, "android").migrations(migrations).build().run()
    val db = manager.query()
    ```

يحمل `DatabaseConfigFile` كل مفتاح وقيمته الافتراضية. تكفي `DB_CONNECTION=android` للاتصال. ويأتي مسار قاعدة البيانات من `SQLiteOpenHelper` الخاص بك، فلا يُضبط مسار ولا url.

تطبيق Android يضبط هذه القيم في الكود، لا في بيئة العملية (process environment). لذلك `MapSource` هنا هو `ConfigSource` الذي تكتبه بنفسك، انظر [الإعدادات](configuration.md).

قيمة `DB_LOCK_WAIT` بالميلي ثانية كاملة، ويمكن تركها. وليس لـ `transaction_mode` اسم env. لضبطها انسخ `DatabaseConfigFile` إلى تطبيقك، وغيّر اتصال `android`، ومرّر نسختك إلى `from`. القيمة على Android هي `immediate` أو `exclusive`، و`deferred` مرفوضة.

تفتح `of(SQLiteOpenHelper)` قاعدة البيانات عند أول استدعاء يحتاجها، وهذا الاستدعاء يشغّل `onCreate` أو `onUpgrade` في الـ helper.
اجعل الاستدعاء الأول خارج الـ main thread (خيط تنفيذ). لا يغلق الـ driver قاعدة البيانات أبدًا؛ تطبيقك يملكها.

تأخذ `AndroidConnector.of(...)` الـ factories الخاصة بالـ grammar مرة واحدة هنا. بعد ذلك يطلب كودك من الـ manager الدوال `query()` و`schema()` و`Migrator.of(manager, name)` ولا يذكر أي صنف grammar. ابنِ أول اتصال خارج الـ main thread.

بدون manager ابنِ `Connection` بـ `Connection.builder().name("app").driver(AndroidSqliteDriver.of(new AppDb(context))).build()` واستعمل `SQLiteSchema.of(connection)` و`SQLiteQuery.of(connection)`.

كل المفاتيح: [Configuration](configuration.md)

## تبنّي ملف قاعدة بيانات Room موجود { #adopt-an-existing-room-database-file }

التطبيق الذي لديه أصلًا ملف قاعدة بيانات فيه بيانات المستخدمين يستطيع أن يدع Diwan تستعمل الملف نفسه. لا يُنسخ شيء ولا يُحوَّل:
يفتح الـ helper الملف وتعمل Diwan فوقه.

- **الـ helper يملك `user_version`.** تمرّر Diwan الـ `SQLiteOpenHelper` الخاص بك كما هو، ولا تقرأ `user_version` ولا تكتبه، فيبقى رقم الإصدار لك.
- **افتح الملف بالاسم نفسه وبإصدار يساوي آخر إصدار كُتب به الملف أو يزيد عليه.** تستدعي Android الدالة `onDowngrade` عند إصدار أقل، و`onDowngrade` الافتراضية ترمي استثناء.
- **اترك `onCreate` و`onUpgrade` فارغتين.** من الآن تملك الـ migrations الخاصة بـ Diwan المخطط.
- **اجعل أول migration خط أساس (baseline).** احمِ كل إنشاء بـ `hasTable` كي تبقى الجداول الموجودة في الملف كما هي. التثبيت الجديد لا جداول فيه، فتنشئها الـ migration. الـ migrations اللاحقة تغيّر المخطط كالمعتاد.

=== "Java"
    ```java
    public final class AppDb extends SQLiteOpenHelper {
        // The old file name; 7 is the version the file was last opened with.
        AppDb(Context context) { super(context, "app.db", null, 7); }

        @Override public void onConfigure(SQLiteDatabase db) {
            db.setForeignKeyConstraintsEnabled(true);
            db.enableWriteAheadLogging();
        }
        @Override public void onCreate(SQLiteDatabase db) { }
        @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }
    }

    final class Baseline extends Migration {
        @Override public String name() { return "2026_12_01_000000_baseline"; }

        @Override public void up(Schema schema) {
            if (!schema.hasTable("notes")) {
                schema.create("notes", table -> {
                    table.id();
                    table.string("title");
                });
            }
        }
        @Override public void down(Schema schema) { }
    }
    ```
=== "Kotlin"
    ```kotlin
    class AppDb(context: Context) : SQLiteOpenHelper(context, "app.db", null, 7) {
        override fun onConfigure(db: SQLiteDatabase) {
            db.setForeignKeyConstraintsEnabled(true)
            db.enableWriteAheadLogging()
        }
        override fun onCreate(db: SQLiteDatabase) { }
        override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) { }
    }

    class Baseline : Migration() {
        override fun name() = "2026_12_01_000000_baseline"

        override fun up(schema: Schema) {
            if (!schema.hasTable("notes")) {
                schema.create("notes") { table ->
                    table.id()
                    table.string("title")
                }
            }
        }
        override fun down(schema: Schema) { }
    }
    ```

ابنِ الـ manager كما في [إعداد الـ driver](#set-up-the-driver) وشغّل الـ migrator مع `Baseline` في القائمة.

### الجدول `room_master_table` { #the-room_master_table-table }

يحتفظ Room بجدول للمحاسبة اسمه `room_master_table` في ملفاته. تعامله Diwan جدولًا داخليًا:

- اتركه كما هو ما دام Room قادرًا على فتح الملف.
- احذفه حين يغيب Room عن التطبيق، في migration لاحقة.
- فحص المخطط (`getTables`) لا يسرده. يُعامل جدولًا داخليًا مثل `android_metadata` والأسماء التي تبدأ بـ `sqlite_` والجداول الظلّية (shadow tables) لجداول FTS وR-Tree الافتراضية.
- الدالة `dropAllTables` والدالة `Migrator.fresh()` والـ `RefreshDatabase` (يشغّل `Migrator.fresh()` مرة واحدة في كل تشغيل للاختبارات) تتركه في مكانه وتحذف بقية جداولك. احذفه بالاسم (`schema.drop("room_master_table")`) حين لا يعود Room يفتح الملف.
- تضيف Diwan جدول الـ migrations الخاص بها، واسمه `migrations` افتراضيًا، إلى الملف المعتمد. جدول Room بهذا الاسم سيتعارض معه.

## الـ threads { #threading }

يربط Android الـ transaction (معاملة) بالـ thread الذي بدأها. تسجّل Diwan ذلك الـ thread وترفض الـ commit (تثبيت المعاملة) أو الـ rollback (تراجع) أو الإغلاق من thread آخر،
فأبقِ callback (دالة يستدعيها النظام) الـ `transaction(...)` كاملًا على thread واحد. لا تبدّل سياق coroutine ولا تسلّم العمل إلى executor داخله.
والـ cursor (مؤشر يقرأ الصفوف واحدًا واحدًا) كذلك: استعمله من الـ thread الذي فتحه فقط.

شغّل عمل قاعدة البيانات خارج الـ main thread. لا تنقله Diwan عنك.
لمساعدات coroutines التي تفعل ذلك، انظر [Kotlin coroutines وFlow](kotlin.md).

## نوافذ الـ cursor والقراءات الكبيرة { #cursor-windows-and-large-reads }

يقرأ Android الصفوف عبر نوافذ (windows) بحجم 2 MB تقريبًا، وتقرأ Diwan النتائج كاملة في الذاكرة إلا عبر `cursor()`. للجداول الكبيرة:

- قسّم القراءة بـ `limit`، أو استعمل `chunkById` و`lazyById`.
- تجنّب `cursor()` على جدول يتغيّر أثناء القراءة. تُعاد تعبئة النافذة بتشغيل الاستعلام من جديد، فقد تُتخطى صفوف متغيّرة أو تتكرر.
- أبعد الـ blobs الكبيرة عن الصفوف التي تستعلم عنها بالجملة.

## الـ Write-ahead logging { #write-ahead-logging }

يبدأ Diwan معاملات Android بـ `beginTransaction` الحصرية (exclusive)، أو بـ `beginTransactionNonExclusive` إذا ضبط الاتصال `transaction_mode` على `immediate` (انظر [الاتصالات](connections.md)). بلا write-ahead logging (WAL، سجل الكتابة المسبقة) تمنع transaction طويلة القراءات من threads أخرى.
استدعِ `enableWriteAheadLogging()` في `onConfigure` كما أعلاه، وأبقِ المعاملات قصيرة.

## المفاتيح الأجنبية المؤجلة والـ commit { #deferred-foreign-keys-and-commit }

عندما يكون `defer_foreign_keys` و`foreign_keys` مفعّلين، يشغّل `commit()` أولًا `PRAGMA foreign_key_check`. ويحدث هذا عند الـ commit الخارجي فقط. إذا وجد الفحص مفتاحًا مكسورًا، تُعاد المعاملة إلى الوراء (rollback) ولا يبقى منها أي كتابة، ويرمي الـ commit `DriverException` من نوع المفتاح الأجنبي يسمّي الجدول الابن. بعد ذلك يستطيع الاتصال بدء معاملة جديدة.

القيود:

- المفتاح المعلن `DEFERRABLE INITIALLY DEFERRED` في DDL الخام لا يُفحص، لأن الفحص يعمل فقط عندما يكون `defer_foreign_keys` مفعّلًا.
- الفحص يمسح قاعدة البيانات كلها. صف يتيم بقي من قبل المعاملة يُفشل الـ commit أيضًا.

## تغييرات الصفوف { #row-changes }

تعمل [row change hooks](connections.md#row-changes) (خطّافات الصفوف) على Android أيضًا. ولا ترى Diwan إلا كتاباتها: فالكتابة التي يجريها كودك مباشرة على `SQLiteDatabase` أو عبر Room لا تُرى، فأبلغ عنها بـ `tablesChanged`، انظر [SQL الخام وتغييرات الصفوف](connections.md#raw-sql-and-row-changes).

## ما يحتاج Android أحدث { #what-needs-a-newer-android }

يأتي Android بنسخة SQLite خاصة به، ونسختها تتبع مستوى الـ API.

| الميزة | تحتاج | على Android أقدم |
|---|---|---|
| `upsert` (في query builder والنماذج) | SQLite 3.24، أي API 30 | `DiwanDatabaseException` تسمّي النسخة، قبل أي SQL |
| right join | SQLite 3.39، أي API 34 | خطأ SQLite نفسه ضمن `QueryException` |
| تفاصيل الأعمدة في `getColumns` (معلومات الأعمدة المولَّدة) | SQLite 3.26 | قائمة أعمدة عادية دون معلومات التوليد |
| `insertOrIgnore` و`updateOrInsert` | أي نسخة | تعمل |

`updateOrInsert` تقرأ ثم تكتب وليست ذرّية (atomic). على API 28 و29 اكتب قراءة ثم كتابة داخل transaction بدل `upsert`.

## الأعداد العشرية والتواريخ { #decimals-and-dates }

عمود `decimal` له numeric affinity، فتُقرأ `10.10` على أنها العدد `10.1` من نوع double. للقيم الدقيقة استعمل عمودًا صحيحًا بمقياس ثابت، أو نصًا بتدريج ثابت.
تُخزَّن التواريخ نصًا بصيغة `yyyy-MM-dd HH:mm:ss`، والـ `Instant` نصًا بتوقيت UTC أو ميكروثواني صحيحة، كما في SQLite على سطح المكتب.
قيمة `OffsetTime` المربوطة تُخزَّن نصًا بتوقيت UTC بصيغة `HH:mm:ss+00:00`، على الاثنين.

## سجل الاستعلامات للتصحيح { #debug-query-log }

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("app").driver(androidDriver).queryLogLimit(200).build();
    if (BuildConfig.DEBUG) {
        connection.events().enableQueryLog();
    }
    for (LoggedQuery entry : connection.events().getQueryLog()) {
        Log.d("diwan", entry.sql() + " " + entry.bindings());
    }
    ```
=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("app").driver(androidDriver).queryLogLimit(200).build()
    if (BuildConfig.DEBUG) {
        connection.events().enableQueryLog()
    }
    for (entry in connection.events().queryLog) {
        Log.d("diwan", "${entry.sql()} ${entry.bindings()}")
    }
    ```

## R8 وProGuard { #r8-and-proguard }

لا تستعمل Diwan reflection (الانعكاس في Java)، وتجد الـ migrations من القائمة التي تعطيها لـ `Migrator` لا بالمسح. الشيء الوحيد الذي قد يكسره R8 (أدوات تصغير الكود وتشويشه في Android) هو قيمة افتراضية
مشتقة من اسم صنف. افعل أحد أمرين:

- مرّر الأسماء صراحةً. تجاوز `table()` في كل نموذج، وأعطِ العلاقات مفاتيحها الأجنبية وجدول pivot (جدول الربط في علاقة متعدد لمتعدد) وأسماء `chaperone`.
- أو احتفظ بأسماء أصناف النماذج:

```
-keepnames class * extends org.aristonis.diwan.database.eloquent.Model
```

سمِّ كل migration (تهجير قاعدة البيانات) بنص ثابت في `name()` (مثل `2026_10_31_000000_create_users_table`) ولا تشتقه من اسم الصنف. ولا تستعمل الـ bytecode المترجم لاكتشاف
migration معدَّلة؛ استعمل `checksum()` بدلًا من ذلك، انظر [التهجيرات](migrations.md).

على Android تستدعي `toMap()` و`push()` و`touchOwners()` نفسها تعاودًا بمقدار مستوى لكل طبقة من الرسم المحمَّل. قد تفيض سلسلة عميقة جدًا في stack صغير،
فحمّلها على أجزاء.

انظر أيضًا [البدء](getting-started.md) و[الاتصالات](connections.md).
