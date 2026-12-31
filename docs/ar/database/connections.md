# الاتصالات والمعاملات { #connections-and-transactions }

`Connection` يرسل SQL إلى قاعدة بيانات واحدة. و`DatabaseManager` يبني اتصالات مُسمّاة من الإعدادات. وكلاهما آمن للمشاركة بين الخيوط (threads).

## DatabaseManager { #databasemanager }

يقرأ الـ manager [إعدادًا](configuration.md) مصنوعًا من ملف إعداد و`ConfigSource`، ويبني كل اتصال عند أول طلب، مرة واحدة لكل اسم حتى مع الاستدعاءات المتزامنة.

يطلب كودك من الـ manager ما يحتاجه ولا يذكر صنف driver أبدًا: `manager.query()` تعيد `QueryFactory` و`manager.schema()` تعيد `Schema` و`Migrator.of(manager, name)` تعيد `Migrator.Builder`، وكلها تُبنى من إعداد `driver` للاتصال. الانتقال من SQLite إلى PostgreSQL تغيير في الإعداد فقط.

لهذا المثال أسماء اتصالات خاصة به، فيستعمل نسخة من ملف الإعداد، وهي `ShopConfigFile` الواردة في [اتصالان](configuration.md#two-connections): اتصال PostgreSQL اسمه `main` واتصال SQLite اسمه `cache`.

=== "Java"

    ```java
    ConfigSource env = new MapSource(Map.of(      // your own source
            "DB_HOST", "db.internal",
            "DB_DATABASE", "shop",
            "DB_USERNAME", "shop",
            "DB_PASSWORD", System.getenv("DB_PASSWORD"),   // never in the source
            "DB_SSLMODE", "verify-full",
            "CACHE_DATABASE", "/var/lib/shop/cache.db"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(new ShopConfigFile(), env))
            .connector(new PostgresConnector(), new SQLiteConnector())
            .build();

    QueryFactory shop = db.query();          // default connection
    Schema cache = db.schema("cache");       // built on first use
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf(      // your own source
        "DB_HOST" to "db.internal",
        "DB_DATABASE" to "shop",
        "DB_USERNAME" to "shop",
        "DB_PASSWORD" to System.getenv("DB_PASSWORD"),   // never in the source
        "DB_SSLMODE" to "verify-full",
        "CACHE_DATABASE" to "/var/lib/shop/cache.db"))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(ShopConfigFile(), env))
        .connector(PostgresConnector(), SQLiteConnector())
        .build()

    val shop = db.query()          // default connection
    val cache = db.schema("cache") // built on first use
    ```

دوال وصول أخرى: `connection(name)` و`usingConnection(name, work)` و`getConnections()` و`hasConnection(name)` و`setDefaultConnection(name)`. اسم غير معروف أو driver (مشغّل) بلا connector (موصّل) يرمي `DiwanDatabaseException` يسرد الأسماء المعروفة.

### النموذج يبقى على اتصاله { #a-model-stays-on-its-connection }

منذ 0.8.0 يبقى [النموذج](models.md) الذي يأخذ اتصاله من `ConnectionResolver` على الاتصال الذي حُمّل منه، أو أُدرج عليه أول مرة. مع `ConnectionResolver.of(db)` كمحلّل افتراضي، يظل النموذج المحمَّل داخل `usingConnection` يُحفظ هناك بعد انتهاء الكتلة:

=== "Java"
    ```java
    User ada = db.usingConnection("tenantB", () -> User.query.findOrFail(1));
    ada.setAttribute("name", "Ada Lovelace");
    ada.save();      // written to tenantB, not to the default connection
    ```
=== "Kotlin"
    ```kotlin
    val ada = db.usingConnection("tenantB", Supplier { User.query.findOrFail(1) })
    ada.setAttribute("name", "Ada Lovelace")
    ada.save()       // written to tenantB, not to the default connection
    ```

- تستخدم `delete` و`refresh` و`fresh` والعلاقات، والأبناء المُنشَؤون أو المحفوظون عبر علاقة، الاتصال نفسه.
- النموذج الجديد الذي لم يُحفظ بعد يتبع الاتصال الافتراضي لحظة حفظه. ويحتفظ الاستعلام بالاتصال الذي بُني عليه، حتى لو نُفذ لاحقًا. وتحتفظ `replicate()` باتصال مصدرها.
- `setDefaultConnection(name)` لا تنقل أي نموذج محمَّل مسبقًا؛ النماذج والاستعلامات الجديدة تتبعها.
- `setConnection` و`on(...)` تتقدمان على ما سبق. وفيما عدا ذلك يستخدم الصنف الذي يعرّف `connectionName()` ذلك الاسم دائمًا.
- الابن الجديد المحفوظ عبر علاقة لأب مربوط بـ `on(...)` يُكتب على اتصال الأب ويبقى مربوطًا به. إن كان اتصال معاملة، فحمّل الابن من جديد لتحفظه بعد انتهاء المعاملة. والأب الذي له محلّل خاص (`using(resolver)`) يعطي المحلّل لهذا الابن أيضًا. أما الأب الذي يحدد صنفه `connectionName()` فلا يمرر شيئًا: أعط الصنف المرتبط `connectionName()` نفسه.
- النموذج المرتبط الذي يعرّف صنفه `connectionName()` يُبحث عن اسمه في محلّل (resolver) أبيه. ومع أب من `using(resolver)` يشمل هذا قراءات العلاقات وكتاباتها على أي عمق، و`fresh()` و`load()`، وكذلك بعد `using(resolver).on(tx)`، و`setConnection` يبقي المحلّل. واسم لا يعرفه ذلك المحلّل يرمي `UNKNOWN_CONNECTION`. و`using(resolver).on(factory)` يبقي المحلّل أيضًا. أما الأب الذي لم يكن له محلّل قط، أي المربوط بـ `on(factory)` وحدها، فليس له محلّل، فتستعمل هذه النماذج المرتبطة المحلّل الافتراضي.
- إن لم يعرف محلّل ثُبّت لاحقًا هذا الاسم، رمى النموذج `DiwanDatabaseException` بالرمز `UNKNOWN_CONNECTION`.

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

### مفاتيح الإعداد { #configuration-keys }

كل المفاتيح تبدأ بـ `database.`. والاتصال هو `database.connections.<name>.<key>`. وفي `DatabaseConfigFile` الاتصالات `sqlite` و`pgsql` و`android`، وهو يقرأ أسماء بيئة مثل `DB_HOST`.

كل المفاتيح: [Configuration](configuration.md)

| المفتاح | المعنى |
|---|---|
| `database.default` | اسم الاتصال الافتراضي. مطلوب. يقرأ الملف المشحون `DB_CONNECTION`، وقيمته `sqlite` حين لا يُعيَّن. |
| `driver` | `sqlite` أو `pgsql` أو `android`: connector مسجَّل. |
| `url` | عنوان JDBC كامل. يحل محل `host` و`port` و`database`. |
| `host` و`port` و`database` | في الملف المشحون `host` افتراضيه `127.0.0.1` و`port` افتراضيه 5432 مع `pgsql`. ومع `sqlite` يكون `database` مسار ملف أو `:memory:`. |
| `username` و`password` | كلمة المرور تُقنَّع (masked) أينما طُبعت الإعدادات. |
| `prefix` | بادئة الجداول، فارغة افتراضيًا. |
| `thread_bound_transactions` | `true` افتراضيًا. القيمة `false` تمنع استدعاءات الاتصال الجذر من الانضمام إلى معاملة الخيط. انظر [الخيوط](#threads). |
| `strict_transactions` | `true` افتراضيًا. تُرفض استدعاءات الاتصال الجذر من داخل معاملة لا يرتبط بها الخيط. انظر [المعاملات الصارمة](#strict-transactions). |
| `sqlite`: `foreign_keys` و`busy_timeout` و`transaction_mode` | الملف المشحون يشغّل المفاتيح الأجنبية؛ والنسخة التي بلا `foreign_keys` تعمل وهي مطفأة. و`busy_timeout` هو مدة انتظار الجلسة للقفل بالميلي ثانية. و`transaction_mode` قيمته `deferred` (الافتراضية) أو `immediate` أو `exclusive`. انظر [خيارات SQLite](#sqlite-options). |
| `lock_wait` | مدة انتظار الجملة للقفل بالميلي ثانية كاملة (`5000` تعني 5 ثوانٍ). انظر [انتظار القفل](#lock-wait). |
| `pgsql`: `sslmode` و`search_path` (أو `schema`) | تُمرَّر إلى العنوان باسم `sslmode` و`currentSchema`. |
| `timezone` | منطقة زمنية اختيارية لأوقات الجدار في قاعدة البيانات، مثل `Asia/Dubai`، لكل driver. وعلى `pgsql` تضبط أيضًا منطقة الجلسة. معطّلة افتراضيًا. انظر [الإعدادات](configuration.md#connection-keys-all-drivers). |

أي مفتاح آخر هو خيار للـ connector، انظر [الـ connectors المخصصة](configuration.md#custom-connectors). والقيم تُستعمل كما كُتبت تمامًا، بلا قصّ للفراغات ولا توسيع لـ `${VAR}`. والقيمة السيئة ترمي `DatabaseConfigException` أو `DiwanContractsConfigException` من contracts؛ وكلاهما يسمّي المفتاح ولا يذكر القيمة أبدًا. والقيمة التي داخل اتصال تُفحص حين يقرؤها الـ connector عند فتح الاتصال. انظر [متى تُفحص القيمة](configuration.md#when-a-value-is-checked).

تأتي القيم من ملف إعداد و`ConfigSource` تمرّرهما إلى `DatabaseConfig.from(file, env)`. انظر [ملف الإعداد](configuration.md#the-config-file)؛ واكتب مصدرك كما في [مصدرك الخاص](configuration.md#your-own-source)، أو خذ واحدًا من حزمة `diwan-config`. والتطبيق الذي يحفظ كل إعداداته في مستودع `diwan-config` واحد يمرّره وحده، انظر [مع diwan-config](configuration.md#with-diwan-config).

### مضيفا القراءة والكتابة (read and write hosts) { #read-and-write-hosts }

يمكن أن يرسل الاتصال القراءات العادية إلى قاعدة بيانات ثانية، مثل نسخة قراءة (replica)، بينما تذهب كل كتابة إلى القاعدة الرئيسة. سمِّ جانب القراءة تحت `read.`. لا يعطي `DatabaseConfigFile` هذه المفاتيح قيمة، فيستعمل هذا المثال نسخة تقرأ مضيف النسخة من `DB_READ_HOST`:

=== "Java"

    ```java
    public class ReplicaConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> read = new LinkedHashMap<>();
            read.put("host", env.getString("DB_READ_HOST").orElse(null));   // not set: no read side

            Map<String, Object> pgsql = new LinkedHashMap<>();
            pgsql.put("driver", "pgsql");
            pgsql.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            pgsql.put("port", env.getString("DB_PORT").orElse("5432"));
            pgsql.put("database", env.getString("DB_DATABASE").orElse(null));
            pgsql.put("username", env.getString("DB_USERNAME").orElse(null));
            pgsql.put("password", env.getString("DB_PASSWORD").orElse(null));
            pgsql.put("read", read);

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("pgsql", pgsql);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("pgsql"));
            values.put("connections", connections);
            return values;
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    class ReplicaConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val read = linkedMapOf<String, Any?>(
                "host" to env.getString("DB_READ_HOST").orElse(null),   // not set: no read side
            )

            val pgsql = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "read" to read,
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("pgsql"),
                "connections" to linkedMapOf("pgsql" to pgsql),
            )
        }
    }
    ```

ثم أعطها القيم:

=== "Java"

    ```java
    ConfigSource env = new MapSource(Map.of(
            "DB_HOST", "primary.internal",
            "DB_DATABASE", "shop",
            "DB_USERNAME", "shop",
            "DB_PASSWORD", System.getenv("DB_PASSWORD"),   // never in the source
            "DB_READ_HOST", "replica.internal"));

    DatabaseConfig config = DatabaseConfig.from(new ReplicaConfigFile(), env);
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf(
        "DB_HOST" to "primary.internal",
        "DB_DATABASE" to "shop",
        "DB_USERNAME" to "shop",
        "DB_PASSWORD" to System.getenv("DB_PASSWORD"),   // never in the source
        "DB_READ_HOST" to "replica.internal"))

    val config = DatabaseConfig.from(ReplicaConfigFile(), env)
    ```

المفاتيح هي `read.host` و`read.port` و`read.database` و`read.username` و`read.password` و`read.url`. وكلمة مرور القراءة تُقنَّع (masked) أينما طُبعت الإعدادات. أي مفتاح آخر تحت `read.` يُرفض بـ `DatabaseConfigException` يسمّي الاتصال والمفتاح. انظر [الإعدادات](configuration.md#read-side-keys).

كل قيمة لا تذكرها تؤخذ من الاتصال نفسه، فالمثال أعلاه يقرأ بالقاعدة والمستخدم وكلمة المرور نفسها. ويبقى `url` الأساسي فقط إذا لم يضع جانب القراءة أيًّا من `url` و`host` و`port` و`database`؛ فإن وضع واحدًا منها بنى جانب القراءة عنوانه بنفسه. و`ConnectionConfig.readConfig()` تعيد الإعداد الذي ينتهي إليه جانب القراءة على هيئة `Optional<ConnectionConfig>` (فارغ إن لم يوجد جانب قراءة).


تعمل الجملة على جانب القراءة فقط عندما تتحقق الشروط كلها:

- هي `select` أو `selectOne` أو `scalar` أو `cursor`، ويبدأ الـ SQL بالكلمة `select` (التعليقات والمسافات وقوس الفتح قبلها لا تمنع ذلك).
- هي خارج المعاملة والجلسة (`session`) والخيط المرتبط بمعاملة.
- ليست استعلام builder مقفلًا (فيه جملة قفل).
- لم يُعلَّم نطاق الكتابة اللاصقة (sticky scope) للخيط، انظر أدناه.

كل ما عدا ذلك يعمل على جانب الكتابة: `insert` و`update` و`delete` و`affectingStatement` و`statement` و`unprepared`، وكذلك قراءات الـ schema (introspection) و`truncate`، مع أنها تقرأ فقط أو تبدو قراءات. والجملة التي تفشل في التنفيذ لا تُعلّم النطاق. وبدون جانب قراءة تعمل كل الجمل على المصدر الواحد.

القراءة التي تلي كتابة قد لا ترى أثرها، لأن النسخة تتأخر عن القاعدة الرئيسة. تُبقي `stickyWrites` قراءات وحدة عمل واحدة على جانب الكتابة بعد أن تكتب تلك الوحدة:

=== "Java"

    ```java
    Connection db = ...;
    Row saved = db.stickyWrites(scope -> {
        scope.insert("insert into users (name) values (?)", "Ada");
        return scope.selectOne("select * from users where name = ?", "Ada")
                .orElseThrow();                    // reads the write side, sees the new row
    });
    ```

=== "Kotlin"

    ```kotlin
    val db: Connection = ...
    val saved = db.stickyWrites { scope ->
        scope.insert("insert into users (name) values (?)", "Ada")
        scope.selectOne("select * from users where name = ?", "Ada")
            .orElseThrow()                    // reads the write side, sees the new row
    }
    ```

قبل أول كتابة في النطاق تبقى القراءات على جانب القراءة. وبمجرد أن تنجح أي جملة على جانب الكتابة تذهب كل قراءة لاحقة في ذلك النطاق إلى هناك أيضًا. والمعاملة أو الجلسة المفتوحة داخل النطاق تُعلّمه عند تنفيذ جملة ناجحة ليست `select` عادية. والتراجع (rollback) لا يزيل العلامة. النطاقات تتداخل، ولكل خيط نطاقه. وعلى اتصال بلا جانب قراءة تكتفي `stickyWrites` بتشغيل الـ callback.

محاذير:

- `select nextval(...)` الخام يبدأ بالكلمة `select`، فيعمل على جانب القراءة. واستدعاء sequence على النسخة يفشل أو يعطي نتيجة خاطئة. نفّذه داخل معاملة، أو في نطاق لاصق بعد كتابة.
- إذا سقطت قاعدة القراءة فكل قراءة عادية تفشل. لا يعود Diwan إلى جانب الكتابة أبدًا، لأن ذلك قد يرسل حمل القراءة إلى القاعدة الرئيسة دون علمك. وفشل الفتح لا يُعاد. أما الاتصال المفقود أثناء قراءة فيُعاد مرة واحدة على الجانب نفسه.
- على SQLite فحص `sqlite_version()` هو `select` عادي، فيقرأ ملف القراءة.
- حدث المستمع (listener) قد يسمّي اتصال جانب الكتابة مصدرًا له، حتى للجملة التي جرت على جانب القراءة.
- مع `threadBoundTransactions(false)` و`strictTransactions(false)`، أو في callback يعمل على خيط آخر، لا يكون الخيط مرتبطًا بالمعاملة. وقراءاته تتبع قاعدة القراءة العادية وقد تصل إلى جانب القراءة.
- النطاق اللاصق يخص الخيط الذي استدعى `stickyWrites`. والعمل المسلَّم إلى خيط آخر (executor أو `CompletableFuture`) لا يحمل النطاق، فتتبع قراءاته قاعدة القراءة العادية حتى بعد كتابة.
- المعاملة أو الجلسة المفتوحة قبل النطاق لا تُعلّمه، حتى لو نفّذت كتابات داخله. وحدها المفتوحة داخل النطاق تُعلّمه.

بدون manager أعطِ `ConnectionBuilder` مصدرًا ثانيًا. ويمكن أن يكون pool مثل الأساسي:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(primaryPool)
            .readDataSource(replicaPool)     // or readDriver(driver)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(primaryPool)
        .readDataSource(replicaPool)     // or readDriver(driver)
        .build()
    ```

اضبط مصدر قراءة واحدًا فقط. الاستدعاء الثاني لـ `readDriver` أو `readDataSource` يرمي `DiwanDatabaseException` ("a read driver source is already set"). والـ pool الذي تمرّره تغلقه أنت.

ملاحظات حسب الـ driver:

- SQLite: جانب القراءة ملف ثانٍ. وجانب القراءة في الذاكرة (in-memory) مرفوض بـ `DatabaseConfigException` يسمّي المفتاح. وجانب الكتابة في الذاكرة لا يمكن أن يكون له جانب قراءة.
- SQLite: جانب القراءة يُفتح للقراءة فقط (read-only) دائمًا، فالملف غير الموجود يفشل ولا يُنشأ. ووجود `open_mode` في `read.url`، أو في `url` يرثه جانب القراءة، يُرفض بـ `DatabaseConfigException` يسمّي المفتاح الكامل. وعلى جانب الكتابة يُستعمل `open_mode` الذي في `url` كما هو. والـ `url` الخاص بالقراءة يجب أن يكون `jdbc:sqlite:` url.
- Android: يرفض أي جانب قراءة بـ `DatabaseConfigException` يسمّي المفتاح.

### خيارات SQLite { #sqlite-options }

يحدد `transaction_mode` طريقة بدء المعاملة: `deferred` أو `immediate` أو `exclusive`، بأي حالة أحرف. وليس له اسم بيئة: اضبطه في [نسختك من ملف الإعداد](configuration.md#changing-the-config). إن لم يُضبط فالافتراضي هو افتراضي المشغّل (driver)، أي `deferred`. يمرّر Diwan القيمة إلى المشغّل في العنوان، إلا إذا كان العنوان يذكرها.

يقرأ مشغّلا SQLite، مشغّل JVM ومشغّل Android، هذا الخيار عبر النوع المشترك `SqliteTransactionMode`.

استعمل `immediate` عندما تقرأ المعاملات صفًا ثم تحدّثه. معاملتان كهاتين تحت `deferred` تقرآن أولًا. والثانية التي تكتب تفشل فورًا بخطأ busy، ولا يفيد `busy_timeout` لأن القفل الذي تحتاجه لا يؤخذ إلا عند التحديث. تحت `immediate` تأخذ المعاملة قفل الكتابة عند بدايتها، فتنتظر الثانية حتى `busy_timeout` ثم تتابع.

يُمرَّر `busy_timeout` إلى قواعد الملفات أيضًا إذا ضُبط. وإن لم يُضبط فقاعدة الملف تبقى على مهلة المشغّل نفسه، وقاعدة الذاكرة تنتظر 30000 ms.

الـ `DataSource` الذي تقدّمه يُستعمل كما هو. لا يبني Diwan له عنوانًا، فلا تنطبق `foreign_keys` ولا `transaction_mode` ولا `busy_timeout`.

على Android يختار الخيار نفسه الاستدعاء الذي يبدأ المعاملة. بلا ضبط أو مع `exclusive` يُستعمل `beginTransaction()`. ومع `immediate` يُستعمل `beginTransactionNonExclusive()`. أما `deferred` فيُرفض عند فتح الاتصال، لأن Android لا يستطيع بدء معاملة deferred. في وضع WAL يتشابه `immediate` و`exclusive`. وAndroid يرتّب الكتّاب في طابور داخل التطبيق الواحد أصلًا، فـ`immediate` هناك يطابق في الغالب سلوك JDBC.

على Android أضف `diwan-database-android` و`diwan-database-sqlite` (انظر [Android](android.md))، ثم استعمل اتصال `android` المشحون بـ `DB_CONNECTION=android` (انظر [مصدرك الخاص](configuration.md#your-own-source) لمعرفة `MapSource`):

=== "Java"

    ```java
    ConfigSource env = new MapSource(Collections.singletonMap("DB_CONNECTION", "android"));
    DatabaseConfig config = DatabaseConfig.from(new DatabaseConfigFile(), env);

    DatabaseManager db = DatabaseManager.builder()
            .config(config)
            .connector(AndroidConnector.of(() -> helper, SQLiteQuery::of, SQLiteSchema::of))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf("DB_CONNECTION" to "android"))
    val config = DatabaseConfig.from(DatabaseConfigFile(), env)

    val db = DatabaseManager.builder()
        .config(config)
        .connector(AndroidConnector.of({ helper }, SQLiteQuery::of, SQLiteSchema::of))
        .build()
    ```

### انتظار القفل (lock wait) { #lock-wait }

يحدد `lock_wait` كم تنتظر الجلسة القفل قبل أن تستسلم. اكتبه بالميلي ثانية كاملة: `5000` تعني 5 ثوانٍ. والمدى من 1 إلى 2147483647. وأي صيغة أخرى، مثل `5s`، ترمي `DiwanContractsConfigException` من contracts.

تقرؤه الاتصالات المشحونة من `DB_LOCK_WAIT`:

```properties
DB_LOCK_WAIT=5000
```

- PostgreSQL: يُطبَّق عند اتصال الجلسة، كخيار بدء pgjdbc ‏`-c lock_timeout`. وقيمة `options` التي تضعها أنت تبقى، ويُضاف إليها `lock_wait`.
- SQLite: هو الإعداد نفسه `busy_timeout`. وضبط الاثنين بقيمتين مختلفتين خطأ.
- Android: يُطبَّق بـ `PRAGMA busy_timeout`.

الانتظار الذي تنتهي مدته يرمي `QueryException` تعيد `isConcurrencyFailure()` فيه `true`.

في SQLite، يُعدّ `SQLITE_BUSY_SNAPSHOT` و`SQLITE_BUSY_RECOVERY` فشل تزامن (`diwan.database.CONCURRENCY_FAILURE`)، لا انتهاء مهلة انتظار قفل: لم يُنتظر أي قفل.

الحدود:

- على PostgreSQL يحدّ هذا الخيار كل انتظار قفل في الجلسة، بما فيه DDL الذي يشغّله الـ migration. أما قفل الـ migration نفسه فمستثنى. اتركه بلا ضبط على اتصال يشغّل migrations طويلة، أو أعطِ الـ migration اتصالًا خاصًا.
- قد يرفض PgBouncer في وضع transaction pooling معامل البدء `options`. استعمل هناك `TransactionOptions.lockWait(...)` (انظر [انتظار القفل لكل transaction](#lock-wait-per-transaction)).

ترتيب الأسبقية، من الأقوى: الجملة (`lock(strength, Duration)`)، ثم خيار الـ transaction، ثم مفتاح الإعداد هذا، ثم الافتراضي في قاعدة البيانات.

### دورة الحياة { #lifecycle }

!!! warning "ابنِ الـ manager مرة واحدة"
    ابنِ `DatabaseManager` مرة واحدة عند بدء التطبيق، وشاركه، وأغلقه عند الإيقاف (هو `AutoCloseable`). وإن استعملت النماذج (models) فاستدعِ `ConnectionResolver.setDefault(...)` مرة واحدة أيضًا؛ فهو من وحدة eloquent (انظر [النماذج](models.md)). كل manager يحتفظ بذاكرة مؤقتة خاصة به للاتصالات المبنية لكل اسم. فمع data source supplier يبني كل manager pool خاصًا به، وبدونه تفتح كل جلسة اتصالًا فعليًا خاصًا بها. والـ manager الذي يُبنى لكل طلب أو لكل خطوة في حلقة ولا يُغلق يُبقي اتصالاته مفتوحة، فتنمو الذاكرة وتبلغ قاعدة البيانات حدّ الاتصالات.

- `purge(name)` و`disconnect(name)` يُسقطان الاتصال المبني ويغلقان ما يملكه. الاستدعاء التالي يبني اتصالًا جديدًا.
- `reconnect(name)` يفعل purge ثم يعيد `Connection` جديدًا.
- `close()` يُنهي كل شيء. بعده يرمي كل استدعاء `DiwanDatabaseException`. استعمل الـ manager داخل try-with-resources (بنية Java لإغلاق المورد تلقائيًا) في الاختبارات.
- لا تفعل purge لاتصال يشغّل عبارة الآن.
- الاتصال الذي بناه الـ manager لا يمسك اتصال قراءة بين الاستدعاءات، فلا يبقى لـ `purge(name)` و`close()` ما يغلقانه في جانب القراءة. أما الـ pool الذي مرّرته إلى `readDataSource` في `Connection` بنيته بنفسك فتغلقه أنت.
- قاعدة SQLite في الذاكرة تستعمل اتصالًا حقيقيًا واحدًا يُعار لجلسة واحدة في كل مرة. والجلسة الثانية على الخيط نفسه تنتظر `busy_timeout` كاملًا ثم تفشل بالرمز `diwan.database.CONNECTION_UNAVAILABLE`.

## بدون manager { #without-a-manager }

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)        // any javax.sql.DataSource, pooled or not
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)        // any javax.sql.DataSource, pooled or not
        .build()
    ```

!!! warning "ابنِ الاتصال مرة واحدة"
    ابنِ الاتصال الجذر مرة واحدة عند البدء وشاركه، فهو آمن للمشاركة بين الخيوط. كل استدعاء لـ `build()` يعيد اتصالًا جديدًا. و`Connection` ليس فيه `close()`، فأغلق عند الإيقاف الـ data source الذي أعطيته له. والاتصال الذي يُبنى لكل طلب أو لكل خطوة في حلقة على data source خاص به يُبقي ذلك المصدر مفتوحًا، فتبلغ قاعدة البيانات حدّ الاتصالات.

| دالة الـ builder (باني الكائن) | الأثر |
|---|---|
| `name(String)` | الاسم الظاهر في الأخطاء والأحداث. |
| `dataSource(DataSource)` | مصدر JDBC (واجهة Java للاتصال بقواعد البيانات). استعمل `driver(Driver)` بدلًا منه على Android، أو `connectionProvider(...)` داخل Spring. |
| `dialect(JdbcDialect)` | قواعد قاعدة البيانات لمنتج JDBC. تختار Diwan لهجة من اسم المنتج إن لم تضبطها؛ انظر [لهجة قاعدة البيانات](#database-dialect). |
| `tablePrefix(String)` | حروف وأرقام وشرطة سفلية فقط. لا يُعاد كتابة SQL الخام أبدًا. |
| `showBindingsInErrors(boolean)` | مُطفأ افتراضيًا. انظر [الأخطاء](errors.md). |
| `threadBoundTransactions(boolean)` | مُفعّل افتراضيًا: استدعاءات الاتصال الجذر من خيط داخل معاملة تنضم إليها. انظر [الخيوط](#threads). |
| `strictTransactions(boolean)` | مفعّل افتراضيًا. يرفض استدعاءات الجذر من خيط داخل معاملة لهذا الاتصال لا يرتبط بها. انظر [المعاملات الصارمة](#strict-transactions). |
| `listener(ConnectionListener)` | يضيف مستمعًا (listener). |
| `queryLogLimit(int)` | حجم سجل الاستعلامات، 1000 افتراضيًا. |
| `onCleanupFailure(Consumer<Throwable>)` | يستلم فشل إرجاع الاتصال بعد نجاح العمل. الافتراضي يكتب تحذيرًا في السجل. |
| `retryPolicy(RetryPolicy)` | يقرر هل يُعاد الاستدعاء الفاشل. `RetryPolicy.DEFAULT` إن لم تضبطها؛ و`null` ترمي استثناء. انظر [سياسة إعادة المحاولة](#retry-policy). |

الدوال التي تستدعيها عليه:

| تريد أن | استدعِ |
|---|---|
| تشغّل أي عبارة | `statement` و`unprepared` (SQL خام بلا bindings) |
| تغيّر صفوفًا وتأخذ العدد | `insert` و`update` و`delete` و`affectingStatement` |
| تقرأ صفوفًا | `select` (كل الصفوف كـ `Rows`) و`selectOne` (أول `Row` أو فارغ) و`scalar` (قيمة واحدة أو فارغ) و`cursor` (بث قيم `Row`) |
| تجمّع عملًا | `transaction(callback)` و`beginTransaction()` |
| ترى SQL دون تشغيله | `pretend(callback)` |

كل استدعاء خارج المعاملة يستعير اتصالًا من الـ pool (مجمّع الاتصالات) ويعيده قبل أن ينتهي الاستدعاء. وترمي `scalar` الاستثناء `MultipleColumnsSelectedException` إذا كان في الصف أكثر من عمود.

النتيجة التي فيها عمودان بالاسم نفسه تُرفض بـ `DiwanDatabaseException` برمز `diwan.database.DUPLICATE_COLUMN_LABEL` (مفتاح السياق `column`). أعطِ الأعمدة أسماء مستعارة (alias) مختلفة. ولا يُطلَق حدث `queryFailed` لها.

في SQLite وAndroid، العبارة التي يختلف فيها عدد القيم عن عدد مواضعها (placeholders) تُرفض قبل تنفيذها بـ `DiwanDatabaseException` برمز `diwan.database.BINDING_COUNT_MISMATCH` (مفتاحا السياق `expected` و`actual`).

للحصول على الـ factories من `Connection` بنيته بنفسك، استعمل وحدة الـ grammar مباشرة: `SQLiteQuery.of(db)` و`SQLiteSchema.of(db)`، أو `PostgresQuery.of(db)` و`PostgresSchema.of(db)`.

### لهجة قاعدة البيانات (database dialect) { #database-dialect }

تحمل اللهجة (dialect) قواعد قاعدة بيانات واحدة لا يغطيها معيار JDBC: كيف تُقرأ الأخطاء، وكيف يعمل انتظار القفل، وكيف يُضبط مستوى عزل المعاملة. تختار Diwan اللهجة من اسم منتج JDBC عند فتح أول جلسة. لدى Diwan لهجات لـ SQLite وPostgreSQL. والمنتج الذي لا لهجة له يأخذ اللهجة العامة (generic)، وهي تقرأ الأخطاء بمعيار SQLSTATE القياسي وحده.

لضبط اللهجة بنفسك، مثلًا حين لا يطابق اسم المنتج ما تتوقعه، مرّرها إلى الـ builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(dialect)              // a JdbcDialect; replaces the one picked from the product name
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(dialect)              // a JdbcDialect; replaces the one picked from the product name
        .build()
    ```

ترتيب `dialect(...)` و`dataSource(...)` لا يهم، وتنطبق اللهجة على مصدر القراءة أيضًا (انظر [مضيفا القراءة والكتابة](#read-and-write-hosts)).

توجد لهجة PostgreSQL في الوحدة `diwan-database-pgsql`، لا في النواة. تجدها Diwan من اسم المنتج عبر `ServiceLoader` في Java حين تكون الوحدة على الـ class path أو الـ module path. لذلك يحتاج اتصال يستخدم `DataSource` عادي مع PostgreSQL إلى هذه الوحدة. بدونها يفشل الاتصال عند أول استخدام بالخطأ `diwan.database.DIALECT_MODULE_MISSING`، وتسمّي الرسالة `diwan-database-pgsql`. يمرّر `PostgresConnector` اللهجة بنفسه، فلا يطبّق عليه البحث، لكنه يحتاج الوحدة أيضًا.

لتخطي البحث مع `DataSource` من PostgreSQL، مرّر اللهجة إلى الـ builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(PostgresDialect.INSTANCE) // skips the ServiceLoader lookup
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(PostgresDialect.INSTANCE) // skips the ServiceLoader lookup
        .build()
    ```

لهجة SQLite موجودة في الوحدة `diwan-database-sqlite-jdbc`، لا في النواة. تجدها Diwan من اسم المنتج حين تكون الوحدة على الـ class path أو الـ module path. يحتاج اتصال يستخدم `DataSource` عادي مع SQLite إلى هذه الوحدة. بدونها يفشل الاتصال عند أول استخدام بالخطأ `diwan.database.DIALECT_MODULE_MISSING`، وتسمّي الرسالة `diwan-database-sqlite-jdbc`. يمرّر `SQLiteConnector` اللهجة بنفسه.

لاختيار لهجة SQLite بنفسك، مرّر `XerialDialect.INSTANCE` إلى الـ builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(XerialDialect.INSTANCE) // skips the product name lookup
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(XerialDialect.INSTANCE) // skips the product name lookup
        .build()
    ```

تعيد `DriverInfo.dialect()` اسم اللهجة المستخدمة: `sqlite` أو `postgresql` أو `generic`، بينما يبقى `databaseName()` اسم المنتج. استدعها بـ `db.getDriverInfo().dialect()`.

يرمي إعداد اللهجة خطأين. `diwan.database.DIALECT_MODULE_MISSING` (CONFIG) حين تجد Diwan قاعدة بيانات مدعومة لكن وحدة لهجتها غير موجودة على الـ class path، والرسالة تسمّي الـ artifact الذي يجب إضافته. و`diwan.database.DIALECT_WITHOUT_JDBC_DRIVER` (USAGE) حين تُضبط `dialect(...)` على اتصال يستخدم مشغّلًا غير JDBC، فلا يمكن تطبيقها. صفحة [رموز الأخطاء](reference/error-codes.md) تسرد كل الرموز.

## المعاملات { #transactions }

=== "Java"

    ```java
    int removed = db.transaction(tx -> {
        tx.update("update users set email = ? where id = ?", "ada@example.org", 1);
        return tx.delete("delete from users where email like ?", "%@spam.test");
    });
    ```

=== "Kotlin"

    ```kotlin
    val removed = db.transaction { tx ->
        tx.update("update users set email = ? where id = ?", "ada@example.org", 1)
        tx.delete("delete from users where email like ?", "%@spam.test")
    }
    ```

تُثبَّت المعاملة (commit) حين يعود الـ callback (دالة يستدعيها النظام)، وتُلغى (rollback) حين يرمي. أي فشل يُلغي المعاملة ويصل إلى المستدعي كما هو، حتى الاستثناء المفحوص (checked)، مثل `IOException` يُرمى من Kotlin. وينطبق الأمر نفسه على callback الخاص بـ `session(...)`. ويستعيد التراجع أيضًا النماذج المكتوبة في المعاملة أو الـ savepoint، انظر [بعد التراجع](models.md#after-a-rollback).

داخل الـ callback الخاص بـ `transaction(...)`، كل استدعاء يجريه الخيط نفسه على الاتصال الجذر (`db`) يعمل ضمن تلك المعاملة: حفظ نموذج، أو استعلام، أو كتابة علاقة. لا حاجة إلى تمرير `tx`. ويبقى `tx` متاحًا إن أردت التصريح.

=== "Java"

    ```java
    try {
        db.transaction(tx -> {
            user.save();                       // a model bound to db: part of the transaction
            db.update("update stats set users = users + 1");
            throw new IllegalStateException("stop");
        });
    } catch (IllegalStateException e) {
        // the saved user and the stats update are both rolled back
    }
    ```

=== "Kotlin"

    ```kotlin
    try {
        db.transaction {
            user.save()                        // a model bound to db: part of the transaction
            db.update("update stats set users = users + 1")
            error("stop")
        }
    } catch (e: IllegalStateException) {
        // the saved user and the stats update are both rolled back
    }
    ```

استدعاء `transaction(...)` داخل معاملة هو savepoint (انظر [Savepoints](#savepoints)). وتعمل callbacks الـ `afterCommit` بعد commit المعاملة الخارجية (انظر [afterCommit و afterRollback](#aftercommit-and-afterrollback)).

### الخيوط (threads) { #threads }

المعاملة تخص الخيط الذي فتحها. والحواف الحادة:

- الخيوط الأخرى لا تنضم إلى المعاملة ولا تُرفض. استدعاءاتها على الاتصال الجذر تعمل على جلساتها الخاصة، خارج المعاملة.
- العمل المسلَّم إلى executor أو إلى parallel stream أو إلى coroutine في Kotlin تستأنف على خيط آخر يعمل خارج المعاملة. مرّر `tx` صراحةً هناك.
- أبقِ نقاط التعليق (suspension points) خارج كتلة المعاملة في Kotlin. فالـ coroutine التي تتعلّق داخل الكتلة قد تستأنف على خيط مختلف، فيصبح الكود الذي بعد التعليق خارج المعاملة.
- المعاملة المفتوحة على اتصال حصلت عليه من `session(...)` لا تربط الخيط. ومع تفعيل المعاملات الصارمة تُرفض استدعاءات الجذر من ذلك الخيط إلى أن تنتهي.
- الاتصال الثاني (باسم آخر) لا يُنضَم إليه أبدًا. استدعاءاته تعمل في معاملاتها الخاصة.

=== "Java"

    ```java
    db.transaction(tx -> {
        executor.submit(() -> db.update("update stats set users = 0")).get();   // outside the transaction
        executor.submit(() -> tx.update("update stats set users = 0")).get();   // inside it
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        executor.submit { db.update("update stats set users = 0") }.get()   // outside the transaction
        executor.submit { tx.update("update stats set users = 0") }.get()   // inside it
    }
    ```

لإيقاف الربط على اتصال واحد، اضبط `thread_bound_transactions=false` أو استدعِ `threadBoundTransactions(false)` على الـ builder. انظر [المعاملات الصارمة](#strict-transactions).

نطاق `beginTransaction()` لا يربط الخيط. مرّر النطاق حيث كنت ستمرّر `tx`: فالنطاق المتروك مفتوحًا لا يستطيع التقاط العمل اللاحق على الخيط.

مع try-with-resources يلغي الـ scope المعاملة عند الإغلاق ما لم تُنفَّذ `commit()`:

=== "Java"

    ```java
    try (TransactionScope tx = db.beginTransaction()) {
        tx.insert("insert into users (email) values (?)", "grace@example.com");
        tx.commit();
    }
    ```

=== "Kotlin"

    ```kotlin
    db.beginTransaction().use { tx ->
        tx.insert("insert into users (email) values (?)", "grace@example.com")
        tx.commit()
    }
    ```

### Savepoints { #savepoints }

المعاملة داخل معاملة تستعمل savepoint (نقطة حفظ داخل المعاملة يمكن التراجع إليها وحدها). إذا رمى الـ callback الداخلي والخارجي التقط الاستثناء، يُلغى العمل الداخلي فقط:

=== "Java"

    ```java
    db.transaction(outer -> {
        outer.insert("insert into logs (msg) values (?)", "start");
        try {
            outer.transaction(inner -> inner.insert("insert into logs (msg) values (?)", "risky"));
        } catch (RuntimeException ignored) {
            // "risky" is undone, "start" survives
        }
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { outer ->
        outer.insert("insert into logs (msg) values (?)", "start")
        try {
            outer.transaction { inner -> inner.insert("insert into logs (msg) values (?)", "risky") }
        } catch (ignored: RuntimeException) {
            // "risky" is undone, "start" survives
        }
        null
    }
    ```

`transactionLevel()` يعيد 0 خارج المعاملة و1 للمعاملة الخارجية. وداخل معاملة تملكها حاوية (Spring) يكون أعلى مستوى لـ Diwan مجرد savepoint، وتحتفظ الحاوية بالـ commit والـ rollback.

### جملة فاشلة على PostgreSQL { #a-failed-statement-on-postgresql }

تُلغي PostgreSQL المعاملة كلها حين تفشل جملة واحدة فيها، وترفض كل جملة بعدها حتى تتراجع. يتحقق Diwan من ذلك بنفسه. بعد جملة فاشلة، الجملة التالية أو الـ commit أو تحرير الـ savepoint يرمي `DiwanDatabaseException` بهذه الرسالة، وسببه (cause) هو أول فشل:

```text
The transaction was aborted by a failed statement; roll back (or roll back to the savepoint) first
```

المعاملة المتداخلة (savepoint) التي تتراجع تزيل حالة الإلغاء، فتتابع المعاملة الخارجية. والتراجع عن المعاملة كلها يزيلها أيضًا. الـ callback الخاص بـ `transaction` يتراجع وحده حين يرمي، فلا ترى هذا إلا حين يلتقط كودك فشلًا داخل المعاملة ويتابع:

=== "Java"

    ```java
    db.transaction(tx -> {
        try {
            tx.insert("insert into users (email) values (?)", "ada@example.org");   // duplicate: fails
        } catch (UniqueConstraintViolationException e) {
            // the transaction is aborted now
        }
        tx.insert("insert into logs (msg) values (?)", "retry");   // DiwanDatabaseException
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        try {
            tx.insert("insert into users (email) values (?)", "ada@example.org")   // duplicate: fails
        } catch (e: UniqueConstraintViolationException) {
            // the transaction is aborted now
        }
        tx.insert("insert into logs (msg) values (?)", "retry")   // DiwanDatabaseException
        null
    }
    ```

لتتابع بعد فشل متوقع، نفّذ الجملة المحفوفة بالخطر داخل `tx.transaction(...)` متداخلة، فيتراجع الـ savepoint الخاص بها وتبقى المعاملة الخارجية صالحة. لا تُعلَّم المعاملة ملغاة إلا بفشل يحمل SQL state من قاعدة البيانات؛ أما الفشل في جهة العميل، كقيمة لا يمكن قراءتها، فلا يلغيها. يعلن الـ driver ذلك عبر `DriverCapability.ERROR_ABORTS_TRANSACTION`، وهو ما يعلنه driver الخاص بـ PostgreSQL.

### المحاولات (attempts) { #attempts }

=== "Java"

    ```java
    db.transaction(tx -> transfer(tx), 3);
    ```

=== "Kotlin"

    ```kotlin
    db.transaction({ tx -> transfer(tx) }, 3)
    ```

عند deadlock (تعانق) أو فشل serialization (تعارض بين معاملات متزامنة، SQL state ‏`40001`) يُعاد تشغيل الـ callback كله، حتى 3 مرات. والآثار الخارجية داخل الـ callback، كاستدعاء HTTP، تُعاد أيضًا. وفشل `COMMIT` لا يُعاد لأنه قد يكون نجح، إلا فشل serialization (حالة SQL ‏`40001`): فالخادم ألغى المعاملة بالفعل، فيُعاد تشغيل الـ callback. المعاملة الخارجية وحدها تعيد المحاولة، والمتداخلة ترمي الاستثناء فورًا. وقيمة `attempts` أقل من 1 ترمي `DiwanDatabaseException`. وتبقى `attempts` هي الحد الأعلى: [سياسة إعادة المحاولة](#retry-policy) تستطيع إيقاف إعادة، لكنها لا تضيف واحدة. و`InterruptedException` الخارجة من الـ callback لا تُعاد محاولتها أبدًا، حتى بعد تعارض.

كل محاولة فاشلة تستعيد أولًا النماذج التي كتبتها، فيُدرَج النموذج المبني خارج الـ callback من جديد. أما القيمة التي تضعها قبل الحفظ داخل الـ callback فتبقى في المحاولة التالية، لذا حمّل النموذج داخل الـ callback حين تحسب قيمة جديدة من القديمة. انظر [بعد التراجع](models.md#after-a-rollback).

### الاتصالات المفقودة (lost connections) { #lost-connections }

عند فقدان الاتصال (فشل في الشبكة أو إعادة تشغيل الخادم أو failover؛ أي SQL state من الفئة `08`، أو `57P01` و`57P02` و`57P03` و`57P05` في PostgreSQL)، يُنفَّذ استدعاء جذري خارج المعاملة مرة أخرى على اتصال جديد من الـ pool، إلا إذا كانت حالة SQL هي `08P01` أو `08004`، فلا تعيدهما [سياسة إعادة المحاولة](#retry-policy) الافتراضية. وهذا يخص القراءات فقط: `select` و`selectOne` و`scalar` وفتح `cursor`، وفقط حين يبدأ الـ SQL بالكلمة `SELECT`. التعليقات والمسافات وقوس الفتح قبلها لا تمنع ذلك. أما `WITH ...` و`INSERT ... RETURNING` المنفَّذان عبر `select` فلا يُعاد تنفيذهما، وكذلك القراءة التي يحوي نصها `;` يليه statement آخر (مثل `select 1; insert ...`). أما `;` واحدة في النهاية فلا بأس بها. ويأخذ إعادة التنفيذ اتصالًا جديدًا من الـ pool. وبعد failover قد يحوي الـ pool اتصالات ميتة أخرى، فاستعمل pool يفحص الاتصال عند إعارته (HikariCP يفعل ذلك افتراضيًا)، وإلا فقد تفشل إعادة التنفيذ هي أيضًا.

والـ `BEGIN` الذي يبدأ المعاملة (`transaction` و`beginTransaction`) يُعاد تنفيذه مرة واحدة أيضًا. أما الـ callback فيعمل مرة واحدة. وهذا ينفع فقط حين يصل بدء الـ transaction إلى الخادم (مثلًا حين يُضبط انتظار القفل). ومع اتصال JDBC عادي يظهر الاتصال القديم (stale) غالبًا عند أول جملة داخل الـ transaction، والجملة داخل transaction لا يُعاد تنفيذها أبدًا، فتفشل الـ transaction ويقرر المستدعي ما يُعاد.

والاتصال المفقود بحالة SQL ‏`08007` (نتيجة الـ commit مجهولة) لا يُعاد تنفيذه أبدًا، ولا تستطيع أي سياسة إعادة محاولة تغيير ذلك.

لا يُعاد تنفيذ ما يلي أبدًا:

- الكتابات: `insert` و`update` و`delete` و`statement` و`affectingStatement` و`unprepared`، لأن قاعدة البيانات قد تكون طبّقتها فعلًا.
- أي شيء داخل معاملة أو نطاق معاملة أو خيط مرتبط بمعاملة.
- الجمل داخل `session(...)`، و`pretend`.
- التثبيت (commit) أو التراجع (rollback).
- فشل الحصول على اتصال من الـ pool.
- cursor يفشل بعد أن فُتح.

إعادة التنفيذ مرة واحدة فقط. فإذا فشلت هي أيضًا، فإن `QueryException` هو الفشل الثاني، ويُرفق الأول به كاستثناء مكبوت (suppressed). يرى المستمعون `QueryExecuted` واحدًا أو `QueryFailed` واحدًا لكل استدعاء، ويحمل سجل الاستعلامات (query log) إدخالًا واحدًا.

**ملاحظة:** لأن القراءة تُعاد مرة واحدة، فإن `SELECT` يغيّر البيانات، مثل استدعاء دالة لها أثر جانبي كـ `nextval`، قد يعمل مرتين. نفّذ مثل هذه الجملة داخل معاملة، فلا تُعاد فيها أبدًا.

### سياسة إعادة المحاولة (retry policy) { #retry-policy }

سياسة إعادة المحاولة تقرر شيئًا واحدًا: هل يشغّل Diwan الاستدعاء الفاشل مرة أخرى. أما تصنيف الفشل فيبقى لـ Diwan، لأن فقدان الاتصال يعني أيضًا التخلص من الجلسة (session) التي عملت عليه. والسياسة لا تحوّل فشلًا إلى إعادة محاولة تمنعها القواعد أعلاه. تُسأل السياسة أخيرًا، بعد أن يصنّف Diwan الفشل وتمرّ كل الحواجز: القراءات فقط ومحاولة واحدة لفقدان الاتصال، ولا إعادة داخل معاملة تملكها أنت، ولا بعد إرسال الـ commit (إلا `40001` عند الـ commit)، ولا تجاوز لـ `attempts`. فكل ما تستطيعه السياسة هو أن ترفض إعادة محاولة كان Diwan سيجريها.

```java
@FunctionalInterface
public interface RetryPolicy {
    boolean shouldRetry(RetryAttempt attempt);
}
```

والـ `RetryAttempt` يصف الفشل الذي حدث للتو:

| الدالة | ما ترجعه |
|---|---|
| `kind()` | `RetryKind.LOST_CONNECTION` أو `RetryKind.CONCURRENCY` (deadlock أو فشل serialization أو انتهاء انتظار القفل). |
| `failure()` | الـ `DriverException`، فـ `failure().sqlState()` يعطي حالة SQL على هيئة `Optional<String>`. |
| `attempt()` | التشغيل الذي فشل للتو، يُعدّ من 1. وفي فقدان الاتصال يكون 1 دائمًا. |
| `maxAttempts()` | أكثر عدد من التشغيلات يجريه هذا الاستدعاء. في فقدان الاتصال يكون 2. وفي المعاملة هو قيمة `attempts` الممررة إلى `transaction(callback, attempts)`. |

وتوجد سياستان جاهزتان:

- `RetryPolicy.DEFAULT` يعيد ما يعيده Diwan، إلا فقدان اتصال حالته `08P01` أو `08004`. هاتان الحالتان خطأ في البروتوكول واتصال مرفوض، وغالبًا ما يصطدم بهما الاتصال الجديد أيضًا، فلا يعيد Diwan المحاولة فيهما. وهي السياسة التي يملكها الاتصال إن لم تضبط غيرها.
- `RetryPolicy.NEVER` لا تعيد المحاولة أبدًا.

اضبط السياسة في الـ builder. السياسة `null` ترمي `NullPointerException`.

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .retryPolicy(RetryPolicy.NEVER)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .retryPolicy(RetryPolicy.NEVER)
        .build()
    ```

احتفظ بالافتراضية، لكن لا تعد المحاولة حين يقول الخادم إنه يبدأ التشغيل (`57P03`):

=== "Java"

    ```java
    RetryPolicy policy = attempt ->
            !attempt.failure().sqlState().map("57P03"::equals).orElse(false)
                    && RetryPolicy.DEFAULT.shouldRetry(attempt);

    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .retryPolicy(policy)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val policy = RetryPolicy { attempt ->
        attempt.failure().sqlState().map { it == "57P03" }.orElse(false).not()
            && RetryPolicy.DEFAULT.shouldRetry(attempt)
    }

    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .retryPolicy(policy)
        .build()
    ```

وتفرّع على `kind()` لتعامل النوعين بشكل مختلف. هذه السياسة لا تعيد تشغيل معاملة بعد انتهاء انتظار القفل (`55P03`)، وتترك كل حالة أخرى للافتراضية:

=== "Java"

    ```java
    RetryPolicy policy = attempt -> {
        boolean isLockTimeout = attempt.kind() == RetryKind.CONCURRENCY
                && attempt.failure().sqlState().map("55P03"::equals).orElse(false);
        return !isLockTimeout && RetryPolicy.DEFAULT.shouldRetry(attempt);
    };
    ```

=== "Kotlin"

    ```kotlin
    val policy = RetryPolicy { attempt ->
        val isLockTimeout = attempt.kind() == RetryKind.CONCURRENCY &&
            attempt.failure().sqlState().map { it == "55P03" }.orElse(false)
        !isLockTimeout && RetryPolicy.DEFAULT.shouldRetry(attempt)
    }
    ```

قواعد السياسة:

- السياسة التي ترمي استثناء تعني عدم إعادة المحاولة. يُرمى الفشل الأصلي، ويُضاف إليه استثناء السياسة كاستثناء مكبوت (suppressed).
- مع `sanitizeDriverCause(true)` يحمل `DriverException` الذي تراه السياسة السبب بعد تنقيته. انظر [الأخطاء](errors.md).
- لا تستعمل الاتصال داخل السياسة، واجعلها سريعة. في الاستدعاء عبر الـ pool تعمل السياسة بعد إرجاع الاتصال. وداخل `session(...)` تبقى الجلسة محجوزة أثناء عمل السياسة.
- على Android لا يحدث فقدان الاتصال أبدًا، فلا تُسأل السياسة إلا عن `RetryKind.CONCURRENCY`.

### انتظار القفل لكل transaction (lock wait per transaction) { #lock-wait-per-transaction }

=== "Java"

    ```java
    import java.time.Duration;
    import org.aristonis.diwan.database.TransactionOptions;

    db.transaction(tx -> transfer(tx), TransactionOptions.lockWait(Duration.ofSeconds(2)));

    db.transaction(tx -> transfer(tx),
            TransactionOptions.lockWait(Duration.ofMillis(500)).withAttempts(3));
    ```

=== "Kotlin"

    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.database.TransactionOptions

    db.transaction({ tx -> transfer(tx) }, TransactionOptions.lockWait(Duration.ofSeconds(2)))

    db.transaction({ tx -> transfer(tx) },
        TransactionOptions.lockWait(Duration.ofMillis(500)).withAttempts(3))
    ```

تنتظر الـ transaction أي قفل هذه المدة كحد أقصى. على PostgreSQL ينفّذ Diwan ‏`SET LOCAL lock_timeout` بعد `BEGIN` مباشرة، فينتهي أثره بانتهاء الـ transaction. وعلى SQLite وAndroid يضبط `busy_timeout` قبل `BEGIN` ويعيد القيمة القديمة بعد الـ commit أو الفشل.

- الانتظار الذي تنتهي مدته يرمي `QueryException` تعيد `isConcurrencyFailure()` فيه `true`، فتعيد `attempts` تشغيل الـ callback.
- `TransactionOptions.attempts(n)` مثل `transaction(callback, n)`. و`Connection.transaction(callback, int)` دالة افتراضية (default) تستدعيها.
- الـ transaction الخارجية وحدها تأخذ مدة انتظار. و`transaction(...)` متداخلة مع `lockWait` ترمي `DiwanDatabaseException`.
- الـ transaction التي فُتحت خارج Diwan (transaction تملكها حاوية) لا تأخذ مدة انتظار.
- يجب أن تكون المدة موجبة وبحدّ أقصى `Integer.MAX_VALUE` ميلي ثانية. والجزء الأصغر من ميلي ثانية يُقرَّب إلى 1 ms.

### مستوى العزل والقراءة فقط (isolation level and read-only) { #isolation-level-and-read-only }

=== "Java"

    ```java
    import org.aristonis.diwan.database.TransactionIsolation;
    import org.aristonis.diwan.database.TransactionOptions;

    // A report that needs one snapshot of the data from start to end.
    db.transaction(tx -> buildReport(tx),
            TransactionOptions.isolation(TransactionIsolation.REPEATABLE_READ).withReadOnly());

    // Read-only alone: the transaction refuses writes.
    db.transaction(tx -> loadSummary(tx), TransactionOptions.readOnly());
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.database.TransactionIsolation
    import org.aristonis.diwan.database.TransactionOptions

    // A report that needs one snapshot of the data from start to end.
    db.transaction({ tx -> buildReport(tx) },
        TransactionOptions.isolation(TransactionIsolation.REPEATABLE_READ).withReadOnly())

    // Read-only alone: the transaction refuses writes.
    db.transaction({ tx -> loadSummary(tx) }, TransactionOptions.readOnly())
    ```

المستويات هي `READ_COMMITTED` و`REPEATABLE_READ` و`SERIALIZABLE`. وبلا مستوى يُطبَّق الافتراضي في قاعدة البيانات.

| قاعدة البيانات | مستوى العزل | القراءة فقط |
|---|---|---|
| PostgreSQL | تعمل الـ transaction بالمستوى الذي تطلبه. | قراءة فقط طوال الـ transaction. ولا يبقى شيء مضبوطًا على الاتصال بعدها. |
| SQLite | دائمًا serializable، فكل مستوى مقبول. | تُرفض الكتابة طوال مدة الـ transaction. |
| Android | دائمًا serializable، فكل مستوى مقبول. | تُرفض الكتابة طوال مدة الـ transaction، كما في SQLite. |

- الـ transaction الخارجية وحدها تأخذ مستوى عزل أو قراءة فقط. و`transaction(...)` متداخلة تطلب أيًّا منهما ترمي `DiwanDatabaseException`.
- داخل transaction لم يفتحها Diwan (transaction تملكها حاوية) يُرفض طلب أيٍّ منهما بالطريقة نفسها.
- `beginTransaction()` لا تحمل أي إعدادات.
- المشغّل (driver) الذي لا يستطيع تطبيق المستوى أو القراءة فقط يرمي `DiwanDatabaseException`.
- تجتمع الإعدادات مع انتظار القفل (lock wait) ومع المحاولات (attempts)، مثل
  `TransactionOptions.isolation(TransactionIsolation.SERIALIZABLE).withLockWait(Duration.ofSeconds(2)).withAttempts(3)`.

**تحذير:** تحت `REPEATABLE_READ` أو `SERIALIZABLE` قد تفشّل PostgreSQL جملة، أو الـ `COMMIT` نفسه، بحالة SQL ‏`40001` (فشل serialization). ومع `attempts` يُعاد تشغيل الـ callback كله، حتى لو فشل الـ `COMMIT` بـ `40001`، لأن الخادم ألغى الـ transaction بالفعل. والآثار الخارجية خارج قاعدة البيانات، كاستدعاء HTTP أو بريد مُرسل، تتكرر.

غير متاح:

- خيارات على `beginTransaction()`.
- مستوى عزل افتراضي لاتصال كامل.
- `DEFERRABLE`.
- `READ UNCOMMITTED`.

### afterCommit و afterRollback { #aftercommit-and-afterrollback }

=== "Java"

    ```java
    db.transaction(tx -> {
        tx.insert("insert into orders (id, total) values (?, ?)", orderId, total);
        tx.afterCommit(() -> mailer.sendReceipt(orderId));
        tx.afterRollback(() -> LOG.warning("order was not saved"));
        return orderId;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        tx.insert("insert into orders (id, total) values (?, ?)", orderId, total)
        tx.afterCommit { mailer.sendReceipt(orderId) }
        tx.afterRollback { LOG.warning("order was not saved") }
        orderId
    }
    ```

- خارج المعاملة تعمل `afterCommit` فورًا وتُهمَل `afterRollback`.
- callbacks الـ `afterCommit` تعمل بعد commit المعاملة الخارجية. والـ savepoint الذي أُلغي يُسقط callbacks الخاصة به.
- المحاولة المُعادة تُسقط callbacks الـ `afterCommit` للمحاولة الفاشلة، فلا يُرسل البريد مرتين.
- تعمل الـ callbacks بعد أن تنتهي المعاملة تمامًا. استعمل الاتصال الجذر (root) بداخلها، لا `tx`.
- callback يرمي استثناءً لا يلغي شيئًا. أول فشل يصل إلى المستدعي.
- إذا انقطع الاتصال أثناء `COMMIT` تصبح النتيجة مجهولة وتعمل `afterRollback` رغم ذلك. افحص قاعدة البيانات قبل أن تتراجع عن شيء كدفعة مالية.
- إذا نجح `COMMIT` وفشلت فقط إعادة auto-commit بعده، تُعدّ المعاملة مُتمَّة: يعود الاستدعاء وتعمل `afterCommit`. ويذهب الفشل إلى معالج فشل التنظيف (`onCleanupFailure`)، ويُتخلَّص من اتصال قاعدة البيانات.
- حيث لا يستطيع الاتصال رؤية الـ commit يرمي التسجيل `DiwanDatabaseException` وتعيد `canDeferUntilCommit()` القيمة `false`:
    - داخل معاملة فُتحت خارج المكتبة ترمي `afterCommit` الرمز `AFTER_COMMIT_IN_EXTERNAL_TRANSACTION`؛
    - على اتصال `session(...)` ومعاملته الخاصة تعمل ترمي `afterCommit` و`afterRollback` الرمز `CALLBACK_ON_WRONG_CONNECTION`، صارمًا كان أو لا. سجّلهما على `tx`؛
    - على الاتصال الجذر داخل معاملة لا يرتبط بها الخيط ترمي الاثنتان `ROOT_CONNECTION_IN_TRANSACTION` في [الوضع الصارم](#strict-transactions). ومع إطفاء الوضع الصارم يعامل الجذر الاستدعاء كأنه خارج المعاملة: تعمل `afterCommit` فورًا.

### المعاملات الصارمة (strict transactions) { #strict-transactions }

مع تفعيل المعاملات الصارمة (الافتراضي) يرفض الاتصال الجذر استدعاءً من خيط داخل معاملة لهذا الاتصال لا يرتبط بها. فمثل هذا الاستدعاء يستعير اتصالًا ثانيًا ويكتب خارج الـ rollback وقد يجمّد pool صغيرًا. وهو يرمي `diwan.database.ROOT_CONNECTION_IN_TRANSACTION`، للجمل، ومنها القراءات، ولـ `session` و`transaction` و`afterCommit` و`afterRollback`. ولا يكون الخيط مرتبطًا:

- في معاملة بدأت على اتصال `session(...)`، وهو ما تستعمله أيضًا `schema.withoutForeignKeyConstraints(...)` على SQLite؛
- في نطاق `beginTransaction()`؛
- في callback ‏`transaction(...)` حين يكون `threadBoundTransactions(false)`.

الـ `transaction(...)` على الجذر يربط خيطه افتراضيًا، فتنضم إليه استدعاءات الجذر. وفيما عدا ذلك استعمل الاتصال الذي يستلمه الـ callback، أو النطاق (انظر المثال في [الجلسات](#sessions)). ولتشغيل query factory أو schema داخل المعاملة اربطها بـ `queryFactory.on(tx)` أو `schema.on(tx)`.

هذا يطفئ الربط:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .threadBoundTransactions(false)   // for a connection that must write outside its own transaction
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)   // for a connection that must write outside its own transaction
        .build()
    ```

في الإعدادات يكون المفتاح `database.connections.<name>.thread_bound_transactions`. وليس له اسم بيئة: اضبطه على `false` في [نسختك من ملف الإعداد](configuration.md#changing-the-config).

أطفئ المعاملات الصارمة فقط للكتابة المقصودة خارج المعاملة، كسجل التدقيق. عندئذ يشغّل الاتصال الجذر مثل هذه الاستدعاءات على جلسة خاصة بها:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .strictTransactions(false)     // only for deliberate writes outside, like an audit log
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .strictTransactions(false)     // only for deliberate writes outside, like an audit log
        .build()
    ```

### الجلسات (sessions) { #sessions }

`session(callback)` يمسك اتصالًا فيزيائيًا واحدًا طوال الكتلة، فيبقى إعداد الجلسة مثل `PRAGMA foreign_keys` في SQLite ساريًا حتى مع وجود pool. ولا تبدأ معاملة.

ابدأ transaction داخل الـ session بـ`transaction(...)`. وأثناء عملها استخدم للتداخل الاتصال الذي يستلمه الـ callback، فيكوّن [savepoint](#savepoints). أما بدء transaction أخرى على اتصال الـ session نفسه فيرمي `diwan.database.TRANSACTION_ALREADY_ACTIVE`. وكذلك الاستدعاء الذي يمر هناك عبر اتصال الـ session ويفتح transaction بنفسه: الكتابة في [جدول مراقَب](#row-changes)، و`truncate` أو تغيير schema يحتاج عدة جمل، و`saveOrFail()` على نموذج مرتبط باتصال الـ session، وكتابة pivot من عدة جمل مثل `sync()`. أما الاستدعاء من جملة واحدة، مثل `truncate` بجملة واحدة أو `attach()`، فيعمل داخل المعاملة الخارجية ويتراجع معها. نفّذ كل استدعاء عبر الاتصال الذي يستلمه الـ callback.

وأثناء عمل تلك المعاملة يقوم اتصال الـ session أيضًا بما يلي:

- يرفض `afterCommit` و`afterRollback` (`diwan.database.CALLBACK_ON_WRONG_CONNECTION`)، وتعيد `canDeferUntilCommit()` القيمة `false`؛
- يبلّغ عن تغيّر الجدول لكتابة تمت عليه بعد الـ commit، ولا يبلّغ عنه أبدًا بعد الـ rollback؛
- ومع تفعيل المعاملات الصارمة يجعل الاتصال الجذر يرفض استدعاءات ذلك الخيط (انظر [المعاملات الصارمة](#strict-transactions)).

استعمل الاتصال الذي يستلمه الـ callback:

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

عند عودة الكتلة بشكل طبيعي، تُسقط الجلسة التي ما زالت فيها معاملة لم يبدأها المكتبة، مثل `BEGIN` خام يُرسل داخل الجلسة، بدلًا من إعادتها إلى الـ pool. على PostgreSQL يُجهَض الاتصال فيتراجع الخادم عن المعاملة. وعلى Android تنتهي المعاملة دون commit. والمعاملة التي كانت مفتوحة قبل بدء الجلسة لا تُمسّ أبدًا. وSQLite عبر JDBC لا يرى `BEGIN` الخام، فتُعاد الجلسة هناك كالمعتاد.

تنطبق هذه القاعدة على `session(...)` وحدها. فـ`BEGIN` الخام المُرسل عبر جملة جذر عادية لا تُلتقط، ويعود اتصاله إلى الـ pool والمعاملة ما زالت مفتوحة. لا ترسل `BEGIN` كـ SQL خام، واستخدم `transaction(...)`.

## الأحداث وسجل الاستعلامات { #events-and-the-query-log }

سجّل المستمعين على `events()` الخاصة بالاتصال:

=== "Java"

    ```java
    Registration slow = db.events().whenQueryTakesLongerThan(
            Duration.ofMillis(500),
            event -> LOG.warning("slow query " + event.time().toMillis() + " ms: " + event.redacted()));
    slow.remove();
    ```

=== "Kotlin"

    ```kotlin
    val slow = db.events().whenQueryTakesLongerThan(Duration.ofMillis(500)) { event ->
        LOG.warning("slow query ${event.time().toMillis()} ms: ${event.redacted()}")
    }
    slow.remove()
    ```

| الاستدعاء | الاستعمال |
|---|---|
| `listen(handler)` | lambda (دالة مجهولة مختصرة) للحدث `QueryExecuted`. |
| `addListener(ConnectionListener)` | تجاوز `queryExecuted` و`queryFailed` و`transactionBeginning` و`transactionCommitting` و`transactionCommitted` و`transactionRolledBack` و`tablesChanged`. |
| `onTablesChanged(handler)` | يعمل لكل تغيير في الجداول. انظر [تغييرات الجداول](#table-changes). |
| `onTablesChanged(tables, handler)` | يعمل فقط حين يتغيّر أحد الجداول المسمّاة. |
| `onRowsChanged(hook)` | يعمل داخل معاملة كل كتابة، بالصفوف المتغيّرة. انظر [تغييرات الصفوف](#row-changes). |
| `onRowsChangedExcept(tables, hook)` | مثله لكل الجداول إلا المذكورة. |
| `withoutRowChanges(work)` | تشغّل عملًا لا تستدعي كتاباته أي row hook. ولا تعيد `Registration`. |
| `whenQueryTakesLongerThan(Duration, handler)` | يعمل لكل عبارة بطيئة. |
| `whenQueryingForLongerThan(Duration, handler)` | يعمل مرة واحدة حين يتجاوز المجموع الحد. استدعِ `resetTotalQueryDuration()` لإعادة التسليح. |

كل تسجيل يعيد `Registration`، و`remove()` يلغيه. ولإرفاق مستمع بكل اتصال يبنيه الـ manager استعمل `DatabaseManager.builder().listener(...)`. وللاستماع إلى بناء الـ manager للاتصالات سجّل `ManagerListener` بـ `DatabaseManager.builder().managerListener(...)`؛ وهو يسمع `connectionEstablished` كلما بُني اتصال، بما في ذلك بعد `purge`.

يحمل حدث `QueryExecuted` الـ SQL والقيم المربوطة (bindings) و`Duration` واسم الاتصال و`QueryKind` ومستوى المعاملة. وقد تحمل القيم المربوطة كلمات سر وأسماء. استدعِ `event.redacted()` قبل أن ترسل حدثًا إلى أي مكان: فهي تستبدل كل قيمة بـ `?`. وعلى `QueryFailed` تحجب استثناء النسخة أيضًا، فلا تحمل رسالته وأسبابه واستثناءاته المكبوتة أي قيم ولا أي نص من قاعدة البيانات. أما نص الـ SQL فلا يُحجب. وتبقى أسماء القيود والجداول والأعمدة. وتبقى رسالة فشل المشغّل، فالمشغّل الخارجي الذي يضع القيم فيها يبقيها.

مستمع يرمي بعد عبارة ناجحة يسبب `ListenerFailedException`، ولا تُلغى العبارة. ومستمع `queryFailed` الذي يفشل يُضاف كاستثناء suppressed ولا يحجب `QueryException` أبدًا.

على SQLite وAndroid يُرفض مستمع الاستعلام الذي يستعمل الاتصال الجذر بالرمز `ROOT_CONNECTION_IN_TRANSACTION` (مع تفعيل المعاملات الصارمة) أثناء إعادة بناء جدول أو truncate لجداول مرتبطة، لأن المكتبة تفتح له معاملة جلسة. وعلى PostgreSQL ينضم الاستدعاء إلى المعاملة.

### سجل الاستعلامات { #query-log }

=== "Java"

    ```java
    ConnectionEvents events = db.events();
    events.enableQueryLog();
    List<LoggedQuery> log = events.getQueryLog();   // a copy, oldest first
    events.flushQueryLog();
    ```

=== "Kotlin"

    ```kotlin
    val events = db.events()
    events.enableQueryLog()
    val log = events.queryLog   // a copy, oldest first
    events.flushQueryLog()
    ```

السجل مُطفأ افتراضيًا ومحدود الحجم. وعندما يكون `showBindingsInErrors` مُطفأ يخزّن السجل `?` بدل كل binding (معامل مربوط بالاستعلام). فعّله في نسخة debug فقط.

### تغييرات الجداول { #table-changes }

بعد تغيّر بيانات جدول عبر query builder (بما فيه الـ models والعلاقات)، يخبر Diwan المستمعين أي الجداول تغيّرت وكيف: `TableChangeKind.INSERTED` أو `UPDATED` أو `DELETED`. استعمله لتحديث شاشة أو cache حين يتغيّر جدول تعرضه.

=== "Java"

    ```java
    Registration live = db.events().onTablesChanged(List.of("bookings"), change -> {
        if (change.touches("bookings")) {
            reload(change.kinds("bookings"));   // a Set<TableChangeKind>
        }
    });
    // change.tables() lists every changed table, in change order
    live.remove();
    ```

=== "Kotlin"

    ```kotlin
    val live = db.events().onTablesChanged(listOf("bookings")) { change ->
        if (change.touches("bookings")) {
            reload(change.kinds("bookings"))   // a Set<TableChangeKind>
        }
    }
    // change.tables() lists every changed table, in change order
    live.remove()
    ```

المعالج الذي يأخذ قائمة جداول يعمل فقط حين يتغيّر أحد تلك الجداول. والمعالج بلا قائمة يعمل لكل تغيير.

| أين تجري الكتابة | متى يُطلق الحدث |
|---|---|
| خارج transaction | مباشرة بعد العبارة. |
| داخل `transaction()`، وكذلك المعاملة التي بدأت على اتصال `session(...)` | حدث واحد بعد commit الخارجي الأخير، يحمل كل الجداول المتغيّرة. |
| transaction جرى عليها rollback | لا شيء. |
| commit لا تُعرف نتيجته، مثل انقطاع الاتصال أثناء `COMMIT` | يُطلَق الحدث مع ذلك، لأن الصفوف ربما تغيّرت. |
| savepoint جرى عليها rollback | تُستبعد جداولها. |
| إعادة محاولة transaction | تُحتسب فقط المحاولة التي نجح commit فيها. |
| transaction فتحها كودك بنفسه على الـ driver (transaction خارجية، مثل `SQLiteDatabase.beginTransaction` على Android) | مباشرة بعد العبارة. الحدث يعني أن العبارة نُفذت، لا أنها committed. |

عند commit يكون الترتيب: مستمعو `transactionCommitted`، ثم `tablesChanged`، ثم callbacks الـ `afterCommit`. ويعمل الحدث على thread التي أجرت commit، بعد إعادة الاتصال إلى مصدره، فيستطيع المعالج أن يستعلم.

هذه لا تطلق شيئًا:

- كتابة لم تغيّر أي صف: update أو delete طابق 0 صفوف، أو insert فارغ. أما `truncate` فتُحتسب دائمًا.
- SQL الخام: `statement` و`unprepared` و`insert` و`update` و`delete` الخام على `Connection`، ما لم تبلّغ عنه بـ `tablesChanged` (انظر [SQL الخام وتغييرات الصفوف](#raw-sql-and-row-changes)).
- تغييرات المخطط (schema) وجدول الـ migrations.
- وضع pretend، والعبارات التي تُنفَّذ داخل مستمع.
- تغييرات تجريها قاعدة البيانات بنفسها، مثل المفاتيح الأجنبية بـ `on delete cascade` أو `set null`، و`truncate ... cascade` والـ triggers. يُبلَّغ فقط عن الجدول الذي سمّاه الـ builder.

أسماء الجداول كما كُتبت في `table(...)`: يُزال الـ alias، ويبقى جزء الـ schema، ولا تُضاف بادئة الجدول. و`touches` و`kinds` يتجاهلان حالة الأحرف.

معالج يرمي يسبب `ListenerFailedException` بعد أن تعمل كل المعالجات. وتبقى البيانات committed. وخارج transaction يأتي الاستثناء من استدعاء الكتابة نفسه، فيفقد `insertGetId` معرّفه.

لاستعمال الحدث من `ConnectionListener` تجاوز `tablesChanged(TablesChanged)` وسجّله بـ `DatabaseManager.builder().listener(...)`؛ فيبقى بعد `purge`. وفي وضع `rollback` من `RefreshDatabase` يجري rollback على transaction الاختبار، فلا يُطلق أي حدث (انظر [الاختبار](testing.md#rollback-or-truncate)).

للحصول على Flow يعيد تشغيل استعلام عند هذه الأحداث، انظر [Kotlin coroutines وFlow](kotlin.md).

### تغييرات الصفوف { #row-changes }

يخبر الـ row hook (خطّاف الصفوف) تطبيقك بالصفوف التي غيّرتها الكتابة، داخل transaction (معاملة) تلك الكتابة. استعمله لحفظ سجل تغييرات للمزامنة: تُحفظ البيانات وصف السجل معًا، أو لا يُحفظ أي منهما.

الشاشة التي تكتفي بالتحديث تبقى على `onTablesChanged`: فهي لا تحتاج إلى مفاتيح. انظر [تغييرات الجداول](#table-changes).

#### اكتب سجل تغييرات { #write-a-change-log }

في هذا المثال `db` هو `Connection` ‏(`manager.connection()`)، و`query` هو `QueryFactory` عليه (`manager.query()`). ولجدول السجل `change_log` الأعمدة `table_name` و`row_key` (يقبل `null`) و`kind`، مع `id` ذي ترقيم تلقائي لحفظ الترتيب.

=== "Java"

    ```java
    static String keyText(Map<String, Object> key) {
        StringJoiner text = new StringJoiner("|");
        for (Object value : key.values()) {
            if (value instanceof byte[] bytes) {
                StringBuilder hex = new StringBuilder();
                for (byte b : bytes) {
                    hex.append(String.format("%02x", b));
                }
                text.add(hex);
            } else {
                text.add(String.valueOf(value));
            }
        }
        return text.toString();
    }

    db.events().onRowsChangedExcept(List.of("change_log"), (tx, change) -> {
        String sql = "insert into change_log (table_name, row_key, kind) values (?, ?, ?)";
        if (!change.isEveryRowKnown()) {
            tx.insert(sql, change.table(), null, change.kind().name());   // sync the whole table
        }
        for (Map<String, Object> key : change.keys()) {
            tx.insert(sql, change.table(), keyText(key), change.kind().name());
        }
    });

    query.table("bookings").where("id", 5).update(Map.of("status", "paid"));
    // one transaction: the booking is paid, and change_log holds bookings, 5, UPDATED
    ```

=== "Kotlin"

    ```kotlin
    fun keyText(key: Map<String, Any?>): String = key.values.joinToString("|") { value ->
        if (value is ByteArray) value.joinToString("") { "%02x".format(it) } else value.toString()
    }

    db.events().onRowsChangedExcept(listOf("change_log")) { tx, change ->
        val sql = "insert into change_log (table_name, row_key, kind) values (?, ?, ?)"
        if (!change.isEveryRowKnown()) {
            tx.insert(sql, change.table(), null, change.kind().name)   // sync the whole table
        }
        for (key in change.keys()) {
            tx.insert(sql, change.table(), keyText(key), change.kind().name)
        }
    }

    query.table("bookings").where("id", 5).update(mapOf("status" to "paid"))
    // one transaction: the booking is paid, and change_log holds bookings, 5, UPDATED
    ```

تكتب `keyText` كل قيمة من المفتاح وحدها، وتكتب `byte[]` بصيغة hex، لأن نص الخريطة لا يُظهر بايتات المصفوفة.

`onRowsChanged(hook)` يراقب كل الجداول. و`onRowsChangedExcept(tables, hook)` يراقب كل الجداول إلا المذكورة. تخطَّ جدول السجل، حتى لا يُسجَّل أيضًا حذفك لصفوف السجل المُرسَلة عبر الـ builder.

كلاهما يعيد `Registration`، و`remove()` يزيل الـ hook. الـ hook المضاف على `events()` يخص ذلك الاتصال. ولإعطائه لكل اتصال يبنيه الـ manager، حتى بعد `purge`، استعمل `DatabaseManager.builder().onRowsChanged(...)` أو `onRowsChangedExcept(...)`. والاتصال الذي تبنيه بنفسك يقبل الاستدعاءين نفسيهما على `Connection.builder()`.

اكتب بـ `tx`، وهو الاتصال الذي يستلمه الـ hook. والكتابات داخل الـ hook لا تستدعي row hooks. ويشمل ذلك كتابات `afterCommit` أو `afterRollback` التي يضيفها الـ hook.

يسمع الـ hook كتابات الـ query builder والنماذج والعلاقات: الإدراج و`upsert` والتحديث والزيادة والحذف و`truncate`. وتستدعيه الكتابة عادةً مرة واحدة للجدول، بكل صفوفها. وقد تستدعيه كتابة كبيرة جدًا أكثر من مرة، في كل مرة بصفوف أخرى. والكتابة التي لم تغيّر أي صف لا تستدعيه؛ أما `truncate` فتستدعيه دائمًا.

#### ماذا يحمل الحدث { #what-the-event-holds }

| دالة `RowsChanged` | تحمل |
|---|---|
| `connectionName()` | اسم الاتصال الذي جرت عليه الكتابة. |
| `table()` | الجدول كما سمّته الكتابة: بلا alias، ومع الـ schema إن كتبتها، وبلا بادئة الجدول. |
| `kind()` | قيمة `RowChangeKind`، انظر أدناه. |
| `keys()` | خريطة لكل صف متغيّر، من عمود المفتاح إلى القيمة التي أعادتها قاعدة البيانات، بترتيب أعمدة المفتاح. |
| `columns()` | الأعمدة التي ضبطها update أو upsert؛ وفارغة لباقي الكتابات. ويبقى مسار JSON كما كُتب، مثل `meta->theme`. |
| `isEveryRowKnown()` | `false` حين لا تستطيع `keys()` تسمية الصفوف المتغيّرة. |

| `RowChangeKind` | الكتابات |
|---|---|
| `INSERTED` | `insert` و`insertGetId` و`insertOrIgnore` و`insertUsing` و`insertOrIgnoreUsing`، وحفظ نموذج جديد. |
| `UPDATED` | `update` و`increment` و`decrement`، وحفظ نموذج متغيّر، والحذف الناعم (soft delete) و`restore` و`touch`. |
| `DELETED` | `delete` و`forceDelete` و`truncate`. |
| `AFFECTED` | `upsert`، وبلاغ SQL خام لا يسمّي نوعًا واحدًا: تغيّرت الصفوف لكن كيف تغيّرت غير معروف. |

قد تُضاف أنواع أخرى، فأبقِ فرع `else` حين تتفرّع على `kind()`.

قد يأتي المفتاح الرقمي على صورة `Integer` أو `Long` أو `BigDecimal` بحسب قاعدة البيانات. قارن المفاتيح كنص.

لا تكون الصفوف معروفة مع `truncate` ومع [بلاغ SQL الخام](#raw-sql-and-row-changes). عندها تكون `keys()` فارغة و`isEveryRowKnown()` قيمتها `false`: اعتبر الجدول كله متغيّرًا. ولا يُبلَّغ عن الصفوف التي تخطاها `insertOrIgnore`، ولا عن الصفوف التي تركها `upsert` ذو قائمة التحديث الفارغة كما هي.

#### أي مفتاح يُستعمل { #which-key-is-used }

المفتاح هو الـ primary key. ويجب أن تكون كل أعمدته `not null` (وفي SQLite يُحتسب `integer primary key`). أما primary key يسمح بـ null، وهو ممكن في SQLite، فلا يمكن استعماله: تُرفض الكتابة، حتى لو كان للجدول unique index.

ولا يستعمل unique index إلا جدول بلا primary key: الأقل أعمدة، ثم الأول بحسب الاسم. ويجب أن يغطي الفهرس أعمدة `not null` فقط، بلا شرط وبلا تعبير. وفي PostgreSQL لا يُحتسب primary key أو فهرس مؤجَّل (deferrable). ويُقرأ المفتاح من قاعدة البيانات عند كل كتابة، فالـ migration الذي يغيّره يظهر أثره في الكتابة التالية.

الجدول المراقَب الذي لا مفتاح صالحًا له يرفض كل كتابة عدا `truncate` بالرمز `diwan.database.ROW_KEY_MISSING`، قبل كتابة أي صف. ويُرفض بالطريقة نفسها جدول غير موجود و view، وكذلك في SQLite جدول `without rowid` وجدول فيه عمود اسمه `rowid`. أضف مفتاحًا، أو تخطَّ الجدول. وينطبق هذا أيضًا على جدول الربط في علاقة many-to-many: أعطه primary key أو unique index.

#### إيقاف الـ hook { #switch-the-hook-off }

بحسب الجدول، سمِّه في `onRowsChangedExcept`. ومعنى القائمة عكس معنى القائمة في `onTablesChanged`: فهي تسمّي الجداول المتخطّاة. ويُقارن الاسم، دون مراعاة حالة الأحرف، بالجدول كما كتبته الكتابة، بلا alias. لذلك `"public.orders"` و`"orders"` اسمان مختلفان: تخطي أحدهما لا يتخطى الآخر. والاسم الفارغ يرمي `diwan.database.INVALID_TABLE_NAME`.

ولعمل واحد بعينه استعمل `withoutRowChanges`، مثلًا أثناء تطبيق تغييرات جلبتها من خادم، حتى لا تُرسل إليه من جديد:

=== "Java"

    ```java
    db.events().withoutRowChanges(() -> {
        query.table("bookings").where("id", 5).update(Map.of("status", "paid"));
    });

    int removed = db.events().withoutRowChanges(
            () -> query.table("bookings").where("status", "expired").delete());
    ```

=== "Kotlin"

    ```kotlin
    db.events().withoutRowChanges {
        query.table("bookings").where("id", 5).update(mapOf("status" to "paid"))
    }

    val removed = db.events().withoutRowChanges<Int> {   // name the type of a result
        query.table("bookings").where("status", "expired").delete()
    }
    ```

ينطبق على الـ thread (خيط التنفيذ) الحالي وهذا الاتصال فقط، ويمكن تداخل الاستدعاءات. ويبقى `onTablesChanged` يسمع هذه الكتابات.

ولا يشمل ما يعمل بعد commit أو rollback. فالكتابات في callbacks الـ `afterCommit` و`afterRollback`، ومعالجات `onTablesChanged`، ومستمعي commit تستدعي الـ hooks، حتى حين يحدث الـ commit داخل الكتلة.

#### SQL الخام وتغييرات الصفوف { #raw-sql-and-row-changes }

لا تقرأ Diwan الـ SQL الخام. أبلغ عن الجدول بـ `tablesChanged`، في المعاملة نفسها التي فيها العبارة:

=== "Java"

    ```java
    db.transaction(tx -> {
        tx.update("update bookings set status = ? where day < ?", "expired", today);
        tx.tablesChanged("bookings", TableChangeKind.UPDATED);
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        tx.update("update bookings set status = ? where day < ?", "expired", today)
        tx.tablesChanged("bookings", TableChangeKind.UPDATED)
    }
    ```

- يعمل الـ hook عند الاستدعاء، بلا مفاتيح و`isEveryRowKnown()` قيمتها `false`. ويسمعه `onTablesChanged` بعد الـ commit، كأي تغيير آخر.
- النوع الواحد يُمرَّر كما هو. ومع عدة أنواع يستلم الـ hook ‏`AFFECTED`. ومع عدم تمرير أي نوع يستلم `AFFECTED` أيضًا، ويستلم `onTablesChanged` الأنواع الثلاثة.
- سمِّ الجدول كما تسمّيه في `table(...)`، بلا بادئة الجدول.
- خارج المعاملة يكون الـ SQL الخام قد حُفظ حين يعمل الـ hook في معاملة خاصة به، فقد يتوقف التطبيق بين الاثنين.
- إذا فشل الـ hook فدع الاستثناء يخرج من المعاملة. إن التقطته داخلها بقي الـ SQL الخام وأُلغيت كتابات الـ hook.
- في [وضع pretend](#pretend-mode) لا يحدث شيء. والاسم الفارغ يرمي `diwan.database.INVALID_TABLE_NAME`، والاتصال الذي ليس من اتصالات Diwan يرمي `diwan.database.UNSUPPORTED_BY_DRIVER`.
- في [الوضع الصارم](#strict-transactions)، استدعاء `tablesChanged` على الاتصال الجذر (root) داخل معاملتك أنت يرمي `diwan.database.ROOT_CONNECTION_IN_TRANSACTION`. استدعها على `tx`.

#### حين يفشل الـ hook { #when-the-hook-fails }

يصل الاستثناء إلى مستدعي الكتابة كما هو. وتُلغى الكتابة وكل ما كتبه الـ hook بـ `tx`، حتى حين تلتقط معاملتك الاستثناء؛ وتبقى كتاباتها السابقة. ولا تعمل الـ hooks التالية، ولا يسمع `onTablesChanged` شيئًا عن تلك الكتابة، ولا تعمل callbacks الـ `afterCommit` التي أضافها الـ hook.

يعمل الـ hook مرة أخرى حين تُعاد [محاولة المعاملة](#attempts)، فيجب أن يقتصر على عمل قاعدة البيانات. أرسل إلى الشبكة من السجل، بعد الـ commit.

#### الكتابات التي تغيّر المفتاح { #writes-that-change-the-key }

يبلّغ الـ hook عن كل صف بمفتاحه. فإذا غيّرت كتابةٌ المفتاح ضاع المفتاح القديم، وبقي الصف القديم إلى الأبد على الجهاز الذي يزامن. لذلك ترفض Diwan هذه الكتابة بالرمز `diwan.database.ROW_KEY_CHANGED` قبل تنفيذها. ويشمل هذا update يضبط عمود مفتاح، ولو بالقيمة التي فيه، وupsert يغيّر عمود مفتاح، ونموذجًا حُفظ بعد تغيير مفتاحه، و`updateExistingPivot` مع عمود مفتاح. أما upsert الذي لا يفعل غير تكرار أعمدة `uniqueBy` فمسموح. وفي SQLite يُرفض أيضًا ضبط `rowid` أو `_rowid_` أو `oid` في جدول مفتاحه `integer primary key`. وعلى جدول بلا hook تعمل كل هذه.

**تحذير:** على جدول يراقبه row change hook، يجب ألا تضبط الكتابةُ عمود مفتاح. أخرج المفتاح من أعمدة التحديث في `upsert`، ولتغيير مفتاح صف احذفه ثم أدرجه.

=== "Java"

    ```java
    query.table("users").upsert(rows, List.of("email"), List.of("name"));   // the key is not updated
    ```

=== "Kotlin"

    ```kotlin
    query.table("users").upsert(rows, listOf("email"), listOf("name"))   // the key is not updated
    ```

#### إذا توقف التطبيق { #if-the-app-stops }

الكتابة وصفوف الـ hook والـ commit معاملة واحدة. إذا توقف التطبيق قبل الـ commit فلا يملك البيانات ولا صف السجل. وإذا توقف بعده فيملك الاثنين. ولا يتحقق هذا لعبارة SQL خام إلا حين تبلّغ عنها في المعاملة نفسها.

#### الحدود { #limits }

**كل قواعد البيانات**

- لا يُبلَّغ عن الصفوف التي تغيّرها قاعدة البيانات بنفسها: `on delete cascade` و`set null` والـ triggers و`truncate ... cascade`. ولا يُلاحظ المفتاح الذي يغيّره trigger أو عمود مولَّد (generated column).
- لا يُرى SQL الخام إلا حين تبلّغ عنه. ولا تُرى الكتابات التي تجري مباشرة على الـ driver (مشغّل).
- ما تكتبه داخل الـ hook لا يُبلَّغ عنه. وكذلك ما يكتبه مستمع استعلامات أثناء عمل الـ hook.
- ترحيلات البيانات (data migrations) المكتوبة بالـ builder تستدعي الـ hooks.
- تكلّف الكتابة المراقَبة معاملة أو savepoint وقراءةً للمفتاح. ويرى [مستمعو المعاملات](#events-and-the-query-log) تلك المعاملة أو الـ savepoint الإضافية، ويرى مستمعو الاستعلامات وسجل الاستعلامات (query log) العبارات الإضافية. وحدث الاستعلام لكتابة مراقَبة يحمل `QueryKind` نفسه الذي يحمله بلا خطاف.
- تبقى كل مفاتيح الكتابة المجمّعة الواحدة في الذاكرة أثناء عمل الـ hook.
- إذا فشل معالج `onTablesChanged` أو مستمع commit بعد الـ commit رمى الاستدعاء استثناءً، مع أن الصف محفوظ.
- في وضع pretend لا يعمل الـ hook.
- الكتابة المراقَبة تفتح transaction. داخل transaction بدأت على اتصال [session](#sessions)، نفّذها عبر الاتصال الذي يستلمه الـ callback.

**SQLite**

- يجري إدراج القائمة صفًا صفًا. وفي جدول يشير إلى نفسه ضع كل أب قبل أبنائه في القائمة. وتحديث أو حذف أكثر من 20,000 صف من جدول كهذا يجري في عدة عبارات، وقد يفشل بينها.
- يحتاج كل صف في `upsert` إلى قيمة عادية، لا تعبير خام، لكل عمود من `uniqueBy`.
- يرفض التحديث الكبير جدًا، المقسوم على عدة عبارات، وجود استعلام فرعي أو تعبير خام غير `increment` و`decrement` في قيمه.
- حين يتخطى conflict clause أو trigger بعض صفوف update تُرفض الكتابة بالرمز `ROW_CHANGE_UNSUPPORTED`. أما الصفوف التي يتخطاها delete فلا تظهر في `keys()`.
- تعمل `truncate` المراقَبة داخل معاملة، فقد يُرفض تفريغ جدول يشير إلى نفسه بـ `on delete restrict`.
- مع عدة كاتبين تنتظر الكتابةُ المراقَبة التي تفتح معاملتها الخاصة الكاتبَ الآخر. وداخل معاملة قرأت من قبل اضبط `transaction_mode` على `immediate` (انظر [خيارات SQLite](#sqlite-options))، وإلا فقد يظهر خطأ انشغال (busy).

**PostgreSQL**

- يحتاج مستخدم قاعدة البيانات إلى صلاحية قراءة أعمدة المفتاح.
- جدول أب له جداول وارثة (inheritance children) قد يبلّغ عن مفتاح واحد لصفين.
- داخل المعاملة الواحدة فضّل كتابة قائمة على كتابات مراقَبة مفردة كثيرة.
- تبقى معاملتك صالحة بعد فشل كتابة مراقَبة. وبعد فشل كتابة لا يراقبها hook [تُجهض](#a-failed-statement-on-postgresql).

الأخطاء في [رموز الأخطاء](reference/error-codes.md): `ROW_KEY_MISSING` و`ROW_KEY_CHANGED` و`ROW_CHANGE_UNSUPPORTED`. ومعنى الأخير أن الصفوف لا يمكن الإبلاغ عنها، مثلًا على اتصال ليس من اتصالات Diwan.

## وضع pretend { #pretend-mode }

=== "Java"

    ```java
    List<LoggedQuery> plan = db.pretend(p -> p.statement("drop table users"));
    ```

=== "Kotlin"

    ```kotlin
    val plan = db.pretend { p -> p.statement("drop table users") }
    ```

لا شيء يصل إلى قاعدة البيانات. القراءات لا تعيد صفوفًا، والأعداد 0، و`statement` تعيد `true`. ويرى المستمعون العبارات بزمن صفر.

## التجميع (pooling) { #pooling }

اتصالات الـ manager الخاصة تستعمل `DriverManager` وتفتح اتصال JDBC جديدًا عند كل استعارة. هذا يناسب الاختبارات والأدوات الصغيرة. أما الخادم فيجب أن يعطي الـ manager `DataSource` مجمّعًا، كما في وصفة HikariCP (مكتبة pool شائعة لـ JDBC) هذه لاتصال `pgsql` المشحون (`DB_CONNECTION=pgsql`):

=== "Java"

    ```java
    HikariConfig hikari = new HikariConfig();
    hikari.setJdbcUrl("jdbc:postgresql://db.internal:5432/shop");
    hikari.setUsername("shop");
    hikari.setPassword(System.getenv("DB_PASSWORD"));
    hikari.setMaximumPoolSize(10);

    DatabaseManager db = DatabaseManager.builder()
            .config(config)
            .connector(new PostgresConnector())
            .dataSource("pgsql", () -> new HikariDataSource(hikari))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val hikari = HikariConfig().apply {
        jdbcUrl = "jdbc:postgresql://db.internal:5432/shop"
        username = "shop"
        password = System.getenv("DB_PASSWORD")
        maximumPoolSize = 10
    }

    val db = DatabaseManager.builder()
        .config(config)
        .connector(PostgresConnector())
        .dataSource("pgsql") { HikariDataSource(hikari) }
        .build()
    ```

يعمل الـ supplier حين يُبنى الاتصال أول مرة. وتغلق Diwan الـ data source الذي يطبّق `AutoCloseable` عند `purge` أو `close`، و`HikariDataSource` كذلك. واسم غير مُعدّ يُرفض عند بناء الـ manager. ومع الاتصال المباشر مرّر الـ pool إلى `Connection.builder().dataSource(pool)` وأغلقه بنفسك.

لا تُطبَّق `url` و`host` و`port` و`database` و`username` و`password` و`sslmode` و`search_path` و`schema` و`lock_wait` الخاصة بالاتصال على data source تقدّمه؛ اضبطها على الـ pool. ويظل `timezone` ساريًا.

اجعل حجم الـ pool يكفي على الأقل لعدد الخيوط التي تشغّل معاملات في الوقت نفسه. الـ cursor (مؤشر يقرأ الصفوف واحدًا واحدًا) يمسك اتصاله حتى يُغلق، فـ pool من اتصال واحد يتجمّد إذا كتبت داخل الحلقة.

حين لا يمكن تسليم اتصال في الوقت المحدد، يرمي الاستدعاء `QueryException` بالرمز `diwan.database.CONNECTION_UNAVAILABLE` (`DWN-CNX-0002`، النوع `TRANSIENT`). والمعتاد أن الخادم لا خانة اتصال فيه (حالة SQL ‏53300 في PostgreSQL) أو أن الـ pool لا يملك اتصالًا يعيره. وخلف pool قد يبدو الخادم البطيء أو الذي لا يمكن الوصول إليه بالشكل نفسه في المحاولة الأولى، ثم تبلّغ محاولة لاحقة عن الفشل الحقيقي. لم تُنفَّذ أي جملة، وDiwan لا يعيد المحاولة من نفسه:

=== "Java"

    ```java
    try {
        db.select("select id from orders");
    } catch (QueryException e) {
        if (!"DWN-CNX-0002".equals(e.error().code())) {
            throw e;
        }
        // no statement ran: wait, then run the work again
    }
    ```

=== "Kotlin"

    ```kotlin
    try {
        db.select("select id from orders")
    } catch (e: QueryException) {
        if (e.error().code() != "DWN-CNX-0002") {
            throw e
        }
        // no statement ran: wait, then run the work again
    }
    ```

قاعدة الـ pool مصنوعة لـ HikariCP، فقد يبلّغ pool آخر `diwan.core.UNKNOWN` (`DWN-UNK-0000`). وقاعدة SQLite في الذاكرة تبلّغ `CONNECTION_UNAVAILABLE` حين تكون مشغولة، وAndroid لا يرفعه أبدًا. أما `HikariDataSource` الذي يبدأ عند أول استعمال (`new HikariDataSource()` مع setters) فيرمي `RuntimeException` خاصًا به حين لا يستطيع البدء.

## مرجع الدوال { #method-reference }

الدوال العامة التي لا تغطيها الأقسام السابقة، بصف واحد لكل اسم دالة (الـ overloads في صف واحد).

| الدالة | على | ماذا تفعل | مثال |
|---|---|---|---|
| `getName` `getTablePrefix` `getDriverInfo` | `Connection` | معلومات الاتصال: الاسم الذي بُني به، والبادئة المضافة لأسماء الجداول، ووصف قاعدة البيانات خلفه. | `conn.getTablePrefix()` |
| `stickyWrites` | `Connection` | تشغّل callback تبقى فيه القراءات التي تلي كتابة ناجحة على جانب الكتابة، فيرى الحفظ ثم التحديث الصف المحفوظ. بلا جانب قراءة تشغّل الـ callback فقط. انظر [مضيفا القراءة والكتابة](#read-and-write-hosts). | `db.stickyWrites(scope -> scope.selectOne(sql))` |
| `canDeferUntilCommit` | `Connection` | تخبر هل يمكن لـ `afterCommit(Runnable)` الانتظار حتى commit على هذا الاتصال؛ وتعيد `false` حيث ترفض الـ callback. انظر [afterCommit و afterRollback](#aftercommit-and-afterrollback). | `conn.canDeferUntilCommit()` |
| `getDefaultConnection` | `DatabaseManager` | تعيد اسم الاتصال الذي تستخدمه `connection()` في هذا الـ thread. | `db.getDefaultConnection()` |
| `Seeding.run` | `Seeding` | تشغّل seeder على الاتصال الافتراضي، خارج transaction. انظر [الـ Seeders](migrations.md#seeders). | `Seeding.run(db, UserSeeder::new)` |
| `TransactionOptions.isolation` `withIsolation` | `TransactionOptions` | تضبط مستوى العزل للـ transaction الخارجية. `isolation(level)` تبدأ خيارات جديدة، و`withIsolation(level)` تغيّر نسخة. | `TransactionOptions.isolation(TransactionIsolation.SERIALIZABLE)` |
| `TransactionOptions.readOnly` `withReadOnly` | `TransactionOptions` | تجعل الـ transaction الخارجية للقراءة فقط. `readOnly()` تبدأ خيارات جديدة، و`withReadOnly()` تغيّر نسخة. | `TransactionOptions.readOnly()` |
| `isolation` `isReadOnly` | `TransactionOptions` | تقرأ الإعدادات: المستوى كـ `Optional` (فارغ إن لم يُضبط)، وهل طُلبت القراءة فقط. | `options.isolation()` |
| `READ_COMMITTED` `REPEATABLE_READ` `SERIALIZABLE` | `TransactionIsolation` | مستويات العزل التي يمكن للـ transaction أن تطلبها. انظر [مستوى العزل والقراءة فقط](#isolation-level-and-read-only). | `TransactionIsolation.REPEATABLE_READ` |
