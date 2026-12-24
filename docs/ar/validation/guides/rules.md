# القواعد { #rules }

القاعدة كائن يفحص قيمة واحدة. تكتبها صنفًا يطبّق العقد `ValidationRule`، وتعطيها [للمدقق](validator.md) تحت اسم حقل. تشحن Diwan Validation [قواعد النوع](type-rules.md)، و[قواعد الوجود](presence-rules.md)، و[`Rules.nullable()`](#allows-null) و[`Rules.bail()`](#stops-on-failure)؛ وتكتب الفحوص الأخرى بنفسك.

## كتابة قاعدة { #writing-a-rule }

للقاعدة دالتان يجب أن تكتبهما. تفحص `validate(attribute, value, fail)` القيمة وتستدعي `fail` لكل خطأ فيها؛ والاستدعاء الذي لا يستدعي `fail` أبدًا يعني أن القيمة نجحت. وتعيد `ruleName()` اسمًا ثابتًا بحروف صغيرة وأرقام وشرطات سفلية، يبدأ بحرف:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class AtLeast implements ValidationRule {
        private final int minimum;

        public AtLeast(int minimum) {
            this.minimum = minimum;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof Integer number) || number < minimum) {
                fail.fail("The " + attribute + " field must be at least " + minimum + ".");
            }
        }

        @Override
        public String ruleName() {
            return "at_least";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class AtLeast(private val minimum: Int) : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is Int || value < minimum) {
                fail.fail("The $attribute field must be at least $minimum.")
            }
        }

        override fun ruleName(): String = "at_least"
    }
    ```

‏`attribute` هو مسار الحقل الكامل، مثل `age` أو `tags.1`. يحتفظ المدقق برسالتك كما كتبتها، فاكتب جملة تامة. ولترجمتها استعمل `ruleName()` والحقل. تستطيع القاعدة أن تبلّغ تحت حقل آخر بـ `fail(attribute, message)`.

## القواعد الضمنية { #implicit }

الحقل المفقود من الإدخال تتخطاه أغلب القواعد. أما القاعدة التي تعيد `implicit()` فيها `true` فتعمل أيضًا على الحقل المفقود، بقيمة `null`. تفشل `KnownTenant` ما لم تكن القيمة أحد مستأجري التطبيق (tenants)، فهي تفشل أيضًا حين لا يُرسَل الحقل:

=== "Java"
    ```java
    import java.util.Set;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class KnownTenant implements ValidationRule {
        private static final Set<String> TENANTS = Set.of("acme", "globex");

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String tenant) || !TENANTS.contains(tenant)) {
                fail.fail("The " + attribute + " field must name a known tenant.");
            }
        }

        @Override
        public String ruleName() {
            return "known_tenant";
        }

        @Override
        public boolean implicit() {
            return true;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class KnownTenant : ValidationRule {
        private val tenants = setOf("acme", "globex")

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || value !in tenants) {
                fail.fail("The $attribute field must name a known tenant.")
            }
        }

        override fun ruleName(): String = "known_tenant"

        override fun implicit(): Boolean = true
    }
    ```

القاعدة الضمنية التي ليست قاعدة نوع تعمل أيضًا قبل بقية قواعد حقلها، وتأخذ قيمة الإدخال لا القيمة المحوّلة (cast value). وحين تفشل تُتخطى بقية قواعد الحقل.

للحقل المفقود يستدعي المدقق `validateMissing(attribute, fail)` بدل `validate`. وهي تستدعي `validate` بقيمة `null` ما لم تعد تعريفها، فأعد تعريفها حين يحتاج الحقل المفقود و`null` إلى جوابين مختلفين. ولفحص أن الحقل موجود أو له قيمة فقط، استعمل [قواعد الوجود](presence-rules.md) الجاهزة.

## السماح بـ null { #allows-null }

تُفحص `null` الموجودة افتراضيًا كأي قيمة أخرى، فتفشل عليها قاعدة النوع. أضف `Rules.nullable()` إلى قائمة قواعد الحقل لتقبلها. وعندئذ تبقى `null` في البيانات المفحوصة:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator validator = new ValidatorFactory().make(
            Collections.singletonMap("age", null),
            Map.of("age", List.of(Rules.nullable(), Rules.integer())));
    validator.validated(); // {age=null}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator: Validator = ValidatorFactory().make(
        mapOf("age" to null),
        mapOf("age" to listOf(Rules.nullable(), Rules.integer())),
    )
    validator.validated() // {age=null}
    ```

