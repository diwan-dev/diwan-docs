# تشغيل الأوامر

‏يحمل `CommandKernel` أوامر تطبيق واحد ويشغّل أمرًا منها باسمه، من سطر الأوامر أو من الكود. وهو ينفّذ العقد `ConsoleKernel` من [Diwan Contracts](../../contracts/index.md). ابنِ kernel واحدًا عند بدء التطبيق واحتفظ به. ومشاركته بين الخيوط (threads) آمنة.

## ابنِ kernel { #build-a-kernel }

‏يأخذ الباني (builder) اسم تطبيقك وإصداره، ولا يجوز أن يكون أي منهما فارغًا. وتعرضهما شاشتا القائمة والإصدار. `prune` و`clear` أمران، صُنعا كما في [الأوامر](commands.md):

=== "Java"

    ```java
    import org.aristonis.diwan.console.CommandKernel;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune, clear)
            .addAll(billingCommands) // a List<Command> of your own
            .build();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.CommandKernel

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune, clear)
        .addAll(billingCommands) // a List<Command> of your own
        .build()
    ```

‏تحفظ `add` و`addAll` ترتيب التسجيل. وكائن الأمر الواحد المضاف مرتين يُحسب مرة. ولا يتغير kernel بعد `build`، ولو واصلت استعمال الباني. ويأتي kernel أيضًا بـ [أوامر مدمجة](built-in-commands.md).

## شغّل سطر الأوامر { #run-the-command-line }

‏يعطي تطبيق سطر الأوامر الـ kernel وكلمات `main` إلى [`ConsoleMain.exit`](entry-point.md). و`args` هي مصفوفة `main`:

=== "Java"

    ```java
    import org.aristonis.diwan.console.ConsoleMain;

    ConsoleMain.exit(kernel, args);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.ConsoleMain

    ConsoleMain.exit(kernel, args)
    ```

‏تستدعي `ConsoleMain` الدالة `handle` ثم `terminate`. تأخذ `handle` كلمات سطر الأوامر، واسم الأمر أولها. تشغّل ذلك الأمر، وتفرّغ (flush) الكاتبين، وتُرجع حالة الخروج. ولا تغلق أي كاتب. ولها ثلاث صيغ:

| الصيغة | ما يستطيعه التشغيل |
|---|---|
| `handle(words, terminal)` | يكتب الألوان و[يسأل](questions.md)، بقدر ما تسمح [الطرفية](terminal.md). |
| `handle(words, output, errors)` | يكتب نصًا عاديًا في كاتبيك. ولا يسأل أبدًا. |
| `handle(words, output)` | يكتب نصًا عاديًا، النتائج والأخطاء، في كاتب واحد. ولا يسأل أبدًا. |

