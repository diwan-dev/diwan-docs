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
| `messageKey()` | مفتاح الرسالة، وفارغ (empty) حين لم تعطِ القاعدة مفتاحًا. راجع [مفاتيح الرسائل](reference/message-keys.md). |
| `parameters()` | إعدادات القاعدة بأسمائها، مثل `min`. للقراءة فقط، وفارغة حين لا معاملات للفشل. |
| `ruleKey()` | مفتاح القاعدة كما كتبته، مثل `tags.*`. ويكون الحقل المبلَّغ عنه حين تبلّغ القاعدة على حقل آخر، وفي قاعدة `after`. |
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

اسم الحقل يصل المفاتيح بالنقاط. فمفتاح الإدخال الذي يحوي نقطة، مثل `a.b` في `meta["a.b"]`، يعطي الاسم نفسه `meta.a.b` الذي تعطيه المفاتيح المتداخلة. فحين يختار المرسل المفاتيح لا يكون الاسم مسارًا فريدًا. ولا يتأثر `validated()`.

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

## اكتب نص رسائلك { #own-text }

التطبيق هو صاحب النص الذي يقرؤه مستخدمه. يعطيك كل فشل ما تحتاجه لكتابته: `messageKey()` و`parameters()` و`ruleKey()`. أما الجملة الإنجليزية في `message()` فهي البديل الاحتياطي.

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

الفشل الذي لا مفتاح له، أو الذي لا قالب عندك لمفتاحه، يحتفظ بجملته. استعمل الدالة على كل خطأ:

=== "Java"
    ```java
    Map<String, String> templates = Map.of(
            "required", "Please fill in this field.",
            "min.number", "Don't go below {min}.");

    for (ValidationError error : validator.errors().all()) {
        String line = text(error, templates);
    }
    ```
=== "Kotlin"
    ```kotlin
    val templates = mapOf(
        "required" to "Please fill in this field.",
        "min.number" to "Don't go below {min}.",
    )

    for (error in validator.errors().all()) {
        val line = text(error, templates)
    }
    ```

املأ كل المواضع في مرور واحد كما في المثال. فـ `MessageFormat` يقرأ الفاصلة العليا (apostrophe) علامة اقتباس، فيحذفها ويترك `{0}` بعدها دون قيمة. وسلسلة من استدعاءات `replace` قد تستبدل نصًا أدخله استدعاء سابق قبل قليل.

تسرد صفحة [مفاتيح الرسائل](reference/message-keys.md) كل مفاتيح القواعد الجاهزة مع معاملاتها. وقاعدتك الخاصة تعطي مفتاحًا أيضًا؛ راجع [القواعد](guides/rules.md#own-key). والغلاف الذي يسلّم القاعدة `Failures` خاصة به يجب أن يعيد تعريف دالتي `fail` اللتين تأخذان مفتاحًا ويمررهما، وإلا ضاع المفتاح والمعاملات. وينطبق الأمر نفسه على غلاف حول `ValidationError`، كغلاف يقنّع `input()`: مرّر `messageKey()` و`parameters()` و`ruleKey()`.

لتسمية الحقل في نصك، ابحث عن تسميته بـ `ruleKey()`. قيمته `tags.*` حين يفشل `tags.1`، فتكفي تسمية واحدة لكل العناصر. وقيمته الحقل المبلَّغ عنه حين تبلّغ القاعدة على حقل آخر، وفي قاعدة `after`. أما `field()` فتحمل المسار مع الفهرس، مثل `tags.1`.

القاعدة على `items.*.start` التي تبلّغ على `items.2.end` تعطي مفتاح القاعدة `items.2.end`، لا `items.*.end`. ولأجل التسمية، استبدل أجزاء الفهرس بنفسك. أما القواعد الجاهزة فتبلّغ دائمًا على حقلها نفسه.

لا تستخرج قيمًا من `message()`: قد تتغير صياغتها في إصدار لاحق. استعمل `parameters()`.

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

هذا الغلاف لقاعدة عادية. حين تكون القاعدة الملفوفة `TypeRule` أو `FieldAwareRule`، يجب أن يطبّق الغلاف الواجهة نفسها ويمرّر الاستدعاءات؛ راجع [القواعد](guides/rules.md). ولا يمكن لف `anyOf` و`onlyWhen` و`forEach` و`onError`، لأن المدقق وحده يستطيع تشغيلها. وكثير من القواعد الجاهزة، مثل `min` و`same`، هي `FieldAwareRule`. ولمعالجة قاعدة جاهزة أو قاعدة تحمل قواعد استعمل [`onError`](guides/holding-rules.md#on-error).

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
