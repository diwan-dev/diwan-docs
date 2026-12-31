# Validation

‏تصف عقود التحقق (validation) كيف تفحص مكتبة Diwan map من بيانات الإدخال مقابل قواعد، وتبلّغ بما فشل. تحدد شكل القاعدة وشكل المدقِّق (validator) وشكل أخطائه. لا تشحن أي قاعدة، فالقواعد والمحرّك تأتي من المكتبة التي تطبّقها.

‏تقع في الحزمة `org.aristonis.diwan.contracts.validation`. أُضيفت في 0.4.0.

## الأنواع { #the-types }

| النوع | ما هو |
|---|---|
| `ValidationRule` | فحص واحد على قيمة واحدة. تكتب `ruleName()` و`validate`. |
| `Failures` | دالة الاستدعاء التي تبلّغ بها القاعدة عن فشل. |
| `FieldAwareRule` | قاعدة تقرأ حقولًا أخرى عبر عرض تأخذه مع كل استدعاء. |
| `FieldValues` | عرض قيم الإدخال والقيم المحوَّلة الذي تقرأ منه القاعدة الواعية بالحقول. |
| `Factory` | يبني `Validator` من البيانات والقواعد. لا يغيّر نص القاعدة أبدًا. |
| `Validator` | يشغّل القواعد مرة واحدة ويعطي النتيجة. هو أيضًا `MessageProvider`. |
| `ValidationErrors` | كل أخطاء تشغيل واحد، مجمّعة حسب الحقل بترتيب الإدراج. |
| `FieldErrors` | أخطاء حقل واحد. يجد الخطأ باسم القاعدة. |
| `ValidationError` | فشل واحد: الحقل والمدخل الخام والرسالة وكائن القاعدة ومفتاح الرسالة والمعاملات ومفتاح القاعدة. |
| `DiwanContractsValidationException` | الأساس المجرّد لأخطاء التحقق. لكل رمز خطأ صنف نهائي عام (public final) خاص به في `org.aristonis.diwan.contracts.validation.exception`. يحمل `DiwanContractsValidationFailedException` أخطاء التشغيل الفاشل. |
| `UncompromisedVerifier` | الخطاف الذي تستعمله قاعدة كلمات المرور المسرَّبة لتسأل مصدرًا خارجيًا. |
| `ValidatesWhenResolved` | كائن إدخال يفحص نفسه عند إنشائه. |

