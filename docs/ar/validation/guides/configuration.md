# مرجع الإعدادات { #configuration }

لـ `ValidatorFactory` إعدادان. تستعمل `new ValidatorFactory()` القيم الافتراضية، وتضبطهما `withMaxKeyLength` و`withCodePointLength` في الكود. التطبيق الذي يحفظ إعداداته في config يستطيع قراءتها بـ `ValidatorFactory.from`.

| المفتاح | اسم البيئة | القيمة | الافتراضي | المعنى |
|---|---|---|---|---|
| `validation.max_key_length` | `VALIDATION_MAX_KEY_LENGTH` | عدد صحيح، 1 على الأقل | `255` | [أطول مفتاح map](validator.md#key-length-limit) قد تلقاه `*` |
| `validation.code_point_length` | `VALIDATION_CODE_POINT_LENGTH` | `true` أو `false` | `true` | هل يُقاس النص بنقاط الترميز (code points) لا بوحدات UTF-16 |

المفاتيح وقيمها الافتراضية في `ValidationConfigFile`، في الحزمة `org.aristonis.diwan.validation.config`. لتغيير قيمة افتراضية في تطبيقك، انسخ الصنف إلى حزمة config الخاصة بك وعدّل النسخة.

تقرأ `ValidatorFactory` أي `ConfigSource` من Diwan Contracts. وتستعمل الأمثلة مصادر Diwan Config ‏(`org.aristonis:diwan-config`).

## من ملف إعدادات { #from-file }

تقرأ `ValidatorFactory.from(file, env)` أسماء البيئة الخاصة بالملف من `env`. مرّر `MapConfigSource.environment()` لبيئة العملية، وهنا تقوم map مقامها:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.validation.ValidatorFactory;
    import org.aristonis.diwan.validation.config.ValidationConfigFile;

    ValidatorFactory factory = ValidatorFactory.from(
            new ValidationConfigFile(),
            MapConfigSource.of(Map.of("VALIDATION_MAX_KEY_LENGTH", "100")));
    factory.maxKeyLength(); // 100
    factory.isCodePointLength(); // true
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.config.ValidationConfigFile

    val factory = ValidatorFactory.from(
        ValidationConfigFile(),
        MapConfigSource.of(mapOf("VALIDATION_MAX_KEY_LENGTH" to "100")),
    )
    factory.maxKeyLength() // 100
    factory.isCodePointLength // true
    ```

## من إعدادات التطبيق { #from-config }

التطبيق الذي يبني شجرة إعدادات واحدة من ملفات إعداداته يمرّر تلك الشجرة إلى `ValidatorFactory.from(config)`:

=== "Java"
    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(
            MapConfigSource.of(Map.of("VALIDATION_CODE_POINT_LENGTH", "false")),
            new ValidationConfigFile());

    ValidatorFactory factory = ValidatorFactory.from(config);
    factory.isCodePointLength(); // false
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        MapConfigSource.of(mapOf("VALIDATION_CODE_POINT_LENGTH" to "false")),
        ValidationConfigFile(),
    )

    val factory = ValidatorFactory.from(config)
    factory.isCodePointLength // false
    ```

لا تمرّر مصدر أسماء البيئة إلى `from(config)`: لا مفتاح فيه تحت `validation`، فيأخذ المصنع القيم الافتراضية.

تقرأ الصيغتان القيم مرة واحدة، فلا يُرى تغيير لاحق في الإعدادات. المفتاح المفقود أو `null` يبقى على قيمته الافتراضية، والمفاتيح الأخرى تُتجاهل.

## الأخطاء { #errors }

| الحالة | الرمز |
|---|---|
| `max_key_length` أقل من 1 | [`diwan.validation.INVALID_CONFIG`](../reference/error-codes.md) |
| ملف الإعدادات المعطى لـ `from` مفتاحه غير `validation` | `diwan.validation.INVALID_CONFIG` |
| قيمة بصيغة خاطئة، مثل نص مكان عدد أو `yes` مكان قيمة منطقية، أو مجموعة أو قائمة غير فارغة | [`diwan.contracts.CONFIG_VALUE_INVALID`](../../contracts/reference/error-codes.md) |

لا يحمل أي خطأ القيمة التي قُرئت.
