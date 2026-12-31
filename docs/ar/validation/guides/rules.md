# القواعد { #rules }

القاعدة كائن يفحص قيمة واحدة. تكتبها صنفًا يطبّق العقد `ValidationRule`، وتعطيها [للمدقق](validator.md) تحت اسم حقل. تشحن Diwan Validation [قواعد النوع](type-rules.md)، و[قواعد الوجود](presence-rules.md)، و[قواعد المقارنة](comparison-rules.md)، و[قواعد الحجم](size-rules.md)، و[قواعد المجموعات](set-rules.md)، و[قواعد النص](text-rules.md)، و[قواعد التاريخ](date-rules.md)، و[قواعد الصيغ](format-rules.md)، و[`Rules.nullable()`](#allows-null) و[`Rules.bail()`](#stops-on-failure)؛ وتكتب الفحوص الأخرى بنفسك.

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

‏`attribute` هو مسار الحقل الكامل، مثل `age` أو `tags.1`. يحتفظ المدقق برسالتك كما كتبتها، فاكتب جملة تامة. تستطيع القاعدة أن تبلّغ تحت حقل آخر بـ `fail(attribute, message)`.

## أعطِ قاعدتك مفتاح رسالة { #own-key }

مرّر مفتاحًا ومعاملات مع الجملة، كي يستطيع التطبيق [كتابة نصه الخاص](../errors.md#own-text):

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Sku implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String text) || !text.startsWith("SKU-")) {
                fail.fail(
                        "The " + attribute + " field must be a product code.",
                        "shop.sku",
                        Map.of("prefix", "SKU-"));
            }
        }

        @Override
        public String ruleName() {
            return "sku";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Sku : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || !value.startsWith("SKU-")) {
                fail.fail(
                    "The $attribute field must be a product code.",
                    "shop.sku",
                    mapOf("prefix" to "SKU-"),
                )
            }
        }

        override fun ruleName(): String = "sku"
    }
    ```

تفعل `fail(attribute, message, key, parameters)` الأمر نفسه تحت حقل آخر. والفشل المبلَّغ عنه بلا مفتاح لا مفتاح له، فيعرض التطبيق جملتك. اختر مفتاحًا لا تستعمله أي قاعدة جاهزة، مثل مفتاح يبدأ باسم تطبيقك. المعاملات إعدادات قاعدتك؛ لا تضع فيها القيمة المفحوصة أبدًا.

## قاعدة من lambda { #from-a-lambda }

لا تحتاج صنفًا لفحص قصير. تصنع `Rules.of(name, check)` قاعدة من lambda تأخذ الـ attribute والقيمة و`fail`. القيمة هي المحوّلة حين تكون في القائمة قاعدة نوع:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    ValidationRule even = Rules.of("even", (attribute, value, fail) -> {
        if (!(value instanceof Long number) || number % 2 != 0) {
            fail.fail("The " + attribute + " field must be an even number.");
        }
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("seats", "3"),
            Map.of("seats", List.of(Rules.integer(), even)));
    validator.errors().field("seats").rules(); // [even]
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val even = Rules.of("even") { attribute, value, fail ->
        if (value !is Long || value % 2 != 0L) {
            fail.fail("The $attribute field must be an even number.")
        }
    }

    val validator = ValidatorFactory().make(
        mapOf("seats" to "3"),
        mapOf("seats" to listOf(Rules.integer(), even)),
    )
    validator.errors().field("seats").rules() // [even]
    ```

