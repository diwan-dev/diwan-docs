# Console

‏`ConsoleKernel` هو عقد المدخل الذي يشغّل أوامر مسمّاة لتطبيق واحد. تستدعيه مكتبة Diwan أو كودك لتشغيل أمر باسمه، إما من الكود بـ `call` وإما من سطر الأوامر بـ `handle`. تطبّق النواة (kernel) مرة واحدة لتطبيقك، فيرى كل مستدعٍ القواعد نفسها للأسماء والوسائط والإخراج ورمز الخروج والأخطاء.

‏النوع في الحزمة `org.aristonis.diwan.contracts.console`. تصف هذه الصفحة العقد فقط. لا يحمل jar العقود نواة ولا نوع أمر ولا اعتمادًا خاصًا به لهذا الغرض.

‏العقد لا يسمّي منصة. النوع نفسه يخدم مدخل طرفية أو عامل طابور أو خادمًا أو تطبيق Android. رمز الخروج (exit status) يخص نقطة الدخول، لا النواة أبدًا.

## الأعضاء { #the-members }

| العضو | ما يفعله |
|---|---|
| `void bootstrap()` | يجهّز التطبيق ويسجّل الأوامر. يعمل مرة واحدة لكل نواة. |
| `int handle(List<String> arguments, PrintWriter output, PrintWriter errors)` | يشغّل الأمر الذي يسمّيه الرمز الأول ويعيد رمز خروجه. يبدأ وحدة عمل واحدة. |
| `int handle(List<String> arguments, PrintWriter output)` | دالة افتراضية (default): `handle` مع `output` كاتبًا للاثنين. |
| `int call(String command, List<String> arguments, PrintWriter output, PrintWriter errors)` | يشغّل الأمر المسمّى من الكود ويعيد رمز خروجه. |
| `int call(String command, List<String> arguments, PrintWriter output)` | دالة افتراضية (default): `call` مع `output` كاتبًا للاثنين. |
| `List<String> commandNames()` | يسرد كل اسم تقبله `call`، مع الأسماء البديلة (aliases)، بترتيب `String.compareTo`. |
| `void terminate(List<String> arguments, int status)` | ينهي وحدة العمل التي بدأها تشغيل `handle`. |
| `int DEFAULT_MAX_CALL_DEPTH` | الحد الافتراضي للاستدعاءات المتداخلة: 16. |
| `int maxCallDepth()` | حد التداخل الذي تستعمله هذه النواة فعلًا. دالة افتراضية (default) تعيد `DEFAULT_MAX_CALL_DEPTH`، وقبل التهيئة أيضًا، ما لم يقرأ المطبّق مفتاحه عند بنائها. |

‏تطبّق أنت الصيغتين اللتين تأخذان `errors`. المطبّق الذي يعيد تعريف صيغة الكاتب الواحد يُبقي على نتيجة دالتها الافتراضية.

‏اقرأ `maxCallDepth()`، لا الثابت، لمعرفة الحد المعمول به. الثابت قيمة وقت التصريف تُنسخ إلى ملفات class عند مستدعيها، فتغييره تغيير كاسر.

## القواعد { #the-rules }

‏كل مطبّق يتبع هذه القواعد.

‏**البحث.** يجب أن يساوي الاسم اسمًا مسجّلًا أو اسمًا بديلًا تمامًا. المطابقة حساسة لحالة الأحرف، ولا يُقصّ الاسم، ولا يُختصر، ولا يُصرَّف نمطًا أبدًا. البادئة أو حالة أحرف أخرى أمر غير معروف.

‏**الرموز.** الوسائط هي رموز (tokens) قائمة `List<String>`. الرمز الأول في `handle` هو اسم الأمر. اسم `call` معامل مستقل، وقائمتها تحمل الرموز التي بعد الاسم فقط. لا وسائط تعني `List.of()`. القائمة الفارغة في `handle` تشغّل الأمر الافتراضي الموثّق في مطبّقك، وقواعد الرمز تبقى سارية.

‏**النسخ.** تُنسخ القائمة مرة واحدة عند الدخول. لا ترى النواة تغييرات المستدعي اللاحقة، ولا تحتفظ بمرجع إلى القائمة.

‏**القيم الفارغة.** أمر أو قائمة أو عنصر أو كاتب `null` يرمي `NullPointerException` قبل التهيئة (bootstrap) وقبل أن تبدأ أي وحدة.

