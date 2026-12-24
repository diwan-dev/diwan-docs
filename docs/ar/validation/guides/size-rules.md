# قواعد الحجم { #size-rules }

تفحص هذه القواعد حجم القيمة وطريقة كتابة العدد: `size` و`min` و`max` و`between` و`gt` و`gte` و`lt` و`lte` و`decimal` و`digits` و`digitsBetween` و`maxDigits` و`minDigits` و`multipleOf`. وتفحص كل واحدة القيمة التي تعطيها [قاعدة النوع](type-rules.md) للحقل، وهي القيمة التي تعيدها `validated()`. لذا ضع قاعدة النوع بجانبها.

## أضف قاعدة النوع { #type-rule }

كثيرًا ما يرسل العميل العدد نصًا. ومن دون قاعدة نوع يبقى النص `"25"` نصًا، فتقيس `min(18)` طوله وهو 2. ومع `integer()` تحصل القاعدة على العدد 25. مثلًا:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator noType = new ValidatorFactory().make(
            Map.of("age", "25"),
            Map.of("age", List.of(Rules.min(18))));
    noType.getMessageBag().first("age");
    // The age field must be at least 18 characters.

    Validator typed = new ValidatorFactory().make(
            Map.of("age", "25"),
            Map.of("age", List.of(Rules.integer(), Rules.min(18))));
    typed.validated(); // {age=25}, a Long
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val noType = ValidatorFactory().make(
        mapOf("age" to "25"),
        mapOf("age" to listOf(Rules.min(18))),
    )
    noType.getMessageBag().first("age")
    // The age field must be at least 18 characters.

    val typed = ValidatorFactory().make(
        mapOf("age" to "25"),
        mapOf("age" to listOf(Rules.integer(), Rules.min(18))),
    )
    typed.validated() // {age=25}, a Long
    ```

## size و min و max و between { #size }

ما يُقاس يعتمد على القيمة التي تحصل عليها القاعدة:

| القيمة | المقيس |
|---|---|
| عدد | قيمته |
| نص | [عدد محارفه](#text-length) |
| قائمة | عدد عناصرها |
| map | عدد مدخلاتها |
| غير ذلك، مثل boolean أو `null` | لا شيء: يفشل الحقل |

| القاعدة | تنجح حين يكون الحجم | الرسالة للعدد | للنص | للقائمة أو map |
|---|---|---|---|---|
| `size(3)` | 3 تمامًا | must be 3. | must be 3 characters. | must contain 3 items. |
| `min(3)` | 3 أو أكثر | must be at least 3. | must be at least 3 characters. | must have at least 3 items. |
| `max(3)` | 3 أو أقل | must not be greater than 3. | must not be greater than 3 characters. | must not have more than 3 items. |
| `between(1, 3)` | من 1 إلى 3 مع الطرفين | must be between 1 and 3. | must be between 1 and 3 characters. | must have between 1 and 3 items. |

تبدأ كل رسالة بـ `The <attribute> field `. والقيمة التي لا حجم لها تفشل بالرسالة `The <attribute> field must be a number, a text, a list or a map.` وكذلك `NaN` واللانهاية والعدد الذي يزيد على 1000 رقم أو يتجاوز مقياسه (scale) 1000. وأسماء القواعد `size` و`min` و`max` و`between`.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("name", "Al", "count", "7", "tags", List.of("a", "b", "c"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.string(), Rules.min(3)));
    rules.put("count", List.of(Rules.integer(), Rules.between(1, 5)));
    rules.put("tags", List.of(Rules.list(), Rules.max(2)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [name, count, tags]
    validator.getMessageBag().first("name");
    // The name field must be at least 3 characters.
    validator.getMessageBag().first("count");
    // The count field must be between 1 and 5.
    validator.getMessageBag().first("tags");
    // The tags field must not have more than 2 items.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("name" to "Al", "count" to "7", "tags" to listOf("a", "b", "c")),
        mapOf(
            "name" to listOf(Rules.string(), Rules.min(3)),
            "count" to listOf(Rules.integer(), Rules.between(1, 5)),
            "tags" to listOf(Rules.list(), Rules.max(2)),
        ),
    )
    validator.errors().fields() // [name, count, tags]
    validator.getMessageBag().first("name")
    // The name field must be at least 3 characters.
    validator.getMessageBag().first("count")
    // The count field must be between 1 and 5.
    validator.getMessageBag().first("tags")
    // The tags field must not have more than 2 items.
    ```