- موضع `nullable` في القائمة لا يهم.
- مع `null` موجودة لا تعمل من قواعد الحقل إلا [القواعد الضمنية](#implicit). وقاعدة النوع الضمنية منها، وقيمتها المحوّلة هي النتيجة.
- لا يُحتسب إلا `null` حقيقية. أما النص الفارغ والصفر و`false` والقائمة أو الـ map الفارغة فليست `null`. ولذلك تفشل `nullable` مع `integer()` على `""` أيضًا: حوّل `""` إلى `null` قبل استدعاء `make`.
- لا تغيّر `nullable` شيئًا للحقل المفقود.

اسم القاعدة `nullable`. وتستطيع قاعدة من كتابتك أن تسمح بـ `null` أيضًا: أعد `true` من `allowsNull()` فيها.

## إيقاف الحقل { #stops-on-failure }

القاعدة الفاشلة لا تتخطى التالية افتراضيًا. أضف `Rules.bail()` إلى قائمة قواعد الحقل، في أي موضع، فيتخطى أول فشل في ذلك الحقل القواعد الباقية فيه. وتبقى الحقول الأخرى تعمل.

تفيد حين يمكن أن تفشل عدة قواعد للحقل. أما قاعدة النوع الفاشلة فتتخطى بقية قواعد قائمتها من قبل. يستعمل هذا المثال [`AtLeast`](#writing-a-rule) وقاعدة ثانية:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Even implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof Integer number) || number % 2 != 0) {
                fail.fail("The " + attribute + " field must be an even number.");
            }
        }

        @Override
        public String ruleName() {
            return "even";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Even : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is Int || value % 2 != 0) {
                fail.fail("The $attribute field must be an even number.")
            }
        }

        override fun ruleName(): String = "even"
    }
    ```

العدد 7 ليس 10 على الأقل وليس زوجيًا. ومع `bail` يُبلَّغ عن الفشل الأول فقط:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("quantity", 7),
            Map.of("quantity", List.of(Rules.bail(), new AtLeast(10), new Even())));
    validator.errors().field("quantity").rules(); // [at_least]
    ```
=== "Kotlin"
    ```kotlin
    val validator: Validator = ValidatorFactory().make(
        mapOf("quantity" to 7),
        mapOf("quantity" to listOf(Rules.bail(), AtLeast(10), Even())),
    )
    validator.errors().field("quantity").rules() // [at_least]
    ```

دون `bail` يبلّغ الحقل عن `at_least` و`even` كليهما.

اسم القاعدة `bail`. وتستطيع قاعدة من كتابتك أن توقف حقلها أيضًا: أعد `true` من `stopsOnFailure()` فيها.

