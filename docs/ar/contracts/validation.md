# Validation

‏تصف عقود التحقق (validation) كيف تفحص مكتبة Diwan map من بيانات الإدخال مقابل قواعد، وتبلّغ بما فشل. تحدد شكل القاعدة وشكل المدقِّق (validator) وشكل أخطائه. لا تشحن أي قاعدة، فالقواعد والمحرّك تأتي من المكتبة التي تطبّقها.

‏تقع في الحزمة `org.aristonis.diwan.contracts.validation`. أُضيفت في 0.4.0.

## الأنواع { #the-types }

| النوع | ما هو |
|---|---|
| `ValidationRule` | فحص واحد على قيمة واحدة. تكتب `ruleName()` و`validate`. |
| `Failures` | دالة الاستدعاء التي تبلّغ بها القاعدة عن فشل. |
| `DataAwareRule` | قاعدة تحتاج أيضًا إلى map الإدخال كاملة. |
| `ValidatorAwareRule` | قاعدة تحتاج أيضًا إلى المدقِّق الذي يشغّلها. |
| `Factory` | يبني `Validator` من البيانات والقواعد. لا يغيّر نص القاعدة أبدًا. |
| `Validator` | يشغّل القواعد مرة واحدة ويعطي النتيجة. هو أيضًا `MessageProvider`. |
| `ValidationErrors` | كل أخطاء تشغيل واحد، مجمّعة حسب الحقل بترتيب الإدراج. |
| `FieldErrors` | أخطاء حقل واحد. يجد الخطأ باسم القاعدة. |
| `ValidationError` | فشل واحد: الحقل والمدخل الخام والرسالة وكائن القاعدة. |
| `DiwanContractsValidationException` | الأساس المجرّد لأخطاء التحقق. لكل رمز خطأ صنف نهائي عام (public final) خاص به في `org.aristonis.diwan.contracts.validation.exception`. يحمل `DiwanContractsValidationFailedException` أخطاء التشغيل الفاشل. |
| `UncompromisedVerifier` | الخطاف الذي تستعمله قاعدة كلمات المرور المسرَّبة لتسأل مصدرًا خارجيًا. |
| `ValidatesWhenResolved` | كائن إدخال يفحص نفسه عند إنشائه. |

‏مجموعة اختبار لمدقِّقك الخاص، `ValidatorContract`، في ملف الاختبار المستقل. انظر [اختبر مدقِّقك الخاص (Test your own validator)](#test-your-own-validator). مجموعة اختبار لمدقّق كلمات المرور المسرَّبة عندك، `UncompromisedVerifierContract`، في ملف الاختبار المستقل. انظر [اختبر مدقّقك (Test your own verifier)](#test-your-own-verifier).

## اكتب قاعدة { #write-a-rule }

‏للقاعدة اسم ودالة واحدة. `ruleName()` هو الاسم المستعمل في `FieldErrors.rule(name)` وفي تطبيق يبحث به عن ترجمة. يعيد النص نفسه في كل استدعاء ويطابق `[a-z][a-z0-9_]*`: حرف صغير أولًا ثم أحرف صغيرة أو أرقام أو شرطات سفلية. لا نقطة فيه ولا نقطتان رأسيتان. `implicit()` تعيد `false` ما لم تتجاوزها. الرسالة التي تبلّغ بها القاعدة جملة تامة، ويجوز أن تذكر الحقل.

‏تبلّغ القاعدة عن الفشل عبر `Failures` ثم تعود. لا ترمي استثناءً بسبب مدخل سيئ. القيمة من نوع خاطئ فشل كغيرها، لا استثناء. ولا تضع القاعدة القيمة في رسالتها أبدًا، لأن القيمة قد تكون كلمة مرور أو رمزًا.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class MaxLength implements ValidationRule {
        private final int limit;

        MaxLength(int limit) {
            this.limit = limit;
        }

        @Override
        public String ruleName() {
            return "max_length";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String) || ((String) value).length() > limit) {
                fail.fail("The " + attribute + " must be a text of at most " + limit + " characters.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class MaxLength(private val limit: Int) : ValidationRule {
        override fun ruleName(): String = "max_length"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || value.length > limit) {
                fail.fail("The $attribute must be a text of at most $limit characters.")
            }
        }
    }
    ```

## دالة Failures { #the-failures-callback }

‏في `Failures` دالتان.

- `fail(message)` تبلّغ على الحقل الذي تعمل القاعدة من أجله.
- `fail(attribute, message)` تبلّغ على حقل آخر، لقاعدة تفحص مجموعة حقول.

‏تُستعمل الرسالة كما أُعطيت. لا يغيّرها المدقِّق أبدًا. هي جملة تامة، ويجوز أن تذكر الحقل، ولا تحمل قيمة الإدخال أبدًا. ولا تكون فارغة أبدًا: الرسالة الفارغة تُرفض بـ `MESSAGE_EMPTY`، الرمز نفسه الذي تستعمله [حقيبة الرسائل](message-bag.md). يجوز للقاعدة أن تبلّغ عن أكثر من فشل في استدعاء واحد لـ `validate`.

## المفقود و null { #missing-and-null }

‏ترى القاعدة ثلاث حالات.

- الحقل موجود وله قيمة: تأخذ القاعدة القيمة.
- الحقل موجود وقيمته `null`: تأخذ القاعدة `null`.
- الحقل مفقود: لا تعمل إلا القواعد التي `implicit()` فيها `true`. تُتخطى باقي القواعد.

‏تجاوز `implicit()` في قاعدة يجب أن تفشل عند فقدان الحقل، مثل قاعدة "required".

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Required implements ValidationRule {
        @Override
        public String ruleName() {
            return "required";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value == null) {
                fail.fail("The " + attribute + " is required.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Required : ValidationRule {
        override fun ruleName(): String = "required"

        override fun implicit(): Boolean = true

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value == null) {
                fail.fail("The $attribute is required.")
            }
        }
    }
    ```

