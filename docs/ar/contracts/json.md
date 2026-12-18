# JSON

‏يتيح عقدان صغيران لأي مكتبة Diwan أن تكتب JSON دون أن تعرف أي مكتبة JSON يستعملها تطبيقك. `Jsonable` كائن يكتب نفسه نص JSON واحدًا. `JsonEncoder` كاتب يحوّل قيمة إلى نص JSON. تطبّق المشفِّر (encoder) مرة واحدة بالمكتبة التي عندك أصلًا، ثم تمرّره إلى كود Diwan الذي يحتاج JSON.

‏كلاهما في الحزمة `org.aristonis.diwan.contracts.support`، ومعهما `DiwanContractsJsonEncodingException`، وهو أساس الأخطاء الذي يرميه المشفِّر. تصف هذه الصفحة العقد فقط. لا يحمل jar العقود كاتب JSON خاصًا به ولا يضيف أي اعتماد.

## Jsonable { #jsonable }

‏لـ `Jsonable` دالة مجردة واحدة، `toJson()`، بلا معاملات ولا خيارات. وله أيضًا دالة افتراضية (default) واحدة، `toJson(JsonEncoder encoder)`، تعيد `toJson()`. يستدعي المشفِّر `value.toJson(this)` لكل قيمة متداخلة، فيصل المشفِّر الذي مرّره المستدعي إلى كل مستوى. الصنف الذي يكتب القيم المتداخلة بنفسه يمرّر المشفِّر: يستدعي `toJson(encoder)` على كل `Jsonable` متداخل بدل `toJson()`.