لإيقاف التشغيل كله بدلًا من ذلك، استعمل [`stopOnFirstFailure()`](validator.md#stop-on-first-failure).

## قواعد النوع والقيم المحوّلة { #type-rules }

قاعدة النوع (type rule) تطبّق `TypeRule<T>`. تحوّل دالتها `cast` قيمة الإدخال إلى النوع الذي تفحصه بقية قواعد الحقل. يستدعي المدقق `cast` لقاعدة النوع، ولا يستدعي `validate` أبدًا. للنصوص والأعداد والـ maps والقوائم استعمل [قواعد النوع الجاهزة](type-rules.md). ويبيّن المثال كيف تكتب واحدة:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public final class IntegerType implements TypeRule<Integer> {
        @Override
        public Integer cast(String attribute, Object value, Failures fail) {
            if (value instanceof Integer number) {
                return number;
            }
            if (value instanceof String text && text.matches("-?[0-9]{1,9}")) {
                return Integer.valueOf(text);
            }
            fail.fail("The " + attribute + " field must be a whole number.");
            return null;
        }

        @Override
        public String ruleName() {
            return "integer";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class IntegerType : TypeRule<Int> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Int? {
            if (value is Int) {
                return value
            }
            if (value is String && value.matches(Regex("-?[0-9]{1,9}"))) {
                return value.toInt()
            }
            fail.fail("The $attribute field must be a whole number.")
            return null
        }

        override fun ruleName(): String = "integer"
    }
    ```

مع `IntegerType` و`AtLeast` على `age`، يصل نص الإدخال `"30"` إلى `AtLeast` على أنه العدد 30، وتحمل `validated()` العدد.

- لا تحمل قائمة القواعد أكثر من قاعدة نوع واحدة. وتُرفض الثانية بـ `VALIDATION_TYPE_RULE_DUPLICATE`.
- تعمل قاعدة النوع أولًا، أينما كانت في القائمة.
- يفشل التحويل حين تستدعي `cast` الدالة `fail`. فتُتخطى حينئذ بقية قواعد تلك القائمة للحقل، وتُهمل القيمة المعادة.
- ‏`null` المعادة دون استدعاء `fail` هي القيمة المحوّلة.
- تذكر الأخطاء قيمة الإدخال، لا القيمة المحوّلة.
- قاعدة النوع الضمنية التي تصل إلى حقل مفقود لا تستطيع إلا أن تُفشله: ولا تُضاف قيمتها إلى البيانات المفحوصة.

القاعدة التي تلفّ قاعدة أخرى يجب أن تمرّر `implicit()` و`allowsNull()` و`stopsOnFailure()`، و`validate` و`validateMissing` كلتيهما. وغلاف قاعدة النوع يجب أن يطبّق `TypeRule` أيضًا ويعيد التحويل الملفوف، وإلا لا يحوّل المدقق. وغلاف القاعدة التي تقرأ حقولًا أخرى يطبّق الواجهة نفسها ويمرّر الاستدعاء.

## قراءة الحقول الأخرى { #other-fields }

تستطيع القاعدة أن تقرأ حقولًا أخرى بثلاث طرق: `FieldAwareRule` لبعض الحقول كما هي في الإدخال، و`DataAwareRule` للإدخال كله، و`CastAwareRule` للقيمة المحوّلة لحقل آخر.

### بعض الحقول الأخرى { #field-aware }

القاعدة التي تطبّق `FieldAwareRule` تستلم عرض `InputValues` مع كل استدعاء. تعطي `get(path)` قيمة الإدخال، وتفرّق `has(path)` بين الحقل المفقود و`null`. وتمثل `*` في المسار العنصر نفسه الذي تمثله في مفتاح القاعدة. ولا تخزّن القاعدة شيئًا، فيستطيع كائن واحد أن يخدم مدققين كثيرين.

حين تكون في القائمة نفسها قاعدة نوع، تكون `value` القيمة المحوّلة، بينما تعطي `get` قيمة الإدخال. لمقارنة القيم المحوّلة استعمل [`CastAwareRule`](#other-fields).

تجيب `GiftCode` عن الحقل المفقود بـ `validateMissing`، وعن القيمة الموجودة بـ `validate`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.InputValues;

    public final class GiftCode implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, InputValues input, Failures fail) {
            if (isGift(input) && !(value instanceof String code && code.startsWith("G-"))) {
                fail.fail("The " + attribute + " field must be a gift code.");
            }
        }

        @Override
        public void validateMissing(String attribute, InputValues input, Failures fail) {
            if (isGift(input)) {
                fail.fail("The " + attribute + " field must be sent for a gift.");
            }
        }

        @Override
        public String ruleName() {
            return "gift_code";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        private boolean isGift(InputValues input) {
            return "gift".equals(input.get("items.*.type"));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.InputValues

    class GiftCode : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, input: InputValues, fail: Failures) {
            if (isGift(input) && !(value is String && value.startsWith("G-"))) {
                fail.fail("The $attribute field must be a gift code.")
            }
        }

        override fun validateMissing(attribute: String, input: InputValues, fail: Failures) {
            if (isGift(input)) {
                fail.fail("The $attribute field must be sent for a gift.")
            }
        }

        override fun ruleName(): String = "gift_code"

        override fun implicit(): Boolean = true

        private fun isGift(input: InputValues): Boolean = input.get("items.*.type") == "gift"
    }
    ```

يحمل العنصر الثاني `code` قيمته `null`، فيأخذ رسالة `validate`:

=== "Java"
    ```java
    Map<String, Object> first = Map.of("type", "gift");
    Map<String, Object> second = new LinkedHashMap<>();
    second.put("type", "gift");
    second.put("code", null);

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(first, second, Map.of("type", "book"))),
            Map.of("items.*.code", List.of(new GiftCode())));

    validator.errors().fields(); // [items.0.code, items.1.code]
    ```
=== "Kotlin"
    ```kotlin
    val first = mapOf("type" to "gift")
    val second = mapOf("type" to "gift", "code" to null)

    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(first, second, mapOf("type" to "book"))),
        mapOf("items.*.code" to listOf(GiftCode())),
    )

    validator.errors().fields() // [items.0.code, items.1.code]
    ```

الرسالتان هما `The items.0.code field must be sent for a gift.` و`The items.1.code field must be a gift code.`

### الإدخال كله { #data-aware }

القاعدة التي تطبّق `DataAwareRule` تستلم الإدخال كله، للقراءة فقط، قبل كل استدعاء. وهو يحمل قيم الإدخال، لا القيم المحوّلة أبدًا:

=== "Java"
    ```java
    import java.util.Map;
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.DataAwareRule;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class SameAs implements ValidationRule, DataAwareRule {
        private final String other;
        private Map<String, Object> data;

        public SameAs(String other) {
            this.other = other;
        }

        @Override
        public void setData(Map<String, Object> data) {
            this.data = data;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!Objects.equals(value, data.get(other))) {
                fail.fail("The " + attribute + " field must match " + other + ".");
            }
        }

        @Override
        public String ruleName() {
            return "same_as";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.DataAwareRule
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class SameAs(private val other: String) : ValidationRule, DataAwareRule {
        private var data: Map<String, Any?> = emptyMap()

        override fun setData(data: Map<String, Any?>) {
            this.data = data
        }

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value != data[other]) {
                fail.fail("The $attribute field must match $other.")
            }
        }

        override fun ruleName(): String = "same_as"
    }
    ```

القاعدة التي تحتاج القيمة المحوّلة لحقل آخر تطبّق `CastAwareRule`. وهي تقرؤها من عرض `CastValues` بمسار حقل كامل. هنا تحوّل `DateType` النص إلى تاريخ، وتفحص `AfterDate` أن تاريخًا يأتي بعد آخر:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import org.aristonis.diwan.contracts.validation.CastAwareRule;
    import org.aristonis.diwan.contracts.validation.CastValues;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class DateType implements TypeRule<LocalDate> {
        @Override
        public LocalDate cast(String attribute, Object value, Failures fail) {
            if (value instanceof String text) {
                try {
                    return LocalDate.parse(text);
                } catch (DateTimeParseException e) {
                    fail.fail("The " + attribute + " field must be a date.");
                    return null;
                }
            }
            fail.fail("The " + attribute + " field must be a date.");
            return null;
        }

        @Override
        public String ruleName() {
            return "date";
        }
    }

    public final class AfterDate implements ValidationRule, CastAwareRule {
        private final String other;
        private CastValues casts;

        public AfterDate(String other) {
            this.other = other;
        }

        @Override
        public void setCasts(CastValues casts) {
            this.casts = casts;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof LocalDate date)) {
                fail.fail("The " + attribute + " field must be a date.");
            } else if (casts.get(other) instanceof LocalDate start && !date.isAfter(start)) {
                fail.fail("The " + attribute + " field must be after " + other + ".");
            }
        }

        @Override
        public String ruleName() {
            return "after_date";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import java.time.format.DateTimeParseException
    import org.aristonis.diwan.contracts.validation.CastAwareRule
    import org.aristonis.diwan.contracts.validation.CastValues
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class DateType : TypeRule<LocalDate> {
        override fun cast(attribute: String, value: Any?, fail: Failures): LocalDate? {
            if (value is String) {
                try {
                    return LocalDate.parse(value)
                } catch (e: DateTimeParseException) {
                    fail.fail("The $attribute field must be a date.")
                    return null
                }
            }
            fail.fail("The $attribute field must be a date.")
            return null
        }

        override fun ruleName(): String = "date"
    }

    class AfterDate(private val other: String) : ValidationRule, CastAwareRule {
        private lateinit var casts: CastValues

        override fun setCasts(casts: CastValues) {
            this.casts = casts
        }

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is LocalDate) {
                fail.fail("The $attribute field must be a date.")
                return
            }
            val start = casts.get(other)
            if (start is LocalDate && !value.isAfter(start)) {
                fail.fail("The $attribute field must be after $other.")
            }
        }

        override fun ruleName(): String = "after_date"
    }
    ```

استعملها مع قاعدة نوع على الحقلين. ترتيب المفتاحين لا يهم، لأن الحقل يُحوَّل عند أول طلب له:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("end", List.of(new DateType(), new AfterDate("start")));
    rules.put("start", List.of(new DateType()));
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "end" to listOf(DateType(), AfterDate("start")),
        "start" to listOf(DateType()),
    )
    ```

