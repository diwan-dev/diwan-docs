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
| `Factory` | يبني `Validator` من البيانات والقواعد والرسائل المخصصة وأسماء الحقول. |
| `Validator` | يشغّل القواعد مرة واحدة ويعطي النتيجة. هو أيضًا `MessageProvider`. |
| `ValidationErrors` | كل أخطاء تشغيل واحد، مجمّعة حسب الحقل بترتيب الإدراج. |
| `FieldErrors` | أخطاء حقل واحد. يجد الخطأ باسم القاعدة. |
| `ValidationError` | فشل واحد: الحقل والمدخل الخام والرسالة وكائن القاعدة. |
| `ValidationException` | خطأ منطقة التحقق. يحمل أخطاء التشغيل الفاشل. |
| `UncompromisedVerifier` | الخطاف الذي تستعمله قاعدة كلمات المرور المسرَّبة لتسأل مصدرًا خارجيًا. |
| `ValidatesWhenResolved` | كائن إدخال يفحص نفسه عند إنشائه. |

‏مجموعة اختبار لمدقّق كلمات المرور المسرَّبة عندك، `UncompromisedVerifierContract`، في ملف الاختبار المستقل. انظر [اختبر مدقّقك (Test your own verifier)](#test-your-own-verifier).

## اكتب قاعدة { #write-a-rule }

‏للقاعدة اسم ودالة واحدة. `ruleName()` هو الاسم المستعمل في مفاتيح الرسائل المخصصة وفي `FieldErrors.rule(name)`. يعيد النص نفسه في كل استدعاء ويطابق `[a-z][a-z0-9_]*`: حرف صغير أولًا ثم أحرف صغيرة أو أرقام أو شرطات سفلية. لا نقطة فيه ولا نقطتان رأسيتان، لأن مفتاح الرسالة `<field>.<ruleName>` يُقسَّم عند آخر نقطة. `implicit()` تعيد `false` ما لم تتجاوزها.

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
                fail.fail("The :attribute must be a text of at most " + limit + " characters.");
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
                fail.fail("The :attribute must be a text of at most $limit characters.")
            }
        }
    }
    ```

## دالة Failures { #the-failures-callback }

‏في `Failures` دالتان.

- `fail(message)` تبلّغ على الحقل الذي تعمل القاعدة من أجله.
- `fail(attribute, message)` تبلّغ على حقل آخر، لقاعدة تفحص مجموعة حقول.

‏تُستعمل الرسالة كما أُعطيت. النص الوحيد الذي يستبدله المدقِّق هو `:attribute`، فيصير اسم العرض من `attributes`. ولا تحمل الرسالة قيمة الإدخال أبدًا. ولا تكون فارغة أبدًا: الرسالة الفارغة تُرفض بـ `MESSAGE_EMPTY`، الرمز نفسه الذي تستعمله [حقيبة الرسائل](message-bag.md). يجوز للقاعدة أن تبلّغ عن أكثر من فشل في استدعاء واحد لـ `validate`.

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
                fail.fail("The :attribute is required.");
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
                fail.fail("The :attribute is required.")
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
                fail.fail("The :attribute must match the " + other + " field.");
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
                fail.fail("The :attribute must match the $other field.")
            }
        }
    }
    ```

## ابنِ مدقِّقًا وشغّله { #build-and-run-a-validator }

‏`Factory.make(data, rules)` تبني مدقِّقًا. `rules` تربط كل حقل بقائمة قواعده. استعمل map تحفظ ترتيب الإدراج مثل `LinkedHashMap`، لأن القواعد والأخطاء تحفظ هذا الترتيب.

‏يجوز أن يحوي مفتاح القاعدة `*` كجزء مسار كامل. يمثّل كل عنصر موجود في القائمة أو كل قيمة في map عند ذلك الموضع. تأخذ القاعدة حينئذ المسار الفعلي، مثل `tags.1`. إذا لم يكن هناك عناصر لا يعمل شيء.

‏الصيغة الثانية، `make(data, rules, messages, attributes)`، تضيف معاملين من نوع map.

