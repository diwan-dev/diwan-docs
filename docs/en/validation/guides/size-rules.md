# Size rules { #size-rules }

These rules check how big a value is and how a number is written: `size`, `min`, `max`, `between`,
`gt`, `gte`, `lt`, `lte`, `decimal`, `digits`, `digitsBetween`, `maxDigits`, `minDigits` and
`multipleOf`. Each checks the value that the [type rule](type-rules.md) of its field gives, and that
is the value `validated()` returns. So put the type rule beside it.

## Add the type rule { #type-rule }

A client often sends a number as text. Without a type rule the text `"25"` is text, and `min(18)`
measures its length, which is 2. With `integer()` the rule gets the number 25. For example:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator noType = new ValidatorFactory().make(
            Map.of("age", "25"),
            Map.of("age", List.of(Rules.min(18))));
    noType.getMessageBag().first("age");
    // The age field must be at least 18 characters.

    Validator typed = new ValidatorFactory().make(
            Map.of("age", "25"),
            Map.of("age", List.of(Rules.integer(), Rules.min(18))));
    typed.validated(); // {age=25}, a Long
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val noType = ValidatorFactory().make(
        mapOf("age" to "25"),
        mapOf("age" to listOf(Rules.min(18))),
    )
    noType.getMessageBag().first("age")
    // The age field must be at least 18 characters.

    val typed = ValidatorFactory().make(
        mapOf("age" to "25"),
        mapOf("age" to listOf(Rules.integer(), Rules.min(18))),
    )
    typed.validated() // {age=25}, a Long
    ```

## size, min, max and between { #size }

What is measured depends on the value the rule gets:

| Value | Measured |
|---|---|
| a number | its value |
| a text | its [number of characters](#text-length) |
| a list | its number of items |
| a map | its number of entries |
| anything else, such as a boolean or `null` | nothing: the field fails |

| Rule | Passes when the size | Message for a number | For a text | For a list or map |
|---|---|---|---|---|
| `size(3)` | is exactly 3 | must be 3. | must be 3 characters. | must contain 3 items. |
| `min(3)` | is 3 or more | must be at least 3. | must be at least 3 characters. | must have at least 3 items. |
| `max(3)` | is 3 or less | must not be greater than 3. | must not be greater than 3 characters. | must not have more than 3 items. |
| `between(1, 3)` | is 1 to 3, both included | must be between 1 and 3. | must be between 1 and 3 characters. | must have between 1 and 3 items. |

Every message starts with `The <attribute> field `. A value without a size fails with
`The <attribute> field must be a number, a text, a list or a map.` So do `NaN`, infinity and a number
with more than 1000 digits or a scale beyond 1000. The rule names are `size`, `min`, `max` and
`between`.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("name", "Al", "count", "7", "tags", List.of("a", "b", "c"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.string(), Rules.min(3)));
    rules.put("count", List.of(Rules.integer(), Rules.between(1, 5)));
    rules.put("tags", List.of(Rules.list(), Rules.max(2)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [name, count, tags]
    validator.getMessageBag().first("name");
    // The name field must be at least 3 characters.
    validator.getMessageBag().first("count");
    // The count field must be between 1 and 5.
    validator.getMessageBag().first("tags");
    // The tags field must not have more than 2 items.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("name" to "Al", "count" to "7", "tags" to listOf("a", "b", "c")),
        mapOf(
            "name" to listOf(Rules.string(), Rules.min(3)),
            "count" to listOf(Rules.integer(), Rules.between(1, 5)),
            "tags" to listOf(Rules.list(), Rules.max(2)),
        ),
    )
    validator.errors().fields() // [name, count, tags]
    validator.getMessageBag().first("name")
    // The name field must be at least 3 characters.
    validator.getMessageBag().first("count")
    // The count field must be between 1 and 5.
    validator.getMessageBag().first("tags")
    // The tags field must not have more than 2 items.
    ```

A bound is a `long` or a `BigDecimal`. Kotlin takes a literal such as `5` as a `long`; for an `Int`
variable call `toLong()`. `between` with a minimum greater than the maximum throws
`IllegalArgumentException`.

## Text length { #text-length }

