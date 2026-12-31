# الأوامر

‏الأمر بيانات بسيطة مع جسم. البيانات هي `CommandSpec`: الاسم والوصف ونص المساعدة والأمثلة والأسماء البديلة (aliases) وعلامة الإخفاء والمدخلات. والجسم هو `CommandBody`، أي الكود الذي يُنفَّذ. و`Command.of` يجمع الاثنين.

‏يشغّل [kernel](running.md) الأمر باسمه.

## عرّف أمرًا { #define-a-command }

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Option;
    import org.aristonis.diwan.console.input.Values;

    static final Argument<Integer> DAYS = Argument.value("days", Values.integer(), 30);
    static final Option<Boolean> DRY_RUN = Option.flag("dry-run");

    Command prune = Command.of(
            CommandSpec.of("users:prune").description("Delete old users").input(DAYS, DRY_RUN),
            run -> {
                users.prune(run.get(DAYS), run.get(DRY_RUN)); // users is your own class
                return 0;
            });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Option
    import org.aristonis.diwan.console.input.Values

    val DAYS = Argument.value("days", Values.integer(), 30)
    val DRY_RUN = Option.flag("dry-run")

    val prune = Command.of(
        CommandSpec.of("users:prune").description("Delete old users").input(DAYS, DRY_RUN)
    ) { run ->
        users.prune(run.get(DAYS), run.get(DRY_RUN)) // users is your own class
        0
    }
    ```

‏يُرجع `prune.spec()` الكائن `CommandSpec`. لا يتغير الأمر ولا مواصفاته ولا مدخلاته بعد صنعها.

## النصوص والأسماء البديلة وعلامة الإخفاء { #texts-aliases-and-the-hidden-mark }

‏كل دالة من دوال `CommandSpec` تُرجع مواصفة جديدة، وتبقى التي استدعيتها عليها كما كانت:

=== "Java"

    ```java
    CommandSpec spec = CommandSpec.of("users:prune")
            .description("Delete old users")
            .help("Deletes the users that did not sign in for the given number of days.")
            .example("users:prune 60 --dry-run")
            .alias("prune")
            .hidden()
            .input(DAYS, DRY_RUN);
    ```

=== "Kotlin"

    ```kotlin
    val spec = CommandSpec.of("users:prune")
        .description("Delete old users")
        .help("Deletes the users that did not sign in for the given number of days.")
        .example("users:prune 60 --dry-run")
        .alias("prune")
        .hidden()
        .input(DAYS, DRY_RUN)
    ```

| الدالة | تضيف | تُقرأ بـ |
|---|---|---|
| `description` | نصًا قصيرًا عن الأمر. | `description()` |
| `help` | نصًا أطول. | `help()` |
| `example` | مثال استعمال واحدًا. استدعها مرة أخرى للمزيد. | `examples()` |
| `alias` | اسمًا آخر للأمر. استدعها مرة أخرى للمزيد. | `aliases()` |
| `hidden` | علامة لأمر لا يعرضه [`list`](built-in-commands.md#list). وهو يعمل مع ذلك. | `isHidden()` |
| `input` | مدخلًا أو أكثر، بالترتيب. | `inputs()` |

‏النص الذي لا تعطيه يكون فارغًا. والقوائم لا يمكن تغييرها. وتعرض [شاشة المساعدة](built-in-commands.md#help) هذه النصوص.

## الجسم وحالة الخروج { #the-body-and-the-exit-status }

‏يأخذ الجسم `CommandRun` ويُرجع `int`، وهو حالة الخروج. ويجوز أن يطلق استثناءً من النوع checked. تُحفظ الحالة من 0 إلى 255، وأي رقم آخر يُحسب 1.

‏يعطي `CommandRun` الخاص بتشغيل واحد:

| الدالة | تعطي |
|---|---|
| `get(input)` | قيمة مدخل من مدخلات هذا الأمر. انظر [المدخلات](input.md). |
| `command()` | الاسم الأساسي للأمر، ولو كُتب اسم بديل. |
| `tokens()` | كل الكلمات بعد اسم الأمر، دون تغيير، في قائمة لا يمكن تغييرها. |
| `fail(message)` | توقف الأمر. |
| `output()`، `errors()` | كاتبا التشغيل. انظر [المخرجات والاستدعاءات](output.md). |
| `shows(level)` | هل يعرض التشغيل ما يخص مستوى. |
| `call(name, words...)`، `callSilently(name, words...)` | تشغّل أمرًا آخر. |

## أوقف الأمر برسالة { #stop-with-a-message }

‏توقف `run.fail` الأمر وتطلق `DiwanConsoleCommandFailedException` (`diwan.console.COMMAND_FAILED`). تُستعمل الرسالة كما كتبتها، ولا تُعامل أبدًا كصيغة تنسيق (format):

=== "Java"

    ```java
    Command strictPrune = Command.of(spec, run -> {
        int days = run.get(DAYS);
        if (days < 1) {
            throw run.fail("days must be at least 1");
        }
        users.prune(days, run.get(DRY_RUN));
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    val strictPrune = Command.of(spec) { run ->
        val days = run.get(DAYS)
        if (days < 1) {
            throw run.fail("days must be at least 1")
        }
        users.prune(days, run.get(DRY_RUN))
        0
    }
    ```

‏تطلق `fail` الاستثناء بنفسها، فـ `run.fail("...")` دون `throw` يوقف الأمر أيضًا. وكتابة `throw` تبيّن للمترجم وللقارئ أن الجسم ينتهي هنا.

## أمر واحد وتشغيلات كثيرة { #one-command-many-runs }

‏يمكن لأمر واحد أن يخدم تشغيلات كثيرة، ولو في الوقت نفسه. لكل تشغيل قيمه. لا تحفظ حالة تشغيل في حقل ولا في متغير يلتقطه الجسم، لأن تشغيلًا آخر سيراها. احفظها في متغيرات محلية داخل الجسم.

## الأسماء { #names }

‏يتكون اسم الأمر من حروف وأرقام ASCII، بينها نقاط أو شرطات أو شرطات سفلية مفردة. وفيه نقطتان رأسيتان (colon) واحدة على الأكثر، تفصل المجموعة عن الفعل، كما في `users:prune`. المجموعة اختيارية: `migrate` اسم. وتُرفض النقطتان الرأسيتان مرتين. حالة الحرف معتبرة: `migrate` و`Migrate` اسمان مختلفان. لا يُقص شيء من النص. ويتبع الاسم البديل الشكل نفسه، ويجب أن يختلف عن الاسم وعن الأسماء البديلة الأخرى.

‏نصيحة لا قاعدة: يمكن لحزمة يثبّتها غيرك أن تضع groupId في أول الاسم، كما في `org.acme:install`. وهي إحدى طرق تجنب التعارض.

‏الأسماء والأسماء البديلة التي تبدأ بـ `console:` للمكتبة. ترفضها `build()`، ولو كانت الأوامر المدمجة موقوفة، بـ `diwan.console.BAD_DEFINITION` وبالسبب `RESERVED_NAME`.

## الأخطاء { #errors }

‏الاسم الخاطئ أو مجموعة المدخلات الخاطئة تطلق `DiwanConsoleBadDefinitionException` لحظة صنع الأمر أو المدخل. وفي حقل static، أو في `val` على مستوى الملف في Kotlin، يصل هذا الخطأ سببًا (cause) داخل `ExceptionInInitializerError`، وكل استعمال لاحق لتلك الفئة يعطي `NoClassDefFoundError`. و`run.fail` تطلق `DiwanConsoleCommandFailedException`. انظر [الأخطاء](../errors.md) و[رموز الأخطاء](../reference/error-codes.md).
