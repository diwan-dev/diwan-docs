# Type rules { #type-rules }

A type rule checks what kind of value a field holds. Diwan Validation ships nine of them, and
`Rules` gives them all: `string()`, `integer()`, `numeric()`, `booleanValue()`, `array()`, `list()`,
`arrayKeys(...)`, `date()` and `dateFormat(...)`. Use one when a field must be text, a number, a
boolean, a map, a list or a date. The last two have [their own page](date-rules.md). They check the type
only. To check the value itself, add a [size](size-rules.md), [set](set-rules.md) or
[text](text-rules.md) rule, or [write a rule](rules.md).

## What a type rule does { #what }

A type rule checks the value and turns it into one type. It runs before the other rules of its
list, wherever you put it. The other rules get the typed value, and `validated()` returns it. When
the type check fails, the other rules of that list are skipped for the field. An
[implicit rule](rules.md#implicit) is different: it runs first, with the input value.

A rule list holds one type rule at most. `arrayKeys(...)` already checks that the value is a map,
so it stands alone, without `array()`. Two type rules in one list make `make` throw
`DiwanContractsValidationTypeRuleDuplicateException`.

| Rule | Accepts | `validated()` holds | `ruleName()` |
|---|---|---|---|
| `Rules.string()` | a `String` | the same `String` | `string` |
| `Rules.integer()` | a whole number, as text or a Java number | a `Long` | `integer` |
| `Rules.numeric()` | a number, as text or a Java number | a `BigDecimal` | `numeric` |
| `Rules.booleanValue()` | `true`, `false` and their exact forms | a `Boolean` | `boolean` |
| `Rules.array()` | a map or a list | the map or list | `array` |
| `Rules.list()` | a list | the list | `list` |
| `Rules.arrayKeys(...)` | a map with only the named keys | the map | `array_keys` |
| [`Rules.date()`](date-rules.md#date) | a day such as `2024-01-05` | a `LocalDate` | `date` |
| [`Rules.dateFormat(...)`](date-rules.md#date-format) | a text in the form of a formatter | the named type | `date_format` |

A rule object never changes. You can share it between rule lists, validators and threads.

## string { #string }

`Rules.string()` accepts a `String` and keeps it as it is, empty and blank text included. Every
other value fails: a number, a `Character`, a `StringBuilder`, a map and `null`. For example:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator passes = new ValidatorFactory().make(
            Map.of("name", "Ali"),
            Map.of("name", List.of(Rules.string())));
    passes.validated(); // {name=Ali}

    Validator fails = new ValidatorFactory().make(
            Map.of("name", 5),
            Map.of("name", List.of(Rules.string())));
    fails.errors().field("name").first().get().message();
    // The name field must be a string.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val passes = ValidatorFactory().make(
        mapOf("name" to "Ali"),
        mapOf("name" to listOf(Rules.string())),
    )
    passes.validated() // {name=Ali}

    val fails = ValidatorFactory().make(
        mapOf("name" to 5),
        mapOf("name" to listOf(Rules.string())),
    )
    fails.errors().field("name").first().get().message()
    // The name field must be a string.
    ```

## integer { #integer }

`Rules.integer()` accepts a whole number and returns a `Long`. It reads text such as `"42"`; see
[Number text](#number-text). It also accepts a whole `Byte`, `Short`, `Integer`, `Long`,
`BigInteger`, `BigDecimal`, `Float` or `Double`; see [Typed numbers](#typed-numbers). Every other
value fails.

A value that is not a whole number fails with `The <attribute> field must be an integer.` A number
outside the range of a `Long` fails with `The <attribute> field is outside the supported range.`
For an `Int`, pass the result to `Math.toIntExact`. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("quantity", "42"),
            Map.of("quantity", List.of(Rules.integer())));
    passes.validated(); // {quantity=42}, a Long

    Validator fails = new ValidatorFactory().make(
            Map.of("quantity", "4.5"),
            Map.of("quantity", List.of(Rules.integer())));
    fails.errors().field("quantity").first().get().message();
    // The quantity field must be an integer.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("quantity" to "42"),
        mapOf("quantity" to listOf(Rules.integer())),
    )
    passes.validated() // {quantity=42}, a Long

    val fails = ValidatorFactory().make(
        mapOf("quantity" to "4.5"),
        mapOf("quantity" to listOf(Rules.integer())),
    )
    fails.errors().field("quantity").first().get().message()
    // The quantity field must be an integer.
    ```

## numeric { #numeric }

`Rules.numeric()` accepts a number and returns a `BigDecimal`. It reads text such as `"19.99"`;
see [Number text](#number-text). It also accepts a `Byte`, `Short`, `Integer`, `Long`,
`BigInteger`, `BigDecimal`, `Float` or `Double`; see [Typed numbers](#typed-numbers). Every other
value fails, with `The <attribute> field must be a number.` A number over the
[size limit](#size-limit) fails with `The <attribute> field is outside the supported range.`

Text keeps its decimal places: `"05.50"` gives 5.50. `BigDecimal.equals` sees 5.50 and 5.5 as
different, so compare values with `compareTo`. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("price", "19.99"),
            Map.of("price", List.of(Rules.numeric())));
    passes.validated(); // {price=19.99}, a BigDecimal

    Validator fails = new ValidatorFactory().make(
            Map.of("price", "cheap"),
            Map.of("price", List.of(Rules.numeric())));
    fails.errors().field("price").first().get().message();
    // The price field must be a number.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("price" to "19.99"),
        mapOf("price" to listOf(Rules.numeric())),
    )
    passes.validated() // {price=19.99}, a BigDecimal

    val fails = ValidatorFactory().make(
        mapOf("price" to "cheap"),
        mapOf("price" to listOf(Rules.numeric())),
    )
    fails.errors().field("price").first().get().message()
    // The price field must be a number.
    ```

## booleanValue { #boolean }

`Rules.booleanValue()` accepts a boolean and returns a `Boolean`. `true`, the number 1 and the exact
text `"true"` or `"1"` give `true`. `false`, the number 0 and the exact text `"false"` or `"0"` give
`false`. Every other value fails, with `The <attribute> field must be true or false.`: `null`,
empty and blank text, `"yes"`, `"on"`, `"TRUE"`, text with spaces around it, the number 2, a map and
a list included.

Only the cast value changes. Conditions and the [comparison rules](comparison-rules.md) still read
the value as it was sent. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("active", "1"),
            Map.of("active", List.of(Rules.booleanValue())));
    passes.validated(); // {active=true}, a Boolean

    Validator fails = new ValidatorFactory().make(
            Map.of("active", "yes"),
            Map.of("active", List.of(Rules.booleanValue())));
    fails.errors().field("active").first().get().message();
    // The active field must be true or false.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("active" to "1"),
        mapOf("active" to listOf(Rules.booleanValue())),
    )
    passes.validated() // {active=true}, a Boolean

    val fails = ValidatorFactory().make(
        mapOf("active" to "yes"),
        mapOf("active" to listOf(Rules.booleanValue())),
    )
    fails.errors().field("active").first().get().message()
    // The active field must be true or false.
    ```

## array { #array }

`Rules.array()` accepts a `Map` or a `List`, empty ones too, and keeps its shape: a map stays a
map and a list stays a list. Every other value fails, such as text, a `Set`, a Java array and
`null`. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags", List.of(Rules.array())));
    passes.validated(); // {tags=[new, sale]}

    Validator fails = new ValidatorFactory().make(
            Map.of("tags", "new"),
            Map.of("tags", List.of(Rules.array())));
    fails.errors().field("tags").first().get().message();
    // The tags field must be an array.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags" to listOf(Rules.array())),
    )
    passes.validated() // {tags=[new, sale]}

    val fails = ValidatorFactory().make(
        mapOf("tags" to "new"),
        mapOf("tags" to listOf(Rules.array())),
    )
    fails.errors().field("tags").first().get().message()
    // The tags field must be an array.
    ```

## list { #list }

`Rules.list()` accepts a `List`, an empty one too. Every other value fails, a map included, even a
map with the keys `"0"` and `"1"`. A `Set`, a Java array, text and `null` fail too. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags", List.of(Rules.list())));
    passes.validated(); // {tags=[new, sale]}

    Validator fails = new ValidatorFactory().make(
            Map.of("tags", Map.of("0", "new")),
            Map.of("tags", List.of(Rules.list())));
    fails.errors().field("tags").first().get().message();
    // The tags field must be a list.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags" to listOf(Rules.list())),
    )
    passes.validated() // {tags=[new, sale]}

    val fails = ValidatorFactory().make(
        mapOf("tags" to mapOf("0" to "new")),
        mapOf("tags" to listOf(Rules.list())),
    )
    fails.errors().field("tags").first().get().message()
    // The tags field must be a list.
    ```

## arrayKeys { #array-keys }

`Rules.arrayKeys("city", "zip")` accepts a `Map` whose keys are all among the names you give. A
name that the map does not have is fine, and an empty map passes. A map with any other key fails
once, with `The <attribute> field has keys that are not allowed.` The message does not list the
keys. A key that is not a `String`, such as the number 1, fails the same way, and so does a `null`
key. A value that is not a map, a list included, fails with `The <attribute> field must be a map.`

Give at least one name: the signature is `arrayKeys(first, more...)`, so a call without a name does
not compile. A `null` name
throws `NullPointerException`. For example:

=== "Java"
    ```java
    Validator passes = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs")),
            Map.of("address", List.of(Rules.arrayKeys("city", "zip"))));
    passes.validated(); // {address={city=Homs}}

    Validator fails = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs", "country", "SY")),
            Map.of("address", List.of(Rules.arrayKeys("city", "zip"))));
    fails.errors().field("address").first().get().message();
    // The address field has keys that are not allowed.
    ```
=== "Kotlin"
    ```kotlin
    val passes = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs")),
        mapOf("address" to listOf(Rules.arrayKeys("city", "zip"))),
    )
    passes.validated() // {address={city=Homs}}

    val fails = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs", "country" to "SY")),
        mapOf("address" to listOf(Rules.arrayKeys("city", "zip"))),
    )
    fails.errors().field("address").first().get().message()
    // The address field has keys that are not allowed.
    ```

## Number text { #number-text }

`integer()` and `numeric()` read text in one form: an optional `+` or `-`, then digits.
`numeric()` also allows one point, with a digit on at least one side. Spaces, other whitespace and
the text direction marks U+200E, U+200F and U+061C are dropped at both ends only. A mark inside
the number makes the text fail, because it could show a different number than the one read.

| Text | `integer()` | `numeric()` |
|---|---|---|
| `"05"` | 5 | 5 |
| `"+5"` | 5 | 5 |
| `" 5 "` | 5 | 5 |
| `".5"` | fails | 0.5 |
| `"5."` | fails | 5 |
| `"1e3"` | fails | fails |
| `"5.0"` | fails | 5.0 |
| `""` or `"   "` | fails | fails |

A number drops its leading zeros. A code such as `"007"`, a postal code or a phone number is text:
use `string()` for it.

## Typed numbers { #typed-numbers }

The input may already hold a Java number, for example from a JSON reader.

| Value | `integer()` | `numeric()` |
|---|---|---|
| `5.0` (`Double`) | 5 | 5 |
| `5.5` (`Double`) | fails | 5.5 |
| `19.99` (`Double`) | fails | 19.99 |
| `19.99f` (`Float`) | fails | 19.99 |
| `true` | fails | fails |
| `NaN` or infinity | fails | fails |

A `Float` or `Double` with a fraction becomes a short decimal that reads back as the same number,
so `19.99` stays 19.99. For example:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("price", 19.99f),
            Map.of("price", List.of(Rules.numeric())));
    validator.validated(); // {price=19.99}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("price" to 19.99f),
        mapOf("price" to listOf(Rules.numeric())),
    )
    validator.validated() // {price=19.99}
    ```

## Digits of other scripts { #unicode-digits }

By default, number text may use only the digits `0` to `9`. `withUnicodeDigits()` returns a rule
that also accepts the decimal digits of other scripts, for example Arabic-Indic digits. It works
on `integer()` and `numeric()`. All digits of one number must come from the same set of ten.

It changes the digits only. The sign is still `+` or `-`, and the point is still `.`. The Arabic
decimal separator and the minus sign U+2212 fail.

Some digits of other scripts look like different ASCII digits, so show the value from
`validated()`, not the input text. For example:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("quantity", "٤٢"),
            Map.of("quantity", List.of(Rules.integer().withUnicodeDigits())));
    validator.validated(); // {quantity=42}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("quantity" to "٤٢"),
        mapOf("quantity" to listOf(Rules.integer().withUnicodeDigits())),
    )
    validator.validated() // {quantity=42}
    ```

