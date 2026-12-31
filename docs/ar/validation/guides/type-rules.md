# قواعد النوع { #type-rules }

تفحص قاعدة النوع (type rule) نوع القيمة التي يحملها الحقل. تشحن Diwan Validation تسع قواعد منها، وتعطيها كلها `Rules`: `string()` و`integer()` و`numeric()` و`booleanValue()` و`array()` و`list()` و`arrayKeys(...)` و`date()` و`dateFormat(...)`. استعمل واحدة حين يجب أن يكون الحقل نصًا أو عددًا أو قيمة منطقية أو map أو قائمة أو تاريخًا. وللأخيرتين [صفحتهما الخاصة](date-rules.md). وهي تفحص النوع فقط. ولفحص القيمة نفسها أضف قاعدة [حجم](size-rules.md) أو [مجموعة](set-rules.md) أو [نص](text-rules.md)، أو [اكتب قاعدة](rules.md).

## ما تفعله قاعدة النوع { #what }

تفحص قاعدة النوع القيمة وتحوّلها إلى نوع واحد. وتعمل قبل بقية قواعد قائمتها، أينما وضعتها. تأخذ القواعد الأخرى القيمة المحوّلة (cast value)، وتعيدها `validated()`. وحين يفشل فحص النوع تُتخطى بقية قواعد تلك القائمة للحقل. أما [القاعدة الضمنية](rules.md#implicit) فمختلفة: تعمل أولًا، وتأخذ قيمة الإدخال.

تحمل قائمة القواعد قاعدة نوع واحدة على الأكثر. و`arrayKeys(...)` تفحص أصلًا أن القيمة map، فتقف وحدها دون `array()`. وقاعدتا نوع في قائمة واحدة تجعلان `make` ترمي `DiwanContractsValidationTypeRuleDuplicateException`.

| القاعدة | تقبل | ما تحمله `validated()` | `ruleName()` |
|---|---|---|---|
| `Rules.string()` | `String` | الـ `String` نفسه | `string` |
| `Rules.integer()` | عدد صحيح، نصًا أو عدد Java | `Long` | `integer` |
| `Rules.numeric()` | عدد، نصًا أو عدد Java | `BigDecimal` | `numeric` |
| `Rules.booleanValue()` | `true` و`false` وصيغهما المطابقة | `Boolean` | `boolean` |
| `Rules.array()` | map أو قائمة | الـ map أو القائمة | `array` |
| `Rules.list()` | قائمة | القائمة | `list` |
| `Rules.arrayKeys(...)` | map لا تحوي إلا المفاتيح المسمّاة | الـ map | `array_keys` |
| [`Rules.date()`](date-rules.md#date) | يوم مثل `2024-01-05` | `LocalDate` | `date` |
| [`Rules.dateFormat(...)`](date-rules.md#date-format) | نص على صيغة formatter | النوع المسمّى | `date_format` |

كائن القاعدة لا يتغير أبدًا. تستطيع أن تشاركه بين قوائم القواعد والمدققين وخيوط التنفيذ (threads).

## string { #string }

تقبل `Rules.string()` قيمة من النوع `String` وتُبقيها كما هي، ومن ذلك النص الفارغ والنص الذي كله مسافات. وكل قيمة أخرى تفشل: عدد، و`Character`، و`StringBuilder`، وmap، و`null`. مثلًا:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator passes = new ValidatorFactory().make(
            Map.of("name", "Ali"),
            Map.of("name", List.of(Rules.string())));
    passes.validated(); // {name=Ali}

    Validator fails = new ValidatorFactory().make(
            Map.of("name", 5),
            Map.of("name", List.of(Rules.string())));
    fails.errors().field("name").first().get().message();
    // The name field must be a string.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val passes = ValidatorFactory().make(
        mapOf("name" to "Ali"),
        mapOf("name" to listOf(Rules.string())),
    )
    passes.validated() // {name=Ali}

    val fails = ValidatorFactory().make(
        mapOf("name" to 5),
        mapOf("name" to listOf(Rules.string())),
    )
    fails.errors().field("name").first().get().message()
    // The name field must be a string.
    ```

## integer { #integer }

تقبل `Rules.integer()` عددًا صحيحًا وتعيد `Long`. وهي تقرأ نصًا مثل `"42"`؛ راجع [نص العدد](#number-text). وتقبل أيضًا `Byte` أو `Short` أو `Integer` أو `Long` أو `BigInteger` أو `BigDecimal` أو `Float` أو `Double` قيمته عدد صحيح؛ راجع [الأعداد ذات النوع](#typed-numbers). وكل قيمة أخرى تفشل.

القيمة التي ليست عددًا صحيحًا تفشل برسالة `The <attribute> field must be an integer.` والعدد الخارج عن مدى `Long` يفشل برسالة `The <attribute> field is outside the supported range.` وإن أردت `Int` فمرّر النتيجة إلى `Math.toIntExact`. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("quantity", "42"),
            Map.of("quantity", List.of(Rules.integer())));
    passes.validated(); // {quantity=42}, a Long

    Validator fails = new ValidatorFactory().make(
            Map.of("quantity", "4.5"),
            Map.of("quantity", List.of(Rules.integer())));
    fails.errors().field("quantity").first().get().message();
    // The quantity field must be an integer.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("quantity" to "42"),
        mapOf("quantity" to listOf(Rules.integer())),
    )
    passes.validated() // {quantity=42}, a Long

    val fails = ValidatorFactory().make(
        mapOf("quantity" to "4.5"),
        mapOf("quantity" to listOf(Rules.integer())),
    )
    fails.errors().field("quantity").first().get().message()
    // The quantity field must be an integer.
    ```

## numeric { #numeric }

تقبل `Rules.numeric()` عددًا وتعيد `BigDecimal`. وهي تقرأ نصًا مثل `"19.99"`؛ راجع [نص العدد](#number-text). وتقبل أيضًا `Byte` أو `Short` أو `Integer` أو `Long` أو `BigInteger` أو `BigDecimal` أو `Float` أو `Double`؛ راجع [الأعداد ذات النوع](#typed-numbers). وكل قيمة أخرى تفشل برسالة `The <attribute> field must be a number.` والعدد الذي يتجاوز [حد الحجم](#size-limit) يفشل برسالة `The <attribute> field is outside the supported range.`

يحتفظ النص بمنازله العشرية: `"05.50"` يعطي 5.50. وترى `BigDecimal.equals` أن 5.50 و5.5 مختلفان، فقارن القيم بـ `compareTo`. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("price", "19.99"),
            Map.of("price", List.of(Rules.numeric())));
    passes.validated(); // {price=19.99}, a BigDecimal

    Validator fails = new ValidatorFactory().make(
            Map.of("price", "cheap"),
            Map.of("price", List.of(Rules.numeric())));
    fails.errors().field("price").first().get().message();
    // The price field must be a number.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("price" to "19.99"),
        mapOf("price" to listOf(Rules.numeric())),
    )
    passes.validated() // {price=19.99}, a BigDecimal

    val fails = ValidatorFactory().make(
        mapOf("price" to "cheap"),
        mapOf("price" to listOf(Rules.numeric())),
    )
    fails.errors().field("price").first().get().message()
    // The price field must be a number.
    ```

## booleanValue { #boolean }

تقبل `Rules.booleanValue()` قيمة منطقية وتعيد `Boolean`. تعطي `true` والعدد 1 والنص المطابق `"true"` أو `"1"` القيمة `true`. وتعطي `false` والعدد 0 والنص المطابق `"false"` أو `"0"` القيمة `false`. وكل قيمة أخرى تفشل، بالرسالة `The <attribute> field must be true or false.`، ومنها `null` والنص الفارغ والنص الذي كله مسافات و`"yes"` و`"on"` و`"TRUE"` والنص الذي حوله مسافات والعدد 2 والـ map والقائمة.

لا يتغير إلا القيمة المحوّلة. وتظل الشروط و[قواعد المقارنة](comparison-rules.md) تقرأ القيمة كما أُرسلت. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("active", "1"),
            Map.of("active", List.of(Rules.booleanValue())));
    passes.validated(); // {active=true}, a Boolean

    Validator fails = new ValidatorFactory().make(
            Map.of("active", "yes"),
            Map.of("active", List.of(Rules.booleanValue())));
    fails.errors().field("active").first().get().message();
    // The active field must be true or false.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("active" to "1"),
        mapOf("active" to listOf(Rules.booleanValue())),
    )
    passes.validated() // {active=true}, a Boolean

    val fails = ValidatorFactory().make(
        mapOf("active" to "yes"),
        mapOf("active" to listOf(Rules.booleanValue())),
    )
    fails.errors().field("active").first().get().message()
    // The active field must be true or false.
    ```

## array { #array }

تقبل `Rules.array()` قيمة من النوع `Map` أو `List`، ولو كانت فارغة، وتحفظ شكلها: تبقى الـ map map وتبقى القائمة قائمة. وكل قيمة أخرى تفشل، مثل النص و`Set` ومصفوفة Java و`null`. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags", List.of(Rules.array())));
    passes.validated(); // {tags=[new, sale]}

    Validator fails = new ValidatorFactory().make(
            Map.of("tags", "new"),
            Map.of("tags", List.of(Rules.array())));
    fails.errors().field("tags").first().get().message();
    // The tags field must be an array.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags" to listOf(Rules.array())),
    )
    passes.validated() // {tags=[new, sale]}

    val fails = ValidatorFactory().make(
        mapOf("tags" to "new"),
        mapOf("tags" to listOf(Rules.array())),
    )
    fails.errors().field("tags").first().get().message()
    // The tags field must be an array.
    ```

## list { #list }

تقبل `Rules.list()` قيمة من النوع `List`، ولو كانت فارغة. وكل قيمة أخرى تفشل، ومنها الـ map، ولو كان مفتاحاها `"0"` و`"1"`. ويفشل أيضًا `Set` ومصفوفة Java والنص و`null`. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags", List.of(Rules.list())));
    passes.validated(); // {tags=[new, sale]}

    Validator fails = new ValidatorFactory().make(
            Map.of("tags", Map.of("0", "new")),
            Map.of("tags", List.of(Rules.list())));
    fails.errors().field("tags").first().get().message();
    // The tags field must be a list.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags" to listOf(Rules.list())),
    )
    passes.validated() // {tags=[new, sale]}

    val fails = ValidatorFactory().make(
        mapOf("tags" to mapOf("0" to "new")),
        mapOf("tags" to listOf(Rules.list())),
    )
    fails.errors().field("tags").first().get().message()
    // The tags field must be a list.
    ```

