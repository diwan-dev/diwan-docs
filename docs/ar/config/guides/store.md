# المستودع { #repository }

‏`MapConfigRepository` هو شجرة إعدادات تطبيقك. يحمل قيم كل الحزم في شجرة واحدة من المفاتيح ذات النقاط، وهو نفسه `ConfigSource`، فكل دوال القراءة محددة النوع في [Config](../../contracts/config.md#read-typed-values) تعمل عليه. وينفّذ عقد `ConfigRepository` الذي يضيف `has` و`set` و`setAll` و`prepend` و`push` و`toMap`. قواعد هذه الدوال في توثيق العقود، [المستودع](../../contracts/config.md#the-repository)، ولا تتكرر هنا.

‏[المصادر](source.md) هي جانب المدخلات: تحمل أسماء مثل `DB_HOST`. والمستودع هو جانب المخرجات: يقرأ `ConfigFile` الخاص بكل حزمة الأسماء التي يحتاجها من المصادر، ويحتفظ المستودع بالنتيجة تحت مفتاح الحزمة نفسها، مثل `database.host`.

## ابنه { #build-it }

### من ملفات الإعدادات { #of-env-files }

‏`MapConfigRepository.of(env, files...)` تأخذ `ConfigSource` فيه البيئة وكائن `ConfigFile` واحدًا أو أكثر. والمصدر وحده لا يُترجَم (لا يقبله المترجم)، لأن المستودع بلا ملف يكون بلا مفاتيح. يسمّي `ConfigFile` مفتاحه الأعلى بـ `key()` ويعيد map متداخلة بقيمه من `values(env)`. يستدعي المستودع `key()` و`values(env)` مرة واحدة لكل ملف، ويخزّن الـ map تحت ذلك المفتاح. لا تُدمج الملفات أبدًا: لكل ملف مفتاحه، وملفان بالمفتاح نفسه يفشلان بـ `CONFIG_KEYS_CLASH`.

ملف إعدادات يقرأ من البيئة بقيم افتراضية مكتوبة في الكود:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class DatabaseConfig implements ConfigFile {
        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            return Map.of(
                    "host", env.get("DB_HOST").orElse("localhost"),
                    "port", env.getInt("DB_PORT").orElse(5432),
                    "pool", Map.of("size", env.getInt("DB_POOL_SIZE").orElse(10)));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class DatabaseConfig : ConfigFile {
        override fun key(): String = "database"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "host" to env.get("DB_HOST").orElse("localhost"),
            "port" to env.getInt("DB_PORT").orElse(5432),
            "pool" to mapOf("size" to env.getInt("DB_POOL_SIZE").orElse(10)),
        )
    }
    ```

ابنِ المستودع من بيئة [الصفحة السابقة](../getting-started.md) ومن الملفات:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config =
            MapConfigRepository.of(MapConfigSource.environment(), new DatabaseConfig());

    int port = config.getInt("database.port").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(MapConfigSource.environment(), DatabaseConfig())

    val port: Int = config.getInt("database.port").orElse(5432)
    ```

‏وسيط `env` مطلوب حتى لو لم تمرر أي ملف. الملف `null`، أو النتيجة `null` من `key()` أو `values(env)`، خطأ في الملف: النتيجة `null` تفشل بـ `NULL_CONFIG_FILE_RESULT`، ويُطلق في صورة `DiwanConfigFileNullResultException`. والاستثناء المطلق داخل `values(env)` يصلك كما هو.

### من map { #of-map }

‏`MapConfigRepository.of(map)` تبني الشجرة من map متداخلة. المفاتيح مقاطع مفردة، وليست منقّطة أبدًا، والـ map المتداخلة مستوى من الشجرة:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(Map.of(
            "app", Map.of("name", "Billing", "debug", false),
            "hosts", List.of("a.example.org", "b.example.org")));

    String name = config.get("app.name").orElse("");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        mapOf(
            "app" to mapOf("name" to "Billing", "debug" to false),
            "hosts" to listOf("a.example.org", "b.example.org"),
        )
    )

    val name: String = config.get("app.name").orElse("")
    ```

تُنسخ الـ map مرة واحدة عند بناء المستودع. التغييرات اللاحقة في الـ map لا تصل إلى المستودع. القيم المقبولة هي المذكورة في توثيق العقود: `String` و`Int` و`Long` و`Double` و`Boolean` وثابت enum و`Duration` غير سالبة وقائمة منها. المفتاح الفارغ أو الذي فيه نقطة يفشل بـ `CONFIG_KEY_MALFORMED`، والقيمة خارج الصور المقبولة تفشل بـ `CONFIG_UNSUPPORTED_VALUE`.

تحفظ الشجرة ترتيب الـ map التي تعطيها: `toMap()` تعيد الـ maps بترتيب كتابتها. مرّر map بترتيب محدد، مثل `LinkedHashMap` أو `mapOf`. أما `HashMap` و`Properties` فلا تعطيان ترتيبًا محددًا. والأمر نفسه في `setAll`: تكتب الإدخالات بترتيب الـ map، ومع map غير مرتبة لا يكون للنتيجة شكل محدد حين يقرر إدخال كيف يُكتب آخر. المفاتيح التي تعيدها `keys(prefix)` تبقى مرتبة، بكلفة O(n log n) في كل استدعاء. والكتابة على مفتاح له أبناء تستبدله، والقائمة المخزنة تُكتب بالفهرس: فهرس داخل القائمة يستبدل العنصر، وفهرس يساوي الحجم يضيف عنصرًا.

### فارغ { #empty }

‏`MapConfigRepository.empty()` تعيد مستودعًا جديدًا بلا مفاتيح، يُملأ بـ `set` و`setAll`، وغالبًا في اختبار:

=== "Java"

    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.empty();
    config.set("app.name", "Billing");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.empty()
    config.set("app.name", "Billing")
    ```

