# المصادر

‏كل مصدر ينفّذ `ConfigSource`، فله `get` و`keys` وكل دوال القراءة محددة النوع الموصوفة في [Config](../../contracts/config.md). تعطي هذه الصفحة القواعد الخاصة بكل مصدر.

‏المصادر هي جانب المدخلات في الإعدادات: بيئة العملية وملفات properties. يقرأ صنف الإعدادات في الحزمة الأسماء التي يحتاجها منها بالاسم المطابق تمامًا، مثل `env.get("DB_HOST")`، ويخزّن كل قيمة تحت مفتاح الإعدادات الخاص بالحزمة. المصدر ليس شجرة إعدادات تطبيقك.

شجرة إعدادات التطبيق هي [المستودع](store.md)، وهو يُبنى من هذه المصادر وهو نفسه `ConfigSource`.

هذه القواعد تسري على كل مصدر:

- يُبنى المصدر مرة واحدة عبر دالة مصنع ثابتة. لا يتغير `MapConfigSource` بعدها، و`LayeredConfigSource` ثابت بقدر ثبات طبقاته. يستطيع أي عدد من الخيوط قراءة المصدر في وقت واحد.
- المفتاح الذي فيه نقاط يُمشى جزءًا جزءًا، كما في [قواعد المفاتيح](../../contracts/config.md#keys).
- `toString()` ورسائل الأخطاء تذكر المفاتيح والمتغيرات والملفات، ولا تذكر أبدًا قيمة.
- يجوز أن يحمل الاسم قيمة وتحته أسماء أيضًا، مثل `FOO` و`FOO.BAR`. يحتفظ كل اسم بقيمته، ولا يرفض أي مصدر هذا الزوج. والمفتاح المعيب يُرفض بـ `CONFIG_KEY_MALFORMED`، والمفتاح الذي له أكثر من حد المصدر بـ `CONFIG_KEY_TOO_DEEP`. الحد 32 لدوال المصنع في `MapConfigSource` ما عدا `interpolated`، فتستعمل حد المصدر الذي تغلّفه؛ و`LayeredConfigSource` تستعمل أصغر حد في طبقاتها.
- القراءات محددة النوع تتبع [قاعدة كل نوع](../../contracts/config.md#the-rule-for-each-type) ولا تقبل ما هو أوسع منها. `getBoolean` لا تقرأ إلا `true` أو `false` بأي حالة أحرف، فتفشل `yes` و`1` و`on` بـ `CONFIG_VALUE_INVALID`. والحزمة التي تريد مثل هذه الكلمات تقرأ القيمة بـ `get` وتحوّل النص بنفسها.
- لكل مصدر `snapshot(prefix)`، وهي `ConfigSource` للقراءة فقط على فرع واحد، بنفس القراءات ومفاتيح نسبية إلى البادئة. `MapConfigSource` ثابت بعد البناء، و`LayeredConfigSource` تثبّت كل طبقة في لحظتها. القواعد كاملة في [اقرأ فرعًا](store.md#read-a-branch).

## MapConfigSource { #mapconfigsource }

‏`MapConfigSource` هو صنف المصدر الوحيد للقيم في الذاكرة. له دالة مصنع لكل نوع مدخلات: [`of`](#mapconfigsource-of) لقيم مكتوبة في الكود، و[`environment`](#environment) لبيئة العملية، و[`properties`](#properties) و[`propertiesFromClasspath`](#propertiesfromclasspath) لنص `.properties`، و[`interpolated`](#interpolated) لمصدر آخر بعد حل مراجع `${NAME}` فيه.

### of(map) { #mapconfigsource-of }

قيم مكتوبة في الكود.

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource source = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val source = MapConfigSource.of(
        mapOf("DB_HOST" to "localhost", "DB_PORT" to "5432")
    )
    ```

القواعد:

- تُنسخ الـ map عند بناء المصدر. التغييرات اللاحقة في الـ map لا يراها المصدر.
- القيم نصوص. القيمة `null` هي null مخزّن: المفتاح موجود، و`get` تعيد له نتيجة فارغة.
- المفتاح المعيب (فارغ، أو فيه مقطع فارغ مثل `a..b`) يفشل عند البناء بـ `CONFIG_KEY_MALFORMED`.
- المفتاح الذي له أكثر من 32 مقطعًا يفشل عند البناء بـ `CONFIG_KEY_TOO_DEEP`.
- الـ map `null` أو المفتاح `null` يفشل بـ `NullPointerException`.

## MapConfigSource.environment() { #environment }

‏متغيرات البيئة. `MapConfigSource.environment()` تأخذ لقطة من بيئة العملية عند استدعائها؛ والتغييرات اللاحقة في البيئة لا تُرى.

=== "Java"

    ```java
    import java.util.Set;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource env = MapConfigSource.environment();
    String home = env.get("HOME").orElse("");
    Set<String> skipped = env.skippedNames();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val env = MapConfigSource.environment()
    val home: String = env.get("HOME").orElse("")
    val skipped: Set<String> = env.skippedNames()
    ```

القواعد:

- الأسماء مطابقة تمامًا. `DB_HOST` مفتاح واحد بمقطع واحد. لا طيّ لحالة الأحرف ولا تحويل من `_` إلى `.`، فـ `get("db.host")` لا تجد `DB_HOST` أبدًا. اقرأ اسم البيئة باسمه المطابق تمامًا، كما في `env.get("DB_HOST")`، ودع صنف الإعدادات في الحزمة يخزّن النتيجة تحت مفتاح الإعدادات الخاص به. ويمكن للملف أيضًا أن يشير إلى الاسم بـ `${DB_HOST}` عبر [`MapConfigSource.interpolated`](#interpolated).
- لا يرتبط أي مفتاح إعدادات باسم بيئة من تلقاء نفسه: صنف الإعدادات في الحزمة يسمّي كل متغير يقرؤه. لاستعمال اسم متغير آخر، انسخ صنف الإعدادات في الحزمة إلى مجلد إعداداتك وغيّر الاسم هناك.
- قد تحوي البيئة أسماء ليست مفاتيح صالحة (اسم فارغ، أو `a..b`، أو نقطة في البداية أو النهاية، أو أسماء Windows التي تبدأ بـ `=`). لا تُفشل `environment()` بدء تطبيقك بسببها. فهي تتخطى هذه الأسماء وحدها، وتتخطى كذلك الاسم الذي له أكثر من 32 مقطعًا. وكل اسم آخر يُبقى بقيمته، فيُبقى `FOO` و`FOO.BAR` معًا. النتيجة لا تتوقف على ترتيب البيئة.
- لا يُتخطى شيء بصمت. `skippedNames()` تسرد الأسماء المتخطاة بترتيب النصوص الطبيعي، ولا تسرد قيمها أبدًا.
- `MapConfigSource.of(map)` هي الصورة الصارمة، ومخصصة للاختبارات: لا تتخطى شيئًا، و`skippedNames()` فارغة، والاسم المعيب أو الذي له أكثر من 32 مقطعًا يفشل عند البناء.
- Windows: `System.getenv` تجد الاسم دون اعتبار لحالة الأحرف، لكن اللقطة تراعي الحالة، فـ `Path` و`PATH` اسمان مختلفان هنا. استعمل الكتابة التي يعرضها لك النظام.
- Android: لا يستطيع التطبيق ضبط بيئة عمليته. استعمل `MapConfigSource.of` أو `MapConfigSource.properties` هناك.

## MapConfigSource.properties(...) { #properties }

‏ملف `.properties` أو stream مفتوح، يُقرأ مرة واحدة بترميز UTF-8. ويُقرأ المورد في class path بـ [`propertiesFromClasspath`](#propertiesfromclasspath).

=== "Java"

    ```java
    import java.io.InputStream;
    import java.nio.file.Path;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource fromFile = MapConfigSource.properties(Path.of("database.properties"));

    static MapConfigSource fromStream(InputStream stream) {
        return MapConfigSource.properties(stream);
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.InputStream
    import java.nio.file.Path
    import org.aristonis.diwan.config.source.MapConfigSource

    val fromFile = MapConfigSource.properties(Path.of("database.properties"))

    fun fromStream(stream: InputStream): MapConfigSource = MapConfigSource.properties(stream)
    ```

القواعد:

- الصياغة هي صياغة ملفات properties في Java: يُفصل المفتاح عن قيمته بـ `=` أو `:` أو مسافة بيضاء؛ والسطر الذي يبدأ بـ `#` أو `!` تعليق؛ والشرطة المائلة الخلفية في النهاية تكمل القيمة في السطر التالي؛ وتُقرأ التسلسلات مثل `\n` و`\u00e9`.
- يُقرأ النص بترميز UTF-8 إلى نهايته عند تشغيل دالة المصنع. لا يحتفظ المصدر بملف ولا stream بعد ذلك.
- `properties(Path)` تقرأ ملفًا. و`properties(InputStream)` تقرأ stream.
- لا يُغلق الـ stream. أنت من فتحه، فأنت من يغلقه.
- لا يستطيع ملف properties حمل null مخزّن: المفتاح بلا قيمة يُقرأ نصًا فارغًا.
- لا يوجد قارئ منفصل لملفات `.env`. ملف `.env` المكوّن فقط من أسطر `KEY=VALUE` وتعليقات `#` يُقرأ بـ `properties`، وفق صياغة properties: علامات التنصيص حول القيمة تبقى جزءًا منها، والسطر مثل `export DB_HOST=db` يُقرأ مفتاحًا اسمه `export` قيمته `DB_HOST=db`.
- الملف المفقود أو غير القابل للقراءة، والمورد غير الموجود، والبايتات التي ليست UTF-8 صالحًا، وتسلسل `\u` المعيب تفشل بـ `READ_FAILED`، ويُطلق في صورة `DiwanConfigReadFailedException`. لا يذكر الخطأ إلا اسم الملف أو اسم المورد كما أعطيته أو `stream`، ولا يذكر قيمة أبدًا. ويُحفظ الفشل الأصلي سببًا (cause)، وقد يحمل المسار الكامل للملف، فلا تعرضه على المستخدم النهائي.
- تُفحص المفاتيح كما في كل مصدر: `CONFIG_KEY_MALFORMED` و`CONFIG_KEY_TOO_DEEP` (أكثر من 32 مقطعًا) عند البناء.
- Android: الـ asset ليس في class path. افتحه بمدير الـ assets ومرر الـ stream إلى `properties(InputStream)`.

## MapConfigSource.propertiesFromClasspath(name) { #propertiesfromclasspath }

‏مورد `.properties` في class path، يُقرأ مرة واحدة بترميز UTF-8 بالصياغة والقواعد نفسها في [`properties`](#properties).

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource fromResource = MapConfigSource.propertiesFromClasspath("diwan.properties");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val fromResource = MapConfigSource.propertiesFromClasspath("diwan.properties")
    ```

القواعد:

- يُجرَّب محمّل صنف السياق أولًا، ثم محمّل هذه المكتبة، وتُهمل الشرطة المائلة في أول الاسم.
- المورد غير الموجود يفشل بـ `READ_FAILED`، ويُطلق في صورة `DiwanConfigReadFailedException`، ولا يذكر الخطأ إلا اسم المورد. والاسم الفارغ أو المنتهي بـ `/` مجلد، ويفشل بالطريقة نفسها.
- Android: تعمل فقط لمورد مضمّن في التطبيق.

## LayeredConfigSource { #layeredconfigsource }

عدة مصادر بترتيب أولوية، مثل بيئة العملية فوق ملف properties. اكتب الأعلى أولوية أولًا. يجيب عن قراءات بالاسم لصنف الإعدادات في الحزمة؛ وليس شجرة إعدادات تطبيقك.

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = LayeredConfigSource.of(processEnv, fileValues, defaults);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = LayeredConfigSource.of(processEnv, fileValues, defaults)
    ```

القواعد:

- أول طبقة فيها قيمة للاسم تفوز. لا تُسأل الطبقات التالية. الـ null المخزّن والقائمة الفارغة ليسا قيمة، فتجيب الطبقة التالية. ولا تستطيع طبقة أعلى أن تفرّغ قائمة.
- تُسأل الطبقات في كل قراءة. فالكتابة اللاحقة في مستودع مستعمل طبقةً تظهر؛ و`snapshot("")` تعطي مصدرًا ثابتًا.
- لا شيء غير ذلك يُدمج أو يُفحص. لا قواعد للقوائم ولا للـ maps، ولا فحص عند بناء المصدر. قد يكون الاسم قيمة في طبقة وله أسماء تحته في أخرى؛ وكل قراءة تتبع قاعدة الأولى تفوز نفسها.
- `keys(prefix)` هي اتحاد أسماء كل الطبقات، فيمكن أن يأتي `DB_HOST` من طبقة و`DB_PORT` من أخرى.
- `getStringList` تجري نداءً واحدًا إلى أول طبقة فيها الاسم، فالطبقة التي قد تتغير تُقرأ لقطةً واحدة. لا تختلط العناصر بين الطبقات.
- المصفوفة `null` أو الطبقة `null` تفشل بـ `NullPointerException`.

## MapConfigSource.interpolated(source, variables) { #interpolated }

تستبدل المراجع في قيم مصدر واحد بقيم من مصدر آخر. الوسيط الأول يحمل المراجع؛ والثاني يوفّر المتغيرات.

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource values = MapConfigSource.of(Map.of(
            "DB_URL", "jdbc:postgresql://${DB_HOST:-127.0.0.1}/app"));
    MapConfigSource variables = MapConfigSource.of(Map.of("DB_HOST", "db.internal"));

    MapConfigSource source = MapConfigSource.interpolated(values, variables);
    String url = source.get("DB_URL").orElse(""); // jdbc:postgresql://db.internal/app
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val values = MapConfigSource.of(
        mapOf("DB_URL" to "jdbc:postgresql://\${DB_HOST:-127.0.0.1}/app")
    )
    val variables = MapConfigSource.of(mapOf("DB_HOST" to "db.internal"))

    val source = MapConfigSource.interpolated(values, variables)
    val url: String = source.get("DB_URL").orElse("") // jdbc:postgresql://db.internal/app
    ```

تُقرأ القواعد النحوية مرة واحدة، من اليسار إلى اليمين:

| النص | النتيجة |
|---|---|
| `${NAME}` | قيمة `NAME` في مصدر المتغيرات. |
| `${NAME:-fallback}` | القيمة الافتراضية عندما يكون `NAME` غير موجود أو مضبوطًا على النص الفارغ، كما في الـ shell. |
| `$${` | النص الحرفي `${`. يتابع الفحص بعده. |
| `$` لا تتبعها `{` | نص عادي. |

القواعد:

- المراجع لا تتداخل، ولا يُفحص نص الاستبدال مرة ثانية. القيمة التي يجلبها متغير وتحوي بنفسها `${...}` تبقى كما هي.
- لا تُقرأ إلا الصيغ التي في الجدول. صيغ الـ shell الأخرى لا معنى لها هنا: في `${NAME-fallback}` أو `${NAME:?message}` يُؤخذ النص كله بين القوسين اسمَ متغير واحدًا، وهو في العادة غير موجود، فيفشل البناء.
- اسم المتغير يجب أن يكون مفتاح إعداد صالحًا بلا مسافات بيضاء ولا محارف تحكم. المحرفان `$` والشرطة المائلة الخلفية في القيم والمتغيرات والقيم الافتراضية يُنسخان كما هما.
- كل قيمة تُحلّ مرة واحدة، عند بناء المصدر. مصدر المتغيرات الذي يتغير لاحقًا لا يُقرأ ثانية، والمصدر نفسه لا يتغير بعد البناء.
- لذلك يفشل المتغير المفقود بلا قيمة افتراضية عند البناء، لا عند أول قراءة.
- المرجع غير المغلق أو المتداخل أو ذو الاسم الفارغ أو المعيب يفشل بـ `INTERPOLATION_SYNTAX` (`DiwanConfigInterpolationSyntaxException`). والمتغير المفقود بلا قيمة افتراضية يفشل بـ `INTERPOLATION_VARIABLE_MISSING` (`DiwanConfigInterpolationVariableMissingException`). كلاهما يحمل المفتاح، والثاني يحمل أيضًا اسم المتغير، ولا يحمل أي منهما قيمة.
- المصدر `null` أو مصدر المتغيرات `null` يفشل بـ `NullPointerException`.
- أبقِ بيئة العملية خارج الوسيط الأول: كل قيمة فيه تُحلّ عند البناء، فأي قيمة بيئة لا علاقة لها بالأمر وتحتوي `${` تُفشل البناء أو تُعاد كتابتها. مرّر البيئة وسيطًا ثانيًا، أو ضعها في طبقة فوق المصدر المُحلَّل.
