# مرجع الإعدادات { #configuration-reference }

كل مفتاح إعداد يقرؤه Diwan في مكان واحد. المفاتيح نفسها مع Maven وGradle: يقرؤها Diwan وقت التشغيل من ملف properties أو من متغيرات البيئة أو من map، فلا يعتمد شيء هنا على أداة البناء.

ضع ملف properties في `src/main/resources` (مثل `database.properties`)، وملف الاختبارات فقط في `src/test/resources`. المجلدان واحد مع Maven وGradle، وكلاهما يصل إلى classpath. حمّل الملف بـ `PropertiesConfigSource.fromClasspath("database.properties")`، أو من مسار بـ `PropertiesConfigSource.of(Path.of(...))`.

القيمة الخاطئة ترمي `DatabaseConfigException`، وهو يسمّي الاتصال والمفتاح ولا يطبع القيمة أبدًا، فلا تصل كلمة سر خاطئة الكتابة إلى سجل (log).

## مصادر الإعدادات والأسبقية { #config-sources-and-precedence }

`ConfigSource` يجيب عن سؤال واحد: ما قيمة هذا المفتاح. و`DatabaseConfig.from(source)` يقرأ منه كل المفاتيح أدناه.

| المصدر | يقرأ من | ملاحظات |
|---|---|---|
| `PropertiesConfigSource` | ملف `.properties`: `Path` أو `InputStream` أو مورد classpath | يُقرأ بترميز UTF-8. ملف غير موجود يرمي `DiwanDatabaseException`. |
| `EnvConfigSource` | متغيرات البيئة (`EnvConfigSource.system()`) أو map تعطيها (`EnvConfigSource.of(map)`) | يُبحث عن المفتاح كما كُتب أولًا، ثم بصيغته الكبيرة مع استبدال كل `.` بـ `_`. المفتاح `database.connections.main.password` يقرأ `DATABASE_CONNECTIONS_MAIN_PASSWORD`. |
| `MapConfigSource` | `Map<String, String>` | تُنسخ الـ map، ويُرفض مفتاح أو قيمة `null`. |
| `LayeredConfigSource` | عدة مصادر | أول مصدر فيه المفتاح يفوز: `LayeredConfigSource.of(first, second, ...)`. |

طبقة البيئة تتجاوز مفتاحًا يعرّفه مصدر آخر، لكنها لا تنشئ اتصالًا: أسماء الاتصالات تُستخرج من المفاتيح التي تحملها الطبقات، وأسماء البيئة بأحرف كبيرة.

### الاستبدال داخل القيم { #interpolation }

يمكن لأي قيمة أن تقرأ متغيرًا:

| الصيغة | النتيجة |
|---|---|
| `${NAME}` | قيمة `NAME`؛ ترمي خطأ إن لم يكن معيّنًا. |
| `${NAME:-fallback}` | قيمة `NAME`، أو `fallback` إن لم يكن معيّنًا. |
| `$${NAME}` | النص الحرفي `${NAME}`. |

تأتي المتغيرات من الوسيط الثاني في `DatabaseConfig.from(source, vars)`، وهو بيئة النظام عند استعمال `from(source)`. إشارة غير مغلقة أو متداخلة في أخرى أو بلا اسم ترمي `DatabaseConfigException`.

### بناء الـ manager من الإعدادات { #building-the-manager-from-config }

