# Diwan Validation

تفحص Diwan Validation بيانات الإدخال، وهي map من القيم قد تحتوي maps وقوائم متداخلة، وفق قواعد، وتبلّغ عن كل فشل. وهي تطبّق عقود التحقق (validation) في Diwan Contracts: تكتب القاعدة كائنًا، وتعطي قواعد كل حقل، ثم تقرأ البيانات التي فُحصت أو الأخطاء.

## ما في 0.1.0 { #what-is-in-010 }

- ‏[`ValidatorFactory`](getting-started.md)، ويبني مدققًا (validator) من بيانات الإدخال والقواعد.
- [قواعد النوع](guides/type-rules.md) الجاهزة: `string` و`integer` و`numeric` و`booleanValue` و`array` و`list` و`arrayKeys` و`date` و`dateFormat`.
- ‏[`Rules.nullable()`](guides/rules.md#allows-null) وتسمح بـ `null` موجودة، و[`Rules.bail()`](guides/rules.md#stops-on-failure) وتوقف الحقل عند أول فشل فيه.
- [قواعد الوجود](guides/presence-rules.md): `present` و`missing` و`filled` و`required`، وصيغ `present` و`missing` و`required` التي تعتمد على حقل آخر، و`prohibited` وصيغها المشروطة، و`prohibits`، و`requiredArrayKeys`.
- [قواعد المقارنة](guides/comparison-rules.md): `accepted` و`declined` وصيغتاهما المشروطتان، و`same` و`different` و`confirmed`.
- [قواعد الحجم](guides/size-rules.md): `size` و`min` و`max` و`between` و`gt` و`gte` و`lt` و`lte` و`decimal` وعائلة digits و`multipleOf`.
- [قواعد المجموعات](guides/set-rules.md): `oneOf` و`notIn` و`contains` و`doesntContain` و`inArray` و`inArrayKeys` و`distinct`.
- [قواعد النص](guides/text-rules.md): `alpha` وأخواتها، و`ascii` و`lowercase` و`uppercase` و`hexColor` و`base64`، و`startsWith` وأخواتها، و`regex` و`notRegex`.
- [قواعد التاريخ](guides/date-rules.md): `date` و`dateFormat` و`before` و`beforeOrEqual` و`after` و`afterOrEqual` و`dateEquals`.
- [قواعد الصيغ](guides/format-rules.md): `email` و`uuid` و`ulid` و`ip` و`ipv4` و`ipv6` و`macAddress` و`url` و`activeUrl` و`json` و`timezone`.
- [قواعد تحمل قواعد](guides/holding-rules.md): ‏`onlyWhen` و`forEach` و`anyOf` و`onError`، و[`Rules.of`](guides/rules.md#from-a-lambda) لقاعدة من lambda.
- [الإعدادات من config](guides/configuration.md) و[تأكيدات للاختبارات](guides/testing.md).
- [مدقق](guides/validator.md) يشغّل قواعده مرة واحدة: `fails()` و`validated()` و`sometimes` و`after` و`stopOnFirstFailure`.
- [البيانات المتداخلة](guides/nested-data.md): مسارات منقّطة مثل `address.city`، و`*` لكل عنصر في قائمة أو map، وبيانات مفحوصة تحتفظ بشكل الإدخال.
- [الأخطاء](errors.md) بحسب الحقل وبحسب القاعدة، وحقيبة رسائل (message bag).

تفحص قواعد النوع الجاهزة نوع القيمة، وتفحص قواعد الوجود أن الحقل موجود أو له قيمة أو لا قيمة له؛ وقواعد المقارنة تطلب موافقة أو رفضًا، أو تقارن حقلين؛ وقواعد الحجم والمجموعات والنص تفحص القيمة التي تعطيها قاعدة النوع؛ وقواعد التاريخ تقرأ التواريخ وتقارنها؛ وقواعد الصيغ تفحص شكل النص؛ أما `nullable` و`bail` فلا تغيّران إلا طريقة تشغيل قواعد الحقل. ولأي فحص آخر تكتب قاعدة بتطبيق `ValidationRule`؛ راجع [القواعد](guides/rules.md). ولا توجد سلاسل قواعد نصية: القاعدة كائن دائمًا.

## مثال قصير { #a-short-example }

‏`Rules.string()` تفحص أن الاسم نص:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Collections.singletonMap("name", "Ali");
    Map<String, List<ValidationRule>> rules =
            Collections.singletonMap("name", Collections.singletonList(Rules.string()));

    Validator validator = new ValidatorFactory().make(input, rules);
    Map<String, Object> checked = validator.validated();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf<String, Any?>("name" to "Ali")
    val rules = mapOf("name" to listOf<ValidationRule>(Rules.string()))

    val validator: Validator = ValidatorFactory().make(input, rules)
    val checked = validator.validated()
    ```

‏`validated()` تعيد البيانات المفحوصة، أو ترمي استثناءً حين تفشل قاعدة.

## التثبيت { #install }

=== "Gradle (Kotlin)"
    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-validation:0.1.0")
    }
    ```
=== "Gradle (Groovy)"
    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-validation:0.1.0'
    }
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-validation</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

الاعتمادات هي Diwan Contracts (`org.aristonis:diwan-contracts`)، وتظهر أنواعها في الـ API العام، وDiwan Collections (`org.aristonis:diwan-collections`)، وتُستعمل داخليًا. على مسار الوحدات (module path) اسم الوحدة `org.aristonis.diwan.validation`؛ وهي تصدّر `org.aristonis.diwan.validation` و`org.aristonis.diwan.validation.config` و`org.aristonis.diwan.validation.exception` و`org.aristonis.diwan.validation.rule`، وتطلب وحدة العقود بشكل متعدٍّ (transitively).

## المتطلبات { #requirements }

- ‏Java 17 أو أحدث وقت التشغيل.
- ‏Android 9 (API 28) أو أحدث.
- يستطيع كود Kotlin أن يستدعي كل نوع ودالة.

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): افحص أول إدخال لك.
- [المدقق](guides/validator.md): شغّل القواعد واقرأ النتيجة.
- [قواعد النوع](guides/type-rules.md): قواعد النوع الجاهزة.
- [قواعد الوجود](guides/presence-rules.md): اطلب حقلًا أو ارفضه.
- [قواعد المقارنة](guides/comparison-rules.md): القبول والرفض ومقارنة الحقول.
- [قواعد الحجم](guides/size-rules.md): الأحجام والمقارنات والمنازل العشرية والأرقام.
- [قواعد المجموعات](guides/set-rules.md): القيم المسموحة والمرفوضة والقوائم والتكرار.
- [قواعد النص](guides/text-rules.md): الحروف وحالة الأحرف والصيغ والأنماط.
- [قواعد التاريخ](guides/date-rules.md): اقرأ التواريخ وقارنها.
- [قواعد الصيغ](guides/format-rules.md): البريد الإلكتروني والمعرّفات والعناوين وURL وJSON والمناطق الزمنية.
- [القواعد](guides/rules.md): اكتب قواعدك.
- [البيانات المتداخلة](guides/nested-data.md): المسارات والـ wildcards وشكل البيانات المفحوصة.
- [قواعد تحمل قواعد](guides/holding-rules.md): الشروط والقواعد لكل عنصر والبدائل.
- [مرجع الإعدادات](guides/configuration.md): الإعدادان وكيف تحمّلهما.
- [الاختبار (Testing)](guides/testing.md): تأكيد نتيجة المدقق.
- [الأخطاء](errors.md): اقرأ حالات الفشل وعالج الاستثناءات.
- [رموز الأخطاء](reference/error-codes.md): جدول الرموز.