## Size limit { #size-limit }

A very long number can use much time and memory. `numeric()` therefore has a size limit, which
protects your application from huge input. It is not a rule about the value: a price under the
limit may still be far too high for your application.

The limit counts three things:

- For text: the characters as they came in, outer spaces and direction marks included.
- For a Java number: its significant digits.
- For a Java number: its scale, on either side of zero. `0.0000001` has a scale of 7.

The default is 1000, the value of `NumericRule.DEFAULT_MAX_LIMIT`. `withMaxLimit` returns a new
rule with another limit, and `maxLimit()` returns the limit in force. A limit below 1 throws
`IllegalArgumentException`. `withMaxLimit` and `withUnicodeDigits()` keep each other's setting.
The time to read a number grows much faster than its length, so keep the limit in the thousands.
For example:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.rule.NumericRule;

    NumericRule price = Rules.numeric().withMaxLimit(6);
    price.maxLimit(); // 6

    Validator validator = new ValidatorFactory().make(
            Map.of("price", "1234567"),
            Map.of("price", List.of(price)));
    validator.errors().field("price").first().get().message();
    // The price field is outside the supported range.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.rule.NumericRule

    val price: NumericRule = Rules.numeric().withMaxLimit(6)
    price.maxLimit() // 6

    val validator = ValidatorFactory().make(
        mapOf("price" to "1234567"),
        mapOf("price" to listOf(price)),
    )
    validator.errors().field("price").first().get().message()
    // The price field is outside the supported range.
    ```

`integer()` has no `withMaxLimit`. A `Long` limits its value already, and text of more than 1000
characters fails as outside the supported range.

## Null and missing fields { #null-missing }

A missing field is skipped: the built-in type rules are not implicit. A present `null` fails with
the type message. To allow it, add [`Rules.nullable()`](rules.md#allows-null) to the rule list; then
the type rule is not called and `validated()` keeps `null`. Empty text is not `null`, so it is still
checked. To require the
field or a value for it, add a [presence rule](presence-rules.md), such as `Rules.required()`.

## A parent and the rules below it { #parents }

A type rule can check a parent, while other rules check the fields below it. The parent is checked
as it was sent. When a parent has rules below it, `validated()` returns only the children that have
rules, whatever the parent's type rule is. See [Nested data](nested-data.md#validated).
For example:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items", List.of(Rules.list()));
    rules.put("items.*.price", List.of(Rules.numeric()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("price", "19.99", "note", "gift"))),
            rules);
    validator.validated(); // {items=[{price=19.99}]}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("price" to "19.99", "note" to "gift"))),
        mapOf(
            "items" to listOf(Rules.list()),
            "items.*.price" to listOf(Rules.numeric()),
        ),
    )
    validator.validated() // {items=[{price=19.99}]}
    ```

So `arrayKeys(...)` on a parent refuses an extra key, but a named key comes back only when it has a
rule of its own. To get the whole map back, give the parent no rules below it.

## Errors { #errors }

A type rule reports a failure like any other rule; `validate()` and `validated()` then raise
`VALIDATION_FAILED`. Two type rules in one rule list raise `VALIDATION_TYPE_RULE_DUPLICATE` from
`make` and `sometimes`. The messages never hold the value. To write your own text,
use the [message key](../reference/message-keys.md) of the failure. `integer`, `numeric` and
`array_keys` each have two messages under one `ruleName()`, and each has its own key. See [Error codes](../reference/error-codes.md) and [Errors](../errors.md).
