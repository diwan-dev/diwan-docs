# مفاتيح الإعدادات

كل مفتاح إعداد يقرؤه Diwan Config في مكان واحد. تُقرأ المفاتيح عند بناء المستودع، من مصدر البيئة الذي تمرّره إلى `MapConfigRepository.of(env, files...)`. المفتاح يعيّنه `ConfigFile`، فيمكنك تغيير الافتراضي في الكود، أو تعيين اسم البيئة خارج الكود. كيف يُبنى المستودع في [المستودع](../guides/store.md)؛ وكيف يُقرأ مصدر البيئة في [المصادر](../guides/source.md).

القيمة غير المسموح بها تُطلق خطأ Diwan يسمّي المفتاح ولا يطبع القيمة أبدًا. رمز كل مفتاح في جدوله أدناه وفي [رموز الأخطاء](error-codes.md).

## مجموعة الإعدادات `config` { #config }

المفتاح الأعلى `config` يعرّفه الصنف `ConfigConfigFile`. وفيه مفتاح واحد.

| المفتاح | النوع | الوحدة | الافتراضي | النطاق المسموح | اسم البيئة |
|---|---|---|---|---|---|
| `config.max_key_depth` | عدد صحيح | مقاطع المفتاح | `32` (`ConfigSource.DEFAULT_MAX_KEY_DEPTH`) | من 3 إلى 1024 | `CONFIG_MAX_KEY_DEPTH` |

‏`config.max_key_depth` هو أكبر عدد من المقاطع يجوز لمفتاح أو بادئة: `database.pool.size` له ثلاثة، ويُحسب فهرس القائمة مقطعًا واحدًا. يقرؤه المستودع مرة واحدة، عند بنائه، ويبقى الحد ثابتًا طوال عمر المستودع. وإن غاب اسم البيئة سرى الافتراضي.

لا يقرأ المستودع `CONFIG_MAX_KEY_DEPTH` إلا إذا مرّرت `new ConfigConfigFile()`، أو نسختك منه، إلى `of(env, files...)`. وبدون هذا الملف يُهمل اسم البيئة ويكون الحد 32.

القيمة التي ليست عددًا صحيحًا تُطلق `CONFIG_VALUE_INVALID` (رمز من Diwan Contracts). والعدد الصحيح الأقل من 3 أو الأكبر من 1024 يُطلق `diwan.config.LIMIT_OUT_OF_RANGE`، ويحمل في سياقه المفتاح والنطاق ولا يحمل القيمة أبدًا. وما يفعله الحد في القراءة أو الكتابة في [حد عمق المفاتيح](../guides/store.md#key-depth-limit).

## صنف ملف الإعدادات { #config-file-class }

‏`ConfigConfigFile` هو `ConfigFile`: يعيد `key()` القيمة `config`، ويعيد `values(env)` map جديدة فيها `max_key_depth`، مقروءة من `CONFIG_MAX_KEY_DEPTH` عددًا صحيحًا، أو `32` إن غاب الاسم.

لتغيير الافتراضي انسخ الصنف إلى مجلد الإعدادات عندك وغيّر القيمة الحرفية. مرّر نسختك بدل ملف الحزمة، لا بجانبه: ملفان بالمفتاح `config` يفشلان بـ `CONFIG_KEYS_CLASH`. تستعمل النسخة أدناه `64` افتراضيًا، ويظل اسم البيئة يتغلب عليه:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;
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

    MapConfigRepository config = MapConfigRepository.of(env, new AppConfigConfigFile());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppConfigConfigFile : ConfigFile {

        override fun key(): String = "config"

        override fun values(env: ConfigSource): Map<String, Any> =
            linkedMapOf("max_key_depth" to env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64))
    }

    val config = MapConfigRepository.of(env, AppConfigConfigFile())
    ```
