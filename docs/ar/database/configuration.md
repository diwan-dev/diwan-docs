# مرجع الإعدادات { #configuration-reference }

كل مفتاح إعداد يقرؤه Diwan في مكان واحد. المفاتيح نفسها مع Maven وGradle: يقرؤها Diwan وقت التشغيل، فلا يعتمد شيء هنا على أداة البناء.

الإعداد من جزأين:

- ملف إعداد، `DatabaseConfigFile` (`org.aristonis.diwan.database.config`). هو المكان الوحيد لكل مفتاح وقيمة افتراضية. ويقرأ أسماء بيئة مثل `DB_HOST`.
- `ConfigSource` (`org.aristonis.diwan.contracts.config.ConfigSource`) تقدّمه أنت. وهو يجيب عن تلك الأسماء بقيم.

تعطي الاثنين إلى `DatabaseConfig.from(file, env)`. تقرأ `from` الملف مرة واحدة وتحتفظ بنسخة. وأي تغيير لاحق في المصدر لا يُرى. وللتطبيق الذي يستعمل `diwan-config` [طريقة ثانية](#with-diwan-config).

وتعطيك حزمة `diwan-config` مصادر جاهزة (map والبيئة وملف properties ومصادر متراكبة وإشارات `${VAR}`) و`MapConfigRepository`، وهي شجرة إعدادات التطبيق المبنية من كائنات `ConfigFile` (`of(env, files...)` و`of(Map)` و`empty()`)، وهي نفسها `ConfigSource`. والتطبيق الذي يحفظ كل إعداداته في مستودع واحد يمرّره إلى `DatabaseConfig.from(config)`، انظر [مع diwan-config](#with-diwan-config). ويمكنك أيضًا كتابة مصدرك، انظر [مصدرك الخاص](#your-own-source).

## بناء الـ manager من الإعدادات { #building-the-manager-from-config }

هناك طريقتان لإعطاء قاعدة البيانات إعداداتها. اختر حسب المكان الذي يحفظ فيه تطبيقك إعداداته.

### Diwan Database وحده { #diwan-database-alone }

استدعِ `DatabaseConfig.from(new DatabaseConfigFile(), env)`. ويجيب `env` عن أسماء `DB_`.

=== "Java"
    ```java
    ConfigSource env = new MapSource(Map.of(
            "DB_CONNECTION", "sqlite",
            "DB_DATABASE", "/var/lib/shop/shop.db"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(new DatabaseConfigFile(), env))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val env: ConfigSource = MapSource(mapOf(
        "DB_CONNECTION" to "sqlite",
        "DB_DATABASE" to "/var/lib/shop/shop.db",
    ))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(DatabaseConfigFile(), env))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

`MapSource` هو الصنف الوارد في [مصدرك الخاص](#your-own-source)، أو أي مصدر من `diwan-config`. و`new MapSource(System.getenv())` يقرأ بيئة العملية.

### مع diwan-config { #with-diwan-config }

استعمل هذه الطريقة حين يحفظ تطبيقك كل إعداداته في مستودع واحد، هو `MapConfigRepository` (`org.aristonis.diwan.config.store`). ابنِه و`DatabaseConfigFile` من بين ملفاته، ثم مرّره وحده إلى `from`.

=== "Java"
    ```java
    // env is the source of the example above
    MapConfigRepository config = MapConfigRepository.of(env,
            new DatabaseConfigFile());   // add the config files of your other packages here
    config.set("database.connections.sqlite.lock_wait", "5000");   // set before from, so it is read

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(config))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    // env is the source of the example above
    val config = MapConfigRepository.of(env,
        DatabaseConfigFile())   // add the config files of your other packages here
    config.set("database.connections.sqlite.lock_wait", "5000")   // set before from, so it is read

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(config))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

تقرأ `from(config)` القيم التي تحت `database`، ومعها التغييرات التي تمت بـ `config.set(...)` قبل الاستدعاء. وتأخذ نسخة ثابتة: فأي تغيير لاحق في المستودع لا يصل إلى قاعدة بيانات تعمل. وتُفحص قيم الاتصالات في اللحظة نفسها وبالأخطاء نفسها كما في الطريقة الأولى.

!!! warning "لا تخلط بين الطريقتين"
    - `from(new DatabaseConfigFile(), config)` تمرّر المستودع على أنه `env`. فيطلب منه الملف أسماء `DB_`، ولذلك تُهمَل قيم `database` التي في المستودع.
    - `from(env)` تمرّر مصدر البيئة على أنه الإعدادات. فتفشل بـ `CONFIG_KEY_MISSING` للمفتاح `database.default`.

`DatabaseConfigFile` هو التعريف: كل مفتاح مع قيمته الافتراضية. و`DatabaseConfig` هو النتيجة المحمَّلة التي يعمل بها الـ manager.

!!! warning "ابنِ الـ manager مرة واحدة"
    ابنِ `DatabaseManager` مرة واحدة عند بدء التطبيق، وشاركه، وأغلقه عند الإيقاف (هو `AutoCloseable`). كل manager يحتفظ بذاكرة مؤقتة خاصة به للاتصالات المبنية لكل اسم. وإن استعملت النماذج فاستدعِ أيضًا `ConnectionResolver.setDefault(...)` مرة واحدة؛ فهو يتبع وحدة eloquent (انظر [النماذج](models.md)). فمع data source supplier يبني كل manager pool خاصًا به، وبدونه تفتح كل جلسة اتصالًا فعليًا خاصًا بها. والـ manager الذي يُبنى لكل طلب أو لكل خطوة في حلقة ولا يُغلق يُبقي اتصالاته مفتوحة، فتنمو الذاكرة وتبلغ قاعدة البيانات حدّ الاتصالات.

## ملف الإعداد { #the-config-file }

يحمل `DatabaseConfigFile` المفتاح `default` وثلاثة اتصالات: `sqlite` و`pgsql` و`android`. وكل مفاتيحه تحت `database`. الاسم في القائمة هو اسم الاتصال، و`driver` حقل داخل الاتصال.

| اسم البيئة | يضبط | الافتراضي | الاتصالات التي تقرؤه |
|---|---|---|---|
| `DB_CONNECTION` | `default` | `sqlite` | الكل |
| `DB_URL` | `url` | غير معيّن | `sqlite` و`pgsql` |
| `DB_HOST` | `host` | `127.0.0.1` | `pgsql` |
| `DB_PORT` | `port` | `5432` | `pgsql` |
| `DB_DATABASE` | `database` | غير معيّن | `sqlite` و`pgsql` |
| `DB_USERNAME` | `username` | غير معيّن | `pgsql` |
| `DB_PASSWORD` | `password` | غير معيّن | `pgsql` |
| `DB_FOREIGN_KEYS` | `foreign_keys` | `true` | `sqlite` |
| `DB_LOCK_WAIT` | `lock_wait` | غير معيّن | الكل |
| `DB_SSLMODE` | `sslmode` | غير معيّن | `pgsql` |
| `DB_TIMEZONE` | `timezone` | غير معيّن | الكل |

