# قواعد المجموعات { #set-rules }

تفحص هذه القواعد القيمة مقابل مجموعة قيم: مجموعة تعطيها أنت (`oneOf` و`notIn` و`contains` و`doesntContain`)، أو حقل آخر (`inArray`)، أو مفاتيح map (`inArrayKeys`)، أو بقية عناصر القائمة (`distinct`). وتفحص كل واحدة القيمة التي تعطيها [قاعدة النوع](type-rules.md) للحقل، وهي ما تعيده `validated()`، فضع قاعدة النوع بجانبها.

تبدأ كل رسالة بـ `The <attribute> field `، ما عدا رسالتي `oneOf` و`notIn`.

| القاعدة | تنجح حين | `ruleName()` | الرسالة |
|---|---|---|---|
| `oneOf(a, b)` | تطابق القيمة إحدى القيم | `in` | The selected <attribute> is invalid. |
| `notIn(a, b)` | لا تطابق أي قيمة، أو عنصر | `not_in` | The selected <attribute> is invalid. |
| `contains(a, b)` | تحتوي القائمة أو map كل القيم | `contains` | is missing a required value. |
| `doesntContain(a, b)` | لا تحتوي القائمة أو map أيًّا من القيم | `doesnt_contain` | must not contain any of the following: a / b. |
| `inArray("other")` | تكون القيمة في القائمة أو map ‏`other` | `in_array` | must exist in other. |
| `inArrayKeys("a", "b")` | يكون في map واحد من المفاتيح على الأقل | `in_array_keys` | must contain at least one of the following keys: a / b. |
| `distinct()` | لا يحمل عنصر آخر القيمة نفسها | `distinct` | has a duplicate value. |