## قواعد تحتاج البيانات أو المدقِّق { #rules-that-need-data-or-the-validator }

‏القاعدة التي تقارن حقلًا بحقل آخر تطبّق `DataAwareRule`. تأخذ الإدخال عبر `setData(Map<String, Object> data)`. والقاعدة التي تحتاج المدقِّق، مثلًا لتقرأ `errors()` لحقل سابق، تطبّق `ValidatorAwareRule` وتأخذه عبر `setValidator(Validator validator)`.

‏يستدعي المدقِّق هاتين الدالتين قبل أن يستدعي `validate` على القاعدة. يبني المدقِّق نسخة واحدة للقراءة فقط من الإدخال ويعطي العرض نفسه لكل قاعدة واعية بالبيانات. تُبقي القاعدة الـ map كما أُعطيت ولا تنسخها أبدًا، فلا تستطيع القاعدة تغيير بيانات التشغيل. أنشئ القاعدة الواعية بالبيانات لكل مدقِّق: نسخة واحدة مشتركة بين مدقِّقين تحمل عرض آخر مدقِّق.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.Map;
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.DataAwareRule;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class SameAs implements ValidationRule, DataAwareRule {
        private final String other;
        private Map<String, Object> data = Collections.emptyMap();

        SameAs(String other) {
            this.other = other;
        }

        @Override
        public void setData(Map<String, Object> data) {
            this.data = data;
        }

        @Override
        public String ruleName() {
            return "same";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!Objects.equals(value, data.get(other))) {
                fail.fail("The " + attribute + " must match the " + other + " field.");
            }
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

        override fun setData(data: MutableMap<String, Any?>) {
            this.data = data
        }

        override fun ruleName(): String = "same"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value != data[other]) {
                fail.fail("The $attribute must match the $other field.")
            }
        }
    }
    ```

## قواعد النوع { #type-rules }

قاعدة النوع تحوّل قيمة الإدخال إلى النوع الذي تفحصه بقية قواعد حقلها. هي `TypeRule<T>`، أي `ValidationRule` بدالة إضافية واحدة هي `cast(attribute, value, fail)`. تعيد القيمة التي تستقبلها بقية القواعد، مثل العدد 25 للنص `"25"`. يستدعي المدقِّق `cast` ولا يستدعي `validate` أبدًا على قاعدة النوع. سمِّ القاعدة بـ `ruleName()` كأي قاعدة أخرى.

- **ترتيب التشغيل.** في كل قائمة قواعد تعمل قاعدة النوع أولًا، أيًّا كان موضعها في القائمة.
- **تحويل فاشل.** يفشل التحويل إذا استدعت القاعدة `fail` مرة واحدة على الأقل أثناء `cast`، على أي خاصية. تُهمَل القيمة التي أعادتها حينئذ. تُتخطى بقية قواعد تلك القائمة عند ذلك المسار، ويُبلَّغ الفشل تحت `ruleName()` الخاص بقاعدة النوع. وتعمل قواعد الحقول والمسارات الأخرى كالمعتاد.
- **القيمة المحوَّلة.** تستقبل بقية قواعد القائمة القيمة المحوَّلة بوصفها `value`. إعادة null دون استدعاء `fail` هي القيمة المحوَّلة: حقل يجوز أن يكون null.
- **النتيجة.** تحمل `validate()` و`validated()` القيمة المحوَّلة للمسار الذي في قائمته قاعدة نوع، وقيمة الإدخال لكل مسار آخر. مع الإدخال `{name: "jhon Duo", age: "25"}`، و`name` بقاعدة عادية و`age` بقاعدة نوع إلى `Integer`، تكون النتيجة `{name="jhon Duo", age=25}`.
- **الإدخال.** لا تتغيّر map الإدخال أبدًا. قاعدة `DataAware` وقاعدة `after` تريان قيم الإدخال لا القيم المحوَّلة.
- **قاعدة تلف قاعدة نوع.** القاعدة التي تلف قاعدة نوع (nullable أو message أو الإيقاف المبكر) يجب أن تنفّذ `TypeRule` بنفسها وتعيد القيمة المحوَّلة للقاعدة الملفوفة. الغلاف nullable يعيد `null` دون استدعاء `fail`.
- **حقل غائب.** الحقل الغائب من الإدخال يبقى خارج `validate()` و`validated()` حتى لو استُدعيت له قاعدة نوع ضمنية؛ فتحويلها لا يمكنه إلا إفشال الحقل.
- **قائمتان ومسار واحد.** حين تصل قائمتا قواعد فيهما قاعدتا نوع إلى مسار واحد، تحمل `validated()` تحويل آخر قائمة بترتيب التشغيل.
- **واحدة لكل قائمة.** تحمل قائمة القواعد قاعدة نوع واحدة على الأكثر. الثانية تجعل `make` أو `sometimes` يرميان `DiwanContractsValidationTypeRuleDuplicateException` برمز `VALIDATION_TYPE_RULE_DUPLICATE` ونوع `USAGE`. انظر [مرجع رموز الأخطاء](reference/error-codes.md).

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class ToInteger implements TypeRule<Integer> {
        @Override
        public String ruleName() {
            return "integer";
        }

        @Override
        public Integer cast(String attribute, Object value, Failures fail) {
            String text = String.valueOf(value);
            if (!text.matches("[0-9]{1,9}")) {
                fail.fail("The " + attribute + " must be a whole number.");
                return null;
            }
            return Integer.valueOf(text);
        }
    }

    static Map<String, Object> typed(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "jhon Duo");
        data.put("age", "25");
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Collections.<ValidationRule>singletonList(new MaxLength(20)));
        rules.put("age", Arrays.<ValidationRule>asList(new ToInteger()));
        return factory.make(data, rules).validated();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class ToInteger : TypeRule<Int> {
        override fun ruleName(): String = "integer"

        override fun cast(attribute: String, value: Any?, fail: Failures): Int? {
            val text = value.toString()
            if (!Regex("[0-9]{1,9}").matches(text)) {
                fail.fail("The $attribute must be a whole number.")
                return null
            }
            return text.toInt()
        }
    }
    ```

