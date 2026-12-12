# الأخطاء

كل خطأ في حزم Diwan يمتد من `DiwanException` ويحمل `ErrorCode`. للرمز نص ثابت بالشكل `<namespace>.<NAME>` (مثل `diwan.core.UNKNOWN`)، ونوع (kind)، وmap للسياق (context).

الأنواع في الحزمة `org.aristonis.diwan.contracts.error`. أُضيفت في 0.2.0.

## التقط أخطاء Diwan { #catch-diwan-errors }

‏`catch (DiwanException e)` يلتقط كل خطأ من حزم Diwan. اقرأ منه الرمز والنوع والسياق:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.error.DiwanException;

    try {
        run();
    } catch (DiwanException e) {
        String code = e.errorCode().code();
        var kind = e.errorCode().kind();
        var context = e.context();
        switch (kind) {
            case USAGE, CONFIG -> fixTheCaller(code);
            case DATA -> handleAsNormalCase(code, context);
            case TRANSIENT -> retryLater();
            case ENVIRONMENT, INTERNAL -> report(code);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    try {
        run()
    } catch (e: DiwanException) {
        val errorCode: ErrorCode = e.errorCode()
        val code = errorCode.code()
        val context = e.context()
        when (errorCode.kind()) {
            ErrorKind.USAGE, ErrorKind.CONFIG -> fixTheCaller(code)
            ErrorKind.DATA -> handleAsNormalCase(code, context)
            ErrorKind.TRANSIENT -> retryLater()
            ErrorKind.ENVIRONMENT, ErrorKind.INTERNAL -> report(code)
        }
    }
    ```

‏`getMessage()` تعيد `<code>: <message>`. ولا تحمل أبدًا نص السبب (cause) ولا قيم السياق.

لقراءة اسم الثابت استعمل `caseName()` على `ErrorCode`: ‏`e.errorCode().caseName()`.

## الأنواع (Kinds) { #kinds }

‏`ErrorKind` له ست قيم:

| النوع | المعنى | ما يفعله المستدعي |
|---|---|---|
| `USAGE` | كود الاستدعاء خاطئ: معامل ناقص أو خاطئ، أو استدعاء في حالة غير صحيحة. | يصلح الكود. |
| `CONFIG` | الإعداد خاطئ: إعدادات الاتصال، أو driver مفقود، أو قيمة إعداد سيئة. | يصلح الإعداد. |
| `DATA` | البيانات تمنع العملية: غير موجود، أو أكثر من واحد، أو مخالفة unique أو foreign key. | يتعامل معه كحالة عادية. |
| `TRANSIENT` | فشل خارجي قد يزول بإعادة المحاولة: تعارض قفل أو تزامن، أو اتصال مفقود. | يعيد المحاولة. |
| `ENVIRONMENT` | فشل خارجي لا تصلحه إعادة المحاولة: القرص، أو الصلاحيات، أو انهيار driver. | يبلّغ عنه أو يصلح البيئة. |
| `INTERNAL` | حالة لم تعالجها المكتبة. | يبلّغ عنها. |

## السياق (Context) { #context }

السياق map من الحقائق عن الخطأ. مفاتيحه ثابتة لكل رمز وتعيدها `contextKeys()`. كل مفتاح مُعلَن حاضر دائمًا، ولا يُسمح بمفتاح آخر، ولا توجد قيمة `null`. مجموعة المفاتيح الخاطئة تُرفض بـ `IllegalArgumentException` تسمّي المفاتيح فقط.

الـ map التي تعيدها `context()` للقراءة فقط. تحمل معرّفات وأسماء وأعدادًا، ولا تحمل أبدًا قيم صفوف ولا بيانات مستخدم.

## الأخطاء المجهولة { #unknown-errors }

‏`DiwanCoreErrorCode.UNKNOWN` نوعه `INTERNAL` وله مفتاح سياق واحد، `causeType`، وهو اسم صنف السبب. يُرمى حيث دخل فشل خارجي ليس للحزمة رمز له. يبقى السبب محفوظًا في الاستثناء. بلّغ عن الخطأ المجهول ليأخذ رمزه الخاص. القائمة الكاملة للرموز في [رموز الأخطاء](reference/error-codes.md).

## تتبّع خطأ مجهول { #debug-an-unknown-error }

‏`rootCause()` تعيد آخر سبب في السلسلة، و`originalMessage()` تعيد رسالته. كلتاهما `Optional` وتكون فارغة حين لا يوجد سبب:

=== "Java"
    ```java
    try {
        run();
    } catch (DiwanException e) {
        e.rootCause().ifPresent(cause -> debugLog(cause.getClass().getName()));
        e.originalMessage().ifPresent(text -> debugLog(text));
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        run()
    } catch (e: DiwanException) {
        e.rootCause().ifPresent { cause -> debugLog(cause.javaClass.name) }
        e.originalMessage().ifPresent { text -> debugLog(text) }
    }
    ```

النص الخام قد يحمل قيم صفوف أو بيانات شخصية. استعمله للتتبّع المحلي فقط. ولا تضعه أبدًا في استجابة API ولا في سجل مشترك.

## عرّف الرموز في حزمة Diwan { #define-codes-in-a-diwan-package }

هذا القسم لمؤلفي الحزم. للحزمة enum واحد `Diwan<Package>ErrorCode implements ErrorCode`، بالـ namespace `diwan.<package>`، واستثناء جذر واحد `Diwan<Package>Exception extends DiwanException`. الاستثناءات تحت الجذر تبقى بأسماء قصيرة مثل `ItemNotFoundException`، لأن الرمز يحمل اسم الحزمة أصلًا.

الرمز المنشور (اسمه ونوعه ومفاتيح سياقه) لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`: رفع للإصدار الثانوي ما دام الإصدار 0.x، ورفع للإصدار الرئيسي من 1.0. والرمز المُزال لا يُعاد استعماله بمعنى آخر. ثبّت الرموز المنشورة بـ `ErrorCodePin` من `diwan-contracts-testing`: سطر واحد لكل رمز، `<code> <KIND> <keys or ->`. ويوضع الرمز الجديد في آخر الملف. التثبيت يمنع الانحراف الصامت، لا التغيير المقصود: فالتغيير المقصود يعدّل الـ enum وسطر تثبيته في commit واحد، مع بند `BREAKING` في سجل التغييرات.

يستعمل المثال حزمة وهمية اسمها `Example`. يطبّق enum الرمز `caseName()` بإعادة اسم الثابت نفسه: ‏`name()` في Java و`name` في Kotlin.

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashSet;
    import java.util.Map;
    import java.util.Set;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorCode;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    public enum DiwanExampleErrorCode implements ErrorCode {
        /** An item was not found. */
        ITEM_MISSING(ErrorKind.DATA, "id");

        private final ErrorKind kind;
        private final Set<String> contextKeys;

        DiwanExampleErrorCode(ErrorKind kind, String... contextKeys) {
            this.kind = kind;
            this.contextKeys = Collections.unmodifiableSet(
                    new LinkedHashSet<>(Arrays.asList(contextKeys)));
        }

        @Override
        public String caseName() {
            return name();
        }

        @Override
        public String namespace() {
            return "diwan.example";
        }

        @Override
        public ErrorKind kind() {
            return kind;
        }

        @Override
        public Set<String> contextKeys() {
            return contextKeys;
        }
    }

    public class DiwanExampleException extends DiwanException {
        private static final long serialVersionUID = 1L;

        public DiwanExampleException(
                DiwanExampleErrorCode code, String message, Map<String, Object> context) {
            super(code, message, context);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Collections
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    enum class DiwanExampleErrorCode(
        private val errorKind: ErrorKind,
        vararg keys: String,
    ) : ErrorCode {
        /** An item was not found. */
        ITEM_MISSING(ErrorKind.DATA, "id");

        private val keySet: Set<String> = Collections.unmodifiableSet(linkedSetOf(*keys))

        override fun caseName() = name

        override fun namespace() = "diwan.example"

        override fun kind() = errorKind

        override fun contextKeys() = keySet
    }

    class DiwanExampleException(
        code: DiwanExampleErrorCode,
        message: String,
        context: Map<String, Any>,
    ) : DiwanException(code, message, context)
    ```

عند رمي الاستثناء بالرسالة `item 7 not found` تكون رسالته `diwan.example.ITEM_MISSING: item 7 not found`.
