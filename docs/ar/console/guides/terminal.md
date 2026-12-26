# الطرفية (Terminal)

‏`Terminal` هي المكان الذي يقرأ فيه الإنسان ما يكتبه الأمر ويكتب ما يُطلب منه. والتشغيل في طرفية يستطيع كتابة الألوان و[طرح الأسئلة](questions.md). وكل تشغيل آخر، مثل `handle` بكاتبين أو `call`، يكتب نصًا عاديًا ولا ينتظر إنسانًا أبدًا.

‏تستعمل [`ConsoleMain.exit`](entry-point.md) طرفية العملية. ويمكنك أيضًا أن تعطي طرفية إلى `handle`:

=== "Java"
    ```java
    import java.util.Arrays;
    import org.aristonis.diwan.console.terminal.Terminal;

    int status = kernel.handle(Arrays.asList("users:report"), Terminal.system());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val status = kernel.handle(listOf("users:report"), Terminal.system())
    ```

## سطور الحالة { #status-lines }

‏تكتب `run.styled()` سطورًا بلون يبيّن نوعها:

=== "Java"
    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.StyledOutput;

    Command report = Command.of(CommandSpec.of("users:report"), run -> {
        StyledOutput styled = run.styled();
        styled.info("Reading users");
        styled.comment("Locked accounts are left out");
        styled.success("Done");
        styled.warn("2 accounts are locked");
        styled.error("1 account could not be read");
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val report = Command.of(CommandSpec.of("users:report")) { run ->
        val styled = run.styled()
        styled.info("Reading users")
        styled.comment("Locked accounts are left out")
        styled.success("Done")
        styled.warn("2 accounts are locked")
        styled.error("1 account could not be read")
        0
    }
    ```

| الدالة | اللون | الكاتب |
|---|---|---|
| `info` | أخضر | المخرجات |
| `comment` | أصفر | المخرجات |
| `success` | أخضر عريض | المخرجات |
| `warn` | أصفر | الأخطاء |
| `error` | أبيض على أحمر | الأخطاء |

‏التشغيل [الهادئ](output.md#quiet-and-verbose) يُسقط ما يذهب إلى المخرجات، ويُبقي `warn` و`error`.

‏يُطبع النص على أنه بيانات. يُقسَّم عند فواصل سطوره، ويصير الـ tab مسافة واحدة، وتُزال محارف التحكم والمحارف التي تقلب اتجاه النص. فلا تستطيع قيمة من بياناتك أن تحرّك المؤشر أو تضبط لونًا. ولكتابة مثل هذه المحارف استعمل `run.output()` أو `run.errors()`.

‏`error` تطبع فقط. لا تطلق شيئًا، ويستمر الأمر. وفي Kotlin، داخل `with(run.styled())`، يكون استدعاء `error("...")` بنص هو هذه الدالة لا دالة Kotlin المسماة `error`، فلا يطلق شيئًا أيضًا. ومع أي شيء غير `String`، مثل `error(5)`، يكون الاستدعاء هو دالة Kotlin ويطلق استثناءً.

## الجدول { #table }

‏تأخذ `table` العناوين والصفوف، وتكتبها في المخرجات بحدود عادية ودون لون:

=== "Java"
    ```java
    import java.util.Arrays;

    run.styled().table(
            Arrays.asList("Name", "Age"),
            Arrays.asList(Arrays.asList("Ann", 31), Arrays.asList("Bob", null)));
    ```
=== "Kotlin"
    ```kotlin
    run.styled().table(
        listOf("Name", "Age"),
        listOf(listOf("Ann", 31), listOf("Bob", null))
    )
    ```

```text
+------+-----+
| Name | Age |
+------+-----+
| Ann  | 31  |
| Bob  |     |
+------+-----+
```

- ‏تعرض الخلية `toString()` لقيمتها. وقيمة `null` تعطي خلية فارغة.
- ‏الصف الأقصر من الجدول يُملأ بخلايا فارغة. والصف الأطول من العناوين يضيف أعمدة.
- ‏فاصل السطر داخل خلية يجعل صفها أطول. ولا يُلف شيء ولا يُقص.
- ‏عرض كل عمود بعرض أطول خلية فيه، وكل الصفوف محفوظة في الذاكرة. فحدّ من القيم الطويلة ومن كثرة الصفوف قبل استدعاء `table`.
- ‏محارف Han وKana وHangul والأشكال كاملة العرض ومعظم الرسوم تُحسب عمودين.
- ‏دون عناوين يحوي الجدول الصفوف وحدها. ودون أي عنوان أو خلية لا يُكتب شيء.

## متى يظهر اللون { #colour }

‏تقرر طرفية النظام بهذه القواعد، بهذا الترتيب. والمتغير الفارغ يُعد غير مضبوط:

1. ‏`NO_COLOR` مضبوط: لا لون.
2. ‏`FORCE_COLOR` مضبوط: لون.
3. ‏لا توجد طرفية، أو `TERM` قيمته `dumb`: لا لون.
4. ‏لون حين يتحقق أحد هذه: `TERM` مضبوط، أو `WT_SESSION` مضبوط، أو `ANSICON` مضبوط، أو `ConEmuANSI` قيمته `ON`، أو `TERM_PROGRAM` قيمته `vscode`. وإلا فلا لون.

‏لا تستطيع الـ JVM أن تعرف أي المجريين أُعيد توجيهه، فيأخذ الاثنان جوابًا واحدًا. مع `2>err.log` والمخرجات ما زالت على الشاشة يحوي الملف رموز الألوان. اضبط `NO_COLOR` لإبعادها.

## طرفية النظام { #system-terminal }

‏`Terminal.system()` كائن واحد للعملية كلها. يقرأ من console الخاصة بالـ JVM (`System.console()`) ولا يقرأ من `System.in` أبدًا. وحين لا تعطي الـ JVM console، كأن يكون المدخل أو المخرج موصولًا بأنبوب (pipe) أو معاد التوجيه، فلا توجد طرفية: لا يُسأل شيء، ولا يجيب النص المار في الأنبوب عن سؤال. ويكتب بالترميز الذي تبلّغه الـ JVM عن الـ console.

‏على JDK من 22 إلى 24 لا يكون لطرفية النظام طرفية ما لم تكن خاصية النظام `jdk.console` هي `java.base`. و`ConsoleMain` تضبطها. ومع مدخل من صنعك شغّل الـ JVM بـ `-Djdk.console=java.base`.

## طرفية من صنعك { #own-terminal }

‏نفّذ `Terminal` لتعمل فوق مكتبة طرفيات، أو لتغيّر جوابًا واحدًا من طرفية أخرى. وهذه تنزع اللون:

=== "Java"
    ```java
    import java.io.PrintWriter;
    import org.aristonis.diwan.console.terminal.Reply;
    import org.aristonis.diwan.console.terminal.Terminal;

    public final class PlainTerminal implements Terminal {

        private final Terminal base;

        public PlainTerminal(Terminal base) {
            this.base = base;
        }

        @Override
        public PrintWriter output() {
            return base.output();
        }

        @Override
        public PrintWriter errors() {
            return base.errors();
        }

        @Override
        public boolean isColorOutput() {
            return false;
        }

        @Override
        public boolean isColorErrors() {
            return false;
        }

        @Override
        public boolean isInteractive() {
            return base.isInteractive();
        }

        @Override
        public Reply<String> readLine(String prompt) {
            return base.readLine(prompt);
        }

        @Override
        public Reply<char[]> readHidden(String prompt) {
            return base.readHidden(prompt);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.io.PrintWriter
    import org.aristonis.diwan.console.terminal.Reply
    import org.aristonis.diwan.console.terminal.Terminal

    class PlainTerminal(private val base: Terminal) : Terminal {

        override fun output(): PrintWriter = base.output()

        override fun errors(): PrintWriter = base.errors()

        override fun isColorOutput(): Boolean = false

        override fun isColorErrors(): Boolean = false

        override fun isInteractive(): Boolean = base.isInteractive()

        override fun readLine(prompt: String): Reply<String> = base.readLine(prompt)

        override fun readHidden(prompt: String): Reply<CharArray> = base.readHidden(prompt)
    }
    ```

‏تعطي القراءة `Reply`: `Reply.answer(value)`، أو `Reply.end()` حين ينتهي المدخل، أو `Reply.interrupted()` حين يقطع الإنسان القراءة، كما مع Ctrl+C. والمقاطعة تُفشل الأمر وتطلب من هذا التشغيل أن [يتوقف](stopping.md).

‏تعتمد Diwan Console على هذه القواعد:

- ‏يُقرأ الكاتبان وجوابا اللون مرة واحدة، في بداية التشغيل. ولا يكون أي كاتب `null`، ولا ترجع أي قراءة `null`.
- ‏لا تغلق الـ console الطرفية ولا كاتبيها أبدًا.
- ‏ما دام سؤال مفتوحًا تمسك الـ console بقفل (monitor) كائن طرفيتك، فلا يختلط سؤالان. وتظل خيوط أخرى تستدعي الدوال الأخرى وتكتب. فيجب ألا تقفل تلك الدوال كائن الطرفية.
- ‏الطرفية التي تغلّف طرفية أخرى لا تشاركها قفلها. استعمل كائن طرفية واحدًا للشاشة الواحدة.
- ‏النص المعروض (prompt) نص عادي قد يتكون من عدة سطور وقد يحوي بيانات. هرّبه (escape) بما يناسب مكتبتك، ولا تقرأه تنسيقًا ولا ترميزًا (markup) أبدًا.
- ‏الجواب المخفي مصفوفة تمسحها الـ console أو أمرك. وقد تحتفظ مكتبتك بنسخة خاصة بها.
- ‏يجب ألا ترجع `readHidden` إلى قراءة تُظهر النص.

‏الطرفية التي تفشل لا تعطي جوابًا افتراضيًا أبدًا:

| الخلل | النتيجة |
|---|---|
| الطرفية، أو أحد كاتبيها، `null`. | `NullPointerException` قبل خطوات البدء. |
| تطلق `output` أو `errors` أو `isColorOutput` أو `isColorErrors`. | يخرج الاستثناء من `handle` قبل خطوات البدء. |
| تطلق `isInteractive` أو قراءة، أو ترجع قراءة `null`. | يفشل الأمر بالحالة 1 وسطر واحد. |
| `Error` | يمر إلى المستدعي، بعد تفريغ الكاتبين. |