=== "Java"

    ```java
    ConfigSource source = LayeredConfigSource.of(
            EnvConfigSource.system(),                              // wins over the file
            PropertiesConfigSource.fromClasspath("database.properties"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(source))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val source: ConfigSource = LayeredConfigSource.of(
        EnvConfigSource.system(),                                  // wins over the file
        PropertiesConfigSource.fromClasspath("database.properties"),
    )

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(source))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

!!! warning "ابنِ الـ manager مرة واحدة"
    ابنِ `DatabaseManager` مرة واحدة عند بدء التطبيق، وشاركه، وأغلقه عند الإيقاف (هو `AutoCloseable`). كل manager يحتفظ بذاكرة مؤقتة خاصة به للاتصالات المبنية لكل اسم. وإن استعملت النماذج فاستدعِ أيضًا `ConnectionResolver.setDefault(...)` مرة واحدة؛ فهو يتبع وحدة eloquent (انظر [النماذج](models.md)). فمع data source supplier يبني كل manager pool خاصًا به، وبدونه تفتح كل جلسة اتصالًا فعليًا خاصًا بها. والـ manager الذي يُبنى لكل طلب أو لكل خطوة في حلقة ولا يُغلق يُبقي اتصالاته مفتوحة، فتنمو الذاكرة وتبلغ قاعدة البيانات حدّ الاتصالات.

وتعمل الـ map بالطريقة نفسها بلا ملف:

=== "Java"

    ```java
    DatabaseConfig config = DatabaseConfig.from(MapConfigSource.of(Map.of(
            "database.default", "main",
            "database.connections.main.driver", "sqlite",
            "database.connections.main.database", ":memory:")));
    ```

=== "Kotlin"

    ```kotlin
    val config = DatabaseConfig.from(
        MapConfigSource.of(
            mapOf(
                "database.default" to "main",
                "database.connections.main.driver" to "sqlite",
                "database.connections.main.database" to ":memory:",
            ),
        ),
    )
    ```

## database.default { #databasedefault }

| المفتاح | النوع | الافتراضي | يقرؤه | المعنى |
|---|---|---|---|---|
| `database.default` | نص: اسم اتصال | لا يوجد، مطلوب | كل الـ drivers | الاتصال الذي تستعمله `manager.connection()` و`manager.query()` و`manager.schema()` حين لا تعطي اسمًا. |

يجب أن يسمّي اتصالًا معرَّفًا تحت `database.connections.<name>`. المفتاح المفقود يرمي `Missing config key [database.default]`، واسم بلا اتصال يرمي خطأ يسرد الاتصالات المعروفة.

```properties
database.default=main
```

## مفاتيح الاتصال (كل الـ drivers) { #connection-keys-all-drivers }

الاتصال هو `database.connections.<name>.<key>`. والـ `<name>` مقطع تختاره أنت؛ به تطلب الاتصال من الـ manager، ويظهر في كل خطأ.

| المفتاح | النوع | الافتراضي | يقرؤه | المعنى |
|---|---|---|---|---|
| `driver` | نص | لا يوجد، مطلوب | الكل | `sqlite` أو `pgsql` أو `android`: اسم connector مسجَّل. اتصال بلا driver يرمي خطأ. |
| `url` | عنوان JDBC | لا يوجد | `sqlite` و`pgsql` | عنوان JDBC كامل. عند تعيينه لا تُستعمل `host` و`port` ولا `database` (مع `pgsql`). يُقنَّع العنوان أينما طُبعت الإعدادات. |
| `host` | نص | لا يوجد | `pgsql` | مضيف الخادم. عنوان IPv6 يوضع بين قوسين تلقائيًا. مطلوب مع `pgsql` عند غياب `url`. |
| `port` | عدد صحيح من 1 إلى 65535 | `5432` مع `pgsql` | `pgsql` | منفذ الخادم. أي قيمة أخرى ترمي `must be a whole number` أو `port must be between 1 and 65535`. |
| `database` | نص | لا يوجد | `sqlite` و`pgsql` | مع `pgsql` اسم قاعدة البيانات (مطلوب بلا `url`). ومع `sqlite` مسار ملف أو `:memory:` (مطلوب بلا `url`). |
| `username` | نص | لا يوجد | `sqlite` و`pgsql` | اسم الدخول، يُمرَّر إلى مشغّل JDBC. |
| `password` | نص | لا يوجد | `sqlite` و`pgsql` | كلمة المرور، تُمرَّر إلى مشغّل JDBC. تُقنَّع بـ `***` أينما طُبعت الإعدادات. |
| `prefix` | نص | فارغ | الكل | يُضاف أمام كل اسم جدول. أحرف ASCII وأرقام وشرطات سفلية فقط. |
| `timezone` | نص | لا يوجد | الكل | المنطقة التي تكون بها أوقات الجدار (wall times) في قاعدة البيانات: اسم IANA (`Asia/Dubai`) أو `UTC` أو إزاحة (`+03:00`). تكتب النماذج التواريخ والأوقات وتقرؤها بها (انظر [المنطقة الزمنية](models.md#time-zone)). وعلى `pgsql` تضبط أيضًا منطقة الجلسة لكل اتصال. القيمة السيئة ترمي خطأ. |
| `strict_transactions` | `true` أو `false` (بأي حالة أحرف) | `true` | الكل | يرفض استدعاء من خيط داخل معاملة فتحها لكنه يمر عبر الاتصال الجذر، عندما يكون `thread_bound_transactions` مغلقًا (ومع تشغيله تنضم استدعاءات الخيط الجذرية إلى المعاملة بدلًا من ذلك). أوقفه فقط لكود يكتب خارج المعاملة عمدًا. أي قيمة أخرى ترمي `must be true or false`. |
| `thread_bound_transactions` | `true` أو `false` (بأي حالة أحرف) | `true` | الكل | استدعاء `transaction(...)` على الجذر يربط الخيط الذي استدعاه، فتعمل كل استدعاء آخر يقوم به ذلك الخيط على الجذر (النماذج والاستعلامات والعلاقات) داخل المعاملة. الخيوط الأخرى لا تنضم إليها. أوقفه ليعود لاستدعاءات الخيط الجذرية جلستها الخاصة. أي قيمة أخرى ترمي `must be true or false`. |

أي مفتاح آخر مباشرة تحت الاتصال يُحفظ كخيار نصي للـ connector؛ والأقسام التالية تسرد ما تقرؤه الـ connectors. الخيار غير المعروف يُتجاهل.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=${DB_HOST:-localhost}
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=${DB_PASSWORD}
database.connections.main.prefix=app_
```

