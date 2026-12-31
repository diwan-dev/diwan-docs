# البيانات المتداخلة { #nested-data }

الإدخال شجرة من maps وقوائم. مفتاح القاعدة مسار داخل تلك الشجرة، بنقاط بين المستويات. تُستدعى القاعدة بمسار القيمة التي تفحصها، وتستعمل الأخطاء المسار نفسه. تستعمل الأمثلة `Rules.required()` الجاهزة؛ راجع [قواعد الوجود](presence-rules.md). وقائمة القواعد الفارغة تسمّي حقلًا دون فحصه.

## المفاتيح المنقّطة { #dotted-keys }

يصل `address.city` إلى المدخل `city` في الـ map المسماة `address`:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator validator = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs", "zip", "1000")),
            Map.of("address.city", List.of(Rules.required())));

    validator.validated(); // {address={city=Homs}}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs", "zip" to "1000")),
        mapOf("address.city" to listOf(Rules.required())),
    )

    validator.validated() // {address={city=Homs}}
    ```

المسار يعني مستويات دائمًا. يقرأ المفتاح `a.b` العنصر `b` داخل `a`، ولا يقرأ أبدًا مدخلًا في map مفتاحه نفسه `a.b`. المفتاح الذي يحوي نقطة في map لا يمكن أن يسمّيه مسار؛ لكن [الـ wildcard](#wildcards) يصل إليه. المقطع المسمّى يطابق المفاتيح النصية فقط، فالـ map التي مفاتيحها `Integer` يُوصل إليها بـ `*`.

## فهارس القوائم { #list-indexes }

الرقم يسمّي عنصرًا واحدًا في قائمة، والعدّ من 0:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags.1", List.of(Rules.required())));

    validator.validated(); // {tags=[sale]}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags.1" to listOf(Rules.required())),
    )

    validator.validated() // {tags=[sale]}
    ```

فهرس القائمة هو `0` أو أرقام لا تبدأ بـ `0`، دون إشارة. المقطع مثل `01` أو `+1` لا يسمّي أي عنصر في القائمة، فيُعدّ الحقل مفقودًا. وفي map يكون المقطع نفسه مفتاحًا نصيًا عاديًا.

## الـ wildcards { #wildcards }

‏`*` التي تشكّل مقطعًا كاملًا تمثل كل عنصر في قائمة، أو كل قيمة في map:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("name", "Pen"), Map.of("price", 2))),
            Map.of("items.*.name", List.of(Rules.required())));

    validator.errors().fields(); // [items.1.name]
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("name" to "Pen"), mapOf("price" to 2))),
        mapOf("items.*.name" to listOf(Rules.required())),
    )

    validator.errors().fields() // [items.1.name]
    ```

- تُستدعى القاعدة بالمسار الفعلي، مثل `items.0.name`، مسارًا بعد آخر.
- نجمتان تعطيان كل توليفة من الموضعين.
- القائمة الفارغة أو الأب المفقود لا يشغّل شيئًا، ولا القواعد الضمنية. أعط الأب قواعده الخاصة، مثل [`present()` و`list()`](presence-rules.md#same-item).
- العنصر الذي ليس map ولا قائمة يُعدّ فاقدًا لـ `name` فيه.

تُجمَّع الأخطاء بنص المسار. مدخل map مفتاحه `a.b` والمدخل `b` داخل `a` يظهر كلاهما `a.b`، مع أن قواعدهما وقيمهما المحوّلة تبقى منفصلة.

المفتاح الذي فيه نقطة وتطابقه `*` يبقى مفتاحًا واحدًا، وكذلك حين [تطلب قاعدة مسارًا](rules.md#paths-under-a-star) بـ `*`. ومفتاح الـ map الذي تطابقه `*` لا يزيد طوله على 255 حرفًا افتراضيًا؛ راجع [حد طول المفتاح](validator.md#key-length-limit).

### النجمة والفهرس معًا { #star-and-index }

تنطبق قواعد `items.*.id` وقواعد `items.0.id` كلتاهما على `id` في العنصر الأول، أيًّا كان المفتاح الأسبق في map القواعد. ولا يحل أحد المفتاحين محل الآخر:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.id", List.of(Rules.integer()));
    rules.put("items.0.id", List.of(Rules.required()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("name", "Pen"), Map.of("id", "abc"))),
            rules);

    validator.errors().fields(); // [items.0.id, items.1.id]
    validator.getMessageBag().first("items.0.id");
    // The items.0.id field is required.
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "items.*.id" to listOf(Rules.integer()),
        "items.0.id" to listOf(Rules.required()),
    )

    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("name" to "Pen"), mapOf("id" to "abc"))),
        rules,
    )

    validator.errors().fields() // [items.0.id, items.1.id]
    validator.getMessageBag().first("items.0.id")
    // The items.0.id field is required.
    ```