## عدة مصادر للبيئة { #several-env-sources }

‏`of(env, files...)` تأخذ بيئة واحدة. للقراءة من عدة مصادر ابنِ مصدرًا واحدًا بـ `LayeredConfigSource` ومرّره. يجيب أول مصدر فيه الاسم:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource file = MapConfigSource.propertiesFromClasspath("env.properties");
    ConfigSource env = LayeredConfigSource.of(MapConfigSource.environment(), file);

    MapConfigRepository config = MapConfigRepository.of(env, new DatabaseConfig());
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository
    import org.aristonis.diwan.contracts.config.ConfigSource

    val file: ConfigSource = MapConfigSource.propertiesFromClasspath("env.properties")
    val env: ConfigSource = LayeredConfigSource.of(MapConfigSource.environment(), file)

    val config = MapConfigRepository.of(env, DatabaseConfig())
    ```

## القيم تُقرأ عند البدء { #read-at-startup }

يقرأ المستودع قيمه مرة واحدة، عند بنائه. أي تغيير في البيئة أو في ملف بعد ذلك لا يُرى: أعد تشغيل التطبيق ليُطبَّق. المستودع مقبض على شجرة واحدة، فابنِه مرة واحدة عند البدء ومرّره إلى من يحتاجه.

‏`set` و`setAll` و`prepend` و`push` للاختبارات وللتغييرات النادرة أثناء التشغيل. قواعدها في [المستودع](../../contracts/config.md#the-repository) من توثيق العقود.

## اقرأ منه { #read-it }

‏القراءات هي قراءات `ConfigSource`. المفتاح الناقص يعطي `Optional` فارغًا، و`orElse` تعطي القيمة الافتراضية:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import java.util.Set;

    String host = config.get("database.host").orElse("localhost");
    int port = config.getInt("database.port").orElse(5432);
    List<String> hosts = config.getStringList("hosts");
    Set<String> names = config.keys("database");
    Map<String, Object> all = config.toMap();
    ```

=== "Kotlin"

    ```kotlin
    val host: String = config.get("database.host").orElse("localhost")
    val port: Int = config.getInt("database.port").orElse(5432)
    val hosts: List<String> = config.getStringList("hosts")
    val names: Set<String> = config.keys("database")
    val all: Map<String, Any> = config.toMap()
    ```

- `keys(prefix)` تسرد الأسماء في مستوى واحد تحت البادئة. والبادئة الفارغة تسرد المستوى الأعلى.
- `getStringList(key)` تعيد قائمة فارغة لمفتاح لا شيء مخزّن فيه، وتفشل بـ `CONFIG_NOT_A_LIST` لمفتاح يحمل قيمة مفردة أو map ليست قائمة.
- `toMap()` تعيد الشجرة في صورة maps وقوائم متداخلة، بترتيب كتابتها. وهي لقطة: الكتابة اللاحقة لا تغيّر map أخذتها من قبل، ولا تستطيع تغيير الـ maps والقوائم التي تعيدها.