‏**الكاتبان.** للتشغيل كاتبان، كلاهما للمستدعي: `output` لنتيجة الأمر و`errors` للتحذيرات والأخطاء. يستلم الأمر الاثنين، ولا تكتب النواة نص التشغيل في أي مكان آخر. لا تحتفظ النواة بحالة آخر إخراج، وليس لها دالة `output()`. تفرّغ الكاتبين (flush) قبل أن تعود، عند النجاح وعند الفشل وعند انتشار `Error` أيضًا. لا تغلق أيًّا منهما ولا تخزّنه. فشل الكتابة على أي منهما لا يغيّر الرمز: `PrintWriter.checkError` لا تُقرأ لهذا. يجوز أن يكون المعاملان الكاتب نفسه، فيحتفظ نصه عندئذ بترتيب كتابته. لا يُضمن ترتيب بين كاتبين مختلفين. صيغتا الكاتب الواحد من `handle` و`call` تمرران كاتبهما للاثنين. ليس لـ `terminate` كاتب. الوحدة لا تغيّر أي `Locale` افتراضي ولا `user.timezone` ولا خاصية نظام، ولا الإخراج القياسي ولا إخراج الأخطاء القياسي.

‏**الرمز.** رمز الخروج من 0 إلى 255، و0 يعني النجاح فقط. الإخفاق الذي تبلّغ عنه النواة هو 1. العملية الأم على POSIX ترى 8 بتات فقط، وفي Windows رمز بـ 32 بتًا يجب تجنّب 259 فيه، فرمز أمر خارج 0 إلى 255 يُبلَّغ عنه 1. لا يُقصّ إلى الحد ولا يُقنَّع، فـ 256 ليس 0. هذا يسري في `handle` وفي `call`. تستلم `terminate` الرمز الذي تعيده `handle`.

‏**سياسة Throwable.**

| الدالة | `DiwanException` | `Exception` أخرى | `Error` |
|---|---|---|---|
| `handle` | الرمز 1، لا يُرمى | الرمز 1، لا يُرمى | ينتشر |
| `call` | يمرّ دون تغيير | يُغلَّف في `DiwanException` برمز `DiwanCoreErrorCode.UNKNOWN` | ينتشر |

‏يحمل الغلاف مفتاح السياق `causeType` باسم صنف السبب فقط، ويحتفظ بالسبب، ولا قيمة في رسالته. هذا يسري على إخفاق الأمر وعلى إخفاق التهيئة. إذا كانت `Exception` هي `InterruptedException`، تعيد النواة رفع علم المقاطعة للخيط الحالي قبل أن تبلّغ: الرمز 1 في `handle`، و`DiwanException` المغلِّفة في `call`.

‏**أمر غير معروف.** `call` ترمي `DiwanException` من النوع `ErrorKind.USAGE` بلا سبب أجنبي. `handle` تعيد الرمز 1 ولا ترمي. العقد لا يسمّي رمزًا لهذه الحالة: الحزمة التي تطبّق النواة تملك الرمز وصياغة الرسالة. المستدعي الذي يحتاج الحالة بالضبط يطابق `ErrorCode.code()`.

‏**الإخفاق لا يكون صامتًا.** كل `Exception` تحوّلها `handle` إلى الرمز 1 يُبلَّغ عنها إلى `errors` سطرًا واحدًا خاليًا من الوسائط التي بعد كلمة الأمر، ولا تُكتب أبدًا إلى `output`. السطر هو رسالة `DiwanException`، أو اسم الصنف فقط لأي `Exception` أخرى. كل فاصل أسطر في الرسالة (`\r\n` أو `\r` أو `\n`) يُكتب مسافة واحدة. الرمز ليس الأثر الوحيد أبدًا. أما `call` فتبلّغ عن الإخفاق برميه، فلا تكتب النواة له أي سطر.

‏**الخصوصية.** لا يحمل أي نص خطأ ولا أي نص تكتبه النواة وسيطًا بعد كلمة الأمر. كيف يُرمَّز الأمر غير المعروف وكيف تُصاغ رسالته يخص الحزمة المطبِّقة. لا رسالة تحمل قيمًا. رسالة الاستثناء الأجنبي لا تُنسخ أبدًا، يُنسخ اسم صنفه فقط في `causeType`. السبب المحفوظ على المستدعي أن يسجّله، والنواة لا تكتبه أبدًا.

‏**التهيئة (Bootstrap).** الخطوة كلها تعمل مرة واحدة لكل نواة. الاستدعاء الثاني بعد النجاح لا يفعل شيئًا. المستدعي الثاني الذي يصل والأول لم يُنهِ عمله ينتظر ولا يعود إلا بعد أن ينتهي الأول، فلا يرى أي مستدعٍ نواة نصف جاهزة. التهيئة الفاشلة نهائية لكائن النواة هذا: كل استدعاء لاحق يرمي من جديد (و`handle` تعيد 1 من جديد)، ولا تُجرى محاولة جديدة. لإعادة المحاولة أنشئ نواة جديدة. `handle` و`call` و`commandNames` تشغّل التهيئة بنفسها، فالاستدعاء الصريح اختياري. أما `terminate` فلا. إذا فشلت التهيئة يُفرَج عن كل مستدعٍ منتظر بالإخفاق نفسه. استدعاء `bootstrap` أو `handle` أو `call` أو `commandNames` من الخيط الذي يشغّل التهيئة يرمي فورًا `DiwanException` من النوع `USAGE` (و`handle` تعيد 1) ولا ينتظر نفسه أبدًا.

