# الأخطاء

كل استثناءات Diwan Database غير مفحوصة (unchecked) وتحمل رمز خطأ ثابتًا. تصل أخطاء قاعدة البيانات كـ `QueryException` أو إحدى فئاتها الفرعية. وكل خطأ يرفعه Diwan بنفسه يحمل رمزًا، فيكفي التقاط واحد لها كلها.

## أين توجد { #where-they-live }

| الحزمة (package) | ما تحتويه |
|---|---|
| `org.aristonis.diwan.database.exception` | كل استثناءات النواة، والجذران `DiwanDatabaseException` و`DiwanDatabaseDriverException`. |
| `org.aristonis.diwan.database.eloquent.exception` | كل استثناءات النماذج. وهي ترث `DiwanDatabaseException`. |

جذران، وكلاهما تحت `DiwanException` من diwan-contracts:

- `DiwanDatabaseException` جذر أخطاء الحزمة: إعداد خاطئ، أو migration فاشل، أو نموذج لم يوجد، أو علاقة أُسيء استعمالها.
- `DiwanDatabaseDriverException` جذر أخطاء المشغّل (driver): `DriverException` و`QueryException` و`UniqueConstraintViolationException` و`ForeignKeyViolationException`.

التقط `DiwanException` لتعالج كل أخطاء Diwan في مكان واحد، أو أحد الجذرين لمجموعة واحدة. واقرأ منه `errorCode().code()` والتصنيف (kind) و`context()`. يحمل السياق أسماء وأعدادًا فقط، ولا يحمل قيم الصفوف أبدًا. وكل رسالة تبدأ برمزها، مثل `diwan.database.MODEL_NOT_FOUND: ...`. الرموز مسرودة في صفحة [رموز الأخطاء](reference/error-codes.md).

