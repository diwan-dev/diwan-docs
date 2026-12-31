# المدقق (Validator) { #validator }

يحمل المدقق (validator) إدخالك وقواعدك، ويشغّل القواعد مرة واحدة ويحتفظ بالنتيجة. تنشئ واحدًا لكل مجموعة إدخال. القاعدة كائن يطبّق `ValidationRule`؛ وتشحن Diwan Validation [قواعد النوع](type-rules.md) و[قواعد الوجود](presence-rules.md) و[قواعد المقارنة](comparison-rules.md) و[قواعد الحجم](size-rules.md) و[قواعد المجموعات](set-rules.md) و[قواعد النص](text-rules.md) و[قواعد التاريخ](date-rules.md) و[قواعد الصيغ](format-rules.md) و[`Rules.nullable()`](rules.md#allows-null) و[`Rules.bail()`](rules.md#stops-on-failure). تستعمل أمثلة هذه الصفحة `Rules.required()` والقواعد الصغيرة التي تكتبها صفحة [القواعد](rules.md): `AtLeast` و`IntegerType`.

## أنشئ مدققًا { #make }

تأخذ `ValidatorFactory.make(data, rules)` الإدخال، وهو شجرة من maps وقوائم، وقواعد كل حقل. ولا تشغّل شيئًا. ترتيب المرور على map القواعد هو ترتيب التشغيل، فمرّر map مرتّبة:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("name", "Ann", "age", "30", "role", "admin");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.required()));
    rules.put("age", List.of(Rules.required(), new IntegerType(), new AtLeast(18)));

    Validator validator = new ValidatorFactory().make(input, rules);
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf("name" to "Ann", "age" to "30", "role" to "admin")

    val rules = mapOf(
        "name" to listOf(Rules.required()),
        "age" to listOf(Rules.required(), IntegerType(), AtLeast(18)),
    )

    val validator = ValidatorFactory().make(input, rules)
    ```

تنسخ `make` كل map وقائمة في البيانات، على كل عمق، وmap القواعد مع قوائمها. فلا يصل أي تغيير لاحق على كائناتك إلى التشغيل أبدًا. أما كل قيمة أخرى، ومنها الـ set والمصفوفة، وكل كائن قاعدة، فيُحتفظ بها بالمرجع.

## التشغيل مرة واحدة { #run-once }

أول استدعاء لـ `fails()` أو `errors()` أو `failed()` أو `validated()` أو `validate()` أو `getMessageBag()` يشغّل القواعد. وكل استدعاء لاحق يقرأ النتيجة المخزّنة ولا يشغّل شيئًا من جديد.

تحقّق من وجود فشل، ثم اقرأ الأخطاء أو البيانات المفحوصة:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    if (validator.fails()) {
        Map<String, List<ValidationError>> errors = validator.errors().toMap();
    } else {
        Map<String, Object> data = validator.validated(); // {name=Ann, age=30}
    }
    ```
=== "Kotlin"
    ```kotlin
    if (validator.fails()) {
        val errors = validator.errors().toMap()
    } else {
        val data = validator.validated() // {name=Ann, age=30}
    }
    ```

هنا `age` هو `Integer` بقيمة 30 التي صنعتها قاعدة النوع، و`role` غير موجود لأنه بلا قاعدة.

## استدعاءات النتيجة { #result-calls }

| الاستدعاء | ما يعيده |
|---|---|
| `fails()` | ‏`true` حين أبلغت قاعدة واحدة على الأقل عن فشل |
| `validated()` | البيانات المفحوصة؛ ويرمي استثناءً حين تفشل أي قاعدة |
| `validate()` | الـ map نفسها التي تعيدها `validated()`، ويرمي بالطريقة نفسها |
| `errors()` | حالات الفشل مجمّعة بالحقل، بترتيب أول خطأ |
| `failed()` | كائنات القواعد التي فشلت، بحسب الحقل، بترتيب أول فشل |
| `getMessageBag()` | الرسائل مجمّعة بالحقل؛ وتظهر النصوص المتطابقة تحت الحقل الواحد مرة واحدة |

