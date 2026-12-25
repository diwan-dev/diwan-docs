# الأخطاء

‏تطلق الحزمة ثلاثة رموز في مساحة الأسماء `diwan.console`. كل استثناءاتها تمتد من `DiwanException`، فتقرأ الرمز والنوع والسياق كما هو موصوف في [الأخطاء](../contracts/errors.md). الاستثناء الجذر للحزمة هو `DiwanConsoleException` المجرد، في الحزمة `org.aristonis.diwan.console`. لكل رمز صنف استثناء خاص به في `org.aristonis.diwan.console.exception`. التقط الصنف؛ والرمز للسجلات وللدعم. وتبدأ الرسالة بالرمز الكامل.

## رموز هذه الحزمة { #codes-of-this-package }

| الرمز | الصنف | النوع | متى |
|---|---|---|---|
| `WRONG_INPUT` | `DiwanConsoleWrongInputException` | `USAGE` | الكلمات المعطاة لأمر لا تناسب مدخلاته. |
| `BAD_DEFINITION` | `DiwanConsoleBadDefinitionException` | `USAGE` | أمر أو مدخل معرّف تعريفًا خاطئًا، أو `run.get` تطلب مدخلًا لا يحمله الأمر. |
| `COMMAND_FAILED` | `DiwanConsoleCommandFailedException` | `DATA` | أوقف الأمر نفسه بـ `run.fail`. |

‏`USAGE` يعني أن الاستدعاء خاطئ: أصلح الكود الذي يعرّف الأمر، أو أعط كلمات أخرى. و`DATA` يعني أن الأمر اختار التوقف: تعامل معه كحالة عادية. الجدول الكامل، مع مفاتيح السياق، في [رموز الأخطاء](reference/error-codes.md).

## التقط خطأ تعريف { #catch-a-definition-error }

‏يفشل التعريف الخاطئ لحظة صنعه، قبل تنفيذ أي شيء:

=== "Java"

    ```java
    import org.aristonis.diwan.console.exception.BadDefinitionReason;
    import org.aristonis.diwan.console.exception.DiwanConsoleBadDefinitionException;
    import org.aristonis.diwan.console.input.Option;

    try {
        Option.flag("Dry Run");
    } catch (DiwanConsoleBadDefinitionException e) {
        BadDefinitionReason reason = e.reason(); // BAD_NAME
        String name = e.name();                  // Dry Run
        String code = e.errorCode().code();      // diwan.console.BAD_DEFINITION
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.exception.DiwanConsoleBadDefinitionException
    import org.aristonis.diwan.console.input.Option

    try {
        Option.flag("Dry Run")
    } catch (e: DiwanConsoleBadDefinitionException) {
        val reason = e.reason()         // BAD_NAME
        val name = e.name()             // Dry Run
        val code = e.errorCode().code() // diwan.console.BAD_DEFINITION
    }
    ```

## اقرأ قيم الخطأ { #read-the-values-of-an-error }

‏لـ `DiwanConsoleWrongInputException` دالة قراءة لكل قيمة في السياق. التقط `DiwanConsoleException` لتلتقط الأصناف الثلاثة:

=== "Java"

    ```java
    import org.aristonis.diwan.console.DiwanConsoleException;
    import org.aristonis.diwan.console.exception.DiwanConsoleWrongInputException;

    static String describe(DiwanConsoleException e) {
        if (e instanceof DiwanConsoleWrongInputException wrong) {
            return wrong.command() + ": " + wrong.reason() + " " + wrong.inputs()
                    + " at " + wrong.position();
        }
        return e.errorCode().code() + " " + e.context();
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.DiwanConsoleException
    import org.aristonis.diwan.console.exception.DiwanConsoleWrongInputException

    fun describe(e: DiwanConsoleException): String {
        if (e is DiwanConsoleWrongInputException) {
            return "${e.command()}: ${e.reason()} ${e.inputs()} at ${e.position()}"
        }
        return "${e.errorCode().code()} ${e.context()}"
    }
    ```

## ما لا تعرضه الرسالة أبدًا { #what-a-message-never-shows }

‏لا يسمّي خطأ `WRONG_INPUT` إلا المدخلات المصرّح بها والمواضع والكلمات المسموحة. لا تحمل الرسالة ولا السياق ولا السبب (cause) ولا الأخطاء المكبوتة (suppressed) أي كلمة مكتوبة أو قيمة أو قيمة افتراضية. وليس له سبب أصلًا: حين يفشل نوع القيمة الخاص بك يُسقط استثناؤه، ولا يبقى منه إلا اسم صنفه في `causeType`.

‏يعرض خطأ `BAD_DEFINITION` الاسم المخطئ، وأنت من كتبه في الكود.

‏رسالة `COMMAND_FAILED` هي النص الذي أعطيته لـ `run.fail`. لا تفحصه Diwan، فلا تضع فيه سرًا ولا قيمة مكتوبة.

## استثناءات Java الأصلية { #native-java-exceptions }

‏الوسيط `null` يفشل بـ `NullPointerException`، وهو لا يحمل رمزًا. والقيمة الافتراضية `null` مختلفة: تفشل بـ `BAD_DEFINITION`. القائمة الكاملة في [رموز الأخطاء](reference/error-codes.md#native-java-exceptions).
