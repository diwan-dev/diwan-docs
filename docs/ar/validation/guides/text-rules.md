# قواعد النص { #text-rules }

تفحص هذه القواعد شكل النص: حروفه، أو حالة أحرفه، أو صيغته، أو كيف يبدأ أو ينتهي، أو نمطًا. وتفحص كل واحدة القيمة التي تعطيها [قاعدة النوع](type-rules.md) للحقل، وهي ما تعيده `validated()`، فضع قاعدة النوع بجانبها.

تبدأ كل رسالة بـ `The <attribute> field `.

| القاعدة | تنجح مع | النص الفارغ | `ruleName()` | الرسالة |
|---|---|---|---|---|
| `alpha()` | الحروف وعلاماتها | يفشل | `alpha` | must only contain letters. |
| `alphaNum()` | الحروف والعلامات والأرقام | يفشل | `alpha_num` | must only contain letters and numbers. |
| `alphaDash()` | الحروف والعلامات والأرقام و`-` و`_` | يفشل | `alpha_dash` | must only contain letters, numbers, dashes, and underscores. |
| `ascii()` | التبويب ونهاية السطر والإرجاع والمحارف من المسافة إلى `~` | ينجح | `ascii` | must only contain single-byte alphanumeric characters and symbols. |
| `lowercase()` | نص لا يغيّره تحويله إلى أحرف صغيرة | ينجح | `lowercase` | must be lowercase. |
| `uppercase()` | نص لا يغيّره تحويله إلى أحرف كبيرة | ينجح | `uppercase` | must be uppercase. |
| `hexColor()` | `#` ثم 3 أو 4 أو 6 أو 8 أرقام ست عشرية | يفشل | `hex_color` | must be a valid hexadecimal color. |
| `base64()` | Base64 بالشكل القياسي | يفشل | `base64` | must be a valid Base64 string. |
| `startsWith(a, b)` | نص يبدأ بأحدها | يفشل | `starts_with` | must start with one of the following: a / b. |
| `doesntStartWith(a, b)` | نص لا يبدأ بأي منها | ينجح | `doesnt_start_with` | must not start with one of the following: a / b. |
| `endsWith(a, b)` | نص ينتهي بأحدها | يفشل | `ends_with` | must end with one of the following: a / b. |
| `doesntEndWith(a, b)` | نص لا ينتهي بأي منها | ينجح | `doesnt_end_with` | must not end with one of the following: a / b. |
| `regex(pattern)` | قيمة يطابقها النمط كاملة | بحسب النمط | `regex` | format is invalid. |
| `notRegex(pattern)` | قيمة لا يجد النمط فيها شيئًا | بحسب النمط | `not_regex` | format is invalid. |

يُفحص النص الفارغ كأي نص. وتفشل `null` ما لم يكن للحقل [`nullable()`](rules.md#allows-null)، والحقل المفقود لا يُفحص.

## النص والأعداد { #numbers }

تأخذ `alpha` و`ascii` و`lowercase` و`uppercase` و`hexColor` و`base64` النص فقط. وتأخذ `alphaNum` و`alphaDash` و`regex` و`notRegex` وقواعد `startsWith` الأربع أيضًا عدد Java، ويُقرأ بصيغة كتابته العادية، مثل `1000` لا `1E+3`. ويفشل الـ boolean و`NaN` واللانهاية والعدد الذي يزيد على 1000 رقم وكل قيمة أخرى.

وهي ترى القيمة المحوَّلة. فبعد `integer()` يكون الإدخال `"012"` هو العدد 12:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("code", "012"),
            Map.of("code", List.of(Rules.integer(), Rules.startsWith("12"))));

    validator.validated(); // {code=12}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "012"),
        mapOf("code" to listOf(Rules.integer(), Rules.startsWith("12"))),
    )

    validator.validated() // {code=12}
    ```

## الحروف والأرقام { #letters }

تُحسب حروف وأرقام كل نظم الكتابة. والجداول هي جداول Unicode 18.0 وهي جزء من المكتبة، فالنتيجة واحدة على كل منصة. والمسافات وعلامات الترقيم ليست حروفًا. وتضيّق `withAsciiOnly()` القاعدة إلى `a` حتى `z` و`A` حتى `Z`، مع `0` حتى `9` في `alphaNum` و`alphaDash`، و`-` و`_` في `alphaDash`. وتعيد القواعد الثلاث كائنًا من `AlphaRule`.

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("name", "José", "user", "ada_99", "code", "abc-1");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.string(), Rules.alpha()));
    rules.put("user", List.of(Rules.string(), Rules.alphaDash().withAsciiOnly()));
    rules.put("code", List.of(Rules.string(), Rules.alphaNum()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [code]
    validator.getMessageBag().first("code");
    // The code field must only contain letters and numbers.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("name" to "José", "user" to "ada_99", "code" to "abc-1"),
        mapOf(
            "name" to listOf(Rules.string(), Rules.alpha()),
            "user" to listOf(Rules.string(), Rules.alphaDash().withAsciiOnly()),
            "code" to listOf(Rules.string(), Rules.alphaNum()),
        ),
    )
    validator.errors().fields() // [code]
    validator.getMessageBag().first("code")
    // The code field must only contain letters and numbers.
    ```

