# قواعد التاريخ { #date-rules }

`date()` و`dateFormat` [قاعدتا نوع](type-rules.md): تقرآن نصًا وتحوّلانه إلى قيمة من `java.time`، وهي التي تعيدها `validated()`. وتقارن `before` و`beforeOrEqual` و`after` و`afterOrEqual` و`dateEquals` مثل هذه القيم. وهي لا تقرأ النص بنفسها أبدًا، فضع قاعدة تاريخ على الحقل الذي تفحصه.

تبدأ كل رسالة بـ `The <attribute> field `.

| القاعدة | تنجح مع | `ruleName()` | الرسالة |
|---|---|---|---|
| `date()` | يوم مثل `2024-01-05`، أو `LocalDate` | `date` | must be a valid date. |
| `dateFormat(formatter, type)` | نص على صيغة الـ formatter | `date_format` | must match the expected date format. |
| `before(x)` | قيمة قبل `x` | `before` | must be a date before x. |
| `beforeOrEqual(x)` | قيمة قبل `x` أو تساويها | `before_or_equal` | must be a date before or equal to x. |
| `after(x)` | قيمة بعد `x` | `after` | must be a date after x. |
| `afterOrEqual(x)` | قيمة بعد `x` أو تساويها | `after_or_equal` | must be a date after or equal to x. |
| `dateEquals(x)` | قيمة تساوي `x` | `date_equals` | must be a date equal to x. |

