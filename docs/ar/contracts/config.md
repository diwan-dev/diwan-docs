# Config

‏تصف عقود الإعدادات (config) المكان الذي تقرأ منه مكتبة Diwan إعداداتها. تعطي طريقة واحدة لطلب قيمة بمفتاح تفصل أجزاءه نقطة، وتعيدها بنوع محدد، دون أن تعرف هل الإعدادات من ملف أو من البيئة أو من map في الذاكرة.

‏تقع في الحزمة `org.aristonis.diwan.contracts.config`. أُضيفت في 0.3.0.

## الأنواع { #the-types }

| النوع | ما هو |
|---|---|
| `ConfigSource` | مصدر قيم للقراءة فقط. يكتب المطبّق ثلاث دوال، `get` و`keys` و`snapshot`. وتُبنى كل القراءات المحددة النوع على `get` و`keys`. |
| `ConfigRepository` | `ConfigSource` يمكن تغييره أثناء التشغيل بينما تقرأ منه خيوط أخرى. يضيف `has` و`set` و`setAll` و`prepend` و`push` و`toMap`. |
| `ConfigKeys` | فحوص ثابتة (static) للمفاتيح والبادئات وفهارس القوائم، و`join` و`joinPrefix` للقطة. يستدعيها المطبّقون أولًا. |
| `ConfigValues` | قواعد القيم التي يستدعيها كل مستودع: تفحص القيمة المكتوبة وتنسخها، وتعطي النص الأصلي للقيمة البسيطة. هي لكاتب المستودع. |
| `ConfigFile` | تعريف الإعدادات لحزمة واحدة: مفتاحها، وmap متداخلة واحدة بكل مفتاح مع قيمته الافتراضية. |
| `DiwanContractsConfigException` | الأساس المجرّد لأخطاء الإعدادات. لكل رمز خطأ صنف نهائي عام (public final) خاص به في `org.aristonis.diwan.contracts.config.exception`. |

## المفاتيح { #keys }

‏يبدو المفتاح هكذا: `database.connections.main.host`. تسري هذه القواعد على كل مصدر:

- النقطة هي الفاصل الوحيد. الجزء (segment) لا يحوي نقطة أبدًا.
- المفتاح الذي فيه نقاط يُمشى دائمًا جزءًا جزءًا. لا يُعامل أبدًا كمفتاح مسطّح يصادف أن فيه نقاطًا.
- المفتاح الفارغ، أو الذي فيه جزء فارغ (`a..b` و`.a` و`a.`)، يُرفض بـ `CONFIG_KEY_MALFORMED`.
- `keys(prefix)` تعيد الأسماء التي تقع مستوى واحدًا تحت البادئة. البادئة الفارغة تعيد المستوى الأعلى. الأسماء بترتيب `String` الطبيعي الذي يقارن وحدات UTF-16، فيأتي `"10"` قبل `"2"`.
- المفتاح أو البادئة `null` يفشل فورًا بـ `NullPointerException`.

‏للمفاتيح `a.b.x` و`a.b.y.z` و`a.c`: البادئة `a` تعطي `b` و`c`، والبادئة `a.b` تعطي `x` و`y`.

‏المصدر المبني من مفاتيح مسطّحة يُبقي قيمة المفتاح والمفاتيح التي تحته معًا: مع `a` = `x` و`a.b` = `y` تعيد `get("a")` القيمة `x` وتعيد `keys("a")` الاسم `b`. يرفض المستودع هذا الشكل، وتبلّغ `setAll` عنه بـ `CONFIG_KEYS_CLASH`. `require` على مفتاح له أبناء فقط ولا قيمة له، أو يحمل قائمة، تفشل بـ `CONFIG_KEY_MISSING`، مع أن `has` على المستودع تعيد `true` للمفتاح نفسه، فالجوابان يختلفان عمدًا.

### لقطة من فرع { #snapshot-of-a-branch }

‏تعيد `snapshot(prefix)` `ConfigSource` للقراءة فقط على فرع واحد، فتأخذ الحزمة جزأها من الإعدادات وتقرؤه دون البادئة:

- مفاتيح النتيجة نسبية إلى البادئة. `snapshot(p).get(k)` تعمل مثل `get(p + "." + k)` على المصدر، وكذلك كل قراءة أخرى، بما فيها القراءات المحددة النوع وأخطاؤها.
- الخطأ يسمّي المفتاح الكامل، مثل `database.connections.main.host`، لا المفتاح النسبي أبدًا.
- `prefix()` تعطي المسار الكامل للفرع مفصولًا بنقاط. المصدر الجذر بادئته فارغة، ولقطة من لقطة تضم البادئتين.
- للنتيجة `maxKeyDepth()` نفسها التي للمصدر. المفتاح يُحسب بالبادئة مع المفتاح، فالبادئة التي تبلغ الحد صالحة وكل مفتاح تحتها عميق جدًا.
- البادئة الفارغة تعطي المصدر كله. البادئة `null` تفشل بـ `NullPointerException`، والبادئة المعيبة أو العميقة جدًا تفشل كما تفشل بادئة `keys`.
- البادئة المفقودة، أو التي تحمل قيمة فقط، أو التي تحمل `null` مخزَّنة، تعطي مصدرًا فارغًا. لا يُضاف رمز خطأ لذلك.
- قيمة البادئة نفسها تبقى عند الأب: مع `a` = `x` و`a.b` = `y`، لقطة `a` فيها `b`، والقيمة `x` تُقرأ بـ `get("a")` على المصدر.
- القيم ثابتة عند الاستدعاء. تغيير لاحق في المصدر لا يظهر أبدًا في النتيجة. لتراه خذ لقطة جديدة. خذ اللقطة حيث تُستعمل قيمها، لا مرة واحدة عند البدء.

=== "Java"
    ```java
    ConfigSource main = source.snapshot("database.connections.main");

    String prefix = main.prefix();            // database.connections.main
    String host = main.require("host");       // reads database.connections.main.host
    // main.require("port") fails with a message that names database.connections.main.port
    ```
=== "Kotlin"
    ```kotlin
    val main: ConfigSource = source.snapshot("database.connections.main")

    val prefix: String = main.prefix()        // database.connections.main
    val host: String = main.require("host")   // reads database.connections.main.host
    // main.require("port") fails with a message that names database.connections.main.port
    ```

### عمق المفتاح { #key-depth }