حين يحمل المفتاحان كلاهما قاعدة نوع، تحتفظ `validated()` بالقيمة التي حوّلتها آخرهما بحسب [ترتيب التشغيل](validator.md#run-order).

الرقم في المفتاح يسمّي عنصرًا في قائمة أو مفتاحًا نصيًا. ولا يسمّي مفتاح map من نوع `Integer`: ففي map فيها المفتاح 1 يُقرأ `items.1.id` مفقودًا، بينما يصل `items.*.id` إلى المدخل.

لاختيار قواعد كل عنصر من بياناته، راجع [`Rules.forEach` و`Rules.onlyWhen`](holding-rules.md#for-each)؛ ولفحص كائن متداخل مقابل شكل من عدة أشكال، راجع [`Rules.anyOf`](holding-rules.md#any-of-object). والحقل الذي لا تختار له `onlyWhen` أو `forEach` أي قاعدة لا يظهر في `validated()`.

## المفاتيح المعيبة { #malformed-keys }

المفتاح الفارغ، أو الذي فيه مقطع فارغ مثل `.a` أو `a.` أو `a..b`، ترفضه `make` و`sometimes` بالاستثناء `DiwanValidationRuleKeyMalformedException`، ورمزه `RULE_KEY_MALFORMED`:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException;

    try {
        new ValidatorFactory().make(Map.of(), Map.of("address..city", List.of()));
    } catch (DiwanValidationRuleKeyMalformedException e) {
        System.out.println(e.getMessage());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException

    try {
        ValidatorFactory().make(emptyMap(), mapOf("address..city" to emptyList()))
    } catch (e: DiwanValidationRuleKeyMalformedException) {
        println(e.message)
    }
    ```

## ما تعيده validated() { #validated }

تعيد `validated()` نسخة للقراءة فقط من الإدخال لا تحمل إلا ما تسمّيه قواعدك:

- البيانات التي لا قاعدة لها لا تعود أبدًا.
- الحقل الذي له قاعدة ولا قاعدة تحته يعود بقيمته كاملة. والحقل المسمّى بقائمة قواعد فارغة يعود كما أُرسل.
- الحقل المفقود يبقى خارج النتيجة. و`null` الموجودة تُحفظ.
- الحقل الذي له قاعدة نوع يحمل القيمة المحوّلة.
- تبقى الـ map map والقائمة قائمة. تبقى عناصر القائمة المحفوظة بترتيب الإدخال وتُرقَّم من جديد من 0. وتتبع مفاتيح الـ map ترتيب قواعدك.

قائمة القواعد الفارغة تقبل أي قيمة للحقل الذي تسمّيه:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("note", Map.of("text", "hi"), "role", "admin"),
            Map.of("note", List.of()));

    validator.validated(); // {note={text=hi}}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("note" to mapOf("text" to "hi"), "role" to "admin"),
        mapOf("note" to emptyList()),
    )

    validator.validated() // {note={text=hi}}
    ```

### أب له قواعد تحته { #parents }

حين يكون للأب قواعد خاصة به وقواعد تحته، يعيد فقط أبناءه الذين لهم قواعد. ويعود فارغًا حين لا يُرسل أي منهم، فتعرف مع ذلك أن الحقل أُرسل:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(Rules.required()));
    rules.put("address.city", List.of());
    rules.put("items", List.of(Rules.required()));
    rules.put("items.*.name", List.of());

    Validator validator = new ValidatorFactory().make(
            Map.of("address", Map.of("zip", "1000"), "items", List.of(Map.of("evil", 1))),
            rules);

    validator.validated(); // address is {} and items is []
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("address" to mapOf("zip" to "1000"), "items" to listOf(mapOf("evil" to 1))),
        mapOf(
            "address" to listOf(Rules.required()),
            "address.city" to emptyList(),
            "items" to listOf(Rules.required()),
            "items.*.name" to emptyList(),
        ),
    )

    validator.validated() // address is {} and items is []
    ```

الأب الذي قيمته `null` يبقى `null`. والأب الذي هو قيمة عادية، مثل نص حيث تُنتظر map، يعود بتلك القيمة، أو بقيمته المحوّلة حين يكون له قاعدة نوع. أما التحويل إلى map أو قائمة [فيعود فارغًا](#text-cast-to-map). ولرفض القيم العادية، أعط الأب قاعدة تفشل لكل ما ليس map أو قائمة.

### قاعدة نوع على الأب { #parent-type-rule }

قاعدة النوع على أب له قواعد تحته لا تضع قيمتها المحوّلة في النتيجة. يحمل الأب أبناءه الذين لهم قواعد، مقروءين من الإدخال. وحين تريد أن يعود الأب كائنًا، لا تعطه قواعد تحته ودع قاعدة نوعه تفحص ما بداخله:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public record Address(String city, String zip) {
    }

    public final class AddressType implements TypeRule<Address> {
        @Override
        public Address cast(String attribute, Object value, Failures fail) {
            if (value instanceof Map<?, ?> map
                    && map.get("city") instanceof String city
                    && map.get("zip") instanceof String zip) {
                return new Address(city, zip);
            }
            fail.fail("The " + attribute + " field must hold a city and a zip.");
            return null;
        }

        @Override
        public String ruleName() {
            return "address";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    data class Address(val city: String, val zip: String)

    class AddressType : TypeRule<Address> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Address? {
            val map = value as? Map<*, *>
            val city = map?.get("city")
            val zip = map?.get("zip")
            if (city is String && zip is String) {
                return Address(city, zip)
            }
            fail.fail("The $attribute field must hold a city and a zip.")
            return null
        }

        override fun ruleName(): String = "address"
    }
    ```

مجموعتا القواعد تعطيان نتيجتين مختلفتين للإدخال نفسه:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("address", Map.of("city", "Homs", "zip", "1000"));

    new ValidatorFactory()
            .make(input, Map.of("address", List.of(new AddressType())))
            .validated(); // address is Address[city=Homs, zip=1000]

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(new AddressType()));
    rules.put("address.city", List.of());
    new ValidatorFactory()
            .make(input, rules)
            .validated(); // {address={city=Homs}}
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("address" to mapOf("city" to "Homs", "zip" to "1000"))

    ValidatorFactory()
        .make(input, mapOf("address" to listOf(AddressType())))
        .validated() // address is Address(city=Homs, zip=1000)

    ValidatorFactory()
        .make(input, mapOf("address" to listOf(AddressType()), "address.city" to emptyList()))
        .validated() // {address={city=Homs}}
    ```

### نص يُحوَّل إلى map { #text-cast-to-map }

حين يكون إدخال الأب نصًا، وتحوّله قاعدة نوعه إلى map، وتحته قواعد، يعود الأب فارغًا. القواعد التي تحته تقرأ الإدخال، فلم يفحص أحد مدخلات الـ map المحوّلة:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public final class CityText implements TypeRule<Map<String, String>> {
        @Override
        public Map<String, String> cast(String attribute, Object value, Failures fail) {
            if (value instanceof String city) {
                return Map.of("city", city);
            }
            fail.fail("The " + attribute + " field must be text.");
            return null;
        }

        @Override
        public String ruleName() {
            return "city_text";
        }
    }

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(new CityText()));
    rules.put("address.city", List.of());
    new ValidatorFactory()
            .make(Map.of("address", "Homs"), rules)
            .validated(); // {address={}}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class CityText : TypeRule<Map<String, String>> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Map<String, String>? {
            if (value is String) {
                return mapOf("city" to value)
            }
            fail.fail("The $attribute field must be text.")
            return null
        }

        override fun ruleName(): String = "city_text"
    }

    ValidatorFactory()
        .make(mapOf("address" to "Homs"),
            mapOf("address" to listOf(CityText()), "address.city" to emptyList()))
        .validated() // {address={}}
    ```

## الأخطاء { #errors }

مفتاح القاعدة المعيب يرفع `RULE_KEY_MALFORMED`. ومفتاح الـ map الذي يتجاوز [الحد](validator.md#key-length-limit) يرفع `INPUT_KEY_TOO_LONG`. والقواعد الفاشلة ترفع `VALIDATION_FAILED` من `validate()` و`validated()`. راجع [رموز الأخطاء](../reference/error-codes.md) و[الأخطاء](../errors.md).
