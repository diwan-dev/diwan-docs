# نقطة الدخول

‏`ConsoleMain.exit` هي مدخل تطبيق سطر الأوامر كله. تشغّل كلمات سطر الأوامر في طرفية العملية، وتنفّذ خطوات الإنهاء، وتخرج بالحالة. وعندها يُوقف Ctrl+C و`kill` [الأمرَ بنظافة](stopping.md).

## سطر واحد في main { #one-line-in-main }

‏ابنِ kernel، ثم أعطه مع الكلمات إلى `ConsoleMain.exit`. و`prune` أمر من أوامرك:

=== "Java"
    ```java
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.console.ConsoleMain;

    public static void main(String[] args) {
        CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
                .add(prune)
                .build();
        ConsoleMain.exit(kernel, args);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.console.ConsoleMain

    fun main(args: Array<String>) {
        val kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .build()
        ConsoleMain.exit(kernel, args)
    }
    ```

‏ينفّذ الاستدعاء هذه الخطوات بالترتيب:

1. ‏يشغّل سطر الأوامر في [`Terminal.system()`](terminal.md)، فيستطيع الأمر أن [يسأل](questions.md) ويكتب [الألوان](terminal.md#status-lines).
2. ‏ينفّذ خطوات الإنهاء بالكلمات والحالة، كما تفعل [`terminate`](running.md#start-and-end-steps).
3. ‏ينهي العملية بـ `System.exit` والحالة.

‏لا ترجع `exit` أبدًا. استدعها من `main` في آخر سطر.

‏وعلى JDK من 22 إلى 24 تضبط أيضًا خاصية النظام `jdk.console` على `java.base`، ما لم تكن ضبطتها. وهذا يغيّر الـ JVM كلها. وإذا كان تطبيقك يستعمل `System.console()` قبل استدعاء `exit`، فشغّل الـ JVM بـ `-Djdk.console=java.base`. فبدونها قد يجيب نص موجَّه عبر أنبوب عن سؤال.

## الحالة { #status }

| ما يحدث | تخرج العملية بـ |
|---|---|
| يُرجع الأمر حالة من 0 إلى 255. | تلك الحالة. |
| يُرجع الأمر رقمًا آخر. | 1. |
| لا يمكن تشغيل الأمر، أو يطلق استثناءً. | 1، مع سطر واحد في مجرى الأخطاء. |
| ينهي Ctrl+C أو `kill` العملية. | 130 أو 143 على Linux، لا حالة الأمر. |
| العملية تنتهي أصلًا حين تُستدعى `exit`. | حالة ذلك الإنهاء. ولا يعمل أي أمر. |

‏حين ينهي الأمرَ خطأ جسيم في الـ JVM ‏(`Error`)، أو تفشل طرفيتك أثناءه، تبقى خطوات الإنهاء تُنفَّذ، بالحالة 1. أما حين تفشل الطرفية قبل ذلك، لأنها لا تعطي كاتبيها أو جوابي الألوان، فلا تعمل خطوة بدء ولا أمر ولا خطوة إنهاء. وفي كل الأحوال تعرض العملية الفشل وتنتهي بـ 1، حتى حين تظل خيوط من تطبيقك تعمل. ولا تستدعِ `exit` أبدًا من shutdown hook. ويعرض الفشلَ معالج الاستثناءات غير الملتقطة (uncaught exception handler) للخيط الذي استدعى `exit`، وهو يطبعه افتراضيًا.

## المجاري { #streams }

‏يكتب الأمر في المخرج القياسي ومخرج الأخطاء القياسي للعملية. وكاتبا [طرفية النظام](terminal.md#system-terminal) يكتبان في هذين المجريين مباشرة، لا عبر `System.out` و`System.err`، فلا تعيد `System.setOut` توجيههما. اكتب عبر `run.output()` و`run.errors()` فيبقى النص مرتبًا.

‏النص الذي يحوي نهاية سطر، كالذي تكتبه `println`، يُرسل فورًا. والنص الذي لا يحويها، كالذي تكتبه `print`، ينتظر نهاية السطر التالية أو `flush()`. ويُفرَّغ (flush) الكاتبان حين ينتهي التشغيل، وقبل كل سؤال.

## طرفية من صنعك { #own-terminal }

‏الصيغة ذات الوسائط الثلاثة تعمل في [`Terminal`](terminal.md#own-terminal) الذي تعطيه، مثل طرفية فوق مكتبة طرفيات:

=== "Java"
    ```java
    ConsoleMain.exit(kernel, args, terminal);
    ```
=== "Kotlin"
    ```kotlin
    ConsoleMain.exit(kernel, args, terminal)
    ```

‏لا تغلق الـ console الطرفية أبدًا.

## مدخل من صنعك { #own-entry }

‏الكود الذي يجب ألا ينهي العملية يستدعي `handle` مع طرفية، ثم `terminate` في كتلة `finally`:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import org.aristonis.diwan.console.terminal.Terminal;

    List<String> words = Arrays.asList(args);
    int status = 1;
    try {
        status = kernel.handle(words, Terminal.system());
    } finally {
        kernel.terminate(words, status);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val words = args.asList()
    var status = 1
    try {
        status = kernel.handle(words, Terminal.system())
    } finally {
        kernel.terminate(words, status)
    }
    ```

‏مثل هذا المدخل لا يحصل على [الإيقاف النظيف عند Ctrl+C](stopping.md): تنهي الـ JVM العملية كعادتها. وعلى JDK من 22 إلى 24 شغّل الـ JVM بـ `-Djdk.console=java.base`، وإلا لم تسأل طرفية النظام شيئًا.