‏مع [مدخل من صنعك](entry-point.md#own-entry) استدعِ `terminate` في كتلة `finally`. والكاتب الذي تصنعه بـ `new PrintWriter(System.out, true)` يفرّغ عند كل `println`. ودون `true` ينتظر النص حتى ينتهي الأمر، ويضيع عند Ctrl+C.

‏لا يستدعي kernel الدالة `terminate` بنفسه أبدًا. فهي من عمل كود الدخول. ومع مدخل من صنعك يمر `Error` من `handle`، فلا يصل التنفيذ إلى `System.exit`: تبقى `finally` تنفّذ `terminate`، وقد يُبقي خيط ليس daemon البرنامج حيًّا. أغلق مثل هذه الخيوط في خطوة إنهاء. وخطوة البدء الفاشلة لا تُنفَّذ بعدها أي خطوة إنهاء، فلتغلق ما فتحته بنفسها.

## حالة الخروج { #the-exit-status }

| ما يحدث | ما تعطيه `handle` |
|---|---|
| يُرجع الأمر حالة من 0 إلى 255. | تلك الحالة. |
| يُرجع الأمر أي رقم آخر. | 1 |
| تُطلب شاشة المساعدة أو الإصدار. | 0 |
| لا يُعثر على الأمر أو لا يمكن تشغيله، أو يُطلق استثناء. | 1، وسطر واحد في `errors`. |
| يُطلق `Error`. | لا شيء: يمر `Error` إليك. |

‏يمكن لـ [خطاف حول الأمر](#around-command) أن يُرجع حالة أخرى، أو أن يلتقط الاستثناء فلا يبقى له سطر.

‏سطر الفشل هو رسالة خطأ Diwan، وتبدأ برمزه، في سطر واحد. ولأي استثناء آخر يكون اسم صنفه فقط، حتى لا تُكتب أي كلمة مكتوبة أو قيمة.

## استدعِ أمرًا من الكود { #call-from-code }

‏تشغّل `call` أمرًا باسمه أو باسمه البديل تمامًا، مع الكلمات التي بعد الاسم. وتُرجع حالة الأمر:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.io.StringWriter;
    import java.util.Arrays;

    StringWriter text = new StringWriter();
    PrintWriter writer = new PrintWriter(text);
    int status = kernel.call("users:prune", Arrays.asList("60", "--dry-run"), writer);
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import java.io.StringWriter

    val text = StringWriter()
    val writer = PrintWriter(text)
    val status = kernel.call("users:prune", listOf("60", "--dry-run"), writer)
    ```

‏مع كاتب واحد تذهب التحذيرات والأخطاء إلى كاتب النتيجة نفسه. وكاتب ثانٍ يفصل بينهما. يُطلق الفشل إليك في صورة `DiwanException`، ولا يُكتب له سطر. والاستثناء الذي لا يحمل رمز Diwan يصل في صورة `DiwanException` رمزها `diwan.core.UNKNOWN`، والاستثناء الأصلي سببها (cause):

=== "Java"

    ```java
    import java.util.Collections;
    import org.aristonis.diwan.console.exception.DiwanConsoleUnknownCommandException;

    try {
        kernel.call("users:purge", Collections.emptyList(), writer);
    } catch (DiwanConsoleUnknownCommandException e) {
        String name = e.command(); // users:purge
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.exception.DiwanConsoleUnknownCommandException

    try {
        kernel.call("users:purge", emptyList(), writer)
    } catch (e: DiwanConsoleUnknownCommandException) {
        val name = e.command() // users:purge
    }
    ```

‏الاستدعاء عادي: لا يكتب ألوانًا ولا يسأل، ولو أُجري من داخل تشغيل في طرفية. ولا يشارك الأمرَ الذي أجراه حالة [الإيقاف](stopping.md#shared)؛ استعمل `run.call` لذلك.

‏تُقرأ كلمات الاستدعاء كالكلمات المكتوبة، فقيمة مثل `--help` تعرض المساعدة. حين يمكن أن تبدأ كلمة من بياناتك بشرطة، ضع الكلمة `--` قبلها.

‏تُرجع `commandNames` كل اسم تقبله `call`، ومنها الأسماء البديلة، في قائمة لا يمكن تغييرها.

## خطوات البدء والإنهاء { #start-and-end-steps }

‏تضيف `atBootstrap` خطوة تجهّز تطبيقك. وتضيف `atTerminate` خطوة تنفّذها `terminate` بعد تشغيل من سطر الأوامر. وتحدد `onFailure` مستقبِل الأسباب:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .atBootstrap(() -> app.start()) // app and log are your own objects
            .atTerminate((words, status) -> app.flush())
            .onFailure(failure -> log.error("command failed", failure))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .atBootstrap { app.start() } // app and log are your own objects
        .atTerminate { words, status -> app.flush() }
        .onFailure { failure -> log.error("command failed", failure) }
        .build()
    ```

‏خطوة البدء `StartStep` وخطوة الإنهاء `EndStep`. ويجوز لكلتيهما أن تطلق استثناءً مفحوصًا (checked).

‏تُنفَّذ خطوات البدء مرة واحدة لكل kernel، بترتيب إضافتها، قبل أول أمر. ويمكنك تنفيذها مبكرًا بـ `bootstrap`. حين تفشل خطوة بدء يبقى kernel فاشلًا: كل `handle` و`call` و`commandNames` لاحقة تفشل بالطريقة نفسها، ولا تُنفَّذ أي خطوة إنهاء.

‏يجب ألا تستدعي خطوة البدء kernel نفسه. وينتظر المستدعون الآخرون خطوات البدء دون حد زمني، فيجب ألا تنتظر خطوة البدء خيطًا يستدعي kernel: وإلا توقف الاثنان إلى الأبد.

‏تنفّذ `terminate` خطوات الإنهاء مرة واحدة، لتشغيل `handle` في الخيط نفسه. تأخذ كل خطوة الكلمات، ولا يمكنها تغييرها، والحالة. ولا تفعل شيئًا بعد `call` ولا داخل أمر. خطوة الإنهاء الفاشلة يُبلَّغ عنها، وتُنفَّذ التالية. أما `Error` من خطوة إنهاء فيمر فورًا.

## خطافات حول كل أمر { #around-command }

‏يربط الخطاف (hook) شيئًا مدة كل أمر، أو يقرر معنى الفشل، في مكان واحد بدلًا من كل أمر. تأخذ `aroundCommand` على الباني `AroundStep`. وهو يأخذ التشغيل وبقية التشغيل، فيستدعيها بـ `command.run(run)`، ويُرجع حالة الخروج.

‏في المثال خطافان. الأول يطبع حقول الإدخال المرفوض. والثاني يفتح ما يعمل به الأمر، ويثبّته (commit) حين تكون الحالة 0. و`Work` و`Works` نوعان من صنعك: `Work` يرث `AutoCloseable` وله `<T> T call(Callable<T> body) throws Exception` و`commit()`، وتُرجع `Works.open()` كائن `Work`:

=== "Java"

    ```java
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .aroundCommand((run, command) -> {
                try {
                    return command.run(run);
                } catch (DiwanContractsValidationFailedException invalid) {
                    run.styled().error("The input was refused:");
                    for (ValidationError error : invalid.errors().all()) {
                        run.styled().error(error.field() + ": " + error.message());
                    }
                    return 1;
                }
            })
            .aroundCommand((run, command) -> {
                try (Work work = Works.open()) {
                    int status = work.call(() -> command.run(run));
                    if (status == 0) {
                        work.commit();
                    }
                    return status;
                }
            })
            .build();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .aroundCommand { run, command ->
            try {
                command.run(run)
            } catch (invalid: DiwanContractsValidationFailedException) {
                run.styled().error("The input was refused:")
                for (error in invalid.errors().all()) {
                    run.styled().error("${error.field()}: ${error.message()}")
                }
                1
            }
        }
        .aroundCommand { run, command ->
            Works.open().use { work ->
                val status = work.call { command.run(run) }
                if (status == 0) {
                    work.commit()
                }
                status
            }
        }
        .build()
    ```

- ‏الخطاف المضاف أولًا هو الخارجي.
- ‏أبقِ هذا الترتيب. يمر الفشل عبر `work.call` قبل أن يلتقطه خطاف الطباعة. وفي الترتيب الآخر يكون خطاف الطباعة في الداخل ويحوّل الفشل إلى الحالة 1، فلا يراه خطاف يقرر بحسب الاستثناءات.
- ‏تعمل الخطافات مرة واحدة للتشغيل، حول الأمر الخارجي في سطر أوامر أو في [استدعاء من الكود](#call-from-code). ولا تعمل لأمر يستدعيه أمر أو خطاف في الخيط نفسه، ولا لـ `list` و`help` و`version` و`console:check` و`--help` و`--version`، ولا حين لا يعمل أي أمر، كما مع اسم مجهول أو إدخال خاطئ.
- ‏تُقرأ الكلمات، ويُسأل عن الوسائط الناقصة، قبل أول خطاف.
- ‏تعطي `run.command()` الاسم الأساسي للأمر، فيمكن للخطاف أن يعامل أمرًا بطريقة مختلفة، مثل عامل يعمل طوال اليوم.
- ‏يجوز للخطاف أن يترك الأمر دون تشغيل ويُرجع حالة من عنده.
- ‏يجوز للخطاف أن يستدعي الأمر مرة واحدة على الأكثر، في خيطه، مع التشغيل الذي أخذه وقبل أن يعود. وأي استدعاء آخر يفشل بـ `HOOK_MISUSE`، ولا يعمل الأمر.
- ‏الفشل الذي يلتقطه خطاف لا يُطبع، ولا يصل إلى [`onFailure`](#on-failure) ولا إلى مستدعي `kernel.call`. فلا تلتقط إلا ما تبلّغ عنه.
- ‏بعد أن تلتقط `InterruptedException` أعد ضبط علم المقاطعة (interrupt flag) في الخيط.
- ‏كائن خطاف واحد يخدم كل التشغيلات والخيوط، فلا تحفظ حالة تشغيل في حقوله.

‏وللخطاف دور أيضًا في [ما يفعله Ctrl+C](stopping.md#hooks).

## اقرأ أسباب الفشل { #on-failure }

‏يأخذ المستقبِل المحدد بـ `onFailure` استثناء كل تشغيل `handle` فاشل وكل خطوة إنهاء فاشلة، فتستطيع تسجيله مع تتبعه (stack trace). واستدعاء ثانٍ لـ `onFailure` يحل محل الأول.

‏تصل خطوة البدء الفاشلة إلى المستقبِل في صورة `DiwanException`: التي أطلقتها الخطوة، وإلا واحدة رمزها `diwan.core.UNKNOWN` وسببها (cause) الاستثناء الحقيقي. ولا يُسلَّم `Error` إلى المستقبِل أبدًا.

‏ولا يأخذ المستقبِل فشل `call`، فهو يُطلق إليك. والاستثناء الوحيد هو فشل ثانٍ لا مخرج آخر له، مثل كاتب يفشل في التفريغ بعد أن فشل الأمر أصلًا.

‏دون مستقبِل يكون للتشغيل الفاشل من `handle` سطره في `errors`. والفشل الذي لا أثر آخر له، مثل خطوة إنهاء فاشلة، يُسجَّل باسم صنفه عبر `java.util.logging`، تحت المسجِّل (logger) ‏`org.aristonis.diwan.console`. وهو يكتب إلى standard error افتراضيًا.

## الإعدادات { #settings }

‏تقرأ `config` على الباني إعدادات الحزمة الثلاثة: عمق الاستدعاءات، وحد الإيقاف، ومحاولات السؤال. انظر [مفاتيح الإعدادات](../reference/configuration.md). والقيمة الخاطئة تُفشل الإقلاع.

## الأمر الافتراضي { #the-default-command }

‏سطر الأوامر الفارغ يشغّل الأمر الافتراضي، وهو `list`. وتحدد `defaultCommand` غيره:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune, clear)
            .defaultCommand("cache:clear")
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune, clear)
        .defaultCommand("cache:clear")
        .build()
    ```

‏ترفض `build` اسمًا افتراضيًا لا يملكه أي أمر.

## أمران باسم واحد { #two-commands-with-one-name }

‏يمكن لأمرين مختلفين أن يطالبا باسم أو اسم بديل واحد، مثلًا حين تختار مكتبتان تستعملهما الكلمة نفسها. يُبنى kernel مع ذلك. ولا يُرفض عند التشغيل إلا الاسم المتنازع عليه. هنا للأمر `data:load` الاسم البديل `db:seed`، وهو اسم أمر آخر:

```text
diwan.console.CONTESTED_COMMAND: more than one command claims the name db:seed: db:seed, data:load; run console:check for details
```

‏تبقى الأسماء الأخرى للأمرين تعمل. تترك `commandNames` الاسم المتنازع عليه، وتعرض `list` كل أمر باسم ما زال له وحده، وتترك الأمر الذي ليس له اسم كهذا، وهو هنا الأمر المسمى `db:seed`. وأمرك الذي يأخذ اسم أمر مدمج، مثل `list`، يُعد متنازعًا عليه بالطريقة نفسها. يبلّغ [`console:check`](built-in-commands.md#console-check) عن كل اسم متنازع عليه، فشغّله في اختباراتك أو في البناء. ودون الأوامر المدمجة ينتهي السطر قبل `; run console:check`.

‏الأسماء التي تبدأ بـ `console:` للمكتبة. ترفض `build` أمرًا يبدأ اسمه أو اسمه البديل بها.

## الأخطاء { #errors }

| الرمز | متى |
|---|---|
| `UNKNOWN_COMMAND` | لا يملك الاسمَ أي أمر. |
| `CONTESTED_COMMAND` | أمران مختلفان يطالبان بالاسم. |
| `REENTRANT_BOOTSTRAP` | خطوة بدء تستدعي kernel نفسه. |
| `HOOK_MISUSE` | خطاف يستدعي أمره بطريقة غير مسموح بها. |
| `BAD_DEFINITION` | لا تجد `build` أمرًا افتراضيًا صالحًا، أو تجد اسم أمر أو اسمًا بديلًا يبدأ بـ `console:`. |
| `INVALID_CONFIG` | إعداد خارج المدى حين يقلع kernel. |

‏انظر [الأخطاء](../errors.md) و[رموز الأخطاء](../reference/error-codes.md).