## حالة الأحرف { #case }

تسأل `lowercase()` و`uppercase()` فقط: هل يغيّر تبديلُ حالة الأحرف النصَّ؟ ولا إعداد للغة. والنص الذي لا حروف فيه ينجح. والحرف الألماني `ß` ليس حرفًا كبيرًا.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("country", "SY", "slug", "My-Post", "street", "STRAßE");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("country", List.of(Rules.string(), Rules.uppercase()));
    rules.put("slug", List.of(Rules.string(), Rules.lowercase()));
    rules.put("street", List.of(Rules.string(), Rules.uppercase()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [slug, street]
    validator.getMessageBag().first("slug");
    // The slug field must be lowercase.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("country" to "SY", "slug" to "My-Post", "street" to "STRAßE"),
        mapOf(
            "country" to listOf(Rules.string(), Rules.uppercase()),
            "slug" to listOf(Rules.string(), Rules.lowercase()),
            "street" to listOf(Rules.string(), Rules.uppercase()),
        ),
    )
    validator.errors().fields() // [slug, street]
    validator.getMessageBag().first("slug")
    // The slug field must be lowercase.
    ```

## ascii و hexColor و base64 { #formats }

لا تقبل `hexColor()` شيئًا بعد الأرقام، ولا حتى نهاية سطر. وتفحص `base64()` الشكل القياسي، بأبجدية `+` و`/` والحشو `=`، بلا مسافة ولا نهاية سطر. ولا تفك ترميز النص.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("note", "café", "color", "FF8800", "token", "aGk");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("note", List.of(Rules.string(), Rules.ascii()));
    rules.put("color", List.of(Rules.string(), Rules.hexColor()));
    rules.put("token", List.of(Rules.string(), Rules.base64()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [note, color, token]
    validator.getMessageBag().first("color");
    // The color field must be a valid hexadecimal color.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("note" to "café", "color" to "FF8800", "token" to "aGk"),
        mapOf(
            "note" to listOf(Rules.string(), Rules.ascii()),
            "color" to listOf(Rules.string(), Rules.hexColor()),
            "token" to listOf(Rules.string(), Rules.base64()),
        ),
    )
    validator.errors().fields() // [note, color, token]
    validator.getMessageBag().first("color")
    // The color field must be a valid hexadecimal color.
    ```

## startsWith وأخواتها { #starts-with }

تأخذ `startsWith` و`doesntStartWith` و`endsWith` و`doesntEndWith` نصًا حرفيًا واحدًا أو أكثر. والمطابقة حساسة لحالة الأحرف. والنص الفارغ يرمي `IllegalArgumentException`. وتعرض الرسالة النصوص، فلا تعطِها سرًّا.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("phone", "+963999", "file", "setup.exe");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("phone", List.of(Rules.string(), Rules.startsWith("+963", "+961")));
    rules.put("file", List.of(Rules.string(), Rules.doesntEndWith(".exe", ".bat")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [file]
    validator.getMessageBag().first("file");
    // The file field must not end with one of the following: .exe / .bat.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("phone" to "+963999", "file" to "setup.exe"),
        mapOf(
            "phone" to listOf(Rules.string(), Rules.startsWith("+963", "+961")),
            "file" to listOf(Rules.string(), Rules.doesntEndWith(".exe", ".bat")),
        ),
    )
    validator.errors().fields() // [file]
    validator.getMessageBag().first("file")
    // The file field must not end with one of the following: .exe / .bat.
    ```

## regex و notRegex { #regex }

تأخذ كلتاهما `java.util.regex.Pattern`، وتستعملان أعلامه (flags). وتطلب `regex` أن يطابق النمط القيمة كاملة، فلا حاجة إلى `^` و`$`. وتبحث `notRegex` في القيمة، وتفشل حين يطابق النمط أي جزء منها. فالقاعدتان ليستا عكس بعضهما: `"ab1"` يفشل في `regex` مع `[a-z]+`، ويفشل أيضًا في `notRegex` بالنمط نفسه.

=== "Java"
    ```java
    import java.util.regex.Pattern;

    Map<String, Object> input = Map.of("sku", "AB-12", "code", "ab1", "title", "ab1");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("sku", List.of(Rules.string(), Rules.regex(Pattern.compile("[A-Z]{2}-[0-9]+"))));
    rules.put("code", List.of(Rules.string(), Rules.regex(Pattern.compile("[a-z]+"))));
    rules.put("title", List.of(Rules.string(), Rules.notRegex(Pattern.compile("[0-9]"))));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [code, title]
    validator.getMessageBag().first("code");
    // The code field format is invalid.
    ```
=== "Kotlin"
    ```kotlin
    import java.util.regex.Pattern

    val validator = ValidatorFactory().make(
        mapOf("sku" to "AB-12", "code" to "ab1", "title" to "ab1"),
        mapOf(
            "sku" to listOf(Rules.string(), Rules.regex(Pattern.compile("[A-Z]{2}-[0-9]+"))),
            "code" to listOf(Rules.string(), Rules.regex(Pattern.compile("[a-z]+"))),
            "title" to listOf(Rules.string(), Rules.notRegex(Pattern.compile("[0-9]"))),
        ),
    )
    validator.errors().fields() // [code, title]
    validator.getMessageBag().first("code")
    // The code field format is invalid.
    ```

**تنبيه:** يقرأ Android بعض الأنماط بطريقة تختلف عن JDK. فهناك تشمل `\d` و`\w` و`\s` و`Pattern.CASE_INSENSITIVE` نظم كتابة أخرى أيضًا. اكتب `[0-9]` حين تقصد أرقام ASCII، واذكر الحروف أو المسافات التي تقصدها بالطريقة نفسها. ويختلف `\b` بجانب حرف من خارج ASCII، مثل `é`، بين إصدارات Java أيضًا، فقد يعطي النمط نفسه نتيجة مختلفة على Java 17 وJava 21.

وقد يستنفد النص الطويل جدًا المكدّس (stack) أثناء مطابقة النمط. وعندها تُفشل القاعدة الحقل، ومنها `notRegex`. ويختلف الطول الذي يحدث عنده ذلك بين المنصات والخيوط (threads)، فقد ينجح نص طويل في مكان ويفشل في آخر، ومثال ذلك أن يفشل أبكر على Android. ولا يوقَف النمط البطيء بسبب التراجع (backtracking). فحدِّد طول الإدخال القادم من العميل، مثلًا بوضع [`bail()`](rules.md#stops-on-failure) و[`max`](size-rules.md#size) قبل النمط.

## الأخطاء { #errors }

قواعد هذه الصفحة تعمل على حقل، لذا ترفضها [`after`](validator.md#after) بالرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). ونمط أو نص أو مصفوفة `null` يرمي `NullPointerException`، والنص الفارغ المعطى لقاعدة من قواعد `startsWith` يرمي `IllegalArgumentException`.
