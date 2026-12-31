# قواعد تحمل قواعد { #holding-rules }

بعض القواعد لا تفحص شيئًا بنفسها. هي تقرر أي قواعد أخرى تعمل، أو تشغّلها نيابة عنك:

| القاعدة | ما تفعله | اسم القاعدة |
|---|---|---|
| `Rules.onlyWhen(condition, rules...)` | تطبّق القواعد حيث يتحقق شرط فقط | القاعدة الداخلية التي فشلت |
| `Rules.forEach(callback)` | تطلب من الكود الخاص بك قواعد كل مسار | القاعدة المُرجَعة التي فشلت |
| `Rules.anyOf(entries...)` | تنجح حين تنجح مجموعة واحدة من عدة مجموعات قواعد | `any_of` |
| `Rules.onError(rule, policy)` | تقرر ماذا يصير الاستثناء المرمي | القاعدة الداخلية، أو `on_error` |

## onlyWhen { #only-when }

تضع `Rules.onlyWhen(condition, first, more...)` قواعدها في القائمة حيث يتحقق الشرط فقط. يُسأل الشرط مرة واحدة لكل مسار من مسارات القائمة، و`*` في مسار يقرؤه هي عنصر الحقل الحالي. هنا أسطر الشركة وحدها تحتاج رقمًا ضريبيًا:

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
    rules.put("lines.*.type", List.of(Rules.required()));
    rules.put("lines.*.tax_number", List.of(Rules.onlyWhen(
            fields -> "company".equals(fields.get("lines.*.type")),
            Rules.required(), Rules.string())));

    Validator missing = new ValidatorFactory().make(
            Map.of("lines", List.of(
                    Map.of("type", "person", "tax_number", "x"),
                    Map.of("type", "company"))),
            rules);
    missing.errors().fields(); // [lines.1.tax_number]

    Validator sent = new ValidatorFactory().make(
            Map.of("lines", List.of(
                    Map.of("type", "company", "tax_number", "AB12"),
                    Map.of("type", "person", "tax_number", "x"))),
            rules);
    sent.validated(); // {lines=[{type=company, tax_number=AB12}, {type=person}]}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val rules = mapOf(
        "lines.*.type" to listOf(Rules.required()),
        "lines.*.tax_number" to listOf(
            Rules.onlyWhen(
                { fields -> fields.get("lines.*.type") == "company" },
                Rules.required(), Rules.string(),
            ),
        ),
    )

    val missing = ValidatorFactory().make(
        mapOf("lines" to listOf(mapOf("type" to "person", "tax_number" to "x"), mapOf("type" to "company"))),
        rules,
    )
    missing.errors().fields() // [lines.1.tax_number]

    val sent = ValidatorFactory().make(
        mapOf(
            "lines" to listOf(
                mapOf("type" to "company", "tax_number" to "AB12"),
                mapOf("type" to "person", "tax_number" to "x"),
            ),
        ),
        rules,
    )
    sent.validated() // {lines=[{type=company, tax_number=AB12}, {type=person}]}
    ```

- يقرأ الشرط **قيم الإدخال فقط**، بـ `get` و`has`. ترمي `getCast` و`hasCast` استثناء `UnsupportedOperationException`، لأن القواعد التي تُختار قد تحوي قاعدة النوع التي يحتاجها التحويل.
- الحقل الذي لا تُختار له قاعدة **لا يظهر في `validated()`**: `tax_number` الخاص بالشخص غير موجود. ضع قاعدة بجانب `onlyWhen`، مثل `Rules.nullable()`، ليعود الحقل في كل الحالات.
- لا توجد قائمة "وإلا". اكتب `onlyWhen` ثانية بالشرط المعاكس.
- تبقى قائمة القواعد بقاعدة نوع واحدة على الأكثر لكل مسار. يجوز لاثنتين من `onlyWhen` بشرطين متعاكسين أن تحمل كل منهما قاعدة نوع، وإن انتهت الاثنتان إلى القائمة نفسها انتهى التشغيل بـ `VALIDATION_TYPE_RULE_DUPLICATE`.

!!! warning "الشرط يرى القيم كما أُرسلت"
    قاعدة النوع على حقل آخر لا تغيّر ما تعيده `get`. مع `booleanValue()` على `company`، تفوّت `Boolean.TRUE.equals(fields.get("company"))` القيم `"true"` و`"1"` و1. لقيمة بسيطة فضّل [`requiredIf`](presence-rules.md). والمسار المكتوب خطأ يُقرأ `null`، فاختبر وجهي الشرط.

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("company", List.of(Rules.booleanValue()));
    rules.put("tax_number", List.of(Rules.onlyWhen(
            fields -> Boolean.TRUE.equals(fields.get("company")), Rules.required())));

    Validator missed = new ValidatorFactory().make(Map.of("company", "1"), rules);
    missed.fails(); // false: the condition saw the text "1"

    rules.put("tax_number", List.of(Rules.requiredIf("company", true)));
    Validator asked = new ValidatorFactory().make(Map.of("company", "1"), rules);
    asked.fails(); // true
    ```