## arrayKeys { #array-keys }

تقبل `Rules.arrayKeys("city", "zip")` قيمة من النوع `Map` كل مفاتيحها من الأسماء التي تعطيها. ولا بأس بأن يغيب اسم عن الـ map، والـ map الفارغة تنجح. والـ map التي فيها أي مفتاح آخر تفشل مرة واحدة، برسالة `The <attribute> field has keys that are not allowed.` ولا تسرد الرسالة المفاتيح. والمفتاح الذي ليس `String`، مثل العدد 1، يفشل بالطريقة نفسها، وكذلك المفتاح `null`. والقيمة التي ليست map، ومنها القائمة، تفشل برسالة `The <attribute> field must be a map.`

أعط اسمًا واحدًا على الأقل: التوقيع هو `arrayKeys(first, more...)`، فالاستدعاء دون اسم لا يُترجَم (compile). واسم `null` يرمي `NullPointerException`. مثلًا:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs")),
            Map.of("address", List.of(Rules.arrayKeys("city", "zip"))));
    passes.validated(); // {address={city=Homs}}

    Validator fails = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs", "country", "SY")),
            Map.of("address", List.of(Rules.arrayKeys("city", "zip"))));
    fails.errors().field("address").first().get().message();
    // The address field has keys that are not allowed.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs")),
        mapOf("address" to listOf(Rules.arrayKeys("city", "zip"))),
    )
    passes.validated() // {address={city=Homs}}

    val fails = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs", "country" to "SY")),
        mapOf("address" to listOf(Rules.arrayKeys("city", "zip"))),
    )
    fails.errors().field("address").first().get().message()
    // The address field has keys that are not allowed.
    ```

## نص العدد { #number-text }

تقرأ `integer()` و`numeric()` النص بصيغة واحدة: `+` أو `-` اختيارية، ثم أرقام. وتسمح `numeric()` أيضًا بنقطة واحدة، مع رقم في أحد جانبيها على الأقل. وتُزال المسافات وسائر المحارف البيضاء (whitespace) وعلامات اتجاه النص U+200E وU+200F وU+061C من الطرفين فقط. والعلامة التي تقع داخل العدد تجعل النص يفشل، لأنها قد تعرض عددًا غير العدد المقروء.

| النص | `integer()` | `numeric()` |
|---|---|---|
| `"05"` | 5 | 5 |
| `"+5"` | 5 | 5 |
| `" 5 "` | 5 | 5 |
| `".5"` | تفشل | 0.5 |
| `"5."` | تفشل | 5 |
| `"1e3"` | تفشل | تفشل |
| `"5.0"` | تفشل | 5.0 |
| `""` أو `"   "` | تفشل | تفشل |

العدد يفقد أصفاره البادئة. الرمز مثل `"007"` والرمز البريدي ورقم الهاتف نص: استعمل `string()` لها.

## الأعداد ذات النوع { #typed-numbers }

قد يحمل الإدخال عدد Java أصلًا، مثلًا من قارئ JSON.

| القيمة | `integer()` | `numeric()` |
|---|---|---|
| `5.0` (`Double`) | 5 | 5 |
| `5.5` (`Double`) | تفشل | 5.5 |
| `19.99` (`Double`) | تفشل | 19.99 |
| `19.99f` (`Float`) | تفشل | 19.99 |
| `true` | تفشل | تفشل |
| `NaN` أو ما لا نهاية | تفشل | تفشل |

الـ `Float` أو `Double` ذو الجزء الكسري يصير عددًا عشريًا قصيرًا يُقرأ من جديد العدد نفسه، فتبقى `19.99` هي 19.99. مثلًا:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("price", 19.99f),
            Map.of("price", List.of(Rules.numeric())));
    validator.validated(); // {price=19.99}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("price" to 19.99f),
        mapOf("price" to listOf(Rules.numeric())),
    )
    validator.validated() // {price=19.99}
    ```