## ابنِ مدقِّقًا وشغّله { #build-and-run-a-validator }

‏`Factory.make(data, rules)` تبني مدقِّقًا. `rules` تربط كل حقل بقائمة قواعده. استعمل map تحفظ ترتيب الإدراج مثل `LinkedHashMap`، لأن القواعد والأخطاء تحفظ هذا الترتيب.

‏يجوز أن يحوي مفتاح القاعدة `*` كجزء مسار كامل. يمثّل كل عنصر موجود في القائمة أو كل قيمة في map عند ذلك الموضع. تأخذ القاعدة حينئذ المسار الفعلي، مثل `tags.1`. إذا لم يكن هناك عناصر لا يعمل شيء.

‏فهرس القائمة في مفتاح القاعدة هو `0|[1-9][0-9]*`. `tags.01` و`tags.+1` لا تسمّيان أي عنصر في قائمة. هذا ينطبق فقط حين يشير الجزء إلى قائمة. وحين يشير إلى map يُطابَق الجزء مع مفاتيحها بـ `equals`، فيُوجد مفتاح مثل `01`.

### حجم الإدخال { #size-of-input }

‏لا يضع العقد أي حد على الإدخال. حدّد حجم الجسم وعمق التداخل وطول القائمة في طبقة المحلِّل (parser) أو HTTP، قبل أن تستدعي `make`. في JSON، يضبط `StreamReadConstraints` في Jackson هذه الحدود. أبقِ عدد مفاتيح القواعد التي فيها عدة أجزاء `*` قليلًا، لأن كل `*` يضاعف المسارات التي يزورها التشغيل.

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    static Validator build(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "A very long name");
        data.put("tags", Arrays.asList("a", "b"));
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Arrays.<ValidationRule>asList(new Required(), new MaxLength(5)));
        rules.put("tags.*", Collections.<ValidationRule>singletonList(new MaxLength(3)));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    fun build(factory: Factory): Validator {
        val data: Map<String, Any?> = mapOf("name" to "A very long name", "tags" to listOf("a", "b"))
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "name" to listOf(Required(), MaxLength(5)),
            "tags.*" to listOf(MaxLength(3)),
        )
        return factory.make(data, rules)
    }
    ```

## شغّل مرة واحدة { #run-once }

‏أول استدعاء لـ `fails()` أو `errors()` أو `failed()` أو `validated()` أو `validate()` أو `getMessageBag()` يشغّل القواعد مرة واحدة. تعمل كل قواعد الحقل افتراضيًا، فالقاعدة التي تفشل لا تتخطى القواعد التي بعدها. الاستثناء الوحيد هو التحويل الفاشل لـ[قاعدة نوع](#type-rules)، فهو يتخطى بقية قواعد قائمتها عند ذلك المسار. القاعدة التي تتوقف مبكرًا هي قاعدة تلفّ غيرها. الاستدعاءات اللاحقة تعيد النتيجة نفسها ولا تشغّل شيئًا.

‏`sometimes(...)` تضيف قواعد لحقول حين يتحقق شرط على البيانات. `after(rule)` تضيف `ValidationRule` يعمل مرة واحدة بعد كل قواعد الحقول. كلتاهما يجب أن تسبق أول استدعاء للنتيجة. إذا استُدعيتا بعد بدء التشغيل، أثناءه أو بعده، ترميان `DiwanContractsValidationAlreadyRunException` برمز `VALIDATION_ALREADY_RUN`.

‏تُستدعى قاعدة `after` بالخاصية `""` وبـ map الإدخال للقراءة فقط قيمةً لها. تبلّغ بـ `fail(attribute, message)`، أما `fail(message)` فتسجّل تحت `""`. تحمل أخطاؤها `ruleName()` الخاص بها. ويجوز أن تطبّق أيضًا `DataAwareRule`.

‏القاعدة التي ترمي استثناءً أو `Error` تنهي التشغيل. يعيد أول استدعاء للنتيجة رمي ذلك الكائن نفسه، ويرمي كل استدعاء لاحق للنتيجة الكائن نفسه مرة أخرى دون تشغيل شيء. أما `VirtualMachineError` (`StackOverflowError` و`OutOfMemoryError` و`InternalError`) فهو الاستثناء: يمرّ عبر التشغيل دون أن يُخزَّن، ويجب ألا يُستعمل المدقِّق بعده. للمحاولة من جديد ابنِ مدقِّقًا جديدًا. ولمعالجة حالة واحدة دون إنهاء التشغيل، لفّ القاعدة: انظر [تعامل مع قاعدة ترمي](#handle-a-throwing-rule). واستدعاء نتيجة من داخل قاعدة والتشغيل جارٍ يرمي `DiwanContractsValidationRunInProgressException` برمز `VALIDATION_RUN_IN_PROGRESS`. وإذا رمى شرط `sometimes` استثناءً، يخرج الاستثناء من `sometimes(...)` ولا يُخزَّن شيء ويبقى المدقِّق صالحًا للاستعمال.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class NoSpareKeys implements ValidationRule {
        @Override
        public String ruleName() {
            return "no_spare_keys";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            Map<?, ?> input = (Map<?, ?>) value;
            if (input.size() > 3) {
                fail.fail("form", "The form has too many fields.");
            }
        }
    }

    static boolean check(Validator validator) {
        validator.sometimes("nickname", Collections.<ValidationRule>singletonList(new MaxLength(10)),
                data -> data.containsKey("nickname"));
        validator.after(new NoSpareKeys());
        return validator.fails();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class NoSpareKeys : ValidationRule {
        override fun ruleName(): String = "no_spare_keys"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if ((value as Map<*, *>).size > 3) {
                fail.fail("form", "The form has too many fields.")
            }
        }
    }

    fun check(validator: Validator): Boolean {
        validator.sometimes("nickname", listOf(MaxLength(10))) { data -> data.containsKey("nickname") }
        validator.after(NoSpareKeys())
        return validator.fails()
    }
    ```

