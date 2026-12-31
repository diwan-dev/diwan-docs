# الأخطاء

‏تطلق الحزمة نوعين من الأخطاء: خمسة رموز خاصة بها في مساحة الأسماء `diwan.config`، ورموزًا من Diwan Contracts تعيد المصادر و[المستودع](guides/store.md) استعمالها. كلها تمتد من `DiwanException`، فتقرأ الرمز والنوع والسياق كما هو موصوف في [الأخطاء](../contracts/errors.md). الاستثناء الجذر للحزمة هو `DiwanConfigException` المجرد، في الحزمة `org.aristonis.diwan.config`، ومعه `DiwanConfigErrorCode`، وهو enum رموزها. لكل رمز في هذه الحزمة صنف استثناء خاص به في `org.aristonis.diwan.config.exception`، وكل صنف يمتد من `DiwanConfigException`. التقط الصنف؛ والرمز للسجلات وللدعم.

‏الأخطاء خالية من القيم. الرسالة والسياق يذكران المفاتيح والمتغيرات والملفات، ولا يذكران أبدًا قيمة إعداد، لأن القيمة قد تكون كلمة مرور أو token.

## رموز هذه الحزمة { #codes-of-this-package }

| الرمز | الصنف | النوع | متى |
|---|---|---|---|
| `READ_FAILED` | `DiwanConfigReadFailedException` | `ENVIRONMENT` | لم تستطع `MapConfigSource.properties` أو `MapConfigSource.propertiesFromClasspath` قراءة ملف أو stream أو مورد في class path، أو النص ليس UTF-8 صالحًا، أو يحوي تسلسل `\u` معيبًا. مفتاح السياق `source` يحمل اسم الملف، أو اسم المورد كما أعطيته، أو `stream`. الفشل الأصلي هو السبب (cause)، وقد يحمل المسار الكامل للملف، فلا تعرضه على المستخدم النهائي. |
| `INTERPOLATION_SYNTAX` | `DiwanConfigInterpolationSyntaxException` | `CONFIG` | مرجع `${...}` في قيمة غير مغلق أو متداخل أو فارغ أو باسم معيب. مفتاح السياق `key` يحمل المفتاح الذي في قيمته المرجع. |
| `INTERPOLATION_VARIABLE_MISSING` | `DiwanConfigInterpolationVariableMissingException` | `CONFIG` | مرجع `${NAME}` بلا قيمة افتراضية يسمّي متغيرًا لا يوجد في مصدر المتغيرات. مفتاحا السياق `key` و`variable`. |
| `LIMIT_OUT_OF_RANGE` | `DiwanConfigLimitOutOfRangeException` | `CONFIG` | حد عمق المفاتيح الذي يُقرأ عند بناء المستودع خارج النطاق من 3 إلى 1024. مفاتيح السياق `key` و`min` و`max`، ولا تظهر القيمة التي قُرئت في الرسالة أبدًا. |
| `NULL_CONFIG_FILE_RESULT` | `DiwanConfigFileNullResultException` | `USAGE` | أرجع `ConfigFile` القيمة null من `key()` أو من `values(env)`. مفتاحا السياق `file` وهو اسم صنف ملف الإعداد، و`member` وهو `key` أو `values`. أصلح الملف ليرجع مفتاحًا و map غير null. |

‏`READ_FAILED` خطأ من نوع `ENVIRONMENT`: إعادة المحاولة لن تصلحه، فأصلح الملف أو مكانه. رمزا الاستبدال خطآن من نوع `CONFIG`: أصلح القيمة أو أضف المتغير. و`LIMIT_OUT_OF_RANGE` من نوع `CONFIG` أيضًا: اضبط الحد على قيمة من 3 إلى 1024.

الجدول الكامل في [رموز الأخطاء](reference/error-codes.md).

لالتقاط فشل واحد، سمِّ صنفه. والتقط `DiwanConfigException` لالتقاط الخمسة كلها. أما أخطاء Diwan Contracts فتبقى بأصنافها، وهي أصناف فرعية من `DiwanContractsConfigException`، وبرموزها.

التقط صنف الفشل الذي تستطيع معالجته:

=== "Java"

    ```java
    import org.aristonis.diwan.config.exception.DiwanConfigReadFailedException;
    import org.aristonis.diwan.config.source.MapConfigSource;

    try {
        MapConfigSource.propertiesFromClasspath("app.properties");
    } catch (DiwanConfigReadFailedException e) {
        String code = e.errorCode().caseName();
        Object source = e.context().get("source");
        throw new IllegalStateException("Cannot read " + source + " (" + code + ")", e);
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.exception.DiwanConfigReadFailedException
    import org.aristonis.diwan.config.source.MapConfigSource

    try {
        MapConfigSource.propertiesFromClasspath("app.properties")
    } catch (e: DiwanConfigReadFailedException) {
        val code = e.errorCode().caseName()
        val source = e.context()["source"]
        throw IllegalStateException("Cannot read $source ($code)", e)
    }
    ```