‏**التداخل وحد العمق.** `handle` و`call` وحدة واحدة لكل منهما. الاستدعاء من داخل أمر يعمل على الخيط نفسه متداخل. يبقى في الوحدة الخارجية، بلا تهيئة ثانية ولا `terminate` ثانية، ويكتب إلى الكاتبين المعطيين له. `handle` من داخل أمر تُعدّ استدعاءً متداخلًا. `handle` أو `call` في أعلى المستوى هو المستوى 1، فحد n يسمح بتشغيل n مستويات ويرمي المستوى n+1. يُعدّ العمق لكل خيط ويُستعاد بعد كل استدعاء، حتى الفاشل. الوحدة وعمقها تخصّ الخيط الذي بدأها. العمل المسلَّم إلى خيط آخر ليس متداخلًا: الاستدعاء هناك استدعاء جديد في أعلى المستوى. الاستدعاء الذي يتجاوز الحد يرمي `DiwanException` من النوع `USAGE` تسمّي رسالته الحد الفعلي، لا الثابت.

‏يجوز للمطبّق أن يقرأ حده من مفتاح في إعداداته عبر `ConfigSource`. الحزمة المطبِّقة توثّق هذا المفتاح، وهل تقرؤه عند الإنشاء أم عند التهيئة. هذا العقد لا يوثّق مفتاحًا. القيمة 1 على الأقل. قيمة أقل من 1 أو ليست عددًا تُفشل التهيئة بـ `DiwanException` من النوع `CONFIG`، بلا رجوع إلى الافتراضي ولا نص وسائط في الرسالة.

‏**الإنهاء (Terminate).** `terminate` تنهي وحدة واحدة. ليست إغلاقًا للتطبيق، والقتل القسري لا يشغّلها أبدًا. يستدعيها كود المدخل في كتلة `finally` بعد `handle`، بالرمز الذي أعادته `handle`، أو 1 إذا خرج `Error` من `handle`. بعد ذلك يخرج كود المدخل بالرمز، أو، إذا خرج `Error` من `handle`، يترك الـ `Error` يكمل انتشاره بعد `terminate`. `handle` لا تستدعيها، ولا تتبع `call` أي `terminate`. تعمل على الخيط الذي استدعى `handle`. لا تعتمد وحدة عليها لحفظ حالة دائمة. لا تفعل شيئًا إذا لم تعمل وحدة، فـ `terminate(null, status)` بعد `handle` رفضت مدخلها لا تخفي `NullPointerException` أبدًا. لا تشغّل التهيئة. أي `Exception` داخلها تبقى داخلها: خطوات الإنهاء الباقية تعمل، والمطبّق يبلّغ عنها ولا يتجاهلها بصمت. أما `Error` فتنتشر.

‏**أمان الخيوط.** المطبّقات آمنة للخيوط. يجوز لعدة خيوط استدعاء `handle` و`call` و`commandNames` على نواة واحدة معًا. نصوص الاستدعاءات المتزامنة التي أُعطيت كُتّابًا مختلفين لا تختلط أبدًا. الكاتب الذي تشاركه بين استدعاءات متزامنة يستلم نصوصها متداخلة.

‏**لا حالة عامة.** لا بيانات لكل استدعاء، مثل آخر إخراج أو وقت البدء أو كائن يُبنى متأخرًا، تعيش في حقل. تعيش النواة بعمر التطبيق، وتخدم نواة واحدة وحدات واحدة بعد أخرى أو معًا.

## شغّل أمرًا من الكود { #run-a-command-from-code }