‏لا يحمل المفتاح أو البادئة أكثر من `maxKeyDepth()` جزءًا. قيمة `ConfigSource.DEFAULT_MAX_KEY_DEPTH` هي 32، ويستطيع التطبيق أن يضع قيمة أخرى من 3 إلى 1024 في إعداده. كل قراءة وكتابة ترفض مفتاحًا أو بادئة أطول بـ `CONFIG_KEY_TOO_DEEP` قبل أن تقرأ شيئًا. المفتاح الذي يبلغ الحد بالضبط يعمل. فهرس القائمة يُحسب جزءًا: عناصر القائمة تُقرأ كـ `key.0` و`key.1` وهكذا، فيُرفض `set(key, List)` إذا كان `key` يحمل أصلًا عدد الأجزاء نفسه للحد. ويبقى المفتاح المعيب يُبلَّغ عنه أولًا بـ `CONFIG_KEY_MALFORMED`.

=== "Java"
    ```java
    import java.util.Collections;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.exception.DiwanContractsConfigKeyTooDeepException;

    static void readDeep(ConfigSource source) {
        String deep = String.join(".", Collections.nCopies(source.maxKeyDepth() + 1, "a"));
        try {
            source.get(deep);
        } catch (DiwanContractsConfigKeyTooDeepException e) {
            System.out.println("limit " + source.maxKeyDepth());
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.exception.DiwanContractsConfigKeyTooDeepException

    fun readDeep(source: ConfigSource) {
        val deep: String = List(source.maxKeyDepth() + 1) { "a" }.joinToString(".")
        try {
            source.get(deep)
        } catch (e: DiwanContractsConfigKeyTooDeepException) {
            println("limit " + source.maxKeyDepth())
        }
    }
    ```

## اقرأ قيمًا محددة النوع { #read-typed-values }

‏`get(key)` تعيد النص المخزَّن على شكل `Optional<String>`. المفتاح المفقود يعطي نتيجة فارغة. النص الفارغ قيمة، فيُعاد `Optional.of("")`. المفتاح الذي له أبناء فقط ولا قيمة له فارغ، و`keys` تبقى تعرض أبناءه.

‏الدوال المسماة تحوّل النص إلى قيمة محددة النوع. كل واحدة تعيد `Optional`، فارغًا إذا لم يكن للمفتاح قيمة. `require(key)` تعيد النص وترمي خطأ إذا لم يوجد. استعمل الدوال المسماة أولًا. من Kotlin استدعِ `getInt("x")`، لا `get("x", Int::class.java)`.

