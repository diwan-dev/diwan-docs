# مفاتيح الإعدادات

‏تقرأ Diwan Console ثلاثة إعدادات، تحت المفتاح `console`. ودون استدعاء `config` على الباني لا تقرأ شيئًا، ولا أي اسم من البيئة، وتستعمل القيم الافتراضية.

## المفاتيح { #keys }

| المفتاح | اسم البيئة | النوع والوحدة | المدى | الافتراضي | المعنى |
|---|---|---|---|---|---|
| `console.max_call_depth` | `CONSOLE_MAX_CALL_DEPTH` | عدد صحيح، مستويات | 1 على الأقل | `16` | كم مستوى من الأوامر يجوز أن [يستدعي بعضها بعضًا](../guides/output.md#the-limit-of-nested-calls)، والأول محسوب. |
| `console.stop_timeout` | `CONSOLE_STOP_TIMEOUT` | عدد صحيح، ثوانٍ | 0 على الأقل | `30` | كم ينتظر [الإيقاف](../guides/stopping.md) أمرًا. و0 يعني لا انتظار. |
| `console.question_tries` | `CONSOLE_QUESTION_TRIES` | عدد صحيح، أجوبة | 1 على الأقل | `3` | كم جوابًا يأخذ [السؤال](../guides/questions.md) الواحد. |

‏يُرجعها kernel بـ `maxCallDepth()` و`stopTimeout()` و`questionTries()`. والقيمتان الافتراضيتان للأخيرين هما أيضًا الثابتان `CommandKernel.DEFAULT_STOP_TIMEOUT` و`CommandKernel.DEFAULT_QUESTION_TRIES`. والمفاتيح الأخرى تُتجاهل.

## أعطِ الإعدادات { #give }

‏هناك طريقتان. وآخر استدعاء `config` هو الغالب. تستعمل الأمثلة مصادر Diwan Config (`org.aristonis:diwan-config`)، ويصلح أي `ConfigSource` من Diwan Contracts.

‏بملف الإعدادات الخاص بالحزمة ومصدر أسماء البيئة:

=== "Java"
    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.console.config.ConsoleConfigFile;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .config(new ConsoleConfigFile(), MapConfigSource.system())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.console.config.ConsoleConfigFile

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .config(ConsoleConfigFile(), MapConfigSource.system())
        .build()
    ```

‏بالإعدادات التي بناها تطبيقك من قبل، وتحمل المفاتيح تحت `console`:

=== "Java"
    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(
            MapConfigSource.system(),
            new ConsoleConfigFile());

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .config(config)
            .build();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        MapConfigSource.system(),
        ConsoleConfigFile()
    )

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .config(config)
        .build()
    ```

‏لا تمرر مصدر أسماء البيئة إلى `config(source)`: ليس فيه مفتاح تحت `console`، فيأخذ kernel القيم الافتراضية.

## غيّر قيمة افتراضية { #override }

‏انسخ `ConsoleConfigFile` إلى حزمة الإعدادات في تطبيقك وعدّل النسخة. وهذه تجعل الإيقاف ينتظر 5 ثوانٍ:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class ConsoleConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "console";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> values = new LinkedHashMap<>();
            values.put("max_call_depth", env.getInt("CONSOLE_MAX_CALL_DEPTH").orElse(16));
            values.put("stop_timeout", env.getInt("CONSOLE_STOP_TIMEOUT").orElse(5));
            values.put("question_tries", env.getInt("CONSOLE_QUESTION_TRIES").orElse(3));
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class ConsoleConfigFile : ConfigFile {

        override fun key(): String = "console"

        override fun values(env: ConfigSource): Map<String, Any> = linkedMapOf(
            "max_call_depth" to env.getInt("CONSOLE_MAX_CALL_DEPTH").orElse(16),
            "stop_timeout" to env.getInt("CONSOLE_STOP_TIMEOUT").orElse(5),
            "question_tries" to env.getInt("CONSOLE_QUESTION_TRIES").orElse(3)
        )
    }
    ```

‏ثم مرّر صنفك إلى `config(file, env)` أو إلى مخزن إعداداتك. ويجب أن يبقى مفتاحه `console`.

## متى تُقرأ القيم { #read }

‏يقرأ kernel القيم ويفحصها حين يقلع، قبل خطوات البدء الخاصة بك، ومرة واحدة فقط. وقبل ذلك تُرجع الدوال الثلاث القيم الافتراضية. والقيمة الخاطئة تُفشل الإقلاع نهائيًا: التشغيل من سطر الأوامر يعطي الحالة 1 وسطرًا واحدًا يسمّي المفتاح لا القيمة، والاستدعاء من الكود يطلق الخطأ. ولا تحل أي قيمة افتراضية محل قيمة خاطئة، ولا تُنفَّذ أي خطوة بدء أو إنهاء من خطواتك.

## الأخطاء

| الحالة | الرمز |
|---|---|
| قيمة خارج المدى. | [`diwan.console.INVALID_CONFIG`](error-codes.md)، مع المفتاح الكامل. |
| لملف الإعدادات مفتاح غير `console`. | `diwan.console.INVALID_CONFIG`، مع المفتاح `console`. |
| قيمة ليست عددًا صحيحًا، أو هي مجموعة أو قائمة غير فارغة. | [`diwan.contracts.CONFIG_VALUE_INVALID`](../../contracts/reference/error-codes.md) |

‏القيمة التي ليست عددًا صحيحًا تُسمَّى باسمها في البيئة حين يقرؤها ملف الإعدادات، وبمفتاحها الكامل حين تأتي من إعداداتك. ولا يحمل أي خطأ القيمة التي قُرئت.