=== "Kotlin"
    ```kotlin
    val company = listOf(Rules.booleanValue())
    val onTrue = Rules.onlyWhen({ fields -> fields.get("company") == true }, Rules.required())

    val missed = ValidatorFactory().make(
        mapOf("company" to "1"),
        mapOf("company" to company, "tax_number" to listOf(onTrue)),
    )
    missed.fails() // false: the condition saw the text "1"

    val asked = ValidatorFactory().make(
        mapOf("company" to "1"),
        mapOf("company" to company, "tax_number" to listOf(Rules.requiredIf("company", true))),
    )
    asked.fails() // true
    ```

## forEach { #for-each }

تطلب `Rules.forEach(callback)` من الكود الخاص بك قواعد كل مسار. يحصل الـ callback على قيمة الإدخال (`null` حين يكون الحقل مفقودًا أو null) وعلى قيم الحقول، ويُرجع قائمة قواعد. هنا حد المبلغ يعتمد على نوع العنصر:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.type", List.of(Rules.required()));
    rules.put("items.*.amount", List.of(Rules.forEach((value, fields) ->
            "refund".equals(fields.get("items.*.type"))
                    ? List.of(Rules.integer(), Rules.max(100))
                    : List.of(Rules.required(), Rules.integer()))));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("type", "refund", "amount", "500"),
                    Map.of("type", "sale", "amount", "500"))),
            rules);
    validator.errors().fields(); // [items.0.amount]
    validator.errors().field("items.0.amount").rules(); // [max]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "items.*.type" to listOf(Rules.required()),
        "items.*.amount" to listOf(
            Rules.forEach { _, fields ->
                if (fields.get("items.*.type") == "refund") {
                    listOf(Rules.integer(), Rules.max(100))
                } else {
                    listOf(Rules.required(), Rules.integer())
                }
            },
        ),
    )

    val validator = ValidatorFactory().make(
        mapOf(
            "items" to listOf(
                mapOf("type" to "refund", "amount" to "500"),
                mapOf("type" to "sale", "amount" to "500"),
            ),
        ),
        rules,
    )
    validator.errors().fields() // [items.0.amount]
    validator.errors().field("items.0.amount").rules() // [max]
    ```

- يُستدعى الـ callback مرة لكل مسار، **وكذلك للحقل المفقود**، لأن القائمة قد تحوي `Rules.required()`.
- القائمة الفارغة تعني لا قاعدة لذلك المسار. والقائمة `null` خطأ: ترمي `NullPointerException`.
- كما في `onlyWhen`، يقرأ الـ callback قيم الإدخال فقط، والحقل الذي لا يحصل على قاعدة لا يظهر في `validated()`.
- ‏`Rules.distinct()` داخل القائمة تقارن كل مواضع مفتاح القاعدة. استعمل [`distinct().withinItem()`](set-rules.md#distinct) للمقارنة داخل عنصر واحد.
- لإعطاء قواعد لمفاتيح عنصر هو map، اكتب مفتاح قاعدة لكل منها، مثل `items.*.price`، واقرأ العنصر بـ `fields.get("items.*.type")`.

## anyOf { #any-of }

تأخذ `Rules.anyOf(first, more...)` عدة خيارات (entries) وتنجح حين ينجح **واحد** منها. تُجرَّب بالترتيب ويفوز أول ما ينجح.

### قيمة واحدة { #any-of-value }

كل خيار قائمة قواعد للقيمة. هنا `id` عدد أو UUID:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = Map.of("id", List.of(
            Rules.required(),
            Rules.anyOf(
                    List.of(Rules.integer()),
                    List.of(Rules.string(), Rules.uuid()))));

    Validator number = new ValidatorFactory().make(Map.of("id", "42"), rules);
    number.validated(); // {id=42}, a Long

    Validator neither = new ValidatorFactory().make(Map.of("id", "x"), rules);
    neither.errors().field("id").rules(); // [any_of]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "id" to listOf(
            Rules.required(),
            Rules.anyOf(
                listOf(Rules.integer()),
                listOf(Rules.string(), Rules.uuid()),
            ),
        ),
    )

    val number = ValidatorFactory().make(mapOf("id" to "42"), rules)
    number.validated() // {id=42}, a Long

    val neither = ValidatorFactory().make(mapOf("id" to "x"), rules)
    neither.errors().field("id").rules() // [any_of]
    ```

