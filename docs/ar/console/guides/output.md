# المخرجات والاستدعاءات

‏يكتب الأمر أثناء تشغيله عبر `CommandRun` الخاص به. وتختار كلمات التشغيل مقدار ما يعرضه، ويمكن للأمر أن يستدعي أمرًا آخر.

## المخرجات والأخطاء { #output-and-errors }

‏`run.output()` هو كاتب نتيجة الأمر. و`run.errors()` هو كاتب التحذيرات والأخطاء. وكلاهما الكاتب الذي أعطاه المستدعي، فاكتب فيهما لا في `System.out` ولا `System.err`. ولا تغلقهما أبدًا. وقد ينتظر النص في الكاتب حتى يُفرَّغ (flush). وفي [طرفية النظام](terminal.md#system-terminal) ترسل `println` السطر فورًا، وتنتظر `print` نهاية سطر أو `flush()`. ولكاتب من صنعك انظر [تشغيل الأوامر](running.md#run-the-command-line). وللألوان والجداول انظر [الطرفية](terminal.md):

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.Verbosity;

    Command report = Command.of(CommandSpec.of("users:report"), run -> {
        run.output().println("Removed 3");
        run.errors().println("2 accounts are locked");
        if (run.shows(Verbosity.VERBOSE)) {
            run.output().println("Last removed id: 7");
        }
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.Verbosity

    val report = Command.of(CommandSpec.of("users:report")) { run ->
        run.output().println("Removed 3")
        run.errors().println("2 accounts are locked")
        if (run.shows(Verbosity.VERBOSE)) {
            run.output().println("Last removed id: 7")
        }
        0
    }
    ```

## الهادئ والمفصّل { #quiet-and-verbose }

‏تختار هذه الكلمات مستوى التشغيل. توضع بعد اسم الأمر وقبل `--`، ولا تُقرأ مدخلاتٍ للأمر:

| الكلمة | المستوى |
|---|---|
| `-q`، `--quiet` | `QUIET` |
| لا شيء | `NORMAL` |
| `-v`، `--verbose` | `VERBOSE` |
| `-vv` | `VERY_VERBOSE` |
| `-vvv` | `DEBUG` |

‏التشغيل الهادئ لا يطرح أي [سؤال](questions.md#nobody). والكلمتان `-n` و`--no-interaction` ليستا مستوى: تمنعان التشغيل من السؤال.

‏حين تُكتب أكثر من كلمة يغلب الهادئ، وبين كلمات التفصيل يغلب أعلاها.

‏تكون `run.shows(level)` صحيحة حين يكون مستوى التشغيل هو ذلك المستوى أو مستوى يعرض أكثر منه. في التشغيل الهادئ يُسقط ما تكتبه في `run.output()`، فلا تفحص المستوى للنتائج. وتبقى `run.errors()` تُكتب. و`Verbosity` في الحزمة `org.aristonis.diwan.console`. وقد تضيف الإصدارات اللاحقة مستويات، فيحتاج `switch` عليها إلى فرع default.

## استدعِ أمرًا آخر { #call-another-command }

‏تشغّل `run.call` أمرًا آخر وتُرجع حالته. يأخذ الأمر المستدعى كاتبي التشغيل ومستواه. ويشارك أيضًا اللون والسؤال و[الإيقاف](stopping.md#shared). وتُسقط `run.callSilently` كل ما يكتبه الأمر المستدعى، ومنه الأخطاء. وذلك الأمر لا يسأل أبدًا، ويظل يشارك الإيقاف:

=== "Java"

    ```java
    Command cleanup = Command.of(CommandSpec.of("app:cleanup"), run -> {
        int status = run.call("users:prune", "60");
        if (status == 0) {
            run.callSilently("cache:clear");
        }
        return status;
    });
    ```

=== "Kotlin"

    ```kotlin
    val cleanup = Command.of(CommandSpec.of("app:cleanup")) { run ->
        val status = run.call("users:prune", "60")
        if (status == 0) {
            run.callSilently("cache:clear")
        }
        status
    }
    ```

‏الاسم الذي تعطيه لـ `run.call` و`run.callSilently` نص ثابت من المطوّر، وليس مدخلًا مكتوبًا أبدًا، لأن الاسم المجهول يُكتب في الخطأ. وتُقرأ كلمات المساعدة والإصدار والمستوى من كلمات الاستدعاء أيضًا، فضع `--` قبل قيمة جاءت من مدخل.

‏الحالة غير 0 تُرجع ولا تُطلق. والأمر الذي لا يمكن تشغيله أو يفشل يطلق `DiwanException`. وحين لا تلتقطها يفشل الأمر الخارجي بها.

‏يمكن أن تحوي كلمات الاستدعاء كلمة مستوى، وتسري على الأمر المستدعى وحده. والاستدعاء من تشغيل هادئ يبقى هادئًا، أيًّا كانت كلماته.

## حد الاستدعاءات المتداخلة { #the-limit-of-nested-calls }

‏الأمر الأول هو المستوى 1. يسمح kernel بتشغيل 16 مستوى، ويُرفض استدعاء المستوى 17 بـ `diwan.console.CALL_TOO_DEEP`. اضبط [`console.max_call_depth`](../reference/configuration.md) لتغيير الحد. وتُرجعه `maxCallDepth()` الخاصة بـ kernel.

‏المستوى تابع للخيط. والاستدعاء الذي يجريه أمر من خيط آخر يبدأ من المستوى 1 من جديد.

## الأخطاء { #errors }

| الرمز | متى |
|---|---|
| `CALL_TOO_DEEP` | استدعاء متداخل أعمق من الحد. |
| `UNKNOWN_COMMAND`، `CONTESTED_COMMAND` | لا يمكن تشغيل الاسم المستدعى. |

‏انظر [رموز الأخطاء](../reference/error-codes.md).