## أرقام الكتابات الأخرى { #unicode-digits }

افتراضيًا لا يستعمل نص العدد إلا الأرقام من `0` إلى `9`. تعيد `withUnicodeDigits()` قاعدة تقبل أيضًا الأرقام العشرية في الكتابات الأخرى، مثل الأرقام العربية الهندية. وتعمل على `integer()` و`numeric()`. ويجب أن تأتي كل أرقام العدد الواحد من مجموعة العشرة نفسها.

وهي تغيّر الأرقام فقط. فالإشارة تبقى `+` أو `-`، والنقطة تبقى `.`. والفاصلة العشرية العربية وعلامة الطرح U+2212 تفشلان.

وبعض أرقام الكتابات الأخرى تشبه أرقام ASCII مختلفة عنها، فاعرض القيمة التي تعيدها `validated()` لا نص الإدخال. مثلًا:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("quantity", "٤٢"),
            Map.of("quantity", List.of(Rules.integer().withUnicodeDigits())));
    validator.validated(); // {quantity=42}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("quantity" to "٤٢"),
        mapOf("quantity" to listOf(Rules.integer().withUnicodeDigits())),
    )
    validator.validated() // {quantity=42}
    ```

## حد الحجم { #size-limit }

قد يستهلك العدد الطويل جدًا وقتًا وذاكرة كثيرين. لذلك لـ `numeric()` حد حجم يحمي تطبيقك من الإدخال الضخم. وهو ليس قاعدة على القيمة: قد يكون السعر تحت الحد وهو مع ذلك أعلى بكثير مما يقبله تطبيقك.

يعدّ الحد ثلاثة أشياء:

- في النص: المحارف كما وصلت، ومنها المسافات الخارجية وعلامات الاتجاه.
- في عدد Java: أرقامه المعنوية (significant digits).
- في عدد Java: مقياسه (scale)، على أي من جانبي الصفر. مقياس `0.0000001` يساوي 7.

القيمة الافتراضية 1000، وهي قيمة `NumericRule.DEFAULT_MAX_LIMIT`. تعيد `withMaxLimit` قاعدة جديدة بحد آخر، وتعيد `maxLimit()` الحد المعمول به. والحد الأقل من 1 يرمي `IllegalArgumentException`. وتحتفظ `withMaxLimit` و`withUnicodeDigits()` كل منهما بإعداد الأخرى. ووقت قراءة العدد يزداد أسرع بكثير من طوله، فأبق الحد في حدود الآلاف. مثلًا:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.rule.NumericRule;

    NumericRule price = Rules.numeric().withMaxLimit(6);
    price.maxLimit(); // 6

    Validator validator = new ValidatorFactory().make(
            Map.of("price", "1234567"),
            Map.of("price", List.of(price)));
    validator.errors().field("price").first().get().message();
    // The price field is outside the supported range.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.rule.NumericRule

    val price: NumericRule = Rules.numeric().withMaxLimit(6)
    price.maxLimit() // 6

    val validator = ValidatorFactory().make(
        mapOf("price" to "1234567"),
        mapOf("price" to listOf(price)),
    )
    validator.errors().field("price").first().get().message()
    // The price field is outside the supported range.
    ```