تعطي `casts.get(path)` القيمة المحوّلة، أو قيمة الإدخال حين لا يكون للمسار قاعدة نوع. وتكون `casts.has(path)` `false` لحقل مفقود ولتحويل فاشل، و`true` لحقل قيمته `null`. المسار الذي فيه `*` لا يسمّي شيئًا. ولا تستلم قاعدة النوع عرض `CastValues` أبدًا.

### المسارات تحت النجمة { #paths-under-a-star }

المسار الذي تعطيه القاعدة لـ `casts.get` أو `casts.has`، أو تسمّيه في `fail(attribute, message)`، يُبحث عنه بجوار الحقل الحالي أولًا. حين يكون مسار الحقل الحالي أو أحد آبائه بداية للمسار المطلوب، حتى نقطة، يُستعمل أقربها، ولا يُقرأ مستوى بعد مستوى من هناك إلا الباقي. وأي مسار آخر يُقرأ مستوى بعد مستوى من أعلى الإدخال، وكذلك كل مسار تطلبه قاعدة `after`.

لذلك لا يقود مفتاح بيانات فيه نقطة إلى حقل آخر. مع مفتاح القاعدة `prices.*.amount`، القاعدة المستدعاة للمسار `prices.usd.eur.amount` والتي تطلب `prices.usd.eur.currency` تقرأ `currency` تحت المفتاح `usd.eur`، لا تحت `eur` داخل `usd`. وفي الخطأ المبلَّغ بـ `fail(attribute, message)` تكون `input()` هي القيمة التي وُجدت بهذه الطريقة.