## تعامل مع قاعدة ترمي { #handle-a-throwing-rule }

‏القاعدة التي ترمي تنهي التشغيل للمدقِّق كله. لإبقاء التشغيل جاريًا، لفّ القاعدة بقاعدة من عندك. يلتقط الغلاف الـ`Throwable` ويقرّر ماذا يفعل به:

- يُعاد رمي `VirtualMachineError`. العملية ليست في حال تسمح لها بالمتابعة.
- يُعاد رمي `DiwanContractsValidationRunInProgressException`. فهو يبلّغ عن سوء استعمال للمدقِّق، لا عن عطل في القاعدة.
- عند `InterruptedException` يعيد الغلاف رفع علم المقاطعة.
- كل `Throwable` آخر يُسجَّل عبر مسجِّل (logger) التطبيق نفسه: صنفه ومكدّسه، ولا يُسجَّل أبدًا قيمة الإدخال. ثم يسجّل الغلاف فشلًا للحقل عبر `Failures.fail`، فيُبلَّغ عن الحقل بأنه غير صالح وتعمل بقية الحقول.

‏الرمي لا يُعامَل أبدًا كنجاح.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationRunInProgressException;

    final class Guarded implements ValidationRule {
        private static final System.Logger LOG = System.getLogger("app.validation");

        private final ValidationRule inner;

        Guarded(ValidationRule inner) {
            this.inner = inner;
        }

        @Override
        public String ruleName() {
            return inner.ruleName();
        }

        @Override
        public boolean implicit() {
            return inner.implicit();
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            try {
                inner.validate(attribute, value, fail);
            } catch (VirtualMachineError fatal) {
                throw fatal;
            } catch (Throwable thrown) {
                if (thrown instanceof DiwanContractsValidationRunInProgressException) {
                    throw (DiwanContractsValidationRunInProgressException) thrown;
                }
                if (thrown instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                LOG.log(System.Logger.Level.ERROR,
                        "Rule " + inner.ruleName() + " threw " + thrown.getClass().getName(), thrown);
                fail.fail("The " + attribute + " could not be checked. Try again later.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationRunInProgressException

    class Guarded(private val inner: ValidationRule) : ValidationRule {
        private companion object {
            val LOG: System.Logger = System.getLogger("app.validation")
        }

        override fun ruleName(): String = inner.ruleName()

        override fun implicit(): Boolean = inner.implicit()

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            try {
                inner.validate(attribute, value, fail)
            } catch (fatal: VirtualMachineError) {
                throw fatal
            } catch (thrown: Throwable) {
                if (thrown is DiwanContractsValidationRunInProgressException) {
                    throw thrown
                }
                if (thrown is InterruptedException) {
                    Thread.currentThread().interrupt()
                }
                LOG.log(
                    System.Logger.Level.ERROR,
                    "Rule ${inner.ruleName()} threw ${thrown.javaClass.name}",
                    thrown,
                )
                fail.fail("The $attribute could not be checked. Try again later.")
            }
        }
    }
    ```

‏يقرّر الغلاف، لقاعدة واحدة، ما معنى الرمي. أما المدقِّق نفسه فلا يعدّ الرمي نجاحًا أبدًا. وبلا غلاف يرمي أول استدعاء للنتيجة الـ`Throwable` الخاص بالقاعدة. الغلاف أعلاه يبلّغ عن فشل بعد أن يلتقط ويسجّل، فلا يضيع أي خطأ. سطر السجل يحوي اسم القاعدة والـ`Throwable`، ولا يحوي أبدًا قيمة الإدخال.

‏لقاعدة قد تفشل لوقت قصير، كاستدعاء خدمة خارجية، يستطيع قسم catch أن يستدعي القاعدة الداخلية مرة أخرى عددًا ثابتًا من المرات قبل أن يسجّل الفشل. احفظ العدد في ثابت مسمّى. أعد المحاولة فقط لقاعدة تفشل قبل أن تستدعي `fail`: الرسالة المسجَّلة في محاولة تبقى مسجَّلة في التي بعدها.

## اقرأ الأخطاء { #read-the-errors }

‏`errors()` تعيد `ValidationErrors`، مجمّعة حسب الحقل بترتيب الإدراج.

- `field(name)` تعطي `FieldErrors` لحقل واحد. و`rule(ruleName)` هناك تجد الخطأ بالاسم القادم من `ruleName()`.
- `has(name)` و`fields()` و`all()` و`isEmpty()` و`count()` تقرأ النتيجة كاملة. `count()` عدد الأخطاء، لا عدد الحقول.
- `toMap()` تعطي كل حقل مع قائمة أخطائه كنسخة غير قابلة للتعديل.

‏`ValidationError` فيه `field()` و`input()` و`message()` و`rule()`. `input()` هي القيمة الخام التي فشلت، و`null` إذا كان الحقل مفقودًا. إخفاء القيمة الحساسة قبل عرضها أو تسجيلها مهمة التطبيق. لا تسجّل `errors()` ولا تسلسلها كما هي، لأن `input()` تعيد القيمة الخام دائمًا. ومسارات الحقول لا تُنظَّف أيضًا. قد يحمل المسار نص مستخدم، مثل سطر جديد أو محارف تحكم أو وسوم markup. هرّبه (escape) قبل أن تسجّله، وشفّره (encode) بصيغة المخرج، مثل HTML أو JSON، قبل أن ترسله.

‏`validated()` تعيد مفاتيح الإدخال الحاضرة التي لها قاعدة خاصة بها فقط، مع الـ maps الأم اللازمة لحملها. المفتاح الأم الذي له قاعدة ولا قاعدة تحته يعود بقيمته كاملة، لأن تلك القيمة هي ما فحصته القاعدة. وحين يكون للأم وللمفاتيح تحتها قواعد، يعود المفاتيح التي لها قواعد تحتها فقط. المفتاح الحاضر الذي قيمته null يبقى بالقيمة null. وتأتي المفاتيح بترتيب القواعد. النتيجة نسخة متداخلة غير قابلة للتعديل تحفظ شكل الإدخال: الـ map تبقى map، وعناصر القائمة المحفوظة تبقى List بترتيب الإدخال، مرقَّمة من 0.

‏`failed()` في المدقِّق تعيد `Map<String, List<ValidationRule>>`: لكل حقل فاشل، القواعد التي فشلت.

=== "Java"
    ```java
    import java.util.Optional;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.Validator;

    static String maxLengthMessage(Validator validator) {
        Optional<ValidationError> error = validator.errors().field("name").rule("max_length");
        int total = validator.errors().count();
        return error.map(ValidationError::message).orElse("no max_length error, " + total + " in all");
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator

    fun maxLengthMessage(validator: Validator): String {
        val error = validator.errors().field("name").rule("max_length")
        val total = validator.errors().count()
        return error.map { it.message() }.orElse("no max_length error, $total in all")
    }
    ```

## ترجم رسالة خطأ { #translate-an-error-message }

المدقِّق لا يعرض النص ولا يترجمه. رسالة الخطأ جملة إنجليزية واحدة جاهزة. قد تذكر اسم الحقل، ولا تحمل قيمة الإدخال أبدًا. والعقد لا يحمل `Locale`.

التطبيق يترجم بنفسه بأدوات منصته. يقرأ `error.rule().ruleName()` و`error.field()`، ثم يبحث عن نص لاسم القاعدة ويضع الحقل فيه. وإذا لم يجد نصًا، يعرض `error.message()`.

في تطبيق سطح المكتب، باستخدام `ResourceBundle` للغة المستخدم:

=== "Java"
    ```java
    import java.text.MessageFormat;
    import java.util.Locale;
    import java.util.ResourceBundle;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    // messages_ar.properties: validation.max_length=الحقل {0} طويل جدا.
    static String translate(ValidationError error, Locale locale) {
        ResourceBundle bundle = ResourceBundle.getBundle("messages", locale);
        String key = "validation." + error.rule().ruleName();
        return bundle.containsKey(key)
                ? MessageFormat.format(bundle.getString(key), error.field())
                : error.message();
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.text.MessageFormat
    import java.util.Locale
    import java.util.ResourceBundle
    import org.aristonis.diwan.contracts.validation.ValidationError

    // messages_ar.properties: validation.max_length=الحقل {0} طويل جدا.
    fun translate(error: ValidationError, locale: Locale): String {
        val bundle = ResourceBundle.getBundle("messages", locale)
        val key = "validation." + error.rule().ruleName()
        return if (bundle.containsKey(key)) {
            MessageFormat.format(bundle.getString(key), error.field())
        } else {
            error.message()
        }
    }
    ```

في تطبيق ويب يعمل بـ Spring، باستخدام `MessageSource` ولغة الطلب:

=== "Java"
    ```java
    import java.util.Locale;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.springframework.context.MessageSource;

    static String translate(MessageSource messageSource, ValidationError error, Locale locale) {
        return messageSource.getMessage(
                "validation." + error.rule().ruleName(),
                new Object[] {error.field()},
                error.message(),
                locale);
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Locale
    import org.aristonis.diwan.contracts.validation.ValidationError
    import org.springframework.context.MessageSource

    fun translate(messageSource: MessageSource, error: ValidationError, locale: Locale): String =
        messageSource.getMessage(
            "validation." + error.rule().ruleName(),
            arrayOf(error.field()),
            error.message(),
            locale,
        )
    ```

على Android، باستخدام موارد النصوص بلغة الجهاز:

=== "Java"
    ```java
    import android.content.Context;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    // res/values-ar/strings.xml: <string name="validation_max_length">الحقل %1$s طويل جدا.</string>
    static String translate(Context context, ValidationError error) {
        String name = "validation_" + error.rule().ruleName();
        int id = context.getResources().getIdentifier(name, "string", context.getPackageName());
        return id != 0 ? context.getString(id, error.field()) : error.message();
    }
    ```
=== "Kotlin"
    ```kotlin
    import android.content.Context
    import org.aristonis.diwan.contracts.validation.ValidationError

    // res/values-ar/strings.xml: <string name="validation_max_length">الحقل %1$s طويل جدا.</string>
    fun translate(context: Context, error: ValidationError): String {
        val name = "validation_" + error.rule().ruleName()
        val id = context.resources.getIdentifier(name, "string", context.packageName)
        return if (id != 0) context.getString(id, error.field()) else error.message()
    }
    ```

اسم القاعدة هو المفتاح، فتحتفظ القاعدة بنص واحد لكل الحقول. استعمل اسم قاعدة يصلح اسم مورد في أندرويد، مثل `max_length`. والبديل هو جملة القاعدة نفسها، فالقاعدة التي لم تُترجم تبقى رسالتها مقروءة.

## DiwanContractsValidationFailedException { #diwancontractsvalidationfailedexception }

‏`validate()` و`validated()` تعيدان البيانات المتحقَّق منها حين تنجح كل القواعد. وحين تفشل قاعدة ترميان `DiwanContractsValidationFailedException` برمز `VALIDATION_FAILED`. هذه حالة عادية، لا علة.

- `errors()` موجودة في هذا الصنف فقط، لا في الأساس ولا في أخطاء التحقق الأخرى. تعيد نسخة مجمّدة من أخطاء التشغيل. التغييرات اللاحقة على المصدر لا تظهر فيها.
- يحوي السياق `fieldCount` و`errorCount`.
- الرسالة نص ثابت. لا تحوي اسم حقل ولا قيمة أبدًا.

‏الاستثناء المقروء من تيار تسلسل (serialization) تكون `errors()` فيه فارغة. لا يبقى إلا الرمز والرسالة والعددان، لأن الأخطاء تحمل مدخلات خامًا وكائنات قواعد ولا تُسلسل. لا تبنِ قرارًا على أخطاء استثناء أُلغي تسلسله، ولا تُلغِ تسلسل بيانات من مصدر غير موثوق إليه.

‏`toString()` لكل نوع خطأ ونتيجة يطبع أعدادًا فقط. لا يظهر اسم حقل ولا مفتاح ولا قيمة في أي نص. مسارات الحقول ومفاتيح الحقيبة لا تُنظَّف، فلا تضع أسرارًا فيها.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    static void run(Validator validator) {
        try {
            validator.validate();
        } catch (DiwanContractsValidationFailedException e) {
            int fields = (Integer) e.context().get("fieldCount");
            System.out.println(e.errorCode().caseName() + ": " + fields + " fields failed");
            e.errors().all().forEach(error -> System.out.println(error.message()));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    fun run(validator: Validator) {
        try {
            validator.validate()
        } catch (e: DiwanContractsValidationFailedException) {
            val fields = e.context()["fieldCount"] as Int
            println("${e.errorCode().caseName()}: $fields fields failed")
            e.errors().all().forEach { println(it.message()) }
        }
    }
    ```

## وصّل فحص كلمات المرور المسرَّبة { #plug-in-a-leaked-password-check }

‏`UncompromisedVerifier` هو الخطاف الذي تستدعيه قاعدة لتسأل هل ظهرت قيمة في قائمة قيم مسرَّبة. للعقد دالة واحدة، `verify(CharSequence value, int threshold)`. تعيد `true` إذا رُئيت القيمة `threshold` مرة أو أقل.

- القيمة الفارغة تعيد `false` دون سؤال المصدر. النص `"0"` قيمة كغيره.
- إذا تعذّر الوصول إلى المصدر، أو أجاب بخطأ، يرمي الفاحص `DiwanContractsValidationVerifierUnavailableException` برمز `VALIDATION_VERIFIER_UNAVAILABLE`. الفحص يفشل إلى جهة الأمان: المصدر الذي لا يمكن الوصول إليه لا يعني أن القيمة آمنة. لا سبب (cause) في الاستثناء ولا URL.
- أي `RuntimeException` أخرى تمر دون تغيير.
- `threshold` سالب يرمي `IllegalArgumentException`.

‏العقد لا فيه تجزئة (hashing) ولا HTTP. يقرر المطبّق كيف يسأل، وما يرسله شأنه.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.UncompromisedVerifier;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Uncompromised implements ValidationRule {
        private final UncompromisedVerifier verifier;

        Uncompromised(UncompromisedVerifier verifier) {
            this.verifier = verifier;
        }

        @Override
        public String ruleName() {
            return "uncompromised";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof CharSequence) || !verifier.verify((CharSequence) value, 0)) {
                fail.fail("The " + attribute + " has appeared in a data leak. Choose another.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.UncompromisedVerifier
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Uncompromised(private val verifier: UncompromisedVerifier) : ValidationRule {
        override fun ruleName(): String = "uncompromised"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is CharSequence || !verifier.verify(value, 0)) {
                fail.fail("The $attribute has appeared in a data leak. Choose another.")
            }
        }
    }
    ```

## اختبر مدقِّقك الخاص { #test-your-own-validator }

‏إذا كتبت `Factory` خاصًا بك، تفحصه مجموعة اختبار العقد `ValidatorContract` مقابل كل قاعدة أعلاه. هي Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تحتاج أي اعتماد إضافي. هي في ملف الاختبار `org.aristonis:diwan-contracts-testing`، بإصدار jar العقود نفسه. أضفها في نطاق الاختبار، كما في [حقيبة الرسائل (Message bag)](message-bag.md#test-your-own-bag).

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

أعطِ المجموعة مزوِّدًا يرجع مصنعًا جديدًا في كل استدعاء، مثل `MyFactory::new` في Java أو `{ MyFactory() }` في Kotlin. تستدعي المجموعة المزوِّد مرة لكل فحص، فيأخذ كل فحص مصنعه الخاص ولا يرى فحصٌ حالةَ فحص آخر. المزوِّد الذي يرجع نسخة مشتركة يكسر هذه القاعدة. والمزوِّد الذي يرجع `null` يُفشل الفحص الذي طلب المصنع. تعطي المجموعة المصنع قواعدها الخاصة، فلا تحتاج قواعد تطبيقك.

‏`verifyAll()` يشغّل كل الفحوص ويبلّغ عن كل القواعد المكسورة معًا. و`checks()` يرجع `ContractCheck` واحدًا لكل قاعدة، مع `name()` و`run()`، ليبلّغ إطار الاختبار عن كل قاعدة وحدها.

JUnit، دالة اختبار واحدة، أو اختبار ديناميكي واحد لكل فحص:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyValidatorContractTest {

        @Test
        void followsTheValidatorContract() {
            new ValidatorContract(MyFactory::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new ValidatorContract(MyFactory::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyValidatorContractTest {

        @Test
        fun followsTheValidatorContract() {
            ValidatorContract { MyFactory() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            ValidatorContract { MyFactory() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

TestNG، دالة اختبار واحدة:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract;
    import org.testng.annotations.Test;

    public class MyValidatorContractTest {

        @Test
        public void followsTheValidatorContract() {
            new ValidatorContract(MyFactory::new).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract
    import org.testng.annotations.Test

    class MyValidatorContractTest {

        @Test
        fun followsTheValidatorContract() {
            ValidatorContract { MyFactory() }.verifyAll()
        }
    }
    ```

Kotest، اختبار واحد لكل فحص:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract

    class MyValidatorContractTest : FunSpec({
        ValidatorContract { MyFactory() }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

تحتوي المجموعة على 66 فحصًا. لكل اسم الشكل `validator.<group>.<rule>`.

| المجموعة | ما تفحصه |
|---|---|
| `validator.run.*` | التشغيل يستدعي كل قاعدة مرة واحدة، أيًّا كانت دالة النتيجة الأولى، والاستدعاءات اللاحقة تعطي النتيجة نفسها |
| `validator.throwing.*` | القاعدة التي ترمي تجعل كل استدعاء لاحق يرمي الكائن نفسه، ولا تعمل القاعدة مرة أخرى |
| `validator.progress.*` | دالة نتيجة تُستدعى من داخل قاعدة تُرفض بخطأ استعمال، ويبقى المدقِّق صالحًا للاستعمال |
| `validator.sometimes.*` | القواعد الشرطية تعمل بترتيب الاستدعاء، وتنسخ مدخلها عند الاستدعاء، وتُرفض بعد التشغيل |
| `validator.after.*` | قواعد after تعمل مرة واحدة، بعد قواعد الحقول، بسمة فارغة ومدخل للقراءة فقط |
| `validator.report.*` | القاعدة الناجحة لا تترك خطأ، وكل فشل يذهب إلى حقله المسمّى |
| `validator.errors.*` | تُوجد الأخطاء بالحقل واسم القاعدة، وتُعدّ لكل خطأ، والمدخل المفقود هو null |
| `validator.input.*` | القواعد الضمنية تعمل مع المدخل المفقود، والقيم الحاضرة الزائفة تصل إلى كل قاعدة |
| `validator.make.*` | `make` ينسخ البيانات والقواعد، فلا تصل تغييرات المستدعي اللاحقة إلى المدقِّق |
| `validator.wildcard.*` | النجمة تتوسع إلى مسار لكل عنصر، وتُعالج العناصر الفارغة وغير الحاويات |
| `validator.path.*` | فهارس القوائم أرقام عادية فقط |
| `validator.messages.*` | تُحفظ الرسائل كما أُعطيت، وحقيبة الرسائل تعكس الأخطاء |
| `validator.validated.*` | البيانات المتحقَّق منها تحتفظ بالمفاتيح المفحوصة فقط، بشكل المدخل |
| `validator.type.*` | قاعدة النوع تعمل أولًا، والتحويل الفاشل يتخطى بقية قواعد قائمتها، وبقية القواعد والبيانات المتحقَّق منها تحصل على القيمة المحوَّلة، والإدخال لا يتغيّر، وقاعدة نوع ثانية في قائمة واحدة مرفوضة، وحقل غائب من الإدخال يبقى خارج النتيجة، وتحويل آخر قائمة يغلب على مسار مشترك |
| `validator.order.*` | الحقول الفاشلة تحتفظ بالترتيب المسجَّل، وكل قاعدة فاشلة تحتفظ بهويتها |
| `validator.readOnly.*` | النتائج المرجَعة لا تُغيَّر ولا تتبع تغييرات المصدر اللاحقة |
| `validator.leak.*` | لا نص خطأ ولا تتبّع ولا مسار حقل يحمل قيمة مدخل |

اسم الفحص لا يتغير ولا يختفي بعد صدوره. عندما تكبر القواعد تُضاف فحوص في الإصدار نفسه، فقد تُفشل نسخة جديدة من المجموعة تنفيذًا نجح مع القديمة.

## اختبر مدقّقك { #test-your-own-verifier }

‏إذا كتبت `UncompromisedVerifier` خاصًا بك، تفحصه مجموعة اختبار العقد `UncompromisedVerifierContract` مقابل كل قاعدة أعلاه. هي Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تحتاج شبكة ولا قائمة قيم مسرَّبة. هي في ملف الاختبار `org.aristonis:diwan-contracts-testing`، بإصدار jar العقود نفسه. أضفها في نطاق الاختبار، كما في [حقيبة الرسائل (Message bag)](message-bag.md#test-your-own-bag).

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

‏أعطِ المجموعة مصنعًا. يستلم `VerifierSource` ويعيد مدقّقًا جديدًا يسأل ذلك المصدر عن عدد مرات رؤية قيمة، عبر `timesSeen(CharSequence)`. تقرر المجموعة ما يجيب به المصدر: عددًا، أو إحدى إشارتي فشل، `VerifierSource.Unreachable` و`VerifierSource.ErrorAnswer`. يجب أن يحوّل مدقّقك كل إشارة إلى `new DiwanContractsValidationVerifierUnavailableException()` دون سبب ودون نص ودون قيمة من الإشارة. ويجب أن يعيد المصنع مدقّقًا جديدًا في كل استدعاء.

‏`verifyAll()` تشغّل كل فحص وتبلّغ بكل القواعد المكسورة معًا. `checks()` تعيد `ContractCheck` واحدًا لكل قاعدة، فيه `name()` و`run()`، فيستطيع إطار الاختبار أن يبلّغ عن كل قاعدة على حدة.

‏JUnit، دالة اختبار واحدة، أو اختبار ديناميكي لكل فحص:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyVerifierContractTest {

        @Test
        void followsTheVerifierContract() {
            new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new UncompromisedVerifierContract(source -> new MyVerifier(source))
                    .checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyVerifierContractTest {

        @Test
        fun followsTheVerifierContract() {
            UncompromisedVerifierContract { source -> MyVerifier(source) }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            UncompromisedVerifierContract { source -> MyVerifier(source) }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

‏TestNG، دالة اختبار واحدة:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract;
    import org.testng.annotations.Test;

    public class MyVerifierContractTest {

        @Test
        public void followsTheVerifierContract() {
            new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract
    import org.testng.annotations.Test

    class MyVerifierContractTest {

        @Test
        fun followsTheVerifierContract() {
            UncompromisedVerifierContract { source -> MyVerifier(source) }.verifyAll()
        }
    }
    ```

‏Kotest، اختبار لكل فحص:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract

    class MyVerifierContractTest : FunSpec({
        UncompromisedVerifierContract { source -> MyVerifier(source) }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

‏في المجموعة 8 فحوص. لكل اسم الشكل `verifier.<group>.<rule>`.

| المجموعة | ما تفحصه |
|---|---|
| `verifier.threshold.*` | العدد عند العتبة ينجح، والعدد فوقها يفشل، والعتبة السالبة تُرفض |
| `verifier.empty.*` | القيمة الفارغة تفشل دون سؤال المصدر، و`"0"` قيمة كغيرها |
| `verifier.unavailable.*` | المصدر الذي لا يمكن الوصول إليه والجواب الخطأ كلاهما يرمي خطأ عدم التوفر، ولا تُقبل قيمة دون جواب |

‏اسم الفحص لا يتغيّر ولا يختفي بعد شحنه. حين تكبر القواعد تُضاف فحوص في الإصدار نفسه، فقد يُفشل إصدار جديد من المجموعة مطبّقًا نجح مع القديم.

## كائنات الإدخال { #input-objects }

‏النوع الذي يطبّق `ValidatesWhenResolved` يفحص نفسه. `validateResolved()` تعود إذا نجحت البيانات. وإذا فشلت ترمي `DiwanContractsValidationFailedException` برمز `VALIDATION_FAILED`، مثل `validate()`.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.ValidatesWhenResolved;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class SignUp implements ValidatesWhenResolved {
        private final Validator validator;

        SignUp(Validator validator) {
            this.validator = validator;
        }

        @Override
        public void validateResolved() {
            validator.validate();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidatesWhenResolved
    import org.aristonis.diwan.contracts.validation.Validator

    class SignUp(private val validator: Validator) : ValidatesWhenResolved {
        override fun validateResolved() {
            validator.validate()
        }
    }
    ```

## أمان الخيوط { #thread-safety }

‏يُبنى المدقِّق لتشغيل واحد على خيط واحد. ابنِ مدقِّقًا جديدًا لكل إدخال. يجوز أن تُشارك القواعد بين المدقِّقين فقط إذا لم تحتفظ بحالة، فالقاعدة التي تطبّق `DataAwareRule` أو `ValidatorAwareRule` يجب إنشاؤها لكل مدقِّق.

## الأخطاء والرموز { #errors-and-codes }

‏`DiwanContractsValidationException` صنف مجرّد يمتد من `DiwanContractsException` (وهو `DiwanException`). لكل رمز صنف نهائي عام خاص به في `org.aristonis.diwan.contracts.validation.exception` (صنف `MESSAGE_EMPTY` في `org.aristonis.diwan.contracts.support.exception`)، والتقاط الأساس يغطي كل أصناف التحقق. الرموز من `DiwanContractsErrorCode`.

| الرمز | الصنف | النوع | متى |
|---|---|---|---|
| `VALIDATION_FAILED` | `DiwanContractsValidationFailedException` | `DATA` | وجدت `validate()` أو `validated()` أو `validateResolved()` قاعدة فاشلة. |
| `VALIDATION_ALREADY_RUN` | `DiwanContractsValidationAlreadyRunException` | `USAGE` | استُدعيت `sometimes` أو `after` بعد أول نتيجة. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `DiwanContractsValidationVerifierUnavailableException` | `TRANSIENT` | تعذّر على الفاحص الوصول إلى مصدره. |
| `MESSAGE_EMPTY` | `DiwanContractsMessageEmptyException` | `USAGE` | أبلغت قاعدة برسالة فارغة. |
| `VALIDATION_RUN_IN_PROGRESS` | `DiwanContractsValidationRunInProgressException` | `USAGE` | استُدعيت دالة نتيجة من داخل قاعدة والتشغيل جارٍ. |
| `VALIDATION_TYPE_RULE_DUPLICATE` | `DiwanContractsValidationTypeRuleDuplicateException` | `USAGE` | قائمة قواعد مرّت إلى `make` أو `sometimes` فيها قاعدتا نوع أو أكثر. |

‏انظر [مرجع رموز الأخطاء](reference/error-codes.md) لمفاتيح السياق وما يجب فعله.
