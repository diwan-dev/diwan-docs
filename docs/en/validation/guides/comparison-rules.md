# Comparison rules { #comparison-rules }

These rules judge the value of a field as it was sent: `accepted` and `declined` ask for a yes or a
no, and `same`, `different` and `confirmed` compare the field with another field. They never read
the value that a [type rule](type-rules.md) casts.

## accepted and declined { #accepted }

`accepted()` asks for a yes, such as a ticked terms box. `declined()` asks for a no.

| Rule | These values pass | `ruleName()` | Message |
|---|---|---|---|
| `accepted()` | `true`, the number 1, or the text `"yes"`, `"on"`, `"true"` or `"1"` | `accepted` | The terms field must be accepted. |
| `declined()` | `false`, the number 0, or the text `"no"`, `"off"`, `"false"` or `"0"` | `declined` | The ads field must be declined. |

Everything else fails, a missing field, `null`, empty text and blank text included. Text must be
exact: `"Yes"` and `" yes"` fail. Both rules are [implicit](rules.md#implicit), so
`Rules.nullable()` does not switch them off. For example:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("terms", "yes");
    input.put("ads", "0");
    input.put("privacy", "Yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("terms", List.of(Rules.accepted()));
    rules.put("ads", List.of(Rules.declined()));
    rules.put("privacy", List.of(Rules.accepted()));
    rules.put("age_check", List.of(Rules.accepted()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [privacy, age_check]
    validator.getMessageBag().first("privacy");
    // The privacy field must be accepted.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("terms" to "yes", "ads" to "0", "privacy" to "Yes")

    val rules = mapOf(
        "terms" to listOf(Rules.accepted()),
        "ads" to listOf(Rules.declined()),
        "privacy" to listOf(Rules.accepted()),
        "age_check" to listOf(Rules.accepted()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [privacy, age_check]
    validator.getMessageBag().first("privacy")
    // The privacy field must be accepted.
    ```

## acceptedIf and declinedIf { #accepted-if }

`acceptedIf(other, value, more...)` and `declinedIf(other, value, more...)` ask the same while
`other` matches one of the values. While it does not, every value and a missing field pass. Their
names are `accepted_if` and `declined_if`. The other field is matched as for
[`requiredIf`](presence-rules.md#matching). For example:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("type", "company", "terms", "no", "ads", "yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("terms", List.of(Rules.acceptedIf("type", "company", "shop")));
    rules.put("ads", List.of(Rules.declinedIf("type", "guest")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [terms]
    validator.getMessageBag().first("terms");
    // The terms field must be accepted when type is company / shop.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("type" to "company", "terms" to "no", "ads" to "yes")

    val rules = mapOf(
        "terms" to listOf(Rules.acceptedIf("type", "company", "shop")),
        "ads" to listOf(Rules.declinedIf("type", "guest")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [terms]
    validator.getMessageBag().first("terms")
    // The terms field must be accepted when type is company / shop.
    ```

The message of `declinedIf` reads `The ads field must be declined when type is guest.`

### Beside booleanValue { #accepted-boolean }

`accepted()` and [`booleanValue()`](type-rules.md#boolean) take different words. The text `"yes"`
and `"on"` pass `accepted()` and fail `booleanValue()`; `"no"` and `"off"` do the same beside
`declined()`. For example:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("terms", "yes"),
            Map.of("terms", List.of(Rules.accepted(), Rules.booleanValue())));
    validator.getMessageBag().first("terms");
    // The terms field must be true or false.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("terms" to "yes"),
        mapOf("terms" to listOf(Rules.accepted(), Rules.booleanValue())),
    )
    validator.getMessageBag().first("terms")
    // The terms field must be true or false.
    ```

## same and different { #same-different }

`same(other)` asks for the value of another field. `different(other, more...)` asks for a value that
none of the named fields has.

| Rule | The field fails when | `ruleName()` | Message |
|---|---|---|---|
| `same(other)` | `other` is missing or has another value | `same` | The email_repeat field must match email. |
| `different(other, more...)` | a named field is there with the same value | `different` | The backup field must be different from email / phone. |

`different` skips a named field that is missing. Here `phone` is not sent, and the numbers 5 and 5L
are the [same value](#same-value):

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("email", "ada@example.com");
    input.put("email_repeat", "ada@example.org");
    input.put("backup", "ada@example.com");
    input.put("count", 5);
    input.put("total", 5L);

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("email_repeat", List.of(Rules.same("email")));
    rules.put("backup", List.of(Rules.different("email", "phone")));
    rules.put("total", List.of(Rules.same("count")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [email_repeat, backup]
    validator.getMessageBag().first("backup");
    // The backup field must be different from email / phone.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "email" to "ada@example.com", "email_repeat" to "ada@example.org",
        "backup" to "ada@example.com", "count" to 5, "total" to 5L,
    )

    val rules = mapOf(
        "email_repeat" to listOf(Rules.same("email")),
        "backup" to listOf(Rules.different("email", "phone")),
        "total" to listOf(Rules.same("count")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [email_repeat, backup]
    validator.getMessageBag().first("backup")
    // The backup field must be different from email / phone.
    ```

## confirmed { #confirmed }

`confirmed()` asks that a value is typed twice. It reads the field with the same name plus
`_confirmation`, so `password` is compared with `password_confirmation`. `confirmed(name)` reads the
field you name. Both are reported on the field that holds the rule, with the name `confirmed` and
the message `The password field confirmation does not match.` For example:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("password", "correct-horse");
    input.put("password_confirmation", "correct-house");
    input.put("pin", "1234");
    input.put("pin_again", "1234");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("password", List.of(Rules.confirmed()));
    rules.put("pin", List.of(Rules.confirmed("pin_again")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [password]
    validator.getMessageBag().first("password");
    // The password field confirmation does not match.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "password" to "correct-horse", "password_confirmation" to "correct-house",
        "pin" to "1234", "pin_again" to "1234",
    )

    val rules = mapOf(
        "password" to listOf(Rules.confirmed()),
        "pin" to listOf(Rules.confirmed("pin_again")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [password]
    validator.getMessageBag().first("password")
    // The password field confirmation does not match.
    ```

A missing confirmation fails, also when the value is `null`. To allow a `null` value, add
[`Rules.nullable()`](rules.md#allows-null); a `null` then passes whatever the confirmation holds:

=== "Java"
    ```java
    Map<String, Object> input = Collections.singletonMap("password", null);

    Validator strict = new ValidatorFactory().make(
            input, Map.of("password", List.of(Rules.confirmed())));
    strict.fails(); // true

    Validator optional = new ValidatorFactory().make(
            input, Map.of("password", List.of(Rules.nullable(), Rules.confirmed())));
    optional.fails(); // false
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("password" to null)

    val strict = ValidatorFactory().make(
        input, mapOf("password" to listOf(Rules.confirmed())),
    )
    strict.fails() // true

    val optional = ValidatorFactory().make(
        input, mapOf("password" to listOf(Rules.nullable(), Rules.confirmed())),
    )
    optional.fails() // false
    ```

On `users.*.password`, `confirmed()` reads `password_confirmation` of the same user.

**Warning:** `confirmed()` does not work on a rule key that ends in a star, such as `tags.*`. The key
has no name to add `_confirmation` to, so `make` and `sometimes` refuse the rule. Use
`confirmed(name)` there.

## What is compared { #compared }

These points hold for `same`, `different` and `confirmed`:

- **The values as sent.** Both sides are input values. With `integer()` on both fields, `"05"` and
  `"5"` are still not the same.
- **The type counts.** `"5"` and 5 are different values, so `different` passes when a client sends
  the same content as another type. Give both fields a [type rule](type-rules.md), such as
  `string()`.
- **A missing field of the rule** is not checked, because the three rules are not implicit. Add
  [`required()`](presence-rules.md#basic) to ask for it.
- **A missing other field** fails `same` and `confirmed`, and is skipped by `different`.
- **`null`** in both fields is the same value. `nullable()` lets a `null` in the field of the rule
  pass.
- **Empty and blank text** are compared as text.
- **Names** are paths, written as for [`requiredWith`](presence-rules.md#required-if). A `*` takes
  the same item as in the rule key. A dot always means nesting, so a key that holds a dot reads as
  missing: `same` then fails and `different` passes.

### The same value { #same-value }

| Values | Same? |
|---|---|
| 5 and `5L`; `1.0` and the `BigDecimal` 1.00; -0.0 and 0.0 | yes |
| `[5]` and `[5L]` | yes |
| `"05"` and `"5"`; `"5"` and 5; `"true"` and `true` | no |
| a list and a map | no |
| two Java arrays with equal content | no |

Numbers are compared by value: `Byte`, `Short`, `Integer`, `Long`, `BigInteger`, `BigDecimal`,
`Float` and `Double`. Text never equals a number or a boolean. Lists are compared item by item in
order, and maps by size and key in any order, both at every depth; map keys are compared with
`equals`. Every other value is compared with `equals`, as are `NaN`, infinity and a number with more
than 1000 digits or a scale beyond 1000. Deep data is compared to its full depth, so
[limit the depth of untrusted input](validator.md#untrusted-input).

## Passwords and the errors { #passwords }

A failed `confirmed()`, like every failed rule, keeps the input value as sent:
`errors().field("password").first().get().input()` holds the password. Do not log or serialize the
errors of a password field.

## Errors { #errors }

All the rules on this page work on a field, so [`after`](validator.md#after) refuses them. An
`after` rule, a name with more stars than the rule key, and `confirmed()` on a key that ends in a
star raise [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). A `null` name throws
`NullPointerException`; an empty name, or one with an empty segment, throws
`IllegalArgumentException`.