- `messages` مفتاحها `<field>.<ruleName>`، مثل `name.max_length`. يُقسَّم المفتاح عند آخر نقطة، فقد يحوي جزء الحقل نقاطًا. تستبدل نص تلك القاعدة لذلك الحقل.
- `attributes` تربط الحقل باسم عرض. يحل الاسم محل `:attribute` في نص الرسالة. لا يُملأ أي عنصر نائب آخر، ولا يضع المدقِّق قيمة الإدخال في رسالة أبدًا.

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
        Map<String, String> messages =
                Collections.singletonMap("name.max_length", ":attribute is too long.");
        Map<String, String> attributes = Collections.singletonMap("name", "Full name");
        return factory.make(data, rules, messages, attributes);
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
        val messages = mapOf("name.max_length" to ":attribute is too long.")
        val attributes = mapOf("name" to "Full name")
        return factory.make(data, rules, messages, attributes)
    }
    ```

## شغّل مرة واحدة { #run-once }

‏أول استدعاء لـ `fails()` أو `errors()` أو `failed()` أو `validated()` أو `validate()` أو `getMessageBag()` يشغّل كل قاعدة مرة واحدة. الاستدعاءات اللاحقة تعيد النتيجة نفسها ولا تشغّل شيئًا.

‏`sometimes(...)` تضيف قواعد لحقول حين يتحقق شرط على البيانات. `after(rule)` تضيف `ValidationRule` يعمل مرة واحدة بعد كل قواعد الحقول. كلتاهما يجب أن تسبق أول استدعاء للنتيجة. إذا استُدعيتا بعد التشغيل ترميان `ValidationException` برمز `VALIDATION_ALREADY_RUN`.

‏تُستدعى قاعدة `after` بالخاصية `""` وبـ map الإدخال للقراءة فقط قيمةً لها. تبلّغ بـ `fail(attribute, message)`، أما `fail(message)` فتسجّل تحت `""`. تحمل أخطاؤها `ruleName()` الخاص بها. ويجوز أن تطبّق أيضًا `DataAwareRule`.

‏القاعدة التي ترمي استثناءً تنهي التشغيل. يرمي أول استدعاء للنتيجة ذلك الاستثناء، ويرميه كل استدعاء لاحق مرة أخرى دون تشغيل شيء. للمحاولة من جديد ابنِ مدقِّقًا جديدًا. واستدعاء نتيجة من داخل قاعدة والتشغيل جارٍ يرمي `ValidationException` برمز `VALIDATION_RUN_IN_PROGRESS`. وإذا رمى شرط `sometimes` استثناءً، يخرج الاستثناء من `sometimes(...)` ولا يُخزَّن شيء ويبقى المدقِّق صالحًا للاستعمال.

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

## اقرأ الأخطاء { #read-the-errors }

‏`errors()` تعيد `ValidationErrors`، مجمّعة حسب الحقل بترتيب الإدراج.

- `field(name)` تعطي `FieldErrors` لحقل واحد. و`rule(ruleName)` هناك تجد الخطأ بالاسم القادم من `ruleName()`.
- `has(name)` و`fields()` و`all()` و`isEmpty()` و`count()` تقرأ النتيجة كاملة. `count()` عدد الأخطاء، لا عدد الحقول.
- `toMap()` تعطي كل حقل مع قائمة أخطائه كنسخة غير قابلة للتعديل.

‏`ValidationError` فيه `field()` و`input()` و`message()` و`rule()`. `input()` هي القيمة الخام التي فشلت، و`null` إذا كان الحقل مفقودًا. إخفاء القيمة الحساسة قبل عرضها أو تسجيلها مهمة التطبيق. لا تسجّل `errors()` ولا تسلسلها كما هي، لأن `input()` تعيد القيمة الخام دائمًا. ومسارات الحقول لا تُنظَّف أيضًا، فعامل المسار الآتي من بيانات المستخدم على أنه بيانات مستخدم وهرّبه (encode) قبل تسجيله.

‏`validated()` تعيد مفاتيح الإدخال الحاضرة التي لها قاعدة خاصة بها فقط، مع الـ maps الأم اللازمة لحملها. المفتاح الأم الذي له قاعدة ولا قاعدة تحته يعود بقيمته كاملة، لأن تلك القيمة هي ما فحصته القاعدة. وحين يكون للأم وللمفاتيح تحتها قواعد، يعود المفاتيح التي لها قواعد تحتها فقط. النتيجة نسخة متداخلة غير قابلة للتعديل بترتيب القواعد.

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

## ValidationException { #validationexception }

‏`validate()` و`validated()` تعيدان البيانات المتحقَّق منها حين تنجح كل القواعد. وحين تفشل قاعدة ترميان `ValidationException` برمز `VALIDATION_FAILED`. هذه حالة عادية، لا علة.

- `errors()` تعيد نسخة مجمّدة من أخطاء التشغيل. التغييرات اللاحقة على المصدر لا تظهر فيها.
- يحوي السياق `fieldCount` و`errorCount`.
- الرسالة نص ثابت. لا تحوي اسم حقل ولا قيمة أبدًا.

‏الاستثناء المقروء من تيار تسلسل (serialization) تكون `errors()` فيه فارغة. لا يبقى إلا الرمز والرسالة والعددان، لأن الأخطاء تحمل مدخلات خامًا وكائنات قواعد ولا تُسلسل. لا تبنِ قرارًا على أخطاء استثناء أُلغي تسلسله، ولا تُلغِ تسلسل بيانات من مصدر غير موثوق إليه.

‏`toString()` لكل نوع خطأ ونتيجة يطبع أعدادًا فقط. لا يظهر اسم حقل ولا مفتاح ولا قيمة في أي نص. مسارات الحقول ومفاتيح الحقيبة لا تُنظَّف، فلا تضع أسرارًا فيها.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.ValidationException;
    import org.aristonis.diwan.contracts.validation.Validator;

    static void run(Validator validator) {
        try {
            validator.validate();
        } catch (ValidationException e) {
            int fields = (Integer) e.context().get("fieldCount");
            System.out.println(e.errorCode().caseName() + ": " + fields + " fields failed");
            e.errors().all().forEach(error -> System.out.println(error.message()));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationException
    import org.aristonis.diwan.contracts.validation.Validator

    fun run(validator: Validator) {
        try {
            validator.validate()
        } catch (e: ValidationException) {
            val fields = e.context()["fieldCount"] as Int
            println("${e.errorCode().caseName()}: $fields fields failed")
            e.errors().all().forEach { println(it.message()) }
        }
    }
    ```

