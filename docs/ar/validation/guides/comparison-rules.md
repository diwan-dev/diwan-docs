# قواعد المقارنة { #comparison-rules }

تحكم هذه القواعد على قيمة الحقل كما أُرسلت: تطلب `accepted` و`declined` موافقة أو رفضًا، وتقارن `same` و`different` و`confirmed` الحقل بحقل آخر. ولا تقرأ أبدًا القيمة التي تحوّلها [قاعدة النوع](type-rules.md).

## accepted و declined { #accepted }

تطلب `accepted()` موافقة، مثل خانة الشروط المؤشَّرة. وتطلب `declined()` رفضًا.

| القاعدة | القيم التي تنجح | `ruleName()` | الرسالة |
|---|---|---|---|
| `accepted()` | `true`، أو العدد 1، أو النص `"yes"` أو `"on"` أو `"true"` أو `"1"` | `accepted` | The terms field must be accepted. |
| `declined()` | `false`، أو العدد 0، أو النص `"no"` أو `"off"` أو `"false"` أو `"0"` | `declined` | The ads field must be declined. |

كل ما عدا ذلك يفشل، ومنه الحقل المفقود و`null` والنص الفارغ والنص الذي كله مسافات. ويجب أن يكون النص مطابقًا تمامًا: فالنصان `"Yes"` و`" yes"` يفشلان. والقاعدتان [ضمنيتان](rules.md#implicit)، فلا توقفهما `Rules.nullable()`. مثلًا:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("terms", "yes");
    input.put("ads", "0");
    input.put("privacy", "Yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("terms", List.of(Rules.accepted()));
    rules.put("ads", List.of(Rules.declined()));
    rules.put("privacy", List.of(Rules.accepted()));
    rules.put("age_check", List.of(Rules.accepted()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [privacy, age_check]
    validator.getMessageBag().first("privacy");
    // The privacy field must be accepted.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("terms" to "yes", "ads" to "0", "privacy" to "Yes")

    val rules = mapOf(
        "terms" to listOf(Rules.accepted()),
        "ads" to listOf(Rules.declined()),
        "privacy" to listOf(Rules.accepted()),
        "age_check" to listOf(Rules.accepted()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [privacy, age_check]
    validator.getMessageBag().first("privacy")
    // The privacy field must be accepted.
    ```

## acceptedIf و declinedIf { #accepted-if }

تطلب `acceptedIf(other, value, more...)` و`declinedIf(other, value, more...)` الشيء نفسه ما دام `other` يطابق إحدى القيم. وحين لا يطابقها تنجح كل قيمة وينجح الحقل المفقود. واسماهما `accepted_if` و`declined_if`. ويُطابَق الحقل الآخر كما في [`requiredIf`](presence-rules.md#matching). مثلًا:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("type", "company", "terms", "no", "ads", "yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("terms", List.of(Rules.acceptedIf("type", "company", "shop")));
    rules.put("ads", List.of(Rules.declinedIf("type", "guest")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [terms]
    validator.getMessageBag().first("terms");
    // The terms field must be accepted when type is company / shop.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("type" to "company", "terms" to "no", "ads" to "yes")

    val rules = mapOf(
        "terms" to listOf(Rules.acceptedIf("type", "company", "shop")),
        "ads" to listOf(Rules.declinedIf("type", "guest")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [terms]
    validator.getMessageBag().first("terms")
    // The terms field must be accepted when type is company / shop.
    ```

ورسالة `declinedIf` هي `The ads field must be declined when type is guest.`

### بجانب booleanValue { #accepted-boolean }

تقبل `accepted()` و[`booleanValue()`](type-rules.md#boolean) كلمات مختلفة. فالنصان `"yes"` و`"on"` ينجحان في `accepted()` ويفشلان في `booleanValue()`؛ ومثلهما `"no"` و`"off"` بجانب `declined()`. مثلًا:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("terms", "yes"),
            Map.of("terms", List.of(Rules.accepted(), Rules.booleanValue())));
    validator.getMessageBag().first("terms");
    // The terms field must be true or false.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("terms" to "yes"),
        mapOf("terms" to listOf(Rules.accepted(), Rules.booleanValue())),
    )
    validator.getMessageBag().first("terms")
    // The terms field must be true or false.
    ```

## same و different { #same-different }

تطلب `same(other)` قيمة حقل آخر. وتطلب `different(other, more...)` قيمة لا يحملها أي حقل من الحقول المسمّاة.

| القاعدة | يفشل الحقل حين | `ruleName()` | الرسالة |
|---|---|---|---|
| `same(other)` | يكون `other` مفقودًا أو له قيمة أخرى | `same` | The email_repeat field must match email. |
| `different(other, more...)` | يوجد حقل مسمّى بالقيمة نفسها | `different` | The backup field must be different from email / phone. |

تتخطى `different` الحقل المسمّى المفقود. هنا لم يُرسل `phone`، والعددان 5 و5L [قيمة واحدة](#same-value):

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("email", "ada@example.com");
    input.put("email_repeat", "ada@example.org");
    input.put("backup", "ada@example.com");
    input.put("count", 5);
    input.put("total", 5L);

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("email_repeat", List.of(Rules.same("email")));
    rules.put("backup", List.of(Rules.different("email", "phone")));
    rules.put("total", List.of(Rules.same("count")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [email_repeat, backup]
    validator.getMessageBag().first("backup");
    // The backup field must be different from email / phone.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "email" to "ada@example.com", "email_repeat" to "ada@example.org",
        "backup" to "ada@example.com", "count" to 5, "total" to 5L,
    )

    val rules = mapOf(
        "email_repeat" to listOf(Rules.same("email")),
        "backup" to listOf(Rules.different("email", "phone")),
        "total" to listOf(Rules.same("count")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [email_repeat, backup]
    validator.getMessageBag().first("backup")
    // The backup field must be different from email / phone.
    ```

## confirmed { #confirmed }

تطلب `confirmed()` أن تُكتب القيمة مرتين. تقرأ الحقل الذي يحمل الاسم نفسه زائد `_confirmation`، فيُقارن `password` بـ `password_confirmation`. وتقرأ `confirmed(name)` الحقل الذي تسمّيه. ويُبلَّغ عن الاثنتين في الحقل الذي يحمل القاعدة، بالاسم `confirmed` وبالرسالة `The password field confirmation does not match.` مثلًا:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("password", "correct-horse");
    input.put("password_confirmation", "correct-house");
    input.put("pin", "1234");
    input.put("pin_again", "1234");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("password", List.of(Rules.confirmed()));
    rules.put("pin", List.of(Rules.confirmed("pin_again")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [password]
    validator.getMessageBag().first("password");
    // The password field confirmation does not match.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "password" to "correct-horse", "password_confirmation" to "correct-house",
        "pin" to "1234", "pin_again" to "1234",
    )

    val rules = mapOf(
        "password" to listOf(Rules.confirmed()),
        "pin" to listOf(Rules.confirmed("pin_again")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [password]
    validator.getMessageBag().first("password")
    // The password field confirmation does not match.
    ```

حقل التأكيد المفقود يُفشل القاعدة، ولو كانت القيمة `null`. وللسماح بقيمة `null` أضف [`Rules.nullable()`](rules.md#allows-null)؛ عندها تنجح `null` مهما كان في حقل التأكيد:

=== "Java"
    ```java
    Map<String, Object> input = Collections.singletonMap("password", null);

    Validator strict = new ValidatorFactory().make(
            input, Map.of("password", List.of(Rules.confirmed())));
    strict.fails(); // true

    Validator optional = new ValidatorFactory().make(
            input, Map.of("password", List.of(Rules.nullable(), Rules.confirmed())));
    optional.fails(); // false
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("password" to null)

    val strict = ValidatorFactory().make(
        input, mapOf("password" to listOf(Rules.confirmed())),
    )
    strict.fails() // true

    val optional = ValidatorFactory().make(
        input, mapOf("password" to listOf(Rules.nullable(), Rules.confirmed())),
    )
    optional.fails() // false
    ```

على `users.*.password` تقرأ `confirmed()` الحقل `password_confirmation` للمستخدم نفسه.

**تحذير:** لا تعمل `confirmed()` على مفتاح قاعدة ينتهي بنجمة، مثل `tags.*`. ليس في المفتاح اسم تُضاف إليه `_confirmation`، فترفض `make` و`sometimes` القاعدة. استخدم `confirmed(name)` هناك.

## ما الذي يُقارن { #compared }

تصح هذه النقاط على `same` و`different` و`confirmed`:

- **القيم كما أُرسلت.** الطرفان قيمتا إدخال. ومع `integer()` على الحقلين يبقى `"05"` و`"5"` غير متساويين.
- **النوع مهم.** `"5"` و5 قيمتان مختلفتان، فتنجح `different` إذا أرسل العميل المحتوى نفسه بنوع آخر. أعطِ الحقلين [قاعدة نوع](type-rules.md) مثل `string()`.
- **الحقل المفقود الذي يحمل القاعدة** لا يُفحص، لأن القواعد الثلاث ليست ضمنية. أضف [`required()`](presence-rules.md#basic) لتطلبه.
- **الحقل الآخر المفقود** يُفشل `same` و`confirmed`، وتتخطاه `different`.
- **‏`null`** في الحقلين قيمة واحدة. وتسمح `nullable()` بنجاح `null` في الحقل الذي يحمل القاعدة.
- **النص الفارغ والنص الذي كله مسافات** يُقارنان كنص.
- **الأسماء** مسارات، تُكتب كما في [`requiredWith`](presence-rules.md#required-if). وتأخذ `*` العنصر نفسه الذي في مفتاح القاعدة. والنقطة تعني التداخل دائمًا، فالمفتاح الذي يحوي نقطة يُقرأ مفقودًا: عندها تفشل `same` وتنجح `different`.

### القيمة نفسها { #same-value }

| القيمتان | قيمة واحدة؟ |
|---|---|
| 5 و`5L`؛ و`1.0` و`BigDecimal` بقيمة 1.00؛ و-0.0 و0.0 | نعم |
| `[5]` و`[5L]` | نعم |
| `"05"` و`"5"`؛ و`"5"` و5؛ و`"true"` و`true` | لا |
| قائمة و map | لا |
| مصفوفتا Java بمحتوى متساوٍ | لا |

تُقارن الأعداد بقيمتها: `Byte` و`Short` و`Integer` و`Long` و`BigInteger` و`BigDecimal` و`Float` و`Double`. والنص لا يساوي عددًا ولا قيمة منطقية أبدًا. وتُقارن القوائم عنصرًا عنصرًا بالترتيب، وتُقارن الـ maps بالحجم والمفاتيح بأي ترتيب، وكلتاهما على كل عمق؛ وتُقارن مفاتيح الـ map بـ `equals`. وكل قيمة أخرى تُقارن بـ `equals`، ومثلها `NaN` واللانهاية والعدد الذي تزيد أرقامه على 1000 أو يتجاوز مقياسه (scale) 1000. وتُقارن البيانات العميقة بكامل عمقها، لذلك [قيّد عمق الإدخال غير الموثوق](validator.md#untrusted-input).

## كلمات المرور والأخطاء { #passwords }

تحتفظ `confirmed()` الفاشلة، مثل كل قاعدة فاشلة، بقيمة الإدخال كما أُرسلت: فيحمل `errors().field("password").first().get().input()` كلمة المرور. لا تسجّل أخطاء حقل كلمة المرور في السجلات ولا تُسلسلها (serialize).

## الأخطاء { #errors }

تعمل كل قواعد هذه الصفحة على حقل، لذلك ترفضها [`after`](validator.md#after). وتطلق قاعدةُ `after`، والاسمُ الذي نجومه أكثر من نجوم مفتاح القاعدة، و`confirmed()` على مفتاح ينتهي بنجمة، الرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). والاسم `null` يرمي `NullPointerException`؛ والاسم الفارغ أو الذي فيه مقطع فارغ يرمي `IllegalArgumentException`.