مع الصنف وحده وبلا أي قيمة بيئة، يكون الاتصال الافتراضي `sqlite`، ويفشل أول استعمال له بالرسالة `Config key [database.connections.sqlite.database] must name a database path or :memory:`.

!!! warning "بعض أسماء البيئة مشتركة"
    `DB_URL` و`DB_DATABASE` و`DB_LOCK_WAIT` و`DB_TIMEZONE` يقرؤها أكثر من اتصال. اضبط `DB_CONNECTION` ليطابقها. فـ `DB_URL` الخاص بـ PostgreSQL من دون `DB_CONNECTION=pgsql` يصل إلى اتصال `sqlite`، وهو يرفضه. والتطبيق الذي يستعمل اتصالين في الوقت نفسه يحتاج أسماء بيئة خاصة به، انظر [اتصالان](#two-connections). ومن السهل نسيان `DB_CONNECTION`. فمع تسجيل الـ connectors كليهما، ووجود `DB_HOST` و`DB_DATABASE=shop` بلا `DB_CONNECTION`، يعمل التطبيق دون أي خطأ على ملف SQLite محلي اسمه `shop`. سجّل الـ connectors التي يستعملها التطبيق فقط: عندئذ يفشل الاتصال الخاطئ عند أول استعمال له، لأنه لا connector مسجلًا للـ driver الخاص به.

## القيم { #values }

تُقرأ القيم كما كُتبت تمامًا. لا يقصّها Diwan (trim) ولا يغيّر حالة أحرفها ولا يقبل صيغة أوسع مما يقبله الـ getter المكتوب من contracts. مسار SQLite بمسافة في آخره يسمّي ملفًا بتلك المسافة، و`":memory: "` بمسافة في آخره ملف، لا ذاكرة.

المفتاح المفقود، والمفتاح المخزَّن بقيمة `null`، والقائمة أو المجموعة الفارغة تعني كلها "غير معيّن". ولا يضيف Diwan قيمة افتراضية من عنده: المفتاح الذي يتركه الملف يبقى لاختيار الاتصال أو driver قاعدة البيانات.

النص الفارغ قيمة. إن كان مصدرك يحمّل ملف `.env` فافحص الأسطر التي تنتهي عند `=`.

!!! warning "القيم الفارغة والأعلام و`null`"
    - `DB_PORT=` و`DB_LOCK_WAIT=` و`DB_FOREIGN_KEYS=` و`DB_TIMEZONE=` تُرفض حين يقرؤها الـ connector.
    - `DB_URL=` تُرفض. احذف السطر بدلًا من ذلك.
    - `DB_PASSWORD=` كلمة سر فارغة.
    - `DB_PASSWORD=null` هي كلمة السر `null` بأحرفها الأربعة. احذف السطر لتبقى غير معيّنة.
    - `DB_FOREIGN_KEYS` تقبل `true` أو `false` بأي حالة أحرف. أما `0` و`1` و`yes` و`no` و`on` و`off` فمرفوضة.

اسم الاتصال واسم الخيار لا يحتويان نقطة، لأن المفتاح يُمشى مقطعًا بعد مقطع.

## متى تُفحص القيمة { #when-a-value-is-checked }

تفحص `DatabaseConfig.from(file, env)` الملف ككل فقط:

- `key()` الملف هو `database`؛
- لا اسم فيه نقطة، ولكل قيمة نوع يمكن أن يحمله الإعداد (نص، رقم، boolean، enum، مدة، قائمة، map)؛
- `default` معيّن ويسمّي اتصالًا.

أما `DatabaseConfig.from(config)` فتفحص `default` فقط. فالمستودع فحص الأسماء وأنواع القيم من قبل. والملف الذي له `key()` آخر يُحفظ تحت ذلك المفتاح، فلا تجده `from(config)` وتفشل بـ `CONFIG_KEY_MISSING` للمفتاح `database.default`.

القيمة التي داخل اتصال تُفحص حين تُقرأ، ويقرؤها الـ connector حين يفتح الـ manager الاتصال. و`DatabaseConfig.connection(name)` لا تقرأ شيئًا، فلا ترمي بسبب قيمة خاطئة. والإعداد الذي لا يقرؤه الـ connector لا يُفحص، مثل `port` سيئ على `sqlite`، أو `host` سيئ على `pgsql` حين يكون `url` معيّنًا. فـ `DB_PORT` السيئ لا يوقف أبدًا تطبيقًا يستعمل `sqlite` وحده. ومع data source تزوّده أنت، يُفحص `timezone` و`lock_wait` أولًا دائمًا. ويُقرأ `migration_lock` عند أول بناء لـ migrator للاتصال.

على الخادم، تقرأ `db.connection()` إعدادات الاتصال الافتراضي وحده، ولا تتصل بـ PostgreSQL. ولكي تجد مضيفًا خاطئًا أو كلمة مرور خاطئة عند بدء التطبيق، افتح كل اتصال يستعمله التطبيق باسمه ونفّذ استعلامًا واحدًا:

=== "Java"
    ```java
    // The connections this application uses, by name.
    for (String name : List.of("pgsql", "sqlite")) {
        db.connection(name).statement("select 1");   // opens the connection and runs one query
    }
    ```
=== "Kotlin"
    ```kotlin
    // The connections this application uses, by name.
    for (name in listOf("pgsql", "sqlite")) {
        db.connection(name).statement("select 1")   // opens the connection and runs one query
    }
    ```

لا تمرّ على `names()`: فالملف المشحون يحوي اتصالات لا يملك التطبيق connector لها، وقد يضيف إصدار لاحق غيرها. وتعمل `statement` على جانب الكتابة. أما [جانب القراءة](connections.md#read-and-write-hosts) فلا يُتصل به إلا بقراءة، مثل `selectOne("select 1")`.

## الأخطاء { #errors }

| المشكلة | الخطأ |
|---|---|
| مفتاح مطلوب مفقود أو `null`: `database.default`، أو `driver` في اتصال. والاتصال الذي هو قيمة مفردة لا مجموعة ليس فيه `driver`. | `DiwanContractsConfigException` من contracts، الرمز `CONFIG_KEY_MISSING` |
| صيغة خاطئة (منفذ ليس رقمًا، أو `foreign_keys=0`)، أو قائمة أو مجموعة غير فارغة حيث يأخذ الإعداد قيمة واحدة | `DiwanContractsConfigException` من contracts، الرمز `CONFIG_VALUE_INVALID` |
| قاعدة يعرفها Diwan وحده: نطاق، أو driver فارغ، أو default غير معروف، أو مفتاح قراءة غير معروف، أو `open_mode` على جانب قراءة SQLite، أو `url` فارغ، أو غياب مسار قاعدة البيانات أو المضيف، أو اختلاف `busy_timeout` و`lock_wait`، أو ملف مفتاحه ليس `database` | `DatabaseConfigException`، الرمز `INVALID_CONFIG` |

استثناء contracts ليس `DiwanDatabaseException`. ويصل إلى من استدعى `from(...)`، أو استدعى ما يفتح الاتصال، كما رُمي.

خطأ القيمة السيئة يسمّي المفتاح كاملًا، مثل `database.connections.pgsql.port`، و`key()` في `DatabaseConfigException` تعيد هذا المفتاح الكامل. ومعظم رسائله، بعد رمز الخطأ، بالشكل `Config key [<full key>] ...`. رسالتان ليستا كذلك: default غير معروف (`Default connection [x] is not configured. Known connections: ...`) ومفتاح ملف خاطئ (`The config file must have the key [database]`). وقيمة جانب القراءة المرفوضة تُسمّى `read.<option>`. ولا يُظهر أي خطأ قيمة، فلا تصل كلمة سر خاطئة الكتابة إلى سجل (log). وقد يظهر اسم اتصال أو اسم driver.

## database.default { #databasedefault }

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `database.default` | `DB_CONNECTION` | `require` | اسم اتصال | لا شيء | `sqlite` | مفقود أو `null`: `CONFIG_KEY_MISSING`. اسم بلا اتصال، والاسم الفارغ منه: `DatabaseConfigException` يسرد الاتصالات المعروفة. |

هو الاتصال الذي تستعمله `manager.connection()` و`manager.query()` و`manager.schema()` حين لا تعطي اسمًا.

## مفاتيح الاتصال (كل الـ drivers) { #connection-keys-all-drivers }

الاتصال هو `database.connections.<name>.<key>`. وبالـ `<name>` تطلب الاتصال من الـ manager، ويظهر في كل خطأ يخصه. أسماء البيئة والقيم الافتراضية أدناه هي التي في `DatabaseConfigFile`.

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `driver` | لا يوجد | `require` | `sqlite` أو `pgsql` أو `android`، أو اسم connector خاص بك | لا شيء | `sqlite` و`pgsql` و`android` | مفقود أو `null`: `CONFIG_KEY_MISSING`. فارغ: `DatabaseConfigException`، `must name a driver`. لا connector مسجَّل له: `DiwanDatabaseException`. |
| `url` | `DB_URL` (`sqlite` و`pgsql`) | `getString` | JDBC URL كامل. عند ضبطه لا تُستعمل `host` و`port` و(في `pgsql`) `database`. ويُقنَّع أينما طُبعت الإعدادات. | لا شيء | غير معيّن | فارغ: `DatabaseConfigException`، `must not be empty`. |
| `host` | `DB_HOST` (`pgsql`) | `getString` | مضيف الخادم: اسم، أو عنوان IPv4، أو عنوان IPv6 بأقواس أو من دونها، أو عدة مضيفين مفصولين بفواصل. مطلوب في `pgsql` حين لا يوجد `url`. | لا شيء | `127.0.0.1` (`pgsql`) | `pgsql`: فارغ، أو يحوي `/ ? # & ; = @ \` أو `[` `]` أو `%` (خارج الأقواس) أو مسافة أو محرف تحكّم: `DatabaseConfigException`، `is not a plain host name or address`. |
| `port` | `DB_PORT` (`pgsql`) | `getInt` | عدد صحيح من 1 إلى 65535: أرقام، بلا علامة زائد ولا مسافة | لا شيء | `5432` (`pgsql`). وإن لم يُعيَّن لم يحمل الـ URL منفذًا ويستعمل driver الخاص بـ PostgreSQL المنفذ 5432. | ليس عددًا صحيحًا: `CONFIG_VALUE_INVALID`. خارج النطاق: `DatabaseConfigException`، `must be between 1 and 65535`. |
| `database` | `DB_DATABASE` (`sqlite` و`pgsql`) | `getString` | في `pgsql` اسم قاعدة البيانات. وفي `sqlite` مسار ملف أو `:memory:`. مطلوب من دون `url`. | لا شيء | غير معيّن | مفقود أو فارغ من دون `url`: `DatabaseConfigException`. |
| `username` | `DB_USERNAME` (`pgsql`) | `getString` | اسم الدخول، يُمرَّر إلى JDBC driver | لا شيء | غير معيّن | لا شيء |
| `password` | `DB_PASSWORD` (`pgsql`) | `getString` | كلمة السر، تُمرَّر إلى JDBC driver. تُقنَّع بـ `***` أينما طُبعت الإعدادات. | لا شيء | غير معيّن | لا شيء |
| `prefix` | لا يوجد | `getString` | حروف ASCII وأرقام وشرطات سفلية فقط، تُضاف أمام اسم كل جدول | لا شيء | فارغ | `DiwanDatabaseException` عند بناء الاتصال. |
| `lock_wait` | `DB_LOCK_WAIT` | `getLong` | عدد صحيح من 1 إلى 2147483647 | ميلي ثانية (`5000` = 5 ثوان) | غير معيّن | ليس عددًا صحيحًا: `CONFIG_VALUE_INVALID`. خارج النطاق: `DatabaseConfigException`، `must be between 1 and 2147483647 milliseconds`. |
| `timezone` | `DB_TIMEZONE` | `getString` ثم فحص المنطقة | معرّف IANA (`Asia/Dubai`)، أو معرّف قصير، أو `UTC`، أو إزاحة بالدقائق الكاملة (`+03:00`) | لا شيء | غير معيّن | قيمة فارغة أو مسافة أو قيمة سيئة أخرى: `DatabaseConfigException`. |
| `strict_transactions` | لا يوجد | `getBoolean` | `true` أو `false` بأي حالة ASCII | لا شيء | `true` | `CONFIG_VALUE_INVALID`. |
| `thread_bound_transactions` | لا يوجد | `getBoolean` | `true` أو `false` بأي حالة ASCII | لا شيء | `true` | `CONFIG_VALUE_INVALID`. |

- `lock_wait` هو المدة التي تنتظرها الجلسة على قفل. انظر [انتظار القفل](connections.md#lock-wait).
- `timezone` هي المنطقة التي تكون بها أوقات الجدار في قاعدة البيانات. تكتب النماذج التواريخ وتقرؤها بها (انظر [المنطقة الزمنية](models.md#time-zone)). وعلى `pgsql` تضبط أيضًا منطقة الجلسة لكل اتصال.
- `strict_transactions` يرفض استدعاءً على الجذر من thread داخل transaction للاتصال لا يرتبط بها: معاملة بدأت على اتصال `session(...)`، أو نطاق `beginTransaction()`، أو أي transaction حين يكون `thread_bound_transactions` مطفأً. انظر [المعاملات الصارمة](connections.md#strict-transactions). أطفئه فقط للكود الذي يكتب خارج الـ transaction عمدًا.
- `thread_bound_transactions`: استدعاء `transaction(...)` على الجذر يربط الـ thread الذي استدعاه، فيعمل كل استدعاء آخر يجريه ذلك الـ thread على الجذر (النماذج والاستعلامات والعلاقات) داخل الـ transaction. ولا تنضم الـ threads الأخرى. أطفئه لتعود استدعاءات الـ thread على الجذر إلى جلسة خاصة بها.

أي مفتاح آخر مباشرة تحت الاتصال هو خيار. ويقرؤه الـ connector حين يُفتح الاتصال، والخيار الذي لا يقرؤه أي connector يُتجاهل. وتسرد الأقسام التالية الخيارات التي تقرؤها الـ connectors المدمجة.

الإعداد يأخذ قيمة واحدة. والقائمة أو المجموعة (map) تحت إعداد يُقرأ تُرفض بـ `CONFIG_VALUE_INVALID` من contracts، ويسمّي الخطأ المفتاح الكامل. والقائمة أو المجموعة الفارغة تعني غير معيّن.

### مفاتيح جانب القراءة { #read-side-keys }

يمكن أن يسمّي الاتصال قاعدة بيانات ثانية للقراءات العادية، تحت `database.connections.<name>.read.<key>`. انظر [مضيفا القراءة والكتابة](connections.md#read-and-write-hosts). يسرد `DatabaseConfigFile` هذه المفاتيح بلا اسم بيئة وبلا قيمة، فليس له جانب قراءة. ولتحصل على واحد أعط المفاتيح قيمة في [نسختك](#changing-the-config).

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `read.host` (`pgsql`) | لا يوجد | `getString` | مضيف قاعدة القراءة | لا شيء | `host` الخاص بالاتصال | مثل `host`. |
| `read.port` (`pgsql`) | لا يوجد | `getInt` | عدد صحيح من 1 إلى 65535 | لا شيء | `port` الخاص بالاتصال | ليس عددًا صحيحًا: `CONFIG_VALUE_INVALID`. خارج النطاق: `DatabaseConfigException`. |
| `read.database` (`sqlite` و`pgsql`) | لا يوجد | `getString` | اسم قاعدة البيانات، أو مسار الملف في `sqlite` | لا شيء | `database` الخاص بالاتصال | مثل `database`. |
| `read.username` (`pgsql`) | لا يوجد | `getString` | اسم الدخول لقاعدة القراءة | لا شيء | `username` الخاص بالاتصال | لا شيء |
| `read.password` (`pgsql`) | لا يوجد | `getString` | كلمة سر قاعدة القراءة. تُقنَّع بـ `***` أينما طُبعت الإعدادات. | لا شيء | `password` الخاص بالاتصال | لا شيء |
| `read.url` (`sqlite` و`pgsql`) | لا يوجد | `getString` | JDBC URL كامل لقاعدة القراءة. يُقنَّع أينما طُبعت الإعدادات. | لا شيء | `url` الخاص بالاتصال، فقط حين لا يضبط `read` أيًّا من `url` و`host` و`port` و`database` | فارغ: `DatabaseConfigException`. |

أسماء الاتصالات بين القوسين هي التي يسرد الملف المشحون لها مجموعة `read`. و`read` مجموعة لا قيمة: إعطاء `read` قيمة خاصة، أو وضع مفتاح تحته غير الستة أعلاه، يرمي `DatabaseConfigException`. وما لا تضبطه تحت `read.` يأخذه جانب القراءة من الاتصال، ومنه `driver` و`prefix`. وجانب القراءة في `sqlite` يفتح قاعدته للقراءة فقط دائمًا. ووجود `open_mode` في `read.url`، أو في `url` يرثه جانب القراءة، يُرفض بـ `DatabaseConfigException` يسمّي المفتاح الكامل. وعلى جانب الكتابة يُستعمل `open_mode` الذي في `url` كما هو. وقاعدة الذاكرة لا يكون لها جانب قراءة. وعلى Android لا يُقبل جانب قراءة.

## SQLite { #sqlite }

الـ driver هو `sqlite`. تُضاف الخيارات إلى الـ JDBC URL، سواء جاء من `url` أو من `database`. والإعداد المكتوب أصلًا في الـ `url` يُترك كما هو. والاستثناء الوحيد هو `open_mode` على [جانب القراءة](#read-side-keys)، فيُرفض.

على الـ JVM يأتي connector الخاص بـ `sqlite` مع `diwan-database-sqlite-jdbc`، الذي يجلب أيضًا SQLite JDBC driver. وعلى Android انظر [Android](android.md).

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `url` | `DB_URL` | `getString` | URL يبدأ بـ `jdbc:sqlite:` بأي حالة أحرف | لا شيء | غير معيّن | URL آخر: `DatabaseConfigException`، `must start with jdbc:sqlite:`. لا يُفحص حين تقدّم data source. |
| `database` | `DB_DATABASE` | `getString` | مسار ملف أو `:memory:`. الملف يفتح تلك القاعدة. والقيمة التي تبدأ بـ `:resource:` تُرفض؛ أما `url` فيُستعمل كما كُتب. `:memory:` (وكذلك هدف فارغ أو `file::memory:` أو `mode=memory`) يفتح قاعدة خاصة في الذاكرة تعيش بعمر الاتصال. | لا شيء | غير معيّن | من دون `url` و`database`، أو فارغ: `DatabaseConfigException`، `must name a database path or :memory:`. وجود `?` فيه: `must not contain a ? character`؛ ضع إعدادات الـ driver في `url`. وما يبدأ بـ `:resource:`: `DatabaseConfigException`. |
| `foreign_keys` | `DB_FOREIGN_KEYS` | `getBoolean` | `true` أو `false` بأي حالة ASCII | لا شيء | `true`. ملف بلا هذا المفتاح: المفاتيح الأجنبية مطفأة. | `CONFIG_VALUE_INVALID`. |
| `busy_timeout` | لا يوجد | `getLong` | عدد صحيح من 0 إلى 2147483647 | ميلي ثانية (`5000` = 5 ثوان) | غير معيّن: افتراضي الـ driver (ملف)، `30000` (الذاكرة) | ليس عددًا صحيحًا: `CONFIG_VALUE_INVALID`. خارج النطاق: `DatabaseConfigException`. |
| `transaction_mode` | لا يوجد | `getEnum` | `deferred` أو `immediate` أو `exclusive` بأي حالة ASCII | لا شيء | غير معيّن: افتراضي SQLite driver، وهو `deferred` | `CONFIG_VALUE_INVALID`. |

!!! warning "النسخة التي بلا `foreign_keys` تعمل والمفاتيح الأجنبية مطفأة"
    تترك SQLite المفاتيح الأجنبية مطفأة ما لم يشغّلها الاتصال. و`DatabaseConfigFile` يشغّلها. ونسخة الملف التي تترك `foreign_keys` تعمل من دونها، ولا يقول ذلك أي خطأ.

- `busy_timeout` هو المدة التي تنتظرها الجلسة على قفل قبل أن تفشل. و`lock_wait` هو الانتظار نفسه بالاسم المشترك بين كل الـ drivers. وحين يُضبط الاثنان يجب أن يعطيا العدد نفسه من الميلي ثانية، وإلا رمى الاتصال `DatabaseConfigException`، `must agree with busy_timeout: both name the same wait`. وفي قاعدة الملف يضبط `lock_wait` أيضًا مدة انتظار الترحيل (migration) على قفل ملف الترحيل (60 ثانية حين لا يُعيَّن).
- `transaction_mode` هو نوع المعاملة التي يبدؤها `BEGIN`.
- الـ data source الذي تقدّمه يُستعمل كما هو، فلا يُطبَّق عليه `url` ولا `database` ولا `foreign_keys` ولا `busy_timeout` ولا `transaction_mode`.

## PostgreSQL { #postgresql }

الـ driver هو `pgsql`. انظر أيضًا [مفاتيح الاتصال](#connection-keys-all-drivers) لمعرفة `url` و`host` و`port` و`database` و`username` و`password` و`lock_wait` و`timezone`.

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `sslmode` | `DB_SSLMODE` | `getString` | `disable` و`require` و`verify-full` وغيرها، كما يعرّفها PostgreSQL JDBC driver. تُضاف إلى الـ URL معاملًا باسم `sslmode`؛ وتُتخطى حين يحويه الـ `url` أصلًا. | لا شيء | غير معيّن | قائمة أو مجموعة: `CONFIG_VALUE_INVALID`. والنص الفارغ يُمرَّر معاملًا فارغًا. |
| `search_path` | لا يوجد | `getString` | نص: schema واحدة، أو عدة مفصولة بفواصل، مثل `tenant,public`، وليست قائمة أبدًا. تصير `search_path` للجلسة. تُضاف إلى الـ URL باسم `currentSchema`؛ وتُتخطى حين يحوي الـ `url` أصلًا `currentSchema`. | لا شيء | غير معيّن | قائمة أو مجموعة: `CONFIG_VALUE_INVALID`. |
| `schema` | لا يوجد | `getString` | مثل `search_path`؛ تُستعمل فقط حين لا يُعيَّن `search_path` | لا شيء | غير معيّن | قائمة أو مجموعة: `CONFIG_VALUE_INVALID`. |
| `migration_lock` | لا يوجد | `getString` | اسم قفل الترحيل، وهو قفل استشاري (advisory lock) على مستوى الجلسة. الاتصالات التي تسمّي القفل نفسه ينتظر بعضها بعضًا. | لا شيء | `diwan-migrations` | فارغ: `DatabaseConfigException`، `must not be blank`. قائمة أو مجموعة: `CONFIG_VALUE_INVALID`. |

من دون `sslmode`، لا في الإعدادات ولا في الـ `url`، يستعمل PostgreSQL JDBC driver القيمة `prefer`. وهي ترجع إلى نص غير مشفر حين يرفض الخادم، أو أحد على الشبكة، TLS. للخادم البعيد استعمل `verify-full`: فهي تشفّر وتتحقق من شهادة الخادم واسم مضيفه. وتحتاج إلى شهادة الجهة التي وقّعت شهادة الخادم، ويقرؤها الـ driver افتراضيًا من `~/.postgresql/root.crt`. أما `require` فتشفّر لكنها لا تتحقق من الخادم. انظر [صفحة SSL الخاصة بالـ driver](https://jdbc.postgresql.org/documentation/ssl/).

على `pgsql` يضيف `lock_wait` النص `-c lock_timeout=<ms>` إلى معامل `options` في الـ URL.

الـ data source الذي تقدّمه يُستعمل كما هو، فلا يُطبَّق عليه `url` ولا `host` ولا `port` ولا `database` ولا `username` ولا `password` ولا `sslmode` ولا `search_path` ولا `schema` ولا `lock_wait`. اضبطها على الـ pool. ويظل `timezone` و`migration_lock` ساريين.

على PostgreSQL يشغّل Diwan أيضًا `SET TIME ZONE` لأجل `timezone` على كل اتصال يسلّمه، سواء بُني الـ data source من الإعدادات أو قُدِّم. والـ pool الذي يعيد ضبط الجلسات بـ `DISCARD ALL` أو `RESET ALL` يلغيها: اضبط المنطقة في SQL التهيئة للـ pool أو على الخادم بدلًا من ذلك. والإزاحة مثل `+03:00` تعني UTC+3. ومن دون `timezone` يحوّل PostgreSQL القيمة بمنطقة الجلسة، وهي تتبع الـ JVM. خزّن `Instant` في عمود `timestamptz`، فهو يحفظ اللحظة مهما كانت المنطقة.

ويحصل اتصال `pgsql` أيضًا على قفل ترحيل، وهو قفل استشاري يمنع عمليتين من ترحيل قاعدة واحدة في الوقت نفسه. والتطبيقات المنفصلة التي تتشارك قاعدة واحدة ينبغي أن يستعمل كل منها اسم `migration_lock` خاصًا به، وإلا انتظر كل منها ترحيلات الآخر.

## Android { #android }

الـ driver هو `android`. قاعدة البيانات نفسها تأتي من `SQLiteOpenHelper` الذي تعطيه لـ `AndroidConnector.of(...)` في الكود، فلا تُستعمل مفاتيح الاتصال `url` و`host` و`port` و`database` و`username` و`password`. وتظل `prefix` و`timezone` و`strict_transactions` و`thread_bound_transactions` سارية. ويكفي `DB_CONNECTION=android` لاستعمال اتصال `android` المشحون. وجانب القراءة مرفوض بـ `DatabaseConfigException`. انظر [Android](android.md).

| المفتاح | اسم البيئة | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|---|
| `lock_wait` | `DB_LOCK_WAIT` | `getLong` | عدد صحيح من 1 إلى 2147483647. هو مدة انتظار الجلسة على قفل. ويضبط أيضًا مدة انتظار الترحيل على قفل ملف الترحيل (60 ثانية حين لا يُعيَّن). | ميلي ثانية (`5000` = 5 ثوان) | غير معيّن: تحتفظ قاعدة البيانات بمهلتها | ليس عددًا صحيحًا: `CONFIG_VALUE_INVALID`. خارج النطاق: `DatabaseConfigException`. |
| `transaction_mode` | لا يوجد | `getEnum` | `immediate` أو `exclusive` بأي حالة ASCII. و`immediate` تستعمل معاملة غير حصرية. | لا شيء | غير معيّن: `exclusive` | أي نص آخر: `CONFIG_VALUE_INVALID`. و`deferred`: `DatabaseConfigException`، `must be immediate or exclusive`. |

## تغيير الإعداد { #changing-the-config }

لتغيّر مفتاحًا أو قيمة افتراضية، أو لتسمّي الاتصالات بطريقتك، أو لتستعمل اتصالين من driver واحد، انسخ `DatabaseConfigFile` إلى حزمة الإعداد في تطبيقك، وعدّل النسخة ومرّرها إلى `from` (أو، [مع diwan-config](#with-diwan-config)، إلى `MapConfigRepository.of`). انسخه ولا ترثه (extend). لا يُدمج شيء: النسخة هي الإعداد كله.

بعد ترقية Diwan قارن نسختك بالصنف المشحون. فالمفتاح الذي ينقص نسختك يكون غير معيّن، ولا يخبرك أي خطأ بذلك (المطلوب فقط `default` و`driver`).

هذه النسخة تغيّر قيمة افتراضية واحدة: من دون `DB_DATABASE` يفتح اتصال `sqlite` الملف `app.db`.

=== "Java"
    ```java
    package com.example.app.config;

    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class DatabaseConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> sqliteRead = new LinkedHashMap<>();
            sqliteRead.put("url", null);
            sqliteRead.put("database", null);

            Map<String, Object> sqlite = new LinkedHashMap<>();
            sqlite.put("driver", "sqlite");
            sqlite.put("url", env.getString("DB_URL").orElse(null));
            sqlite.put("database", env.getString("DB_DATABASE").orElse("app.db"));   // changed
            sqlite.put("prefix", "");
            sqlite.put("foreign_keys", env.getString("DB_FOREIGN_KEYS").orElse("true"));
            sqlite.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            sqlite.put("busy_timeout", null);
            sqlite.put("transaction_mode", null);
            sqlite.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            sqlite.put("strict_transactions", "true");
            sqlite.put("thread_bound_transactions", "true");
            sqlite.put("read", sqliteRead);

            Map<String, Object> pgsqlRead = new LinkedHashMap<>();
            pgsqlRead.put("url", null);
            pgsqlRead.put("host", null);
            pgsqlRead.put("port", null);
            pgsqlRead.put("database", null);
            pgsqlRead.put("username", null);
            pgsqlRead.put("password", null);

            Map<String, Object> pgsql = new LinkedHashMap<>();
            pgsql.put("driver", "pgsql");
            pgsql.put("url", env.getString("DB_URL").orElse(null));
            pgsql.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            pgsql.put("port", env.getString("DB_PORT").orElse("5432"));
            pgsql.put("database", env.getString("DB_DATABASE").orElse(null));
            pgsql.put("username", env.getString("DB_USERNAME").orElse(null));
            pgsql.put("password", env.getString("DB_PASSWORD").orElse(null));
            pgsql.put("prefix", "");
            pgsql.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            pgsql.put("sslmode", env.getString("DB_SSLMODE").orElse(null));
            pgsql.put("search_path", null);
            pgsql.put("schema", null);
            pgsql.put("migration_lock", "diwan-migrations");
            pgsql.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            pgsql.put("strict_transactions", "true");
            pgsql.put("thread_bound_transactions", "true");
            pgsql.put("read", pgsqlRead);

            Map<String, Object> android = new LinkedHashMap<>();
            android.put("driver", "android");
            android.put("prefix", "");
            android.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            android.put("transaction_mode", null);
            android.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            android.put("strict_transactions", "true");
            android.put("thread_bound_transactions", "true");

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("sqlite", sqlite);
            connections.put("pgsql", pgsql);
            connections.put("android", android);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("sqlite"));
            values.put("connections", connections);
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class DatabaseConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val sqlite = linkedMapOf<String, Any?>(
                "driver" to "sqlite",
                "url" to env.getString("DB_URL").orElse(null),
                "database" to env.getString("DB_DATABASE").orElse("app.db"),   // changed
                "prefix" to "",
                "foreign_keys" to env.getString("DB_FOREIGN_KEYS").orElse("true"),
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "busy_timeout" to null,
                "transaction_mode" to null,
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
                "read" to linkedMapOf<String, Any?>("url" to null, "database" to null),
            )

            val pgsql = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "url" to env.getString("DB_URL").orElse(null),
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "prefix" to "",
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "sslmode" to env.getString("DB_SSLMODE").orElse(null),
                "search_path" to null,
                "schema" to null,
                "migration_lock" to "diwan-migrations",
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
                "read" to linkedMapOf<String, Any?>(
                    "url" to null, "host" to null, "port" to null,
                    "database" to null, "username" to null, "password" to null),
            )

            val android = linkedMapOf<String, Any?>(
                "driver" to "android",
                "prefix" to "",
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "transaction_mode" to null,
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("sqlite"),
                "connections" to linkedMapOf("sqlite" to sqlite, "pgsql" to pgsql, "android" to android),
            )
        }
    }
    ```

مرّر النسخة حيث كنت تمرّر الملف المشحون:

=== "Java"
    ```java
    DatabaseConfig config = DatabaseConfig.from(new com.example.app.config.DatabaseConfigFile(), env);
    ```
=== "Kotlin"
    ```kotlin
    val config = DatabaseConfig.from(com.example.app.config.DatabaseConfigFile(), env)
    ```

### اتصالان { #two-connections }

يمكن للملف أن يسمّي اتصالاته وأسماء البيئة كما يشاء. هذا الملف فيه اتصال PostgreSQL اسمه `main`، وهو الافتراضي، واتصال SQLite اسمه `cache` باسم بيئة خاص به، فلا يتشارك الاثنان `DB_DATABASE`.

=== "Java"
    ```java
    public class ShopConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> main = new LinkedHashMap<>();
            main.put("driver", "pgsql");
            main.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            main.put("port", env.getString("DB_PORT").orElse("5432"));
            main.put("database", env.getString("DB_DATABASE").orElse(null));
            main.put("username", env.getString("DB_USERNAME").orElse(null));
            main.put("password", env.getString("DB_PASSWORD").orElse(null));
            main.put("sslmode", env.getString("DB_SSLMODE").orElse(null));

            Map<String, Object> cache = new LinkedHashMap<>();
            cache.put("driver", "sqlite");
            cache.put("database", env.getString("CACHE_DATABASE").orElse("cache.db"));
            cache.put("foreign_keys", "true");

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("main", main);
            connections.put("cache", cache);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("main"));
            values.put("connections", connections);
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    class ShopConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val main = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "sslmode" to env.getString("DB_SSLMODE").orElse(null),
            )

            val cache = linkedMapOf<String, Any?>(
                "driver" to "sqlite",
                "database" to env.getString("CACHE_DATABASE").orElse("cache.db"),
                "foreign_keys" to "true",
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("main"),
                "connections" to linkedMapOf("main" to main, "cache" to cache),
            )
        }
    }
    ```

## الـ connectors المخصصة { #custom-connectors }

يقرأ الـ connector المخصص خيارًا واحدًا من اتصاله بـ `config.option(name, type)`. وتكون النتيجة فارغة حين لا يكون الخيار معيّنًا. والقائمة أو المجموعة، أو القيمة التي لا يمكن تحويلها، تُرفض بـ `CONFIG_VALUE_INVALID` ويسمّي الخطأ المفتاح الكامل. والنوع هو أحد ما يحوّل إليه `ConfigSource.get`: نص، أو `int`، أو `long`، أو `double`، أو `boolean` (وأصنافها المغلِّفة أيضًا)، أو `Duration`، أو enum.

و`pool` أدناه هو كائن إعدادات الـ connection pool عندك، مثل `HikariConfig`. طبّق الخيار فقط حين يكون معيّنًا:

=== "Java"
    ```java
    config.option("pool_size", Integer.class).ifPresent(pool::setMaximumPoolSize);   // applied only when set
    ```
=== "Kotlin"
    ```kotlin
    config.option("pool_size", Int::class.java).ifPresent { pool.maximumPoolSize = it }   // applied only when set
    ```

اجعل القيمة الافتراضية في نسختك من ملف الإعداد، لا في الـ connector:

=== "Java"
    ```java
    pgsql.put("pool_size", env.getString("DB_POOL_SIZE").orElse("10"));
    ```
=== "Kotlin"
    ```kotlin
    pgsql["pool_size"] = env.getString("DB_POOL_SIZE").orElse("10")
    ```

تعطي `config.key("pool_size")` المفتاح الكامل للخيار، `database.connections.<name>.pool_size`، لرسائل الخطأ عندك.

في الإعداد الذي تعيده `config.readConfig()` تستعمل `option` و`key` قيمة مجموعة `read` ومفتاحها حين تعيّن تلك المجموعة الإعداد. ولا تقبل مجموعة `read` إلا [مفاتيح جانب القراءة](#read-side-keys)، فخياراتك الخاصة تأتي دائمًا من الاتصال.

`config.toString()` آمنة للتسجيل في السجلات: تخفي الأسرار وتسرد أسماء خياراتك فقط.

وتعيد `config.prefix()` و`config.strictTransactions()` و`config.threadBoundTransactions()` قيمة `Optional`. مرّر كلًّا منها إلى الـ builder فقط حين تكون موجودة.

## مصدرك الخاص { #your-own-source }

المصدر صنف فيه `get` و`keys` و`snapshot`. تعيد `snapshot(prefix)` مصدرًا للقراءة فقط لفرع واحد: مفاتيحه نسبية إلى البادئة، وقيمه مثبّتة وقت الاستدعاء. وتقول `prefix()` عند أي فرع قُرئ المصدر، وهي فارغة للمصدر الكامل.

هذا المصدر يقرأ خريطة، ومفاتيحها أسماء البيئة مثل `DB_HOST`. دوال المفاتيح في `ConfigKeys` تصل المفتاح بالفرع وتتحقق منه وتقسمه إلى مقاطع كما يتطلب العقد.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.HashMap;
    import java.util.List;
    import java.util.Map;
    import java.util.Optional;
    import java.util.Set;
    import java.util.TreeSet;
    import org.aristonis.diwan.contracts.config.ConfigKeys;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    final class MapSource implements ConfigSource {
        private final Map<String, String> entries;
        private final String branch;

        MapSource(Map<String, String> entries) {
            this(new HashMap<>(entries), "");
        }

        private MapSource(Map<String, String> entries, String branch) {
            this.entries = entries;
            this.branch = branch;
        }

        @Override
        public String prefix() {
            return branch;
        }

        @Override
        public Optional<String> get(String key) {
            String full = ConfigKeys.requireKey(ConfigKeys.join(branch, key));
            return Optional.ofNullable(entries.get(full));
        }

        @Override
        public Set<String> keys(String prefix) {
            String full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix));
            List<String> head = full.isEmpty()
                    ? Collections.<String>emptyList()
                    : ConfigKeys.segments(full);
            Set<String> names = new TreeSet<>();
            for (String key : entries.keySet()) {
                List<String> parts = ConfigKeys.segments(key);
                if (parts.size() > head.size() && parts.subList(0, head.size()).equals(head)) {
                    names.add(parts.get(head.size()));
                }
            }
            return Collections.unmodifiableSet(names);
        }

        @Override
        public ConfigSource snapshot(String prefix) {
            String full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix));
            return new MapSource(entries, full);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Collections
    import java.util.Optional
    import java.util.TreeSet
    import org.aristonis.diwan.contracts.config.ConfigKeys
    import org.aristonis.diwan.contracts.config.ConfigSource

    class MapSource private constructor(
        private val entries: Map<String, String>,
        private val branch: String,
    ) : ConfigSource {
        constructor(entries: Map<String, String>) : this(HashMap(entries), "")

        override fun prefix(): String = branch

        override fun get(key: String): Optional<String> {
            val full = ConfigKeys.requireKey(ConfigKeys.join(branch, key))
            return Optional.ofNullable(entries[full])
        }

        override fun keys(prefix: String): Set<String> {
            val full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix))
            val head: List<String> =
                if (full.isEmpty()) emptyList() else ConfigKeys.segments(full)
            val names = TreeSet<String>()
            for (key in entries.keys) {
                val parts = ConfigKeys.segments(key)
                if (parts.size > head.size && parts.subList(0, head.size) == head) {
                    names.add(parts[head.size])
                }
            }
            return Collections.unmodifiableSet(names)
        }

        override fun snapshot(prefix: String): ConfigSource {
            val full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix))
            return MapSource(entries, full)
        }
    }
    ```

