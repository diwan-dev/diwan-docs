# البدء

تأخذ هذه الصفحة map من المدخلات إلى بيانات مفحوصة: اكتب قاعدة، وأعط قواعد كل حقل، وأنشئ مدققًا (validator)، واقرأ النتيجة. تستعمل قاعدة `required` الجاهزة، و[قاعدتي نوع](guides/type-rules.md) جاهزتين، وقاعدة واحدة من كتابتك. لأسطر التثبيت راجع [Diwan Validation](index.md#install).

## اكتب قاعدة { #write-a-rule }

تفحص قواعد النوع الجاهزة نوع القيمة، وتتخطى الحقل المفقود. ولتطلب حقلًا أو قيمة، عند Diwan [قواعد وجود](guides/presence-rules.md) جاهزة، مثل `Rules.required()`. ولفحص قيمة عندها قواعد [الحجم](guides/size-rules.md) و[المجموعات](guides/set-rules.md) و[النص](guides/text-rules.md) و[التاريخ](guides/date-rules.md) و[الصيغ](guides/format-rules.md). ولفحص لا تقوم به أي قاعدة جاهزة تكتب قاعدة: صنفًا يطبّق `ValidationRule`. تبلّغ عن الفشل عبر `fail`؛ والاستدعاء الذي لا يستدعي `fail` أبدًا يعني أن القيمة نجحت. و`ruleName()` هو الاسم الذي تبحث به لاحقًا عن الأخطاء.

تُفشل هذه القاعدة النص `"admin"` وتُنجح كل ما عداه. وهي ليست ضمنية، فلا تعمل للحقل المفقود؛ راجع [القواعد الضمنية](guides/rules.md#implicit):

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class NotReserved implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if ("admin".equals(value)) {
                fail.fail("The " + attribute + " field is a reserved name.");
            }
        }

        @Override
        public String ruleName() {
            return "not_reserved";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class NotReserved : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value == "admin") {
                fail.fail("The $attribute field is a reserved name.")
            }
        }

        override fun ruleName(): String = "not_reserved"
    }
    ```

تشرح [القواعد](guides/rules.md) كل دالة في القاعدة.

## أنشئ مدققًا { #make-a-validator }

أعط الإدخال في map، والقواعد في map من اسم الحقل إلى قائمة قواعد. تعمل قوائم القواعد بترتيب map القواعد، فاستعمل map تحفظ ترتيب الإدراج، مثل `LinkedHashMap`. تطلب `Rules.required()` قيمة. وتفحص `Rules.string()` أن الاسم نص، وترفض `NotReserved` الاسم `admin`. وتفحص `Rules.integer()` أن العمر عدد صحيح وتحوّله إلى `Long`:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = new LinkedHashMap<>();
    input.put("name", "Ali");
    input.put("age", "30");
    input.put("role", "admin");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", Arrays.asList(Rules.required(), Rules.string(), new NotReserved()));
    rules.put("age", Arrays.asList(Rules.required(), Rules.integer()));

    Validator validator = new ValidatorFactory().make(input, rules);
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf<String, Any?>(
        "name" to "Ali",
        "age" to "30",
        "role" to "admin",
    )

    val rules = mapOf(
        "name" to listOf(Rules.required(), Rules.string(), NotReserved()),
        "age" to listOf(Rules.required(), Rules.integer()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    ```

لا تشغّل `make` أي قاعدة. وهي تأخذ نسختها الخاصة من الـ maps والقوائم، فلا يصل إلى المدقق أي تغيير لاحق على `input` أو `rules`.

## اقرأ النتيجة { #read-the-result }

أول استدعاء للنتيجة، مثل `fails()`، يشغّل القواعد. وتقرأ الاستدعاءات اللاحقة النتيجة المخزّنة:

=== "Java"
    ```java
    if (validator.fails()) {
        for (String field : validator.errors().fields()) {
            System.out.println(validator.errors().field(field).first().get().message());
        }
    } else {
        Map<String, Object> checked = validator.validated();
        System.out.println(checked); // {name=Ali, age=30}
    }
    ```
=== "Kotlin"
    ```kotlin
    if (validator.fails()) {
        for (field in validator.errors().fields()) {
            println(validator.errors().field(field).first().get().message())
        }
    } else {
        val checked = validator.validated()
        println(checked) // {name=Ali, age=30}
    }
    ```

‏`age` في النتيجة هو `Long` بقيمة 30، لا النص. ولا تحتوي البيانات المفحوصة إلا الحقول التي لها قواعد: `role` ليس فيها. وهي غير قابلة للتعديل.

قد يحمل اسم الحقل المطبوع أو المعروض من الأخطاء نصًا كتبه المستخدم؛ راجع [الأخطاء](errors.md#show-field-names-safely).

## الخطوات التالية { #next-steps }

- [المدقق](guides/validator.md): القواعد المشروطة، وقواعد after، والإيقاف المبكر.
- [قواعد تحمل قواعد](guides/holding-rules.md): قواعد بشرط، أو لكل عنصر، أو واحدة من عدة.
- [مرجع الإعدادات](guides/configuration.md) و[الاختبار (Testing)](guides/testing.md).
- [قواعد النوع](guides/type-rules.md): كل قواعد النوع الجاهزة.
- [قواعد الوجود](guides/presence-rules.md): اطلب حقلًا أو ارفضه.
- [قواعد المقارنة](guides/comparison-rules.md): القبول والرفض ومقارنة الحقول.
- [قواعد الحجم](guides/size-rules.md): الأحجام والمقارنات والمنازل العشرية والأرقام.
- [قواعد المجموعات](guides/set-rules.md): القيم المسموحة والمرفوضة والقوائم والتكرار.
- [قواعد النص](guides/text-rules.md): الحروف وحالة الأحرف والصيغ والأنماط.
- [قواعد التاريخ](guides/date-rules.md): اقرأ التواريخ وقارنها.
- [قواعد الصيغ](guides/format-rules.md): البريد الإلكتروني والمعرّفات والعناوين وURL وJSON والمناطق الزمنية.
- [القواعد](guides/rules.md): المزيد عن كتابة القواعد.
- [البيانات المتداخلة](guides/nested-data.md): افحص maps وقوائم متداخلة.
- [الأخطاء](errors.md): اقرأ حالات الفشل واكتب نص رسائلك.
- [مفاتيح الرسائل](reference/message-keys.md): كل المفاتيح ومعاملاتها.
