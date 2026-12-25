# البدء

‏تعرّف هذه الصفحة أمرًا واحدًا بمدخلين. لأسطر التثبيت راجع [Diwan Console](index.md#install).

‏تعرّف هذه النسخة الأوامر وتقرأ مدخلاتها. أما تشغيلها من الطرفية فيأتي مع جزء لاحق من الإصدار 0.1.0.

## صرّح بالمدخلات { #declare-the-inputs }

‏يُقرأ الوسيط (argument) بحسب موضعه بين الكلمات، ويُقرأ الخيار (option) باسمه. هنا `days` وسيط قيمته الافتراضية 30، و`dry-run` علَم (flag):

=== "Java"

    ```java
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Option;
    import org.aristonis.diwan.console.input.Values;

    Argument<Integer> days = Argument.value("days", Values.integer(), 30);
    Option<Boolean> dryRun = Option.flag("dry-run");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Option
    import org.aristonis.diwan.console.input.Values

    val days = Argument.value("days", Values.integer(), 30)
    val dryRun = Option.flag("dry-run")
    ```

## عرّف الأمر { #define-the-command }

‏يجمع الأمر بين `CommandSpec` وجسم. يقرأ الجسم كل قيمة بـ `run.get` ويُرجع حالة الخروج. و`run.fail` يوقف الأمر برسالتك:

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;

    CommandSpec spec = CommandSpec.of("users:prune")
            .description("Delete old users")
            .input(days, dryRun);

    Command prune = Command.of(spec, run -> {
        if (run.get(days) < 1) {
            throw run.fail("days must be at least 1");
        }
        users.prune(run.get(days), run.get(dryRun)); // users is your own class
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val spec = CommandSpec.of("users:prune")
        .description("Delete old users")
        .input(days, dryRun)

    val prune = Command.of(spec) { run ->
        if (run.get(days) < 1) {
            throw run.fail("days must be at least 1")
        }
        users.prune(run.get(days), run.get(dryRun)) // users is your own class
        0
    }
    ```

## اقرأ التعريف { #read-the-definition }

‏كل شيء عدا الجسم يمكن قراءته دون تشغيل الأمر:

=== "Java"

    ```java
    String name = prune.spec().name();               // users:prune
    String text = prune.spec().description();        // Delete old users
    int inputCount = prune.spec().inputs().size();   // 2
    ```

=== "Kotlin"

    ```kotlin
    val name = prune.spec().name()               // users:prune
    val text = prune.spec().description()        // Delete old users
    val inputCount = prune.spec().inputs().size  // 2
    ```

## الخطوات التالية { #next-steps }

- [الأوامر](guides/commands.md): قواعد الأسماء والنصوص والجسم.
- [المدخلات](guides/input.md): كل أنواع المدخلات وأنواع القيم.
- [الأخطاء](errors.md): ما الذي يطلقه التعريف الخاطئ أو المدخل الخاطئ.
