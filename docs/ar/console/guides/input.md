# المدخلات

‏يأخذ الأمر نوعين من المدخلات. يُقرأ الوسيط (argument) بحسب موضعه بين الكلمات، ويُقرأ الخيار (option) باسمه، مثل `--limit`. كل مدخل كائن يُصنع مرة واحدة، ويُضاف إلى `CommandSpec` بـ `input`، ويُمرر إلى `run.get` لقراءة قيمته. توجد `Argument` و`Option` و`Values` في الحزمة `org.aristonis.diwan.console.input`.

## الوسائط { #arguments }

| دالة المصنع | ما يكتبه المستخدم | ما تعطيه `run.get` |
|---|---|---|
| `Argument.required(name, type)` | الكلمة. يجب إعطاؤها. | `T` |
| `Argument.value(name, type, default)` | الكلمة، أو لا شيء. | `T`، والقيمة الافتراضية إن لم تُكتب |
| `Argument.optional(name, type)` | الكلمة، أو لا شيء. | `Optional<T>` |
| `Argument.list(name, type)` | أي عدد من الكلمات. | `List<T>` |

=== "Java"

    ```java
    Argument<String> source = Argument.required("source", Values.text());
    Argument<Integer> days = Argument.value("days", Values.integer(), 30);
    Argument<Optional<String>> reason = Argument.optional("reason", Values.text());
    Argument<List<String>> extra = Argument.list("extra", Values.text());
    ```

=== "Kotlin"

    ```kotlin
    val source = Argument.required("source", Values.text())
    val days = Argument.value("days", Values.integer(), 30)
    val reason = Argument.optional("reason", Values.text())
    val extra = Argument.list("extra", Values.text())
    ```

‏يجب أن يكون وسيط القائمة آخر الوسائط. ولا يجوز أن يأتي وسيط مطلوب بعد وسيط يمكن تركه.

## الخيارات { #options }

| دالة المصنع | ما يكتبه المستخدم | ما تعطيه `run.get` |
|---|---|---|
| `Option.flag(name)` | الخيار، دون قيمة. | `Boolean` |
| `Option.value(name, type, default)` | الخيار مع قيمة، أو لا شيء. | `T`، والقيمة الافتراضية إن لم يُكتب |
| `Option.optional(name, type)` | الخيار مع قيمة، أو لا شيء. | `Optional<T>` |
| `Option.list(name, type)` | الخيار مع قيمة، أي عدد من المرات. | `List<T>` |

‏الخيار لا يكون مطلوبًا أبدًا: المدخل الذي يجب إعطاؤه هو وسيط. تضيف `shortName` اسمًا من حرف واحد، وتضيف `description` نصًا. كل منهما تُرجع كائنًا جديدًا يقرأ القيمة نفسها، فاحتفظ بالكائن الذي تحصل عليه:

=== "Java"

    ```java
    Option<Boolean> dryRun = Option.flag("dry-run").shortName('d');
    Option<Integer> limit = Option.value("limit", Values.integer(), 100).shortName('l');
    Option<Optional<String>> owner = Option.optional("owner", Values.text());
    Option<List<String>> tags = Option.list("tag", Values.text())
            .description("Only users with this tag");
    ```

=== "Kotlin"

    ```kotlin
    val dryRun = Option.flag("dry-run").shortName('d')
    val limit = Option.value("limit", Values.integer(), 100).shortName('l')
    val owner = Option.optional("owner", Values.text())
    val tags = Option.list("tag", Values.text())
        .description("Only users with this tag")
    ```

‏اسم المدخل حروف ASCII صغيرة وأرقام مع شرطات مفردة، ويبدأ بحرف. والاسم القصير حرف أو رقم ASCII واحد. لا يجوز أن يحمل مدخلان في أمر واحد الاسم نفسه، ولا أن يحمل خياران الاسم القصير نفسه.

## اقرأ القيم { #read-the-values }

‏تعطي `run.get` القيمة بنوع المدخل. تُقرأ كل القيم قبل تنفيذ الجسم:

=== "Java"

    ```java
    CommandBody body = run -> {
        boolean isDryRun = run.get(dryRun);
        int max = run.get(limit);
        Optional<String> ownerName = run.get(owner);
        List<String> tagNames = run.get(tags);
        return 0;
    };
    ```

=== "Kotlin"

    ```kotlin
    val body = CommandBody { run ->
        val isDryRun = run.get(dryRun)
        val max = run.get(limit)
        val ownerName = run.get(owner)
        val tagNames = run.get(tags)
        0
    }
    ```