### كائن متداخل { #any-of-object }

يمكن أن يكون كل خيار أيضًا map من قوائم القواعد. عندها يفحص القيمة ككائن قائم بذاته: الأسماء فيه نسبية لذلك الكائن، والقيمة التي ليست map تُفشل الخيار. ينبغي أن تكون maps الخيارات **مرتَّبة**، مثل `LinkedHashMap`، لأن قواعدها تعمل بترتيب الـ map:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> byEmail = new LinkedHashMap<>();
    byEmail.put("type", List.of(Rules.required(), Rules.oneOf("email")));
    byEmail.put("email", List.of(Rules.required(), Rules.email()));

    Map<String, List<ValidationRule>> byPhone = new LinkedHashMap<>();
    byPhone.put("type", List.of(Rules.required(), Rules.oneOf("phone")));
    byPhone.put("phone", List.of(Rules.required(), Rules.string()));

    Validator validator = new ValidatorFactory().make(
            Map.of("contact", Map.of("type", "email", "email", "ali@example.com", "is_admin", true)),
            Map.of("contact", List.of(Rules.required(), Rules.anyOf(byEmail, byPhone))));
    validator.validated(); // {contact={type=email, email=ali@example.com}}
    ```
=== "Kotlin"
    ```kotlin
    val byEmail = mapOf(
        "type" to listOf(Rules.required(), Rules.oneOf("email")),
        "email" to listOf(Rules.required(), Rules.email()),
    )
    val byPhone = mapOf(
        "type" to listOf(Rules.required(), Rules.oneOf("phone")),
        "phone" to listOf(Rules.required(), Rules.string()),
    )

    val validator = ValidatorFactory().make(
        mapOf("contact" to mapOf("type" to "email", "email" to "ali@example.com", "is_admin" to true)),
        mapOf("contact" to listOf(Rules.required(), Rules.anyOf(byEmail, byPhone))),
    )
    validator.validated() // {contact={type=email, email=ali@example.com}}
    ```

### ما تعيده validated() { #any-of-validated }

تحمل `validated()` القيمة كما حوّلها **الخيار الفائز**:

- في صيغة القائمة، تحويل قاعدة النوع في ذلك الخيار: الـ `Long` ‏42 أعلاه.
- في صيغة القائمة، الخيار الفائز الذي لا قاعدة نوع فيه يعطي قيمة الإدخال.
- في صيغة الـ map، ما كانت `validated()` لذلك الكائن ستعطيه: المفاتيح التي لها قواعد فقط. `is_admin` أعلاه غير موجود.

حين يحمل خيار قاعدة نوع، أو تُستعمل صيغة الـ map، تكون `anyOf` هي قاعدة النوع في قائمتها. وتبقى القائمة بقاعدة نوع واحدة، فلا تضع أخرى بجانبها. وإن لم يحمل أي خيار قاعدة نوع جاز أن تقف `anyOf` بجانب واحدة. قواعد القائمة الأخرى تفحص القيمة **المحوّلة**، وفشل `anyOf` يتخطاها:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("code", "11"),
            Map.of("code", List.of(
                    Rules.anyOf(List.of(Rules.integer()), List.of(Rules.string())),
                    Rules.max(10))));
    validator.errors().field("code").rules(); // [max]: 11 is compared as a number
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "11"),
        mapOf(
            "code" to listOf(
                Rules.anyOf(listOf(Rules.integer()), listOf(Rules.string())),
                Rules.max(10),
            ),
        ),
    )
    validator.errors().field("code").rules() // [max]: 11 is compared as a number
    ```