### مفاتيح جانب القراءة { #read-side-keys }

يمكن أن يسمّي الاتصال قاعدة بيانات ثانية للقراءات العادية، تحت `database.connections.<name>.read.<key>`. انظر [مضيفا القراءة والكتابة](connections.md#read-and-write-hosts).

| المفتاح | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `read.host` | نص | `host` الاتصال | مضيف قاعدة القراءة. |
| `read.port` | عدد صحيح من 1 إلى 65535 | `port` الاتصال | منفذ قاعدة القراءة. |
| `read.database` | نص | `database` الاتصال | اسم قاعدة البيانات، أو مسار الملف مع `sqlite`. |
| `read.username` | نص | `username` الاتصال | اسم الدخول لقاعدة القراءة. |
| `read.password` | نص | `password` الاتصال | كلمة مرور قاعدة القراءة. تُقنَّع بـ `***` أينما طُبعت الإعدادات. |
| `read.url` | عنوان JDBC | `url` الاتصال، فقط إذا لم يضع `read` أيًّا من `url` و`host` و`port` و`database` | عنوان JDBC كامل لقاعدة القراءة. يُقنَّع أينما طُبعت الإعدادات. |

أي مفتاح آخر تحت `read.` يرمي `DatabaseConfigException` يسمّي الاتصال والمفتاح. وما لم تضعه تحت `read.` يأخذه جانب القراءة من الاتصال، ومنه `driver` و`prefix`. وجانب القراءة في `sqlite` يفتح قاعدته للقراءة فقط، ولا يمكن أن تكون لقاعدة في الذاكرة جانب قراءة. وعلى Android لا يُقبل جانب قراءة: يرمي الاتصال `DatabaseConfigException` يسمّي الاتصال.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=primary.internal
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=${DB_PASSWORD}
database.connections.main.read.host=replica.internal
```

## SQLite { #sqlite }

الـ driver هو `sqlite`. تُضاف الخيارات إلى عنوان JDBC سواء جاء من `url` أو من `database`. وما كُتب أصلًا داخل `url` نفسه يبقى كما هو.

على JVM، يأتي الـ connector الخاص بـ `sqlite` مع `diwan-database-sqlite-jdbc`، الذي يجلب أيضًا مشغّل SQLite JDBC. وعلى Android انظر [Android](android.md).

| المفتاح | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `database` | مسار ملف أو `:memory:` | لا يوجد | الملف يفتح تلك القاعدة. و`:memory:` (وكذلك الهدف الفارغ أو `file::memory:` أو `mode=memory`) يفتح قاعدة خاصة في الذاكرة تعيش ما دام الاتصال. بلا `url` وبلا `database` يرمي الاتصال `needs a database path or :memory:`. |
| `foreign_keys` | `true`/`false` أو `1`/`0` أو `on`/`off` | `true` | يفعّل فرض المفاتيح الأجنبية في كل جلسة. أي قيمة أخرى ترمي `must be true or false`. |
| `busy_timeout` | عدد صحيح بالميلي ثانية، 0 أو أكثر | افتراضي المشغّل (ملف)؛ `30000` (في الذاكرة) | مدة انتظار الجلسة للقفل قبل أن تفشل. القيمة السالبة أو غير الرقمية ترمي خطأ. |
| `lock_wait` | مدة: `5s` أو `500ms` أو أرقام بالميلي ثانية | لا يوجد | الانتظار نفسه الذي يحدده `busy_timeout` لكن بصيغة مدة. إن عُيّنا معًا وجب أن يعطيا العدد نفسه من الميلي ثانية وإلا رمى الاتصال خطأ. يجب أن يكون أكبر من 0 وأقل من أو يساوي 2147483647 ms. ومع قاعدة ملف يحدد أيضًا مدة انتظار الترحيل لقفل ملف الترحيل (60 ثانية إن لم يُعيَّن). |
| `transaction_mode` | `deferred` أو `immediate` أو `exclusive` (بأي حالة أحرف) | افتراضي مشغّل SQLite، أي `deferred` | نوع المعاملة التي يبدؤها `BEGIN`. أي قيمة أخرى ترمي `must be deferred, immediate or exclusive`. |

```properties
database.connections.main.driver=sqlite
database.connections.main.database=/var/lib/shop/shop.db
database.connections.main.foreign_keys=true
database.connections.main.lock_wait=5s
database.connections.main.transaction_mode=immediate
```

## PostgreSQL { #postgresql }

الـ driver هو `pgsql`. وانظر أيضًا [مفاتيح الاتصال](#connection-keys-all-drivers) لـ `host` و`port` و`database` و`username` و`password`.

| المفتاح | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `sslmode` | نص | لا يوجد | يُضاف إلى العنوان كمعامل `sslmode` (`disable` أو `require` أو `verify-full` وغيرها كما يعرّفها مشغّل JDBC الخاص بـ PostgreSQL). يُتخطى إن كان في `url` أصلًا أو كانت القيمة فارغة. |
| `search_path` | نص | لا يوجد | يُضاف إلى العنوان باسم `currentSchema`: الـ schema التي تستعملها الجلسة أولًا. يُتخطى إن كان `currentSchema` في `url` أصلًا. |
| `schema` | نص | لا يوجد | مثل `search_path`؛ يُستعمل فقط حين لا يكون `search_path` معيّنًا. |
| `lock_wait` | مدة: `5s` أو `500ms` أو أرقام بالميلي ثانية | لا يوجد | يضيف `-c lock_timeout=<ms>` إلى معامل `options` في العنوان: مدة انتظار الجملة للقفل. يجب أن يكون أكبر من 0 وأقل من أو يساوي 2147483647 ms وإلا رمى الاتصال خطأ. |
| `migration_lock` | نص | `diwan-migrations` | اسم قفل الترحيل، وهو قفل استشاري على مستوى الجلسة. الاتصالات التي تسمي القفل نفسه تنتظر بعضها. القيمة الفارغة ترمي خطأ. |

ويحصل اتصال `pgsql` أيضًا على قفل ترحيل (migration lock)، وهو قفل استشاري (advisory lock) على مستوى الجلسة يمنع عمليتين من ترحيل قاعدة واحدة معًا. ويستعمل القفل الاسم `diwan-migrations` ما لم يسمِّه الخيار `migration_lock` بغيره، كما في `database.connections.main.migration_lock=billing`. والاسم الفارغ يرمي خطأ. والتطبيقات المنفصلة التي تشترك في قاعدة واحدة ينبغي أن يكون لكل منها اسمه، وإلا انتظر كل منها ترحيلات الآخر.

المفتاح `timezone` مشترك بين كل الـ drivers (انظر [مفاتيح الاتصال](#connection-keys-all-drivers)). وعلى PostgreSQL ينفّذ Diwan أيضًا `SET TIME ZONE` على كل اتصال يسلّمه، سواء بُني مصدر البيانات من الإعدادات أو قُدّم جاهزًا. وإن كان التجمّع يعيد ضبط الجلسات بـ `DISCARD ALL` أو `RESET ALL` فإنه يلغي هذا الضبط: فاضبط المنطقة في SQL التهيئة الخاص بالتجمّع أو على الخادم. الإزاحة مثل `+03:00` تعني UTC+3. بلا `timezone` تحوّل PostgreSQL القيمة بمنطقة الجلسة، وهي تتبع الـ JVM. خزّن `Instant` في عمود `timestamptz`، فهو يحفظ اللحظة أيًا كانت المنطقة. ويغيّر ضبط `timezone` أيضًا شكل `now()` الذي يطبعه الخادم وما تحمله القيمة الافتراضية لعمود `timestamp`. وتغييره لا يغيّر الصفوف المخزَّنة: انظر [المنطقة الزمنية](models.md#time-zone).

```properties
database.connections.main.driver=pgsql
database.connections.main.url=jdbc:postgresql://db.internal:5432/shop
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10s
database.connections.main.timezone=UTC
```

## Android { #android }

الـ driver هو `android`. قاعدة البيانات نفسها تأتي من `SQLiteOpenHelper` الذي تعطيه لـ `AndroidConnector.of(...)` في الكود، فلا تُقرأ مفاتيح الاتصال `url` و`host` و`port` و`database` و`username` و`password`. أما `prefix` و`strict_transactions` و`thread_bound_transactions` فتبقى سارية. انظر [Android](android.md).

| المفتاح | النوع | الافتراضي | المعنى |
|---|---|---|---|
| `lock_wait` | مدة: `5s` أو `500ms` أو أرقام بالميلي ثانية | غير معيّن: تبقي القاعدة مهلتها الخاصة | مدة انتظار الجلسة للقفل. ويحدد أيضًا مدة انتظار الترحيل لقفل ملف الترحيل (60 ثانية إن لم يُعيَّن). يجب أن يكون أكبر من 0 وإلا رمى الاتصال خطأ. |
| `transaction_mode` | `immediate` أو `exclusive` (بأي حالة أحرف) | `exclusive` | `immediate` يستعمل معاملة غير حصرية (non-exclusive). و`deferred` يرمي خطأ (Android لا تستطيع بدء معاملة deferred)، وكذلك أي قيمة أخرى. |

```properties
database.connections.app.driver=android
database.connections.app.lock_wait=3s
database.connections.app.transaction_mode=immediate
```

## الإعدادات في الكود { #settings-in-code }

هذه لا تُقرأ من ملف. تضبطها على الـ builder حين تنشئ الاتصال بنفسك بـ `Connection.builder()`؛ أما الـ connector المبني عبر `DatabaseManager` فيضبط `name` و`tablePrefix` و`strictTransactions` و`threadBoundTransactions` من الإعدادات عنك.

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
database.connections.main.host=${DB_HOST:-localhost}
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=${DB_PASSWORD}
database.connections.main.prefix=app_
database.connections.main.strict_transactions=true
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10s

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
database.connections.app.lock_wait=3s
database.connections.app.transaction_mode=immediate
```