‏نص `Jsonable` ناتج كود موثوق. يضعه المشفِّر كما هو ولا يتحقق منه أبدًا. هرّب (escape) كل نص تكتبه فيه، أو ابنِ النص بكاتب JSON، ولا تلصق نص مستخدم خامًا في النتيجة: علامة اقتباس في النص تكسر JSON أو تضيف حقولًا. المثال التالي فيه حقول أعداد فقط، فلا يحتاج هروبًا:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.Jsonable;

    final class Invoice implements Jsonable {

        private final int number;
        private final int total;

        Invoice(int number, int total) {
            this.number = number;
            this.total = total;
        }

        @Override
        public String toJson() {
            return "{\"number\":" + number + ",\"total\":" + total + "}";
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Jsonable

    class Invoice(private val number: Int, private val total: Int) : Jsonable {

        override fun toJson(): String = "{\"number\":$number,\"total\":$total}"
    }
    ```

‏الصنف الحقيقي الذي فيه حقول نصية يهرّبها، أو يبني نصه بكاتب.

‏كل مطبّق يتبع هذه القواعد:

- النص قيمة JSON واحدة كاملة كما يعرّفها RFC 8259، بصيغة مضغوطة: لا نص قبلها ولا بعدها، ولا نهاية سطر، ولا مسافات بيضاء غير لازمة.
- النتيجة لا تكون `null` أبدًا ولا تكون جزئية. إذا تعذّرت كتابة البيانات ترمي الدالة `DiwanContractsJsonEncodingException` ولا تعيد شيئًا.
- الاستدعاءات المتكررة على مصدر لم يتغيّر ويمكن قراءته مرة أخرى تعطي نصوصًا تُحلَّل إلى قيم متساوية. المطبّق الذي لا يُقرأ مصدره إلا مرة واحدة يقول ذلك في Javadoc الخاص به.
- منع الدورة (cycle) عبر استدعاءات `toJson()` المتداخلة مسؤولية المطبّق. العقد لا يضيف حارسًا للدورات.
- النوع الذي هو `Jsonable` و`Arrayable` معًا يُكتب من `toJson()`، لا من `toMap()`.
- النص ليس آمنًا لـ HTML. انظر [ليس آمنًا لـ HTML](#not-html-safe).
- الإخراج المنسّق للقراءة ليس من العقد. الصنف الذي يقدّمه يسمّي دالته بنفسه، `toPrettyJson()`.

‏لا يضع العقد قاعدة خاصة بالخيوط (thread-safety). يذكر المطبّق هل يجوز استدعاء `toJson()` من عدة خيوط معًا.

## JsonEncoder { #jsonencoder }

‏`JsonEncoder` يكتب قيمة نص JSON. له دالتان وثابت واحد:

| العضو | ما يفعله |
|---|---|
| `String encode(Object value)` | يكتب القيمة نص JSON مضغوطًا. |
| `String encodePretty(Object value)` | يكتب القيمة نفسها بمسافات بيضاء للقراءة. الشكل غير محدد، والنص يُحلَّل إلى قيمة مساوية لما تعطيه `encode`. |
| `int DEFAULT_MAX_DEPTH` | حد التداخل الافتراضي: 512 مستوى. |
| `default int maxDepth()` | الحد المعمول به: أعمق تداخل يكتبه هذا المشفِّر. يعيد `DEFAULT_MAX_DEPTH` ما لم يتجاوزه التنفيذ. |

‏لا تسجيل ولا انعكاس (reflection) ولا اكتشاف. لا شيء يجد مشفِّرًا من تلقاء نفسه: المستدعي يمرّر المشفِّر في كل استدعاء إلى كود Diwan الذي يحتاجه.

‏كل مطبّق يتبع هذه القواعد:

- الحالة الوحيدة للنسخة عدّاد عمق لكل خيط، يُزال عند انتهاء الاستدعاء الخارجي. يجوز أن تُستدعى نسخة مشتركة واحدة من عدة خيوط، ولا يخزّن الاستدعاء شيئًا يغيّر ناتج استدعاء لاحق.
- لا تعيد أي من الدالتين `null`. القيمة التي لا تمكن كتابتها تنتهي بـ `DiwanContractsJsonEncodingException`.
- النتيجة نص، أي سلسلة أحرف. ليس لها شكل بايتات ولا ترميز أحرف (character set).

## نموذج القيم { #the-value-model }

‏نموذج القيم مغلق. يكتب المشفِّر هذه القيم فقط:

| قيمة Java | تُكتب |
|---|---|
| `null` | الحرفي `null` |
| `String` | نص JSON |
| `Boolean` | `true` أو `false` |
| `Byte` و`Short` و`Integer` و`Long` و`BigInteger` | عدد JSON صحيح |
| `BigDecimal` و`Float` و`Double` | عدد JSON |
| `Map` مفاتيحها `String` | كائن JSON، بترتيب تكرار الـ map |
| `List` | مصفوفة JSON، بترتيب القائمة |
| `Jsonable` | نص `toJson()` الخاص بها |
| `Arrayable` | كائن JSON، من `toMap()` الخاصة بها |

‏الـ `Float` يُكتب بالعدد العشري الذي تعطيه `Float.toString(float)` ولا يُوسَّع إلى `Double` قبل ذلك. القيمة من أي نوع آخر تنتهي بـ `DiwanContractsJsonUnsupportedTypeException` برمز `JSON_UNSUPPORTED_TYPE`.

‏ترتيب الأنواع: يفحص المشفِّر القيمة بهذا الترتيب الثابت، وأول تطابق يفوز: `Jsonable`، ثم `Arrayable`، ثم `Map`، ثم `List`، ثم `null` و`String` و`Boolean` والأعداد. القيمة التي هي `Jsonable` تُكتب باستدعاء `value.toJson(this)`. يوضع نصها كما هو ولا يُحلَّل مرة أخرى، فلا يفحصه المشفِّر ولا يعيد تنسيقه. القيمة التي هي `Arrayable` وليست `Jsonable` تُكتب من `toMap()`. الترتيب نفسه يسري على قيمة في المستوى الأعلى وعلى قيمة داخل `Map` أو `List`.

‏مثال: صنف يمتد من `ArrayList` وينفّذ `Jsonable` يُكتب من `toJson()` الخاصة به، لا مصفوفة JSON من عناصره، لأن `Jsonable` يأتي قبل `List`.

‏قواعد النص: النصوص والمفاتيح نصوص، لا بايتات. أحرف التحكم التي دون U+0020 وعلامة الاقتباس والشرطة المائلة العكسية تُهرَّب دائمًا، في القيمة وفي المفتاح. نصف زوج UTF-16 (surrogate) منفرد أو معكوس في قيمة أو مفتاح لا يُستبدل أبدًا؛ يرمي المشفِّر `JSON_INVALID_TEXT`.

‏العمق: الحد المعمول به هو `maxDepth()`، وهو `DEFAULT_MAX_DEPTH` (512 مستوى) من قيم `Map` و`List` و`Arrayable` ما لم يغيّره التنفيذ. يجوز للتنفيذ رفع الحد أو خفضه من مفتاح إعداد خاص به، يُقرأ عبر `ConfigSource` عند البناء وتوثّقه تلك الحزمة. القيمة 1 على الأقل، والقيمة الخاطئة تُفشل البناء بنوع `CONFIG`. يعدّ المشفِّر العمق لكل نسخة ولكل خيط، فالاستدعاء المتداخل من `toJson()` أو `toMap()` إلى المشفِّر نفسه يتابع العدّ نفسه. يعيد المشفِّر العدّ في كتلة `finally`، فلا يترك الاستدعاء الفاشل عمقًا للاستدعاء التالي.

## رموز الأخطاء { #error-codes }

‏كل فشل هو `DiwanContractsJsonEncodingException`، وهو صنف مجرّد يمتد من `DiwanContractsException`. لكل رمز صنف نهائي عام (public final) خاص به في الحزمة `org.aristonis.diwan.contracts.support.exception`، فمفاتيح السياق والرسائل واحدة في كل مشفِّر. التقاط الأساس يغطي الخمسة كلها. الرموز في مساحة الأسماء `diwan.contracts` ونوعها `USAGE`.

| الرمز | يُرمى عندما | مفتاح السياق | الصنف والمنشئ |
|---|---|---|---|
| `JSON_UNSUPPORTED_TYPE` | نوع القيمة خارج نموذج القيم | `type`: اسم الصنف | `DiwanContractsJsonUnsupportedTypeException(Class)` |
| `JSON_NOT_FINITE` | `Float` أو `Double` هو NaN أو لانهائي | لا يوجد | `DiwanContractsJsonNotFiniteException()` |
| `JSON_KEY_NOT_STRING` | مفتاح map هو `null` أو ليس `String` | `type`: اسم الصنف، أو `null` للمفتاح الفارغ | `DiwanContractsJsonKeyNotStringException(Class)` و`DiwanContractsJsonKeyNotStringException()` |
| `JSON_TOO_DEEP` | تتداخل القيمة أعمق من `maxDepth()` | `depth`: العمق الذي توقف عنده المشفِّر، `limit` + 1 على الأقل؛ `limit`: الحد المعمول به | `DiwanContractsJsonTooDeepException(int limit, int depth)` |
| `JSON_INVALID_TEXT` | نص أو مفتاح فيه نصف زوج UTF-16 (surrogate) منفرد أو معكوس | لا يوجد | `DiwanContractsJsonInvalidTextException()` |

‏هذه الرموز الخمسة هي الإخفاقات التي يكتشفها المشفِّر بنفسه. ثلاث حالات أخرى لها قواعد ثابتة:

- الاستثناء الذي ترميه `toJson()` أو `toMap()` الخاصتان بك يمرّ دون تغيير. لا يغلّفه المشفِّر.
- `toJson()` أو `toMap()` التي تعيد `null` تنتهي بـ `JSON_UNSUPPORTED_TYPE`، ونوعها صنف ذلك الكائن.
- الإخفاق غير المتوقع داخل مكتبة JSON في محوّل ينتهي بالرمز المشترك `UNKNOWN` في Diwan. يحمل مفتاح السياق `causeType` اسم صنف استثناء المكتبة، ويُحفظ استثناء المكتبة سببًا (cause).

‏الرسالة والسياق يحملان اسم صنف أو عمقًا أو عبارة ثابتة، ولا يحملان قيمة أبدًا. الرموز `JSON_*` الخمسة لا تحمل سببًا (cause) أبدًا. صنّف الخطأ برمزه، لا بصياغته:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.JsonEncoder;
    import org.aristonis.diwan.contracts.support.DiwanContractsJsonEncodingException;

    static String tryEncode(JsonEncoder encoder, Object value) {
        try {
            return encoder.encode(value);
        } catch (DiwanContractsJsonEncodingException e) {
            String code = e.errorCode().code();       // "diwan.contracts.JSON_UNSUPPORTED_TYPE"
            Object type = e.context().get("type");    // the class name, never the value
            return "{}";
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.JsonEncoder
    import org.aristonis.diwan.contracts.support.DiwanContractsJsonEncodingException

    fun tryEncode(encoder: JsonEncoder, value: Any?): String =
        try {
            encoder.encode(value)
        } catch (e: DiwanContractsJsonEncodingException) {
            val code = e.errorCode().code()           // "diwan.contracts.JSON_UNSUPPORTED_TYPE"
            val type = e.context()["type"]            // the class name, never the value
            "{}"
        }
    ```

‏انظر [مرجع رموز الأخطاء](reference/error-codes.md) لما تفعله مع كل رمز.

## اكتب مشفِّرك الخاص { #write-your-own-encoder }

‏المحوّل (adapter) يغلّف مكتبة JSON التي يستعملها تطبيقك أصلًا، مثل Jackson أو Gson. يفعل شيئين: يكتب النص، ويحوّل كل فشل في المكتبة إلى صنف `DiwanContractsJsonEncodingException` المناسب.

‏المثال التالي يستعمل صنف مكتبة مختلقًا هو `LibraryWriter` ليبقى بلا اعتماد. استبدل به كاتب مكتبتك. كتل `catch` هي الجزء المهم:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.JsonEncoder;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonNotFiniteException;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonTooDeepException;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonUnsupportedTypeException;

    public final class LibraryEncoder implements JsonEncoder {

        private final LibraryWriter compact = LibraryWriter.compact();
        private final LibraryWriter pretty = LibraryWriter.pretty();

        @Override
        public String encode(Object value) {
            return write(compact, value);
        }

        @Override
        public String encodePretty(Object value) {
            return write(pretty, value);
        }

        private String write(LibraryWriter writer, Object value) {
            try {
                return writer.write(value);
            } catch (LibraryTypeException e) {
                // Use the type that the library reports, never e.getMessage().
                throw new DiwanContractsJsonUnsupportedTypeException(e.type());
            } catch (LibraryNumberException e) {
                throw new DiwanContractsJsonNotFiniteException();
            } catch (LibraryDepthException e) {
                throw new DiwanContractsJsonTooDeepException(maxDepth(), e.depth());
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.JsonEncoder
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonNotFiniteException
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonTooDeepException
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonUnsupportedTypeException

    class LibraryEncoder : JsonEncoder {

        private val compact = LibraryWriter.compact()
        private val pretty = LibraryWriter.pretty()

        override fun encode(value: Any?): String = write(compact, value)

        override fun encodePretty(value: Any?): String = write(pretty, value)

        private fun write(writer: LibraryWriter, value: Any?): String =
            try {
                writer.write(value)
            } catch (e: LibraryTypeException) {
                // Use the type that the library reports, never e.message.
                throw DiwanContractsJsonUnsupportedTypeException(e.type())
            } catch (e: LibraryNumberException) {
                throw DiwanContractsJsonNotFiniteException()
            } catch (e: LibraryDepthException) {
                throw DiwanContractsJsonTooDeepException(maxDepth(), e.depth())
            }
    }
    ```

‏قواعد المحوّل:

- للرموز `JSON_*` الخمسة، لا تنسخ رسالة استثناء المكتبة إلى خطأ Diwan، ولا ترفقها سببًا. لا تضفها استثناءً مكبوتًا (suppressed)، ولا تكتب سطر سجل فيه قيمة منها. قد تحوي الرسالة قيمة، مثل كلمة مرور داخل map. المنشئات لا تأخذ إلا صنفًا أو عمقًا أو لا شيء، فلا تصل قيمة إلى الخطأ بالصدفة. اسم النوع في الخطأ اسم صنف، لا قيمة.
- لإخفاق في المكتبة لا يطابق أيًّا من الرموز أعلاه، ارمِ الرمز المشترك `UNKNOWN` مع اسم صنف استثناء المكتبة في `causeType`، ومرّر استثناء المكتبة سببًا (cause). تحمل `getMessage()` الرمز ونصك أنت فقط، فهي آمنة للتسجيل. تعيد `originalMessage()` نص المكتبة، للتصحيح المحلي فقط لأنه قد يحوي بيانات مستخدم. استعمل صنفًا فرعيًا خاصًا بك من استثناء الجذر في حزمتك.
- افحص شجرة القيمة كلها قبل أن تستدعي المكتبة. بعض المكتبات لا ترفض نصف زوج UTF-16 (surrogate) منفردًا، أو تكتب NaN نصًا، أو تسمح بتداخل أعمق من `maxDepth()`. على محوّلك أن يرفض هذه بنفسه، بـ `JSON_INVALID_TEXT` و`JSON_NOT_FINITE` و`JSON_TOO_DEEP`.
- غطِّ نموذج القيم كله، لا ما تفعله مكتبتك افتراضيًا فقط. تحقق أن القيم تُكتب بترتيب الأنواع أعلاه، وأن `Jsonable` المتداخل يُكتب بـ `toJson(this)`، وأن `Float` لا يُوسَّع، وأن حد `maxDepth()` محترم. المحوّل الذي يرفع الحد يتجاوز `maxDepth()` من مفتاح إعداد خاص به، ويجب أن ينجح تشغيل الحزمة الاختبارية عليه.
- أبقِ النسخة آمنة للخيوط، لتكون نسخة مشتركة واحدة آمنة لكل مستدعٍ.
- خيارات المكتبة مثل صيغ التاريخ أو استراتيجية الأسماء تخص محوّلك. قد يكتب محوّلان بخيارين مختلفين نصين مختلفين للقيمة نفسها، وقد يكون كلاهما صحيحًا.

‏مجموعة الاختبار في القسم التالي تفحص كل هذا.

## ليس آمنًا لـ HTML { #not-html-safe }

‏النص الصادر من `Jsonable.toJson()` ومن `JsonEncoder` هو JSON، لا HTML. لا يهرّب المشفِّر `<` ولا `>` ولا `&` ولا علامة الاقتباس لاستعمالها في صفحة. المستهلك الذي يضع النص في صفحة HTML، أو داخل عنصر `<script>` أو في خاصية (attribute)، يهرّبه أولًا.

‏مثلًا، قيمة نصية `</script>` تُكتب كما هي، فتغلق عنصر `<script>` مبكرًا. قبل أن تضع النص في صفحة، استبدل كل `<` بالأحرف الستة `\u003c`:

=== "Java"

    ```java
    static String forScriptElement(String json) {
        return json.replace("<", "\\u003c");
    }
    ```

=== "Kotlin"

    ```kotlin
    fun forScriptElement(json: String): String = json.replace("<", "\\u003c")
    ```

‏يبقى النص بعد هذا الاستبدال يُحلَّل إلى قيمة JSON نفسها. في خاصية HTML هرّب علامة الاقتباس و`&` أيضًا.

## المفاتيح المكررة { #duplicate-keys }

‏قد ينتهي كائن JSON بالمفتاح نفسه مرتين. مثلًا، الـ `Map` تحمل المفتاح مرة واحدة، لكن `Jsonable` متداخل يكتب نصه الخاص، والمشفِّر يضع هذا النص كما هو. إذا أعادت `Jsonable` كائنًا فيه المفتاح `"a"` وأضاف الكود المحيط `"a"` آخر، فالنص النهائي يحمل المفتاح مرتين.

‏المفاتيح المكررة مسؤولية التطبيق. لا يفحصها Diwan، لا في مشفِّر ولا في مجموعة اختبار. أبقِ مفاتيح الكائن الواحد فريدة حين تكتب `toJson()` بيدك، وتوقّع أن القارئ قد يحتفظ بآخر قيمة فقط للمفتاح المكرر.

## اختبر تطبيقك الخاص { #test-your-own-implementation }

‏مجموعتا اختبار عقد تفحصان كودك مقابل كل قاعدة أعلاه. كل مجموعة Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تضيف أي اعتماد. كل منهما تركيب (composition) لا صنف أساس يُمتد.

‏تُنشر المجموعتان في الملف `org.aristonis:diwan-contracts-testing`، بإصدار jar العقود نفسه. أضفه في نطاق الاختبار كما في [حقيبة الرسائل](message-bag.md#test-your-own-bag). لا يحمل jar وقت التشغيل المجموعتين أبدًا.

### JsonEncoderContract { #jsonencodercontract }

‏`JsonEncoderContract` يأخذ مصنعًا يعيد مشفِّرًا، مثل `LibraryEncoder::new`. قد يكون المشفِّر جديدًا أو مشتركًا، لأن المشفِّر لا يحمل حالة لكل استدعاء.

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.support.JsonEncoderContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class LibraryEncoderContractTest {

        @Test
        void followsTheEncoderContract() {
            new JsonEncoderContract(LibraryEncoder::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new JsonEncoderContract(LibraryEncoder::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.JsonEncoderContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class LibraryEncoderContractTest {

        @Test
        fun followsTheEncoderContract() {
            JsonEncoderContract { LibraryEncoder() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            JsonEncoderContract { LibraryEncoder() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

‏`verifyAll()` تشغّل كل فحص وتبلّغ بكل القواعد المكسورة معًا. `checks()` تعيد `ContractCheck` واحدًا لكل قاعدة، فيه `name()` و`run()`.

‏في المجموعة 64 فحصًا في تسع مجموعات. لكل اسم الشكل `encoder.<group>.<rule>`. المجموعات وعدد فحوصها: `values` (15) و`shape` (8) و`text` (5) و`number` (8) و`failure` (9) و`depth` (10) و`safety` (5) و`thread` (3) و`locale` (1).

‏قواعد القيم والنص والأعداد والأمان تعمل في الوضع المضغوط والوضع المنسّق للقراءة، وفي مواضع متداخلة، لا في المستوى الأعلى فقط. وتفحص المجموعة أيضًا ترتيب الأنواع، وأن `Jsonable` المتداخل يُكتب بـ `toJson(this)`، وأن نتيجة `null` من `toJson()` أو `toMap()` تنتهي بـ `JSON_UNSUPPORTED_TYPE`. المشفِّر الذي بلا حد للعمق يُبلَّغ عنه بالإخفاق المسمّى `no depth limit`.

‏فحص واحد، `encoder.locale.numbersAndEscapesIgnoreLocale`، يضبط لغة JVM الافتراضية (locale) للعملية كلها ليثبت أن الأعداد والهروب لا يتأثران بها، ثم يعيدها. هو جزء من `checks()`، لكن `verifyAll()` تتركه. شغّله وحده، ولا تشغّله أبدًا بالتوازي مع اختبارات تعتمد على اللغة الافتراضية.

### JsonableContract { #jsonablecontract }

‏`JsonableContract` يفحص تركيبة واحدة (fixture). يأخذ مصنعًا يعيد نسخة جديدة والقيمة التي يجب أن يُحلَّل إليها نص النسخة: `null` أو `String` أو `Boolean` أو عدد أو `Map` مفاتيحها `String` أو `List`، متداخلة كما يلزم. الأعداد تُقارَن بالقيمة، لا بنوع Java.

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.testing.support.JsonableContract;
    import org.junit.jupiter.api.Test;

    class InvoiceJsonableTest {

        @Test
        void followsTheJsonableContract() {
            Map<String, Object> expected = new LinkedHashMap<>();
            expected.put("number", 1);
            expected.put("total", 12);
            new JsonableContract(() -> new Invoice(1, 12), expected).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.JsonableContract
    import org.junit.jupiter.api.Test

    class InvoiceJsonableTest {

        @Test
        fun followsTheJsonableContract() {
            val expected = mapOf("number" to 1, "total" to 12)
            JsonableContract({ Invoice(1, 12) }, expected).verifyAll()
        }
    }
    ```

‏تنفّذ المجموعة خمسة فحوص بهذا الترتيب:

| الفحص | ما يفحصه |
|---|---|
| `jsonable.content.notNull` | `toJson()` لا تعيد `null` |
| `jsonable.content.matchesExpected` | النص قيمة JSON صحيحة واحدة وتساوي القيمة المتوقعة |
| `jsonable.text.compact` | لا مسافة بيضاء خارج نصوص النص |
| `jsonable.text.noLeadingOrTrailingText` | لا مسافة أو tab أو نهاية سطر في أول النص أو آخره، ولا نهاية سطر في أي موضع |
| `jsonable.repeat.sameValueEachCall` | استدعاءان على التركيبة نفسها يعطيان نصًا يُحلَّل إلى القيمة نفسها |

‏كل فحص يقرأ المحتوى أولًا، فالبديل (stub) الذي يعيد `null` أو قيمة خاطئة يفشل في كل الفحوص. المجموعة تفحص تركيبة واحدة وقيمة متوقعة واحدة، فشغّل مجموعة لكل شكل من الإخراج، مثل كائن فارغ وكائن ممتلئ.

‏قارئ المجموعة الذي يحلّل النص يقبل المفاتيح المكررة ويحتفظ بآخر قيمة، كما في قسم المفاتيح المكررة أعلاه.

‏اسم الفحص لا يتغيّر ولا يختفي بعد شحنه، فتستطيع ترشيح فحص أو تجاهله باسمه. حين تكبر القواعد تُضاف فحوص مطابقة في الإصدار نفسه، وتسمّيها ملاحظات الإصدار. لذلك قد يُفشل إصدار جديد من المجموعة مطبّقًا نجح مع القديم.