‏المدخل الذي لم يُكتب وحده يُعد مفقودًا: 0 والنص الفارغ قيمتان.

‏القائمة الفارغة تعني أنه لم يُكتب شيء. لا تعاملها أبدًا على أنها «الكل».

‏القيمة الافتراضية كائن واحد تتشاركه كل التشغيلات. فيجب أن تكون غير قابلة للتغيير (immutable). وتعرضها [شاشة المساعدة](built-in-commands.md#help)، فليست مكانًا لسر أبدًا. والقيمة الافتراضية `null` خطأ تعريف.

## أنواع القيم { #value-types }

‏يحوّل نوع القيمة كلمة مكتوبة واحدة إلى قيمة. تصنع `Values` هذه الأنواع:

| دالة المصنع | القيمة | ما تقبله |
|---|---|---|
| `text()` | `String` | الكلمة كما كُتبت، والنص الفارغ أيضًا. |
| `integer()` | `Integer` | أرقام ASCII مع إشارة سالب اختيارية في أولها، ضمن نطاق `int`. |
| `longNumber()` | `Long` | الشكل نفسه، ضمن نطاق `long`. |
| `decimal()` و`decimal(maxLength)` | `BigDecimal` | إشارة سالب اختيارية وأرقام ونقطة واحدة على الأكثر حولها أرقام من الجانبين. |
| `choice(constants...)` | الـ enum الخاص بك | كلمة أحد الثوابت المعطاة. |
| `of(label, reader)` | النوع الخاص بك | ما تقرؤه دالتك. |

=== "Java"

    ```java
    Argument<String> title = Argument.required("title", Values.text());
    Option<Integer> retries = Option.value("retries", Values.integer(), 3);
    Option<Optional<Long>> afterId = Option.optional("after-id", Values.longNumber());
    Option<BigDecimal> rate = Option.value("rate", Values.decimal(), new BigDecimal("1.5"));
    Argument<BigDecimal> price = Argument.required("price", Values.decimal(12));
    ```

=== "Kotlin"

    ```kotlin
    val title = Argument.required("title", Values.text())
    val retries = Option.value("retries", Values.integer(), 3)
    val afterId = Option.optional("after-id", Values.longNumber())
    val rate = Option.value("rate", Values.decimal(), BigDecimal("1.5"))
    val price = Argument.required("price", Values.decimal(12))
    ```

‏ترفض الأعداد النص الفارغ وإشارة الجمع والمسافات والأسس مثل `1e3`. ويحتفظ العدد العشري بعدد منازله كما كُتب. تقبل `decimal()` ‏`Values.DEFAULT_MAX_DECIMAL_LENGTH` (1000) حرفًا على الأكثر، بما فيها إشارة السالب والنقطة، وتضبط `decimal(maxLength)` حدًا آخر لا يقل عن 1.

## الاختيار من enum { #choose-from-an-enum }

‏كلمة الثابت هي اسمه بحروف صغيرة مع شرطات بدل الشرطات السفلية، وهي نفسها مهما كانت لغة الجهاز: يُكتب `DARK_BLUE` بالشكل `dark-blue`. تُطابق الكلمة تمامًا. تمرر أنت الثوابت التي تقبلها، بالترتيب الذي تُعرض به:

=== "Java"

    ```java
    enum Color { DARK_BLUE, LIGHT_PINK }

    Option<Color> color = Option.value(
            "color",
            Values.choice(Color.DARK_BLUE, Color.LIGHT_PINK), // typed as dark-blue or light-pink
            Color.DARK_BLUE);
    ```

=== "Kotlin"

    ```kotlin
    enum class Color { DARK_BLUE, LIGHT_PINK }

    val color = Option.value(
        "color",
        Values.choice(Color.DARK_BLUE, Color.LIGHT_PINK), // typed as dark-blue or light-pink
        Color.DARK_BLUE
    )
    ```

‏تحتاج `choice` إلى ثابت واحد على الأقل، ويجب أن يعطي كل ثابت كلمة مختلفة لها شكل اسم مدخل. ويجب أن تكون القيمة الافتراضية للاختيار أحد الثوابت التي تمررها، وإلا فهو خطأ تعريف.

## نوعك الخاص { #your-own-type }

‏تأخذ `Values.of` تسمية قصيرة تعرضها رسالة الخطأ، ودالة تقرأ كلمة واحدة. يجوز أن تطلق الدالة استثناءً. والنتيجة `null` مدخل خاطئ:

=== "Java"

    ```java
    Option<Optional<LocalDate>> since =
            Option.optional("since", Values.of("date", LocalDate::parse));
    ```

=== "Kotlin"

    ```kotlin
    val since = Option.optional("since", Values.of("date") { text -> LocalDate.parse(text) })
    ```

‏يتشارك كل تشغيل وكل خيط (thread) نوع القيمة، فلا يحتفظ بأي حالة. ولا يقوم بعمل بطيء أو خارجي، كقراءة ملف أو استدعاء خدمة. حين يفشل لا يحتفظ الخطأ إلا باسم صنف استثنائه، ولا يحتفظ برسالته أبدًا. يمر `Error` كما هو، وتُحفظ مقاطعة (interrupt) الخيط.

## كيف تُقرأ الكلمات المكتوبة { #how-typed-words-are-read }

‏تؤخذ الكلمات كما تصل: لا تُزال علامات الاقتباس، ولا يُقص شيء، ولا يُوسَّع أي نمط ملفات. الكلمة التي تبدأ بشرطة وبعدها شيء خيار، والشرطة وحدها وسيط. ويجوز أن تأتي الخيارات قبل الوسائط أو بعدها.

‏بعض الكلمات تخص التشغيل ولا تُقرأ مدخلاتٍ قبل `--`: [كلمات الهادئ والمفصّل](output.md#quiet-and-verbose)، و`-n` و`--no-interaction` ([لا أحد يجيب](questions.md#nobody))، و[علما المساعدة والإصدار](built-in-commands.md#dash-words).

| يكتب المستخدم | النتيجة |
|---|---|
| `--limit=5` أو `--limit 5` | قيمة `limit` هي 5. |
| `-l 5` | الشيء نفسه، بالاسم القصير. |
| `--limit -5` | مدخل خاطئ: القيمة التي تبدأ بشرطة تحتاج إلى `--limit=-5`. |
| `--limit=-5` | قيمة `limit` هي ‎-5. |
| `--name=a=b` | القيمة هي `a=b`: الفصل عند أول `=`. |
| `-- -5` | تنهي الشرطتان الخيارات، فيكون `-5` وسيطًا. |

‏يمكن أن يكون الاسم القصير رقمًا، لذلك تُقرأ `-5` وحدها خيارًا. لإعطائها وسيطًا اكتب شرطتين قبلها. وتأتي الشرطتان بعد الخيارات، لأن كل كلمة بعدهما وسيط.

‏هذه مدخلات خاطئة:

- خيار لا يصرّح به الأمر، أو وسائط أكثر مما يأخذه.
- وسيط مطلوب لم يُعط.
- علَم (flag) معه قيمة، أو خيار دون قيمته.
- خيارات قصيرة ملتصقة مثل `-dl`، وقيمة ملتصقة بخيار قصير مثل `-l5`. أعط كلًّا منها في كلمة مستقلة.
- خيار أو علَم كُتب مرتين. الشكل القصير والطويل خيار واحد. يجوز أن يتكرر خيار القائمة، ويحتفظ بترتيب الكتابة.
- قيمة لا يقبلها نوع القيمة.
- كلمة تحوي حرف الاستبدال في Unicode ‏(U+FFFD): ضاع حرف قبل وصول الكلمة.

## اسأل عن وسيط ناقص { #ask-when-missing }

‏يستطيع الوسيط المطلوب أن يحمل سؤالًا يُطرح حين لا يكتب المستخدم قيمة: `Argument.required("id", Values.integer()).askWhenMissing("Which user?")`. انظر [الأسئلة](questions.md#missing-argument).

## الأسماء المحجوزة { #reserved-names }

‏لا يجوز لخيار أن يستعمل هذه الأسماء، فهي محفوظة للمكتبة. والتصريح بأحدها خطأ تعريف.

| الأسماء الطويلة | الأسماء القصيرة |
|---|---|
| `help`, `quiet`, `verbose`, `vv`, `vvv`, `no-interaction`, `ansi`, `no-ansi`, `version`, `silent`, `env` | `h`, `q`, `v`, `n`, `V` |

## الأخطاء { #errors }

‏التعريف الخاطئ يطلق `DiwanConsoleBadDefinitionException` لحظة صنعه، وكذلك `run.get` بمدخل لا يحمله الأمر. والكلمات التي لا تناسب المدخلات تطلق `DiwanConsoleWrongInputException`. وهو يسمّي المدخلات المصرّح بها والموضع، ولا يذكر ما كُتب أبدًا. انظر [الأخطاء](../errors.md) و[رموز الأخطاء](../reference/error-codes.md).
