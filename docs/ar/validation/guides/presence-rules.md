# قواعد الوجود { #presence-rules }

تفحص قاعدة الوجود (presence rule) هل يحمل الإدخال حقلًا ما وهل له قيمة. يكون الحقل مفقودًا حين لا يحمله الإدخال. والحقل الذي يحمل `null` ليس مفقودًا. وتعطي `Rules` كل هذه القواعد، و[قواعد المنع](#prohibited) التي ترفض القيمة، و[`requiredArrayKeys`](#array-keys) لمفاتيح الـ map.

## present وmissing وfilled وrequired { #basic }

| القاعدة | مفقود | `null` | `""` | قيمة مثل `"a"` أو `0` أو `false` |
|---|---|---|---|---|
| `Rules.present()` | تفشل | تنجح | تنجح | تنجح |
| `Rules.missing()` | تنجح | تفشل | تفشل | تفشل |
| `Rules.filled()` | تنجح | تفشل | تفشل | تنجح |
| `Rules.required()` | تفشل | تفشل | تفشل | تنجح |

بالنسبة إلى `filled` و`required`، تكون القيمة فارغة حين تكون `null`، أو نصًا خاليًا، أو map فارغة، أو collection فارغة، أو مصفوفة Java طولها 0. والنص خالٍ حين يكون `""` أو لا يحوي إلا مسافات بيضاء وعلامات الاتجاه U+200E وU+200F وU+061C والمحرف U+0000. وكل قيمة أخرى تنجح، ومنها `0` و`false`.

المسافات غير القابلة للكسر (non-breaking spaces)، مثل U+00A0، تُعد هنا مسافات بيضاء، فالنص الذي لا يحوي غيرها فارغ. أما `Optional.empty()` و`StringBuilder` الفارغ فليسا فارغين.

| القاعدة | `ruleName()` | الرسالة |
|---|---|---|
| `present()` | `present` | The name field must be present. |
| `missing()` | `missing` | The id field must be missing. |
| `filled()` | `filled` | The note field must have a value. |
| `required()` | `required` | The name field is required. |

لتطلب حقلًا له قيمة، استعمل `required()`:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.required()));
    rules.put("note", List.of(Rules.filled()));
    rules.put("id", List.of(Rules.missing()));

    Validator validator = new ValidatorFactory().make(Map.of("note", "  ", "id", 7), rules);
    validator.errors().fields(); // [name, note, id]
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val rules = mapOf(
        "name" to listOf(Rules.required()),
        "note" to listOf(Rules.filled()),
        "id" to listOf(Rules.missing()),
    )

    val validator: Validator = ValidatorFactory().make(mapOf("note" to "  ", "id" to 7), rules)
    validator.errors().fields() // [name, note, id]
    ```

## قواعد تنظر إلى حقل آخر { #other-field }

تتصرف هذه القواعد مثل `present()` أو `missing()` فقط ما دام شرط ما متحققًا. وحين لا يتحقق، تُنجح كل قيمة والحقل المفقود، وتعمل بقية قواعد الحقل كالمعتاد.

| القاعدة | يجب أن يكون الحقل | ما دام | `ruleName()` |
|---|---|---|---|
| `presentIf(other, value, more...)` | موجودًا | `other` يطابق إحدى القيم | `present_if` |
| `presentUnless(other, value, more...)` | موجودًا | `other` لا يطابق أيًا من القيم | `present_unless` |
| `presentWith(other, more...)` | موجودًا | حقل واحد على الأقل من الحقول المسمّاة موجود | `present_with` |
| `presentWithAll(other, more...)` | موجودًا | كل الحقول المسمّاة موجودة | `present_with_all` |
| `missingIf(other, value, more...)` | مفقودًا | `other` يطابق إحدى القيم | `missing_if` |
| `missingUnless(other, value, more...)` | مفقودًا | `other` لا يطابق أيًا من القيم | `missing_unless` |
| `missingWith(other, more...)` | مفقودًا | حقل واحد على الأقل من الحقول المسمّاة موجود | `missing_with` |
| `missingWithAll(other, more...)` | مفقودًا | كل الحقول المسمّاة موجودة | `missing_with_all` |

لا تسأل قواعد `With` هذه إلا هل يحمل الإدخال الحقول المسمّاة، فالحقل الذي يحمل `null` يُحسب. في هذا النموذج (form) يجب أن تعطي الشركة اسمها، ورقم الهاتف يحتاج إلى حقل `phone_code`، ولا يُسمح بـ `coupon` مع `voucher`:

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "type", "company", "phone", "5550100", "voucher", "SPRING", "coupon", "TEN");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("type", List.of(Rules.present(), Rules.string()));
    rules.put("company", List.of(Rules.presentIf("type", "company"), Rules.string()));
    rules.put("phone_code", List.of(Rules.presentWith("phone"), Rules.string()));
    rules.put("coupon", List.of(Rules.missingWith("voucher")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [company, phone_code, coupon]
    validator.getMessageBag().first("company");
    // The company field must be present when type is company.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "type" to "company", "phone" to "5550100", "voucher" to "SPRING", "coupon" to "TEN",
    )

    val rules = mapOf(
        "type" to listOf(Rules.present(), Rules.string()),
        "company" to listOf(Rules.presentIf("type", "company"), Rules.string()),
        "phone_code" to listOf(Rules.presentWith("phone"), Rules.string()),
        "coupon" to listOf(Rules.missingWith("voucher")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [company, phone_code, coupon]
    validator.getMessageBag().first("company")
    // The company field must be present when type is company.
    ```