### داخل الخيار { #any-of-entry }

- لا تُبلَّغ حالات الفشل داخل الخيارات. فشل واحد باسم `any_of` يقول إن الحقل غير صالح، برسالة "The id field is invalid." للحقل `id`.
- ‏`anyOf` ليست ضمنية: الحقل المفقود يُتخطى. وتُفحص `null` إلا إن سمحت القائمة بـ null. والنص الفارغ يُفحص كأي نص.
- يتوقف الخيار عند أول فشل فيه.
- ‏`Rules.nullable()` داخل خيار تجعل ذلك الخيار يمرّر `null`، لكن القواعد التي **بجانب** `anyOf` تحصل على تلك الـ `null`. ولقول «null أو عدد صحيح» اكتب `nullable()` بجانب `anyOf`.
- يحتاج كل خيار إلى قاعدة تفحص القيمة نفسها. الخيار الذي لا يحمل إلا `nullable()` أو `bail()` أو `present()` أو `filled()` أو `required()` أو قواعد شرطية مثل `requiredIf` و`acceptedIf` يُرفض بـ `IllegalArgumentException`، لأنه سيقبل كل قيمة. أما في خيار من نوع map فتُحسب قواعد الحضور، لأنها تفحص مفاتيح الـ map.
- في صيغة القائمة، تستطيع قواعد الخيار قراءة حقول الإدخال الأخرى. وفي صيغة الـ map لا ترى شيئًا خارج الكائن.
- ‏`distinct()` تقارن مواضع مفتاح قاعدة، فمكانها **بجانب** `anyOf` لا داخل خيار. في خيار قائمة ترمي `IllegalArgumentException`. ويجوز لخيار map أن يحملها تحت مفتاح فيه `*`.
- حقلان فيهما `anyOf` يطلب كل منهما القيمة المحوّلة للآخر ينهيان التشغيل بـ `CAST_CYCLE`.

## onError { #on-error }

تقرر `Rules.onError(rule, policy)` ما يحدث حين ترمي قاعدة استثناءً، مثل قاعدة لك تستدعي خدمة أخرى. تأخذ `ValidationRule`، أو `TypeRule` وعندها تبقى قاعدة نوع. و`ErrorPolicy` واحدة من اثنتين:

| السياسة | بعد آخر محاولة |
|---|---|
| `ErrorPolicy.rethrow()` | يُرمى آخر استثناء، الكائن نفسه |
| `ErrorPolicy.fail(listener)` | يحصل المستمع (listener) على الاستثناء مرة واحدة، ويفشل الحقل |

تحدد `withMaxAttempts(n)` العدد الكلي للاستدعاءات، والقيمة الافتراضية 1، و`n` لا يقل عن 1. هذا الفحص يفشل في أول استدعاء وينجح في الثاني:

=== "Java"
    ```java
    import java.util.concurrent.atomic.AtomicInteger;
    import org.aristonis.diwan.validation.rule.ErrorPolicy;

    AtomicInteger calls = new AtomicInteger();
    ValidationRule inStock = Rules.of("in_stock", (attribute, value, fail) -> {
        if (calls.incrementAndGet() == 1) {
            throw new IllegalStateException("The stock service is down");
        }
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("product", "A-1"),
            Map.of("product", List.of(
                    Rules.onError(inStock, ErrorPolicy.rethrow().withMaxAttempts(3)))));
    validator.fails(); // false
    calls.get(); // 2
    ```