‏في الحزمة تقع هذه القراءات داخل `ConfigFile` الخاص بها، وهو يقرأ البيئة بالاسم الدقيق، والقيمة الحرفية في
`orElse` هي القيمة الافتراضية الوحيدة للمفتاح (انظر [ملف الإعدادات](#config-file)). والكود الذي يقرأ الخريطة
المنسوخة للحزمة لا يضيف قيمة افتراضية من عنده.

‏القيمة التي لا يحتاجها إلا اتصال واحد أو مخزن واحد استثناء: يمكن أن تبقى نصًا في الخريطة، وتحوّلها الدوال المحددة النوع عند استعمالها. وهكذا لا توقف قيمة خاطئة تطبيقًا لا يستعملها.

=== "Java"
    ```java
    import java.time.Duration;
    import java.util.List;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    enum LogLevel { DEBUG, INFO, WARN }

    static void read(ConfigSource env) {
        String host = env.getString("database.host").orElse("localhost");
        int port = env.getInt("database.port").orElse(5432);
        long maxRows = env.getLong("database.maxRows").orElse(1000L);
        double ratio = env.getDouble("pool.ratio").orElse(0.5);
        boolean isEnabled = env.getBoolean("cache.enabled").orElse(false);
        Duration timeout = env.getDuration("database.timeout").orElse(Duration.ofSeconds(5));
        LogLevel level = env.getEnum("log.level", LogLevel.class).orElse(LogLevel.INFO);
        List<String> servers = env.getStringList("cache.servers");
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.contracts.config.ConfigSource

    enum class LogLevel { DEBUG, INFO, WARN }

    fun read(env: ConfigSource) {
        val host: String = env.getString("database.host").orElse("localhost")
        val port: Int = env.getInt("database.port").orElse(5432)
        val maxRows: Long = env.getLong("database.maxRows").orElse(1000L)
        val ratio: Double = env.getDouble("pool.ratio").orElse(0.5)
        val isEnabled: Boolean = env.getBoolean("cache.enabled").orElse(false)
        val timeout: Duration = env.getDuration("database.timeout").orElse(Duration.ofSeconds(5))
        val level: LogLevel = env.getEnum("log.level", LogLevel::class.java).orElse(LogLevel.INFO)
        val servers: List<String> = env.getStringList("cache.servers")
    }
    ```


‏الصيغة العامة `get(key, type)` تقبل الأصناف نفسها التي تقبلها الدوال المسماة: `String` و`int` و`long` و`double` و`boolean` (كل منها أيضًا بصنفه المغلَّف)، و`Duration` وأي نوع enum. الصنف الخارج عن هذه المجموعة، مثل `List`، يفشل بـ `CONFIG_UNSUPPORTED_TYPE` قبل قراءة المفتاح.

### قاعدة كل نوع { #the-rule-for-each-type }

‏يجب أن يطابق النص القاعدة تمامًا. أي شيء آخر يفشل بـ `CONFIG_VALUE_INVALID`. لا تُقطع القيمة ولا تُقرَّب ولا تُخمَّن.

| القراءة | النص المقبول | المرفوض |
|---|---|---|
| `getString` | أي نص، بما فيه النص الفارغ. | لا شيء. |
| `getInt` | علامة ناقص اختيارية وأرقام ASCII، ضمن مدى `int`. `007` تُقرأ `7`. | علامة زائد، مسافات، أرقام كتابات أخرى، hex، لاحقة نوع، فاصلة عشرية، قيمة خارج المدى. |
| `getLong` | القواعد نفسها، ضمن مدى `long`. | القائمة نفسها. |
| `getDouble` | علامة ناقص اختيارية، أرقام ASCII، كسر اختياري، أُس اختياري. | علامة زائد، مسافات، hex، لاحقة نوع، `NaN`، `Infinity`، قيمة تفيض إلى ما لا نهاية، قيمة غير صفرية تنخفض إلى صفر. |
| `getBoolean` | `true` أو `false` بأي حالة أحرف ASCII. | `yes` و`1` و`on` وكل كلمة أخرى. |
| `getEnum` | اسم ثابت، يُقارن دون النظر إلى حالة أحرف ASCII. | نص لا يسمّي أي ثابت. enum فيه ثابتان يختلف اسماهما بحالة الأحرف فقط يفشل بـ `CONFIG_ENUM_AMBIGUOUS`. |
| `getDuration` | مدة ISO-8601 بأحرف كبيرة ودون علامة، مثل `PT5S` أو `P1DT2H`. | `5s`، الأحرف الصغيرة، كسر بفاصلة، مدة سالبة. |

‏قد تتسع الصيغ المقبولة في إصدار لاحق. الصيغة المرفوضة اليوم قد تُقبل لاحقًا، ولا يحدث العكس.

### الأعداد العشرية الدقيقة { #exact-decimals }

‏`getDouble` تعيد `double` ثنائيًا لا يستطيع حمل كل عدد عشري بدقة. للمال أو لأي عدد عشري دقيق آخر، اقرأ الـ `String` بـ `getString` أو `require` وحوّله بنفسك. لا يقرأ Diwan الأعداد العشرية كقيمة محددة النوع.

=== "Java"
    ```java
    import java.math.BigDecimal;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    static BigDecimal readPrice(ConfigSource config) {
        return new BigDecimal(config.require("shop.price"));
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.math.BigDecimal
    import org.aristonis.diwan.contracts.config.ConfigSource

    fun readPrice(config: ConfigSource): BigDecimal {
        return BigDecimal(config.require("shop.price"))
    }
    ```


### القوائم { #lists }

‏تُقرأ القائمة من أبناء بفهارس: `servers.0` و`servers.1` حتى `servers.n-1`، دون فجوة وبكل فهرس بصيغته القياسية. `getStringList("servers")` تعيد نصوص العناصر بترتيب الفهرس العددي، فيأتي `servers.10` بعد `servers.2`. النتيجة ليست `null` أبدًا وغير قابلة للتعديل.

- نص كل ابن عنصر واحد. لا يُقسَّم على الفواصل أبدًا، فـ `a,b` عنصر واحد.
- المفتاح الذي ليس له قيمة ولا أبناء يعطي قائمة فارغة.
- المفتاح الذي يحمل قيمة واحدة ليس قائمة. يفشل بـ `CONFIG_NOT_A_LIST`، وكذلك الفجوة، والفهرس ذو الصفر في أوله مثل `01`، والفهرس السالب، والابن الذي ليس فهرسًا، والابن الذي لا نص له.

## الأخطاء { #errors }

‏`DiwanContractsConfigException` صنف مجرّد يمتد من `DiwanException`، فيحمل الرمز والنوع والسياق الموصوفة في [الأخطاء](errors.md). لكل رمز صنف نهائي عام خاص به في `org.aristonis.diwan.contracts.config.exception`، يُبنى بـ `new`، والتقاط الأساس يغطيها كلها. الرموز من `DiwanContractsErrorCode`، ومساحة الاسم `diwan.contracts`.

| الرمز | الصنف | النوع | متى |
|---|---|---|---|
| `CONFIG_KEY_MISSING` | `DiwanContractsConfigKeyMissingException` | `CONFIG` | لم تجد `require` قيمة. |
| `CONFIG_VALUE_INVALID` | `DiwanContractsConfigValueInvalidException` | `CONFIG` | النص المخزَّن لا يناسب النوع المطلوب. |
| `CONFIG_NOT_A_LIST` | `DiwanContractsConfigNotAListException` | `CONFIG` | المفتاح لا يحمل قائمة سليمة الشكل. |
| `CONFIG_SET_CONFLICT` | `DiwanContractsConfigSetConflictException` | `CONFIG` | كتابة تضع مفتاحًا تحت قيمة واحدة أو `null` مخزَّنة، أو تكتب فهرس قائمة سالبًا أو بصيغة غير قياسية أو بعد نهاية القائمة. |
| `CONFIG_UNSUPPORTED_TYPE` | `DiwanContractsConfigUnsupportedTypeException` | `USAGE` | الصنف المطلوب غير مدعوم. |
| `CONFIG_UNSUPPORTED_VALUE` | `DiwanContractsConfigUnsupportedValueException` | `USAGE` | كتابة أعطت قيمة خارج الصيغ المقبولة. |
| `CONFIG_KEY_TOO_DEEP` | `DiwanContractsConfigKeyTooDeepException` | `USAGE` | مفتاح أو بادئة أو شجرة مكتوبة فيها أجزاء أكثر من `maxKeyDepth()`. |
| `CONFIG_KEY_MALFORMED` | `DiwanContractsConfigKeyMalformedException` | `USAGE` | المفتاح أو البادئة فارغ أو فيه جزء فارغ. |
| `CONFIG_KEYS_CLASH` | `DiwanContractsConfigKeysClashException` | `USAGE` | مفتاحان في map واحدة لـ `setAll` يقعان على مسار واحد، مثل `a` و`a.b`. |
| `CONFIG_ENUM_AMBIGUOUS` | `DiwanContractsConfigEnumAmbiguousException` | `USAGE` | نوع enum فيه ثابتان يختلف اسماهما بحالة الأحرف فقط. |
| `CONFIG_ENUM_UNAVAILABLE` | `DiwanContractsConfigEnumUnavailableException` | `CONFIG` | تعذّر سرد ثوابت نوع enum لأن أداة تقليص أزالت `values()`. |

‏خطأ `CONFIG` يعني أن الإعدادات خاطئة، فأصلح الإعدادات. خطأ `USAGE` يعني أن الكود المستدعي خاطئ، فأصلح الكود.

‏الأخطاء خالية من القيم. الرسالة والسياق يسمّيان المفتاح والنوع، ولا يذكران النص المخزَّن أبدًا، لأن النص قد يكون كلمة مرور أو رمزًا. ولا يُرفق بالخطأ سبب (cause)، لأن نص فشل التحليل يقتبس مدخله.

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.DiwanContractsConfigException;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Map<String, Object> readTree(ConfigFile file, ConfigSource env) {
        try {
            return ConfigValues.copyTree(file.values(env));
        } catch (DiwanContractsConfigException e) {
            String code = e.errorCode().caseName();
            Object key = e.context().get("key");
            throw new IllegalStateException("Bad setting " + key + " (" + code + ")");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.DiwanContractsConfigException
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun readTree(file: ConfigFile, env: ConfigSource): Map<String, Any?> {
        try {
            return ConfigValues.copyTree(file.values(env))
        } catch (e: DiwanContractsConfigException) {
            val code = e.errorCode().caseName()
            val key = e.context()["key"]
            throw IllegalStateException("Bad setting $key ($code)")
        }
    }
    ```


## المستودع { #the-repository }

‏`ConfigRepository` هو كل قراءات `ConfigSource` مع هذه الدوال:

| الدالة | ما تفعله |
|---|---|
| `has(key)` | تخبر هل يوجد شيء مخزَّن تحت المفتاح: قيمة، أو `null` مخزَّنة، أو قائمة، أو أبناء. بعد `set("a.b", 1)` تكون `has("a")` هي `true`. |
| `set(key, value)` | تخزّن قيمة واحدة وتستبدل ما كان. يُنشأ المسار إذا كان مفقودًا. |
| `setAll(map)` | تخزّن قيمًا كثيرة في استدعاء واحد، كلها أو لا شيء. المفاتيح مفاتيح نقطية، فـ `servers.0` و`servers.1` بهذا الترتيب تكتبان قائمة. هي مثل استدعاء `set` لكل إدخال بترتيب الـ map. |
| `prepend(key, value)` | تضع قيمة بسيطة (scalar) أولًا في القائمة تحت المفتاح. المفتاح المفقود تُنشأ له قائمة جديدة. |
| `push(key, value)` | تضع قيمة بسيطة أخيرًا في القائمة تحت المفتاح. |
| `toMap()` | تعيد المحتوى على شكل نسخة متداخلة غير قابلة للتعديل، بمفاتيح بترتيب الكتابة. |
| `snapshot(prefix)` | تعيد مصدرًا للقراءة فقط على فرع واحد، ثابتًا عند الاستدعاء. يقرأ المستودع جذرًا واحدًا لها، فلا تكون النتيجة خليطًا من كتابتين. |

‏`prepend` و`push` تنسخان القائمة، فتكلّف كل واحدة وقتًا يتناسب مع طول القائمة. بناء قائمة طويلة بـ `push` متكرر يستغرق وقتًا تربيعيًا. كتابة بالفهرس مثل `servers.1` تنسخ القائمة أيضًا، فتكلفتها تزداد مع طول القائمة، و`setAll` بمفاتيح الفهارس ليست أرخص. لتحميل عناصر كثيرة ابنِ القائمة واستدعِ `set(key, List)`. لا يضع المستودع حدًا لطول القائمة ولا لعدد المفاتيح، فالمستدعي يحدّ مدخله بنفسه.

‏يقبل المستودع هذه القيم:

- `String` أو `Integer` أو `Long` أو `Double` منتهٍ أو `Boolean` أو أي ثابت enum أو `Duration`؛
- `null` لـ `set` و`setAll` فقط، وتخزّن `null`؛
- `List` من هذه القيم البسيطة لـ `set` و`setAll` فقط، دون عنصر `null` ودون قائمة متداخلة.

‏أي شيء آخر، مثل `Map` أو كائن مخصص أو `float` أو `short` أو `NaN` أو `double` لا نهائي، يفشل بـ `CONFIG_UNSUPPORTED_VALUE`. لكتابة map متداخلة استعمل `setAll` بمفاتيح نقطية.

‏القيمة البسيطة المخزَّنة تُقرأ بنصها الأصلي: `Integer` بأرقامه، و`Boolean` بـ `true` أو `false`، وثابت enum باسمه، و`Duration` بنص ISO-8601. فالقيمة `30` المخزَّنة كـ `Integer` وكـ `Long` وكنص `"30"` تعطي النص نفسه و`int` نفسه و`long` نفسه. وتحتفظ القراءات المحددة النوع بكل القواعد أعلاه: القيمة `3.5` المخزَّنة إذا قُرئت كـ `int` تفشل ولا تُقطع.

‏الـ `null` المخزَّنة تُقرأ فارغة في `get` وفي كل قراءة محددة النوع، لا كنص `null` أبدًا، بينما تكون `has` لها `true`. الـ `null` قيمة، فوضع مفتاح تحتها تعارض.

‏في الشجرة التي يُبنى منها المستودع، تعني الورقة `null` والـ map الفارغة أن المفتاح غير مضبوط: `has` تعيد `false` ويمكن ضبط مفتاح تحته. أما القائمة الفارغة فهي قائمة فارغة مخزَّنة. وهذا يختلف عن `set(key, null)` التي تخزّن `null`.

‏`set` تنسخ القائمة، فتغيير المستدعي لقائمته بعد ذلك لا يغيّر شيئًا في المستودع. `set` على مفتاح له أبناء تستبدل الفرع كله، بما فيه القائمة. يبقى التعارض فقط تحت قيمة واحدة أو `null` مخزَّنة: `set("a.b", 1)` تفشل بـ `CONFIG_SET_CONFLICT` إذا كان `a` يحمل قيمة واحدة أو `null` مخزَّنة. الكتابة التي تفشل لا تغيّر شيئًا.

‏المفتاح تحت قائمة مخزَّنة كتابة بالفهرس. الفهرس من `0` إلى `size-1` يستبدل ذلك العنصر، والفهرس المساوي للحجم يضيف عنصرًا. الفهرس الأكبر، أو السالب، أو الجزء الذي ليس فهرسًا، أو الصيغة الخاطئة مثل `01` و`+1`، يفشل بـ `CONFIG_SET_CONFLICT`. تمر القيمة أولًا بفحص عنصر القائمة، فـ `null` أو `List` أو `Map` تفشل بـ `CONFIG_UNSUPPORTED_VALUE`.

‏العقدة المكتوبة بمفاتيح بفهارس تصبح `List` فقط إذا وصلت مفاتيحها من `0` إلى `n-1` بهذا الترتيب. وإلا فهي map بترتيب الكتابة. `setAll` مثل استدعاء `set` لكل إدخال بترتيب تكرار الـ map التي تعطيها، كلها أو لا شيء، دون فرز عددي، فمرّر map مرتبة مثل `LinkedHashMap`. أما `HashMap` و`Map.of` فلا تعطيان ترتيبًا محددًا. فـ `setAll(w.0, w.2)` تفشل بـ `CONFIG_SET_CONFLICT`، و`setAll(w.1, w.0)` تصنع map. تقبل `prepend` و`push` قائمة مخزَّنة أو map مفاتيحها بالضبط من `0` إلى `n-1`، وتخزّنان النتيجة `List`؛ وأي map أخرى تفشل بـ `CONFIG_NOT_A_LIST`. ولا تكتبان بالفهرس أبدًا: `push("servers.2", x)` على قائمة مخزَّنة تفشل بـ `CONFIG_UNSUPPORTED_VALUE`، لأن القائمة لا تحمل قائمة.

‏القائمة لا تحمل map أبدًا. المفتاح تحت فهرس قائمة، مثل `redis.0.host` أو `s.0.a`، ترفضه `set` و`setAll` و`prepend` و`push` بـ `CONFIG_UNSUPPORTED_VALUE`. استعمل اسمًا مثل `redis.primary.host`.

=== "Java"
    ```java
    import java.time.Duration;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigRepository;

    static void change(ConfigRepository repository) {
        repository.set("cache.ttl", Duration.ofMinutes(5));
        repository.set("cache.servers", List.of("a", "b"));
        repository.setAll(Map.of("database.host", "localhost", "database.port", 5432));
        repository.push("cache.servers", "c");
        repository.prepend("cache.servers", "z");

        boolean isPresent = repository.has("cache");
        List<String> servers = repository.getStringList("cache.servers");
        Map<String, Object> snapshot = repository.toMap();
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.contracts.config.ConfigRepository

    fun change(repository: ConfigRepository) {
        repository.set("cache.ttl", Duration.ofMinutes(5))
        repository.set("cache.servers", listOf("a", "b"))
        repository.setAll(mapOf("database.host" to "localhost", "database.port" to 5432))
        repository.push("cache.servers", "c")
        repository.prepend("cache.servers", "z")

        val isPresent: Boolean = repository.has("cache")
        val servers: List<String> = repository.getStringList("cache.servers")
        val snapshot: Map<String, Any?> = repository.toMap()
    }
    ```


### أمان الخيوط { #thread-safety }

‏المستودع آمن للقراءة والكتابة من عدة خيوط دون أي قفل من المستدعي. القراءة التي تجري أثناء كتابة ترى الحالة قبل الكتابة أو بعدها، لا خليطًا منهما ولا خطأ أبدًا. تُطبَّق الكتابات واحدة بعد أخرى ولا تضيع واحدة: `push` من أربعة خيوط تحفظ كل العناصر. `getStringList` و`toMap` و`snapshot` تقرأ كل منها جذرًا واحدًا، وكتابة لاحقة لا تغيّر map أو قائمة أو لقطة أُعيدت من قبل. لقطة المصدر ثابتة عند الاستدعاء، فهي آمنة للقراءة من عدة خيوط.

### طبّق مستودعًا { #implement-a-repository }

‏يضيف `ConfigRepository` الدوال `has` و`set` و`setAll` و`prepend` و`push` و`toMap` إلى دوال المصدر الثلاث، ولا قيمة افتراضية لكتاباته. يحمل `ConfigValues` قواعد القيم، فيطبّق كل مستودع القواعد نفسها. فيه ثلاثة استدعاءات ثابتة:

- `copyForSet(key, value)` تفحص قيمة `set` و`setAll` وتعيد الشكل الذي يُخزَّن. تُنسخ القائمة مرة واحدة، فلا يظهر تغيير لاحق في قائمة المستدعي.
- `checkElement(key, value)` تفعل الشيء نفسه للقيمة البسيطة الواحدة في `push` و`prepend`.
- `nativeText(key, scalar)` تعطي النص الذي تعيده القراءة لقيمة بسيطة مخزَّنة.

‏القيمة الخارجة عن الصيغ المقبولة تفشل بـ `CONFIG_UNSUPPORTED_VALUE`، والمفتاح `null` يفشل بـ `NullPointerException`. استدعِ `copyForSet` و`checkElement` قبل أن تأخذ قفلك، ليفشل المدخل الخاطئ قبل أن يتغيّر أي شيء. نسخ القائمة يستدعي `toArray` من قائمة المستدعي، وهو كود لا تتحكم فيه. إذا رمى `RuntimeException` وصل الاستثناء إلى المستدعي كما هو ولا يُخزَّن شيء.

‏نص `Double` هو `Double.toString` في JDK الذي يعمل عليه البرنامج، فـ `2.0E23` يُطبع بشكل مختلف قبل JDK 19 وبعده. والعدد يُقرأ كما هو.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Object storeValue(String key, Object value) {
        return ConfigValues.copyForSet(key, value);
    }

    static Object storeElement(String key, Object element) {
        return ConfigValues.checkElement(key, element);
    }

    static String textOf(String key, Object scalar) {
        return ConfigValues.nativeText(key, scalar);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun storeValue(key: String, value: Any?): Any? = ConfigValues.copyForSet(key, value)

    fun storeElement(key: String, element: Any?): Any? = ConfigValues.checkElement(key, element)

    fun textOf(key: String, scalar: Any): String = ConfigValues.nativeText(key, scalar)
    ```

## طبّق مصدرًا { #implement-a-source }

‏يحتاج `ConfigSource` إلى ثلاث دوال، `get` و`keys` و`snapshot`. استدعِ `ConfigKeys.requireKey` أو `ConfigKeys.requirePrefix` أولًا في كل منهما، ليكون المفتاح المشوَّه خطأً واحدًا في كل مكان. أعِد نتائج فارغة، لا `null` أبدًا. أعِد الأبناء في مجموعة (set) مرتبة غير قابلة للتعديل.

‏في `snapshot` افحص البادئة، وشارك الخريطة نفسها مع إبقاء البادئة، وأعِد مصدرًا عليها. ابنِ المفتاح الكامل بـ `ConfigKeys.join(prefix(), key)` والبادئة الكاملة بـ `ConfigKeys.joinPrefix(prefix(), child)`، وسمِّ المفتاح الكامل في كل خطأ. بادئة النتيجة هي المسار الكامل للفرع.

‏هذا المصدر يقرأ مفاتيح نقطية مسطّحة من map. القيمة `null` في الـ map هي `null` مخزَّنة وتُقرأ فارغة:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import java.util.Optional;
    import java.util.Set;
    import java.util.TreeSet;
    import org.aristonis.diwan.contracts.config.ConfigKeys;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public final class MapSource implements ConfigSource {
        private final Map<String, String> values;
        private final String prefix;

        public MapSource(Map<String, String> values) {
            this(Collections.unmodifiableMap(new LinkedHashMap<>(values)), "");
        }

        private MapSource(Map<String, String> values, String prefix) {
            this.values = values;
            this.prefix = prefix;
        }

        @Override
        public Optional<String> get(String key) {
            String full = ConfigKeys.join(prefix, key);
            ConfigKeys.requireKey(full, maxKeyDepth());
            return Optional.ofNullable(values.get(full));
        }

        @Override
        public Set<String> keys(String child) {
            String full = ConfigKeys.joinPrefix(prefix, child);
            ConfigKeys.requirePrefix(full, maxKeyDepth());
            String start = full.isEmpty() ? "" : full + ".";
            Set<String> names = new TreeSet<>();
            for (String stored : values.keySet()) {
                if (stored.startsWith(start)) {
                    String rest = stored.substring(start.length());
                    int dot = rest.indexOf('.');
                    names.add(dot < 0 ? rest : rest.substring(0, dot));
                }
            }
            return Collections.unmodifiableSet(names);
        }

        @Override
        public ConfigSource snapshot(String child) {
            String full = ConfigKeys.joinPrefix(prefix, child);
            ConfigKeys.requirePrefix(full, maxKeyDepth());
            return new MapSource(values, full);
        }

        @Override
        public String prefix() {
            return prefix;
        }

        @Override
        public String toString() {
            return "MapSource";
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
        private val values: Map<String, String?>,
        private val prefix: String,
    ) : ConfigSource {

        constructor(values: Map<String, String?>) : this(
            Collections.unmodifiableMap(LinkedHashMap(values)),
            "",
        )

        override fun get(key: String): Optional<String> {
            val full = ConfigKeys.join(prefix, key)
            ConfigKeys.requireKey(full, maxKeyDepth())
            return Optional.ofNullable(values[full])
        }

        override fun keys(prefix: String): Set<String> {
            val full = ConfigKeys.joinPrefix(this.prefix, prefix)
            ConfigKeys.requirePrefix(full, maxKeyDepth())
            val start = if (full.isEmpty()) "" else "$full."
            val names = TreeSet<String>()
            for (stored in values.keys) {
                if (stored.startsWith(start)) {
                    val rest = stored.substring(start.length)
                    val dot = rest.indexOf('.')
                    names.add(if (dot < 0) rest else rest.substring(0, dot))
                }
            }
            return Collections.unmodifiableSet(names)
        }

        override fun snapshot(prefix: String): ConfigSource {
            val full = ConfigKeys.joinPrefix(this.prefix, prefix)
            ConfigKeys.requirePrefix(full, maxKeyDepth())
            return MapSource(values, full)
        }

        override fun prefix(): String = prefix

        override fun toString(): String = "MapSource"
    }
    ```


‏قواعد لكل مطبّق:

- `toString` لا تحوي قيمة إعدادات أبدًا.
- النسخة آمنة للقراءات المتزامنة دون قفل من المستدعي.
- الـ `null` المخزَّنة تُقرأ فارغة في كل مكان.
- كل قراءة محددة النوع تُشتق من `get`، فالمصدر الذي يخزّن نصوصًا لا يحتاج دالة قراءة أخرى.
- اللقطة ثابتة عند الاستدعاء وتعطي المسار الكامل لفرعها من `prefix()`. هذا المصدر يشارك نسخته الخاصة من القيم، فكل لقطة منه ثابتة أصلًا.

### تجاوز `getStringList` في مصدر يتغيّر { #override-getstringlist-in-a-changing-source }

‏الدالة الافتراضية `getStringList` تستدعي `get` مرة للمفتاح، و`keys` مرة، و`get` مرة لكل عنصر، أي `n + 1` قراءة لـ `n` عنصرًا. هذا صحيح فقط إذا لم يتغيّر المصدر بين الاستدعاءات. المصدر الذي قد يتغيّر، ومنه المصدر الذي يغلّف مستودعًا، يجب أن يتجاوز `getStringList` ويبني القائمة من حالة متسقة واحدة، فلا تكون القائمة خليطًا من كتابتين. المصدر الذي يغلّف مستودعًا مصدر يتغيّر. ولهذا يعيد `ConfigRepository` تعريف الدالة دون قيمة افتراضية.

## ملف الإعدادات { #config-file }

‏`ConfigFile` هو تعريف الإعدادات لحزمة واحدة. هو صنف تشحنه الحزمة، ويحوي كل مفتاح تقرؤه الحزمة مع القيمة الافتراضية لكل مفتاح، في مكان واحد، مكتوبًا ككود. يستطيع التطبيق قراءة الصنف ونسخه.

```java
public interface ConfigFile {
    String key();
    Map<String, Object> values(ConfigSource env);
}
```

- ‏`key()` هي بادئة الحزمة، اسم واحد بسيط مثل `database`. لا نقطة فيه ولا مسافة بيضاء ولا محرف تحكم، ويعطي النص نفسه في كل استدعاء.
- ‏`values(env)` تبني map متداخلة واحدة بكل مفتاح تقرؤه الحزمة. شكلها شكل `ConfigRepository.toMap()`: المفاتيح هي الأجزاء الأولى، والفرع map متداخلة، والقائمة `List`، والأوراق هي الأنواع التي يقبلها المستودع.

### اكتب ConfigFile { #write-a-configfile }

‏اكتب صنفًا واحدًا عامًّا (public) غير نهائي (non-final) لكل حزمة، وابنِ الـ map كلها داخل `values`.

- ‏القيمة الافتراضية literal مكتوب في الصنف، مثل `env.getInt("DB_PORT").orElse(5432)`. الـ literal هو المكان الوحيد الذي تعيش فيه القيمة الافتراضية.
- ‏لا تأتي أي قيمة من ثابت، حتى الحد: كل قيمة تُكتب في الخريطة نفسها، فيجد القارئ القيم كلها في مكان
  واحد.
- ‏الأسماء التي تمررها إلى `env` (`DB_PORT`) هي أسماء بحث. يقرأ الصنف كل واحد باسمه الدقيق. ليست مفاتيح إعدادات، والدوال المحددة النوع في `ConfigSource` هي الطريقة الوحيدة التي يقرأ بها الصنف البيئة.
- ‏المفتاح الذي لا قيمة افتراضية له يُترك خارج الـ map، أو يوضع `null` في `LinkedHashMap`، لأن `Map.of` لا تقبل `null`.
- ‏`ConfigFile` الصحيح لا يرمي أبدًا على بيئة فارغة. لا يستدعي `env.require()`. المفتاح المطلوب يفشل في الحزمة التي تُبنى من الملف، لا في الملف نفسه.

=== "Java"
    ```java
    import java.util.List;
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
            return Map.of(
                "host", env.getString("DB_HOST").orElse("localhost"),
                "port", env.getInt("DB_PORT").orElse(5432),
                "pool", Map.of("max", env.getInt("DB_POOL_MAX").orElse(10)),
                "options", List.of("ssl", "pooled"),
                "maxRows", env.getInt("DB_MAX_ROWS").orElse(1000));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    open class DatabaseConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to env.getString("DB_HOST").orElse("localhost"),
            "port" to env.getInt("DB_PORT").orElse(5432),
            "pool" to mapOf("max" to env.getInt("DB_POOL_MAX").orElse(10)),
            "options" to listOf("ssl", "pooled"),
            "maxRows" to env.getInt("DB_MAX_ROWS").orElse(1000),
        )
    }
    ```

‏تعيش أصناف الإعدادات في مجلد `config` في جذر الحزمة. هذا تنظيم فقط، ولا شيء يفحصه.

### خذ ConfigFile في حزمة { #take-a-configfile-in-a-package }

‏الحزمة التي تأخذ `ConfigFile` تفعل شيئين. تتحقق أن `file.key()` هي بادئتها هي، وتنسخ الشجرة مرة واحدة وتقرأ النسخة فقط:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigValues;

    static Map<String, Object> readTree(ConfigFile file, ConfigSource env) {
        if (!"database".equals(file.key())) {
            throw new IllegalArgumentException("This is not the database config file");
        }
        return ConfigValues.copyTree(file.values(env));
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.contracts.config.ConfigValues

    fun readTree(file: ConfigFile, env: ConfigSource): Map<String, Any?> {
        require(file.key() == "database") { "This is not the database config file" }
        return ConfigValues.copyTree(file.values(env))
    }
    ```

‏`copyTree` تنسخ الشجرة ثم تفحص النسخة. النتيجة غير قابلة للتعديل، ومفاتيحها بترتيب الـ map المصدر في كل مستوى. أي تغيير لاحق في الـ map التي أعادها الصنف لا يصل إلى النسخة. حد العمق هو `ConfigSource.DEFAULT_MAX_KEY_DEPTH`، وقيمته 32، والقائمة تُحسب مستوى واحدًا. الشجرة الأعمق من الحد تفشل بـ `CONFIG_KEY_TOO_DEEP`. `copyTree(tree, maxDepth)` تضع حدًّا آخر، قيمته من 3 إلى 1024.

| الخطأ | متى |
|---|---|
| `DiwanContractsConfigKeyMalformedException` | مفتاح في الشجرة فارغ أو فيه نقطة. |
| `DiwanContractsConfigUnsupportedValueException` | مفتاح ليس `String`، أو قيمة من نوع غير مدعوم. |
| `DiwanContractsConfigKeyTooDeepException` | الشجرة أعمق من الحد، ومنها map تحوي نفسها. |
| `NullPointerException` | الشجرة، أو مفتاح فيها، `null`. |
| `IllegalArgumentException` | `maxDepth` أقل من 3 أو أكبر من 1024. |

‏الخطآن الأولان يسمّيان المفتاح الكامل بالنقاط، مثل `database.pool.max`، ولا يسمّيان القيمة أبدًا، لأن القيمة قد تكون كلمة مرور أو token. ورقة `null` المخزَّنة تبقى.

### تجاوز ConfigFile { #override-a-configfile }

‏يغيّر التطبيق إعدادات حزمة كما ينشر ملف إعدادات: ينسخ الصنف إلى مجلد الإعدادات عنده، ويبقي المفتاح، ويعدّل القيم التي يريد تغييرها. لا دمج ولا نقطة امتداد، فتذكر النسخة كل مفتاح يريده التطبيق. ثم يمرر التطبيق نسخته أينما تأخذ الحزمة `ConfigFile`.

=== "Java"
    ```java
    package com.example.app.config;

    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class AppDatabaseConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            return Map.of(
                "host", "db.internal",
                "port", env.getInt("DB_PORT").orElse(5433),
                "pool", Map.of("max", 20));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppDatabaseConfigFile : ConfigFile {

        override fun key() = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to "db.internal",
            "port" to env.getInt("DB_PORT").orElse(5433),
            "pool" to mapOf("max" to 20),
        )
    }
    ```

‏الصنف الفرعي الذي يستبدل `values()` يعمل بالطريقة نفسها، لأن صنف الحزمة عام وغير نهائي؛ ويبقى الاستبدال يذكر كل مفتاح، لأن شيئًا لا يُدمج.

## شغّل مجموعة الاختبار { #run-the-test-kit }

‏تفحص المجموعة (kit) كل قاعدة في عقد `ConfigSource` على تطبيقك. هي Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تضيف أي اعتماد. تُنشر كملف مستقل هو `org.aristonis:diwan-contracts-testing`، ولا يحملها jar وقت التشغيل أبدًا. صفوف الإعدادات فيها في الحزمة `org.aristonis.diwan.contracts.testing.config`.

‏أضفها إلى اعتمادات الاختبار:

=== "Gradle (Kotlin)"
    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```
=== "Gradle (Groovy)"
    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```


‏أعطِ المجموعة مصنعًا (factory) يحوّل map من مفاتيح نقطية مسطّحة ونصوص قيمها إلى مصدر جديد. قد تكون قيمة الـ map هي `null` لتمثيل `null` مخزَّنة. يعيد المصنع مصدرًا جديدًا في كل استدعاء.

‏`verifyAll()` تشغّل كل الفحوص عدا فحص اللغة الموصوف أدناه، وتبلّغ عن كل القواعد المكسورة معًا. `checks()` تعيد `ContractCheck` لكل قاعدة، مع `name()` و`run()`، ليبلّغ إطار الاختبار عن كل قاعدة على حدة. مع JUnit استعمل دالة اختبار واحدة، أو اختبارًا ديناميكيًا لكل فحص:

=== "Java"
    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MapSourceContractTest {

        @Test
        void followsTheSourceContract() {
            new ConfigSourceContract(MapSource::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> eachRuleOnItsOwn() {
            return new ConfigSourceContract(MapSource::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MapSourceContractTest {

        @Test
        fun followsTheSourceContract() {
            ConfigSourceContract { MapSource(it) }.verifyAll()
        }

        @TestFactory
        fun eachRuleOnItsOwn(): List<DynamicTest> {
            return ConfigSourceContract { MapSource(it) }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
        }
    }
    ```


‏حين يرمي تطبيقك استثناءً غير متوقع، يعرض الفشل اسم صنف ذلك الاستثناء وتتبّع مكدّسه (stack trace) ولا يعرض رسالته أبدًا، لأن الرسالة قد تقتبس قيمة مخزَّنة.

‏أسماء الفحوص على الشكل `source.<group>.<rule>`. قواعد اللقطة في المجموعة `source.snapshot.` (13 فحصًا: القراءات تساوي قراءات الأب عند المفتاح الكامل، والأخطاء تسمّي المفتاح الكامل، و`prefix()` والتداخل، والعمق، والبادئة الفارغة، والبادئات المعيبة، والفروع الفارغة، وترتيب القوائم، والأبناء الذين قيمهم تُعدّ خاطئة (falsy)، والبادئات الشقيقة، والأسماء الخاصة، ومجموعات المفاتيح للقراءة فقط، و`toString` التي تخفي القيم)، و`source.shape.snapshotKeepsParentValue` تثبت أن قيمة البادئة تبقى عند الأب. فحوص المجموعة `source.grammar.` تحمل الرفض الذي قد يقبله إصدار لاحق، فقد تُفشل مجموعة بإصدار أحدث تطبيقًا نجح مع إصدار أقدم. لإبقاء القواعد الثابتة فقط، صفِّ هذه البادئة من `checks()`. أسماء الفحوص خارج `source.grammar.` لا تتغير أبدًا بعد صدورها، أما أسماء `source.grammar.` فقد تتغير في إصدار فرعي. هذا يشغّل فحص اللغة أيضًا، فأبعده عن التشغيل المتوازي:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;

    static void runWithoutGrammar() {
        new ConfigSourceContract(MapSource::new).checks().stream()
                .filter(check -> !check.name().startsWith("source.grammar."))
                .forEach(check -> check.run());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract

    fun runTheKitWithoutGrammar() {
        ConfigSourceContract { MapSource(it) }.checks()
            .filter { !it.name().startsWith("source.grammar.") }
            .forEach { check -> check.run() }
    }
    ```

‏كل فحص يبني نسخته الخاصة، فلا تتشارك الفحوص حالة ويمكن تشغيلها بأي ترتيب. فحص واحد، هو `source.typed.enumTurkishLocale`، يغيّر اللغة الافتراضية (locale) للعملية كلها ليثبت أن القيمة تُقرأ بالطريقة نفسها في كل لغة، ثم يعيدها. هو جزء من `checks()` لكن `verifyAll()` تتركه. شغّله وحده، ولا تشغّله أبدًا بالتوازي مع اختبارات تعتمد على اللغة الافتراضية.

### افحص ConfigFile { #check-a-configfile }

‏يفحص `ConfigFileContract` الـ `ConfigFile` بالطريقة نفسها. أعطِه مصنعًا يعيد `ConfigFile` جديدًا. يستدعي `values` ببيئة لا تحوي أي اسم، فالصنف الذي يستدعي `env.require()` يفشل في `configFile.values.passesCopyTree`. تشغّل `verifyAll()` الفحوص الأربعة وتبلّغ عن كل قاعدة مكسورة معًا، وتعيد `checks()` `ContractCheck` واحدًا لكل قاعدة.

| الفحص | القاعدة |
|---|---|
| `configFile.key.oneSegment` | `key()` اسم واحد بسيط: ليس null ولا فارغًا، بلا نقطة ولا مسافة بيضاء ولا محرف تحكم، يُفحص دون تقليم، ويعطي النص نفسه في كل استدعاء. |
| `configFile.values.neverNull` | `values(env)` لا تعيد `null` أبدًا. |
| `configFile.values.passesCopyTree` | الشجرة تجتاز `ConfigValues.copyTree`. |
| `configFile.values.sameOnTwoCalls` | استدعاءان يعطيان كائني map مختلفين بمحتوى متساوٍ وترتيب إدخال واحد في كل مستوى. |

‏أسماء الفحوص لا تتغير أبدًا بعد صدورها.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigFileContract;
    import org.junit.jupiter.api.Test;

    class DatabaseConfigFileTest {

        @Test
        void followsTheConfigFileContract() {
            new ConfigFileContract(DatabaseConfigFile::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigFileContract
    import org.junit.jupiter.api.Test

    class DatabaseConfigFileTest {

        @Test
        fun followsTheConfigFileContract() {
            ConfigFileContract { DatabaseConfigFile() }.verifyAll()
        }
    }
    ```

## اختبر مستودعًا { #test-a-repository }

‏يفحص `ConfigRepositoryContract` كل قاعدة في عقد `ConfigRepository`، ومنها التغييرات (`set` و`setAll` و`prepend` و`push`)، والعرض للقراءة فقط في `toMap()`، والقراءة بينما تكتب خيوط أخرى. يأتي من الملف نفسه ومن الحزمة نفسها. أعطِه مصنعًا يعيد مستودعًا جديدًا فارغًا في كل استدعاء. تعمل `verifyAll()` و`checks()` كما في مجموعة المصدر.

‏فحصان آخران في المجموعة `repository.snapshot.` يثبتان قواعد المستودع في `snapshot`: `fixedAtTheCall` (كتابة لاحقة لا تظهر أبدًا في لقطة أُخذت قبلها) و`neverHalfVisible` (لقطة تؤخذ بينما يكتب خيط آخر ترى الحالة قبل الكتابة أو بعدها، لا خليطًا منهما).

‏تحمل `checks()` في مجموعة المستودع فحوص المصدر أيضًا، ومنها فحص اللغة `source.typed.enumTurkishLocale` الذي تتركه `verifyAll()`. شغّل ذلك الفحص وحده كما وُصف في مجموعة المصدر. تملأ فحوص المصدر مستودعك بـ `setAll` بمفاتيح نقطية مسطّحة ونصوص قيمها، فيجب أن يقبل المستودع هذا الشكل:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.testing.config.ConfigRepositoryContract;
    import org.junit.jupiter.api.Test;

    class MyRepositoryContractTest {

        @Test
        void followsTheRepositoryContract() {
            new ConfigRepositoryContract(MyRepository::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.testing.config.ConfigRepositoryContract
    import org.junit.jupiter.api.Test

    class MyRepositoryContractTest {

        @Test
        fun followsTheRepositoryContract() {
            ConfigRepositoryContract { MyRepository() }.verifyAll()
        }
    }
    ```

## Android { #android }

‏إذا كان R8 يقلّص تطبيقك، فاحتفظ بالدالة `values()` لكل enum تقرأه بـ `getEnum`. دونها تفشل القراءة بـ `CONFIG_ENUM_UNAVAILABLE`.
