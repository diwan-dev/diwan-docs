# القواعد { #rules }

القاعدة كائن يفحص قيمة واحدة. تكتبها صنفًا يطبّق العقد `ValidationRule`، وتعطيها [للمدقق](validator.md) تحت اسم حقل. تشحن Diwan Validation [قواعد النوع](type-rules.md)؛ وتكتب الفحوص الأخرى بنفسك.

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

الحقل المفقود من الإدخال تتخطاه أغلب القواعد. أما القاعدة التي تعيد `implicit()` فيها `true` فتعمل أيضًا على الحقل المفقود، بقيمة `null`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Required implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value == null || "".equals(value)) {
                fail.fail("The " + attribute + " field is required.");
            }
        }

        @Override
        public String ruleName() {
            return "required";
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

    class Required : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value == null || value == "") {
                fail.fail("The $attribute field is required.")
            }
        }

        override fun ruleName(): String = "required"

        override fun implicit(): Boolean = true
    }
    ```

القاعدة الضمنية التي ليست قاعدة نوع تعمل أيضًا قبل بقية قواعد حقلها، وتأخذ قيمة الإدخال لا القيمة المحوّلة (cast value). وحين تفشل تُتخطى بقية قواعد الحقل.

## السماح بـ null { #allows-null }

القاعدة التي تعيد `allowsNull()` فيها `true` تقبل `null` موجودة لحقلها كله. فلا تُستدعى حينئذ من قواعد ذلك الحقل إلا الضمنية، وتحتفظ البيانات المفحوصة بـ `null`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class AllowNull implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
        }

        @Override
        public String ruleName() {
            return "allow_null";
        }

        @Override
        public boolean allowsNull() {
            return true;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class AllowNull : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {}

        override fun ruleName(): String = "allow_null"

        override fun allowsNull(): Boolean = true
    }
    ```

لا يُحتسب إلا `null` حقيقية. أما النص الفارغ والصفر و`false` والقائمة أو الـ map الفارغة والحقل المفقود فليست `null`. وتُستدعى قاعدة النوع الضمنية مع `null` أيضًا، وقيمتها المحوّلة هي النتيجة.

## إيقاف الحقل { #stops-on-failure }

القاعدة الفاشلة لا تتخطى التالية افتراضيًا. وحين تعيد أي قاعدة للحقل `true` من `stopsOnFailure()`، يتخطى أول فشل في ذلك الحقل القواعد الباقية فيه. وتبقى الحقول الأخرى تعمل:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Text implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String)) {
                fail.fail("The " + attribute + " field must be text.");
            }
        }

        @Override
        public String ruleName() {
            return "text";
        }

        @Override
        public boolean stopsOnFailure() {
            return true;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Text : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String) {
                fail.fail("The $attribute field must be text.")
            }
        }

        override fun ruleName(): String = "text"

        override fun stopsOnFailure(): Boolean = true
    }
    ```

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

القاعدة التي تلفّ قاعدة أخرى يجب أن تمرّر `implicit()` و`allowsNull()` و`stopsOnFailure()`. وغلاف قاعدة النوع يجب أن يطبّق `TypeRule` أيضًا ويعيد التحويل الملفوف، وإلا لا يحوّل المدقق. وغلاف القاعدة التي تقرأ حقولًا أخرى يطبّق الواجهة نفسها ويمرّر الاستدعاء.

## قراءة الحقول الأخرى { #other-fields }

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
- **الاحتفاظ بـ `Failures` أو `CastValues`.** لا يعملان إلا أثناء الاستدعاء الذي أُعطيا له؛ والاستعمال اللاحق يرمي `IllegalStateException`.
- **استدعاء المدقق.** استدعاء النتيجة من داخل قاعدة يرمي `VALIDATION_RUN_IN_PROGRESS`.
- **إرسال رسالة فارغة.** ترفضها `fail` باستثناء، وينتهي التشغيل به.

## الأخطاء { #errors }

الرموز التي قد تؤدي إليها القاعدة هي `VALIDATION_FAILED` و`VALIDATION_TYPE_RULE_DUPLICATE` و`VALIDATION_RUN_IN_PROGRESS`. راجع [رموز الأخطاء](../reference/error-codes.md).
