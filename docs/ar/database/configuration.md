# مرجع الإعدادات { #configuration-reference }

كل مفتاح إعداد يقرؤه Diwan في مكان واحد. المفاتيح نفسها مع Maven وGradle: يقرؤها Diwan وقت التشغيل من مصدر تعطيه إياه، فلا يعتمد شيء هنا على أداة البناء.

تأتي الإعدادات فقط عبر `ConfigSource` من contracts (`org.aristonis.diwan.contracts.config.ConfigSource`)، في `DatabaseConfig.from(source)`. المصدر يجيب عن سؤال واحد: ما قيمة هذا المفتاح. والقواعد:

- تُقرأ القيم كما كُتبت تمامًا. لا يقصّها Diwan (trim) ولا يغيّر حالة أحرفها ولا يقبل صيغة أوسع مما يقبله الـ getter المكتوب من contracts.
- اسم الاتصال واسم الخيار المقروءان من المصدر لا يحتويان نقطة، لأن المفتاح يُمشى مقطعًا بعد مقطع.
- يجب ألا يتغير المصدر بعد `from`: فالـ drivers تقرأ خياراتها منه مرة أخرى عند فتح الاتصال.
- المفتاح المفقود والمفتاح المخزَّن بقيمة `null` يعنيان معًا "غير معيّن"، فيسري الافتراضي. والنص الفارغ قيمة.