ليس لـ `integer()` دالة `withMaxLimit`. فالـ `Long` يحدّ قيمتها أصلًا، والنص الأطول من 1000 محرف يفشل لأنه خارج المدى المدعوم.

## null والحقول المفقودة { #null-missing }

يُتخطى الحقل المفقود: فقواعد النوع الجاهزة ليست ضمنية. أما `null` الموجودة فتفشل برسالة النوع. وللسماح بها أضف [`Rules.nullable()`](rules.md#allows-null) إلى قائمة القواعد؛ وعندئذ لا تُستدعى قاعدة النوع وتحتفظ `validated()` بـ `null`. والنص الفارغ ليس `null`، فيُفحص كالمعتاد. ولتطلب الحقل أو قيمة له، أضف [قاعدة وجود](presence-rules.md)، مثل `Rules.required()`.

## الأب والقواعد التي تحته { #parents }

تستطيع قاعدة نوع أن تفحص أبًا، بينما تفحص قواعد أخرى الحقول التي تحته. يُفحص الأب كما أُرسل. وحين يكون للأب قواعد تحته لا تعيد `validated()` إلا الأبناء الذين لهم قواعد، مهما كانت قاعدة نوع الأب. راجع [البيانات المتداخلة](nested-data.md#validated). مثلًا:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items", List.of(Rules.list()));
    rules.put("items.*.price", List.of(Rules.numeric()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("price", "19.99", "note", "gift"))),
            rules);
    validator.validated(); // {items=[{price=19.99}]}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("price" to "19.99", "note" to "gift"))),
        mapOf(
            "items" to listOf(Rules.list()),
            "items.*.price" to listOf(Rules.numeric()),
        ),
    )
    validator.validated() // {items=[{price=19.99}]}
    ```

فـ `arrayKeys(...)` على الأب ترفض المفتاح الزائد، لكن المفتاح المسمّى لا يعود إلا حين تكون له قاعدة خاصة به. ولكي تستعيد الـ map كلها لا تعط الأب قواعد تحته.

## الأخطاء { #errors }

تبلّغ قاعدة النوع عن الفشل كأي قاعدة أخرى؛ وعندئذ تطلق `validate()` و`validated()` الرمز `VALIDATION_FAILED`. وقاعدتا نوع في قائمة قواعد واحدة تطلقان `VALIDATION_TYPE_RULE_DUPLICATE` من `make` و`sometimes`. ولا تحمل الرسائل القيمة أبدًا. ولكتابة نصك الخاص استعمل [مفتاح الرسالة](../reference/message-keys.md) للفشل. ولكل من `integer` و`numeric` و`array_keys` رسالتان تحت `ruleName()` واحد، ولكل منهما مفتاحها. راجع [رموز الأخطاء](../reference/error-codes.md) و[الأخطاء](../errors.md).
