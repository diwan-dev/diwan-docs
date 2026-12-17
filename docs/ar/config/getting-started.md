# البدء

‏تبني هذه الصفحة مصدرًا، وتقرأ منه قيمًا محددة النوع، وتضع بيئة العملية فوق ملف properties. لسطور التثبيت راجع [Diwan Config](index.md#install).

‏مصادر هذه الحزمة هي جانب المدخلات في الإعدادات: بيئة العملية ونص `.env` وملفات properties. تقرأ الحزمة الأسماء التي تحتاجها منها بالاسم المطابق تمامًا، مثل `env.get("DB_HOST")`، وتخزّن القيمة تحت مفتاح الإعدادات الخاص بها. وتُبنى منها شجرة إعدادات تطبيقك: راجع [ابنِ إعدادات التطبيق](#build-the-application-config).

## ابنِ مصدرًا من map { #build-a-source-from-a-map }

‏`MapConfigSource.of` تأخذ map أسماؤها مفاتيح ونصوصها قيم، وتعيد `ConfigSource`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432",
            "CACHE_ENABLED", "true"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = MapConfigSource.of(
        mapOf(
            "DB_HOST" to "localhost",
            "DB_PORT" to "5432",
            "CACHE_ENABLED" to "true",
        )
    )
    ```

## اقرأ قيمًا محددة النوع { #read-typed-values }

‏كل مصدر يخزّن نصًا. وتحوّله دوال القراءة في عقد `ConfigSource` إلى قيمة محددة النوع. الدوال `get` و`getInt` و`getBoolean` تعيد `Optional`، فارغًا إذا لم يكن للمفتاح قيمة:

=== "Java"

    ```java
    String host = env.get("DB_HOST").orElse("127.0.0.1");
    int port = env.getInt("DB_PORT").orElse(5432);
    boolean isCacheEnabled = env.getBoolean("CACHE_ENABLED").orElse(false);
    ```

=== "Kotlin"

    ```kotlin
    val host: String = env.get("DB_HOST").orElse("127.0.0.1")
    val port: Int = env.getInt("DB_PORT").orElse(5432)
    val isCacheEnabled: Boolean = env.getBoolean("CACHE_ENABLED").orElse(false)
    ```

‏بقية الدوال، و`require`، والقوائم، وقواعد كل نوع موجودة في توثيق العقود: [Config](../contracts/config.md#read-typed-values).

## ضع بيئة العملية فوق ملف { #layer-the-environment-over-a-file }

‏الإعداد الشائع ملف properties فيه الأسماء وقيمها الافتراضية، ويستبدل متغيرٌ من بيئة العملية قيمةً منها. يُقرأ كل اسم كما هو مكتوب: `DB_HOST` اسم واحد، وليس أبدًا `db.host`.

‏الملف `env.properties` في class path:

```properties
DB_HOST = localhost
DB_PORT = 5432
```

ابنِ مصدر الملف ومصدر البيئة، واكتب البيئة أولًا لتفوز:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.EnvConfigSource;
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.config.source.PropertiesConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource file = PropertiesConfigSource.fromClasspath("env.properties");
    ConfigSource env = LayeredConfigSource.of(EnvConfigSource.system(), file);

    int port = env.getInt("DB_PORT").orElse(5432); // the process value, or 5432 from the file
    String host = env.get("DB_HOST").orElse("");   // the process value, or localhost
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.EnvConfigSource
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.config.source.PropertiesConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val file: ConfigSource = PropertiesConfigSource.fromClasspath("env.properties")
    val env: ConfigSource = LayeredConfigSource.of(EnvConfigSource.system(), file)

    val port: Int = env.getInt("DB_PORT").orElse(5432) // the process value, or 5432 from the file
    val host: String = env.get("DB_HOST").orElse("")   // the process value, or localhost
    ```

يجيب أول مصدر فيه الاسم، ولا تُسأل المصادر التالية. المصدر الطبقي يجيب عن قراءات بالاسم فقط. أما ما تفعله الحزمة بها، وتحت أي مفتاح إعدادات تخزّن النتيجة، فشأن صنف الإعدادات في الحزمة نفسها وليس هذا المصدر. القواعد في [المصادر](guides/source.md).

## ابنِ إعدادات التطبيق { #build-the-application-config }

شجرة إعدادات تطبيقك هي `MapConfigRepository`. ابنها مرة واحدة عند بدء التطبيق، من المصدر الطبقي في القسم السابق ومن `ConfigFile` واحد لكل حزمة يستعملها التطبيق. `ConfigFile` هو قائمة مفاتيح الحزمة بقيمها الافتراضية، وكل حزمة تأتي بواحد. تستعمل الأمثلة أدناه اثنين منها، `DatabaseConfigFile` و`CacheConfigFile`.

=== "Java"

    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(env,
            new DatabaseConfigFile(), new CacheConfigFile());
    int port = config.getInt("database.port").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(env, DatabaseConfigFile(), CacheConfigFile())
    val port: Int = config.getInt("database.port").orElse(5432)
    ```

‏تُقرأ القيم عند بدء التشغيل. وأي تغيير في البيئة أو في ملف يسري بعد إعادة التشغيل. الدوال `set` و`setAll` و`prepend` و`push` موجودة للاختبارات وللتغييرات النادرة أثناء عمل التطبيق. ويعمل المستودع أيضًا كـ `ConfigSource`، فيستطيع الكود الذي يقرأ فقط أن يأخذه على هذا النحو. قواعد المستودع ودوال المصنع ومعالجة null في [المستودع](guides/store.md).

## الخطوات التالية { #next-steps }

- [المصادر](guides/source.md): قواعد كل مصدر.
- [المستودع](guides/store.md): شجرة إعدادات التطبيق.
- [الأخطاء](errors.md): ما يطلقه ملف أو مرجع معيب.