و`x` هنا قيمة من `java.time` أو اسم حقل آخر. وتفشل `null` ما لم يكن للحقل [`nullable()`](rules.md#allows-null)، ولا يُفحص الحقل المفقود.

## date { #date }

تقبل `date()` صيغة نص واحدة فقط: أربعة أرقام للسنة ورقمان للشهر ورقمان لليوم، مثل `2024-01-05`، وتسمّي يومًا موجودًا. وتفشل السنة 0000. وتُحذف المسافات وعلامات الاتجاه من الطرفين. وتعطي `LocalDate`. ويمر الكائن `LocalDate` كما هو، ويفشل `LocalDateTime` أو `java.util.Date`، فلا يُقتطع أي وقت. ولأي صيغة أخرى استعمل [`dateFormat`](#date-format).

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator checked = new ValidatorFactory().make(
            Map.of("born", "1990-05-12"),
            Map.of("born", List.of(Rules.date())));
    checked.validated().get("born"); // 1990-05-12, a LocalDate

    Map<String, Object> input = Map.of("joined", "2024-2-9", "left", "2024-02-30");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("joined", List.of(Rules.date()));
    rules.put("left", List.of(Rules.date()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [joined, left]
    validator.getMessageBag().first("joined");
    // The joined field must be a valid date.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val checked = ValidatorFactory().make(
        mapOf("born" to "1990-05-12"),
        mapOf("born" to listOf(Rules.date())),
    )
    checked.validated()["born"] // 1990-05-12, a LocalDate

    val validator = ValidatorFactory().make(
        mapOf("joined" to "2024-2-9", "left" to "2024-02-30"),
        mapOf(
            "joined" to listOf(Rules.date()),
            "left" to listOf(Rules.date()),
        ),
    )
    validator.errors().fields() // [joined, left]
    validator.getMessageBag().first("joined")
    // The joined field must be a valid date.
    ```

## dateFormat { #date-format }

تأخذ `dateFormat(formatter, type)` كائن `java.time.format.DateTimeFormatter` والاستعلام الذي يعطي النوع الذي تريده، مثل `LocalDate::from`. والتحليل صارم دائمًا، فيفشل `30/02/2024`.

- اكتب السنة `uuuu`. مع التحليل الصارم تكون `yyyy` سنة ضمن حقبة (era) ولا تعطي تاريخًا من دونها، لذلك ترفض القاعدة مثل هذا الـ formatter بـ `IllegalArgumentException` حين تنشئها.
- أعطِ `Locale` حين يحوي النمط نصًا، مثل اسم شهر. ومن دونها تأخذ `ofPattern` لغة الجهاز الافتراضية.
- انتبه إلى حالة الأحرف. `DD` هو اليوم من السنة، و`MM` هو الشهر، حتى في `HH:MM`. ومثل هذا الـ formatter يقرأ بعض النصوص، فلا تستطيع القاعدة رفضه.

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeFormatter;
    import java.util.Locale;

    DateTimeFormatter slashes = DateTimeFormatter.ofPattern("dd/MM/uuuu", Locale.ROOT);
    DateTimeFormatter words = DateTimeFormatter.ofPattern("d MMMM uuuu", Locale.ENGLISH);

    Map<String, Object> input =
            Map.of("born", "12/05/1990", "signed", "3 March 2024", "paid", "30/02/2024");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("born", List.of(Rules.dateFormat(slashes, LocalDate::from)));
    rules.put("signed", List.of(Rules.dateFormat(words, LocalDate::from)));
    rules.put("paid", List.of(Rules.dateFormat(slashes, LocalDate::from)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [paid]
    validator.getMessageBag().first("paid");
    // The paid field must match the expected date format.
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import java.time.format.DateTimeFormatter
    import java.util.Locale

    val slashes = DateTimeFormatter.ofPattern("dd/MM/uuuu", Locale.ROOT)
    val words = DateTimeFormatter.ofPattern("d MMMM uuuu", Locale.ENGLISH)

    val validator = ValidatorFactory().make(
        mapOf("born" to "12/05/1990", "signed" to "3 March 2024", "paid" to "30/02/2024"),
        mapOf(
            "born" to listOf(Rules.dateFormat(slashes, LocalDate::from)),
            "signed" to listOf(Rules.dateFormat(words, LocalDate::from)),
            "paid" to listOf(Rules.dateFormat(slashes, LocalDate::from)),
        ),
    )
    validator.errors().fields() // [paid]
    validator.getMessageBag().first("paid")
    // The paid field must match the expected date format.
    ```

النوع الذي تسمّيه يقرر ما يبقى من النص. فالنمط الذي فيه وقت وتقرؤه `LocalDate::from` يُسقط الوقت دون فشل، فسمِّ `LocalDateTime` لتحتفظ به:

=== "Java"
    ```java
    import java.time.LocalDateTime;

    DateTimeFormatter minutes = DateTimeFormatter.ofPattern("dd/MM/uuuu HH:mm", Locale.ROOT);

    Validator validator = new ValidatorFactory().make(
            Map.of("at", "12/05/2024 09:30"),
            Map.of("at", List.of(Rules.dateFormat(minutes, LocalDateTime::from))));

    validator.validated().get("at"); // 2024-05-12T09:30
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDateTime

    val minutes = DateTimeFormatter.ofPattern("dd/MM/uuuu HH:mm", Locale.ROOT)

    val validator = ValidatorFactory().make(
        mapOf("at" to "12/05/2024 09:30"),
        mapOf("at" to listOf(Rules.dateFormat(minutes, LocalDateTime::from))),
    )

    validator.validated()["at"] // 2024-05-12T09:30
    ```

لا يُقتطع من الكائن شيء أبدًا: يمر كما هو حين يعيد الاستعلام قيمة من صنفه تساويه، ويفشل في غير ذلك.

الـ formatter يتبع المنصة، والمنصات تختلف في الإزاحات (offsets). فـ `DateTimeFormatter.ISO_OFFSET_DATE_TIME` يقرأ إزاحة بالساعات فقط، مثل `+02`، على JDK 17 ويرفضها على Android 9. أرسل `+02:00`. والنص الذي فيه إزاحة ومنطقة معًا، مثل `2024-10-27T02:30+01:00[Europe/Paris]`، قد يعطي لحظة أخرى على Android 9، فأرسل الإزاحة وحدها.

ومع formatter له منطقة زمنية، يفشل الوقت الذي تتخطاه الساعات عند بدء التوقيت الصيفي، إلا إذا ذكر النص إزاحته. والوقت الذي يتكرر عند انتهائه هو الأول من الاثنين.

## المقارنة بقيمة { #compare-value }

أعطِ الحقل `date()` أو `dateFormat`، بنوع القيمة التي تقارن بها. فالحقل الذي ليس له قاعدة تاريخ يحمل نصًا، والنص يفشل في المقارنة حتى لو بدا تاريخًا:

=== "Java"
    ```java
    Map<String, Object> input =
            Map.of("birthday", "2030-05-01", "visit", "2024-01-01", "closing", "2024-01-01");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("birthday", List.of(Rules.date(), Rules.before(LocalDate.of(2030, 1, 1))));
    rules.put("visit", List.of(Rules.date(), Rules.afterOrEqual(LocalDate.of(2024, 1, 1))));
    rules.put("closing", List.of(Rules.before(LocalDate.of(2030, 1, 1))));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [birthday, closing]
    validator.getMessageBag().first("closing");
    // The closing field must be a date before 2030-01-01.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("birthday" to "2030-05-01", "visit" to "2024-01-01", "closing" to "2024-01-01"),
        mapOf(
            "birthday" to listOf(Rules.date(), Rules.before(LocalDate.of(2030, 1, 1))),
            "visit" to listOf(Rules.date(), Rules.afterOrEqual(LocalDate.of(2024, 1, 1))),
            "closing" to listOf(Rules.before(LocalDate.of(2030, 1, 1))),
        ),
    )
    validator.errors().fields() // [birthday, closing]
    validator.getMessageBag().first("closing")
    // The closing field must be a date before 2030-01-01.
    ```

تُثبَّت القيمة حين تنشئ القاعدة. فالقاعدة المشتركة المصنوعة بـ `LocalDate.now()` تحتفظ بذلك اليوم، فأنشئ قاعدة جديدة لكل تشغيل يحتاج إلى تاريخ اليوم.

## المقارنة بحقل { #compare-field }

المعامل النصي هو دائمًا اسم حقل آخر. ويُقرأ الحقلان بقيمتيهما المحوّلتين، فأعطِ كليهما قاعدة تاريخ. وإذا كان الحقل الآخر مفقودًا فشلت المقارنة. فضع القاعدة على الحقل الذي قد يغيب: على `ends` الاختياري اكتب `after("starts")`، لا `before("ends")` على `starts`.

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("starts", List.of(Rules.date()));
    rules.put("ends", List.of(Rules.date(), Rules.after("starts")));

    ValidatorFactory factory = new ValidatorFactory();

    Validator open = factory.make(Map.of("starts", "2024-05-10"), rules);
    open.fails(); // false: ends is missing, so it is not checked

    Validator early = factory.make(
            Map.of("starts", "2024-05-10", "ends", "2024-05-01"), rules);
    early.getMessageBag().first("ends");
    // The ends field must be a date after starts.

    Validator alone = factory.make(Map.of("ends", "2024-05-20"), rules);
    alone.errors().fields(); // [ends]: there is no starts to compare with
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "starts" to listOf(Rules.date()),
        "ends" to listOf(Rules.date(), Rules.after("starts")),
    )

    val factory = ValidatorFactory()

    val open = factory.make(mapOf("starts" to "2024-05-10"), rules)
    open.fails() // false: ends is missing, so it is not checked

    val early = factory.make(
        mapOf("starts" to "2024-05-10", "ends" to "2024-05-01"), rules)
    early.getMessageBag().first("ends")
    // The ends field must be a date after starts.

    val alone = factory.make(mapOf("ends" to "2024-05-20"), rules)
    alone.errors().fields() // [ends]: there is no starts to compare with
    ```

النص الذي هو تاريخ، مثل `before("2024-01-01")`، يرمي `IllegalArgumentException`، وكذلك `now` و`today` و`tomorrow` و`yesterday`: أعطِ `LocalDate` لتقارن بيوم. وترمز `*` في الاسم إلى العنصر نفسه الذي في [مفتاح القاعدة](nested-data.md#wildcards).

## الأنواع التي تُقارن { #types }

- `Instant` و`OffsetDateTime` و`ZonedDateTime` يقارن بعضها ببعض، حسب اللحظة التي تسمّيها.
- `LocalDate` و`LocalDateTime` و`LocalTime` و`YearMonth` و`Year` تُقارن بنوعها فقط.

وأجزاء الثانية تُحتسب. وتفشل الأنواع المختلفة، مثل تاريخ ولحظة (instant).

=== "Java"
    ```java
    import java.time.Instant;
    import java.time.OffsetDateTime;

    Validator validator = new ValidatorFactory().make(
            Map.of("at", "2024-01-05T12:00:00+02:00"),
            Map.of("at", List.of(
                    Rules.dateFormat(DateTimeFormatter.ISO_OFFSET_DATE_TIME, OffsetDateTime::from),
                    Rules.dateEquals(Instant.parse("2024-01-05T10:00:00Z")))));

    validator.fails(); // false
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Instant
    import java.time.OffsetDateTime

    val validator = ValidatorFactory().make(
        mapOf("at" to "2024-01-05T12:00:00+02:00"),
        mapOf("at" to listOf(
            Rules.dateFormat(DateTimeFormatter.ISO_OFFSET_DATE_TIME, OffsetDateTime::from),
            Rules.dateEquals(Instant.parse("2024-01-05T10:00:00Z")),
        )),
    )

    validator.fails() // false
    ```

## الأخطاء { #errors }

هذه ترمي حين تنشئ القاعدة: المعاملات `null` تعطي `NullPointerException`؛ والـ formatter الذي لا يمكن أن يعطي النوع المسمّى، والقيمة من نوع لا يُقارن، واسم الحقل الذي هو نص تاريخ أو فيه مقطع فارغ، تعطي `IllegalArgumentException`. و`date()` و`dateFormat` قاعدتا نوع، فتحمل القائمة إحداهما ولا قاعدة نوع أخرى. وقواعد المقارنة تعمل على حقل، لذلك ترفضها [`after`](validator.md#after) بالرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md).