‏`call` للكود الذي يشغّل أمرًا باسمه. الرموز لا تشمل الاسم. المثال يلتقط `DiwanException` الخاصة بأمر غير معروف ويقرأ نوعها:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.io.StringWriter;
    import java.util.List;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    final class Reports {

        static String run(ConsoleKernel kernel) {
            StringWriter text = new StringWriter();
            PrintWriter output = new PrintWriter(text);
            try {
                int status = kernel.call("report", List.of("2026"), output);
                return status + ": " + text;
            } catch (DiwanException e) {
                if (e.errorCode().kind() == ErrorKind.USAGE) {
                    return "unknown command or nesting too deep";
                }
                throw e;
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import java.io.StringWriter
    import org.aristonis.diwan.contracts.console.ConsoleKernel
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorKind

    class Reports {

        fun run(kernel: ConsoleKernel): String {
            val text = StringWriter()
            val output = PrintWriter(text)
            try {
                val status = kernel.call("report", listOf("2026"), output)
                return "$status: $text"
            } catch (e: DiwanException) {
                if (e.errorCode().kind() == ErrorKind.USAGE) {
                    return "unknown command or nesting too deep"
                }
                throw e
            }
        }
    }
    ```

‏`call` أعلاه تأخذ كاتبًا واحدًا، فتقع تحذيرات الأمر في النص نفسه مع نتيجته. مرّر كاتبًا ثانيًا لفصلهما.

## شغّل من سطر الأوامر { #run-from-the-command-line }

‏تستدعي نقطة الدخول `handle` بكل الرموز، وتستدعي `terminate` في كتلة `finally`، وتخرج بالرمز. تبدأ بالرمز 1، فـ `Error` الخارج من `handle` يعطي `terminate` الرمز 1 أيضًا، ثم يكمل الـ `Error` انتشاره بعد `terminate`. تعطي نقطة الدخول `handle` كاتبًا على `System.out` وآخر على `System.err`. ولا تغلقهما أبدًا، لأن النواة فرّغتهما أصلًا:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.List;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;

    final class Main {

        static void run(ConsoleKernel kernel, String[] args) {
            PrintWriter output = new PrintWriter(System.out);
            PrintWriter errors = new PrintWriter(System.err);
            List<String> arguments = List.of(args);
            int status = 1;
            try {
                status = kernel.handle(arguments, output, errors);
            } finally {
                kernel.terminate(arguments, status);
            }
            System.exit(status);
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import kotlin.system.exitProcess
    import org.aristonis.diwan.contracts.console.ConsoleKernel

    object Main {

        fun run(kernel: ConsoleKernel, args: Array<String>) {
            val output = PrintWriter(System.out)
            val errors = PrintWriter(System.err)
            val arguments = args.toList()
            var status = 1
            try {
                status = kernel.handle(arguments, output, errors)
            } finally {
                kernel.terminate(arguments, status)
            }
            exitProcess(status)
        }
    }
    ```

## أبقِ الإخراج نظيفًا { #keep-the-output-clean }

‏السكربت الذي يشغّل المدخل أعلاه يستطيع أن يقرأ نتيجة الأمر من الإخراج القياسي، لأن سطر الفشل من `handle` والتحذيرات تذهب إلى إخراج الأخطاء القياسي:

```sh
if ! java -jar app.jar report 2026 > report.txt 2> report.log; then
    cat report.log >&2
    exit 1
fi
```

‏لا يحمل `report.txt` إلا ما كتبه الأمر إلى `output`. تكفي صيغة الكاتب الواحد حين يأخذ قارئ واحد النص كله، مثل شخص أو اختبار يلتقط كل شيء.

## طبّقه { #implement-it }

‏المثال التالي نواة صغيرة تتبع القواعد أعلاه. أوامرها lambdas في map، وأمرها الافتراضي `list`، وليس فيها عمل تهيئة ولا خطوات إنهاء. تملك رمزين من النوع `USAGE`، واحدًا لأمر غير معروف وواحدًا لتداخل أعمق من اللازم. المطبّق الحقيقي يضيف أوامره وإعداداته وخطوات إنهائه:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.List;
    import java.util.Map;
    import java.util.Objects;
    import java.util.Set;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;
    import org.aristonis.diwan.contracts.error.DiwanCoreErrorCode;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorCode;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    enum AppErrorCode implements ErrorCode {
        UNKNOWN_COMMAND,
        TOO_DEEP;

        @Override
        public String namespace() {
            return "app";
        }

        @Override
        public String caseName() {
            return name();
        }

        @Override
        public ErrorKind kind() {
            return ErrorKind.USAGE;
        }

        @Override
        public Set<String> contextKeys() {
            return Set.of();
        }
    }

    final class AppException extends DiwanException {

        AppException(ErrorCode code, String message, Map<String, Object> context) {
            super(code, message, context);
        }

        AppException(ErrorCode code, String message, Map<String, Object> context, Throwable cause) {
            super(code, message, context, cause);
        }
    }

    final class AppKernel implements ConsoleKernel {

        interface Command {
            int run(List<String> arguments, PrintWriter output, PrintWriter errors) throws Exception;
        }

        private static final int MAX_STATUS = 255;
        private static final String DEFAULT_COMMAND = "list";

        private final Map<String, Command> commands;
        private final ThreadLocal<Integer> depth = ThreadLocal.withInitial(() -> 0);

        AppKernel(Map<String, Command> commands) {
            this.commands = Map.copyOf(commands);
        }

        @Override
        public void bootstrap() {
        }

        @Override
        public int handle(List<String> arguments, PrintWriter output, PrintWriter errors) {
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            Objects.requireNonNull(errors, "errors");
            String name = tokens.isEmpty() ? DEFAULT_COMMAND : tokens.get(0);
            List<String> rest = tokens.isEmpty() ? tokens : tokens.subList(1, tokens.size());
            try {
                return call(name, rest, output, errors);
            } catch (DiwanException e) {
                errors.println(e.getMessage().replaceAll("\\r\\n|\\r|\\n", " "));
                return 1;
            } finally {
                output.flush();
                errors.flush();
            }
        }

        @Override
        public int call(
                String command, List<String> arguments, PrintWriter output, PrintWriter errors) {
            Objects.requireNonNull(command, "command");
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            Objects.requireNonNull(errors, "errors");
            int level = depth.get();
            try {
                if (level >= maxCallDepth()) {
                    throw new AppException(
                            AppErrorCode.TOO_DEEP,
                            "more than " + maxCallDepth() + " nested calls",
                            Map.of());
                }
                Command found = commands.get(command);
                if (found == null) {
                    throw new AppException(AppErrorCode.UNKNOWN_COMMAND, "unknown command", Map.of());
                }
                depth.set(level + 1);
                int status = found.run(tokens, output, errors);
                return status < 0 || status > MAX_STATUS ? 1 : status;
            } catch (DiwanException e) {
                throw e;
            } catch (Exception e) {
                if (e instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                throw new AppException(
                        DiwanCoreErrorCode.UNKNOWN,
                        "unexpected failure",
                        Map.of("causeType", e.getClass().getName()),
                        e);
            } finally {
                depth.set(level);
                output.flush();
                errors.flush();
            }
        }

        @Override
        public List<String> commandNames() {
            return commands.keySet().stream().sorted().toList();
        }

        @Override
        public void terminate(List<String> arguments, int status) {
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import org.aristonis.diwan.contracts.console.ConsoleKernel
    import org.aristonis.diwan.contracts.error.DiwanCoreErrorCode
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    enum class AppErrorCode : ErrorCode {
        UNKNOWN_COMMAND,
        TOO_DEEP;

        override fun namespace(): String = "app"

        override fun caseName(): String = name

        override fun kind(): ErrorKind = ErrorKind.USAGE

        override fun contextKeys(): Set<String> = emptySet()
    }

    class AppException : DiwanException {

        constructor(code: ErrorCode, message: String, context: Map<String, Any>) :
            super(code, message, context)

        constructor(code: ErrorCode, message: String, context: Map<String, Any>, cause: Throwable) :
            super(code, message, context, cause)
    }

    fun interface Command {
        fun run(arguments: List<String>, output: PrintWriter, errors: PrintWriter): Int
    }

    class AppKernel(commands: Map<String, Command>) : ConsoleKernel {

        private val commands: Map<String, Command> = commands.toMap()
        private val depth: ThreadLocal<Int> = ThreadLocal.withInitial { 0 }

        override fun bootstrap() {
        }

        override fun handle(arguments: List<String>, output: PrintWriter, errors: PrintWriter): Int {
            val tokens = arguments.toList()
            val name = if (tokens.isEmpty()) DEFAULT_COMMAND else tokens[0]
            val rest = if (tokens.isEmpty()) tokens else tokens.subList(1, tokens.size)
            try {
                return call(name, rest, output, errors)
            } catch (e: DiwanException) {
                errors.println(e.message.orEmpty().replace(Regex("\\r\\n|\\r|\\n"), " "))
                return 1
            } finally {
                output.flush()
                errors.flush()
            }
        }

        override fun call(
            command: String,
            arguments: List<String>,
            output: PrintWriter,
            errors: PrintWriter,
        ): Int {
            val tokens = arguments.toList()
            val level: Int = depth.get()
            try {
                if (level >= maxCallDepth()) {
                    throw AppException(
                        AppErrorCode.TOO_DEEP,
                        "more than ${maxCallDepth()} nested calls",
                        emptyMap<String, Any>(),
                    )
                }
                val found = commands[command]
                    ?: throw AppException(
                        AppErrorCode.UNKNOWN_COMMAND,
                        "unknown command",
                        emptyMap<String, Any>(),
                    )
                depth.set(level + 1)
                val status = found.run(tokens, output, errors)
                return if (status < 0 || status > MAX_STATUS) 1 else status
            } catch (e: DiwanException) {
                throw e
            } catch (e: Exception) {
                if (e is InterruptedException) Thread.currentThread().interrupt()
                throw AppException(
                    DiwanCoreErrorCode.UNKNOWN,
                    "unexpected failure",
                    mapOf<String, Any>("causeType" to e.javaClass.name),
                    e,
                )
            } finally {
                depth.set(level)
                output.flush()
                errors.flush()
            }
        }

        override fun commandNames(): List<String> = commands.keys.sorted()

        override fun terminate(arguments: List<String>?, status: Int) {
        }

        private companion object {
            const val MAX_STATUS = 255
            const val DEFAULT_COMMAND = "list"
        }
    }
    ```

‏المثال يرتّب بـ `sorted()`، وهي تستعمل الترتيب الطبيعي لـ `String` بلا لغة محلية (locale)، كما يطلب العقد. النواة التي تُهيَّأ من عدة خيوط تحتاج قفلًا أو صنف holder حول عمل التهيئة الخاص بها، لأن العقد يطلب أن ينتظر المستدعي الثاني الأول.

## ما ليس في العقود { #what-is-not-in-contracts }

‏`ConsoleKernel` هو المدخل الذي يشغّل أمرًا باسمه فقط. jar العقود لا يحمل:

- طابورًا، ولا أي طريقة لتشغيل أمر لاحقًا أو على خيط آخر؛
- نوع تطبيق يملك النواة والإعدادات والمزوّدين (providers)؛
- قفلًا يسمح بنسخة واحدة فقط من الأمر في الوقت نفسه؛
- طريقة لسؤال المستخدم عن وسيط ناقص؛
- نوع أمر. الأوامر لك، وحزمة Diwan التي تقدّم أوامر تعرّف نوعها الخاص لها؛
- رمز خطأ لأمر غير معروف أو لتداخل أعمق من اللازم. الحزمة التي تطبّق النواة تملك هذين الرمزين.

## اختبر نواتك { #test-your-own-kernel }

‏إذا كتبت `ConsoleKernel` خاصة بك، تفحصها مجموعة اختبار العقد `KernelContract` مقابل كل قاعدة أعلاه. هي Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تضيف أي اعتماد. هي تركيب (composition) لا صنف أساس. تعيش في ملف الاختبار `org.aristonis:diwan-contracts-testing`، بإصدار jar العقود نفسه. أضفها في نطاق الاختبار كما في [Message bag](message-bag.md#test-your-own-bag). لا يحمل jar وقت التشغيل المجموعة أبدًا.

‏تشغّل المجموعة 60 فحصًا، أسماؤها `kernel.<group>.<rule>`. تشغّل `verifyAll()` منها 59 وتترك `kernel.locale.turkishLookup`، لأنه يغيّر اللغة الافتراضية للـ JVM. تعيد `checks()` الـ 60 كلها، بواحد `ContractCheck` لكل قاعدة، مع `name()` و`run()`.

### الـ fixture { #the-fixture }

‏تعطي المجموعة مصنعًا. يبني كل فحص نواه الخاصة من المصنع، مع `KernelFixture` جديد، ويعيد المصنع نواة جديدة مبنية من هذا الـ fixture. قد يستدعي الفحص المصنع أكثر من مرة. أعضاء الـ fixture:

| العضو | ما يفعله مصنعك به |
|---|---|
| `Map<String, KitCommand> commands()` | يسجّل كل مدخل في النواة باسمه. تحفظ الـ map ترتيب الإدخال ولا تكون فارغة أبدًا. |
| `Map<String, String> aliases()` | يسجّل كل مدخل اسمًا بديلًا. كل قيمة مفتاح في `commands()`. |
| `String defaultCommand()` | يجعله الأمر الذي تشغّله قائمة وسائط فارغة. هو مفتاح في `commands()`. |
| `void bootstrapStep()` | يستدعيه مرة واحدة داخل عمل التهيئة الخاص بالنواة، لا في الباني. |
| `void endStep(List<String> arguments, int status)` | يستدعيه من `terminate` الخاصة بالنواة. |

‏لـ `KitCommand` دالة واحدة، هي `int run(List<String> arguments, PrintWriter output,
PrintWriter errors) throws Exception`. يمرّر المهايئ عندك إليها كاتبَي التشغيل. تكتب المجموعة كل الأجسام. تُبنى الأسماء وقت التشغيل، فلا تنجح نواة لأنها تعرف اسمًا ثابتًا. تستدعي أنت الـ fixture ولا تنفّذه؛ وقد تُضاف أعضاء إليه لاحقًا كدوال افتراضية (default methods).

‏يجب أن يعيد المصنع نواة جديدة في كل استدعاء. يجب ألا يهيّئ النواة، وألا يشغّل أمرًا قبل أن يعود. المصنع الذي يفعل ذلك يُفشل الفحص الذي طلب النواة.

‏سجّل أوامر الـ fixture وأسماءها البديلة فقط، وأوقف الأوامر التي تأتي بها نواتك نفسها، مثل `list` و`help`: تتوقع المجموعة أن تحمل `commandNames()` الأسماء المسجّلة بالضبط.

‏بما أن `KitCommand.run` تعلن `throws Exception`، فإن جسم أمر في نواتك لا يعلنها يحتاج إلى مهايئ (adapter) كما في المثال التالي: يعيد رمي `RuntimeException` أو `Error` كما هما، ويغلّف الاستثناء المفحوص `Exception`. الجسم الذي يعلن `throws Exception` يقبل `command::run` مباشرة. مرّر خطوة التهيئة بالشكل `fixture::bootstrapStep`، ولا تمرّر `fixture.bootstrapStep()` أبدًا.

### استدعِ المجموعة { #call-the-kit }

‏المثال التالي يستخدم `MyKernel`، وهي نواة خاصة بك. تأخذ `register` فيها جسم أمر لا يعلن `throws Exception`، لذلك يهيّئ مصنع Java كل `KitCommand` بمهايئ. يسجّل المصنع مداخل `commands()` و`aliases()`، ويضبط الأمر الافتراضي، ويوصل `bootstrapStep()` و`endStep(...)` بالنواة. ينتهي الاختبار بـ `verifyAll()`:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.console.KernelContract;
    import org.junit.jupiter.api.Test;

    class MyKernelContractTest {

        static KernelContract kit() {
            return new KernelContract(fixture -> {
                MyKernel kernel = new MyKernel();
                fixture.commands().forEach((name, command) ->
                        kernel.register(name, (arguments, output, errors) -> {
                            try {
                                return command.run(arguments, output, errors);
                            } catch (RuntimeException | Error e) {
                                throw e;
                            } catch (Exception e) {
                                throw new IllegalStateException(e);
                            }
                        }));
                fixture.aliases().forEach(kernel::alias);
                kernel.setDefault(fixture.defaultCommand());
                kernel.onBootstrap(fixture::bootstrapStep);
                kernel.onTerminate(fixture::endStep);
                return kernel;
            });
        }

        @Test
        void followsTheKernelContract() {
            kit().verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.console.KernelContract
    import org.junit.jupiter.api.Test

    class MyKernelContractTest {

        fun kit() = KernelContract { fixture ->
            val kernel = MyKernel()
            fixture.commands().forEach { (name, command) ->
                kernel.register(name) { arguments, output, errors ->
                    command.run(arguments, output, errors)
                }
            }
            fixture.aliases().forEach { (alias, name) -> kernel.alias(alias, name) }
            kernel.setDefault(fixture.defaultCommand())
            kernel.onBootstrap { fixture.bootstrapStep() }
            kernel.onTerminate { arguments, status -> fixture.endStep(arguments, status) }
            kernel
        }

        @Test
        fun followsTheKernelContract() {
            kit().verifyAll()
        }
    }
    ```

‏لا تتوقف `verifyAll()` عند أول قاعدة مكسورة. يسرد خطؤها كل قاعدة مكسورة باسمها، واحدة في كل سطر، ويرفق كل فشل خطأً مكتومًا (suppressed). لتقرير كل قاعدة على حدة، اكتب اختبارًا لكل عنصر من `checks()`، باسم `name()`.

### فحص اللغة { #the-locale-check }

‏الفحص `kernel.locale.turkishLookup` يغيّر اللغة الافتراضية للـ JVM للعملية كلها ليثبت أن أسماء الأوامر تُطابَق بالطريقة نفسها في كل لغة، ثم يعيدها بعد ذلك. شغّله وحده، ولا تشغّله أبدًا بالتوازي مع اختبارات تعتمد على اللغة الافتراضية. مع JUnit، خذ قفل اللغة:

=== "Java"

    ```java
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.parallel.ResourceLock;
    import org.junit.jupiter.api.parallel.Resources;

    class MyKernelLocaleTest {

        @Test
        @ResourceLock(Resources.LOCALE)
        void matchesNamesInEveryLocale() {
            MyKernelContractTest.kit().checks().stream()
                    .filter(check -> check.name().equals("kernel.locale.turkishLookup"))
                    .forEach(check -> check.run());
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.parallel.ResourceLock
    import org.junit.jupiter.api.parallel.Resources

    class MyKernelLocaleTest {

        @Test
        @ResourceLock(Resources.LOCALE)
        fun matchesNamesInEveryLocale() {
            MyKernelContractTest().kit().checks()
                .filter { it.name() == "kernel.locale.turkishLookup" }
                .forEach { check -> check.run() }
        }
    }
    ```

‏المثال يعيد استخدام `kit()` من المثال الأول، فيبني الاختباران النواة بالطريقة نفسها.

### مجموعات الفحوص { #the-check-groups }

‏المجموعات الـ 15 أدناه. لكل اسم فحص الشكل `kernel.<group>.<rule>`.

| المجموعة | ما تفحصه |
|---|---|
| `lookup` | يعمل الأمر باسمه الدقيق أو باسم بديل. البادئة أو حالة أحرف أخرى أو اسم محشو أو نمط كلها أسماء غير معروفة. |
| `args` | يستلم الأمر الرموز بعد اسمه، بالترتيب. القائمة الفارغة تصل إلى الأمر، و`handle` الفارغة تشغّل الأمر الافتراضي. تغيير قائمة المستدعي لا يُرى. |
| `nulls` | `call` و`handle` ترفضان `null` قبل بدء أي عمل. |
| `writer` | تذهب النتيجة إلى `output`، وسطر الفشل من `handle` إلى `errors`. يستلم الأمر الكاتبين. يُفرَّغ كلاهما قبل عودة الاستدعاء ولا يُغلقان أبدًا، وحالة الخطأ في أحدهما تبقي الرمز. صيغتا الكاتب الواحد تحتفظان بالنص كله. |
| `status` | الرمز داخل المدى يمر كما هو. الرمز خارج المدى يصبح 1. تستلم `terminate` رمز `handle`. |
| `throwable` | تحوّل `handle` الاستثناء إلى سطر فشل واحد، وتُكتب فواصل الأسطر في رسالته مسافات. تبقي `call` على `DiwanException` كما هي وتغلّف أي استثناء آخر. الـ `Error` ينتشر وتبقى راية المقاطعة. |
| `unknown` | الأمر غير المعروف خطأ استخدام من `call`، وسطر واحد برمز 1 من `handle`. |
| `privacy` | لا ينسخ الفشل وسيطًا ولا رسالة استثناء غريب إلى نصه. |
| `terminate` | لا تفعل `terminate` شيئًا لتشغيل بلا وحدة. وحدة `handle` تنتهي مرة واحدة. لا تنهي `call` وحدة أبدًا. استثناء من خطوة إنهاء يبقى في الداخل، والـ `Error` ينتشر. |
| `bootstrap` | عمل التهيئة يجري مرة واحدة. الفشل نهائي ويحرر المستدعين المنتظرين. المستدعي الثاني ينتظر الأول. الاستدعاء من داخل التهيئة خطأ استخدام. |
| `depth` | حد الاستدعاء المتداخل يسمح بعدد المستويات المساوي للحد تمامًا. تُحسب `handle` مستوى واحدًا. العدّ لكل خيط ويُستعاد بعد الفشل، وفحص الحد يسبق التهيئة. |
| `units` | على وحدات كثيرة تجري خطوة التهيئة مرة واحدة. الوحدات في الوقت نفسه تحتفظ بكتّابها ووسائطها ورمزها. الوحدة الفاشلة لا تقصّر التالية. |
| `global` | تترك الوحدة اللغات الافتراضية والمنطقة الزمنية وخصائص النظام و`System.out` و`System.err` كما وجدتها. |
| `names` | تحوي `commandNames()` الأسماء والأسماء البديلة المسجّلة تمامًا، بترتيب `String.compareTo`، للقراءة فقط، ولقطة. |
| `locale` | تُطابَق الأسماء بالطريقة نفسها حين تكون اللغة الافتراضية التركية. هذا هو الفحص الذي تتركه `verifyAll()`. |

### ما لا تثبّته المجموعة { #what-the-kit-does-not-pin }

‏لا تفحص المجموعة هذه القواعد، فلا يفشل فحص إذا كسرتها نواتك. اختبرها بنفسك:

- قيمة سيئة لحد العمق. هي خطأ إعداد يحتاج مفتاحك الخاص، فلا تستطيع المجموعة ضبطها.
- قاعدة أن النواة لا تحتفظ بمرجع إلى قائمة الوسائط أو إلى أي كاتب بعد عودة الاستدعاء.
- تغيير قائمة الوسائط من خيط آخر أثناء النسخ.
- التسريبات داخل المطبّق، مثل thread-locals والذواكر المؤقتة (caches).
- `Exception` تُلقيه خطوة إنهاء يُبلَّغ عنه، وتبقى خطوات الإنهاء الأخرى تعمل بعده.
- نواة ينتظر فيها المستدعون بالدوران (تبقى `RUNNABLE`) بدل الحجب: تُبلغ فحوص التهيئة عنها بأنها لا تنتظر.
- خروج العملية ونقطة دخول المنصة، مثل دالة `main`.

‏لا تملك النواة دالة `output()`، فتقرأ المجموعة النص من الكاتبين اللذين تمررهما إلى `call` و`handle` فقط.

‏تتحرك المجموعة مع إصدار العقد. حين تكبر قاعدة تتغير الفحوص المطابقة في الإصدار نفسه، فقد يُفشل إصدار جديد من المجموعة نواة نجحت مع القديم. اسم الفحص لا يتغير بعد شحنه.

## انظر أيضًا { #see-also }

- [Errors](errors.md) لـ `DiwanException` و`ErrorKind` ورموز الأخطاء.
- [Config](config.md) لـ `ConfigSource`، وهي الطريقة التي يقرأ بها المطبّق مفتاح حد العمق.