## مرّره في صورة ConfigSource { #pass-as-config-source }

الكود الذي يقرأ فقط يجب أن يطلب `ConfigSource` لا المستودع. عندها لا يستطيع الكتابة، ويستطيع الاختبار أن يعطيه أي مصدر:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.config.ConfigSource;

    static String describe(ConfigSource config) {
        return config.get("app.name").orElse("unnamed");
    }

    String text = describe(config);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource

    fun describe(config: ConfigSource): String = config.get("app.name").orElse("unnamed")

    val text = describe(config)
    ```

## اقرأ فرعًا { #read-a-branch }

‏`snapshot(prefix)` تعيد `ConfigSource` للقراءة فقط على فرع واحد من الشجرة. استعملها لتعطي إضافة أو جزءًا فرعيًا إعداداته وحدها:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource db = config.snapshot("database.connections.main");
    String host = db.getString("host").orElse("localhost");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource

    val db: ConfigSource = config.snapshot("database.connections.main")
    val host = db.getString("host").orElse("localhost")
    ```

القواعد:

- المفاتيح نسبية إلى البادئة: `db.getString("host")` تقرأ `database.connections.main.host`. وكل دوال القراءة تعمل عليه: `get` و`require` والدوال محددة النوع و`keys` و`getStringList`.
- الخطأ يذكر المفتاح الكامل. فإذا قُرئ `host` ناقص بـ `require` فشلت القراءة وذكرت `database.connections.main.host`.
- `maxKeyDepth()` هي دالة المستودع نفسه. وعمق القراءة يحسب البادئة مع المفتاح.
- `prefix()` تسمّي الفرع. وهي فارغة للمصدر كله، و`snapshot("")` هي المصدر كله.
- القيم تثبت عند الاستدعاء. اللقطة تشارك الشجرة التي يحملها المستودع في تلك اللحظة ولا تنسخ شيئًا. أي `set` أو `setAll` أو `prepend` أو `push` لاحق لا تراه: خذ لقطة جديدة لترى التغيير.
- البادئة الناقصة، أو التي لا تحمل إلا قيمة، أو التي تحمل `null` مخزّنًا تعطي مصدرًا فارغًا لا خطأ. وتبقى القيمة مقروءة على المستودع. والبادئة التي تحمل قائمة تعطي الأبناء `0` إلى `n-1`.
- النتيجة ليست `ConfigRepository` أبدًا: لا دوال كتابة فيها.
- لا تضيف رمز خطأ. والبادئة المعيبة أو العميقة أكثر من اللازم تفشل كأي مفتاح آخر.

## اقرأ عدة مفاتيح { #read-several-keys }

