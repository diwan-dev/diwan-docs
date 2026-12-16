# الأخطاء

‏تطلق المصادر نوعين من الأخطاء: ثلاثة رموز خاصة بها في مساحة الأسماء `diwan.config`، ورمز واحد من Diwan Contracts تعيد استعماله. كلها تمتد من `DiwanException`، فتقرأ الرمز والنوع والسياق كما هو موصوف في [الأخطاء](../contracts/errors.md). الاستثناء الجذر للحزمة هو `DiwanConfigException`.

‏الأخطاء خالية من القيم. الرسالة والسياق يذكران المفاتيح والمتغيرات والملفات، ولا يذكران أبدًا قيمة إعداد، لأن القيمة قد تكون كلمة مرور أو token.

## رموز هذه الحزمة { #codes-of-this-package }

| الرمز | النوع | متى |
|---|---|---|
| `READ_FAILED` | `ENVIRONMENT` | لم تستطع `PropertiesConfigSource` قراءة ملف أو stream أو مورد في class path، أو يحوي النص تسلسل `\u` معيبًا. مفتاح السياق `source` يحمل اسم الملف أو المورد، وليس المسار الكامل أبدًا. الفشل الأصلي هو السبب (cause). |
| `INTERPOLATION_SYNTAX` | `CONFIG` | مرجع `${...}` في قيمة غير مغلق أو متداخل أو فارغ أو باسم معيب. مفتاح السياق `key` يحمل المفتاح الذي في قيمته المرجع. |
| `INTERPOLATION_VARIABLE_MISSING` | `CONFIG` | مرجع `${NAME}` بلا قيمة افتراضية يسمّي متغيرًا لا يوجد في مصدر المتغيرات. مفتاحا السياق `key` و`variable`. |

‏`READ_FAILED` خطأ من نوع `ENVIRONMENT`: إعادة المحاولة لن تصلحه، فأصلح الملف أو مكانه. رمزا الاستبدال خطآن من نوع `CONFIG`: أصلح القيمة أو أضف المتغير.

الجدول الكامل في [رموز الأخطاء](reference/error-codes.md).

=== "Java"

    ```java
    import org.aristonis.diwan.config.DiwanConfigException;
    import org.aristonis.diwan.config.PropertiesConfigSource;

    try {
        PropertiesConfigSource.fromClasspath("app.properties");
    } catch (DiwanConfigException e) {
        String code = e.errorCode().caseName();
        Object source = e.context().get("source");
        throw new IllegalStateException("Cannot read " + source + " (" + code + ")", e);
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.DiwanConfigException
    import org.aristonis.diwan.config.PropertiesConfigSource

    try {
        PropertiesConfigSource.fromClasspath("app.properties")
    } catch (e: DiwanConfigException) {
        val code = e.errorCode().caseName()
        val source = e.context()["source"]
        throw IllegalStateException("Cannot read $source ($code)", e)
    }
    ```

## رموز من Diwan Contracts { #codes-from-diwan-contracts }

‏تفحص المصادر المفاتيح عند بنائها، وتطلق رمزًا واحدًا من مساحة الأسماء `diwan.contracts` في صورة `ConfigException`. وهو من نوع `USAGE`:

| الرمز | متى يطلقه مصدر |
|---|---|
| `CONFIG_KEY_MALFORMED` | مفتاح أو اسم فارغ أو فيه مقطع فارغ: مفتاح في map، أو اسم في ملف properties أو في map البيئة، أو مفتاح أو بادئة مررت إلى قراءة. |

لا يرفض أي مصدر اسمًا بسبب الأسماء المجاورة له: `FOO` و`FOO.BAR` اسمان، ولكل منهما قيمته.

معناه ومفاتيح سياقه في توثيق العقود: [أخطاء Config](../contracts/config.md#errors) و[رموز الأخطاء](../contracts/reference/error-codes.md).

## استثناءات Java الأصلية { #native-java-exceptions }

‏وسيط `null` إلى دالة مصنع أو قراءة يفشل بـ `NullPointerException`، وهو لا يحمل رمزًا.
