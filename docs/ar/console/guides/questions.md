# الأسئلة

‏يسأل الأمر من يشغّله بـ `run.ask()`. ولا يستطيع أحد أن يجيب إلا حين يبدأ التشغيل في [طرفية](terminal.md) مدخلها تفاعلي، ولا يكون هادئًا ولا صامتًا ولا مبدوءًا بـ `-n`.

## أنواع الأسئلة { #kinds }

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import java.util.Locale;
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.Prompt;
    import org.aristonis.diwan.console.input.Values;

    enum Env { LOCAL, PRODUCTION }

    Command setup = Command.of(CommandSpec.of("app:setup"), run -> {
        Prompt ask = run.ask();
        String name = ask.text("Name?");
        String city = ask.text("City?", "Cairo");
        char[] password = ask.secret("Password?");
        Arrays.fill(password, '\0');
        boolean isSure = ask.confirm("Continue?", false);
        List<Env> envs = Arrays.asList(Env.LOCAL, Env.PRODUCTION);
        Env target = ask.choose("Target?", envs, env -> env.name().toLowerCase(Locale.ROOT));
        Env source = ask.choose(
                "Source?", envs, env -> env.name().toLowerCase(Locale.ROOT), Env.LOCAL);
        List<Env> copies = ask.chooseMany(
                "Copy to?", envs, env -> env.name().toLowerCase(Locale.ROOT));
        int days = ask.value("Days?", Values.integer());
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Values

    enum class Env { LOCAL, PRODUCTION }

    val setup = Command.of(CommandSpec.of("app:setup")) { run ->
        val ask = run.ask()
        val name = ask.text("Name?")
        val city = ask.text("City?", "Cairo")
        val password = ask.secret("Password?")
        password.fill('\u0000')
        val isSure = ask.confirm("Continue?", false)
        val envs = listOf(Env.LOCAL, Env.PRODUCTION)
        val target = ask.choose("Target?", envs) { it.name.lowercase() }
        val source = ask.choose("Source?", envs, { it.name.lowercase() }, Env.LOCAL)
        val copies = ask.chooseMany("Copy to?", envs) { it.name.lowercase() }
        val days = ask.value("Days?", Values.integer())
        0
    }
    ```

| الدالة | ما يُسأل | ما يقبله | الافتراضي |
|---|---|---|---|
| `text(question)` | سطر نص. | أي سطر، والفارغ أيضًا. | لا يوجد |
| `text(question, default)` | سطر نص. | أي سطر. والسطر الفارغ يعطي الافتراضي. | يوجد |
| `secret(question)` | نص لا يظهر أثناء كتابته. يعطي `char[]`. | أي سطر. والفارغ يعطي مصفوفة فارغة. | لا يوجد |
| `confirm(question, default)` | نعم أو لا. | `y` أو `yes` أو `n` أو `no`، بأي حالة أحرف ASCII. | يوجد |
| `choose(question, choices, label)` | أحد الاختيارات. | تسمية أو رقمها بدءًا من 1. | لا يوجد |
| `choose(question, choices, label, default)` | أحد الاختيارات. | مثله. والسطر الفارغ يعطي الافتراضي. | يوجد |
| `chooseMany(question, choices, label)` | اختيار أو عدة اختيارات. | تسميات أو أرقام بينها فواصل. | لا يوجد |
| `value(question, type)` | قيمة من [نوع قيمة](input.md#value-types). | ما يقبله النوع، والسطر الفارغ أيضًا. | لا يوجد |

‏امسح مصفوفة `secret` حين تنتهي منها.

‏تبدو النصوص المعروضة هكذا:

```text
City? [Cairo] 
Continue? (yes/no) [no]: 
Source? [local]
  1) local
  2) production
> 
Copy to? (separate with commas)
  1) local
  2) production
