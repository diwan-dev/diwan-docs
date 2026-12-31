# البدء

‏تعرّف هذه الصفحة أمرًا واحدًا بمدخلين وتشغّله. لأسطر التثبيت راجع [Diwan Console](index.md#install).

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

‏يجمع الأمر بين `CommandSpec` وجسم. يقرأ الجسم كل قيمة بـ `run.get` ويُرجع حالة الخروج. وتكتب `run.output()` النتيجة، ويوقف `run.fail` الأمر برسالتك:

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
        run.output().println("Done");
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
        run.output().println("Done")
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

## شغّله { #run-it }

‏يحمل `CommandKernel` أوامرك. أعطه مع كلمات سطر الأوامر إلى [`ConsoleMain.exit`](guides/entry-point.md)، فتشغّل الأمر وتخرج بحالته. و`prune` هو الأمر المذكور أعلاه:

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

‏شغّل تطبيقك بالكلمات `users:prune 60 --dry-run`. يعمل الأمر ويطبع:

```text
Done
```

‏الكلمات `help users:prune` تبيّن طريقة استعمال الأمر:

```text
Description:
  Delete old users

Usage:
  users:prune [options] [--] [<days>]

Arguments:
  days  [default: 30]

Options:
      --dry-run
```

## الخطوات التالية { #next-steps }

- [الأوامر](guides/commands.md): قواعد الأسماء والنصوص والجسم.
- [المدخلات](guides/input.md): كل أنواع المدخلات وأنواع القيم.
- [نقطة الدخول](guides/entry-point.md): ما يفعله السطر الواحد في `main`.
- [تشغيل الأوامر](guides/running.md): خطوات البدء والإنهاء، وحالات الخروج، والفشل.
- [الأسئلة](guides/questions.md): اطلب قيمة أثناء تشغيل الأمر.
- [الطرفية](guides/terminal.md): سطور الحالة والجداول.
- [الإيقاف](guides/stopping.md): انتهِ بنظافة عند Ctrl+C.
- [الأوامر المدمجة](guides/built-in-commands.md): `list` و`help` و`version` و`console:check`.
- [الأخطاء](errors.md): ما الذي يطلقه التعريف الخاطئ أو المدخل الخاطئ.
