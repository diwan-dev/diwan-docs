# Presence rules { #presence-rules }

A presence rule checks whether the input holds a field and whether it has a value. A field is
missing when the input does not hold it. A field that holds `null` is not missing. `Rules` gives all
of these rules.

## present, missing and filled { #basic }

| Rule | Missing | `null` | `""` | A value such as `"a"`, `0` or `false` |
|---|---|---|---|---|
| `Rules.present()` | fails | passes | passes | passes |
| `Rules.missing()` | passes | fails | fails | fails |
| `Rules.filled()` | passes | fails | fails | passes |

For `filled`, a value is empty when it is `null`, a blank string, an empty map, an empty collection
or a Java array of length 0. A string is blank when it is `""` or holds only whitespace and the
direction marks U+200E, U+200F and U+061C. Every other value passes, `0` and `false` included.

| Rule | `ruleName()` | Message |
|---|---|---|
| `present()` | `present` | The name field must be present. |
| `missing()` | `missing` | The id field must be missing. |
| `filled()` | `filled` | The note field must have a value. |

To require a field that has a value, use `present()` and `filled()` together:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.present(), Rules.filled()));
    rules.put("note", List.of(Rules.filled()));
    rules.put("id", List.of(Rules.missing()));

    Validator validator = new ValidatorFactory().make(Map.of("note", "  ", "id", 7), rules);
    validator.errors().fields(); // [name, note, id]
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val rules = mapOf(
        "name" to listOf(Rules.present(), Rules.filled()),
        "note" to listOf(Rules.filled()),
        "id" to listOf(Rules.missing()),
    )

    val validator: Validator = ValidatorFactory().make(mapOf("note" to "  ", "id" to 7), rules)
    validator.errors().fields() // [name, note, id]
    ```

## Rules that look at another field { #other-field }

These rules act as `present()` or `missing()` only while a condition holds. While it does not hold,
they pass every value and a missing field, and the other rules of the field run as usual.

| Rule | The field must be | While | `ruleName()` |
|---|---|---|---|
| `presentIf(other, value, more...)` | present | `other` matches one of the values | `present_if` |
| `presentUnless(other, value, more...)` | present | `other` matches none of the values | `present_unless` |
| `presentWith(other, more...)` | present | at least one of the named fields is present | `present_with` |
| `presentWithAll(other, more...)` | present | every named field is present | `present_with_all` |
| `missingIf(other, value, more...)` | missing | `other` matches one of the values | `missing_if` |
| `missingUnless(other, value, more...)` | missing | `other` matches none of the values | `missing_unless` |
| `missingWith(other, more...)` | missing | at least one of the named fields is present | `missing_with` |
| `missingWithAll(other, more...)` | missing | every named field is present | `missing_with_all` |

The `With` rules ask only whether the input holds the named fields, so a field that holds `null`
counts. In this form a company must give its name, a phone number needs a `phone_code` field, and a
`coupon` is not allowed next to a `voucher`:

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "type", "company", "phone", "5550100", "voucher", "SPRING", "coupon", "TEN");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("type", List.of(Rules.present(), Rules.string()));
    rules.put("company", List.of(Rules.presentIf("type", "company"), Rules.string()));
    rules.put("phone_code", List.of(Rules.presentWith("phone"), Rules.string()));
    rules.put("coupon", List.of(Rules.missingWith("voucher")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [company, phone_code, coupon]
    validator.getMessageBag().first("company");
    // The company field must be present when type is company.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "type" to "company", "phone" to "5550100", "voucher" to "SPRING", "coupon" to "TEN",
    )

    val rules = mapOf(
        "type" to listOf(Rules.present(), Rules.string()),
        "company" to listOf(Rules.presentIf("type", "company"), Rules.string()),
        "phone_code" to listOf(Rules.presentWith("phone"), Rules.string()),
        "coupon" to listOf(Rules.missingWith("voucher")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [company, phone_code, coupon]
    validator.getMessageBag().first("company")
    // The company field must be present when type is company.
    ```

The other two messages are `The phone_code field must be present when phone is present.` and
`The coupon field must be missing when voucher is present.`

## The same item under a star { #same-item }

A `*` in a name stands for the same item as in the rule key. On `items.*.code`, the name
`items.*.type` is the type of the same item:

=== "Java"
    ```java
    Map<String, Object> input =
            Map.of("items", List.of(Map.of("type", "gift"), Map.of("type", "book")));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items", List.of(Rules.present(), Rules.list()));
    rules.put("items.*.type", List.of(Rules.present(), Rules.string()));
    rules.put("items.*.code",
            List.of(Rules.presentIf("items.*.type", "gift"), Rules.string()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [items.0.code]
    validator.getMessageBag().first("items.0.code");
    // The items.0.code field must be present when items.*.type is gift.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("items" to listOf(mapOf("type" to "gift"), mapOf("type" to "book")))

    val rules = mapOf(
        "items" to listOf(Rules.present(), Rules.list()),
        "items.*.type" to listOf(Rules.present(), Rules.string()),
        "items.*.code" to
            listOf(Rules.presentIf("items.*.type", "gift"), Rules.string()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [items.0.code]
    validator.getMessageBag().first("items.0.code")
    // The items.0.code field must be present when items.*.type is gift.
    ```

A rule on `items.*.code` checks nothing when `items` is missing, empty or not a list or map, because
there is no item to check. So give `items` its own rules, such as `present()` and `list()`. To refuse
an empty list too, add `filled()`.

A name may hold no more stars than the rule key. A name with more stars is a mistake in the rule:
`make` and `sometimes` throw `IllegalArgumentException`.

## How a given value matches { #matching }

`presentIf`, `presentUnless`, `missingIf` and `missingUnless` compare the value of the other field
with the values you give:

| Given value | Text | Number | Boolean | `null` | Missing field |
|---|---|---|---|---|---|
| `5` | number text of value 5, such as `"5"`, `"05"` or `"5.0"` | value 5, as one of the number classes listed below | no | no | no |
| `"5"` | only `"5"` | value 5 | no | no | no |
| `true` | `"true"` or `"1"` | value 1 | `true` | no | no |
| `null` | no | no | no | yes | yes |

- `false` matches like `true`, with `"false"`, `"0"`, the number 0 and `false`.
- Text is compared exactly with a given string, and case counts. A given string `"true"` or
  `"false"` also matches that Boolean.
- Number text that is compared with a given number is read as a number: whitespace and direction
  marks at both ends are dropped, and digits of other scripts count.
- A list, a map and any other input object match nothing, and so does a number over
  `NumericRule.DEFAULT_MAX_LIMIT`.
- A given value must be `null`, a `String`, a `Boolean` or a number: `Byte`, `Short`, `Integer`,
  `Long`, `BigInteger`, `BigDecimal`, `Float` or `Double`. Any other class, NaN, infinity and a number
  over the limit make the rule method throw `IllegalArgumentException`.
- To give `null` as the only further value in Java, write `(Object) null`.

A missing field matches only a given `null`. So `presentUnless("type", "guest")` also requires the
field while `type` is missing, and `missingUnless("type", "guest")` then refuses it.

## Check the other field too { #check-other-field }

The condition reads the input value of the other field, never the value that its type rule casts it
to. A value you did not expect matches nothing: the text `"yes"` does not match `true`, so
`presentIf("gift", true)` does not require the field. A type rule alone does not close this, because
`string()` passes `"yes"`. When an unexpected value must not switch the condition off, add
[your own rule](rules.md#writing-a-rule) to the other field that accepts only the values you expect.

For a field with a number rule, give a number and not text. `integer()` accepts `"01"`, and
`missingIf("level", 1)` matches it, but `missingIf("level", "1")` does not.

The names and the given values appear in the failure message, as you wrote them, so none of them may
be a secret. Several of them are joined with ` / `, and a given `null` or `""` shows as `empty`. The
message never holds an input value.

## When these rules run { #run }

All the rules on this page are [implicit](rules.md#implicit):

- They also run for a missing field.
- They run before the type rule of the field, with the input value.
- Their failure ends the field, so the field reports only that failure. Other fields still run.
- [`Rules.nullable()`](rules.md#allows-null) does not switch them off.
- The rules that look at another field are `FieldAwareRule`s, so a wrapper of one must
  [implement that interface](rules.md#field-aware) too.

A `null` that a presence rule passes is still checked by the type rule, so add `nullable()` to accept
it. Put these rules in a rule list, of `make` or [`sometimes`](validator.md#sometimes). An
`after` rule has no field, so `after` refuses them with an `IllegalArgumentException`.

## Other conditions { #other-conditions }

For a condition of another kind, use [`sometimes`](validator.md#sometimes), or write a
[rule that reads other fields](rules.md#field-aware).

## Errors { #errors }

A rule method throws `NullPointerException` for a `null` name, and `IllegalArgumentException` for an
empty name, a name with an empty segment such as `a..b`, or a given value it cannot compare with. A
failed rule raises `VALIDATION_FAILED` from `validate()` and `validated()`. See
[Error codes](../reference/error-codes.md).
