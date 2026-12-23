# قواعد الوجود { #presence-rules }

تفحص قاعدة الوجود (presence rule) هل يحمل الإدخال حقلًا ما وهل له قيمة. يكون الحقل مفقودًا حين لا يحمله الإدخال. والحقل الذي يحمل `null` ليس مفقودًا. وتعطي `Rules` كل هذه القواعد.

## present وmissing وfilled { #basic }

| القاعدة | مفقود | `null` | `""` | قيمة مثل `"a"` أو `0` أو `false` |
|---|---|---|---|---|
| `Rules.present()` | تفشل | تنجح | تنجح | تنجح |
| `Rules.missing()` | تنجح | تفشل | تفشل | تفشل |
| `Rules.filled()` | تنجح | تفشل | تفشل | تنجح |

بالنسبة إلى `filled`، تكون القيمة فارغة حين تكون `null`، أو نصًا خاليًا، أو map فارغة، أو collection فارغة، أو مصفوفة Java طولها 0. والنص خالٍ حين يكون `""` أو لا يحوي إلا مسافات بيضاء وعلامات الاتجاه U+200E وU+200F وU+061C. وكل قيمة أخرى تنجح، ومنها `0` و`false`.

| القاعدة | `ruleName()` | الرسالة |
|---|---|---|
| `present()` | `present` | The name field must be present. |
| `missing()` | `missing` | The id field must be missing. |
| `filled()` | `filled` | The note field must have a value. |

لتطلب حقلًا له قيمة، استعمل `present()` و`filled()` معًا:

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
    rules.put("name", List.of(Rules.present(), Rules.filled()));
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
        "name" to listOf(Rules.present(), Rules.filled()),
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

لا تسأل قواعد `With` إلا هل يحمل الإدخال الحقول المسمّاة، فالحقل الذي يحمل `null` يُحسب. في هذا النموذج (form) يجب أن تعطي الشركة اسمها، ورقم الهاتف يحتاج إلى حقل `phone_code`، ولا يُسمح بـ `coupon` مع `voucher`:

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

لا يجوز أن يحمل الاسم نجومًا أكثر من نجوم مفتاح القاعدة. الاسم الذي فيه نجوم أكثر خطأ في القاعدة: فترمي `make` و`sometimes` الاستثناء `IllegalArgumentException`.

## كيف تتطابق القيمة المعطاة { #matching }

تقارن `presentIf` و`presentUnless` و`missingIf` و`missingUnless` قيمة الحقل الآخر بالقيم التي تعطيها:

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

لا يطابق الحقل المفقود إلا `null` المعطاة. لذلك تطلب `presentUnless("type", "guest")` الحقل أيضًا حين يكون `type` مفقودًا، وترفضه `missingUnless("type", "guest")` حينئذ.

## افحص الحقل الآخر أيضًا { #check-other-field }

يقرأ الشرط قيمة الإدخال للحقل الآخر، لا القيمة التي تحوّلها إليها قاعدة نوعه. والقيمة التي لم تتوقعها لا تطابق شيئًا: فالنص `"yes"` لا يطابق `true`، ولذلك لا تطلب `presentIf("gift", true)` الحقل. وقاعدة النوع وحدها لا تكفي، لأن `string()` تُنجح `"yes"`. وحين يجب ألا تعطّل قيمةٌ غير متوقعة الشرطَ، أضف إلى الحقل الآخر [قاعدتك الخاصة](rules.md#writing-a-rule) التي لا تقبل إلا القيم التي تنتظرها.

وللحقل الذي له قاعدة عدد أعطِ عددًا لا نصًا. تقبل `integer()` النص `"01"`، وتطابقه `missingIf("level", 1)`، أما `missingIf("level", "1")` فلا تطابقه.

تظهر الأسماء والقيم المعطاة في رسالة الفشل كما كتبتها، فلا يجوز أن يكون أي منها سرًّا. وحين تتعدد تُوصل بـ ` / `، وتظهر `null` أو `""` المعطاة بالكلمة `empty`. ولا تحمل الرسالة قيمة من الإدخال أبدًا.

## متى تعمل هذه القواعد { #run }

كل قواعد هذه الصفحة [ضمنية](rules.md#implicit):

- تعمل أيضًا للحقل المفقود.
- تعمل قبل قاعدة نوع الحقل، على قيمة الإدخال.
- فشلها يُنهي الحقل، فلا يبلّغ الحقل إلا بذلك الفشل. وتستمر بقية الحقول.
- لا تعطّلها [`Rules.nullable()`](rules.md#allows-null).
- القواعد التي تنظر إلى حقل آخر هي من نوع `FieldAwareRule`، فيجب أن يطبّق غلافها [تلك الواجهة](rules.md#field-aware) أيضًا.

و`null` التي تُنجحها قاعدة وجود تظل تُفحص بقاعدة النوع، فأضف `nullable()` لتقبلها. ضع هذه القواعد في قائمة قواعد، في `make` أو في [`sometimes`](validator.md#sometimes). وليس لقاعدة `after` حقل، ولذلك ترفضها `after` بالاستثناء `IllegalArgumentException`.

## شروط أخرى { #other-conditions }

لشرط من نوع آخر استعمل [`sometimes`](validator.md#sometimes)، أو اكتب [قاعدة تقرأ حقولًا أخرى](rules.md#field-aware).

## الأخطاء { #errors }

ترمي دالة القاعدة `NullPointerException` للاسم `null`، و`IllegalArgumentException` للاسم الفارغ، أو الاسم الذي فيه مقطع فارغ مثل `a..b`، أو القيمة المعطاة التي لا تستطيع المقارنة بها. وتطلق القاعدة الفاشلة `VALIDATION_FAILED` من `validate()` و`validated()`. راجع [رموز الأخطاء](../reference/error-codes.md).