‏`name` هو الاسم الذي تُبحث به الأخطاء: حرف صغير، ثم أحرف صغيرة وأرقام وشرطات سفلية. بأحرف ASCII. والاسم الفارغ أو الذي له شكل آخر يرمي `IllegalArgumentException`. القاعدة ليست ضمنية، فلا تعمل لحقل مفقود، ويجوز أن تكون قاعدة [`after`](validator.md#after). ما يرميه الفحص ينهي التشغيل؛ و[`onError`](holding-rules.md#on-error) تغيّر ذلك.

لتشغيل قواعد حيث يتحقق شرط فقط، أو لاختيارها لكل عنصر، راجع [قواعد تحمل قواعد](holding-rules.md).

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

القاعدة التي تلفّ قاعدة أخرى يجب أن تمرّر `implicit()` و`allowsNull()` و`stopsOnFailure()`، و`validate` و`validateMissing` كلتيهما. وغلاف قاعدة النوع يجب أن يطبّق `TypeRule` أيضًا ويعيد التحويل الملفوف، وإلا لا يحوّل المدقق. وغلاف [القاعدة التي تقرأ حقولًا أخرى](#sharing) يطبّق `FieldAwareRule` ويمرّر العرض.

## قراءة الحقول الأخرى { #other-fields }

القاعدة التي تحتاج حقلًا آخر تطبّق `FieldAwareRule` بدلًا من `ValidationRule`. ويسلّم المدقق عرضًا من نوع `FieldValues` إلى كل استدعاء لـ `validate` و`validateMissing`.

### عرض الحقول { #field-aware }

| الدالة | ما تعطيه |
|---|---|
| `ruleKey()` | مفتاح قائمة القواعد التي تحمل القاعدة |
| `has(path)` | هل يحمل الإدخال الحقل، والقيمة `null` محسوبة |
| `get(path)` | قيمة الإدخال |
| `hasCast(path)` | هل للحقل قيمة محوّلة: `false` حين يكون مفقودًا أو فشل تحويله |
| `getCast(path)` | القيمة كما تحوّلها قاعدة النوع للمسار |

يُكتب المسار كما يُكتب مفتاح القاعدة، بنقاط للتداخل، وتأخذ `*` فيه عنصر الحقل الحالي. راجع [المسارات تحت النجمة](#paths-under-a-star).

`ruleKey()` هو المفتاح كما كتبته، بنجومه. ويبقى مفتاح قائمة القاعدة نفسها حين تعمل قاعدة ضمنية قبل قائمتها. وللقواعد التي تضيفها [`sometimes`](validator.md#sometimes) هو الاسم المعطى هناك.

تعيد `get` القيمة `null` أو `String` أو `Number` أو `Boolean` أو map أو قائمة، أو كائنًا آخر كما أُعطي. والـ map أو القائمة للقراءة فقط في كل عمق. افحص نوع كل قيمة تقرؤها، وبلّغ عن المفاجأة بـ `fail`، لا باستثناء.

### المقارنة بحقل شقيق { #sibling }

تقرأ القاعدة حقلها بـ `get(ruleKey())`، وتقرأ شقيقًا بلاحقة، مثل `get(ruleKey() + "_confirmation")`. وتحت `users.*.password` يبقى الاثنان في المستخدم نفسه. تطلب هذه القاعدة أن يتساوى الإدخالان، وأن يكون التأكيد قد أُرسل. تشحن Diwan هذا الفحص في صورة [`confirmed()`](comparison-rules.md#confirmed)؛ ويوضّح الصنف كيف تقرأ قاعدتك حقلًا شقيقًا:

=== "Java"
    ```java
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    public final class Confirmed implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            String key = fields.ruleKey();
            String confirmation = key + "_confirmation";
            if (!fields.has(confirmation)
                    || !Objects.equals(fields.get(key), fields.get(confirmation))) {
                fail.fail("The " + attribute + " field does not match its confirmation.");
            }
        }

        @Override
        public String ruleName() {
            return "confirmed";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class Confirmed : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val key = fields.ruleKey()
            val confirmation = key + "_confirmation"
            if (!fields.has(confirmation) || fields.get(key) != fields.get(confirmation)) {
                fail.fail("The $attribute field does not match its confirmation.")
            }
        }

        override fun ruleName(): String = "confirmed"
    }
    ```

أرسل أحد المستخدمين تأكيدًا مختلفًا، فلا يفشل غيره:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("users", List.of(
                    Map.of("password", "s3cret", "password_confirmation", "s3cret"),
                    Map.of("password", "s3cret", "password_confirmation", "s3cre7"))),
            Map.of("users.*.password", List.of(Rules.string(), new Confirmed())));

    validator.errors().fields(); // [users.1.password]
    ```
=== "Kotlin"
    ```kotlin
    val validator: Validator = ValidatorFactory().make(
        mapOf("users" to listOf(
            mapOf("password" to "s3cret", "password_confirmation" to "s3cret"),
            mapOf("password" to "s3cret", "password_confirmation" to "s3cre7"),
        )),
        mapOf("users.*.password" to listOf(Rules.string(), Confirmed())),
    )

    validator.errors().fields() // [users.1.password]
    ```

تقارن `Confirmed` قيمتي إدخال، فتقرأ قيمتها بـ `get(ruleKey())` ولا تستعمل `value`. حين تكون في القائمة قاعدة نوع تكون `value` هي القيمة المحوّلة: فتحوّل `Rules.integer()` النص `"5"` إلى عدد، وهو لا يساوي نص التأكيد `"5"`. وبهذه القراءة تعطي القاعدة الجواب نفسه بقاعدة نوع أو دونها.

تحت مفتاح قاعدة ينتهي بنجمة، مثل `tags.*`، يكون المسار الثاني `tags.*_confirmation`. ومقطعه الأخير ليس نجمة، فيسمّي مفتاح map بهذا النص بعينه.

### قيمة الإدخال أم القيمة المحوّلة { #input-or-cast }

قارن الشيء بمثله. تكون `value` القيمة المحوّلة حين تحمل قائمة القواعد قاعدة نوع والقاعدة ليست ضمنية، وقيمة الإدخال فيما عدا ذلك. قارن `value` المحوّلة بـ `getCast`، وقيمة الإدخال بـ `get`. ولا تشغّل `get` و`has` تحويلًا أبدًا.

لا تعرف القاعدة أيّ الاثنتين هي `value` لديها، لأن ذلك يتوقف على القائمة التي وُضعت فيها. والقاعدة التي يجب أن تصحّ في كل قائمة تقرأ الطرفين من العرض: `getCast(ruleKey())` مع `getCast(other)`، أو `get(ruleKey())` مع `get(other)`.

هنا تحوّل `DateType` النص إلى تاريخ، وتفحص `AfterDate` أن نهاية العنصر تأتي بعد بدايته:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.TypeRule;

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

    public final class AfterDate implements FieldAwareRule {
        private final String other;

        public AfterDate(String other) {
            this.other = other;
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (!(value instanceof LocalDate end)) {
                fail.fail("The " + attribute + " field must be a date.");
            } else if (fields.getCast(other) instanceof LocalDate start && !end.isAfter(start)) {
                fail.fail("The " + attribute + " field must be after the start.");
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
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.TypeRule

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

    class AfterDate(private val other: String) : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (value !is LocalDate) {
                fail.fail("The $attribute field must be a date.")
                return
            }
            val start = fields.getCast(other)
            if (start is LocalDate && !value.isAfter(start)) {
                fail.fail("The $attribute field must be after the start.")
            }
        }

        override fun ruleName(): String = "after_date"
    }
    ```

أعط الحقلين قاعدة النوع. ترتيب المفتاحين لا يهم، لأن الحقل يُحوَّل عند أول طلب له:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.end", List.of(new DateType(), new AfterDate("items.*.start")));
    rules.put("items.*.start", List.of(new DateType()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("start", "2026-01-10", "end", "2026-01-12"),
                    Map.of("start", "2026-01-10", "end", "2026-01-05"))),
            rules);

    validator.errors().fields(); // [items.1.end]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf<String, List<ValidationRule>>(
        "items.*.end" to listOf(DateType(), AfterDate("items.*.start")),
        "items.*.start" to listOf(DateType()),
    )

    val validator: Validator = ValidatorFactory().make(
        mapOf("items" to listOf(
            mapOf("start" to "2026-01-10", "end" to "2026-01-12"),
            mapOf("start" to "2026-01-10", "end" to "2026-01-05"),
        )),
        rules,
    )

    validator.errors().fields() // [items.1.end]
    ```

- تعطي `getCast` قيمة الإدخال حين لا يكون للمسار قاعدة نوع، ولو كانت للمسارات التي تحته قاعدة.
- حين تصل إلى المسار عدة قوائم فيها قاعدة نوع، تقرر القائمة الأخيرة في ترتيب التشغيل التي تُستدعى قاعدة نوعها للقيمة.
- الحقل الذي فشل تحويله تكون `has` له `true` و`hasCast` له `false`، وتعطي `getCast` القيمة `null`. والحقل المفقود كلتاهما له `false`. وتُمرّر `AfterDate` بداية سيئة، فلتلك البداية خطؤها.
- `null` التي يسمح بها المسار لا تُحوَّل، فتعطي `getCast` القيمة `null`، إلا إذا كانت قاعدة النوع ضمنية.
- تحوّل كل قائمة قواعد الحقل مرة واحدة، ولو طلبته قاعدة أولًا. وحالات فشل التحويل الذي تم عند الطلب تُسجَّل في دور الحقل نفسه، وتُهمل حين لا يأتي ذلك الدور.
- قد تشغّل `hasCast` و`getCast` التحويل، فترميان ما رماه. وينتهي التشغيل بتلك الرمية ولو التقطتها قاعدتك.
- كل map وقائمة تعيدها `getCast` نسخة للقراءة فقط.
- يُبحث عن مسار التحويل في الإدخال، لا داخل القيمة المحوّلة لأبيه أبدًا.
- لا تستلم قاعدة النوع العرض أبدًا. والقاعدة التي هي الاثنان معًا لا يُطلب منها إلا `cast`.

### حقل مفقود { #missing-field }

القاعدة [الضمنية](#implicit) تُستدعى للحقل المفقود أيضًا، عبر `validateMissing(attribute, fields, fail)`. وهي تستدعي `validate` بقيمة `null` ما لم تُعِد تعريفها. تجيب `GiftCode` عن الحقل المفقود بـ `validateMissing`، وعن القيمة الموجودة بـ `validate`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    public final class GiftCode implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (isGift(fields) && !(value instanceof String code && code.startsWith("G-"))) {
                fail.fail("The " + attribute + " field must be a gift code.");
            }
        }

        @Override
        public void validateMissing(String attribute, FieldValues fields, Failures fail) {
            if (isGift(fields)) {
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

        private boolean isGift(FieldValues fields) {
            return "gift".equals(fields.get("items.*.type"));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class GiftCode : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (isGift(fields) && !(value is String && value.startsWith("G-"))) {
                fail.fail("The $attribute field must be a gift code.")
            }
        }

        override fun validateMissing(attribute: String, fields: FieldValues, fail: Failures) {
            if (isGift(fields)) {
                fail.fail("The $attribute field must be sent for a gift.")
            }
        }

        override fun ruleName(): String = "gift_code"

        override fun implicit(): Boolean = true

        private fun isGift(fields: FieldValues): Boolean = fields.get("items.*.type") == "gift"
    }
    ```

يحمل العنصر الثاني رمزًا قيمته `null`، فيأخذ رسالة `validate`:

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

### المسارات تحت النجمة { #paths-under-a-star }

المسار الذي تعطيه القاعدة للعرض يُقرأ من أعلى الإدخال، لا من الحقل الحالي. وتأخذ `*` عنصر الحقل الحالي: النجمة الأولى في المسار تمثل عنصر النجمة الأولى في مفتاح القاعدة، والثانية للثانية، وهكذا. فالقاعدة على `items.*.code` التي تطلب `items.*.type` تقرأ نوع العنصر نفسه.

تُملأ النجمة بمفتاح الـ map أو موضع القائمة نفسه، لا بنصّه. فالمفتاح الذي فيه نقطة أو الفارغ أو `null` أو الذي ليس `String` يقود إلى عنصره. مع مفتاح القاعدة `prices.*.amount`، القاعدة المستدعاة للمفتاح `usd.eur` والتي تطلب `prices.*.currency` تقرأ `currency` تحت `usd.eur`، لا تحت `eur` داخل `usd`.

خارج النجمة تعني النقطة التداخل دائمًا، ويُسمّى عنصر القائمة بموضعه، مثل `0`، ويُطابَق مفتاح الـ map كما كُتب.

أما المسار الذي تسمّيه في `fail(attribute, message)` فمختلف: يُبحث عنه بجوار الحقل الحالي أولًا. حين يكون مسار الحقل الحالي أو أحد آبائه بداية لذلك النص، حتى نقطة، يُستعمل أقربها، ولا يُقرأ مستوى بعد مستوى إلا الباقي. و`input()` في الخطأ هي القيمة التي وُجدت بهذه الطريقة.

**تحذير:** تحت `*` قد يحوي مفتاح يختاره المرسل نقطة. لا تقسّم نص `attribute` لتتنقل في الإدخال: قد تقود الأجزاء إلى حقل آخر. اسأل العرض بـ `*` بدلًا من ذلك.

تُرفض هذه الأخطاء في دوال المسار الأربع قبل أن يُقرأ شيء أو يُحوَّل:

| المسار | الاستثناء |
|---|---|
| `null` | `NullPointerException` |
| فارغ، أو فيه مقطع فارغ مثل `a..b` | `IllegalArgumentException` |
| نجوم أكثر من نجوم مفتاح القاعدة | `DiwanContractsValidationRuleMisplacedException`، ورمزه `VALIDATION_RULE_MISPLACED` |

الأخير يُنهي التشغيل حين لا تلتقطه قاعدتك.

### في قاعدة after { #after-rule }

يمكن إعطاء قاعدة `FieldAwareRule` إلى [`after`](validator.md#after). وهي لا تخص أي حقل، فيكون `ruleKey()` فارغًا، وتكون `get("")` استثناء `IllegalArgumentException`. تقرأ المسارات العادية قيم الإدخال والقيم المحوّلة كالمعتاد. والمسار الذي فيه `*` قاعدة في غير موضعها.

### الحالة والمشاركة والأغلفة { #sharing }

يُسلَّم العرض إلى الاستدعاء، فلا تخزّن القاعدة شيئًا. ويستطيع كائن واحد أن يخدم حقولًا ومدققين وخيوطًا كثيرة. لا يعمل العرض إلا أثناء الاستدعاء الذي أُعطي له، وفي خيط ذلك الاستدعاء وحده.

القاعدة التي تلفّ `FieldAwareRule` تطبّق `FieldAwareRule` أيضًا، وتمرّر العرض في `validate` و`validateMissing` كلتيهما. والاستدعاء دون العرض يرمي `UnsupportedOperationException`.


## ما لا يجوز للقاعدة فعله { #must-not }

- **الاحتفاظ بحالة لكل حقل.** يمكن استعمال كائن قاعدة واحد على عدة حقول. لا تحتفظ في حقوله إلا بالإعدادات، مثل الحد الأدنى.
- **رمي استثناء لإدخال سيئ.** القيمة من نوع خاطئ فشل: بلّغ عنه بـ `fail`. الاستثناء أو `Error` من قاعدة يُنهي التشغيل كله، ويرميه كل استدعاء للنتيجة.
- **وضع القيمة في الرسالة.** يجوز للرسالة أن تسمّي الحقل، ولا تسمّي القيمة ولا جزءًا منها أبدًا.
- **الاحتفاظ بـ `Failures` أو `FieldValues`.** لا يعملان إلا أثناء الاستدعاء الذي أُعطيا له؛ والاستعمال اللاحق يرمي `IllegalStateException`.
- **استدعاء المدقق.** استدعاء النتيجة من داخل قاعدة يرمي `VALIDATION_RUN_IN_PROGRESS`.
- **إرسال رسالة فارغة.** ترفضها `fail` باستثناء، وينتهي التشغيل به.
- **استدعاء `validate` الخاصة بـ `anyOf` أو `onlyWhen` أو `forEach` أو `onError`.** المدقق وحده يستطيع تشغيلها، فيرمي الاستدعاء `UnsupportedOperationException`. ضع هذه القواعد في قائمة القواعد مباشرة. ولمعالجة قاعدة ترمي استثناءً استعمل [`onError`](holding-rules.md#on-error)؛ ولاختيار القواعد بشرط استعمل [`onlyWhen`](holding-rules.md#only-when) أو [`forEach`](holding-rules.md#for-each).
- **تشغيل قاعدة جاهزة أخرى داخل قاعدتك.** كثير منها، مثل `min` و`same` و`notIn` ومقارنات التواريخ، هو `FieldAwareRule`: إذا استُدعي دون عرض الحقول رمى `UnsupportedOperationException`. أما البقية فلا ترى إلا القيمة التي تعطيها لها، دون ما لها في قائمة القواعد من معالجة الموضع وتحويل القيمة. ضعها في القائمة مباشرة.

## الأخطاء { #errors }

الرموز التي قد تؤدي إليها القاعدة هي `VALIDATION_FAILED` و`VALIDATION_TYPE_RULE_DUPLICATE` و`VALIDATION_RULE_MISPLACED` و`VALIDATION_RUN_IN_PROGRESS`. راجع [رموز الأخطاء](../reference/error-codes.md).