> 
```

‏يؤخذ الجواب كما كُتب. ولا يُقص أبدًا، فاكتب في `chooseMany` ‏`1,2`: أما `1, 2` فلا يُقبل. والاختيار المكتوب مرتين يُعطى مرة، بترتيب الكتابة. وحين يطابق الجواب تسمية ورقمًا معًا تغلب التسمية.

‏يُرجَع افتراضي السؤال النصي كما أعطيته. ولا يُنظَّف إلا النص المعروض على الشاشة.

‏يُعرض السؤال والافتراضي الظاهر والتسميات على أنها بيانات: تُزال محارف التحكم والمحارف التي تقلب اتجاه النص.

‏تحتاج `choose` و`chooseMany` إلى اختيار واحد على الأقل. ولا يجوز أن تكون التسمية فارغة، ولا متعددة السطور، ولا مكررة، ولا أن تحوي فاصلة في `chooseMany`. ويجب أن يكون الافتراضي أحد الاختيارات، بـ `equals`. وإلا أطلقتا `BAD_DEFINITION` قبل عرض أي شيء.

## الأجوبة الخاطئة { #wrong-answers }

‏الجواب المرفوض يُسأل عنه من جديد، بسطر أول مثل `Not a valid answer.` ومع `value` والوسيط الناقص يقول السطر أيضًا ما المتوقع. والجواب الذي يحوي حرف الاستبدال U+FFFD، لأن حرفًا ضاع في القراءة، مرفوض أيضًا.

‏يأخذ السؤال 3 أجوبة، أو العدد الذي يضبطه [`console.question_tries`](../reference/configuration.md). وبعد آخر جواب خاطئ يطلق `NO_ANSWER` بالسبب `TRIES_USED`، ولو كان له افتراضي.

## لا أحد يجيب { #nobody }

‏لا يستطيع أحد أن يجيب في هذه التشغيلات:

- ‏`handle` بكاتبين، و`call` من الكود.
- ‏طرفية مدخلها غير تفاعلي، مثل الموصولة بأنبوب أو المعاد توجيهها.
- ‏تشغيل مع `-n` أو `--no-interaction`، وكل أمر يستدعيه.
- ‏تشغيل [هادئ](output.md#quiet-and-verbose).
- ‏أمر استُدعي بـ `run.callSilently`.

‏توضع الكلمتان `-n` و`--no-interaction` بعد اسم الأمر وقبل `--`. ولا تُقرآن مدخلاتٍ.

| الحالة | سؤال له افتراضي | سؤال دونه |
|---|---|---|
| لا أحد يستطيع أن يجيب. | الافتراضي، ولا يُعرض شيء. | `NO_ANSWER`، السبب `NOBODY`. |
| انتهى المدخل. | الافتراضي. | `NO_ANSWER`، السبب `END_OF_INPUT`. |
| قُوطعت القراءة، أو طُلب [الإيقاف](stopping.md). | `NO_ANSWER`، السبب `INTERRUPTED`. | مثله. |

‏حين ينتهي المدخل لا يُسأل شيء بعدها في ذلك التشغيل ولا في الأوامر التي يستدعيها بـ `run.call`. والنص المار في أنبوب ليس جوابًا: `echo yes | shop app:setup` لا يسأل شيئًا مع طرفية النظام.

‏الطرفية التي تطلق استثناءً لا تعطي افتراضيًا أبدًا. انظر [طرفية من صنعك](terminal.md#own-terminal). ويجب ألا تطلق القراءة في طرفية من صنعك استثناءً يحمل ما كُتب.

## اسأل عن وسيط ناقص { #missing-argument }

‏تضيف `askWhenMissing` سؤالًا إلى وسيط مطلوب. وتُرجع نسخة، فاحتفظ بها:

=== "Java"
    ```java
    import org.aristonis.diwan.console.input.Argument;

    Argument<Integer> id = Argument.required("id", Values.integer())
            .askWhenMissing("Which user?");

    Command show = Command.of(CommandSpec.of("users:show").input(id), run -> {
        run.output().println("User " + run.get(id));
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.input.Argument

    val id = Argument.required("id", Values.integer())
        .askWhenMissing("Which user?")

    val show = Command.of(CommandSpec.of("users:show").input(id)) { run ->
        run.output().println("User " + run.get(id))
        0
    }
    ```

‏عندها يسأل `shop users:show` ‏`Which user?`، ويقرأ الجسم الجواب بـ `run.get`.

- ‏يُطرح السؤال قبل تنفيذ الجسم، بعد قبول كل كلمة مكتوبة.
- ‏ولا يُطرح إلا حين يكون لكل وسيط ناقص سؤال. وتُطرح عدة أسئلة بترتيب التصريح بها.
- ‏القيمة المكتوبة التي يرفضها النوع تبقى مدخلًا خاطئًا. والجواب المرفوض، ومنه الفارغ، يُسأل عنه من جديد.
- ‏حين لا يستطيع أحد أن يجيب أو ينتهي المدخل يفشل التشغيل بـ `WRONG_INPUT` والسبب `MISSING`، ويسمّي كل وسيط كان ناقصًا.
- ‏القراءة المقاطَعة أو الإيقاف أو كثرة الأجوبة الخاطئة تعطي `NO_ANSWER`.
- ‏`askWhenMissing` على وسيط غير مطلوب تطلق `BAD_DEFINITION` بالسبب `QUESTION_NOT_ALLOWED`. والسؤال الفارغ يطلق `IllegalArgumentException`.

## اختبر بطرفية مكتوبة مسبقًا { #testing }

‏`Terminal.scripted` طرفية للاختبارات. تعطي أجوبتك بالترتيب، للأسئلة الظاهرة والمخفية على السواء، ثم تبلّغ بانتهاء المدخل. وهي تفاعلية ولا لون لها. ويحمل `kernel` الأمر `app:setup` المذكور أعلاه:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import org.aristonis.diwan.console.terminal.ScriptedTerminal;
    import org.aristonis.diwan.console.terminal.Terminal;

    ScriptedTerminal terminal = Terminal.scripted(
            "Ann", "", "s3cret", "yes", "1", "", "1,2", "7");

    int status = kernel.handle(Arrays.asList("app:setup"), terminal);

    List<String> questions = terminal.questions(); // the prompts, in order
    String printed = terminal.outputText();
    String warnings = terminal.errorText();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val terminal = Terminal.scripted("Ann", "", "s3cret", "yes", "1", "", "1,2", "7")

    val status = kernel.handle(listOf("app:setup"), terminal)

    val questions = terminal.questions() // the prompts, in order
    val printed = terminal.outputText()
    val warnings = terminal.errorText()
    ```

‏قد يتغير تخطيط نص السؤال، فابحث في `questions()` عن سؤالك أنت بدل مقارنة النص كله. والنصوص المعروضة ليست جزءًا من `outputText()`، والأجوبة لا تُسجَّل أبدًا. استدعِ `kernel.terminate` أيضًا حين يحتاج الاختبار إلى خطوات الإنهاء.

## الأخطاء

| الرمز | متى |
|---|---|
| `NO_ANSWER` | سؤال لا يحصل على جواب. |
| `BAD_DEFINITION` | اختيارات سؤال خاطئة، أو أُعطي سؤال لوسيط غير مطلوب. |

‏لا يحمل أي خطأ نصًا مكتوبًا. انظر [رموز الأخطاء](../reference/error-codes.md).