=== "Kotlin"
    ```kotlin
    import java.util.concurrent.atomic.AtomicInteger
    import org.aristonis.diwan.validation.rule.ErrorPolicy

    val calls = AtomicInteger()
    val inStock = Rules.of("in_stock") { _, _, _ ->
        if (calls.incrementAndGet() == 1) {
            throw IllegalStateException("The stock service is down")
        }
    }

    val validator = ValidatorFactory().make(
        mapOf("product" to "A-1"),
        mapOf("product" to listOf(Rules.onError(inStock, ErrorPolicy.rethrow().withMaxAttempts(3)))),
    )
    validator.fails() // false
    calls.get() // 2
    ```

يحصل المستمع على مسار الحقل وعلى الاستثناء. يُستدعى مرة لكل حقل رمت محاولته الأخيرة، والمسار فارغ في قاعدة `after`. المحاولة التي أعيدت بنجاح لا تُبلَّغ، فتبقى الخدمة المتقلبة غير مرئية إلى أن تفشل كل المحاولات. وقد يحمل المسار مفتاحًا من الإدخال: عامله معاملة الإدخال حين تسجّله. وداخل map في `anyOf` يبدأ المسار من تلك الـ map.

مع `fail`، يحصل الحقل على فشل واحد باسم `on_error` بنص ثابت. المستمع هو المكان الذي يذهب إليه الخطأ الحقيقي، فسجّله هناك؛ والنص المعروض للمستخدم لا يحمله أبدًا:

=== "Java"
    ```java
    import java.util.ArrayList;

    List<String> problems = new ArrayList<>();
    ValidationRule inStock = Rules.of("in_stock", (attribute, value, fail) -> {
        throw new IllegalStateException("The stock service is down");
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("product", "A-1"),
            Map.of("product", List.of(Rules.onError(inStock, ErrorPolicy.fail(
                (attribute, e) -> problems.add(attribute + ": " + e.getMessage()))))));
    validator.errors().field("product").rules(); // [on_error]
    validator.errors().field("product").first().get().message(); // The product field could not be checked.
    problems; // [product: The stock service is down]
    ```
=== "Kotlin"
    ```kotlin
    val problems = mutableListOf<String>()
    val inStock = Rules.of("in_stock") { _, _, _ ->
        throw IllegalStateException("The stock service is down")
    }

    val validator = ValidatorFactory().make(
        mapOf("product" to "A-1"),
        mapOf(
        "product" to listOf(
            Rules.onError(inStock, ErrorPolicy.fail { attribute, e -> problems.add("$attribute: ${e.message}") }),
        ),
    ),
    )
    validator.errors().field("product").rules() // [on_error]
    validator.errors().field("product").first().get().message() // The product field could not be checked.
    problems // [product: The stock service is down]
    ```