الحد `long` أو `BigDecimal`. وتأخذ Kotlin الثابت مثل `5` على أنه `long`؛ أما المتغير من النوع `Int` فاستدعِ معه `toLong()`. و`between` التي حدها الأدنى أكبر من الأعلى ترمي `IllegalArgumentException`.

## طول النص { #text-length }

طول النص يعدّ المحارف بوصفها نقاط ترميز Unicode: الحرف 1، وكذلك الرمز التعبيري (emoji) المكوّن من نقطة ترميز واحدة، مثل 🙂. أما الرمز المركّب من عدة نقاط ترميز فتُعدّ كلها. و`new ValidatorFactory().withCodePointLength(false)` تعدّ كما تعدّ `String.length()` في Java، وفيها يساوي ذلك الرمز 2. راجع [المدقق](validator.md#text-length). مثلًا:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("nickname", "🙂🙂");
    Map<String, List<ValidationRule>> rules = Map.of("nickname", List.of(Rules.string(), Rules.max(3)));

    Validator byCodePoints = new ValidatorFactory().make(input, rules);
    byCodePoints.fails(); // false, the length is 2

    Validator byUnits = new ValidatorFactory().withCodePointLength(false).make(input, rules);
    byUnits.getMessageBag().first("nickname");
    // The nickname field must not be greater than 3 characters.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf("nickname" to "🙂🙂")
    val rules = mapOf("nickname" to listOf(Rules.string(), Rules.max(3)))

    val byCodePoints = ValidatorFactory().make(input, rules)
    byCodePoints.fails() // false, the length is 2

    val byUnits = ValidatorFactory().withCodePointLength(false).make(input, rules)
    byUnits.getMessageBag().first("nickname")
    // The nickname field must not be greater than 3 characters.
    ```

## gt و gte و lt و lte { #compare }

تقارن هذه الأربع حجم الحقل بعدد، أو بحجم حقل آخر. وتقيس كما تقيس [`size`](#size).

تأخذ `gt(5)` عددًا. وتأخذ `gt("other")` اسم حقل. وكل `String` هو اسم حقل دائمًا، حتى `"5"`.

| القاعدة | تنجح حين يكون الحجم | الرسالة للعدد | للنص | للقائمة أو map |
|---|---|---|---|---|
| `gt(3)` | أكبر من 3 | must be greater than 3. | must be greater than 3 characters. | must have more than 3 items. |
| `gte(3)` | 3 أو أكثر | must be greater than or equal to 3. | must be greater than or equal to 3 characters. | must have 3 items or more. |
| `lt(3)` | أصغر من 3 | must be less than 3. | must be less than 3 characters. | must have less than 3 items. |
| `lte(3)` | 3 أو أقل | must be less than or equal to 3. | must be less than or equal to 3 characters. | must not have more than 3 items. |

ومع اسم حقل تكون الرسالة واحدة لكل أنواع القيم، مثل `The <attribute> field must be greater than other.`، والصيغ الأربع هي `must be greater than` و`must be greater than or equal to` و`must be less than` و`must be less than or equal to`، ويتبع كلًّا منها الاسم الذي أعطيته. وأسماء القواعد `gt` و`gte` و`lt` و`lte`.

يُقرأ الحقلان كما تحوّلهما قاعدتا النوع، ويجب أن يكونا من صنف واحد: عددان، أو نصان، أو اثنان كل منهما قائمة أو map. ويفشل الفحص إذا كان الحقل الآخر مفقودًا، أو فشل التحويل، أو كان أحد الطرفين `null`، أو اختلف الصنفان. لذا أعطِ الحقلين قاعدة النوع نفسها. ومن دونها يكون `"9"` و`"10"` نصين فيُقارنان بطوليهما، 1 و2.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("min_price", "10", "max_price", "8", "quantity", "0");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("min_price", List.of(Rules.numeric(), Rules.gte(0)));
    rules.put("max_price", List.of(Rules.numeric(), Rules.gt("min_price")));
    rules.put("quantity", List.of(Rules.integer(), Rules.gt(0)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [max_price, quantity]
    validator.getMessageBag().first("max_price");
    // The max_price field must be greater than min_price.
    validator.getMessageBag().first("quantity");
    // The quantity field must be greater than 0.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("min_price" to "10", "max_price" to "8", "quantity" to "0"),
        mapOf(
            "min_price" to listOf(Rules.numeric(), Rules.gte(0)),
            "max_price" to listOf(Rules.numeric(), Rules.gt("min_price")),
            "quantity" to listOf(Rules.integer(), Rules.gt(0)),
        ),
    )
    validator.errors().fields() // [max_price, quantity]
    validator.getMessageBag().first("max_price")
    // The max_price field must be greater than min_price.
    validator.getMessageBag().first("quantity")
    // The quantity field must be greater than 0.
    ```

والنجمة `*` في الاسم تدل على العنصر نفسه الذي في مفتاح القاعدة، كما في `items.*.min`.

## decimal { #decimal }

تطلب `decimal(2)` منزلتين عشريتين تمامًا، وتطلب `decimal(2, 4)` من 2 إلى 4. والرسالتان `The <attribute> field must have 2 decimal places.` و`The <attribute> field must have 2-4 decimal places.`، واسم القاعدة `decimal`.

المنازل هي منازل القيمة التي تحصل عليها القاعدة، مع الأصفار الأخيرة: في `"1.50"` منزلتان، وكذلك بعد `numeric()`. و`Double` لا يحفظ الأصفار الأخيرة، فالعدد `1.50` في Java له منزلة واحدة. وبعد `integer()` لا توجد منازل. والقيمة عدد Java، أو نص يُقرأ [نصًا عدديًا](type-rules.md#number-text) بالأرقام من `0` إلى `9`. وكل قيمة أخرى تفشل، وكذلك العدد الذي يتجاوز حد الحجم 1000.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("price", "19.9", "weight", "1.50", "rate", "0.125");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("price", List.of(Rules.numeric(), Rules.decimal(2)));
    rules.put("weight", List.of(Rules.numeric(), Rules.decimal(2)));
    rules.put("rate", List.of(Rules.numeric(), Rules.decimal(0, 2)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [price, rate]
    validator.getMessageBag().first("price");
    // The price field must have 2 decimal places.
    validator.getMessageBag().first("rate");
    // The rate field must have 0-2 decimal places.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("price" to "19.9", "weight" to "1.50", "rate" to "0.125"),
        mapOf(
            "price" to listOf(Rules.numeric(), Rules.decimal(2)),
            "weight" to listOf(Rules.numeric(), Rules.decimal(2)),
            "rate" to listOf(Rules.numeric(), Rules.decimal(0, 2)),
        ),
    )
    validator.errors().fields() // [price, rate]
    validator.getMessageBag().first("price")
    // The price field must have 2 decimal places.
    validator.getMessageBag().first("rate")
    // The rate field must have 0-2 decimal places.
    ```

العدد السالب، أو الحد الأدنى الأكبر من الأعلى، يرمي `IllegalArgumentException`.

## digits و digitsBetween و maxDigits و minDigits { #digits }

تعدّ هذه الأربع الأرقام. وتبدأ الرسالة بـ `The <attribute> field `.

| القاعدة | تنجح مع | `ruleName()` | الرسالة |
|---|---|---|---|
| `digits(3)` | 3 أرقام تمامًا | `digits` | must be 3 digits. |
| `digitsBetween(3, 5)` | من 3 إلى 5 أرقام | `digits_between` | must be between 3 and 5 digits. |
| `maxDigits(5)` | أرقام، 5 على الأكثر | `max_digits` | must not have more than 5 digits. |
| `minDigits(3)` | أرقام، 3 على الأقل | `min_digits` | must have at least 3 digits. |

يجب أن يحتوي النص على `0` إلى `9` فقط: فالإشارة والفاصلة والمسافة والنص الفارغ تفشل، والأصفار البادئة محسوبة. ويجب أن يكون العدد صحيحًا، غير سالب، لا يزيد على 1000 رقم، ويُعدّ بحسب قيمته، فللصفر رقم واحد.

مع `integer()` يكون النص `"007"` هو العدد 7، وله رقم واحد، فتفشل `digits(3)`: إذ كانت `validated()` ستعيد 7. والرمز الذي يبدأ بأصفار نص: استعمل له `string()`.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("code", "007", "number", "007", "zip", "123");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("code", List.of(Rules.string(), Rules.digits(3)));
    rules.put("number", List.of(Rules.integer(), Rules.digits(3)));
    rules.put("zip", List.of(Rules.string(), Rules.digitsBetween(4, 5)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [number, zip]
    validator.getMessageBag().first("number");
    // The number field must be 3 digits.
    validator.getMessageBag().first("zip");
    // The zip field must be between 4 and 5 digits.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "007", "number" to "007", "zip" to "123"),
        mapOf(
            "code" to listOf(Rules.string(), Rules.digits(3)),
            "number" to listOf(Rules.integer(), Rules.digits(3)),
            "zip" to listOf(Rules.string(), Rules.digitsBetween(4, 5)),
        ),
    )
    validator.errors().fields() // [number, zip]
    validator.getMessageBag().first("number")
    // The number field must be 3 digits.
    validator.getMessageBag().first("zip")
    // The zip field must be between 4 and 5 digits.
    ```

العدد السالب، أو الحد الأدنى الأكبر من الأعلى، يرمي `IllegalArgumentException`.

## multipleOf { #multiple-of }

تطلب `multipleOf(5)` مضاعفًا دقيقًا للعدد 5، بلا تقريب. ويجب أن تكون القيمة عدد Java، فأضف `numeric()` أو `integer()` للحقل الذي يحمل نصًا. والرسالة `The <attribute> field must be a multiple of 5.`، واسم القاعدة `multiple_of`.

=== "Java"
    ```java
    import java.math.BigDecimal;

    Map<String, Object> input = Map.of("quantity", "12", "price", "0.15");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("quantity", List.of(Rules.integer(), Rules.multipleOf(5)));
    rules.put("price", List.of(Rules.numeric(), Rules.multipleOf(new BigDecimal("0.05"))));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [quantity]
    validator.getMessageBag().first("quantity");
    // The quantity field must be a multiple of 5.
    ```
=== "Kotlin"
    ```kotlin
    import java.math.BigDecimal

    val validator = ValidatorFactory().make(
        mapOf("quantity" to "12", "price" to "0.15"),
        mapOf(
            "quantity" to listOf(Rules.integer(), Rules.multipleOf(5)),
            "price" to listOf(Rules.numeric(), Rules.multipleOf(BigDecimal("0.05"))),
        ),
    )
    validator.errors().fields() // [quantity]
    validator.getMessageBag().first("quantity")
    // The quantity field must be a multiple of 5.
    ```

المقسوم عليه `long` أو `BigDecimal`. والمقسوم عليه الصفر، أو الذي يزيد على 1000 رقم، أو الذي يتجاوز مقياسه 1000، يرمي `IllegalArgumentException`.

تعيد `multipleOf` كائنًا من `MultipleOfRule`. وحد حجمه `MultipleOfRule.DEFAULT_MAX_LIMIT` (1000): فالعدد الذي أرقامه المعنوية أكثر، أو مقياسه أكبر، يفشل. وتعيد `withMaxLimit(int)` قاعدة بحد آخر، وتقرأه `maxLimit()`، والحد الأقل من 1 يرمي `IllegalArgumentException`.

## null والنص الفارغ والحقل المفقود { #null-empty }

- تفشل `null` ما لم يسمح بها الحقل بـ [`Rules.nullable()`](rules.md#allows-null). ورسالتها في قواعد الحجم هي رسالة القيمة التي لا حجم لها.
- النص الفارغ والنص الذي كله مسافات يُفحصان كأي نص: حجم `""` هو 0، فتفشله `min(1)`. ولا تشمل `nullable()` النص الفارغ.
- الحقل المفقود لا يُفحص. أضف [`required()`](presence-rules.md#basic) لتطلبه.

## الأخطاء { #errors }

قواعد هذه الصفحة تعمل على حقل، لذا ترفضها [`after`](validator.md#after) بالرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). وكذلك اسم حقل في `gt` أو `gte` أو `lt` أو `lte` فيه نجوم أكثر من مفتاح القاعدة. ووسيط `null` يرمي `NullPointerException`، واسم الحقل الفارغ أو الذي فيه مقطع فارغ يرمي `IllegalArgumentException`.