الرسالتان الأخريان هما `The phone_code field must be present when phone is present.` و`The coupon field must be missing when voucher is present.`

## مطلوب ما دام الشرط متحققًا { #required-if }

تتصرف هذه القواعد مثل `required()` ما دام شرط ما متحققًا. وحين لا يتحقق، تُنجح كل قيمة والحقل المفقود.

| القاعدة | يكون الحقل مطلوبًا ما دام | `ruleName()` | الرسالة |
|---|---|---|---|
| `requiredIf(other, value, more...)` | `other` يطابق إحدى القيم | `required_if` | The company field is required when type is company. |
| `requiredUnless(other, value, more...)` | `other` لا يطابق أيًا من القيم | `required_unless` | The phone field is required unless type is guest. |
| `requiredIfAccepted(other)` | `other` [مقبول](#accepted) | `required_if_accepted` | The email field is required when newsletter is accepted. |
| `requiredIfDeclined(other)` | `other` [مرفوض](#accepted) | `required_if_declined` | The reason field is required when terms is declined. |
| `requiredWith(other, more...)` | حقل واحد على الأقل من الحقول المسمّاة له قيمة | `required_with` | The code field is required when phone / fax has a value. |
| `requiredWithAll(other, more...)` | كل الحقول المسمّاة لها قيمة | `required_with_all` | The code field is required when phone / fax have a value. |
| `requiredWithout(other, more...)` | حقل واحد على الأقل من الحقول المسمّاة بلا قيمة | `required_without` | The email field is required when phone / fax has no value. |
| `requiredWithoutAll(other, more...)` | لا قيمة لأي حقل من الحقول المسمّاة | `required_without_all` | The email field is required when none of phone / fax has a value. |

مع اسم واحد، تنتهي رسالة `requiredWithAll` بـ `has a value.`، وتنتهي رسالة `requiredWithoutAll` بـ `when phone has no value.`

في هذا النموذج (form) يجب أن تعطي الشركة اسمها، ورقم الهاتف يحتاج إلى `phone_code`، والنشرة البريدية تحتاج إلى `email`، ويكون `address` مطلوبًا ما لم تكن للحقلين `city` و`street` قيمة، ولا يكون `fax` مطلوبًا إلا حين لا يوجد هاتف ولا بريد:

=== "Java"
    ```java
    Map<String, Object> input =
            Map.of("type", "company", "phone", "5550100", "newsletter", "yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("company", List.of(Rules.requiredIf("type", "company"), Rules.string()));
    rules.put("phone_code", List.of(Rules.requiredWith("phone"), Rules.string()));
    rules.put("email", List.of(Rules.requiredIfAccepted("newsletter"), Rules.string()));
    rules.put("address", List.of(Rules.requiredWithout("city", "street")));
    rules.put("fax", List.of(Rules.requiredWithoutAll("phone", "email")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [company, phone_code, email, address]
    validator.getMessageBag().first("company");
    // The company field is required when type is company.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("type" to "company", "phone" to "5550100", "newsletter" to "yes")

    val rules = mapOf(
        "company" to listOf(Rules.requiredIf("type", "company"), Rules.string()),
        "phone_code" to listOf(Rules.requiredWith("phone"), Rules.string()),
        "email" to listOf(Rules.requiredIfAccepted("newsletter"), Rules.string()),
        "address" to listOf(Rules.requiredWithout("city", "street")),
        "fax" to listOf(Rules.requiredWithoutAll("phone", "email")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [company, phone_code, email, address]
    validator.getMessageBag().first("company")
    // The company field is required when type is company.
    ```

الرسائل الأخرى هي `The phone_code field is required when phone has a value.` و`The email field is required when newsletter is accepted.` و`The address field is required when city / street has no value.`

### تسأل With وWithout عن قيمة { #with-without }

يكون للحقل قيمة حين يكون موجودًا وغير فارغ. فالحقل `phone` الذي يحمل `null` موجود عند `presentWith("phone")`، فتطلب حقلها، لكنه بلا قيمة عند `requiredWith("phone")`، فلا تطلبه.

| `phone` | تطلب `requiredWith("phone")` حقلها | تطلب `requiredWithout("phone")` حقلها |
|---|---|---|
| مفقود | لا | نعم |
| `null` | لا | نعم |
| `""` | لا | نعم |
| `0` | نعم | لا |
| `false` | نعم | لا |

### مقبول ومرفوض { #accepted }

| الحقل الآخر | حين يحمل |
|---|---|
| مقبول | `true`، أو العدد 1، أو النص `"true"` أو `"1"` أو `"yes"` أو `"on"` |
| مرفوض | `false`، أو العدد 0، أو النص `"false"` أو `"0"` أو `"no"` أو `"off"` |

يجوز أن يكون العدد من أي صنف مذكور تحت [التطابق](#matching)، فيُحسب `1L` و`1.0` مثل 1. ويجب أن يكون النص مطابقًا تمامًا: فالنصوص `"Yes"` و`"TRUE"` و`" yes"` و`"01"` و`"1.0"` ليست مقبولة ولا مرفوضة، وكذلك الحقل المفقود و`null`. ويقرأ الشرط نص الإدخال، فالنص `"01"` ينجح في `integer()` على الحقل الآخر ومع ذلك لا يكون مقبولًا.

وتطلب [القاعدتان `accepted()` و`declined()`](comparison-rules.md#accepted) هذه القيم نفسها من حقلهما.

## الحقول الممنوعة { #prohibited }

ترفض هذه القواعد القيمة. ينجح الحقل المفقود، وكذلك القيمة الفارغة: `null`، أو النص الخالي، أو map فارغة، أو collection فارغة، أو مصفوفة Java طولها 0، كما في [`filled` و`required`](#basic). وكل قيمة أخرى تفشل، ومنها `0` و`false` و`[""]` والـ map التي فيها مدخل قيمته `""` و`Optional.empty()` و`StringBuilder` الفارغ.

| القاعدة | يفشل الحقل حين تكون له قيمة و | `ruleName()` | الرسالة |
|---|---|---|---|
| `prohibited()` | دائمًا | `prohibited` | The id field is prohibited. |
| `prohibitedIf(other, value, more...)` | `other` يطابق إحدى القيم | `prohibited_if` | The company field is prohibited when type is guest / bot. |
| `prohibitedUnless(other, value, more...)` | `other` لا يطابق أيًا من القيم | `prohibited_unless` | The discount field is prohibited unless type is member. |
| `prohibitedIfAccepted(other)` | `other` [مقبول](#accepted) | `prohibited_if_accepted` | The coupon field is prohibited when sale is accepted. |
| `prohibitedIfDeclined(other)` | `other` [مرفوض](#accepted) | `prohibited_if_declined` | The reason field is prohibited when sale is declined. |
| `prohibits(other, more...)` | حقل واحد على الأقل من الحقول المسمّاة له قيمة | `prohibits` | The email field prohibits phone / fax from having a value. |

تُفشل `prohibits` حقلها هي، لا الحقول المسمّاة. وحين لا يتحقق الشرط تنجح كل قيمة والحقل المفقود، وتعمل بقية قواعد الحقل كالمعتاد.

في هذا النموذج (form) لا يأخذ `id` أي قيمة، ولا يعطي الضيف ولا الـ bot قيمة `company`، ولا يعطي `discount` إلا العضو، ولا يأخذ التخفيض (sale) `coupon`، ويمنع `email` الحقلين `phone` و`fax`. وينجح `note` الخالي لأنه فارغ:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("id", 7);
    input.put("type", "guest");
    input.put("company", "Acme");
    input.put("discount", 0);
    input.put("sale", "yes");
    input.put("coupon", "TEN");
    input.put("reason", "gift");
    input.put("email", "ada@example.com");
    input.put("phone", "5550100");
    input.put("note", "  ");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("id", List.of(Rules.prohibited()));
    rules.put("company", List.of(Rules.prohibitedIf("type", "guest", "bot")));
    rules.put("discount", List.of(Rules.prohibitedUnless("type", "member")));
    rules.put("coupon", List.of(Rules.prohibitedIfAccepted("sale")));
    rules.put("reason", List.of(Rules.prohibitedIfDeclined("sale")));
    rules.put("email", List.of(Rules.prohibits("phone", "fax")));
    rules.put("note", List.of(Rules.prohibited()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [id, company, discount, coupon, email]
    validator.getMessageBag().first("company");
    // The company field is prohibited when type is guest / bot.
    validator.getMessageBag().first("email");
    // The email field prohibits phone / fax from having a value.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "id" to 7, "type" to "guest", "company" to "Acme", "discount" to 0, "sale" to "yes",
        "coupon" to "TEN", "reason" to "gift", "email" to "ada@example.com",
        "phone" to "5550100", "note" to "  ",
    )

    val rules = mapOf(
        "id" to listOf(Rules.prohibited()),
        "company" to listOf(Rules.prohibitedIf("type", "guest", "bot")),
        "discount" to listOf(Rules.prohibitedUnless("type", "member")),
        "coupon" to listOf(Rules.prohibitedIfAccepted("sale")),
        "reason" to listOf(Rules.prohibitedIfDeclined("sale")),
        "email" to listOf(Rules.prohibits("phone", "fax")),
        "note" to listOf(Rules.prohibited()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [id, company, discount, coupon, email]
    validator.getMessageBag().first("company")
    // The company field is prohibited when type is guest / bot.
    validator.getMessageBag().first("email")
    // The email field prohibits phone / fax from having a value.
    ```

لا يبلّغ الحقل إلا بالمنع، ولو كانت قيمته ستفشل أيضًا في قاعدة نوعه. فمع `integer()` على الحقل نفسه لا يعطي النص `"abc"` إلا رسالة المنع. وكذلك `prohibits`: فحين تصبح الحقول الأخرى فارغة يفشل النص نفسه لأنه ليس عددًا صحيحًا.

### prohibited أم missing { #prohibited-or-missing }

ترفض `missing()` المفتاح نفسه. أما `prohibited()` فتسمح بالمفتاح ذي القيمة الفارغة، وتبقى تلك القيمة في `validated()`. وللحقل الذي لا يجوز للعميل أن يضبطه، مثل `role`، استعمل `missing()`.

تنجح القاعدتان حين لا يجد مفتاحهما أي حقل، فتحقق من أمرين:

- **الأب.** حين تكون `user` نصًا لا يوجد `user.role` ليُرفض. أعط الأب `array()` أو `list()` أو `arrayKeys(...)`. فالقاعدة `required()` وحدها تقبل أي قيمة.
- **مفاتيح map من نوع `Integer`.** لا يصل `items.1.id` إلى عنصر المفتاح 1 من نوع `Integer`، فلا يُرفض شيء هناك. ضع القاعدة على `items.*.id`. انظر [النجمة والفهرس معًا](nested-data.md#star-and-index).

القيمة الفارغة التي تنجح في `prohibited()` تظل تُفحص بقاعدة نوع الحقل، فتُفشل `integer()` النص `""`:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("role", "", "count", "");

    Validator kept = new ValidatorFactory().make(
            input, Map.of("role", List.of(Rules.prohibited())));
    kept.validated(); // {role=}

    Validator refused = new ValidatorFactory().make(
            input, Map.of("role", List.of(Rules.missing())));
    refused.getMessageBag().first("role");
    // The role field must be missing.

    Validator typed = new ValidatorFactory().make(
            input, Map.of("count", List.of(Rules.prohibited(), Rules.integer())));
    typed.getMessageBag().first("count");
    // The count field must be an integer.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("role" to "", "count" to "")

    val kept: Validator = ValidatorFactory().make(
        input, mapOf("role" to listOf(Rules.prohibited())),
    )
    kept.validated() // {role=}

    val refused: Validator = ValidatorFactory().make(
        input, mapOf("role" to listOf(Rules.missing())),
    )
    refused.getMessageBag().first("role")
    // The role field must be missing.

    val typed: Validator = ValidatorFactory().make(
        input, mapOf("count" to listOf(Rules.prohibited(), Rules.integer())),
    )
    typed.getMessageBag().first("count")
    // The count field must be an integer.
    ```

## المفاتيح المطلوبة في map { #array-keys }

تُنجح `Rules.requiredArrayKeys(first, more...)` الـ map التي تحمل كل مفتاح مسمّى. اسمها `required_array_keys` ورسالتها `The address field must contain entries for: city / zip.`

- كل قيمة ليست map تفشل بتلك الرسالة، ومنها القائمة و`null`. ومع [`nullable()`](rules.md#allows-null) على الحقل لا تُفحص `null` الموجودة.
- الاسم هو المفتاح بحرفه: `a.b` مفتاح واحد، لا `b` داخل `a`. ولا يطابقه إلا مفتاح من نوع `String`.
- المفتاح الذي يحمل `null` يُحسب، والمفاتيح الزائدة تنجح.
- القاعدة ليست ضمنية، فلا تفحص الحقل المفقود. ضع `required()` بجانبها حين يجب أن يكون الحقل نفسه موجودًا.
- ليست قاعدة نوع، فيجوز أن تقف بجانب `array()` أو `arrayKeys(...)`.
- الاسم المعطى مرتين يُحسب مرة واحدة. وتظهر الأسماء في الرسالة، فلا يجوز أن يكون أي منها سرًّا.

=== "Java"
    ```java
    Map<String, Object> address = new LinkedHashMap<>();
    address.put("city", "Homs");
    address.put("zip", null);
    Map<String, Object> input =
            Map.of("address", address, "billing", Map.of("city", "Homs"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(
            Rules.required(), Rules.array(), Rules.requiredArrayKeys("city", "zip")));
    rules.put("billing", List.of(Rules.requiredArrayKeys("city", "zip")));
    rules.put("shipping", List.of(Rules.requiredArrayKeys("city")));
    rules.put("delivery", List.of(Rules.required(), Rules.requiredArrayKeys("city")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [billing, delivery]
    validator.getMessageBag().first("billing");
    // The billing field must contain entries for: city / zip.
    validator.getMessageBag().first("delivery");
    // The delivery field is required.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "address" to mapOf("city" to "Homs", "zip" to null),
        "billing" to mapOf("city" to "Homs"),
    )

    val rules = mapOf(
        "address" to listOf(
            Rules.required(), Rules.array(), Rules.requiredArrayKeys("city", "zip"),
        ),
        "billing" to listOf(Rules.requiredArrayKeys("city", "zip")),
        "shipping" to listOf(Rules.requiredArrayKeys("city")),
        "delivery" to listOf(Rules.required(), Rules.requiredArrayKeys("city")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [billing, delivery]
    validator.getMessageBag().first("billing")
    // The billing field must contain entries for: city / zip.
    validator.getMessageBag().first("delivery")
    // The delivery field is required.
    ```

## العنصر نفسه تحت النجمة { #same-item }

تمثل `*` في الاسم العنصر نفسه الذي تمثله في مفتاح القاعدة. ففي `items.*.code` يكون الاسم `items.*.type` هو نوع العنصر نفسه:

=== "Java"
    ```java
    Map<String, Object> input =
            Map.of("items", List.of(Map.of("type", "gift"), Map.of("type", "book")));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items", List.of(Rules.present(), Rules.list()));
    rules.put("items.*.type", List.of(Rules.present(), Rules.string()));
    rules.put("items.*.code",
            List.of(Rules.presentIf("items.*.type", "gift"), Rules.string()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [items.0.code]
    validator.getMessageBag().first("items.0.code");
    // The items.0.code field must be present when items.*.type is gift.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("items" to listOf(mapOf("type" to "gift"), mapOf("type" to "book")))

    val rules = mapOf(
        "items" to listOf(Rules.present(), Rules.list()),
        "items.*.type" to listOf(Rules.present(), Rules.string()),
        "items.*.code" to
            listOf(Rules.presentIf("items.*.type", "gift"), Rules.string()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [items.0.code]
    validator.getMessageBag().first("items.0.code")
    // The items.0.code field must be present when items.*.type is gift.
    ```

القاعدة على `items.*.code` لا تفحص شيئًا حين يكون `items` مفقودًا أو فارغًا أو ليس قائمة ولا map، لأنه لا يوجد عنصر يُفحص. فأعط `items` قواعده الخاصة، مثل `present()` و`list()`. ولترفض القائمة الفارغة أيضًا أضف `filled()`.

لا يجوز أن يحمل الاسم نجومًا أكثر من نجوم مفتاح القاعدة. الاسم الذي فيه نجوم أكثر خطأ في القاعدة: فترمي `make` و`sometimes` الاستثناء `DiwanContractsValidationRuleMisplacedException`، ورمزه `VALIDATION_RULE_MISPLACED`.

## كيف تتطابق القيمة المعطاة { #matching }

تقارن `presentIf` و`presentUnless` و`missingIf` و`missingUnless` و`requiredIf` و`requiredUnless` و`prohibitedIf` و`prohibitedUnless` قيمة الحقل الآخر بالقيم التي تعطيها:

| القيمة المعطاة | نص | عدد | Boolean | `null` | حقل مفقود |
|---|---|---|---|---|---|
| `5` | نص عدد قيمته 5، مثل `"5"` أو `"05"` أو `"5.0"` | قيمة 5، من أحد أصناف الأعداد المذكورة أدناه | لا | لا | لا |
| `"5"` | `"5"` فقط | قيمة 5 | لا | لا | لا |
| `true` | `"true"` أو `"1"` | قيمة 1 | `true` | لا | لا |
| `null` | لا | لا | لا | نعم | نعم |

- تتطابق `false` مثل `true`، مع `"false"` و`"0"` والعدد 0 و`false`.
- يُقارن النص بالسلسلة المعطاة حرفًا بحرف، وحالة الأحرف مهمة. والسلسلة المعطاة `"true"` أو `"false"` تطابق أيضًا تلك القيمة من النوع Boolean.
- نص العدد الذي يُقارن بعدد معطى يُقرأ عددًا: تُحذف المسافات البيضاء وعلامات الاتجاه من طرفيه، وتُحسب أرقام الكتابات الأخرى.
- القائمة والـ map وأي كائن آخر في الإدخال لا تطابق شيئًا، وكذلك العدد الذي يتجاوز `NumericRule.DEFAULT_MAX_LIMIT`.
- يجب أن تكون القيمة المعطاة `null` أو `String` أو `Boolean` أو عددًا: `Byte` أو `Short` أو `Integer` أو `Long` أو `BigInteger` أو `BigDecimal` أو `Float` أو `Double`. وأي صنف آخر، وNaN، واللانهاية، والعدد الذي يتجاوز الحد، تجعل دالة القاعدة ترمي `IllegalArgumentException`.
- لتعطي `null` قيمةً إضافية وحيدة في Java، اكتب `(Object) null`.

لا يطابق الحقل المفقود إلا `null` المعطاة. لذلك تطلب `presentUnless("type", "guest")` و`requiredUnless("type", "guest")` الحقل أيضًا حين يكون `type` مفقودًا، وترفضه `missingUnless("type", "guest")` حينئذ. وترفض `prohibitedUnless("type", "guest")` القيمة حينئذ.

ولهذا تطابق `null` المعطاة في `requiredIf` القيمة `null` والحقل المفقود، وكذلك التي في `prohibitedIf`:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("reason", List.of(Rules.requiredIf("coupon", null)));
    rules.put("note", List.of(Rules.requiredIf("coupon", "none", (Object) null)));

    Validator validator = new ValidatorFactory().make(Map.of(), rules);
    validator.errors().fields(); // [reason, note]
    validator.getMessageBag().first("reason");
    // The reason field is required when coupon is empty.
    validator.getMessageBag().first("note");
    // The note field is required when coupon is none / empty.
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "reason" to listOf(Rules.requiredIf("coupon", null)),
        "note" to listOf(Rules.requiredIf("coupon", "none", null)),
    )

    val validator: Validator = ValidatorFactory().make(emptyMap(), rules)
    validator.errors().fields() // [reason, note]
    validator.getMessageBag().first("reason")
    // The reason field is required when coupon is empty.
    validator.getMessageBag().first("note")
    // The note field is required when coupon is none / empty.
    ```

## افحص الحقل الآخر أيضًا { #check-other-field }

يقرأ الشرط قيمة الإدخال للحقل الآخر، لا القيمة التي تحوّلها إليها قاعدة نوعه. والقيمة التي لم تتوقعها لا تطابق شيئًا: فالنص `"yes"` لا يطابق `true`، ولذلك لا تطلب `presentIf("gift", true)` الحقل. وقاعدة النوع وحدها لا تكفي، لأن `string()` تُنجح `"yes"`. وحين يجب ألا تعطّل قيمةٌ غير متوقعة الشرطَ، أضف إلى الحقل الآخر [قاعدتك الخاصة](rules.md#writing-a-rule) التي لا تقبل إلا القيم التي تنتظرها.

وللحقل الذي له قاعدة عدد أعطِ عددًا لا نصًا. تقبل `integer()` النص `"01"`، وتطابقه `missingIf("level", 1)`، أما `missingIf("level", "1")` فلا تطابقه.

في كل قاعدة تنظر إلى حقل آخر، تعني النقطة في الاسم التداخل. ولا يستطيع الشرط أن يسمّي مفتاحًا يحوي نقطة: فمثل هذا الاسم يُقرأ مفقودًا. راجع [المفاتيح المنقّطة](nested-data.md#dotted-keys).

تظهر الأسماء والقيم المعطاة في رسالة الفشل كما كتبتها، فلا يجوز أن يكون أي منها سرًّا. وحين تتعدد تُوصل بـ ` / `، وتظهر `null` أو `""` المعطاة بالكلمة `empty`. ولا تحمل الرسالة قيمة من الإدخال أبدًا.

## متى تعمل هذه القواعد { #run }

كل قواعد هذه الصفحة، ما عدا `requiredArrayKeys`، [ضمنية](rules.md#implicit):

- تعمل أيضًا للحقل المفقود.
- تعمل قبل قاعدة نوع الحقل، على قيمة الإدخال.
- فشلها يُنهي الحقل، فلا يبلّغ الحقل إلا بذلك الفشل. وتستمر بقية الحقول.
- لا تعطّلها [`Rules.nullable()`](rules.md#allows-null).
- القواعد التي تنظر إلى حقل آخر هي من نوع `FieldAwareRule`، فيجب أن يطبّق غلافها [تلك الواجهة](rules.md#field-aware) أيضًا.

و`null` أو `""` التي يحملها الإدخال وتُنجحها قاعدة وجود، مثلًا قاعدة منع أو قاعدة شرطها غير متحقق، تظل تُفحص بقاعدة النوع. فتُفشل `integer()` النص `""`، وتحتاج `null` إلى `nullable()`. ضع هذه القواعد في قائمة قواعد، في `make` أو في [`sometimes`](validator.md#sometimes). وليس لقاعدة `after` حقل، ولذلك ترفض `after` الضمنية منها بالرمز `VALIDATION_RULE_MISPLACED`.

## شروط أخرى { #other-conditions }

لشرط من نوع آخر استعمل [`sometimes`](validator.md#sometimes)، أو اكتب [قاعدة تقرأ حقولًا أخرى](rules.md#field-aware).

## الأخطاء { #errors }

ترمي دالة القاعدة `NullPointerException` للاسم `null`، و`IllegalArgumentException` للاسم الفارغ، أو الاسم الذي فيه مقطع فارغ مثل `a..b`، أو القيمة المعطاة التي لا تستطيع المقارنة بها. وترمي `requiredArrayKeys` الاستثناء `NullPointerException` لاسم المفتاح `null`؛ وهي تأخذ اسمًا واحدًا على الأقل، فالاستدعاء دون اسم لا يُترجَم (compile). والاسم الذي نجومه أكثر من نجوم مفتاح القاعدة، أو القاعدة الضمنية المعطاة لـ `after`، يرمي `VALIDATION_RULE_MISPLACED`. وتطلق القاعدة الفاشلة `VALIDATION_FAILED` من `validate()` و`validated()`. راجع [رموز الأخطاء](../reference/error-codes.md).