## وصّل فحص كلمات المرور المسرَّبة { #plug-in-a-leaked-password-check }

‏`UncompromisedVerifier` هو الخطاف الذي تستدعيه قاعدة لتسأل هل ظهرت قيمة في قائمة قيم مسرَّبة. للعقد دالة واحدة، `verify(CharSequence value, int threshold)`. تعيد `true` إذا رُئيت القيمة `threshold` مرة أو أقل.

- القيمة الفارغة تعيد `false` دون سؤال المصدر. النص `"0"` قيمة كغيره.
- إذا تعذّر الوصول إلى المصدر، أو أجاب بخطأ، يرمي الفاحص `ValidationException` برمز `VALIDATION_VERIFIER_UNAVAILABLE`. الفحص يفشل إلى جهة الأمان: المصدر الذي لا يمكن الوصول إليه لا يعني أن القيمة آمنة. لا سبب (cause) في الاستثناء ولا URL.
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
                fail.fail("The :attribute has appeared in a data leak. Choose another.");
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
                fail.fail("The :attribute has appeared in a data leak. Choose another.")
            }
        }
    }
    ```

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

‏أعطِ المجموعة مصنعًا. يستلم `VerifierSource` ويعيد مدقّقًا جديدًا يسأل ذلك المصدر عن عدد مرات رؤية قيمة، عبر `timesSeen(CharSequence)`. تقرر المجموعة ما يجيب به المصدر: عددًا، أو إحدى إشارتي فشل، `VerifierSource.Unreachable` و`VerifierSource.ErrorAnswer`. يجب أن يحوّل مدقّقك كل إشارة إلى `ValidationException.verifierUnavailable()` دون سبب ودون نص ودون قيمة من الإشارة. ويجب أن يعيد المصنع مدقّقًا جديدًا في كل استدعاء.

‏`verifyAll()` تشغّل كل فحص وتبلّغ بكل القواعد المكسورة معًا. `checks()` تعيد `ContractCheck` واحدًا لكل قاعدة، فيه `name()` و`run()`، فيستطيع إطار الاختبار أن يبلّغ عن كل قاعدة على حدة.

‏JUnit، دالة اختبار واحدة، أو اختبار ديناميكي لكل فحص:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract;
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract;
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract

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

‏النوع الذي يطبّق `ValidatesWhenResolved` يفحص نفسه. `validateResolved()` تعود إذا نجحت البيانات. وإذا فشلت ترمي `ValidationException` برمز `VALIDATION_FAILED`، مثل `validate()`.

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

‏`ValidationException` يمتد من `DiwanContractsException` (وهو `DiwanException`) ويستعمل رموز `DiwanContractsErrorCode`.

| الرمز | النوع | متى |
|---|---|---|
| `VALIDATION_FAILED` | `DATA` | وجدت `validate()` أو `validated()` أو `validateResolved()` قاعدة فاشلة. |
| `VALIDATION_ALREADY_RUN` | `USAGE` | استُدعيت `sometimes` أو `after` بعد أول نتيجة. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `TRANSIENT` | تعذّر على الفاحص الوصول إلى مصدره. |
| `MESSAGE_EMPTY` | `USAGE` | أبلغت قاعدة برسالة فارغة. |
| `VALIDATION_RUN_IN_PROGRESS` | `USAGE` | استُدعيت دالة نتيجة من داخل قاعدة والتشغيل جارٍ. |

‏انظر [مرجع رموز الأخطاء](reference/error-codes.md) لمفاتيح السياق وما يجب فعله.