- الفحص الذي يُعاد يجب أن يكون **آمنًا للتكرار**، و**لا انتظار** بين المحاولات. الفحص الذي يحتاج توقفًا أو حدًا زمنيًا يفعل ذلك بنفسه.
- ضع `onError` حول الفحص الذي قد يرمي، لا حول `anyOf` التي تحمله: كل محاولة تعيد تشغيل كل ما بداخلها، والمحاولات المتداخلة تتضاعف.
- تُسجَّل المحاولة التي ترجع فقط. وتُبلَّغ حالات فشلها باسم قاعدتك.
- يُعالَج كل `Exception` آخر، ومنها المفحوصة (checked).
- بعض الرميات تمر فورًا بلا إعادة ولا مستمع: `Error`؛ ومقاطعة، وكذلك حين يلتقطها الفحص ويضبط راية الخيط من جديد ويرمي شيئًا آخر؛ وكل خطأ من Diwan Validation؛ وخطأ استعمال من مكتبة Diwan أخرى؛ ورمية من قراءة القيمة المحوّلة لحقل آخر.
- المستمع الذي يرمي ينهي التشغيل.
- في قاعدة [`after`](validator.md#after) لا يوجد حقل، فتكون الرسالة "A check could not run."

## أين يجوز وضع هذه القواعد { #where }

| ما كتبته | النتيجة |
|---|---|
| `forEach` أو `onlyWhen` أو `anyOf` أُعطيت لـ `after` | تُرفض بـ `VALIDATION_RULE_MISPLACED` |
| `onError(rule)` أُعطيت لـ `after` | مسموح إن كانت `rule` مسموحة |
| `onError(forEach(...))` أو `onError(onlyWhen(...))` | `IllegalArgumentException`؛ ضع `onError` في الداخل |
| `forEach` أو `onlyWhen` مباشرة في خيار قائمة من `anyOf` | `IllegalArgumentException`؛ ضع `anyOf` داخلها، أو استعمل خيار map |
| `forEach` أو `onlyWhen` تحمل `anyOf` أو `onError` أو إحداهما الأخرى | مسموح |

المدقق وحده يستطيع تشغيل هذه القواعد الأربع. وقاعدتك التي تستدعي `validate` الخاصة بها تحصل على `UnsupportedOperationException`، فضعها في قائمة القواعد مباشرة؛ راجع [ما لا يجوز للقاعدة فعله](rules.md#must-not).

القواعد التي تتداخل دون بيانات، مثل pickers تختار pickers، أو خيارات قائمة و`onError` بعضها داخل بعض، يجوز أن تصل إلى 32 مستوى. وما زاد ينهي التشغيل بـ [`RULES_NESTED_TOO_DEEP`](../reference/error-codes.md).

القواعد التي تتداخل في نفسها، كما في شجرة تعليقات أو كتل، تختار map **واحدة** حسب حقل النوع داخل `forEach`. لا تعط `anyOf` كل الـ maps: كل خيار يمشي الشجرة الفرعية كاملة من جديد، فيتضاعف العمل في كل مستوى.

=== "Java"
    ```java
    static ValidationRule block() {
        return Rules.forEach((value, fields) -> {
            Map<String, List<ValidationRule>> shape = new LinkedHashMap<>();
            if (value instanceof Map<?, ?> map && "group".equals(map.get("type"))) {
                shape.put("type", List.of(Rules.required()));
                shape.put("children", List.of(Rules.required(), Rules.list()));
                shape.put("children.*", List.of(block()));
            } else {
                shape.put("type", List.of(Rules.required(), Rules.oneOf("text")));
                shape.put("body", List.of(Rules.required(), Rules.string()));
            }
            return List.of(Rules.required(), Rules.anyOf(shape));
        });
    }

    Validator validator = new ValidatorFactory().make(
            Map.of("block", Map.of("type", "group", "children", List.of(Map.of("type", "text")))),
            Map.of("block", List.of(block())));
    validator.errors().field("block").rules(); // [any_of]: the child has no body
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationRule

    fun block(): ValidationRule = Rules.forEach { value, _ ->
        val shape: Map<String, List<ValidationRule>> =
            if ((value as? Map<*, *>)?.get("type") == "group") {
                mapOf(
                    "type" to listOf(Rules.required()),
                    "children" to listOf(Rules.required(), Rules.list()),
                    "children.*" to listOf(block()),
                )
            } else {
                mapOf(
                    "type" to listOf(Rules.required(), Rules.oneOf("text")),
                    "body" to listOf(Rules.required(), Rules.string()),
                )
            }
        listOf(Rules.required(), Rules.anyOf(shape))
    }

    val validator = ValidatorFactory().make(
        mapOf("block" to mapOf("type" to "group", "children" to listOf(mapOf("type" to "text")))),
        mapOf("block" to listOf(block())),
    )
    validator.errors().field("block").rules() // [any_of]: the child has no body
    ```

حين يقرر الإدخال العمق، حدّد عمق البيانات قبل أن تتحقق منها. البيانات التي تتداخل أعمق مما يجوز لـ maps الخاصة بـ `anyOf` أن تتبعه، أي أكثر من 32 مستوى من maps، أو إعادة فحص حقول كثيرة جدًا بـ maps تقف داخل maps أخرى (100,000، و16 أخرى لكل حقل يُفحص أول مرة)، تنهي التشغيل بـ [`INPUT_NESTED_TOO_DEEP`](../reference/error-codes.md)، وهو استثناء لا فشل تحقق. ضع المفتاح الحاسم، مثل `type`، أولًا في كل map، فتفشل الـ map غير المناسبة قبل أن تُفحص حقولها الأخرى.
