# Diwan Config

‏تعطي Diwan Config مصادر جاهزة لعقد `ConfigSource` في Diwan Contracts: قيم من map، ومن متغيرات البيئة، ومن ملف `.properties`، ومن عدة مصادر بترتيب أولوية، ومع حلّ المراجع `${NAME}`. هي اختيارية. هذه المصادر هي جانب المدخلات في الإعدادات: بيئة العملية وملفات properties. يقرأ صنف الإعدادات في الحزمة الأسماء التي يحتاجها منها بالاسم المطابق تمامًا، مثل `env.get("DB_HOST")`، ويخزّن كل قيمة تحت مفتاح الإعدادات الخاص بالحزمة. شجرة إعدادات التطبيق هي `MapConfigRepository`، تُبنى من هذه المصادر ومن `ConfigFile` واحد لكل حزمة، وهي نفسها `ConfigSource`. ويمكنك أيضًا كتابة مصدرك الخاص؛ راجع [Config](../contracts/config.md) في توثيق العقود.

## المصادر { #sources }

‏في الإصدار 0.1.0 صنفا مصدر، كلاهما في الحزمة `org.aristonis.diwan.config.source`:

| المصدر | ما يقرأه |
|---|---|
| [`MapConfigSource.of`](guides/source.md#mapconfigsource-of) | قيم مكتوبة في الكود، من map مفاتيحها نقطية ونصوصها قيم. |
| [`MapConfigSource.environment`](guides/source.md#environment) | لقطة من بيئة العملية، بأسماء مطابقة تمامًا. |
| [`MapConfigSource.properties`](guides/source.md#properties) و[`propertiesFromClasspath`](guides/source.md#propertiesfromclasspath) | ملف `.properties` أو stream أو مورد في class path، يُقرأ بترميز UTF-8. |
| [`LayeredConfigSource`](guides/source.md#layeredconfigsource) | عدة مصادر بترتيب أولوية: يفوز أول مصدر فيه الاسم. |
| [`MapConfigSource.interpolated`](guides/source.md#interpolated) | مصدر آخر، تُستبدل فيه المراجع `${NAME}` بقيم من مصدر ثالث. |

شجرة إعدادات التطبيق ليست واحدًا من هذه المصادر. هي [`MapConfigRepository`](guides/store.md)، وهي في الحزمة `org.aristonis.diwan.config.store`، النوع الوحيد في هذه الوحدة الذي يتغير بعد بنائه.

كلا الصنفين نهائي (final) تُبنى بدوال مصنع ثابتة. ‏`MapConfigSource` غير قابل للتغيير بعد بنائه، و`LayeredConfigSource` ثابت بقدر ثبات طبقاته، وكلاهما آمن للقراءة من عدة خيوط. مثال قصير:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432"));
    int port = env.getInt("DB_PORT").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = MapConfigSource.of(
        mapOf("DB_HOST" to "localhost", "DB_PORT" to "5432")
    )
    val port: Int = env.getInt("DB_PORT").orElse(5432)
    ```

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-config:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-config:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-config</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

‏الاعتمادان هما Diwan Contracts (`org.aristonis:diwan-contracts`) وDiwan Collections (`org.aristonis:diwan-collections`). على module path اسم الوحدة `org.aristonis.diwan.config`، وهي تصدّر خمس حزم: `org.aristonis.diwan.config` و`org.aristonis.diwan.config.config` و`org.aristonis.diwan.config.exception` و`org.aristonis.diwan.config.source` و`org.aristonis.diwan.config.store`.

## المتطلبات { #requirements }

- Java 17 أو أحدث وقت التشغيل. ملف الـ JAR مبني بـ bytecode عادي لـ Java 17.
- Android 9 (API 28) أو أحدث.
- يستطيع كود Kotlin استدعاء كل نوع وكل دالة.

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ابنِ مصدرًا واقرأ قيمًا محددة النوع.
- [المستودع](guides/store.md): ابنِ شجرة إعدادات التطبيق واقرأها.
- [المصادر](guides/source.md): قواعد كل مصدر.
- [الأخطاء](errors.md): الرموز التي تطلقها المصادر.
- [رموز الأخطاء](reference/error-codes.md): جدول الرموز المنشورة.