## رموز من Diwan Contracts { #codes-from-diwan-contracts }

‏تفحص المصادر المفاتيح عند بنائها، ويفحص المستودع المفاتيح والقيم عند بنائه وعند الكتابة إليه. وتطلق رموزًا من مساحة الأسماء `diwan.contracts` في صورة أصناف فرعية من `DiwanContractsConfigException`.

‏بناء مصدر أو سؤاله عن مفتاح يطلق رمزين، وهما من نوع `USAGE`:

| الرمز | متى يطلقه مصدر |
|---|---|
| `CONFIG_KEY_MALFORMED` | مفتاح أو اسم فارغ أو فيه مقطع فارغ: مفتاح في map، أو اسم في ملف properties، أو مفتاح أو بادئة مررت إلى قراءة. أما `MapConfigSource.environment()` فتتخطى مثل هذه الأسماء. |
| `CONFIG_KEY_TOO_DEEP` | مفتاح أو بادئة لها مقاطع أكثر من حد المصدر: 32 لكل دالة مصنع في `MapConfigSource` ما عدا `interpolated` فتستعمل حد المصدر الذي تغلّفه. و`LayeredConfigSource` تستعمل أصغر حد في طبقاتها. |

لا يرفض أي مصدر اسمًا بسبب الأسماء المجاورة له: `FOO` و`FOO.BAR` اسمان، ولكل منهما قيمته.

‏وتطلق `MapConfigRepository` هذه الرموز:

| الرمز | النوع | متى يطلقه المستودع |
|---|---|---|
| `CONFIG_KEY_MALFORMED` | `USAGE` | مفتاح أو بادئة فارغة أو فيها مقطع فارغ، في بناء أو قراءة أو كتابة. |
| `CONFIG_KEY_TOO_DEEP` | `USAGE` | مفتاح أو بادئة لها مقاطع أكثر من الحد المعمول به، في البناء أو القراءة أو الكتابة. الحد هو `config.max_key_depth`؛ انظر [المستودع](guides/store.md#key-depth-limit). |
| `CONFIG_UNSUPPORTED_VALUE` | `USAGE` | قيمة خارج المجموعة المقبولة: map أو كائن مخصص أو قائمة متداخلة أو عنصر قائمة null أو double غير منتهٍ أو مدة سالبة. و`Float` في Kotlin مثل `1.5f` منها؛ استعمل `1.5`. وكذلك مفتاح تحت فهرس قائمة: القائمة لا تحمل map ولا قائمة. |
| `CONFIG_SET_CONFLICT` | `CONFIG` | كتابة تتعارض مع الحالة المخزنة: المفتاح تحت قيمة مفردة أو null مخزن، أو هو في موضع من قائمة مخزنة ليس فهرسًا أو بعد نهاية القائمة. |
| `CONFIG_KEYS_CLASH` | `USAGE` | مفتاحان في `setAll` واحدة على مسار واحد، أحدهما بادئة للآخر، أو ملفان لهما المفتاح نفسه في `of(env, files...)`. ولا يطلقه أي مصدر. |
| `CONFIG_NOT_A_LIST` | `CONFIG` | قراءة قائمة أو توسيعها حيث لا يحمل المفتاح قائمة: قيمة مفردة، أو null مخزن، أو مفتاح map، أو أبناء مفهرسون بفجوة أو بفهرس غير قياسي أو بشقيق غير رقمي. |

‏وللقراءات التي ترثها المصادر والمستودع من `ConfigSource` رموزها: تطلق `require` الرمز `CONFIG_KEY_MISSING`، وتطلق `getStringList` الرمز `CONFIG_NOT_A_LIST`، وتطلق القراءات المنوّعة `CONFIG_VALUE_INVALID` و`CONFIG_UNSUPPORTED_TYPE` و`CONFIG_ENUM_AMBIGUOUS` و`CONFIG_ENUM_UNAVAILABLE`؛ انظر توثيق العقود.

معناها ومفاتيح سياقها في توثيق العقود: [أخطاء Config](../contracts/config.md#errors) و[رموز الأخطاء](../contracts/reference/error-codes.md). وتبيّن صفحة المستودع كيف يحدث كل منها: [المستودع](guides/store.md).

## استثناءات Java الأصلية { #native-java-exceptions }

‏وسيط `null` إلى دالة مصنع، أو مفتاح أو بادئة `null`، يفشل بـ `NullPointerException`، وهو لا يحمل رمزًا. أما القيمة `null` فتخزّنها `set` و`setAll`، وترفضها `push` و`prepend` بالرمز `CONFIG_UNSUPPORTED_VALUE`. وأما `null` يرجعه `ConfigFile` فيفشل بالرمز `NULL_CONFIG_FILE_RESULT`، ويُطلق في صورة `DiwanConfigFileNullResultException`.