سوء الاستعمال والإعداد الخاطئ والحالة الخاطئة وغياب البيئة المطلوبة كلها أخطاء لها رموز: يرمي Diwan `DiwanDatabaseException` برمز، ولا يرمي `IllegalArgumentException` ولا `IllegalStateException` ولا `UnsupportedOperationException` العادية. يكفي التقاط `DiwanException`، و`errorCode()` تقول أي حالة هي. أما قيمة الإعداد الغائبة أو ذات الصيغة الخاطئة فخطؤها من diwan-contracts، وليست `DiwanDatabaseException`؛ و`DiwanException` تشملها أيضًا، انظر [أخطاء الإعدادات](#configuration-errors). لا يبقى إلا قليل من أنواع JDK، وهي مسرودة في [استثناءات Java الأصلية](#native-java-exceptions).

## QueryException { #queryexception }

`QueryException` تعني أن قاعدة البيانات رفضت عبارة. وهي تحمل:

| الدالة | ما تعيده |
|---|---|
| `getConnectionName()` | الاتصال الذي شُغّلت عليه العبارة. |
| `getSql()` | نص SQL. |
| `getBindings()` | القيم التي مرّرتها، كقائمة. |
| `sqlState()` | `Optional<String>` فيه حالة SQL، وفارغ إن لم تعطِ القاعدة حالة. |
| `vendorCode()` | رمز الخطأ الخاص بقاعدة البيانات. |
| `isConcurrencyFailure()` | `true` عند deadlock (تعانق) أو فشل serialization (تحويل النموذج إلى map أو JSON) أو قاعدة مشغولة. |
| `error()` | الـ `DiwanError` الخاص بالفشل، يُقرأ مباشرة بلا cast. |
| `getCause()` | الـ `DriverException` القادم من المشغّل. |

### الأنواع { #kinds }

| النوع | متى | ماذا تفعل |
|---|---|---|
| `UniqueConstraintViolationException` | انكسر مفتاح فريد أو أساسي. | أخبر المستخدم أن القيمة مكررة، أو استعمل `upsert`. |
| `ForeignKeyViolationException` | انكسر مفتاح أجنبي. | أدخل الأب أولًا، أو احذف الأبناء. |
| `QueryException` مع `isConcurrencyFailure()` | deadlock أو فشل serialization أو قاعدة مشغولة. | أعد العمل بـ `transaction(callback, attempts)`. |
| `QueryException` | أي رفض آخر من القاعدة: SQL خاطئ أو جدول مفقود أو اتصال منقطع. تُنفَّذ القراءة خارج المعاملة مرة أخرى أولًا؛ انظر [الاتصالات المفقودة](connections.md#lost-connections). | اقرأ `sqlState()` و`getCause()`. |

الفئات الفرعية تمتد من `QueryException`، فـ `catch` واحدة تشملها كلها. التقط النوع المحدد أولًا:

=== "Java"
    ```java
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (UniqueConstraintViolationException e) {
        return "That email is already registered.";
    } catch (QueryException e) {
        LOG.warning("insert failed on " + e.getConnectionName() + ", state " + e.sqlState().orElse("unknown"));
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: UniqueConstraintViolationException) {
        return "That email is already registered."
    } catch (e: QueryException) {
        LOG.warning("insert failed on ${e.connectionName}, state ${e.sqlState().orElse("unknown")}")
        throw e
    }
    ```

المشغّل (driver) هو من يصنّف الفشل. والتصنيفات هي `DriverFailureKind.UNIQUE_VIOLATION` و`FOREIGN_KEY_VIOLATION` و`CHECK_VIOLATION` و`NOT_NULL_VIOLATION` و`CONCURRENCY` و`CANCELLED` و`CONNECTION_LOST` و`COMMIT_OUTCOME_UNKNOWN` و`DATA_EXCEPTION` و`READ_ONLY` و`INSUFFICIENT_RESOURCES` و`LOCK_WAIT_TIMEOUT` و`ACCESS_DENIED` و`IO_ERROR` و`CORRUPTION` و`CONNECTION_UNAVAILABLE`. وانتهاء مهلة انتظار القفل يحمل `CONCURRENCY` أيضًا، فتُعاد محاولته كأي فشل تزامن. القراءة خارج المعاملة التي تفشل بـ `CONNECTION_LOST` تُنفَّذ مرة أخرى، أما الكتابة فلا تتكرر (انظر [الاتصالات المفقودة](connections.md#lost-connections)). واضبط [سياسة إعادة المحاولة](connections.md#retry-policy) لإيقاف إعادة المحاولة أو تضييقها. إذا فشل `COMMIT` بسبب انقطاع الاتصال فقد يكون التثبيت تمّ. افحص قاعدة البيانات قبل أن تعيد المحاولة أو تتراجع.

الـ `getCause()` في `QueryException` هو `DriverException`. ورسالته تبدأ بالرمز ثم تأتي بصيغة ثابتة:

```text
diwan.database.LOCK_WAIT_TIMEOUT: Database failure (SQL state unknown, vendor code 5): concurrency, lock wait timeout, SQLITE_BUSY
```

الجزء الأول يظهر دائمًا. وبعد `: ` تأتي التصنيفات التي عرفها المشغّل بأحرف صغيرة، ثم اسم رمز نتيجة SQLite إذا كان Diwan يعرف الرمز. وإن لم يوجد تصنيف ولا رمز معروف فالرسالة هي الجزء الأول فقط. ولا تحمل الرسالة قيمًا ولا نص قاعدة البيانات أبدًا. ورمز `DWN-` الذي تنتهي به الرسالة، وهو موصوف أدناه، لا يحمل إلا أسماء القيود والأعمدة.

## معاملة ألغتها جملة فاشلة { #a-transaction-aborted-by-a-failed-statement }

على PostgreSQL تُلغي الجملة الفاشلة معاملتها. فيرفض Diwan الجملة التالية أو الـ commit أو تحرير الـ savepoint بـ `DiwanDatabaseException` برمز `TRANSACTION_ABORTED` وليس `QueryException`، ورسالته:

```text
The transaction was aborted by a failed statement; roll back (or roll back to the savepoint) first
```

`getCause()` هو أول فشل. وخطأ الخادم `25P02` لا يصلك أبدًا. تراجع عن المعاملة، أو عن الـ savepoint، فتصير المعاملة صالحة من جديد. الـ callback الخاص بـ `transaction` يتراجع وحده، فلا يظهر هذا إلا حين يلتقط الكود فشلًا ويتابع. انظر [الاتصالات والمعاملات](connections.md#a-failed-statement-on-postgresql).

## ما لا تحتويه الرسائل أبدًا { #what-messages-never-contain }

رسالة `QueryException` تبدو هكذا:

```text
diwan.database.UNIQUE_VIOLATION: SQL: insert into users (email) values (?) (Connection: main, SQL state 23505, vendor code 0)
```

افتراضيًا لا تحتوي قيم bindings ولا نص خطأ قاعدة البيانات، لأن كليهما قد يحمل بيانات شخصية. هذا النص يبقى في `getCause()`.

- `showBindingsInErrors(true)` في builder (باني الكائن) الاتصال يضيف القيم وسبب القاعدة إلى الرسالة. استعمله أثناء التطوير.
- `getBindings()` تحمل القيم في الحالتين. لا تسجّلها حيث يجب ألا تصل البيانات الشخصية.
- سطر سجل يطبع سلسلة الأسباب كلها (cause chain) يُظهر نص القاعدة مهما كان الإعداد. أرسل `getMessage()` وحدها إلى السجلات المشتركة.
- فواصل الأسطر والرموز التحكمية في SQL تُهرَّب (escaped)، وSQL الطويل يُقطع بعد 1000 حرف، وقيمة `byte[]` تظهر كـ `<n bytes>`.
- كلمات المرور لا تظهر أبدًا. `ConnectionConfig` تطبع `***`، و`DatabaseConfigException` تذكر المفتاح ولا تذكر القيمة.
- الأحداث تحمل القيم الخام. استدعِ `redacted()` على `QueryExecuted` أو `QueryFailed` قبل أن تسجّله. وعلى `QueryFailed` تحجب الاستثناء أيضًا؛ أما نص الـ SQL وأسماء القيود والجداول والأعمدة فلا تُحجب (انظر [الأحداث وسجل الاستعلامات](connections.md#events-and-the-query-log)).
- `QueryException` المُسلسلة (serialized) تحذف الـ bindings المخفية.

## أسباب المشغّل المُعقَّمة (sanitized driver causes) { #sanitized-driver-causes }

قد تُعيد نصوص استثناءات المشغّل ذكر القيم التي أُعطيها، وأي سطر سجل يطبع سلسلة الأسباب يُظهر هذا النص. يستبدل `sanitizeDriverCause(true)` على builder (باني) الاتصال كل استثناء من المشغّل بنسخة آمنة قبل أن تصلك. تُستعمل النسخة في سلسلة الأسباب، وفي الفشل المكبوت (suppressed)، وفيما يتلقاه `onCleanupFailure`. تحتفظ النسخة باسم صنف المشغّل كرسالة لها، وبحالة SQL ورمز المورّد (vendor code) وأثر المكدس (stack trace). وتُسقط نص المشغّل نفسه واستثناءاته المكبوتة.

وتُعقَّم بالطريقة نفسها الأسباب التي تحت استثناء المشغّل، لا استثناءات مشغّل JDBC وAndroid وحدها. يحتفظ كل سبب باسم صنفه وحالة SQL ورمزه، ويُسقط نصه.

تبقى `databaseMessage()` على `DriverException` تعيد نص قاعدة البيانات عمدًا، لأن قراءته استدعاء مقصود. والخيار معطّل افتراضيًا، فيبقى استثناء المشغّل هو السبب.

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .sanitizeDriverCause(true)
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .sanitizeDriverCause(true)
        .build()
    ```

## رموز أخطاء Diwan { #diwan-error-codes }

تعطي `DriverException.error()` الخطأ الموحّد للفشل: رمزًا ثابتًا، واسم القيد (constraint) أو الفهرس، والأعمدة المعنية. ولـ `QueryException` الدالة `error()` نفسها، فلا حاجة إلى cast للسبب:

=== "Java"
    ```java
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        DiwanError error = e.error();
        switch (error.code()) {
            case "DWN-CST-0001":
                return "That email is already registered.";
            case "DWN-TXN-0001", "DWN-TXN-0002":
                return "Please try again.";
            default:
                throw e;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        val error = e.error()
        return when (error.code()) {
            "DWN-CST-0001" -> "That email is already registered."
            "DWN-TXN-0001", "DWN-TXN-0002" -> "Please try again."
            else -> throw e
        }
    }
    ```

كل رمز `DWN-` يقابل رمز Diwan: `DWN-CST-0001` هو `diwan.database.UNIQUE_VIOLATION`، و`DWN-TXN-0001` هو `diwan.database.CONCURRENCY_FAILURE`، وهكذا. رموز المشغّل هي ثوابت `DiwanDatabaseDriverErrorCode`، ورموز الحزمة هي ثوابت `DiwanDatabaseErrorCode` وثوابت enum الوحدات `EloquentErrorCode` و`TestingErrorCode` و`AndroidErrorCode` و`SqliteErrorCode` و`PostgresErrorCode`، وفيها الرموز التي لا تستطيع رفعها إلا تلك الوحدة. تعيد `e.errorCode().code()` رمز Diwan، وتعيد `e.error().code()` رمز `DWN-`. والفشل الذي لا يستطيع Diwan ربطه برمز يبلّغ `diwan.core.UNKNOWN` و`DWN-UNK-0000`، مع اسم صنف السبب في السياق تحت `causeType`. الجدول الكامل للرموز، مع رمز `DWN-` لكل منها، في صفحة [رموز الأخطاء](reference/error-codes.md).

فشل البيانات `DWN-DAT-0001` يستطيع أيضًا أن يسمّي سبب رفض قاعدة البيانات للقيمة. تعيد `dataReason()` في `DriverException` و`QueryException` قيمة `Optional<DataReason>`: `VALUE_TOO_LONG` أو `NUMERIC_OVERFLOW` أو `DIVISION_BY_ZERO` أو `INVALID_VALUE` أو `OTHER`. وتكون فارغة حين لا يعطي المشغّل سببًا. يعطي PostgreSQL كل الأسباب. ويعطي SQLite `VALUE_TOO_LONG` و`INVALID_VALUE` فقط، ومعظم أخطاء البيانات في SQLite، مثل القسمة على صفر، لا تصل إلى Diwan كفشل بيانات أصلًا، فتكون `dataReason()` فارغة لها.

=== "Java"
    ```java
    try {
        db.insert("insert into users (nickname) values (?)", nickname);
    } catch (QueryException e) {
        if ("DWN-DAT-0001".equals(e.error().code())) {
            DataReason reason = e.dataReason().orElse(DataReason.OTHER);
            if (reason == DataReason.VALUE_TOO_LONG) {
                return "That nickname is too long.";
            }
        }
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (nickname) values (?)", nickname)
    } catch (e: QueryException) {
        if (e.error().code() == "DWN-DAT-0001"
                && e.dataReason().orElse(DataReason.OTHER) == DataReason.VALUE_TOO_LONG) {
            return "That nickname is too long."
        }
        throw e
    }
    ```

قد يحمل الفشل أكثر من تصنيف. ورمزه هو أول ما يلي يملك الفشل تصنيفه: unique، ثم foreign key، ثم check، ثم not null، ثم commit outcome unknown، ثم lock wait timeout، ثم concurrency، ثم connection lost، ثم cancelled، ثم corruption، ثم io error، ثم connection unavailable، ثم insufficient resources، ثم read-only، ثم access denied، ثم data exception. مثلًا، فشل يحمل `CONCURRENCY` و`CONNECTION_LOST` معًا يبلّغ `DWN-TXN-0001`.

الرموز جزء من الـ API العام. الرمز المنشور (اسمه ونوعه ومفاتيح سياقه) لا يتغيّر ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`: رفع للإصدار الثانوي ما دام الإصدار 0.x، ورفع للإصدار الرئيسي من 1.0. والرمز المُزال لا يُعاد استعماله بمعنى آخر. الفشل الجديد يأخذ رمزًا جديدًا، والمشغّل الجديد يربط أخطاءه هو فقط بالرموز الموجودة. وتُضاف رموز Diwan الجديدة في نهاية القائمة. اكتب الشيفرة اعتمادًا على `code()`، لا على نص الرسالة ولا على رمز المورّد (vendor code).

`key()` هو اسم القيد أو الفهرس، و`columns()` تسرد الأعمدة المعنية. كلاهما فارغ عندما لا يستطيع المشغّل إعطاءه. وهما يحملان أسماء المخطط، ولا يحملان قيم الصفوف أبدًا. وهذا ما يعطيه كل مشغّل:

| الفشل | PostgreSQL | SQLite |
|---|---|---|
| Unique | المفتاح: اسم القيد. الأعمدة: لا شيء، لأن الخادم لا يسمّيها في هذا الخطأ. | المفتاح: لا شيء. الأعمدة: أعمدة الفهرس. |
| Foreign key | المفتاح: اسم القيد. الأعمدة: لا شيء. | لا شيء. |
| Check | المفتاح: اسم القيد. الأعمدة: لا شيء. | المفتاح: اسم القيد. في SQLite الأقدم، مثل التي في Android 9، يبلّغ check بلا اسم عن نص تعبيره كمفتاح. سمِّ قيود check عندك. |
| Not null | المفتاح: لا شيء. الأعمدة: العمود. | الأعمدة: العمود. |
| Table (`table()`) | اسم الجدول الذي يسمّيه الخادم. في Foreign key هو الجدول الابن (child) الذي يحمل المفتاح، حتى لو حذفت الأب. | جدول فشل unique أو not null، مقروءًا من الرسالة. فارغ في Foreign key وcheck، وعندما تأتي الأعمدة من جدولين. |

يعطي PostgreSQL هذه القيم من حقول الخطأ المنظّمة في الخادم، لا من نص الرسالة، فلا تعتمد على لغة الخادم.

يكون `table()` فارغًا عندما لا يستطيع المشغّل تسمية جدول. و`DiwanError` المحفوظ بنسخة أقدم يقرأ `table()` فارغًا.

تبدأ رسالة `DriverException` ورسالة `QueryException` برمز Diwan، وتنتهي برمز `DWN-`، ثم كلمات تصنيفه، ثم المفتاح والأعمدة عندما تكون معروفة:

```text
... [DWN-CST-0001 unique violation: users_email_unique (email)]
```

الصيغة هي `[<code> <kind words>[: <key>][ (<columns>)]]`. بلا مفتاح يُحذف جزء النقطتين، وبلا أعمدة تُحذف الأقواس. والفشل الذي لا يتعرّف عليه Diwan ينتهي بـ `[DWN-UNK-0000]`. أما الدوال `sqlState()` و`vendorCode()` و`kinds()` و`databaseMessage()` فلم تتغيّر.

## الاستثناءات حسب المجال { #exceptions-by-area }

### الاتصال والـ manager { #connection-and-manager }

| الاستثناء | المعنى |
|---|---|
| `DiwanDatabaseException` (المعاملات الصارمة) | استُعمل الاتصال الجذر من داخل معاملة له لا يرتبط بها الخيط (`ROOT_CONNECTION_IN_TRANSACTION`): معاملة بدأت على اتصال `session(...)`، أو نطاق `beginTransaction()`، أو أي معاملة مع `threadBoundTransactions(false)`. والـ `transaction(...)` على الجذر يربط خيطه افتراضيًا، فتنضم إليه استدعاءات الجذر. استعمل `tx`، أو ابنِ بـ `strictTransactions(false)`. |
| `DiwanDatabaseException` (callback على جلسة) | استُدعيت `afterCommit` أو `afterRollback` على اتصال `session(...)` ومعاملته الخاصة تعمل (`CALLBACK_ON_WRONG_CONNECTION`). سجّلها على `tx`. |
| `MultipleColumnsSelectedException` | قرأت `scalar` صفًا بأعمدة كثيرة. |
| `ListenerFailedException` | رمى مستمع بعد نجاح العبارة. العبارة لا تُلغى. والسبب هو أول فشل في المستمعين. |
| `DatabaseConfigException` | إعداد يخالف قاعدة من قواعد Diwan. الرمز `INVALID_CONFIG`. انظر [أخطاء الإعدادات](#configuration-errors). |
| `DiwanContractsConfigException` (`org.aristonis.diwan.contracts.config`) | قيمة إعداد غائبة أو بصيغة خاطئة. وهي ليست `DiwanDatabaseException`. انظر [أخطاء الإعدادات](#configuration-errors). |
| `DiwanDatabaseException` | اسم اتصال غير معروف (`UNKNOWN_CONNECTION`)، أو driver بلا connector (`NO_CONNECTOR_REGISTERED`)، أو `attempts` أقل من 1 (`INVALID_ATTEMPTS`)، أو manager مغلق (`MANAGER_CLOSED`)، أو مستمع سأل عن الاتصال الذي يُبنى الآن (`CONNECTION_REQUESTED_WHILE_BUILDING`). |

### أخطاء الإعدادات { #configuration-errors }

تظهر أخطاء الإعدادات في لحظتين:

- تفحص `DatabaseConfig.from(file, env)` الملف. يجب أن يكون مفتاحه `database`، وأن يكون `database.default` مضبوطًا ويسمّي اتصالًا. ولا يجوز أن تحمل الخريطة إلا المفاتيح وأنواع القيم المسموحة.
- القيمة التي داخل اتصال تُفحص حين تُقرأ، أي حين يفتح الـ connector الاتصال. والإعداد الذي لا يقرؤه الـ connector لا يُفحص. فـ `DB_PORT` السيئ لا يوقف أبدًا تطبيقًا يستعمل SQLite وحده، ويمكن أن ترمي `manager.connection(name)`.

| المشكلة | الخطأ |
|---|---|
| مفتاح مطلوب غائب أو قيمته `null`: `database.default`، أو `driver` لأحد الاتصالات. والاتصال الذي هو قيمة مفردة ليس فيه `driver`. | `diwan.contracts.CONFIG_KEY_MISSING` |
| قيمة بصيغة خاطئة، مثل المنفذ `abc` أو `lock_wait=5s` أو `foreign_keys=0`. وكذلك قائمة أو مجموعة غير فارغة حيث يأخذ الإعداد قيمة واحدة. | `diwan.contracts.CONFIG_VALUE_INVALID` |
| مخالفة قاعدة من قواعد Diwan: عدد خارج المدى، أو driver فارغ، أو اتصال افتراضي غير معروف، أو مفتاح غير معروف تحت `read`، أو `open_mode` على جانب قراءة SQLite، أو جانب `read` قيمة مفردة لا مجموعة، أو منطقة زمنية لا تسمّي منطقة، أو url فارغ، أو url لـ SQLite لا يبدأ بـ `jdbc:sqlite:`، أو `busy_timeout` و`lock_wait` مختلفتان، أو غياب مسار قاعدة البيانات، أو غياب الـ host، أو ملف إعدادات بمفتاح آخر. | `DatabaseConfigException`، الرمز `INVALID_CONFIG` |

أخطاء contracts فئات فرعية من `DiwanContractsConfigException`. وهي ليست `DiwanDatabaseException`، فالتقطها بجانب `DatabaseConfigException`، أو التقط `DiwanException`. ومفتاح في الخريطة يحوي نقطة، أو قيمة من نوع لا يجوز أن يحمله الإعداد، يفشلان أيضًا في `from` بخطأ من contracts، مثل `diwan.contracts.CONFIG_KEY_MALFORMED`.

كل خطأ من هذه يسمّي المفتاح الكامل، مثل `database.connections.pgsql.port`. يحمله خطأ contracts في `context()` تحت `key`، وترجعه `DatabaseConfigException.key()`. ولا تعرض أي رسالة قيمة، إلا أنها قد تسمّي اتصالًا أو driver.

### المخطط والـ migrations { #schema-and-migrations }

| الاستثناء | المعنى |
|---|---|
| `MigrationFailedException` | فشلت migration (تهجير قاعدة البيانات). السبب (cause) هو الفشل الحقيقي. و`phase()` تقول هل فشلت الـ migration نفسها أم سجلّها فقط. الـ migrations السابقة تبقى مطبّقة. |
| `MigrationChecksumException` | عُدّلت migration سبق تشغيلها. لم يعمل شيء. أعدها كما كانت وغيّر الـ schema بـ migration جديدة. و`repairChecksums` للاسترداد فقط. |
| `MissingMigrationsException` | rollback (تراجع) أو reset سيصل إلى سجلات migrations لا يملكها الـ migrator. انشر الكود الأحدث، أو ابنِ بـ `allowMissingOnRollback()`. |
| `ForeignKeysOffRequiredException` | إعادة بناء جدول في SQLite تتطلب إطفاء المفاتيح الأجنبية. الـ migrator يعالجها. وفي غيره استعمل `Schema.withoutForeignKeyConstraints`. |
| `ForeignKeyCheckException` | كسرت صفوف مفتاحًا أجنبيًا بعد إعادة بناء جدول. التغيير يُلغى. الرسالة تسمّي الجداول والأعداد ولا تذكر قيم الصفوف. |

### النماذج { #models }

| الاستثناء | المعنى |
|---|---|
| `ModelNotFoundException` | `findOrFail` وأخواتها لم تجد صفًا. الرسالة: `diwan.database.MODEL_NOT_FOUND: No query results for model [app.User] (2 ids).` المعرّفات ليست في الرسالة؛ اقرأها بـ `getIds()`. |
| `MultipleRecordsFoundException` | `sole()` طابقت أكثر من صف. |
| `MassAssignmentException` | `fill` ذكرت مفتاحًا لا يسمح به النموذج. |
| `RelationNotFoundException` | اسم علاقة ليس في الصنف. الرسالة تسرد الأسماء المعروفة. |
| `LazyLoadingViolationException` | حُمّلت علاقة بكسل (lazy loading) بينما `preventLazyLoading(true)` مفعّلة. |
| `ClassMorphViolationException` | قابلت علاقة polymorphic صنفًا بلا اسم مستعار، أو نص نوع مخزّنًا لا يسمّي اسمًا مستعارًا أو صنفًا مفقودًا أو صنفًا ليس `Model`، بينما خريطة الـ morph مطلوبة. أضفه إلى الخريطة. |
| `UnregisteredModelException` | علاقة تسمّي صنف نموذج بلا مدخل `ModelQuery.of(...)`. |
| `InvalidCastException` و`InvalidRelationException` و`JsonException` | فشل cast (تحويل نوع قيمة الـ attribute عند القراءة والكتابة) أو تعريف علاقة، أو تعذّرت قراءة نص JSON. |

رسائل استثناءات النماذج تسمّي الصنف والعلاقة ولا تذكر قيمة أي attribute (خاصية).

## أخطاء كتابة JSON { #json-write-errors }

تفشل كتابة JSON بأخطاء diwan-contracts، لا باستثناء من Diwan Database. وهي ترث `DiwanException`، فالتقطه، أو `DiwanContractsJsonEncodingException` (`org.aristonis.diwan.contracts.support`) لكتابة JSON وحدها. ولا يراها `catch` لـ `DiwanDatabaseException`.

| الرمز | متى |
|---|---|
| `diwan.contracts.JSON_UNSUPPORTED_TYPE` | قيمة من نوع ليس له صيغة JSON، مثل `byte[]`. |
| `diwan.contracts.JSON_NOT_FINITE` | عدد `NaN` أو لانهائي. |
| `diwan.contracts.JSON_KEY_NOT_STRING` | مفتاح map قيمته `null` أو ليس `String`. |
| `diwan.contracts.JSON_TOO_DEEP` | تداخل يتجاوز 512 مستوى، وبهذا أيضًا تفشل map أو list تحتوي نفسها. |
| `diwan.contracts.JSON_INVALID_TEXT` | نص أو مفتاح فيه surrogate منفرد. |

- ترميها `toJson()` و`toPrettyJson()` كما هي. ولا تذكر الرسالة اسم النموذج.
- كتابة cast الفاشلة ترمي `InvalidCastException` برمز `diwan.database.CAST_FAILED` مع `key` و`cast`. وخطأ contracts هو سببها.
- ترمي `toMap()` و`toJson()` في النموذج `JSON_TOO_DEEP` عند map أو list تحتوي نفسها.
- `JsonException` لقراءة نص JSON فقط.

## استثناءات Java الأصلية { #native-java-exceptions }

بعض حالات الفشل تحتفظ بنوعها القياسي في Java، لأن واجهة Java أو اللغة نفسها تحدّدها: `NullPointerException` لوسيط `null`، و`UnsupportedOperationException` على النتائج للقراءة فقط، و`NoSuchElementException` و`IndexOutOfBoundsException` من الـ iterators والقوائم، و`SQLException` من مصادر البيانات، و`AssertionError` من تأكيدات الاختبار. لا تحمل رمزًا من Diwan. القائمة الكاملة في مرجع [رموز الأخطاء](reference/error-codes.md#native-java-exceptions).

## الاستثناءات المكبوتة (suppressed) { #suppressed-exceptions }

Diwan لا تبتلع فشلًا أبدًا. إذا حدث فشل ثانٍ أثناء معالجة الأول، مثل rollback يفشل أو مستمع يرمي، يُضاف إلى الأول بـ `addSuppressed`. اطبع stack trace (أثر المكدس) كاملًا أو اقرأ `getSuppressed()` لتراه.
