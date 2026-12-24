# Date rules { #date-rules }

`date()` and `dateFormat` are [type rules](type-rules.md): they read a text and turn it into a
`java.time` value, which `validated()` returns. `before`, `beforeOrEqual`, `after`, `afterOrEqual`
and `dateEquals` compare such values. They never read text themselves, so put a date rule on the
field they check.

Every message starts with `The <attribute> field `.

| Rule | Passes with | `ruleName()` | Message |
|---|---|---|---|
| `date()` | a day such as `2024-01-05`, or a `LocalDate` | `date` | must be a valid date. |
| `dateFormat(formatter, type)` | a text in the form of the formatter | `date_format` | must match the expected date format. |
| `before(x)` | a value before `x` | `before` | must be a date before x. |
| `beforeOrEqual(x)` | a value before or equal to `x` | `before_or_equal` | must be a date before or equal to x. |
| `after(x)` | a value after `x` | `after` | must be a date after x. |
| `afterOrEqual(x)` | a value after or equal to `x` | `after_or_equal` | must be a date after or equal to x. |
| `dateEquals(x)` | a value equal to `x` | `date_equals` | must be a date equal to x. |

Here `x` is a `java.time` value or the name of another field. A `null` fails unless the field has
[`nullable()`](rules.md#allows-null), and a missing field is not checked.

## date { #date }

`date()` takes one text form only: four digits of the year, two of the month and two of the day, such
as `2024-01-05`, naming a day that exists. A year 0000 fails. Whitespace and direction marks at both
ends are dropped. It gives a `LocalDate`. A `LocalDate` object passes as it is, and a
`LocalDateTime` or a `java.util.Date` fails, so no time is cut off. For any other form, use
[`dateFormat`](#date-format).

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

`dateFormat(formatter, type)` takes a `java.time.format.DateTimeFormatter` and the query that gives
the type you want, such as `LocalDate::from`. Parsing is always strict, so `30/02/2024` fails.

- Write the year as `uuuu`. With strict parsing, `yyyy` is a year of an era and gives no date without
  one, so the rule refuses such a formatter with `IllegalArgumentException` when you make it.
- Give a `Locale` when the pattern has text, such as the name of a month. Without one,
  `ofPattern` takes the default locale of the machine.
- Watch the case of the letters. `DD` is the day of the year, and `MM` is the month, also in
  `HH:MM`. Such a formatter reads some texts, so the rule cannot refuse it.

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

The type you name decides what is kept of a text. A pattern with a time read by `LocalDate::from`
drops the time without a failure, so name `LocalDateTime` to keep it:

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

An object is never cut: it passes as it is when the query gives back an equal value of its class,
and otherwise fails.

A formatter belongs to the platform, and platforms differ on offsets.
`DateTimeFormatter.ISO_OFFSET_DATE_TIME` reads an offset of hours only, such as `+02`, on JDK 17 and
refuses it on Android 9. Send `+02:00`. A text with an offset and a zone, such as
`2024-10-27T02:30+01:00[Europe/Paris]`, can give another moment on Android 9, so send the offset
alone.

With a formatter that has a zone, a time that the clocks skip when summer time starts fails, unless
the text gives its offset. A time that occurs twice when it ends is the first of the two.

## Compare with a value { #compare-value }

Give the field `date()` or `dateFormat`, with the type of the value you compare with. A field without
a date rule holds text, and text fails a comparison even when it looks like a date:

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

The value is fixed when you make the rule. A shared rule made with `LocalDate.now()` keeps that day,
so make a new rule for each run that needs today.

## Compare with a field { #compare-field }

A text argument is always the name of another field. Both fields are read as their cast values, so
give both a date rule. A missing other field fails the comparison. So put the rule on the field that
may be missing: on an optional `ends`, write `after("starts")`, not `before("ends")` on `starts`.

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

A text that is a date, such as `before("2024-01-01")`, throws `IllegalArgumentException`, and so do
`now`, `today`, `tomorrow` and `yesterday`: give a `LocalDate` to compare with a day. A `*` in the
name stands for the same item as in the [rule key](nested-data.md#wildcards).

## Which types compare { #types }

- `Instant`, `OffsetDateTime` and `ZonedDateTime` compare with each other, by the instant they name.
- `LocalDate`, `LocalDateTime`, `LocalTime`, `YearMonth` and `Year` compare with their own type only.

Fractions of a second count. Unlike types, such as a date and an instant, fail.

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

## Errors { #errors }

These throw when you make the rule: `null` arguments give `NullPointerException`; a formatter that
can never give the named type, a value of a type that does not compare, and a field name that is date
text or has an empty segment give `IllegalArgumentException`. `date()` and `dateFormat` are type
rules, so a list holds one of them and no other type rule. The comparison rules work on a field, so
[`after`](validator.md#after) refuses them with
[`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md).