‏مجموعة اختبار لمدقِّقك الخاص، `ValidatorContract`، في ملف الاختبار المستقل. انظر [اختبر مدقِّقك الخاص (Test your own validator)](#test-your-own-validator). مجموعة اختبار لمدقّق كلمات المرور المسرَّبة عندك، `UncompromisedVerifierContract`، في ملف الاختبار المستقل. انظر [اختبر مدقّقك (Test your own verifier)](#test-your-own-verifier).

## اكتب قاعدة { #write-a-rule }

‏للقاعدة اسم ودالة واحدة. `ruleName()` هو الاسم المستعمل في `FieldErrors.rule(name)`. يعيد النص نفسه في كل استدعاء ويطابق `[a-z][a-z0-9_]*`: حرف صغير أولًا ثم أحرف صغيرة أو أرقام أو شرطات سفلية. لا نقطة فيه ولا نقطتان رأسيتان. `implicit()` و[`allowsNull()`](#accept-a-null-value) و[`stopsOnFailure()`](#stop-a-field-after-a-failure) تعيد `false` ما لم تتجاوزها. الرسالة التي تبلّغ بها القاعدة جملة تامة، ويجوز أن تذكر الحقل.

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

‏في `Failures` دالتان يكتبهما المطبِّق.

- `fail(message)` تبلّغ على الحقل الذي تعمل القاعدة من أجله.
- `fail(attribute, message)` تبلّغ على حقل آخر، لقاعدة تفحص مجموعة حقول.

‏تُستعمل الرسالة كما أُعطيت. لا يغيّرها المدقِّق أبدًا. هي جملة تامة، ويجوز أن تذكر الحقل، ولا تحمل قيمة الإدخال أبدًا. ولا تكون فارغة أبدًا: الرسالة الفارغة تُرفض بـ `MESSAGE_EMPTY`، الرمز نفسه الذي تستعمله [حقيبة الرسائل](message-bag.md). يجوز للقاعدة أن تبلّغ عن أكثر من فشل في استدعاء واحد لـ `validate`.

يمكن للقاعدة أيضًا أن تمرر مفتاح رسالة ومعاملات، لتطبيق [يكتب نصه الخاص](#write-your-own-message-text):

- `fail(message, messageKey, parameters)` تبلّغ على الحقل الذي تعمل القاعدة من أجله.
- `fail(attribute, message, messageKey, parameters)` تبلّغ على حقل آخر.

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class MaxTags implements ValidationRule {
        private final int limit;

        MaxTags(int limit) {
            this.limit = limit;
        }

        @Override
        public String ruleName() {
            return "max_tags";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value instanceof java.util.List<?> tags && tags.size() > limit) {
                fail.fail(
                        "The " + attribute + " field must have at most " + limit + " tags.",
                        "shop.max_tags",
                        Map.of("max", String.valueOf(limit)));
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class MaxTags(private val limit: Int) : ValidationRule {
        override fun ruleName(): String = "max_tags"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value is List<*> && value.size > limit) {
                fail.fail(
                    "The $attribute field must have at most $limit tags.",
                    "shop.max_tags",
                    mapOf("max" to limit.toString()),
                )
            }
        }
    }
    ```

المفتاح لا يكون فارغًا أبدًا، ولا يكون المفتاح ولا المعاملات ولا أسماؤها ولا قيمها null. المفتاح الفارغ يرمي `IllegalArgumentException`، والـ null يرمي `NullPointerException`. المعاملات إعدادات القاعدة، لا القيمة المفحوصة ولا جزءًا منها. ينسخ المدقِّق الـ map عند الاستدعاء، ويحفظ ترتيبها، ويعطيها للقراءة فقط. والفشل المبلَّغ عنه بالصيغتين اللتين بلا مفتاح لا مفتاح له ولا معاملات.

للدالتين تنفيذ افتراضي يفحص الوسائط ويستدعي الدالة المقابلة بلا مفتاح، فتستمر `Failures` التي تكتب الدالتين فقط في العمل، لكنها تسقط المفتاح والمعاملات. والغلاف الذي يسلّم القاعدة `Failures` خاصة به يجب أن يعيد تعريف الدالتين اللتين تأخذان مفتاحًا ويمررهما. وينطبق الأمر نفسه على غلاف حول `ValidationError`، كغلاف يقنّع `input()`: مرّر `messageKey()` و`parameters()` و`ruleKey()`.

## المفقود و null { #missing-and-null }

‏ترى القاعدة ثلاث حالات.

- الحقل موجود وله قيمة: تأخذ القاعدة القيمة.
- الحقل موجود وقيمته `null`: تأخذ القاعدة `null`، إلا إذا كانت قاعدة في المسار [تقبل null](#accept-a-null-value).
- الحقل مفقود: لا تعمل إلا القواعد التي `implicit()` فيها `true`. تُتخطى باقي القواعد. ويستدعي المدقِّق على تلك القواعد [`validateMissing(attribute, fail)`](#tell-a-missing-field-from-a-null-value) بدل `validate`، ويستدعي `cast` بالقيمة `null` على قاعدة النوع.

‏تجاوز `implicit()` في قاعدة يجب أن تفشل عند فقدان الحقل، مثل قاعدة "required". والقاعدة الضمنية التي ليست قاعدة نوع تعمل أيضًا قبل القواعد الأخرى في مسارها، بقيمة الإدخال، وحين تفشل يُتخطى باقي المسار. انظر [ترتيب التشغيل](#run-order).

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

## ميّز الحقل المفقود من القيمة null { #tell-a-missing-field-from-a-null-value }

‏تأخذ `validate` القيمة `null` لحقل موجود وقيمته `null`. أما الحقل المفقود فيستدعي المدقِّق له `validateMissing(attribute, fail)` على القاعدة الضمنية. وتنفيذها الافتراضي يستدعي `validate(attribute, null, fail)`، فقاعدة مثل `Required` تعامل الحالتين بالطريقة نفسها. تجاوزها لتعامل كل حالة على حدة. `Present` أدناه قاعدة من عندك. تقبل `null` ولا تفشل إلا حين يكون الحقل مفقودًا:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Present implements ValidationRule {
        @Override
        public String ruleName() {
            return "present";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // The field is there, so there is nothing to check.
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            fail.fail("The " + attribute + " field must be present.");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Present : ValidationRule {
        override fun ruleName(): String = "present"

        override fun implicit(): Boolean = true

        // The field is there, so there is nothing to check.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit

        override fun validateMissing(attribute: String, fail: Failures) {
            fail.fail("The $attribute field must be present.")
        }
    }
    ```

| الإدخال | الدالة التي يستدعيها المدقِّق | نتيجة `present` |
|---|---|---|
| الحقل مفقود | `validateMissing` | تفشل |
| الحقل موجود وقيمته `null` | `validate` | تنجح |
| الحقل موجود وله قيمة | `validate` | تنجح |

- ‏لا أثر لتجاوز `validateMissing` ما لم تُعِد `implicit()` القيمة `true`.
- ‏لا تُستدعى أبدًا على قاعدة `after` ولا على [قاعدة نوع](#type-rules). وقاعدة النوع الضمنية تأخذ `cast(attribute, null, fail)` للحقل المفقود.
- [القاعدة الواعية بالحقول](#rules-that-read-other-fields) تأخذ الاستدعاءين نفسيهما مع عرض للحقول: `validateMissing(attribute, fields, fail)`.

## قواعد النوع { #type-rules }

قاعدة النوع تحوّل قيمة الإدخال إلى النوع الذي تفحصه بقية قواعد حقلها. هي `TypeRule<T>`، أي `ValidationRule` بدالة إضافية واحدة هي `cast(attribute, value, fail)`. تعيد القيمة التي تستقبلها بقية القواعد، مثل العدد 25 للنص `"25"`. يستدعي المدقِّق `cast` ولا يستدعي `validate` أبدًا على قاعدة النوع. سمِّ القاعدة بـ `ruleName()` كأي قاعدة أخرى.

- **ترتيب التشغيل.** في كل قائمة قواعد تعمل قاعدة النوع أولًا، أيًّا كان موضعها في القائمة. والقواعد الضمنية التي ليست قواعد نوع تعمل قبلها، بقيمة الإدخال. انظر [ترتيب التشغيل](#run-order).
- **تحويل فاشل.** يفشل التحويل إذا استدعت القاعدة `fail` مرة واحدة على الأقل أثناء `cast`، على أي خاصية. تُهمَل القيمة التي أعادتها حينئذ. تُتخطى بقية قواعد تلك القائمة عند ذلك المسار، ويُبلَّغ الفشل تحت `ruleName()` الخاص بقاعدة النوع. وتعمل قواعد الحقول والمسارات الأخرى كالمعتاد. وحين تكون قاعدة النوع ضمنية، يتخطى التحويل الفاشل باقي المسار في كل قائمة قواعد.
- **القيمة المحوَّلة.** تستقبل بقية قواعد القائمة غير الضمنية القيمة المحوَّلة بوصفها `value`. إعادة null دون استدعاء `fail` هي القيمة المحوَّلة: حقل يجوز أن يكون null.
- **النتيجة.** تحمل `validate()` و`validated()` القيمة المحوَّلة للمسار الذي في قائمته قاعدة نوع، وقيمة الإدخال لكل مسار آخر. مع الإدخال `{name: "jhon Duo", age: "25"}`، و`name` بقاعدة عادية و`age` بقاعدة نوع إلى `Integer`، تكون النتيجة `{name="jhon Duo", age=25}`.
- **الإدخال.** لا تتغيّر map الإدخال أبدًا. `get` في عرض الحقول وقيمة قاعدة `after` قيم إدخال. لقراءة القيمة المحوَّلة لحقل آخر، انظر [اقرأ القيم المحوَّلة](#read-cast-values).
- **قاعدة تلف قاعدة نوع.** القاعدة التي تلف قاعدة نوع، مثلًا لتغيّر رسالتها، يجب أن تنفّذ `TypeRule` بنفسها وتعيد القيمة المحوَّلة للقاعدة الملفوفة. وهي تمرّر `implicit()` و`allowsNull()` و`stopsOnFailure()`. أما [قبول null](#accept-a-null-value) أو [إيقاف الحقل](#stop-a-field-after-a-failure) فلا يحتاجان إلى غلاف.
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

## اقبل قيمة null { #accept-a-null-value }

‏تقبل القاعدة قيمة `null` حاضرة لحقلها بإعادة `true` من `allowsNull()`. يتخطى المدقِّق حينئذ بقية فحوص ذلك المسار، فيجوز ترك الحقل فارغًا مع فحصه حين تكون له قيمة. لا تشحن العقود قاعدة كهذه. `Nullable` أدناه من عندك، وهي تستعمل `ToInteger` من [قواعد النوع](#type-rules):

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Nullable implements ValidationRule {
        @Override
        public String ruleName() {
            return "nullable";
        }

        @Override
        public boolean allowsNull() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // Nothing to check: the declaration is the whole rule.
        }
    }

    static Map<String, Object> optionalAge(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("age", null);
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("age", Arrays.<ValidationRule>asList(new Nullable(), new ToInteger()));
        return factory.make(data, rules).validated(); // {age=null}
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Nullable : ValidationRule {
        override fun ruleName(): String = "nullable"

        override fun allowsNull(): Boolean = true

        // Nothing to check: the declaration is the whole rule.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit
    }

    fun optionalAge(factory: Factory): Map<String, Any?> {
        val data: Map<String, Any?> = mapOf("age" to null)
        val rules = linkedMapOf<String, List<ValidationRule>>("age" to listOf(Nullable(), ToInteger()))
        return factory.make(data, rules).validated() // {age=null}
    }
    ```

‏حين تكون قيمة الإدخال حاضرة وتساوي `null` وتسمح بها أي قاعدة في المسار:

- لا تُستدعى إلا القواعد الضمنية في المسار. ينطبق هذا على كل قائمة قواعد تصل إلى المسار، بما فيها القوائم التي أضافتها `sometimes`، أيًّا كان موضع القاعدة المعلِنة.
- قاعدة النوع غير الضمنية لا تُستدعى، وتُبقي `validated()` القيمة `null`. أما قاعدة النوع الضمنية فتُستدعى، وقيمتها المحوَّلة هي النتيجة.

‏لا تُحتسب إلا `null` الحقيقية. النص الفارغ والصفر و`false` والقائمة أو الـ map الفارغة والحقل المفقود والتحويل الذي يعيد `null` لا تُحتسب.

‏تعيد `allowsNull()` القيمة نفسها في كل استدعاء، ويقرؤها المدقِّق قبل أن تعمل أي قاعدة في المسار. ولا معنى لها في قاعدة `after`. والقاعدة التي تلف قاعدة أخرى تمرّرها.

## قواعد تقرأ حقولًا أخرى { #rules-that-read-other-fields }

‏القاعدة التي تحتاج أكثر من قيمتها تطبّق `FieldAwareRule`. يعطيها المدقِّق عرض `FieldValues` وسيطًا في الاستدعاء نفسه. تكتب `ruleName()` و`validate(attribute, value, fields, fail)`. لا تخزّن القاعدة شيئًا، فيجوز أن يخدم كائن واحد عدة مدقِّقين وخيوط. ويجوز أن تكون قاعدة `after` واعية بالحقول أيضًا.

‏يقرأ العرض نوعين من القيم:

| الدالة | ما تعطيه | هل تشغّل تحويلًا |
|---|---|---|
| `has(path)` | `true` حين يكون الحقل حاضرًا في الإدخال، حتى لو كانت قيمته `null`. | لا |
| `get(path)` | قيمة الإدخال. `null` للقيمة `null` وللحقل المفقود معًا. | لا |
| `hasCast(path)` | `false` حين يكون الحقل مفقودًا أو فشل تحويله، و`true` فيما عدا ذلك. | قد تشغّله |
| `getCast(path)` | القيمة كما تحوّلها [قاعدة النوع](#type-rules) الخاصة بالمسار. `null` لقيمة `null` وحين تكون `hasCast` تساوي `false`. | قد تشغّله |
| `ruleKey()` | مفتاح القاعدة لقائمة القواعد التي تضم القاعدة. | لا |

### اقرأ قيم الإدخال { #read-input-values }

‏`RequiredWhen` أدناه من عندك. هي على `items.*.code` ولا تطلب الرمز إلا حين يكون نوع العنصر نفسه `"book"`:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class RequiredWhen implements FieldAwareRule {
        private final String other;
        private final Object expected;

        RequiredWhen(String other, Object expected) {
            this.other = other;
            this.expected = expected;
        }

        @Override
        public String ruleName() {
            return "required_when";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (value == null && expected.equals(fields.get(other))) {
                fail.fail("The " + attribute + " is required.");
            }
        }
    }

    static Validator orderLines(Factory factory) {
        Map<String, Object> data = Collections.<String, Object>singletonMap("items", Arrays.asList(
                Collections.singletonMap("type", "book"),
                Collections.singletonMap("type", "pen")));
        Map<String, List<ValidationRule>> rules = Collections.singletonMap("items.*.code",
                Collections.<ValidationRule>singletonList(new RequiredWhen("items.*.type", "book")));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class RequiredWhen(private val other: String, private val expected: Any) : FieldAwareRule {
        override fun ruleName(): String = "required_when"

        override fun implicit(): Boolean = true

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (value == null && expected == fields[other]) {
                fail.fail("The $attribute is required.")
            }
        }
    }

    fun orderLines(factory: Factory): Validator {
        val data: Map<String, Any?> =
            mapOf("items" to listOf(mapOf("type" to "book"), mapOf("type" to "pen")))
        val rules = mapOf<String, List<ValidationRule>>(
            "items.*.code" to listOf(RequiredWhen("items.*.type", "book")),
        )
        return factory.make(data, rules)
    }
    ```

‏العنصر الأول كتاب بلا رمز، فيفشل `items.0.code`. والعنصر الثاني قلم فينجح. `RequiredWhen` ضمنية، فتعمل أيضًا للحقل المفقود: `validateMissing(attribute, fields, fail)` الافتراضية تستدعي `validate` بقيمة `null`. تجاوزها لتعامل الحقل المفقود على غير ما تعامل به `null` الحاضرة.

‏يتبع المسار هذه القواعد:

- يُكتب مثل مفتاح القاعدة، بنقاط للتداخل، ويُقرأ دائمًا من أعلى الإدخال. يُسمّى عنصر القائمة بـ `0|[1-9][0-9]*` ويُطابَق مفتاح الـ map بـ `equals`.
- تأخذ `*` عنصر الحقل الحالي. تقوم النجمة الأولى في المسار مقام العنصر الذي تقوم مقامه النجمة الأولى في مفتاح القاعدة في هذا الاستدعاء، والثانية مقام الثانية، وهكذا.
- تُملأ النجمة بمفتاح الـ map أو بموضع القائمة نفسه، فيُوجد العنصر الذي مفتاحه فيه نقطة أو فارغ أو `null` أو ليس `String`. وحيث يكون لأحد المسارين قائمة وللآخر map، يسمّي الموضع 0 والمفتاح `"0"` أحدهما الآخر.

‏قد تعيد `get` القيمة `null` أو `String` أو `Number` أو `Boolean` أو map أو قائمة أو أي كائن آخر. الـ map والقائمة للقراءة فقط في كل عمق. ويعود أي كائن آخر كما هو. افحص نوع كل قيمة تقرؤها، وبلّغ عن القيمة غير المتوقعة بوصفها فشلًا، لا استثناءً أبدًا.

### اقرأ حقلك وحقلًا مجاورًا { #read-your-own-field-and-a-sibling }

‏`ruleKey()` هو المفتاح كما كُتب، مع نجومه. `get(ruleKey())` تقرأ قيمة الإدخال للحقل الذي استُدعيت له القاعدة، و`get(ruleKey() + "_confirmation")` تقرأ الحقل الذي بجانبه. وتحت مفتاح مثل `users.*.password` يبقى الاثنان في عنصر الاستدعاء. `Confirmed` أدناه من عندك:

=== "Java"
    ```java
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    final class Confirmed implements FieldAwareRule {
        @Override
        public String ruleName() {
            return "confirmed";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            String own = fields.ruleKey();
            String confirmation = own + "_confirmation";
            if (!fields.has(confirmation)
                    || !Objects.equals(fields.get(own), fields.get(confirmation))) {
                fail.fail("The " + attribute + " confirmation does not match.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class Confirmed : FieldAwareRule {
        override fun ruleName(): String = "confirmed"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val own = fields.ruleKey()
            val confirmation = "${own}_confirmation"
            if (!fields.has(confirmation) || fields[own] != fields[confirmation]) {
                fail.fail("The $attribute confirmation does not match.")
            }
        }
    }
    ```

‏تقرأ `Confirmed` القيمتين بـ `get`، فتقارن إدخالًا بإدخال، حتى حين تكون للحقل قاعدة نوع.

- يبقى المفتاح مفتاح قائمة القاعدة نفسها حين تعمل القاعدة قبل قائمتها، كما تفعل القاعدة الضمنية.
- وللقواعد التي تضيفها `sometimes` هو اسم الخاصية المعطى هناك.
- حين ينتهي المفتاح بنجمة، مثل `tags.*`، يكون `ruleKey() + "_confirmation"` هو `tags.*_confirmation`. جزؤه الأخير ليس نجمة، فيسمّي مفتاح map بهذا النص نفسه.
- ومفتاح قاعدة `after` فارغ، فتكون `get(ruleKey())` مسارًا فارغًا وترمي.

### اقرأ القيم المحوَّلة { #read-cast-values }

‏تكون `value` القيمة المحوَّلة حين تكون في قائمة القواعد قاعدة نوع وقاعدتك غير ضمنية، وقيمة الإدخال فيما عدا ذلك. قارن الشيء بمثله:

| `value` في قاعدتك | اقرأ الحقل الآخر بـ |
|---|---|
| قيمة محوَّلة: في القائمة قاعدة نوع والقاعدة غير ضمنية. | `getCast` |
| قيمة إدخال: ليس في القائمة قاعدة نوع، أو القاعدة ضمنية. | `get` |

‏لا تعرف القاعدة أيّ الاثنتين هي `value` لديها، لأن ذلك يتوقف على القائمة التي وُضعت فيها. والقاعدة التي يجب أن تصحّ في كل قائمة تقرأ الطرفين من العرض: `getCast(ruleKey())` مع `getCast(other)`، أو `get(ruleKey())` مع `get(other)`.

‏في هذا المثال `After` قاعدة من عندك، ويجب أن يكون `end` تاريخًا بعد `start`:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class ToDate implements TypeRule<LocalDate> {
        @Override
        public String ruleName() {
            return "date";
        }

        @Override
        public LocalDate cast(String attribute, Object value, Failures fail) {
            try {
                return LocalDate.parse(String.valueOf(value));
            } catch (DateTimeParseException e) {
                fail.fail("The " + attribute + " must be a date such as 2026-01-31.");
                return null;
            }
        }
    }

    final class After implements FieldAwareRule {
        private final String other;

        After(String other) {
            this.other = other;
        }

        @Override
        public String ruleName() {
            return "after";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            Object earlier = fields.getCast(other);
            if (!(value instanceof LocalDate) || !(earlier instanceof LocalDate)
                    || !((LocalDate) value).isAfter((LocalDate) earlier)) {
                fail.fail("The " + attribute + " must be a date after the " + other + " field.");
            }
        }
    }

    static Validator booking(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("end", Arrays.<ValidationRule>asList(new ToDate(), new After("start")));
        rules.put("start", Collections.<ValidationRule>singletonList(new ToDate()));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import java.time.format.DateTimeParseException
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.TypeRule
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class ToDate : TypeRule<LocalDate> {
        override fun ruleName(): String = "date"

        override fun cast(attribute: String, value: Any?, fail: Failures): LocalDate? =
            try {
                LocalDate.parse(value.toString())
            } catch (e: DateTimeParseException) {
                fail.fail("The $attribute must be a date such as 2026-01-31.")
                null
            }
    }

    class After(private val other: String) : FieldAwareRule {
        override fun ruleName(): String = "after"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val earlier = fields.getCast(other)
            if (value !is LocalDate || earlier !is LocalDate || !value.isAfter(earlier)) {
                fail.fail("The $attribute must be a date after the $other field.")
            }
        }
    }

    fun booking(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "end" to listOf(ToDate(), After("start")),
            "start" to listOf(ToDate()),
        )
        return factory.make(data, rules)
    }
    ```

‏يأتي `end` قبل `start` في الـ map، ومع ذلك ترى المقارنة `LocalDate` الخاصة بـ `start`. وعلى `items.*.end` تقرأ `new After("items.*.start")` بداية العنصر نفسه بالطريقة ذاتها.

‏قد تشغّل `getCast` تحويلًا، فترمي حينئذ ما رماه التحويل. وكذلك `hasCast`. والرمي من تحويل جرى بهذه الطريقة ينهي التشغيل بذلك الكائن نفسه، حتى حين تلتقطه القاعدة الطالبة.

‏تجيب `has` و`hasCast` عن سؤالين مختلفين. `has` بقيمة `true` مع `hasCast` بقيمة `false` تعني أن التحويل فشل. وكلاهما `false` تعني أن الحقل مفقود.

- **يُحوَّل مرة واحدة.** يُحوَّل الحقل عند أول طلب له أو عند دوره، أيّهما أسبق. تحوّل كل قائمة قواعد المسار مرة واحدة على الأكثر في التشغيل، وتُحفظ القيمة المحوَّلة `null`. ويُحوَّل الحقل عند الطلب حتى حين تُتخطى قواعده هو.
- **أي قيمة.** المسار الذي له قاعدة نوع يعطي القيمة المحوَّلة. والمسار الذي ليست له قاعدة نوع خاصة به يعطي قيمة الإدخال، حتى حين تكون للمسارات تحته قواعد نوع. وحين تصل إلى المسار عدة قوائم قواعد فيها قاعدة نوع، تحسم آخر قائمة بترتيب التشغيل تُستدعى قاعدة نوعها لهذه القيمة، بما فيها القوائم التي أضافتها `sometimes`.
- **مسار الإدخال.** يُبحث عن المسار في الإدخال، لا داخل القيمة المحوَّلة لأب أبدًا.
- **null المسموح بها.** قيمة `null` الحاضرة التي [تقبلها](#accept-a-null-value) قاعدة لا تحوّلها قاعدة نوع غير ضمنية. أما قاعدة النوع الضمنية فتُستدعى، ويعطي العرض قيمتها.
- **للقراءة فقط.** كل map وقائمة تعيدها `getCast` نسخة غير قابلة للتعديل، فلا يظهر فيها أي تغيير لاحق على الكائن الذي أعاده التحويل. وأي كائن آخر يعود كما هو.
- **الأخطاء.** حالات فشل التحويل الذي جرى عند الطلب تُحتجز ويُبلَّغ بها تحت قاعدة النوع عند دور الحقل نفسه. وتُسقَط حين لا يأتي ذلك الدور، لأن التشغيل توقف قبله أو لأن المسار تُخطِّي.

‏لا تأخذ قاعدة النوع العرض أبدًا، حتى حين تطبّق `FieldAwareRule` أيضًا. يستدعي المدقِّق `cast` فيها فقط، فلا يستطيع تحويلٌ أن يطلب تحويلًا آخر.

### اقرأ الحقول في قاعدة after { #read-the-fields-in-an-after-rule }

‏ليس لقاعدة `after` الواعية بالحقول حقل خاص بها. `ruleKey()` فيها فارغ، ومساراتها أسماء عادية بلا نجمة، وتبلّغ بـ `fail(attribute, message)`. ويقرأ عرضها قيم الإدخال والقيم المحوَّلة كأي عرض آخر. `DateOrder` أدناه من عندك وتستعمل `ToDate` المذكورة أعلاه:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class DateOrder implements FieldAwareRule {
        @Override
        public String ruleName() {
            return "date_order";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (!fields.hasCast("start") || !fields.hasCast("end")) {
                return; // A missing field or a failed cast: there is nothing to compare.
            }
            Object start = fields.getCast("start");
            Object end = fields.getCast("end");
            if (!(start instanceof LocalDate) || !(end instanceof LocalDate)
                    || !((LocalDate) end).isAfter((LocalDate) start)) {
                fail.fail("end", "The end must be a date after the start field.");
            }
        }
    }

    static Validator period(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("start", Collections.<ValidationRule>singletonList(new ToDate()));
        rules.put("end", Collections.<ValidationRule>singletonList(new ToDate()));
        return factory.make(data, rules).after(new DateOrder());
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class DateOrder : FieldAwareRule {
        override fun ruleName(): String = "date_order"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (!fields.hasCast("start") || !fields.hasCast("end")) {
                return // A missing field or a failed cast: there is nothing to compare.
            }
            val start = fields.getCast("start")
            val end = fields.getCast("end")
            if (start !is LocalDate || end !is LocalDate || !end.isAfter(start)) {
                fail.fail("end", "The end must be a date after the start field.")
            }
        }
    }

    fun period(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "start" to listOf(ToDate()),
            "end" to listOf(ToDate()),
        )
        return factory.make(data, rules).after(DateOrder())
    }
    ```

### الأخطاء في المسار { #mistakes-in-a-path }

‏هذه أخطاء في الشيفرة، وترمي. والرمي ينهي التشغيل، كما في [أي قاعدة](#run-once). تتصرف دوال المسار الأربع كلها بالطريقة نفسها، وترفض كل منها المسار قبل قراءة الإدخال أو تشغيل تحويل. ولا يُقرأ المسار الخاطئ حقلًا مفقودًا أبدًا.

| الخطأ | ما يُرمى |
|---|---|
| مسار `null` | `NullPointerException` |
| مسار فارغ، أو مسار فيه مقطع فارغ | `IllegalArgumentException` |
| مسار فيه نجوم أكثر من مفتاح القاعدة | `DiwanContractsValidationRuleMisplacedException`، الرمز `VALIDATION_RULE_MISPLACED` |
| أي نجمة في مسار تطلبه قاعدة `after` | `DiwanContractsValidationRuleMisplacedException`، الرمز `VALIDATION_RULE_MISPLACED` |
| استدعاء `validate(attribute, value, fail)` أو `validateMissing(attribute, fail)` على قاعدة واعية بالحقول | `UnsupportedOperationException` |

‏لا تبنِ مسارًا أبدًا من قيمة إدخال أو من مفتاح map في الإدخال: فالنقطة أو `*` أو الجزء الفارغ فيه يغيّر الحقل الذي يسمّيه المسار، أو يجعل الاستدعاء يرمي. اقرأ الـ map أو القائمة بـ `get` وابحث داخلها بدلًا من ذلك. ولا يقتبس `IllegalArgumentException` المسار. ويذكر `DiwanContractsValidationRuleMisplacedException` اسم القاعدة فقط. ويرمي الاستدعاءان اللذان بلا عرض حتى لا يُحسب فحص لم يتمكن من العمل نجاحًا أبدًا. لا تتجاوزهما.

‏العرض صالح أثناء الاستدعاء الذي أُعطي له فقط. لا تحتفظ به. وهو غير آمن للخيوط.

### لفّ قاعدة واعية بالحقول { #wrap-a-field-aware-rule }

‏القاعدة التي تلف قاعدة واعية بالحقول تطبّق `FieldAwareRule` أيضًا. تمرّر العرض في `validate` و`validateMissing` معًا، وتمرّر `ruleName()` و`implicit()` و`allowsNull()` و`stopsOnFailure()`.

‏في Kotlin لا تكتب الغلاف بـ `by`: لا يمرّر Kotlin الدوال الافتراضية لواجهة Java، فتصير `implicit()` بقيمة `false` وقد لا تعمل القاعدة أبدًا. مرّر كل دالة بنفسك.

## ابنِ مدقِّقًا وشغّله { #build-and-run-a-validator }

‏`Factory.make(data, rules)` تبني مدقِّقًا. `rules` تربط كل حقل بقائمة قواعده. استعمل map تحفظ ترتيب الإدراج مثل `LinkedHashMap`، لأن القواعد والأخطاء تحفظ هذا الترتيب.

‏يجوز أن يحوي مفتاح القاعدة `*` كجزء مسار كامل. يمثّل كل عنصر موجود في القائمة أو كل قيمة في map عند ذلك الموضع. تأخذ القاعدة حينئذ المسار الفعلي، مثل `tags.1`. إذا لم يكن هناك عناصر لا يعمل شيء. وتعمل قائمة مفتاح كهذا مسارًا بعد مسار: تُنهي مسارًا فعليًا واحدًا، تحويله ثم قواعده، قبل أن تبدأ التالي.

‏فهرس القائمة في مفتاح القاعدة هو `0|[1-9][0-9]*`. `tags.01` و`tags.+1` لا تسمّيان أي عنصر في قائمة. هذا ينطبق فقط حين يشير الجزء إلى قائمة. وحين يشير إلى map يُطابَق الجزء مع مفاتيحها بـ `equals`، فيُوجد مفتاح مثل `01`.

‏يجوز للتنفيذ أن يرفض قاعدة يعلم أنها لا يمكن أن تعمل حيث وُضعت: ترمي `make` و`sometimes` حينئذ `DiwanContractsValidationRuleMisplacedException` لقاعدة تطلب نجومًا أكثر مما في مفتاحها، وترميه `after` لقاعدة لا تعمل إلا على حقل. راجع [مرجع رموز الأخطاء](reference/error-codes.md).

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

## ترتيب التشغيل { #run-order }

‏تعمل قوائم القواعد بترتيب الـ map، وتعمل القوائم التي أضافتها `sometimes` بعدها. تُنهي القائمة مسارًا واحدًا، تحويله ثم قواعده، قبل أن تبدأ التالي. وقواعد المسار هي قواعد كل قائمة قواعد تصل إليه.

‏عند كل مسار يعمل المدقِّق بهذا الترتيب:

1. عند أول وصول إلى المسار، تعمل القواعد الضمنية التي ليست قواعد نوع، من كل قائمة تصل إلى المسار، بقيمة الإدخال. أول قاعدة تفشل منها تنهي المسار: تُتخطى القواعد الأخرى هناك، الضمنية منها وقواعد النوع، في كل قائمة.
2. حين تكون قيمة الإدخال حاضرة وتساوي `null` و[تسمح بها](#accept-a-null-value) قاعدة في المسار، لا تُستدعى بعد ذلك إلا قاعدة نوع ضمنية.
3. في كل قائمة تعمل [قاعدة النوع](#type-rules) أولًا، أيًّا كان موضعها. ثم تتبعها قواعد القائمة الأخرى غير الضمنية بترتيب القائمة، بالقيمة المحوَّلة.

## شغّل مرة واحدة { #run-once }

‏أول استدعاء لـ `fails()` أو `errors()` أو `failed()` أو `validated()` أو `validate()` أو `getMessageBag()` يشغّل القواعد مرة واحدة. الاستدعاءات اللاحقة تعيد النتيجة نفسها ولا تشغّل شيئًا.

‏تعمل كل قواعد الحقل افتراضيًا، فالقاعدة التي تفشل لا تتخطى القواعد التي بعدها. لا يتخطى الفشلُ قواعدَ إلا في هذه الحالات:

- التحويل الفاشل لـ[قاعدة نوع](#type-rules) يتخطى بقية قواعد قائمتها عند ذلك المسار.
- القاعدة الضمنية الفاشلة تتخطى باقي مسارها.
- قاعدة في المسار [توقف الحقل](#stop-a-field-after-a-failure).
- المدقِّق [يوقف التشغيل كله](#stop-the-whole-run).

‏`sometimes(...)` تضيف قواعد لحقول حين يتحقق شرط على البيانات. `after(rule)` تضيف `ValidationRule` يعمل مرة واحدة بعد كل قواعد الحقول. وكلتاهما، ومعهما `stopOnFirstFailure()`، يجب أن تسبق أول استدعاء للنتيجة. إذا استُدعيت بعد بدء التشغيل، أثناءه أو بعده، ترمي `DiwanContractsValidationAlreadyRunException` برمز `VALIDATION_ALREADY_RUN`.

‏تُستدعى قاعدة `after` بالخاصية `""` وبـ map الإدخال للقراءة فقط قيمةً لها. تبلّغ بـ `fail(attribute, message)`، أما `fail(message)` فتسجّل تحت `""`. تحمل أخطاؤها `ruleName()` الخاص بها. ويجوز أن تطبّق أيضًا `FieldAwareRule`، انظر [اقرأ الحقول في قاعدة after](#read-the-fields-in-an-after-rule). ولا تُقرأ `allowsNull()` و`stopsOnFailure()` الخاصتان بها.

‏القاعدة التي ترمي استثناءً أو `Error` تنهي التشغيل. يعيد أول استدعاء للنتيجة رمي ذلك الكائن نفسه، ويرمي كل استدعاء لاحق للنتيجة الكائن نفسه مرة أخرى دون تشغيل شيء. أما `VirtualMachineError` (`StackOverflowError` و`OutOfMemoryError` و`InternalError`) فهو الاستثناء: يمرّ عبر التشغيل دون أن يُخزَّن، ويجب ألا يُستعمل المدقِّق بعده: كل استدعاء لاحق للنتيجة يرمي `VALIDATION_RUN_IN_PROGRESS`، فلا يُقرأ تشغيل معطوب على أنه نجاح. للمحاولة من جديد ابنِ مدقِّقًا جديدًا. وقاعدة النوع التي ترمي أثناء [تحويلها عند الطلب](#read-cast-values) تنهي التشغيل بالطريقة نفسها، حتى حين تلتقط القاعدةُ الطالبة ما رُمي. ولمعالجة حالة واحدة دون إنهاء التشغيل، لفّ القاعدة: انظر [تعامل مع قاعدة ترمي](#handle-a-throwing-rule). واستدعاء نتيجة من داخل قاعدة والتشغيل جارٍ يرمي `DiwanContractsValidationRunInProgressException` برمز `VALIDATION_RUN_IN_PROGRESS`. وإذا رمى شرط `sometimes` استثناءً، يخرج الاستثناء من `sometimes(...)` ولا يُخزَّن شيء ويبقى المدقِّق صالحًا للاستعمال.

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

## أوقف الحقل بعد فشل { #stop-a-field-after-a-failure }

‏افتراضيًا لا تتخطى القاعدة الفاشلة القواعد التي بعدها. القاعدة التي تعيد `true` من `stopsOnFailure()` تغيّر ذلك في مسارها: أول فشل هناك يتخطى القواعد الباقية. لا تشحن العقود قاعدة كهذه. `Bail` أدناه من عندك:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class Bail implements ValidationRule {
        @Override
        public String ruleName() {
            return "bail";
        }

        @Override
        public boolean stopsOnFailure() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // Nothing to check: the declaration is the whole rule.
        }
    }

    static Validator signUp(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("password", Arrays.<ValidationRule>asList(
                new Bail(), new MaxLength(64), new Confirmed()));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class Bail : ValidationRule {
        override fun ruleName(): String = "bail"

        override fun stopsOnFailure(): Boolean = true

        // Nothing to check: the declaration is the whole rule.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit
    }

    fun signUp(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "password" to listOf(Bail(), MaxLength(64), Confirmed()),
        )
        return factory.make(data, rules)
    }
    ```

‏إذا كانت كلمة المرور أطول من 64 حرفًا، لا تعمل `Confirmed`.

- يُحتسب الفشل من أي قاعدة تعمل عند المسار، أيًّا كانت الخاصية التي تبلّغ تحتها. ويُحتسب التحويل الفاشل أيضًا.
- يشمل كل قائمة قواعد تصل إلى المسار، بما فيها القوائم التي أضافتها `sometimes`، أيًّا كان موضع القاعدة المعلِنة.
- الفشل الذي تبلّغ به تحت هذا المسار قاعدةٌ تعمل في مسار آخر لا يُحتسب. وتعمل المسارات الأخرى كالمعتاد.

‏تعيد `stopsOnFailure()` القيمة نفسها في كل استدعاء، ويقرؤها المدقِّق قبل أن تعمل أي قاعدة في المسار. ولا معنى لها في قاعدة `after`. والقاعدة التي تلف قاعدة أخرى تمرّرها.

## أوقف التشغيل كله { #stop-the-whole-run }

‏`stopOnFirstFailure()` على المدقِّق تنهي التشغيل عند أول فشل فيه. ومن دونها تعمل كل قوائم القواعد. مثال:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.ValidationErrors;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    static ValidationErrors firstFailure(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "A very long name");
        data.put("city", "A very long city");
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Collections.<ValidationRule>singletonList(new MaxLength(5)));
        rules.put("city", Collections.<ValidationRule>singletonList(new MaxLength(5)));
        return factory.make(data, rules).stopOnFirstFailure().errors();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.ValidationErrors
    import org.aristonis.diwan.contracts.validation.ValidationRule

    fun firstFailure(factory: Factory): ValidationErrors {
        val data: Map<String, Any?> = mapOf("name" to "A very long name", "city" to "A very long city")
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "name" to listOf(MaxLength(5)),
            "city" to listOf(MaxLength(5)),
        )
        return factory.make(data, rules).stopOnFirstFailure().errors()
    }
    ```

‏القيمتان أطول من الحد، لكن الأخطاء تحمل فشل `name` وحده، ولا يُفحص `city`.

‏قائمة القواعد الجارية تُنهي مسارها الحالي أولًا، فقد يبلّغ ذلك المسار عن أكثر من فشل. بعد ذلك لا يعمل أي مسار آخر ولا قائمة قواعد ولا قاعدة `after`، ولا يُبلَّغ عن إخفاقاتها. والفشل الذي تسجّله قاعدة `after` يوقف أيضًا قواعد `after` التي تليها. استدعاء `stopOnFirstFailure()` مرة ثانية لا يغيّر شيئًا. استدعِها قبل أول استدعاء للنتيجة. وبعد بدء التشغيل ترمي `DiwanContractsValidationAlreadyRunException` برمز `VALIDATION_ALREADY_RUN`.

## تعامل مع قاعدة ترمي { #handle-a-throwing-rule }

‏القاعدة التي ترمي تنهي التشغيل للمدقِّق كله. لإبقاء التشغيل جاريًا، لفّ القاعدة بقاعدة من عندك. يلتقط الغلاف الـ`Throwable` ويقرّر ماذا يفعل به:

- يُعاد رمي `VirtualMachineError`. العملية ليست في حال تسمح لها بالمتابعة.
- يُعاد رمي `DiwanContractsValidationRunInProgressException`. فهو يبلّغ عن سوء استعمال للمدقِّق، لا عن عطل في القاعدة.
- عند `InterruptedException` يعيد الغلاف رفع علم المقاطعة.
- كل `Throwable` آخر يُسجَّل عبر مسجِّل (logger) التطبيق نفسه: صنفه ومكدّسه، ولا يُسجَّل أبدًا قيمة الإدخال. ثم يسجّل الغلاف فشلًا للحقل عبر `Failures.fail`، فيُبلَّغ عن الحقل بأنه غير صالح وتعمل بقية الحقول.

‏الرمي لا يُعامَل أبدًا كنجاح.

‏يجب أن يمرّر الغلاف `implicit()` و`allowsNull()` و`stopsOnFailure()` و`validateMissing`. من دون الثلاثة الأولى يفقد المدقِّق تلك الإعلانات. ومن دون `validateMissing` يصل الحقل المفقود إلى `validate` الداخلية بقيمة `null`، فتقبل قاعدة [`present`](#tell-a-missing-field-from-a-null-value) الملفوفة حقلًا مفقودًا. الغلاف أدناه يلف قاعدة عادية. أما غلاف `TypeRule` أو `FieldAwareRule` فيجب أن يطبّق الواجهة نفسها ويمرّر الاستدعاءات.

‏لا يستطيع الغلاف إبقاء التشغيل جاريًا بعد رمي من تحويل جرى عند الطلب. حين تستدعي القاعدة الداخلية `getCast` أو `hasCast` ويرمي ذلك التحويل، ينتهي التشغيل مع ذلك بالكائن الذي رماه التحويل، ولو التقطه الغلاف.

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
        public boolean allowsNull() {
            return inner.allowsNull();
        }

        @Override
        public boolean stopsOnFailure() {
            return inner.stopsOnFailure();
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            guard(attribute, fail, () -> inner.validate(attribute, value, fail));
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            guard(attribute, fail, () -> inner.validateMissing(attribute, fail));
        }

        private void guard(String attribute, Failures fail, Runnable call) {
            try {
                call.run();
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

        override fun allowsNull(): Boolean = inner.allowsNull()

        override fun stopsOnFailure(): Boolean = inner.stopsOnFailure()

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            guard(attribute, fail) { inner.validate(attribute, value, fail) }
        }

        override fun validateMissing(attribute: String, fail: Failures) {
            guard(attribute, fail) { inner.validateMissing(attribute, fail) }
        }

        private fun guard(attribute: String, fail: Failures, call: () -> Unit) {
            try {
                call()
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

‏`ValidationError` فيه `field()` و`input()` و`message()` و`rule()` و`messageKey()` و`parameters()` و`ruleKey()`. تكون `messageKey()` فارغة وتكون `parameters()` map فارغة حين لا تعطي القاعدة شيئًا. و`ruleKey()` مفتاح القاعدة كما كُتب، مثل `tags.*`، حين يكون الفشل تحت المسار الذي استُدعيت القاعدة من أجله بالضبط، وإلا فهو الحقل المبلَّغ عنه، حتى لابن ذلك المسار، وفي قاعدة `after` يكون دائمًا الحقل المبلَّغ عنه. `input()` هي القيمة الخام التي فشلت، و`null` إذا كان الحقل مفقودًا. إخفاء القيمة الحساسة قبل عرضها أو تسجيلها مهمة التطبيق. لا تسجّل `errors()` ولا تسلسلها كما هي، لأن `input()` تعيد القيمة الخام دائمًا. ومسارات الحقول لا تُنظَّف أيضًا. قد يحمل المسار نص مستخدم، مثل سطر جديد أو محارف تحكم أو وسوم markup. هرّبه (escape) قبل أن تسجّله، وشفّره (encode) بصيغة المخرج، مثل HTML أو JSON، قبل أن ترسله.

‏`validated()` تعيد مفاتيح الإدخال الحاضرة التي لها قاعدة خاصة بها فقط، مع الـ maps الأم اللازمة لحملها. المفتاح الأم الذي له قاعدة ولا قاعدة تحته يعود بقيمته كاملة، لأن تلك القيمة هي ما فحصته القاعدة. وحين يكون للأم وللمفاتيح تحتها قواعد، يعود المفاتيح التي لها قواعد تحتها فقط. وحين تكون قيمة الإدخال عند هذه الأم map أو قائمة، لا تظهر في النتيجة القيمة المحوَّلة من type rule على الأم، أما المفتاح الذي له قاعدة تحتها فيبقى بقيمته المحوَّلة. المفتاح الحاضر الذي قيمته null يبقى بالقيمة null. وتأتي المفاتيح بترتيب القواعد. النتيجة نسخة متداخلة غير قابلة للتعديل تحفظ شكل الإدخال: الـ map تبقى map، وعناصر القائمة المحفوظة تبقى List بترتيب الإدخال، مرقَّمة من 0.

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

## اكتب نص رسائلك { #write-your-own-message-text }

التطبيق هو صاحب النص الذي يقرؤه مستخدمه. لا يصوغ المدقِّق النص ولا يترجمه، ولا يحمل العقد `Locale`. يعطي الخطأ `messageKey()` و`parameters()` و`ruleKey()` و`message()`، وهي جملة إنجليزية تامة قد تذكر الحقل ولا تحمل قيمة الإدخال أبدًا. هذه الجملة هي البديل الاحتياطي.

ابحث عن قالبك بمفتاح الرسالة، واملأ مواضعه `{name}` من المعاملات:

=== "Java"
    ```java
    import java.util.Map;
    import java.util.regex.Matcher;
    import java.util.regex.Pattern;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    static final Pattern PLACEHOLDER = Pattern.compile("\\{(\\w+)\\}");

    static String text(ValidationError error, Map<String, String> templates) {
        String template = templates.get(error.messageKey().orElse(""));
        if (template == null) {
            return error.message();
        }
        Matcher matcher = PLACEHOLDER.matcher(template);
        StringBuffer text = new StringBuffer();
        while (matcher.find()) {
            String value = error.parameters().getOrDefault(matcher.group(1), matcher.group());
            matcher.appendReplacement(text, Matcher.quoteReplacement(value));
        }
        return matcher.appendTail(text).toString();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationError

    val placeholder = Regex("\\{(\\w+)\\}")

    fun text(error: ValidationError, templates: Map<String, String>): String {
        val template = templates[error.messageKey().orElse("")] ?: return error.message()
        return placeholder.replace(template) { match ->
            error.parameters()[match.groupValues[1]] ?: match.value
        }
    }
    ```

يمكن أن تأتي القوالب من أي مصدر في منصتك، مثل resource bundle أو string resources أو قاعدة بيانات. اقرأ القالب الخام واملأه بنفسك:

=== "Java"
    ```java
    Map<String, String> templates = Map.of(
            "shop.max_tags", "Don't add more than {max} tags.");

    for (ValidationError error : validator.errors().all()) {
        String line = text(error, templates);
    }
    ```
=== "Kotlin"
    ```kotlin
    val templates = mapOf(
        "shop.max_tags" to "Don't add more than {max} tags.",
    )

    for (error in validator.errors().all()) {
        val line = text(error, templates)
    }
    ```

املأ كل المواضع في مرور واحد. فـ `MessageFormat` يقرأ الفاصلة العليا (apostrophe) علامة اقتباس، فيحذفها ويترك `{0}` بعدها دون قيمة. وسلسلة من استدعاءات `replace` قد تستبدل نصًا أدخله استدعاء سابق قبل قليل.

تختار كل قاعدة مفتاحها، فالمكتبة التي تقدّم القواعد هي التي تسرد مفاتيحها. وقواعدك تعطي مفاتيحها كما في [دالة Failures](#the-failures-callback). والفشل بلا مفتاح، أو الذي لا قالب عندك لمفتاحه، يحتفظ بجملته. ولتسمية الحقل ابحث عن تسميته بـ `ruleKey()`: قيمته `tags.*` حين يفشل `tags.1`، فتكفي تسمية واحدة لكل العناصر. والقاعدة على `items.*.start` التي تبلّغ على `items.2.end` تعطي مفتاح القاعدة `items.2.end`، لا `items.*.end`. ولأجل التسمية، استبدل أجزاء الفهرس بنفسك.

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

تحتوي المجموعة على 127 فحصًا. لكل اسم الشكل `validator.<group>.<rule>`.

| المجموعة | ما تفحصه |
|---|---|
| `validator.run.*` | التشغيل يستدعي كل قاعدة مرة واحدة، أيًّا كانت دالة النتيجة الأولى، والاستدعاءات اللاحقة تعطي النتيجة نفسها |
| `validator.throwing.*` | القاعدة التي ترمي تجعل كل استدعاء لاحق يرمي الكائن نفسه، ولا تعمل القاعدة مرة أخرى |
| `validator.progress.*` | دالة نتيجة تُستدعى من داخل قاعدة تُرفض بخطأ استعمال، ويبقى المدقِّق صالحًا للاستعمال |
| `validator.sometimes.*` | القواعد الشرطية تعمل بترتيب الاستدعاء، وتنسخ مدخلها عند الاستدعاء، وتُرفض بعد التشغيل |
| `validator.after.*` | قواعد after تعمل مرة واحدة، بعد قواعد الحقول، بسمة فارغة ومدخل للقراءة فقط |
| `validator.report.*` | القاعدة الناجحة لا تترك خطأ، وكل فشل يذهب إلى حقله المسمّى، ويصل مفتاح رسالته ومعاملاته ومفتاح القاعدة، بالترتيب وللقراءة فقط |
| `validator.errors.*` | تُوجد الأخطاء بالحقل واسم القاعدة، وتُعدّ لكل خطأ، والمدخل المفقود هو null |
| `validator.input.*` | القواعد الضمنية تعمل مع المدخل المفقود عبر `validateMissing` وتأخذ القاعدة الواعية بالحقول عرضها هناك، وقيمة null الحاضرة تذهب إلى `validate`، والقيم الحاضرة الزائفة تصل إلى كل قاعدة |
| `validator.make.*` | `make` ينسخ البيانات والقواعد، فلا تصل تغييرات المستدعي اللاحقة إلى المدقِّق |
| `validator.wildcard.*` | النجمة تتوسع إلى مسار لكل عنصر، ويُنهى المسار قبل أن يبدأ التالي، وتُعالج العناصر الفارغة وغير الحاويات |
| `validator.path.*` | فهارس القوائم أرقام عادية فقط |
| `validator.messages.*` | تُحفظ الرسائل كما أُعطيت، وحقيبة الرسائل تعكس الأخطاء |
| `validator.validated.*` | البيانات المتحقَّق منها تحتفظ بالمفاتيح المفحوصة فقط، بشكل المدخل |
| `validator.type.*` | قاعدة النوع تعمل أولًا، والتحويل الفاشل يتخطى بقية قواعد قائمتها، وبقية القواعد والبيانات المتحقَّق منها تحصل على القيمة المحوَّلة، والإدخال لا يتغيّر، وقاعدة نوع ثانية في قائمة واحدة مرفوضة، وحقل غائب من الإدخال يبقى خارج النتيجة، وتحويل آخر قائمة يغلب على مسار مشترك |
| `validator.allowsNull.*` | قيمة null الحاضرة التي تسمح بها قاعدة لا تصل إلا إلى القواعد الضمنية، في كل قائمة عند المسار، والقيم الأخرى تصل إلى كل قاعدة |
| `validator.stopsOnFailure.*` | الفشل في مسار يعلن ذلك يتخطى باقي ذلك المسار، ولا يتخطى مسارًا آخر |
| `validator.implicit.*` | القواعد الضمنية تعمل أولًا عند المسار بقيمة الإدخال، والفاشلة منها تتخطى باقي المسار |
| `validator.stopOnFirstFailure.*` | التشغيل يتوقف بعد مسار أول فشل، بما فيها قواعد after، ويُرفض الخيار بعد بدء التشغيل |
| `validator.casts.*` | القاعدة الواعية بالحقول تقرأ القيمة المحوَّلة لحقل آخر، وكل حقل يُحوَّل مرة واحدة، والقيم المفقودة والفاشلة وnull تبقى متمايزة، ولا تأخذ قاعدة النوع العرض أبدًا |
| `validator.fields.*` | القاعدة الواعية بالحقول تأخذ العرض مع استدعاءاتها، وتُسجَّل إخفاقاتها، وتأخذ القيمة المحوَّلة بجانب قاعدة النوع، وقيم الإدخال والقيم المحوَّلة تُقرأ منفصلة وللقراءة فقط، وتتميّز قيمة null الحاضرة من الحقل المفقود، والنجمة تسمّي العنصر بحسب مفتاح القائمة التي تضم القاعدة، وقاعدة `after` تقرأ أسماء عادية، والمسار الخاطئ يرمي، والقاعدة التي هي أيضًا قاعدة نوع لا يُستدعى فيها إلا التحويل |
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

‏يُبنى المدقِّق لتشغيل واحد على خيط واحد. ابنِ مدقِّقًا جديدًا لكل إدخال. لا تحتفظ القاعدة بحالة من استدعاء إلى التالي، فيجوز أن يخدم كائن قاعدة واحد عدة مدقِّقين وخيوط. وتأخذ `FieldAwareRule` عرضها مع كل استدعاء، فليس عندها ما تخزّنه.

## الأخطاء والرموز { #errors-and-codes }

‏`DiwanContractsValidationException` صنف مجرّد يمتد من `DiwanContractsException` (وهو `DiwanException`). لكل رمز صنف نهائي عام خاص به في `org.aristonis.diwan.contracts.validation.exception` (صنف `MESSAGE_EMPTY` في `org.aristonis.diwan.contracts.support.exception`)، والتقاط الأساس يغطي كل أصناف التحقق. الرموز من `DiwanContractsErrorCode`.

| الرمز | الصنف | النوع | متى |
|---|---|---|---|
| `VALIDATION_FAILED` | `DiwanContractsValidationFailedException` | `DATA` | وجدت `validate()` أو `validated()` أو `validateResolved()` قاعدة فاشلة. |
| `VALIDATION_ALREADY_RUN` | `DiwanContractsValidationAlreadyRunException` | `USAGE` | استُدعيت `sometimes` أو `after` أو `stopOnFirstFailure` بعد بدء التشغيل. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `DiwanContractsValidationVerifierUnavailableException` | `TRANSIENT` | تعذّر على الفاحص الوصول إلى مصدره. |
| `MESSAGE_EMPTY` | `DiwanContractsMessageEmptyException` | `USAGE` | أبلغت قاعدة برسالة فارغة. |
| `VALIDATION_RUN_IN_PROGRESS` | `DiwanContractsValidationRunInProgressException` | `USAGE` | استُدعيت دالة نتيجة من داخل قاعدة والتشغيل جارٍ، أو بعد أن أنهى `VirtualMachineError` التشغيل. |
| `VALIDATION_TYPE_RULE_DUPLICATE` | `DiwanContractsValidationTypeRuleDuplicateException` | `USAGE` | قائمة قواعد مرّت إلى `make` أو `sometimes` فيها قاعدتا نوع أو أكثر. |
| `VALIDATION_RULE_MISPLACED` | `DiwanContractsValidationRuleMisplacedException` | `USAGE` | طلبت قاعدة مسارًا فيه نجوم أكثر من مفتاحها، أو أُعطيت `after` قاعدة لا تعمل إلا على حقل، أو كان مفتاح قاعدة تبني اسم حقل من مفتاحها ينتهي بنجمة. |

‏انظر [مرجع رموز الأخطاء](reference/error-codes.md) لمفاتيح السياق وما يجب فعله.