**تحذير للقاعدة التي تطبّق `DataAwareRule`:** تحت `*` قد يحوي مفتاح يختاره المرسل نقطة. لا تقسّم نص `attribute` لتتنقل في map الإدخال: قد تقود الأجزاء إلى حقل آخر، فتقارن قاعدتك عندئذ بقيمة وضعها المرسل هناك. استعمل قاعدة تطبّق `CastAwareRule` بدلًا من ذلك. وللوصول إلى حقل شقيق، استبدل الجزء الأخير من `attribute`، وهو الجزء الذي يثبّته مفتاح قاعدتك، وأعط النتيجة لـ `casts.get`.

## ما لا يجوز للقاعدة فعله { #must-not }

- **الاحتفاظ بحالة لكل حقل.** يمكن استعمال كائن قاعدة واحد على عدة حقول. لا تحتفظ في حقوله إلا بالإعدادات، مثل الحد الأدنى. العرض الذي تعطيه `setData` أو `setCasts` يُضبط من جديد قبل كل استدعاء، ويجب ألا تُشارك بين المدققين القاعدة التي تستلمه.
- **رمي استثناء لإدخال سيئ.** القيمة من نوع خاطئ فشل: بلّغ عنه بـ `fail`. الاستثناء أو `Error` من قاعدة يُنهي التشغيل كله، ويرميه كل استدعاء للنتيجة.
- **وضع القيمة في الرسالة.** يجوز للرسالة أن تسمّي الحقل، ولا تسمّي القيمة ولا جزءًا منها أبدًا.
- **الاحتفاظ بـ `Failures` أو `CastValues` أو `InputValues`.** لا يعملان إلا أثناء الاستدعاء الذي أُعطيا له؛ والاستعمال اللاحق يرمي `IllegalStateException`.
- **استدعاء المدقق.** استدعاء النتيجة من داخل قاعدة يرمي `VALIDATION_RUN_IN_PROGRESS`.
- **إرسال رسالة فارغة.** ترفضها `fail` باستثناء، وينتهي التشغيل به.

## الأخطاء { #errors }

الرموز التي قد تؤدي إليها القاعدة هي `VALIDATION_FAILED` و`VALIDATION_TYPE_RULE_DUPLICATE` و`VALIDATION_RUN_IN_PROGRESS`. راجع [رموز الأخطاء](../reference/error-codes.md).