تفشل `null` في كل هذه القواعد ما لم يكن للحقل [`nullable()`](rules.md#allows-null)، حتى حين تكون `null` من القيم المعطاة لـ `oneOf`. والاستثناء `distinct`: فهي تأخذ `null` قيمةً كغيرها. والنص الفارغ يُفحص كأي نص، والحقل المفقود لا يُفحص.

## oneOf و notIn { #one-of }

أعطِ قيمة واحدة على الأقل: `String` أو عددًا أو `Boolean` أو `null`. والقيمة من صنف آخر، أو `NaN`، أو اللانهاية، أو العدد الذي يزيد على 1000 رقم أو يتجاوز مقياسه 1000، ترمي `IllegalArgumentException`. وللحقل العددي أعطِ أعدادًا، وأضف قاعدة نوعه:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("status", "paid", "level", "2", "size", "XL");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("status", List.of(Rules.string(), Rules.oneOf("new", "paid")));
    rules.put("level", List.of(Rules.integer(), Rules.oneOf(1, 2, 3)));
    rules.put("size", List.of(Rules.string(), Rules.oneOf("S", "M")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [size]
    validator.getMessageBag().first("size");
    // The selected size is invalid.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("status" to "paid", "level" to "2", "size" to "XL"),
        mapOf(
            "status" to listOf(Rules.string(), Rules.oneOf("new", "paid")),
            "level" to listOf(Rules.integer(), Rules.oneOf(1, 2, 3)),
            "size" to listOf(Rules.string(), Rules.oneOf("S", "M")),
        ),
    )
    validator.errors().fields() // [size]
    validator.getMessageBag().first("size")
    // The selected size is invalid.
    ```

تطابق القيمة المعطاة هكذا:

| المعطى | يطابق | لا يطابق |
|---|---|---|
| `5` | العدد 5 من أي صنف، والنصوص `"5"` و`"05"` و`"5.0"` | `true` و`"five"` |
| `"5"` | النص `"5"` والعدد 5 | النص `"05"` |
| `true` | `true`، والعدد 1، والنصان `"true"` و`"1"` | `"yes"` |

من دون قاعدة نوع ترى القاعدة النص الذي أرسله العميل. فتقبل `oneOf(1)` النصوص `"01"` و`" 1"` و`"1.0"` وتعيد النص نفسه، وتمرّر `notIn("1")` النص `"01"` بينما لا تمرّره `notIn(1)`:

=== "Java"
    ```java
    Validator accepted = new ValidatorFactory().make(
            Map.of("quantity", "01"),
            Map.of("quantity", List.of(Rules.oneOf(1))));
    accepted.validated(); // {quantity=01}, still the text

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("first", List.of(Rules.notIn("1")));
    rules.put("second", List.of(Rules.notIn(1)));

    Validator refused = new ValidatorFactory().make(Map.of("first", "01", "second", "01"), rules);
    refused.errors().fields(); // [second]
    ```
=== "Kotlin"
    ```kotlin
    val accepted = ValidatorFactory().make(
        mapOf("quantity" to "01"),
        mapOf("quantity" to listOf(Rules.oneOf(1))),
    )
    accepted.validated() // {quantity=01}, still the text

    val refused = ValidatorFactory().make(
        mapOf("first" to "01", "second" to "01"),
        mapOf(
            "first" to listOf(Rules.notIn("1")),
            "second" to listOf(Rules.notIn(1)),
        ),
    )
    refused.errors().fields() // [second]
    ```

تُفشل `oneOf` القائمة وmap. وتفحص `notIn` عناصر القائمة وقيم map، بعمق مستوى واحد، كل منها كما تحوّلها قاعدة نوعه.

ترفض `notIn` ما لا تستطيع قراءته، فلا تمرّر قيمة بالخطأ: كائن من صنف آخر، و`NaN`، واللانهاية، والعدد الذي يتجاوز الحد، وقائمة أو map داخل قائمة أو map. وحين تكون إحدى القيم المعطاة عددًا ترفض أيضًا النص الذي يزيد على 1000 محرف ولا يحتوي إلا أرقامًا أو إشارة أو فاصلة. ويفشل الـ boolean في `notIn` حين تُقرأ إحدى القيم المعطاة على أنها الـ boolean نفسه، مثل `1` أو `"true"` للقيمة `true`.

ودون قاعدة نوع تمرّر `notIn` القائمة الفارغة، وتمرّر map ليست قيمها من القيم المعطاة. فضع `string()`، أو قاعدة نوع أخرى، أولًا حين تنتظر قيمة واحدة.

## contains و doesntContain { #contains }

كلتاهما تأخذ قائمة أو map فقط؛ وكل قيمة أخرى تفشل. تطلب `contains` أن تطابق كل قيمة معطاة عنصرًا واحدًا على الأقل، أو قيمة من قيم map، فتفشل فيها القائمة الفارغة. وتطلب `doesntContain` ألا يطابق أي عنصر، فتنجح فيها القائمة الفارغة. وتُطابَق العناصر كما في [`oneOf`](#one-of)، بعمق مستوى واحد، كل منها كما تحوّلها قاعدة نوعه، وترفض `doesntContain` العنصر الذي لا تستطيع قراءته، مثل `notIn`. مثلًا:

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "roles", List.of("editor", "viewer"), "flags", List.of("debug", "cache"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("roles", List.of(Rules.list(), Rules.contains("editor")));
    rules.put("flags", List.of(Rules.list(), Rules.doesntContain("debug", "trace")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [flags]
    validator.getMessageBag().first("flags");
    // The flags field must not contain any of the following: debug / trace.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("roles" to listOf("editor", "viewer"), "flags" to listOf("debug", "cache")),
        mapOf(
            "roles" to listOf(Rules.list(), Rules.contains("editor")),
            "flags" to listOf(Rules.list(), Rules.doesntContain("debug", "trace")),
        ),
    )
    validator.errors().fields() // [flags]
    validator.getMessageBag().first("flags")
    // The flags field must not contain any of the following: debug / trace.
    ```

تعرض رسالة `doesntContain` القيم المعطاة، فلا تعطِها سرًّا.

## inArray { #in-array }

تطلب `inArray("colors")` أن تكون القيمة بين عناصر القائمة `colors`، أو بين قيم map. سمِّ القائمة نفسها، لا `"colors.*"`: فهذا الاسم تحت مفتاح مثل `items.*.color` هو عنصر واحد من `colors`، والقيمة البسيطة فيه لا تطابق أبدًا.

يُقارن الطرفان كما تقارن [`same`](comparison-rules.md#same-value): النص `"5"` ليس العدد 5. ويُقرأ كلاهما كما تحوّلهما قواعد النوع، فأعطِ الحقل وعناصر القائمة قاعدة النوع نفسها. وتفشل القاعدة حين يكون الحقل الآخر مفقودًا أو ليس قائمة ولا map.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "colors", List.of("red", "green"), "favorite", "blue",
            "ids", List.of("1", "2"), "chosen", "2");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("colors", List.of(Rules.list()));
    rules.put("favorite", List.of(Rules.string(), Rules.inArray("colors")));
    rules.put("ids.*", List.of(Rules.integer()));
    rules.put("chosen", List.of(Rules.integer(), Rules.inArray("ids")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [favorite]
    validator.getMessageBag().first("favorite");
    // The favorite field must exist in colors.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "colors" to listOf("red", "green"), "favorite" to "blue",
            "ids" to listOf("1", "2"), "chosen" to "2",
        ),
        mapOf(
            "colors" to listOf(Rules.list()),
            "favorite" to listOf(Rules.string(), Rules.inArray("colors")),
            "ids.*" to listOf(Rules.integer()),
            "chosen" to listOf(Rules.integer(), Rules.inArray("ids")),
        ),
    )
    validator.errors().fields() // [favorite]
    validator.getMessageBag().first("favorite")
    // The favorite field must exist in colors.
    ```

والنجمة `*` في الاسم تعني العنصر الحالي، كما في كل اسم حقل. ففي `items.*.color` يكون الاسم `items.*.allowed` قائمة العنصر نفسه:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("color", "red", "allowed", List.of("red", "blue")),
                    Map.of("color", "green", "allowed", List.of("red")))),
            Map.of("items.*.color", List.of(Rules.string(), Rules.inArray("items.*.allowed"))));

    validator.errors().fields(); // [items.1.color]
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(
            mapOf("color" to "red", "allowed" to listOf("red", "blue")),
            mapOf("color" to "green", "allowed" to listOf("red")),
        )),
        mapOf("items.*.color" to listOf(Rules.string(), Rules.inArray("items.*.allowed"))),
    )

    validator.errors().fields() // [items.1.color]
    ```

والاسم الذي فيه نجوم أكثر من مفتاح القاعدة، مثل `colors.*` تحت مفتاح بلا نجمة، يُرفض.

## inArrayKeys { #in-array-keys }

تطلب `inArrayKeys("email", "phone")` map فيها واحد من هذين المفتاحين على الأقل. وتفشل القائمة وكل قيمة أخرى. والمفتاح هو النص الحرفي: فالنقطة فيه لا تعني التداخل، والمفتاح `Integer` ‏1 ليس `"1"`. وتعرض الرسالة المفاتيح، فلا تعطِها سرًّا.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "contact", Map.of("phone", "0999"), "backup", Map.of("fax", "0111"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("contact", List.of(Rules.inArrayKeys("email", "phone")));
    rules.put("backup", List.of(Rules.inArrayKeys("email", "phone")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [backup]
    validator.getMessageBag().first("backup");
    // The backup field must contain at least one of the following keys: email / phone.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("contact" to mapOf("phone" to "0999"), "backup" to mapOf("fax" to "0111")),
        mapOf(
            "contact" to listOf(Rules.inArrayKeys("email", "phone")),
            "backup" to listOf(Rules.inArrayKeys("email", "phone")),
        ),
    )
    validator.errors().fields() // [backup]
    validator.getMessageBag().first("backup")
    // The backup field must contain at least one of the following keys: email / phone.
    ```

ولطلب المفاتيح كلها استعمل [`requiredArrayKeys`](presence-rules.md#array-keys).

## distinct { #distinct }

توضع `distinct()` على مفتاح قاعدة فيه `*`، مثل `items.*.id`. وتقارن القيم في كل المواضع التي يسمّيها المفتاح، عبر كل النجوم، وتُفشل كل موضع تتكرر قيمته. والقيم هي المحوَّلة، وتُقارن كما تقارن [`same`](comparison-rules.md#same-value). فمع `integer()` يكون `"1"` و`"01"` متساويين:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("ids", List.of("1", "01", "2")),
            Map.of("ids.*", List.of(Rules.integer(), Rules.distinct())));

    validator.errors().fields(); // [ids.0, ids.1]
    validator.getMessageBag().first("ids.0");
    // The ids.0 field has a duplicate value.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("ids" to listOf("1", "01", "2")),
        mapOf("ids.*" to listOf(Rules.integer(), Rules.distinct())),
    )

    validator.errors().fields() // [ids.0, ids.1]
    validator.getMessageBag().first("ids.0")
    // The ids.0 field has a duplicate value.
    ```

الموضع المفقود والموضع الذي فشل تحويله لا يدخلان المقارنة. و`null` قيمة، فقيمتا `null` مكررتان؛ ومع `nullable()` لا تُستدعى القاعدة على `null`.

تتجاهل `distinct().withIgnoreCase()` حالة الأحرف في النصوص، بالطريقة نفسها على كل منصة. وتنطبق على القيمة التي هي نص، لا على النصوص داخل قائمة أو map:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("tags", List.of("News", "news"));

    Validator exact = new ValidatorFactory().make(
            input, Map.of("tags.*", List.of(Rules.string(), Rules.distinct())));
    exact.fails(); // false

    Validator folded = new ValidatorFactory().make(
            input, Map.of("tags.*", List.of(Rules.string(), Rules.distinct().withIgnoreCase())));
    folded.errors().fields(); // [tags.0, tags.1]
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("tags" to listOf("News", "news"))

    val exact = ValidatorFactory().make(
        input, mapOf("tags.*" to listOf(Rules.string(), Rules.distinct())),
    )
    exact.fails() // false

    val folded = ValidatorFactory().make(
        input, mapOf("tags.*" to listOf(Rules.string(), Rules.distinct().withIgnoreCase())),
    )
    folded.errors().fields() // [tags.0, tags.1]
    ```

تعيد `distinct()` كائنًا من `DistinctRule`.

تقارن `distinct()` كل المواضع التي يسميها مفتاح قاعدتها. وتقارن `distinct().withinItem()` داخل العنصر نفسه فقط: تتغير آخر `*` وحدها، وتبقى النجوم التي قبلها على العنصر الحالي. ومع نجمة واحدة تعمل كـ `distinct()`. على `orders.*.discounts.*.id` لا يجوز لخصمين في طلب واحد أن يتشاركا id، ويجوز لخصمين في طلبين:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("orders", List.of(
            Map.of("discounts", List.of(Map.of("id", 5), Map.of("id", 5))),
            Map.of("discounts", List.of(Map.of("id", 5)))));

    Validator all = new ValidatorFactory().make(
            input, Map.of("orders.*.discounts.*.id", List.of(Rules.distinct())));
    all.errors().count(); // 3

    Validator perOrder = new ValidatorFactory().make(
            input, Map.of("orders.*.discounts.*.id", List.of(Rules.distinct().withinItem())));
    perOrder.errors().fields(); // [orders.0.discounts.0.id, orders.0.discounts.1.id]
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "orders" to listOf(
            mapOf("discounts" to listOf(mapOf("id" to 5), mapOf("id" to 5))),
            mapOf("discounts" to listOf(mapOf("id" to 5))),
        ),
    )

    val all = ValidatorFactory().make(
        input, mapOf("orders.*.discounts.*.id" to listOf(Rules.distinct())),
    )
    all.errors().count() // 3

    val perOrder = ValidatorFactory().make(
        input, mapOf("orders.*.discounts.*.id" to listOf(Rules.distinct().withinItem())),
    )
    perOrder.errors().fields() // [orders.0.discounts.0.id, orders.0.discounts.1.id]
    ```

ويجتمع الإعدادان، مثل `distinct().withIgnoreCase().withinItem()`.

## الأخطاء { #errors }

ترفض [`after`](validator.md#after) القواعد `oneOf` و`notIn` و`contains` و`doesntContain` و`inArray` و`distinct` بالرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). ويُرمى الرمز نفسه لـ `distinct` على مفتاح بلا نجمة، ولـ `inArray` التي فيها نجوم أكثر من مفتاح القاعدة. ومصفوفة أو اسم حقل `null` يرمي `NullPointerException`، واسم الحقل الفارغ يرمي `IllegalArgumentException`. وتحتاج `distinct` و`inArray` إلى مدقق Diwan Validation؛ وأي تطبيق آخر لـ `Validator` يستدعيهما يحصل على `UnsupportedOperationException`.