وتعطيك حزمة `diwan-config` مصادر جاهزة: map والبيئة وملف properties ومصادر متراكبة وإشارات `${VAR}`. ويمكنك أيضًا كتابة مصدرك، انظر [مصدرك الخاص](#your-own-source).

## الأخطاء { #errors }

- القيمة ذات الصيغة الخاطئة (منفذ ليس رقمًا، أو `foreign_keys` ليس `true` ولا `false`) هي `DiwanContractsConfigException` من contracts بالرمز `CONFIG_VALUE_INVALID`. وليست `DiwanDatabaseException`. وتسمّي رسالتها المفتاح كاملًا، مثل `database.connections.main.port`، ولا تذكر القيمة أبدًا. وتصل إلى من استدعى `from(...)`، أو استدعى ما يفتح الاتصال، كما رُميت.
- القاعدة التي يعرفها Diwan وحده (نطاق، أو مفتاحان يجب أن يتفقا، أو اسم يجب أن يوجد) هي `DatabaseConfigException` بالرمز `INVALID_CONFIG`. وهي تسمّي الاتصال والمفتاح ولا تطبع القيمة أبدًا، فلا تصل كلمة سر خاطئة الكتابة إلى سجل (log).

## بناء الـ manager من الإعدادات { #building-the-manager-from-config }

=== "Java"
    ```java
    ConfigSource source = new MapSource(Map.of(
            "database.default", "main",
            "database.connections.main.driver", "sqlite",
            "database.connections.main.database", ":memory:"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(source))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val source: ConfigSource = MapSource(mapOf(
        "database.default" to "main",
        "database.connections.main.driver" to "sqlite",
        "database.connections.main.database" to ":memory:",
    ))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(source))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

`MapSource` هو الصنف الوارد في [مصدرك الخاص](#your-own-source)، أو أي مصدر من `diwan-config`.

!!! warning "ابنِ الـ manager مرة واحدة"
    ابنِ `DatabaseManager` مرة واحدة عند بدء التطبيق، وشاركه، وأغلقه عند الإيقاف (هو `AutoCloseable`). كل manager يحتفظ بذاكرة مؤقتة خاصة به للاتصالات المبنية لكل اسم. وإن استعملت النماذج فاستدعِ أيضًا `ConnectionResolver.setDefault(...)` مرة واحدة؛ فهو يتبع وحدة eloquent (انظر [النماذج](models.md)). فمع data source supplier يبني كل manager pool خاصًا به، وبدونه تفتح كل جلسة اتصالًا فعليًا خاصًا بها. والـ manager الذي يُبنى لكل طلب أو لكل خطوة في حلقة ولا يُغلق يُبقي اتصالاته مفتوحة، فتنمو الذاكرة وتبلغ قاعدة البيانات حدّ الاتصالات.

## database.default { #databasedefault }

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `database.default` | `getString` | اسم اتصال | لا شيء | لا يوجد، مطلوب | مفقود أو مخزَّن بـ `null`: `DatabaseConfigException`، `Missing config key [database.default]`. اسم بلا اتصال تحت `database.connections.<name>`: `DatabaseConfigException` يسرد الاتصالات المعروفة. |

هو الاتصال الذي تستعمله `manager.connection()` و`manager.query()` و`manager.schema()` حين لا تعطي اسمًا.

```properties
database.default=main
```

## مفاتيح الاتصال (كل الـ drivers) { #connection-keys-all-drivers }

الاتصال هو `database.connections.<name>.<key>`. والـ `<name>` مقطع تختاره أنت؛ به تطلب الاتصال من الـ manager، ويظهر في كل خطأ.

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `driver` | `getString` | `sqlite` أو `pgsql` أو `android`: اسم connector مسجَّل | لا شيء | لا يوجد، مطلوب | مفقود أو فارغ: `DatabaseConfigException`، `needs a driver`. |
| `url` | `getString` | عنوان JDBC كامل. عند تعيينه لا تُستعمل `host` و`port` ولا `database` (مع `pgsql`). يُقنَّع أينما طُبعت الإعدادات. | لا شيء | لا يوجد | لا شيء |
| `host` | `getString` | مضيف الخادم: اسم، أو عنوان IPv4، أو عنوان IPv6 بين قوسين، أو عدة مضيفين بينها فواصل. عنوان IPv6 يوضع بين قوسين تلقائيًا. مطلوب مع `pgsql` عند غياب `url`. | لا شيء | لا يوجد | مع `pgsql`: المضيف الذي يحوي `/ ? # & ; = @ \` `[` `]` أو `%` (خارج القوسين) أو مسافة أو محرف تحكّم يرمي `DatabaseConfigException` |
| `port` | `getInt` | عدد صحيح من 1 إلى 65535: أرقام مع إشارة سالب اختيارية في البداية، بلا إشارة زائد ولا مسافة | لا شيء | `5432` مع `pgsql` | ليس عددًا صحيحًا: `DiwanContractsConfigException`. خارج 1 إلى 65535: `DatabaseConfigException`، `port must be between 1 and 65535`. |
| `database` | `getString` | مع `pgsql` اسم قاعدة البيانات (مطلوب بلا `url`). ومع `sqlite` مسار ملف أو `:memory:` (مطلوب بلا `url`). | لا شيء | لا يوجد | مع `sqlite`: القيمة التي تحوي `?` ترمي `DatabaseConfigException`؛ ضع إعدادات المشغّل في `url` بدلًا من ذلك |
| `username` | `getString` | اسم الدخول، يُمرَّر إلى مشغّل JDBC | لا شيء | لا يوجد | لا شيء |
| `password` | `getString` | كلمة المرور، تُمرَّر إلى مشغّل JDBC. تُقنَّع بـ `***` أينما طُبعت الإعدادات. | لا شيء | لا يوجد | لا شيء |
| `prefix` | `getString` | أحرف ASCII وأرقام وشرطات سفلية فقط، تُضاف أمام كل اسم جدول | لا شيء | فارغ | `DiwanDatabaseException` عند بناء الاتصال. |
| `timezone` | `getString`، ثم فحص المنطقة | اسم IANA (`Asia/Dubai`) أو معرّف قصير أو `UTC` أو إزاحة بالدقائق الكاملة (`+03:00`)، كما كُتبت. القيمة الفارغة أو التي فيها مسافة تفشل. | لا شيء | لا يوجد | `DatabaseConfigException`، `option timezone must name a time zone, a short id or a whole-minute offset` (أو رسالة عن أحرف غير مسموحة). |
| `strict_transactions` | `getBoolean` | `true` أو `false`، بأي حالة أحرف ASCII | لا شيء | `true` | `DiwanContractsConfigException`. |
| `thread_bound_transactions` | `getBoolean` | `true` أو `false`، بأي حالة أحرف ASCII | لا شيء | `true` | `DiwanContractsConfigException`. |

- `timezone` هي المنطقة التي تكون بها أوقات الجدار (wall times) في قاعدة البيانات. تكتب النماذج التواريخ والأوقات وتقرؤها بها (انظر [المنطقة الزمنية](models.md#time-zone)). وعلى `pgsql` تضبط أيضًا منطقة الجلسة لكل اتصال.
- `strict_transactions` يرفض استدعاء من خيط داخل معاملة فتحها لكنه يمر عبر الاتصال الجذر، عندما يكون `thread_bound_transactions` مغلقًا (ومع تشغيله تنضم استدعاءات الخيط الجذرية إلى المعاملة بدلًا من ذلك). أوقفه فقط لكود يكتب خارج المعاملة عمدًا.
- `thread_bound_transactions`: استدعاء `transaction(...)` على الجذر يربط الخيط الذي استدعاه، فتعمل كل استدعاء آخر يقوم به ذلك الخيط على الجذر (النماذج والاستعلامات والعلاقات) داخل المعاملة. الخيوط الأخرى لا تنضم إليها. أوقفه ليعود لاستدعاءات الخيط الجذرية جلستها الخاصة.

أي مفتاح آخر مباشرة تحت الاتصال هو خيار للـ connector: يُسرد اسمه على الاتصال ويقرؤه الـ connector عند فتح الاتصال. والأقسام التالية تسرد ما تقرؤه الـ connectors. الخيار غير المعروف يُتجاهل.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=localhost
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.prefix=app_
```

### مفاتيح جانب القراءة { #read-side-keys }

يمكن أن يسمّي الاتصال قاعدة بيانات ثانية للقراءات العادية، تحت `database.connections.<name>.read.<key>`. انظر [مضيفا القراءة والكتابة](connections.md#read-and-write-hosts).

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `read.host` | `getString` | مضيف قاعدة القراءة | لا شيء | `host` الاتصال | لا شيء |
| `read.port` | `getInt` | عدد صحيح من 1 إلى 65535 | لا شيء | `port` الاتصال | ليس عددًا صحيحًا: `DiwanContractsConfigException`. خارج النطاق: `DatabaseConfigException` يسمّي `database.connections.<name>.read.port`. |
| `read.database` | `getString` | اسم قاعدة البيانات، أو مسار الملف مع `sqlite` | لا شيء | `database` الاتصال | لا شيء |
| `read.username` | `getString` | اسم الدخول لقاعدة القراءة | لا شيء | `username` الاتصال | لا شيء |
| `read.password` | `getString` | كلمة مرور قاعدة القراءة. تُقنَّع بـ `***` أينما طُبعت الإعدادات. | لا شيء | `password` الاتصال | لا شيء |
| `read.url` | `getString` | عنوان JDBC كامل لقاعدة القراءة. يُقنَّع أينما طُبعت الإعدادات. | لا شيء | `url` الاتصال، فقط إذا لم يضع `read` أيًّا من `url` و`host` و`port` و`database` | لا شيء |

`read` مجموعة وليس قيمة: إعطاء `read` قيمة خاصة به، أو أي مفتاح تحته غير الستة أعلاه، يرمي `DatabaseConfigException` يسمّي الاتصال والمفتاح. وما لم تضعه تحت `read.` يأخذه جانب القراءة من الاتصال، ومنه `driver` و`prefix`. وجانب القراءة في `sqlite` يفتح قاعدته للقراءة فقط، ولا يمكن أن تكون لقاعدة في الذاكرة جانب قراءة. وعلى Android لا يُقبل جانب قراءة: يرمي الاتصال `DatabaseConfigException` يسمّي الاتصال.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=primary.internal
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.read.host=replica.internal
```

## SQLite { #sqlite }

الـ driver هو `sqlite`. تُضاف الخيارات إلى عنوان JDBC سواء جاء من `url` أو من `database`. وما كُتب أصلًا داخل `url` نفسه يبقى كما هو.

على JVM، يأتي الـ connector الخاص بـ `sqlite` مع `diwan-database-sqlite-jdbc`، الذي يجلب أيضًا مشغّل SQLite JDBC. وعلى Android انظر [Android](android.md).

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `database` | `getString` | مسار ملف أو `:memory:`. الملف يفتح تلك القاعدة. و`:memory:` (وكذلك الهدف الفارغ أو `file::memory:` أو `mode=memory`) يفتح قاعدة خاصة في الذاكرة تعيش ما دام الاتصال. | لا شيء | لا يوجد | بلا `url` وبلا `database`: `DatabaseConfigException`، `needs a database path or :memory:`. |
| `foreign_keys` | `getBoolean` | `true` أو `false`، بأي حالة أحرف ASCII | لا شيء | `true` | `DiwanContractsConfigException`. |
| `busy_timeout` | `getLong` | عدد صحيح من 0 إلى 2147483647 | ميلي ثانية (`5000` = 5 ثوانٍ) | افتراضي المشغّل (ملف)؛ `30000` (في الذاكرة) | ليس عددًا صحيحًا: `DiwanContractsConfigException`. أقل من 0 أو أكثر من 2147483647: `DatabaseConfigException`، `must be a number of milliseconds from 0 to 2147483647`. |
| `lock_wait` | `getLong` | عدد صحيح من 1 إلى 2147483647 | ميلي ثانية (`5000` = 5 ثوانٍ) | لا يوجد | ليس عددًا صحيحًا: `DiwanContractsConfigException`. خارج النطاق: `DatabaseConfigException`، `must be between 1 and 2147483647 milliseconds`. |
| `transaction_mode` | `getEnum` | `deferred` أو `immediate` أو `exclusive`، بأي حالة أحرف ASCII | لا شيء | افتراضي مشغّل SQLite، أي `deferred` | `DiwanContractsConfigException`. |

- `foreign_keys` يفعّل فرض المفاتيح الأجنبية في كل جلسة.
- `busy_timeout` هو مدة انتظار الجلسة للقفل قبل أن تفشل. و`lock_wait` هو الانتظار نفسه بالاسم الذي تشترك فيه كل الـ drivers. إن عُيّنا معًا وجب أن يعطيا العدد نفسه من الميلي ثانية وإلا رمى الاتصال `DatabaseConfigException`، `name the same wait and must agree`. ومع قاعدة ملف يحدد `lock_wait` أيضًا مدة انتظار الترحيل لقفل ملف الترحيل (60 ثانية إن لم يُعيَّن).
- `transaction_mode` هو نوع المعاملة التي يبدؤها `BEGIN`. الأحرف الأخرى التي تشبه هذه الكلمات فقط (مثل `i` بلا نقطة أو `s` الطويلة) تُرفض.

```properties
database.connections.main.driver=sqlite
database.connections.main.database=/var/lib/shop/shop.db
database.connections.main.foreign_keys=true
database.connections.main.lock_wait=5000
database.connections.main.transaction_mode=immediate
```

## PostgreSQL { #postgresql }

الـ driver هو `pgsql`. وانظر أيضًا [مفاتيح الاتصال](#connection-keys-all-drivers) لـ `host` و`port` و`database` و`username` و`password`.

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `sslmode` | `getString` | `disable` أو `require` أو `verify-full` وغيرها كما يعرّفها مشغّل JDBC الخاص بـ PostgreSQL. يُضاف إلى العنوان كمعامل `sslmode`؛ ويُتخطى إن كان في `url` أصلًا. | لا شيء | لا يوجد | لا شيء؛ والقيمة الفارغة تُمرَّر معامًلا فارغًا. |
| `search_path` | `getString` | الـ schema التي تستعملها الجلسة أولًا. يُضاف إلى العنوان باسم `currentSchema`؛ ويُتخطى إن كان `currentSchema` في `url` أصلًا. | لا شيء | لا يوجد | لا شيء |
| `schema` | `getString` | مثل `search_path`؛ يُستعمل فقط حين لا يكون `search_path` معيّنًا | لا شيء | لا يوجد | لا شيء |
| `lock_wait` | `getLong` | عدد صحيح من 1 إلى 2147483647. يضيف `-c lock_timeout=<ms>` إلى معامل `options` في العنوان: مدة انتظار الجملة للقفل. | ميلي ثانية (`5000` = 5 ثوانٍ) | لا يوجد | ليس عددًا صحيحًا: `DiwanContractsConfigException`. خارج النطاق: `DatabaseConfigException`. |
| `migration_lock` | `getString` | اسم قفل الترحيل، وهو قفل استشاري على مستوى الجلسة. الاتصالات التي تسمي القفل نفسه تنتظر بعضها. | لا شيء | `diwan-migrations` | فارغ: `DatabaseConfigException`، `must not be blank`. |

المفتاح `timezone` مشترك بين كل الـ drivers (انظر [مفاتيح الاتصال](#connection-keys-all-drivers)). وعلى PostgreSQL ينفّذ Diwan أيضًا `SET TIME ZONE` على كل اتصال يسلّمه، سواء بُني مصدر البيانات من الإعدادات أو قُدّم جاهزًا. وإن كان التجمّع يعيد ضبط الجلسات بـ `DISCARD ALL` أو `RESET ALL` فإنه يلغي هذا الضبط: فاضبط المنطقة في SQL التهيئة الخاص بالتجمّع أو على الخادم. الإزاحة مثل `+03:00` تعني UTC+3. بلا `timezone` تحوّل PostgreSQL القيمة بمنطقة الجلسة، وهي تتبع الـ JVM. خزّن `Instant` في عمود `timestamptz`، فهو يحفظ اللحظة أيًا كانت المنطقة.

ويحصل اتصال `pgsql` أيضًا على قفل ترحيل (migration lock)، وهو قفل استشاري (advisory lock) على مستوى الجلسة يمنع عمليتين من ترحيل قاعدة واحدة معًا. ويستعمل القفل الاسم `diwan-migrations` ما لم يسمِّه الخيار `migration_lock` بغيره، كما في `database.connections.main.migration_lock=billing`. والتطبيقات المنفصلة التي تشترك في قاعدة واحدة ينبغي أن يكون لكل منها اسمه، وإلا انتظر كل منها ترحيلات الآخر.

```properties
database.connections.main.driver=pgsql
database.connections.main.url=jdbc:postgresql://db.internal:5432/shop
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10000
database.connections.main.timezone=UTC
```

## Android { #android }

الـ driver هو `android`. قاعدة البيانات نفسها تأتي من `SQLiteOpenHelper` الذي تعطيه لـ `AndroidConnector.of(...)` في الكود، فلا تُقرأ مفاتيح الاتصال `url` و`host` و`port` و`database` و`username` و`password`. أما `prefix` و`strict_transactions` و`thread_bound_transactions` فتبقى سارية. انظر [Android](android.md).

| المفتاح | الـ getter | القيم المقبولة | الوحدة | الافتراضي | الخطأ عند القيمة السيئة |
|---|---|---|---|---|---|
| `lock_wait` | `getLong` | عدد صحيح من 1 إلى 2147483647. هو مدة انتظار الجلسة للقفل. ويحدد أيضًا مدة انتظار الترحيل لقفل ملف الترحيل (60 ثانية إن لم يُعيَّن). | ميلي ثانية (`5000` = 5 ثوانٍ) | غير معيّن: تبقي القاعدة مهلتها الخاصة | ليس عددًا صحيحًا: `DiwanContractsConfigException`. خارج النطاق: `DatabaseConfigException`. |
| `transaction_mode` | `getEnum` | `immediate` أو `exclusive`، بأي حالة أحرف ASCII. `immediate` يستعمل معاملة غير حصرية (non-exclusive). | لا شيء | `exclusive` | أي نص آخر: `DiwanContractsConfigException`. و`deferred`: `DatabaseConfigException`، `Android cannot begin a deferred transaction; use immediate or exclusive`. |

```properties
database.connections.app.driver=android
database.connections.app.lock_wait=3000
database.connections.app.transaction_mode=immediate
```

## الـ connectors المخصصة { #custom-connectors }

يقرأ الـ connector خياراته من المصدر الذي أعطاه المستخدم، عبر `config.source()`. والمفتاح الكامل هو `DatabaseConfig.CONNECTIONS + "." + config.name() + "." + option`، فيسمّي الخطأ الاتصال الذي فيه المشكلة:

=== "Java"
    ```java
    String key = DatabaseConfig.CONNECTIONS + "." + config.name() + ".pool_size";
    int poolSize = config.source().getInt(key).orElse(10);
    ```
=== "Kotlin"
    ```kotlin
    val key = DatabaseConfig.CONNECTIONS + "." + config.name() + ".pool_size"
    val poolSize = config.source().getInt(key).orElse(10)
    ```

استعمل الـ getters المكتوبة ولا تكتب محلّلًا (parser) خاصًا بك، لتتبع مفاتيحك القواعد نفسها كالمفاتيح أعلاه. وأسماء الخيارات التي يحملها الاتصال تُسرد في `toString()` الخاص به، وقيمها لا تُذكر أبدًا.

## مصدرك الخاص { #your-own-source }

المصدر صنف فيه `get` و`keys` و`snapshot`. تعيد `snapshot(prefix)` مصدرًا للقراءة فقط لفرع واحد: مفاتيحه نسبية إلى البادئة، وقيمه مثبّتة وقت الاستدعاء. وتقول `prefix()` عند أي فرع قُرئ المصدر، وهي فارغة للمصدر الكامل.

هذا المصدر يقرأ خريطة. دوال المفاتيح في `ConfigKeys` تصل المفتاح بالفرع وتتحقق منه وتقسمه إلى مقاطع كما يتطلب العقد.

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

هذه ليست مفاتيح إعداد. تضبطها على `Connection.builder()` حين تجمع الاتصال بنفسك؛ أما الـ connector المبني عبر `DatabaseManager` فيضبط `name` و`tablePrefix` و`strictTransactions` و`threadBoundTransactions` من الإعدادات عنك.

| الإعداد | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `name(...)` | نص | لا يوجد، مطلوب | اسم الاتصال الظاهر في كل `QueryException`. الاسم الفارغ يرمي خطأ. |
| `tablePrefix(...)` | نص | فارغ | مثل المفتاح `prefix`. أي حرف غير ASCII أو رقم أو شرطة سفلية يرمي `DiwanDatabaseException`. |
| `strictTransactions(...)` | `boolean` | `true` | مثل المفتاح `strict_transactions`. |
| `threadBoundTransactions(...)` | `boolean` | `true` | مثل المفتاح `thread_bound_transactions`. |
| `showBindingsInErrors(...)` | `boolean` | `false` | يُلحق قيم الـ bindings برسائل `QueryException`. قد تحمل الـ bindings بيانات شخصية فلذلك هو مغلق؛ والاستثناء يحملها في `getBindings()` في الحالتين. |
| `onCleanupFailure(...)` | `Consumer<Throwable>` | يسجّل تحذيرًا عبر `java.util.logging` | يستقبل فشل إعادة الجلسة بعد أن نجح العمل فعلًا. هذا الفشل لا يُفشل الاستدعاء أبدًا. وقد يُستدعى من أي خيط. |
| `queryLogLimit(...)` | عدد صحيح، 1 أو أكثر | `1000` | عدد الجمل التي يحتفظ بها سجل الاستعلامات متى فُعّل `enableQueryLog()`؛ وعند امتلائه يُحذف الأقدم. |
| `listener(...)` | `ConnectionListener` | لا يوجد | يضيف مستمعًا لأحداث الاستعلامات والمعاملات؛ استدعِه مرة لكل مستمع. |
| `DatabaseManager.builder().dataSource(name, supplier)` | `Supplier<DataSource>` | لا يوجد | يعطي اتصالًا data source خاصًا بك (مثل pool) بدل عنوان JDBC المبني من الإعدادات. |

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

تُضبط إعدادات الترحيل في الكود على `Migrator.Builder`؛ ولا يوجد لها مفتاح properties. وتضيف `Migrator.of(manager, name)` قفل الاتصال نفسه تلقائيًا متى كان لدى الـ connector قفل (`pgsql` لديه؛ و`sqlite` لديه مع قاعدة ملف، وهو ملف `.migrate.lock` بجوار ملف القاعدة، وليس له قفل في الذاكرة؛ و`android` لديه حين يكون للـ helper اسم قاعدة بيانات).

| الإعداد | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `table(...)` | نص | `migrations` | جدول الترحيل، بدون `prefix` الاتصال. يجب أن يكون الاسم بعد البادئة أحرفًا صغيرة وأرقامًا وشرطات سفلية، ويبدأ بحرف أو شرطة سفلية، وطوله 63 حرفًا على الأكثر، وإلا رمى `build()` خطأ. |
| `lock(...)` | `MigrationLock` | `MigrationLock.NONE` | القفل المأخوذ حول كل تشغيل وتراجع (rollback) وإعادة ضبط (reset). |
| `group(...)` | نص | لا يوجد | يعطي الـ migrator مجموعة سجلات ترحيل خاصة به: أحرف صغيرة وأرقام وشرطات سفلية، من 1 إلى 63 حرفًا. والـ migrator المجمَّع يقرأ ويكتب صفوف مجموعته فقط. |
| `allowMissingOnRollback()` | لا شيء | مغلق: يُرفض التراجع وإعادة الضبط إن وُجد سجل بلا ترحيل | يسمح بهما ويبلّغ عن السجلات المجهولة بالنتيجة `NOT_FOUND`. |

=== "Java"
    ```java
    Migrator migrator = Migrator.of(db, "main")
            .table("schema_history")
            .allowMissingOnRollback()
            .migrations(migrations)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val migrator = Migrator.of(db, "main")
        .table("schema_history")
        .allowMissingOnRollback()
        .migrations(migrations)
        .build()
    ```

## مثال كامل { #full-example }

```properties
# src/main/resources/database.properties
database.default=main

# PostgreSQL, the main database
database.connections.main.driver=pgsql
database.connections.main.host=localhost
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.prefix=app_
database.connections.main.strict_transactions=true
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10000

# SQLite, a local cache
database.connections.cache.driver=sqlite
database.connections.cache.database=/var/lib/shop/cache.db
database.connections.cache.foreign_keys=true
database.connections.cache.busy_timeout=5000
database.connections.cache.transaction_mode=immediate

# SQLite, in memory (tests)
database.connections.test.driver=sqlite
database.connections.test.database=:memory:

# Android (the helper is given in code)
database.connections.app.driver=android
database.connections.app.lock_wait=3000
database.connections.app.transaction_mode=immediate
```

يمكن لمصدر من `diwan-config` تحميل هذا الملف؛ والمفاتيح والقيم الصريحة أعلاه هي كل ما يحتاجه Diwan من مدخلات.