ليست هناك دالة تقرأ عدة مفاتيح دفعة واحدة. اقرأها في حلقة واحتفظ بالنتيجة في map. استعمل `orElse(null)` لمفتاح قد يكون ناقصًا، وmap تقبل القيم `null`:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;

    List<String> keys = List.of("database.host", "database.port", "app.name");
    Map<String, String> values = new LinkedHashMap<>();
    for (String key : keys) {
        values.put(key, config.get(key).orElse(null));
    }
    ```

=== "Kotlin"

    ```kotlin
    val keys = listOf("database.host", "database.port", "app.name")
    val values = LinkedHashMap<String, String?>()
    for (key in keys) {
        values[key] = config.get(key).orElse(null)
    }
    ```

## الأوراق null والـ maps الفارغة { #null-leaves }

عندما تبني من map، تُحذف الورقة `null` والـ map المتداخلة الفارغة: المفتاح غير مضبوط، كأنك لم تكتبه. القائمة الفارغة تبقى، و`getStringList` تعيد لها قائمة فارغة. ولا يُخزَّن `null` إلا عند استدعاء `set(key, null)`، كما يبيّن القسم التالي.

=== "Java"

    ```java
    import java.util.HashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    Map<String, Object> tree = new HashMap<>();
    tree.put("a", null);
    tree.put("b", Map.of());
    tree.put("c", List.of());

    MapConfigRepository config = MapConfigRepository.of(tree);
    boolean hasA = config.has("a"); // false
    boolean hasB = config.has("b"); // false
    boolean hasC = config.has("c"); // true
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val tree = hashMapOf<String, Any?>(
        "a" to null,
        "b" to mapOf<String, Any>(),
        "c" to listOf<String>(),
    )

    val config = MapConfigRepository.of(tree)
    val hasA = config.has("a") // false
    val hasB = config.has("b") // false
    val hasC = config.has("c") // true
    ```

## null مخزّن ومفتاح ناقص ونص فارغ وفرع { #stored-null }

‏`get` و`has` تجيبان بشكل مختلف في أربع حالات. خذ مستودعًا استُدعيت فيه `set("n", null)`، ولم يُكتب `x` أبدًا، و`e` يحمل النص الفارغ، و`b.c` يحمل قيمة:

| الحالة | المفتاح | `has` | `get` |
|---|---|---|---|
| null مخزّن | `n` | `true` | فارغة |
| ناقص | `x` | `false` | فارغة |
| نص فارغ | `e` | `true` | `Optional.of("")` |
| فرع (تحته مفاتيح) | `b` | `true` | فارغة |

‏`get` تعيد نتيجة فارغة لـ null المخزّن، فتعطيك `orElse` قيمتك الافتراضية، وتبقى `has` بـ `true` لتعرف أن المفتاح كُتب. والنتيجة ليست أبدًا النص `null`.

## Kotlin وفخ Float { #float-trap }

‏في Kotlin، `1.5f` هو `Float`، والـ `Float` ليس قيمة مقبولة. يرفضه المستودع بـ `CONFIG_UNSUPPORTED_VALUE`. اكتب `1.5`، وهو `Double`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository ok = MapConfigRepository.of(Map.of("ratio", 1.5));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val ok = MapConfigRepository.of(mapOf("ratio" to 1.5))
    // mapOf("ratio" to 1.5f) fails with CONFIG_UNSUPPORTED_VALUE
    ```

## سلامة الخيوط { #thread-safety }

يستطيع أي عدد من الخيوط القراءة والكتابة في المستودع نفسه في وقت واحد دون قفل من عندك. القراءة ترى الحالة قبل الكتابة أو بعدها، ولا ترى خليطًا منهما أبدًا. وكل كتابة تسري كاملة: الكتابة الفاشلة لا تغيّر شيئًا. والـ map من `toMap()` لقطة من الحالة لحظة الاستدعاء.

## حد عمق المفاتيح { #key-depth-limit }

للمفتاح عدد ثابت من المقاطع: `database.pool.size` له ثلاثة. يرفض المستودع مفتاحًا أو بادئة لها مقاطع أكثر
من حدّها، في البناء وفي القراءة وفي الكتابة. وفهرس القائمة يُحسب مقطعًا واحدًا، فـ `hosts.0.name` له ثلاثة.

بدون ملف إعدادات ولا مدخل `config.max_key_depth` في الـ map، الحد 32. والمفتاح هو `config.max_key_depth`، وتقرؤه `ConfigConfigFile` من اسم البيئة
`CONFIG_MAX_KEY_DEPTH`؛ ونوعه وافتراضيه ونطاقه في
[مفاتيح الإعدادات](../reference/configuration.md). يقرأ المستودع الحد مرة واحدة، عند بنائه: من ملف الإعدادات الممرَّر إلى
`of(env, files...)`، أو من الـ map الممرَّرة إلى `of(Map)`. وبدون `new ConfigConfigFile()` بين الملفات يُهمل اسم البيئة. يجب أن تكون القيمة عددًا صحيحًا من 3 إلى 1024.

الحد ثابت طوال عمر المستودع. استدعاء لاحق مثل `set("config.max_key_depth", 100)` يخزّن القيمة، لكن الحد يبقى الذي قُرئ عند البناء؛ و`maxKeyDepth()` تعيد الحد المعمول به.

لتغيير الافتراضي في الكود، انسخ `ConfigConfigFile` إلى مجلد الإعدادات الخاص بتطبيقك وغيّر الثابت. مرّر
نسختك بدل ملف الحزمة، لا بجانبه: ملفان بالمفتاح `config` يفشلان بـ `CONFIG_KEYS_CLASH`. تستعمل نسختا Java
وKotlin أدناه القيمة 64 افتراضيًا:

=== "Java"

    ```java
    package com.example.app.config;

    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class AppConfigConfigFile implements ConfigFile {
        @Override
        public String key() {
            return "config";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> values = new LinkedHashMap<>();
            values.put("max_key_depth", env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64));
            return values;
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppConfigConfigFile : ConfigFile {
        override fun key(): String = "config"

        override fun values(env: ConfigSource): Map<String, Any> = mapOf(
            "max_key_depth" to env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64),
        )
    }
    ```