The length of a text counts characters, as Unicode code points: a letter is 1, and so is an emoji
made of one code point, such as 🙂. An emoji built from several code points counts each of them.
`new ValidatorFactory().withCodePointLength(false)` counts as Java's `String.length()` does, where
such an emoji is 2. See [the validator](validator.md#text-length). For example:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("nickname", "🙂🙂");
    Map<String, List<ValidationRule>> rules = Map.of("nickname", List.of(Rules.string(), Rules.max(3)));

    Validator byCodePoints = new ValidatorFactory().make(input, rules);
    byCodePoints.fails(); // false, the length is 2

    Validator byUnits = new ValidatorFactory().withCodePointLength(false).make(input, rules);
    byUnits.getMessageBag().first("nickname");
    // The nickname field must not be greater than 3 characters.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf("nickname" to "🙂🙂")
    val rules = mapOf("nickname" to listOf(Rules.string(), Rules.max(3)))

    val byCodePoints = ValidatorFactory().make(input, rules)
    byCodePoints.fails() // false, the length is 2

    val byUnits = ValidatorFactory().withCodePointLength(false).make(input, rules)
    byUnits.getMessageBag().first("nickname")
    // The nickname field must not be greater than 3 characters.
    ```

## gt, gte, lt and lte { #compare }

These four compare the size of the field with a number, or with the size of another field. They
measure as [`size`](#size) does.

`gt(5)` takes a number. `gt("other")` takes the name of a field. A `String` is always a field name,
also `"5"`.

| Rule | Passes when the size is | Message for a number | For a text | For a list or map |
|---|---|---|---|---|
| `gt(3)` | greater than 3 | must be greater than 3. | must be greater than 3 characters. | must have more than 3 items. |
| `gte(3)` | 3 or more | must be greater than or equal to 3. | must be greater than or equal to 3 characters. | must have 3 items or more. |
| `lt(3)` | less than 3 | must be less than 3. | must be less than 3 characters. | must have less than 3 items. |
| `lte(3)` | 3 or less | must be less than or equal to 3. | must be less than or equal to 3 characters. | must not have more than 3 items. |

With a field, the message is the same for every kind of value, such as
`The <attribute> field must be greater than other.`, and the four are
`must be greater than`, `must be greater than or equal to`, `must be less than` and
`must be less than or equal to`, each followed by the name you gave. The rule names are `gt`, `gte`,
`lt` and `lte`.

Both fields are read as their type rules cast them, and both must be of one kind: two numbers, two
texts, or two that are each a list or a map. A missing other field, a failed cast, a `null` on either
side and two different kinds all fail. So give both fields the same type rule. Without it, `"9"` and
`"10"` are texts and are compared by their lengths, 1 and 2.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("min_price", "10", "max_price", "8", "quantity", "0");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("min_price", List.of(Rules.numeric(), Rules.gte(0)));
    rules.put("max_price", List.of(Rules.numeric(), Rules.gt("min_price")));
    rules.put("quantity", List.of(Rules.integer(), Rules.gt(0)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [max_price, quantity]
    validator.getMessageBag().first("max_price");
    // The max_price field must be greater than min_price.
    validator.getMessageBag().first("quantity");
    // The quantity field must be greater than 0.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("min_price" to "10", "max_price" to "8", "quantity" to "0"),
        mapOf(
            "min_price" to listOf(Rules.numeric(), Rules.gte(0)),
            "max_price" to listOf(Rules.numeric(), Rules.gt("min_price")),
            "quantity" to listOf(Rules.integer(), Rules.gt(0)),
        ),
    )
    validator.errors().fields() // [max_price, quantity]
    validator.getMessageBag().first("max_price")
    // The max_price field must be greater than min_price.
    validator.getMessageBag().first("quantity")
    // The quantity field must be greater than 0.
    ```

A `*` in the name stands for the same item as in the rule key, as in `items.*.min`.

## decimal { #decimal }

`decimal(2)` asks for exactly 2 decimal places, and `decimal(2, 4)` for 2 to 4. The messages are
`The <attribute> field must have 2 decimal places.` and
`The <attribute> field must have 2-4 decimal places.`, and the rule name is `decimal`.

The places are those of the value the rule gets, trailing zeros included: `"1.50"` has two, also
after `numeric()`. A `Double` keeps no trailing zeros, so the Java number `1.50` has one. After
`integer()` there are none. The value is a Java number, or a text read as
[number text](type-rules.md#number-text) with the digits `0` to `9`. Any other value, and a number
over the size limit of 1000, fails.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("price", "19.9", "weight", "1.50", "rate", "0.125");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("price", List.of(Rules.numeric(), Rules.decimal(2)));
    rules.put("weight", List.of(Rules.numeric(), Rules.decimal(2)));
    rules.put("rate", List.of(Rules.numeric(), Rules.decimal(0, 2)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [price, rate]
    validator.getMessageBag().first("price");
    // The price field must have 2 decimal places.
    validator.getMessageBag().first("rate");
    // The rate field must have 0-2 decimal places.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("price" to "19.9", "weight" to "1.50", "rate" to "0.125"),
        mapOf(
            "price" to listOf(Rules.numeric(), Rules.decimal(2)),
            "weight" to listOf(Rules.numeric(), Rules.decimal(2)),
            "rate" to listOf(Rules.numeric(), Rules.decimal(0, 2)),
        ),
    )
    validator.errors().fields() // [price, rate]
    validator.getMessageBag().first("price")
    // The price field must have 2 decimal places.
    validator.getMessageBag().first("rate")
    // The rate field must have 0-2 decimal places.
    ```

A negative count, or a minimum over the maximum, throws `IllegalArgumentException`.

## digits, digitsBetween, maxDigits and minDigits { #digits }

These four count digits. The message starts with `The <attribute> field `.

| Rule | Passes with | `ruleName()` | Message |
|---|---|---|---|
| `digits(3)` | exactly 3 digits | `digits` | must be 3 digits. |
| `digitsBetween(3, 5)` | 3 to 5 digits | `digits_between` | must be between 3 and 5 digits. |
| `maxDigits(5)` | digits, at most 5 | `max_digits` | must not have more than 5 digits. |
| `minDigits(3)` | digits, at least 3 | `min_digits` | must have at least 3 digits. |

A text must hold only `0` to `9`: a sign, a point, a space or empty text fails, and leading zeros
count. A number must be whole, not negative and of at most 1000 digits, and is counted by its value,
so 0 has one digit.

With `integer()`, the text `"007"` is the number 7, which has one digit, so `digits(3)` fails:
`validated()` would give back 7. A code with leading zeros is text: use `string()`.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("code", "007", "number", "007", "zip", "123");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("code", List.of(Rules.string(), Rules.digits(3)));
    rules.put("number", List.of(Rules.integer(), Rules.digits(3)));
    rules.put("zip", List.of(Rules.string(), Rules.digitsBetween(4, 5)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [number, zip]
    validator.getMessageBag().first("number");
    // The number field must be 3 digits.
    validator.getMessageBag().first("zip");
    // The zip field must be between 4 and 5 digits.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "007", "number" to "007", "zip" to "123"),
        mapOf(
            "code" to listOf(Rules.string(), Rules.digits(3)),
            "number" to listOf(Rules.integer(), Rules.digits(3)),
            "zip" to listOf(Rules.string(), Rules.digitsBetween(4, 5)),
        ),
    )
    validator.errors().fields() // [number, zip]
    validator.getMessageBag().first("number")
    // The number field must be 3 digits.
    validator.getMessageBag().first("zip")
    // The zip field must be between 4 and 5 digits.
    ```

A negative count, or a minimum over the maximum, throws `IllegalArgumentException`.

## multipleOf { #multiple-of }

`multipleOf(5)` asks for an exact multiple of 5, with no rounding. The value must be a Java number,
so add `numeric()` or `integer()` for a field that holds text. The message is
`The <attribute> field must be a multiple of 5.`, and the rule name is `multiple_of`.

=== "Java"
    ```java
    import java.math.BigDecimal;

    Map<String, Object> input = Map.of("quantity", "12", "price", "0.15");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("quantity", List.of(Rules.integer(), Rules.multipleOf(5)));
    rules.put("price", List.of(Rules.numeric(), Rules.multipleOf(new BigDecimal("0.05"))));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [quantity]
    validator.getMessageBag().first("quantity");
    // The quantity field must be a multiple of 5.
    ```
=== "Kotlin"
    ```kotlin
    import java.math.BigDecimal

    val validator = ValidatorFactory().make(
        mapOf("quantity" to "12", "price" to "0.15"),
        mapOf(
            "quantity" to listOf(Rules.integer(), Rules.multipleOf(5)),
            "price" to listOf(Rules.numeric(), Rules.multipleOf(BigDecimal("0.05"))),
        ),
    )
    validator.errors().fields() // [quantity]
    validator.getMessageBag().first("quantity")
    // The quantity field must be a multiple of 5.
    ```

The divisor is a `long` or a `BigDecimal`. A divisor of zero, with more than 1000 digits or with a
scale beyond 1000 throws `IllegalArgumentException`.

`multipleOf` gives a `MultipleOfRule`. Its size limit is `MultipleOfRule.DEFAULT_MAX_LIMIT` (1000):
a number with more significant digits, or with a larger scale, fails. `withMaxLimit(int)` returns a
rule with another limit, `maxLimit()` reads it, and a limit below 1 throws
`IllegalArgumentException`.

## Null, empty and missing { #null-empty }

- A `null` fails, unless the field allows it with
  [`Rules.nullable()`](rules.md#allows-null). For the size rules its message is the one for a value
  without a size.
- Empty and blank text are checked like any other text: `""` has the size 0, so `min(1)` fails it.
  `nullable()` does not cover empty text.
- A missing field is not checked. Add [`required()`](presence-rules.md#basic) to ask for it.

## Errors { #errors }

A rule of this page works on a field, so [`after`](validator.md#after) refuses it with
[`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). So does a field name in `gt`, `gte`,
`lt` or `lte` with more stars than the rule key. A `null` argument throws `NullPointerException`, and
an empty field name, or one with an empty segment, throws `IllegalArgumentException`.