استعمل `validate()` لتفحص وتأخذ البيانات في خطوة واحدة. حين تفشل قاعدة يرمي `DiwanContractsValidationFailedException`، ورمزه `VALIDATION_FAILED`، ويحمل الأخطاء:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    try {
        Map<String, Object> data = validator.validate();
    } catch (DiwanContractsValidationFailedException e) {
        for (ValidationError error : e.errors().all()) {
            System.out.println(error.field() + ": " + error.message());
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    try {
        val data = validator.validate()
    } catch (e: DiwanContractsValidationFailedException) {
        for (error in e.errors().all()) {
            println(error.field() + ": " + error.message())
        }
    }
    ```

اقرأ أخطاء حقل واحد، أو القواعد الفاشلة، أو حقيبة الرسائل:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    String first = validator.errors().field("age").first()
            .map(error -> error.message())
            .orElse("");

    Map<String, List<ValidationRule>> failed = validator.failed();
    Map<String, List<String>> messages = validator.getMessageBag().toMap();
    ```
=== "Kotlin"
    ```kotlin
    val first: String = validator.errors().field("age").first()
        .map { error -> error.message() }
        .orElse("")

    val failed = validator.failed()
    val messages = validator.getMessageBag().toMap()
    ```

البيانات والأخطاء والقواعد الفاشلة للقراءة فقط. تبني `getMessageBag()` حقيبة جديدة في كل استدعاء، فاحتفظ بالحقيبة المعادة إن أضفت إليها رسائل. لمعرفة ما تحمله `validated()` من إدخال متداخل، راجع [البيانات المتداخلة](nested-data.md#validated).

## أوقف عند أول فشل { #stop-on-first-failure }

تعمل كل قوائم القواعد افتراضيًا. أما `stopOnFirstFailure()` فتوقف التشغيل عند أول فشل:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(input, rules).stopOnFirstFailure();
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(input, rules).stopOnFirstFailure()
    ```

تُنهي قائمة القواعد الجارية حقلها الحالي أولًا، فقد يبلّغ ذلك الحقل عن أكثر من خطأ. وبعده لا يعمل حقل آخر ولا قائمة قواعد ولا قاعدة `after`، ولا يُبلَّغ عن فشلها.

## أضف قواعد بشرط { #sometimes }

تضيف `sometimes(attribute, rules, condition)` قواعد حين يتحقق اختبار على الإدخال. أعطها اسم حقل واحد أو مجموعة أسماء:

=== "Java"
    ```java
    import java.util.List;

    validator.sometimes("company", List.of(Rules.required()),
            data -> "business".equals(data.get("type")));

    validator.sometimes(List.of("street", "city"), List.of(Rules.required()),
            data -> data.containsKey("street") || data.containsKey("city"));
    ```
=== "Kotlin"
    ```kotlin
    validator.sometimes("company", listOf(Rules.required())) { data -> data["type"] == "business" }

    validator.sometimes(listOf("street", "city"), listOf(Rules.required())) { data ->
        data.containsKey("street") || data.containsKey("city")
    }
    ```

يُستدعى الشرط فورًا، لا وقت التشغيل، مع عرض للقراءة فقط للإدخال. وحين يعيد `true`، تُضاف القواعد بعد كل القواعد الموجودة أصلًا. تُنسخ قائمة القواعد ومجموعة الأسماء عند الاستدعاء. وإن رمى الشرط استثناءً، تأخذ ذلك الاستثناء من `sometimes`، ولا يُضاف شيء، ويبقى المدقق صالحًا للاستعمال.

لتطلب حقلًا أو ترفضه بسبب حقل آخر، لا تحتاج [قواعد الوجود](presence-rules.md#other-field)، ومنها [`requiredIf`](presence-rules.md#required-if) و[`prohibitedIf`](presence-rules.md#prohibited) وأخواتهما، إلى شرط من كتابتك، وكذلك [`acceptedIf` و`declinedIf`](comparison-rules.md#accepted-if).

## الفحص بعد كل الحقول { #after }

تعمل قاعدة `after` مرة واحدة، بعد كل قواعد الحقول. استعملها لفحص لا يخص حقلًا واحدًا. تأخذ `""` اسمَ attribute، والإدخال كله للقراءة فقط قيمةً، وتسمّي الحقل الذي تبلّغ تحته بـ `fail(attribute, message)`:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class EmailOrPhone implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value instanceof Map<?, ?> data
                    && data.get("email") == null && data.get("phone") == null) {
                fail.fail("email", "Give an email address or a phone number.");
            }
        }

        @Override
        public String ruleName() {
            return "email_or_phone";
        }
    }

    validator.after(new EmailOrPhone());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class EmailOrPhone : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value is Map<*, *> && value["email"] == null && value["phone"] == null) {
                fail.fail("email", "Give an email address or a phone number.")
            }
        }

        override fun ruleName(): String = "email_or_phone"
    }

    validator.after(EmailOrPhone())
    ```

تعمل عدة قواعد `after` بالترتيب الذي أضفتها به. تسجّل `fail(message)` تحت الحقل `""`. تستطيع قاعدة `after` قراءة [الحقول الأخرى وقيمها المحوّلة](rules.md#other-fields). ولا يُقرأ فيها `allowsNull()` ولا `stopsOnFailure()`. وبعد `stopOnFirstFailure()` لا تعمل أي قاعدة `after` متى سُجّل فشل.

[قواعد الوجود والإلزام والمنع](presence-rules.md) الجاهزة تعمل على حقل، لذلك ترفضها `after` بالرمز `VALIDATION_RULE_MISPLACED`. وترفض [قواعد المقارنة](comparison-rules.md) بالطريقة نفسها. أما `requiredArrayKeys` فتفحص القيمة وحدها، فليست منها. وترفض أيضًا [قواعد الحجم](size-rules.md) و[قواعد النص](text-rules.md) و[قواعد المجموعات](set-rules.md) ما عدا `inArrayKeys`. وكذلك المقارنات في [قواعد التاريخ](date-rules.md) و[قواعد الصيغ](format-rules.md).

## ترتيب التشغيل { #run-order }

تعمل قوائم القواعد بترتيب map القواعد، ثم القوائم التي أضافتها `sometimes`، ثم قواعد `after`. تُنهي قائمة القواعد حقلًا واحدًا، قاعدة النوع فيه ثم قواعده الأخرى، قبل أن تبدأ التالي. المفتاح الذي فيه `*` يمثل [عدة حقول](nested-data.md#wildcards).

قواعد الحقل هي قواعد كل قائمة قواعد تصل إليه. وفي الحقل الواحد:

1. حين يُبلغ الحقل أول مرة، تعمل قواعده الضمنية (implicit)، من كل قائمة، بقيمة الإدخال. وأول قاعدة تفشل تُنهي الحقل. قاعدة النوع ليست منها.
2. إن كانت القيمة `null` موجودة وكانت قاعدة للحقل تسمح بـ null، مثل [`Rules.nullable()`](rules.md#allows-null)، لا تُستدعى له إلا القواعد الضمنية.
3. في كل قائمة تعمل قاعدة النوع أولًا، أينما كانت في القائمة. وفشل التحويل (cast) يتخطى بقية قواعد تلك القائمة لهذا الحقل.
4. تعمل بقية قواعد القائمة غير الضمنية بترتيب القائمة، بالقيمة المحوّلة.
5. حين توقف قاعدة للحقل عند الفشل، مثل [`Rules.bail()`](rules.md#stops-on-failure)، يتخطى أول فشل فيه البقية.

الحقل المفقود لا تصله إلا القواعد الضمنية. وكائن القاعدة المذكور مرتين في القائمة نفسها يُستدعى مرة واحدة.

## عدّ طول النص { #text-length }

القاعدة الجاهزة التي تقيس نصًا، مثل [`max`](size-rules.md#size)، تعدّ محارفه بوصفها نقاط ترميز Unicode. وتعيد `withCodePointLength(false)` مصنعًا تعدّ مدققاته كما تعدّ `String.length()` في Java، فيساوي محرف مثل 🙂 العدد 2. وتعيد `isCodePointLength()` الإعداد، وقيمته الافتراضية `true`. وتحتفظ هي و`withMaxKeyLength` كل منهما بإعداد الأخرى، ولا يتغير بها حد طول المفتاح. مثلًا:

=== "Java"
    ```java
    ValidatorFactory units = new ValidatorFactory().withCodePointLength(false);
    units.isCodePointLength(); // false
    ```
=== "Kotlin"
    ```kotlin
    val units = ValidatorFactory().withCodePointLength(false)
    units.isCodePointLength() // false
    ```

## الخيوط { #threads }

لا يحمل `ValidatorFactory` إلا إعدادَيه، وهما لا يتغيران أبدًا، فيستطيع مصنع واحد أن يخدم كل الخيوط. أما المدقق فليس آمنًا بين الخيوط: استعمله من خيط واحد في كل مرة. يمكن مشاركة القاعدة التي بلا حالة أو غير القابلة للتغيير. ومنها `FieldAwareRule`: فالمدقق يسلّم الحقول إلى كل استدعاء. راجع [قراءة الحقول الأخرى](rules.md#other-fields).

## قيّد الإدخال غير الموثوق { #untrusted-input }

يقيّد المصنع شيئًا واحدًا: طول مفتاح الـ map الذي تطابقه [`*`](nested-data.md#wildcards). ولا يضع أي حد آخر، فقيّد حجم البيانات القادمة من العميل وعمقها قبل أن تستدعي `make`. العميل الذي يختار مفاتيح map لها رموز hash متساوية يستطيع أن يبطئ أي hash map في الـ JDK، وخاصة حين لا تكون المفاتيح `Comparable`.

يأخذ الحقل من الذاكرة أكثر بكثير من حجم نصه. كتقدير تقريبي، مع أسماء قصيرة وعلى JVM من 64 بت، يأخذ الحقل 300 بايت أثناء التشغيل و700 بايت بعد أن يفشل. فإن 500,000 عنصر فاشل، أي جسم طلب حجمه نحو 2 ميغابايت، تحتاج إلى نحو 350 ميغابايت.

### حد طول المفتاح { #key-length-limit }

مفتاح الـ map الذي تطابقه `*` لا يزيد طوله على 255 حرفًا، وهي قيمة `ValidatorFactory.DEFAULT_MAX_KEY_LENGTH`. كل حقل تحت مفتاح يكرر ذلك المفتاح في مساره، فيستطيع طلب صغير فيه مفتاح طويل جدًا وتحته حقول كثيرة أن يستنفد الذاكرة.

اضبط حدًا آخر بـ `withMaxKeyLength`، التي تعيد مصنعًا جديدًا. القيمة الأقل من 1 ترمي `IllegalArgumentException`، وتعيد `maxKeyLength()` الحد المعمول به. مفاتيح القواعد الحرفية، والمفاتيح التي لا تصل إليها `*`، ليس لها حد.

المفتاح الأطول يجعل أول استدعاء للنتيجة يرمي `DiwanValidationInputKeyTooLongException`، ورمزه `INPUT_KEY_TOO_LONG`، ويرميه كل استدعاء لاحق أيضًا، فلا يُقرأ التشغيل نجاحًا أبدًا. المرسل هو من سبّبه، فأجب عنه كما تجيب عن أي إدخال سيئ آخر. يحمل سياقه `key`، وهو مفتاح قاعدتك، و`length`، وهو طول مفتاح المرسل، و`limit`. ولا يظهر مفتاح المرسل نفسه أبدًا. يضبط هذا المثال حدًا صغيرًا ليُظهر الخطأ:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;
    import org.aristonis.diwan.validation.exception.DiwanValidationInputKeyTooLongException;

    ValidatorFactory factory = new ValidatorFactory().withMaxKeyLength(8);
    factory.maxKeyLength(); // 8

    Validator validator = factory.make(
            Map.of("prices", Map.of("united-states-dollar", 10)),
            Map.of("prices.*", List.of(Rules.required())));

    try {
        validator.fails();
    } catch (DiwanValidationInputKeyTooLongException e) {
        Object ruleKey = e.context().get("key"); // prices.*
        Object length = e.context().get("length"); // 20
        Object limit = e.context().get("limit"); // 8
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.exception.DiwanValidationInputKeyTooLongException

    val factory = ValidatorFactory().withMaxKeyLength(8)
    factory.maxKeyLength() // 8

    val validator = factory.make(
        mapOf("prices" to mapOf("united-states-dollar" to 10)),
        mapOf("prices.*" to listOf(Rules.required())),
    )

    try {
        validator.fails()
    } catch (e: DiwanValidationInputKeyTooLongException) {
        val ruleKey = e.context()["key"] // prices.*
        val length = e.context()["length"] // 20
        val limit = e.context()["limit"] // 8
    }
    ```

## الأخطاء { #errors }

| الرمز | متى |
|---|---|
| `VALIDATION_FAILED` | ‏`validate()` أو `validated()` حين تفشل قاعدة |
| `VALIDATION_ALREADY_RUN` | ‏`sometimes` أو `after` أو `stopOnFirstFailure` بعد أن يبدأ التشغيل |
| `VALIDATION_RUN_IN_PROGRESS` | استدعاء نتيجة أثناء التشغيل، كالذي من داخل قاعدة |
| `VALIDATION_TYPE_RULE_DUPLICATE` | قاعدتا نوع في قائمة قواعد واحدة، من `make` أو `sometimes` |
| `VALIDATION_RULE_MISPLACED` | قاعدة لا تستطيع العمل حيث وُضعت، من `make` أو `sometimes` أو `after` أو أثناء التشغيل |
| `RULE_KEY_MALFORMED` | [مفتاح قاعدة معيب](nested-data.md#malformed-keys) |
| `INPUT_KEY_TOO_LONG` | استدعاء نتيجة حين تلقى `*` [مفتاح map يتجاوز الحد](#key-length-limit) |
| `RULES_NESTED_TOO_DEEP` | يجد التشغيل [قواعد تحمل قواعد](holding-rules.md#where) متداخلة أعمق من الحد عند حقل واحد |
| `INPUT_NESTED_TOO_DEEP` | يجد التشغيل بيانات تتداخل أعمق مما يجوز لـ maps الخاصة بـ [`anyOf`](holding-rules.md#any-of) أن تتبعه، أو تجعلها تكرر من الفحوص أكثر من المسموح |
| `CAST_CYCLE` | يجد التشغيل حقلين فيهما [`anyOf`](holding-rules.md#any-of) يطلب كل منهما القيمة المحوّلة للآخر |

الاستثناء أو `Error` الذي ترميه قاعدة يُنهي التشغيل. يرمي أول استدعاء للنتيجة الكائن نفسه، وكذلك كل استدعاء لاحق، فالتشغيل الذي انكسر لا يُقرأ نجاحًا أبدًا. لإعادة المحاولة أنشئ مدققًا جديدًا. وبعد `VirtualMachineError`، مثل `OutOfMemoryError`، لا تستعمل المدقق ثانيةً؛ يُرفض أي استدعاء لاحق للنتيجة بـ `VALIDATION_RUN_IN_PROGRESS`.

راجع [رموز الأخطاء](../reference/error-codes.md) و[الأخطاء](../errors.md).