مرّر النسخة إلى المستودع كأي ملف إعدادات آخر:

=== "Java"

    ```java
    import com.example.app.config.AppConfigConfigFile;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config =
            MapConfigRepository.of(MapConfigSource.environment(), new AppConfigConfigFile());
    ```

=== "Kotlin"

    ```kotlin
    import com.example.app.config.AppConfigConfigFile
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(MapConfigSource.environment(), AppConfigConfigFile())
    ```

يمكن للحد أن يفشل بثلاث طرق:

- مفتاح أو بادئة لها مقاطع أكثر من الحد يفشل بـ `CONFIG_KEY_TOO_DEEP` (`USAGE`)، في البناء أو القراءة أو
  الكتابة. والكتابة المرفوضة لا تغيّر شيئًا.
- حد خارج النطاق من 3 إلى 1024 يفشل البناء بـ `LIMIT_OUT_OF_RANGE` (`CONFIG`). مفاتيح السياق هي `key`
  و`min` و`max`، والقيمة التي قُرئت لا تظهر في الرسالة أبدًا.
- قيمة البيئة التي ليست عددًا صحيحًا تفشل البناء بـ `CONFIG_VALUE_INVALID`.

## الأخطاء { #errors }

‏كل خطأ هو من أصناف `DiwanContractsConfigException` في Diwan Contracts ما لم يُذكر غير ذلك. معظمها من نوع `USAGE`: أصلح الاستدعاء. أما `CONFIG_SET_CONFLICT` و`CONFIG_NOT_A_LIST` و`LIMIT_OUT_OF_RANGE` فمن نوع `CONFIG`: أصلح الإعدادات أو الحالة المخزنة. السياق يذكر المفاتيح، ولا يذكر أبدًا قيمة. الجداول الكاملة في [الأخطاء](../errors.md).

| الرمز | متى يطلقه المستودع |
|---|---|
| `CONFIG_KEY_MALFORMED` | مفتاح فارغ أو فيه مقطع فارغ، في map أو في قراءة أو في كتابة. أو اسم في map متداخلة فيه نقطة. أو `key()` فيه نقطة أو مسافة أو محرف تحكم. |
| `CONFIG_KEY_TOO_DEEP` | مفتاح أو بادئة لها مقاطع أكثر من الحد، أو map متداخلة أعمق من الحد أو تحوي نفسها، في البناء أو القراءة أو الكتابة. انظر [حد عمق المفاتيح](#key-depth-limit). |
| `CONFIG_UNSUPPORTED_VALUE` | قيمة خارج الصور المقبولة (مثل `Float` في Kotlin)، أو مفتاح ليس نصًا، أو مفتاح تحت فهرس قائمة (القائمة لا تحمل map ولا قائمة). |
| `CONFIG_KEYS_CLASH` | ملفا إعدادات بالـ `key()` نفسه، أو مفتاحان على مسار واحد في `setAll`. |
| `CONFIG_SET_CONFLICT` | كتابة تحت قيمة مفردة أو null مخزّن، أو في موضع من قائمة مخزنة ليس فهرسًا أو بعد نهاية القائمة. |
| `CONFIG_NOT_A_LIST` | `getStringList` أو `prepend` أو `push` على مفتاح ليس قائمة. |
| `NULL_CONFIG_FILE_RESULT` | أرجعت `key()` أو `values(env)` في ملف إعدادات القيمة `null`. هذا الرمز في مساحة الأسماء `diwan.config` ويُطلق في صورة `DiwanConfigFileNullResultException`. |
| `LIMIT_OUT_OF_RANGE` | حد عمق المفاتيح المقروء عند البناء خارج النطاق من 3 إلى 1024. هذا الرمز في مساحة الأسماء `diwan.config` ويُطلق في صورة `DiwanConfigLimitOutOfRangeException`. |

‏القراءات محددة النوع تضيف رموز التحويل في [Config](../../contracts/config.md#errors)، مثل `CONFIG_VALUE_INVALID`.

## الخطوات التالية { #next-steps }

- [المصادر](source.md): قواعد كل مصدر.
- [الأخطاء](../errors.md): كل رموز هذه الحزمة.
