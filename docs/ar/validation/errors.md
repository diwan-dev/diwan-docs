# الأخطاء

هنا أمران مختلفان. **فشل التحقق** (validation failure) هو قول قاعدة إن قيمة غير صالحة: وهو نتيجة عادية تقرؤها من المدقق. أما **الاستثناء** (exception) فيعني أن استدعاءً لم يمكن تنفيذه، أو أن `validated()` طُلبت منها بيانات لم تنجح.

تستعمل الأمثلة `validator` من [البدء](getting-started.md). ذلك الإدخال ينجح؛ احذف منه `age` لترى خطأ.

## اقرأ الأخطاء بحسب الحقل { #read-errors-by-field }

تعيد `errors()` كائن `ValidationErrors`. وهو يجمع الأخطاء بحسب الحقل، بترتيب أول خطأ لكل حقل:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.FieldErrors;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.ValidationErrors;

    ValidationErrors errors = validator.errors();
    boolean isClean = errors.isEmpty();
    int total = errors.count();
    boolean hasAgeError = errors.has("age");

    FieldErrors age = errors.field("age");
    String message = age.first().map(ValidationError::message).orElse("");
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.FieldErrors
    import org.aristonis.diwan.contracts.validation.ValidationErrors

    val errors: ValidationErrors = validator.errors()
    val isClean: Boolean = errors.isEmpty()
    val total: Int = errors.count()
    val hasAgeError: Boolean = errors.has("age")

    val age: FieldErrors = errors.field("age")
    val message: String = age.first().map { it.message() }.orElse("")
    ```

الحقل الذي لا أخطاء له يعطي `FieldErrors` فارغًا، ولا يعطي null أبدًا. تسرد `errors.fields()` الحقول التي لها أخطاء، وتسرد `errors.all()` كل الأخطاء، وتعطي `errors.toMap()` أخطاء كل حقل. تبلّغ قاعدة الـ wildcard تحت المسار الفعلي، مثل `tags.1`؛ راجع [البيانات المتداخلة](guides/nested-data.md).

يحمل كل `ValidationError`:

| الدالة | ما تعطيه |
|---|---|
| `field()` | مسار الحقل الذي فشل. |
| `rule()` | كائن القاعدة التي فشلت. اسمها `rule().ruleName()`. |
| `message()` | النص كما أبلغت به القاعدة تمامًا. |
| `input()` | قيمة الإدخال الخام، أو null حين يكون الحقل مفقودًا أو null. وهي غير مقنّعة، فإخفاء كلمة مرور أو token مسؤوليتك. |

## اقرأ الأخطاء بحسب القاعدة { #read-errors-by-rule }

اسأل الحقل عن قاعدة واحدة باسمها، أو عن أسماء كل القواعد التي فشلت فيه:

=== "Java"
    ```java
    boolean isMissing = validator.errors().field("age").rule("required").isPresent();
    List<String> failedNames = validator.errors().field("age").rules();
    ```
=== "Kotlin"
    ```kotlin
    val isMissing: Boolean = validator.errors().field("age").rule("required").isPresent
    val failedNames: List<String> = validator.errors().field("age").rules()
    ```

تعطي `failed()` كائنات القواعد بدلًا من ذلك، في map من الحقل إلى القواعد التي فشلت، والحقول بترتيب أول فشل لها. وأصناف القواعد الجاهزة ليست عامة (public)، فميّز القاعدة الجاهزة باسمها:

=== "Java"
    ```java
    for (Map.Entry<String, List<ValidationRule>> entry : validator.failed().entrySet()) {
        for (ValidationRule rule : entry.getValue()) {
            boolean isRequired = rule.ruleName().equals("required");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    for ((field, failedRules) in validator.failed()) {
        for (rule in failedRules) {
            val isRequired: Boolean = rule.ruleName() == "required"
        }
    }
    ```

## اعرض أسماء الحقول بأمان { #show-field-names-safely }

يأتي مسار الحقل من الإدخال كما هو. حين تستعمل قاعدة `*` على map، يختار مرسل البيانات المفاتيح التي في المسار، وقد تحمل أي نص، حتى سطرًا جديدًا. اعمل escape لـ `field()`، ولمفاتيح `fields()` و`failed()` و`toMap()` وحقيبة الرسائل، قبل أن تسجّلها في السجل أو تعرضها. استعمل الـ escaping الخاص بالمكان الذي تكتب إليه، مثل HTML escaping لصفحة. ولسطر السجل، حذف محارف التحكم طريقة من الطرق:

=== "Java"
    ```java
    for (ValidationError error : validator.errors().all()) {
        String safeField = error.field().replaceAll("\\p{Cntrl}", "?");
        System.out.println(safeField + ": " + error.rule().ruleName());
    }
    ```
=== "Kotlin"
    ```kotlin
    for (error in validator.errors().all()) {
        val safeField = error.field().replace(Regex("\\p{Cntrl}"), "?")
        println("$safeField: ${error.rule().ruleName()}")
    }
    ```

قد تسمّي الرسالة الحقل أيضًا، حين تضع القاعدة الـ attribute في نصها، فاعمل escape للرسائل بالطريقة نفسها.

## حقيبة الرسائل { #the-message-bag }

تعطي `getMessageBag()` حالات الفشل نفسها نصًا عاديًا، مفهرسة بالحقل:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    MessageBag bag = validator.getMessageBag();
    Optional<String> firstAgeMessage = bag.first("age");
    List<String> allMessages = bag.all();
    Map<String, List<String>> byField = bag.toMap();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    val bag: MessageBag = validator.getMessageBag()
    val firstAgeMessage = bag.first("age")
    val allMessages: List<String> = bag.all()
    val byField = bag.toMap()
    ```

للحقيبة مفاتيح `errors()` ونصوصها وترتيبها، إلا أن النص المكرر تحت حقل واحد يظهر مرة واحدة. يبني كل استدعاء حقيبة جديدة، فلا يصل تغيير على حقيبة إلى المدقق ولا إلى حقيبة لاحقة.

## ترجم الرسائل { #translate-messages }

لا يغيّر المدقق نص القاعدة أبدًا. ترجم باسم القاعدة والحقل، وارجع إلى رسالة القاعدة نفسها عند غياب الترجمة:

=== "Java"
    ```java
    Map<String, String> translations = new HashMap<>();
    translations.put("required.age", "Please enter your age.");

    for (ValidationError error : validator.errors().all()) {
        String key = error.rule().ruleName() + "." + error.field();
        String text = translations.getOrDefault(key, error.message());
    }
    ```
=== "Kotlin"
    ```kotlin
    val translations = mapOf("required.age" to "Please enter your age.")

    for (error in validator.errors().all()) {
        val key = "${error.rule().ruleName()}.${error.field()}"
        val text = translations[key] ?: error.message()
    }
    ```

في حقل داخل قائمة، تحمل `field()` الفهرس، مثل `tags.1`.

لا تستخرج قيمًا من `message()`: قد تتغير صياغتها في إصدار لاحق.

## استثناء الفشل { #the-failure-exception }

ترمي `validated()` و`validate()` الاستثناء `DiwanContractsValidationFailedException`، ورمزه `VALIDATION_FAILED`، حين تفشل أي قاعدة. وتحمل `errors()` فيه حالات الفشل:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    try {
        Map<String, Object> checked = validator.validated();
    } catch (DiwanContractsValidationFailedException e) {
        ValidationErrors errors = e.errors();
        Object fieldCount = e.context().get("fieldCount");
        Object errorCount = e.context().get("errorCount");
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    try {
        val checked = validator.validated()
    } catch (e: DiwanContractsValidationFailedException) {
        val errors = e.errors()
        val fieldCount = e.context()["fieldCount"]
        val errorCount = e.context()["errorCount"]
    }
    ```

لا تحمل رسالة الاستثناء وسياقه إلا الأعداد. أما الأخطاء نفسها فتحتفظ بقيم الإدخال وكائنات القواعد، فلا تسجّل `errors()` ولا تسلسلها (serialize). والاستثناء المقروء من صيغة مسلسلة أخطاؤه فارغة.

## استدعاءات في الوقت الخطأ { #calls-at-the-wrong-time }

أضف القواعد والخيارات قبل أول استدعاء للنتيجة. بعد أن يبدأ التشغيل، ترمي `sometimes` و`after` و`stopOnFirstFailure` الاستثناء `DiwanContractsValidationAlreadyRunException` (`VALIDATION_ALREADY_RUN`):

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationAlreadyRunException;

    validator.fails();
    try {
        validator.stopOnFirstFailure();
    } catch (DiwanContractsValidationAlreadyRunException e) {
        System.out.println(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationAlreadyRunException

    validator.fails()
    try {
        validator.stopOnFirstFailure()
    } catch (e: DiwanContractsValidationAlreadyRunException) {
        println(e.errorCode().code())
    }
    ```

يجب ألا تطلب القاعدة نتيجة من مدققها نفسه. استدعاء النتيجة أثناء التشغيل يرمي `DiwanContractsValidationRunInProgressException` (`VALIDATION_RUN_IN_PROGRESS`).

## قاعدة ترمي استثناءً { #a-rule-that-throws }

تبلّغ القاعدة عن القيمة غير الصالحة عبر `fail`؛ ولا ترمي استثناءً من أجلها. إن رمت قاعدة استثناءً، ينتهي التشغيل: يرمي أول استدعاء للنتيجة الكائن نفسه، ويرميه كل استدعاء لاحق دون أن يشغّل شيئًا. لا يعدّ المدقق الرمي نجاحًا أبدًا. وللمحاولة من جديد أنشئ مدققًا جديدًا.

أما `VirtualMachineError`، مثل `OutOfMemoryError` أو `StackOverflowError`، فلا يُخزَّن. يمرّ كما هو، ويجب ألا تستعمل المدقق بعده؛ ويرمي أي استدعاء لاحق للنتيجة `VALIDATION_RUN_IN_PROGRESS`.

لمعالجة استثناء قاعدة واحدة، لفّها بقاعدة أخرى تلتقطه وتبلّغ عن فشل. ينقل الغلاف اسم القاعدة التي يلفها وتصريحاتها:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Guarded implements ValidationRule {
        private final ValidationRule rule;

        public Guarded(ValidationRule rule) {
            this.rule = rule;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            try {
                rule.validate(attribute, value, fail);
            } catch (RuntimeException e) {
                fail.fail("The " + attribute + " field could not be checked.");
            }
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            try {
                rule.validateMissing(attribute, fail);
            } catch (RuntimeException e) {
                fail.fail("The " + attribute + " field could not be checked.");
            }
        }

        @Override
        public String ruleName() {
            return rule.ruleName();
        }

        @Override
        public boolean implicit() {
            return rule.implicit();
        }

        @Override
        public boolean allowsNull() {
            return rule.allowsNull();
        }

        @Override
        public boolean stopsOnFailure() {
            return rule.stopsOnFailure();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Guarded(private val rule: ValidationRule) : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            try {
                rule.validate(attribute, value, fail)
            } catch (e: RuntimeException) {
                fail.fail("The $attribute field could not be checked.")
            }
        }

        override fun validateMissing(attribute: String, fail: Failures) {
            try {
                rule.validateMissing(attribute, fail)
            } catch (e: RuntimeException) {
                fail.fail("The $attribute field could not be checked.")
            }
        }

        override fun ruleName(): String = rule.ruleName()

        override fun implicit(): Boolean = rule.implicit()

        override fun allowsNull(): Boolean = rule.allowsNull()

        override fun stopsOnFailure(): Boolean = rule.stopsOnFailure()
    }
    ```

هذا الغلاف لقاعدة عادية. حين تكون القاعدة الملفوفة `TypeRule` أو `FieldAwareRule`، يجب أن يطبّق الغلاف الواجهة نفسها ويمرّر الاستدعاءات؛ راجع [القواعد](guides/rules.md).

أما شرط `sometimes` الذي يرمي استثناءً فمختلف: يخرج الاستثناء من استدعاء `sometimes`، ولا يُضاف شيء، ويبقى المدقق صالحًا للاستعمال.

## مفتاح map أطول من الحد { #a-map-key-that-is-too-long }

حين تلقى `*` في مفتاح قاعدة مفتاح map أطول من حد المصنع، يرمي أول استدعاء للنتيجة `DiwanValidationInputKeyTooLongException` (`INPUT_KEY_TOO_LONG`)، وكذلك كل استدعاء لاحق. ونوعه `DATA`: مرسل الإدخال هو من سبّبه، فأجب عنه كما تجيب عن أي إدخال سيئ آخر. يحمل مفتاح السياق `key` مفتاح قاعدتك، ويحمل `length` و`limit` طول مفتاح المرسل والحد. وليس هو فشل تحقق: فلا تسرده `errors()`، بل ترميه كما يفعل كل استدعاء للنتيجة. راجع [حد طول المفتاح](guides/validator.md#key-length-limit).

## أخطاء في الاستدعاءات نفسها { #errors-in-the-calls-themselves }

مفتاح القاعدة الفارغ، أو الذي يبدأ بنقطة أو ينتهي بها، أو فيه نقطتان متتاليتان، خطأ في كودك. ترمي `make` و`sometimes` الاستثناء `DiwanValidationRuleKeyMalformedException` (`RULE_KEY_MALFORMED`)؛ ويحمل مفتاح السياق `key` المفتاح الذي كتبته:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException;
    import org.aristonis.diwan.validation.Rules;

    try {
        new ValidatorFactory().make(
                Collections.emptyMap(),
                Collections.singletonMap(
                        "address..city", Collections.singletonList(Rules.required())));
    } catch (DiwanValidationRuleKeyMalformedException e) {
        Object key = e.context().get("key"); // address..city
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException
    import org.aristonis.diwan.validation.Rules

    try {
        ValidatorFactory().make(
            emptyMap(),
            mapOf("address..city" to listOf<ValidationRule>(Rules.required())),
        )
    } catch (e: DiwanValidationRuleKeyMalformedException) {
        val key = e.context()["key"] // address..city
    }
    ```

القاعدة الموضوعة حيث لا تستطيع العمل خطأ في كودك أيضًا. اسم حقل نجومه أكثر من نجوم مفتاح القاعدة، أو [`confirmed()`](guides/comparison-rules.md#confirmed) على مفتاح ينتهي بنجمة، أو [`distinct()`](guides/set-rules.md#distinct) على مفتاح بلا نجمة، أو قاعدة تعمل على حقل ومعطاة لـ `after`، يرمي `DiwanContractsValidationRuleMisplacedException` ‏(`VALIDATION_RULE_MISPLACED`)، ويحمل مفتاح السياق `rule` اسم القاعدة. وتُرفض القاعدة الجاهزة عند `make` أو `sometimes` أو `after`. أما قاعدتك التي تطلب من [العرض](guides/rules.md#paths-under-a-star) نجومًا زائدة فترميه أثناء التشغيل.

كل استثناء له رمز يمتد من `DiwanException`، فتقرأ الرمز والنوع والسياق بالطريقة نفسها؛ راجع [أخطاء العقود](../contracts/errors.md). التقط الصنف لفشل واحد. يغطي `DiwanValidationException` رموز هذه الحزمة فقط، لا رموز العقود التي يرميها المدقق أيضًا. ويفشل الوسيط `null` بـ `NullPointerException`. القائمة الكاملة في [رموز الأخطاء](reference/error-codes.md).