على Android API 28 اكتب `new HashMap<>()` و`Collections.emptyList()` كما هو أعلاه؛ ولا تستعمل `Map.of` ولا `List.of` ولا `Set.of`، فهي موجودة في Android من مستوى API أحدث فقط.

افحص الصنف بحزمة العقد (contract kit) من `org.aristonis:diwan-contracts-testing` (نطاق test):

```java
import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;

new ConfigSourceContract(MapSource::new).verifyAll();
```

`verifyAll()` يتخطى الفحص الذي يعمل تحت اللغة التركية (Turkish locale)، لأنه يغيّر اللغة الافتراضية للـ JVM. شغّل ذلك الفحص وحده، من `checks()`، ولا تشغّله أبدًا بالتوازي مع اختبارات أخرى.

## الإعدادات في الكود { #connection-settings-in-code }

هذه ليست مفاتيح إعداد. تضبطها على `Connection.builder()` حين تجمع الاتصال بنفسك؛ أما الـ connector المبني عبر `DatabaseManager` فيضبط `name` عنك، ويضبط `tablePrefix` و`strictTransactions` و`threadBoundTransactions` حين تضبطها الإعدادات.

| الإعداد | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `name(...)` | نص | لا يوجد، مطلوب | اسم الاتصال الظاهر في كل `QueryException`. الاسم الفارغ يرمي خطأ. |
| `tablePrefix(...)` | نص | فارغ | مثل المفتاح `prefix`. أي حرف غير ASCII أو رقم أو شرطة سفلية يرمي `DiwanDatabaseException`. |
| `strictTransactions(...)` | `boolean` | `true` | مثل المفتاح `strict_transactions`: يرفض استدعاءات الجذر، ومنها `afterCommit` و`afterRollback`، داخل معاملة لا يرتبط بها الخيط. |
| `threadBoundTransactions(...)` | `boolean` | `true` | مثل المفتاح `thread_bound_transactions`. |
| `showBindingsInErrors(...)` | `boolean` | `false` | يُلحق قيم الـ bindings برسائل `QueryException`. قد تحمل الـ bindings بيانات شخصية فلذلك هو مغلق؛ والاستثناء يحملها في `getBindings()` في الحالتين. |
| `onCleanupFailure(...)` | `Consumer<Throwable>` | يسجّل تحذيرًا عبر `java.util.logging` | يستقبل فشل إعادة الجلسة بعد أن نجح العمل فعلًا. هذا الفشل لا يُفشل الاستدعاء أبدًا. وقد يُستدعى من أي خيط. |
| `queryLogLimit(...)` | عدد صحيح، 1 أو أكثر | `1000` | عدد الجمل التي يحتفظ بها سجل الاستعلامات متى فُعّل `enableQueryLog()`؛ وعند امتلائه يُحذف الأقدم. |
| `listener(...)` | `ConnectionListener` | لا يوجد | يضيف مستمعًا لأحداث الاستعلامات والمعاملات؛ استدعِه مرة لكل مستمع. |
| `DatabaseManager.builder().dataSource(name, supplier)` | `Supplier<DataSource>` | لا يوجد | يعطي اتصالًا data source خاصًا بك (مثل pool) بدل عنوان JDBC المبني من الإعدادات. وعلى `sqlite` لا تُطبَّق عليه خيارات الـ URL (انظر [SQLite](#sqlite)). |

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .tablePrefix("app_")
            .strictTransactions(true)
            .threadBoundTransactions(true)
            .showBindingsInErrors(false)
            .onCleanupFailure(e -> log.warn("cleanup failed", e))
            .queryLogLimit(500)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .tablePrefix("app_")
        .strictTransactions(true)
        .threadBoundTransactions(true)
        .showBindingsInErrors(false)
        .onCleanupFailure { e -> log.warn("cleanup failed", e) }
        .queryLogLimit(500)
        .build()
    ```

## الترحيل (Migrations) { #migrations }

تُضبط إعدادات الترحيل في الكود على `Migrator.Builder`؛ ولا يوجد لها مفتاح إعداد. وتضيف `Migrator.of(manager, name)` قفل الاتصال نفسه تلقائيًا متى كان لدى الـ connector قفل (`pgsql` لديه؛ و`sqlite` لديه مع قاعدة ملف، وهو ملف `.migrate.lock` بجوار ملف القاعدة، وليس له قفل في الذاكرة؛ و`android` لديه حين يكون للـ helper اسم قاعدة بيانات).

| الإعداد | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `table(...)` | نص | `migrations` | جدول الترحيل، بدون `prefix` الاتصال. يجب أن يكون الاسم بعد البادئة أحرفًا صغيرة وأرقامًا وشرطات سفلية، ويبدأ بحرف أو شرطة سفلية، وألا يتجاوز حدّ الأسماء في قاعدة البيانات (63 بايت في PostgreSQL، وبلا حد في SQLite)، وإلا رمى `build()` خطأ. |
| `lock(...)` | `MigrationLock` | `MigrationLock.NONE` | القفل المأخوذ حول كل تشغيل وتراجع (rollback) وإعادة ضبط (reset). |
| `group(...)` | نص | لا يوجد | يعطي الـ migrator مجموعة سجلات ترحيل خاصة به: أحرف صغيرة وأرقام وشرطات سفلية، من 1 إلى 63 حرفًا. والـ migrator المجمَّع يقرأ ويكتب صفوف مجموعته فقط. |
| `allowMissingOnRollback()` | لا شيء | مغلق: يُرفض التراجع وإعادة الضبط إن وُجد سجل بلا ترحيل | يسمح بهما ويبلّغ عن السجلات المجهولة بالنتيجة `NOT_FOUND`. |

=== "Java"
    ```java
    Migrator migrator = Migrator.of(db, db.getDefaultConnection())
            .table("schema_history")
            .allowMissingOnRollback()
            .migrations(migrations)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val migrator = Migrator.of(db, db.getDefaultConnection())
        .table("schema_history")
        .allowMissingOnRollback()
        .migrations(migrations)
        .build()
    ```

## مثال كامل { #full-example }

قيم البيئة لتطبيق PostgreSQL يستعمل الملف المشحون:

```properties
DB_CONNECTION=pgsql
DB_HOST=db.internal
DB_PORT=5432
DB_DATABASE=shop
DB_USERNAME=shop
DB_PASSWORD=change-me
DB_SSLMODE=verify-full
DB_LOCK_WAIT=10000
DB_TIMEZONE=UTC
```

لا تُدرج في git (commit) ملف `.env` أو properties يحوي كلمة مرور.

لا يقرأ Diwan أي ملف ولا بيئة من تلقاء نفسه. مصدر من `diwan-config`، أو مصدرك الخاص، هو الذي يعطي هذه القيم إلى `DatabaseConfig.from`.
