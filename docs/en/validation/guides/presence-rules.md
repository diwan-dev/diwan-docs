# Presence rules { #presence-rules }

A presence rule checks whether the input holds a field and whether it has a value. A field is
missing when the input does not hold it. A field that holds `null` is not missing. `Rules` gives all
of these rules, the [prohibited rules](#prohibited), which refuse a value, and
[`requiredArrayKeys`](#array-keys) for the keys of a map.

## present, missing, filled and required { #basic }

| Rule | Missing | `null` | `""` | A value such as `"a"`, `0` or `false` |
|---|---|---|---|---|
| `Rules.present()` | fails | passes | passes | passes |
| `Rules.missing()` | passes | fails | fails | fails |
| `Rules.filled()` | passes | fails | fails | passes |
| `Rules.required()` | fails | fails | fails | passes |

For `filled` and `required`, a value is empty when it is `null`, a blank string, an empty map, an
empty collection or a Java array of length 0. A string is blank when it is `""` or holds only
whitespace, the direction marks U+200E, U+200F and U+061C, and the character U+0000. Every other
value passes, `0` and `false` included.

Non-breaking spaces, such as U+00A0, are whitespace here, so a string of only them is empty.
`Optional.empty()` and an empty `StringBuilder` are not empty.

| Rule | `ruleName()` | Message |
|---|---|---|
| `present()` | `present` | The name field must be present. |
| `missing()` | `missing` | The id field must be missing. |
| `filled()` | `filled` | The note field must have a value. |
| `required()` | `required` | The name field is required. |

To require a field that has a value, use `required()`:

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
    rules.put("name", List.of(Rules.required()));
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
        "name" to listOf(Rules.required()),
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

These `With` rules ask only whether the input holds the named fields, so a field that holds `null`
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

## Required while a condition holds { #required-if }

These rules act as `required()` while a condition holds. While it does not hold, they pass every value
and a missing field.

| Rule | The field is required while | `ruleName()` | Message |
|---|---|---|---|
| `requiredIf(other, value, more...)` | `other` matches one of the values | `required_if` | The company field is required when type is company. |
| `requiredUnless(other, value, more...)` | `other` matches none of the values | `required_unless` | The phone field is required unless type is guest. |
| `requiredIfAccepted(other)` | `other` is [accepted](#accepted) | `required_if_accepted` | The email field is required when newsletter is accepted. |
| `requiredIfDeclined(other)` | `other` is [declined](#accepted) | `required_if_declined` | The reason field is required when terms is declined. |
| `requiredWith(other, more...)` | at least one of the named fields has a value | `required_with` | The code field is required when phone / fax has a value. |
| `requiredWithAll(other, more...)` | every named field has a value | `required_with_all` | The code field is required when phone / fax have a value. |
| `requiredWithout(other, more...)` | at least one of the named fields has no value | `required_without` | The email field is required when phone / fax has no value. |
| `requiredWithoutAll(other, more...)` | no named field has a value | `required_without_all` | The email field is required when none of phone / fax has a value. |

With a single name, the `requiredWithAll` message ends in `has a value.`, and the `requiredWithoutAll`
message ends in `when phone has no value.`

In this form a company must give its name, a phone number needs a `phone_code`, a newsletter needs
an `email`, an `address` is required unless both `city` and `street` have a value, and `fax` is
required only when there is no phone and no email:

=== "Java"
    ```java
    Map<String, Object> input =
            Map.of("type", "company", "phone", "5550100", "newsletter", "yes");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("company", List.of(Rules.requiredIf("type", "company"), Rules.string()));
    rules.put("phone_code", List.of(Rules.requiredWith("phone"), Rules.string()));
    rules.put("email", List.of(Rules.requiredIfAccepted("newsletter"), Rules.string()));
    rules.put("address", List.of(Rules.requiredWithout("city", "street")));
    rules.put("fax", List.of(Rules.requiredWithoutAll("phone", "email")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [company, phone_code, email, address]
    validator.getMessageBag().first("company");
    // The company field is required when type is company.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("type" to "company", "phone" to "5550100", "newsletter" to "yes")

    val rules = mapOf(
        "company" to listOf(Rules.requiredIf("type", "company"), Rules.string()),
        "phone_code" to listOf(Rules.requiredWith("phone"), Rules.string()),
        "email" to listOf(Rules.requiredIfAccepted("newsletter"), Rules.string()),
        "address" to listOf(Rules.requiredWithout("city", "street")),
        "fax" to listOf(Rules.requiredWithoutAll("phone", "email")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [company, phone_code, email, address]
    validator.getMessageBag().first("company")
    // The company field is required when type is company.
    ```

The other messages are `The phone_code field is required when phone has a value.`,
`The email field is required when newsletter is accepted.` and
`The address field is required when city / street has no value.`

### With and Without ask for a value { #with-without }

A field has a value when it is there and is not empty. So a `null` `phone` is present for
`presentWith("phone")`, which then asks for its field, but it has no value for
`requiredWith("phone")`, which does not.

| `phone` | `requiredWith("phone")` requires its field | `requiredWithout("phone")` requires its field |
|---|---|---|
| missing | no | yes |
| `null` | no | yes |
| `""` | no | yes |
| `0` | yes | no |
| `false` | yes | no |

### Accepted and declined { #accepted }

| The other field is | When it holds |
|---|---|
| accepted | `true`, the number 1, or the text `"true"`, `"1"`, `"yes"` or `"on"` |
| declined | `false`, the number 0, or the text `"false"`, `"0"`, `"no"` or `"off"` |

The number can be of any class listed under [matching](#matching), so `1L` and `1.0` count as 1. Text
must be exact: `"Yes"`, `"TRUE"`, `" yes"`, `"01"` and `"1.0"` are neither, and neither is a missing field
or `null`. The condition reads the input text, so `"01"` passes `integer()` on the other field and still
is not accepted.

The [`accepted()` and `declined()` rules](comparison-rules.md#accepted) ask the same values of
their own field.

## Prohibited fields { #prohibited }

These rules refuse a value. A missing field passes, and so does an empty value: `null`, a blank
string, an empty map, an empty collection or a Java array of length 0, as for
[`filled` and `required`](#basic). Every other value fails, `0`, `false`, `[""]`, a map with an
entry whose value is `""`, `Optional.empty()` and an empty `StringBuilder` included.

| Rule | The field fails when it has a value and | `ruleName()` | Message |
|---|---|---|---|
| `prohibited()` | always | `prohibited` | The id field is prohibited. |
| `prohibitedIf(other, value, more...)` | `other` matches one of the values | `prohibited_if` | The company field is prohibited when type is guest / bot. |
| `prohibitedUnless(other, value, more...)` | `other` matches none of the values | `prohibited_unless` | The discount field is prohibited unless type is member. |
| `prohibitedIfAccepted(other)` | `other` is [accepted](#accepted) | `prohibited_if_accepted` | The coupon field is prohibited when sale is accepted. |
| `prohibitedIfDeclined(other)` | `other` is [declined](#accepted) | `prohibited_if_declined` | The reason field is prohibited when sale is declined. |
| `prohibits(other, more...)` | at least one of the named fields has a value | `prohibits` | The email field prohibits phone / fax from having a value. |

`prohibits` fails its own field, not the named ones. While a condition does not hold, every value and
a missing field pass, and the other rules of the field run as usual.

In this form `id` takes no value, a guest or a bot gives no `company`, only a member gives a
`discount`, a sale takes no `coupon`, and an `email` excludes `phone` and `fax`. The blank `note`
passes because it is empty:

=== "Java"
    ```java
    Map<String, Object> input = new LinkedHashMap<>();
    input.put("id", 7);
    input.put("type", "guest");
    input.put("company", "Acme");
    input.put("discount", 0);
    input.put("sale", "yes");
    input.put("coupon", "TEN");
    input.put("reason", "gift");
    input.put("email", "ada@example.com");
    input.put("phone", "5550100");
    input.put("note", "  ");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("id", List.of(Rules.prohibited()));
    rules.put("company", List.of(Rules.prohibitedIf("type", "guest", "bot")));
    rules.put("discount", List.of(Rules.prohibitedUnless("type", "member")));
    rules.put("coupon", List.of(Rules.prohibitedIfAccepted("sale")));
    rules.put("reason", List.of(Rules.prohibitedIfDeclined("sale")));
    rules.put("email", List.of(Rules.prohibits("phone", "fax")));
    rules.put("note", List.of(Rules.prohibited()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [id, company, discount, coupon, email]
    validator.getMessageBag().first("company");
    // The company field is prohibited when type is guest / bot.
    validator.getMessageBag().first("email");
    // The email field prohibits phone / fax from having a value.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "id" to 7, "type" to "guest", "company" to "Acme", "discount" to 0, "sale" to "yes",
        "coupon" to "TEN", "reason" to "gift", "email" to "ada@example.com",
        "phone" to "5550100", "note" to "  ",
    )

    val rules = mapOf(
        "id" to listOf(Rules.prohibited()),
        "company" to listOf(Rules.prohibitedIf("type", "guest", "bot")),
        "discount" to listOf(Rules.prohibitedUnless("type", "member")),
        "coupon" to listOf(Rules.prohibitedIfAccepted("sale")),
        "reason" to listOf(Rules.prohibitedIfDeclined("sale")),
        "email" to listOf(Rules.prohibits("phone", "fax")),
        "note" to listOf(Rules.prohibited()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [id, company, discount, coupon, email]
    validator.getMessageBag().first("company")
    // The company field is prohibited when type is guest / bot.
    validator.getMessageBag().first("email")
    // The email field prohibits phone / fax from having a value.
    ```

A field reports only the prohibition, even when its value would also fail its type rule. So with
`integer()` on the same field, the text `"abc"` gives only the prohibited message. The same holds for
`prohibits`: once the other fields are empty, the same text fails as not an integer.

### prohibited or missing { #prohibited-or-missing }

`missing()` refuses the key itself. `prohibited()` allows the key with an empty value, and that value
stays in `validated()`. For a field that a client must not set, such as `role`, use `missing()`.

Both pass when their key finds no field, so check two things:

- **The parent.** When `user` is a text, there is no `user.role` to refuse. Give the parent
  `array()`, `list()` or `arrayKeys(...)`. `required()` alone takes any value.
- **`Integer` map keys.** `items.1.id` does not reach the entry of an `Integer` key 1, so nothing is
  refused there. Put the rule on `items.*.id`. See
  [a star and an index together](nested-data.md#star-and-index).

An empty value that passes `prohibited()` is still checked by the type rule of the field, so `""`
fails `integer()`:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("role", "", "count", "");

    Validator kept = new ValidatorFactory().make(
            input, Map.of("role", List.of(Rules.prohibited())));
    kept.validated(); // {role=}

    Validator refused = new ValidatorFactory().make(
            input, Map.of("role", List.of(Rules.missing())));
    refused.getMessageBag().first("role");
    // The role field must be missing.

    Validator typed = new ValidatorFactory().make(
            input, Map.of("count", List.of(Rules.prohibited(), Rules.integer())));
    typed.getMessageBag().first("count");
    // The count field must be an integer.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("role" to "", "count" to "")

    val kept: Validator = ValidatorFactory().make(
        input, mapOf("role" to listOf(Rules.prohibited())),
    )
    kept.validated() // {role=}

    val refused: Validator = ValidatorFactory().make(
        input, mapOf("role" to listOf(Rules.missing())),
    )
    refused.getMessageBag().first("role")
    // The role field must be missing.

    val typed: Validator = ValidatorFactory().make(
        input, mapOf("count" to listOf(Rules.prohibited(), Rules.integer())),
    )
    typed.getMessageBag().first("count")
    // The count field must be an integer.
    ```

## Required keys of a map { #array-keys }

`Rules.requiredArrayKeys(first, more...)` passes a map that holds every named key. Its name is
`required_array_keys` and its message is `The address field must contain entries for: city / zip.`

- Every value that is not a map fails with that message, a list and a `null` included. With
  [`nullable()`](rules.md#allows-null) on the field, a present `null` is not checked.
- A name is the literal key: `a.b` is one key, not `b` inside `a`. Only a `String` key matches it.
- A key that holds `null` counts, and further keys pass.
- The rule is not implicit, so it does not check a missing field. Put `required()` beside it when the
  field itself must be there.
- It is not a type rule, so it can stand next to `array()` or `arrayKeys(...)`.
- A name given twice counts once. The names appear in the message, so none of them may be a secret.

=== "Java"
    ```java
    Map<String, Object> address = new LinkedHashMap<>();
    address.put("city", "Homs");
    address.put("zip", null);
    Map<String, Object> input =
            Map.of("address", address, "billing", Map.of("city", "Homs"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(
            Rules.required(), Rules.array(), Rules.requiredArrayKeys("city", "zip")));
    rules.put("billing", List.of(Rules.requiredArrayKeys("city", "zip")));
    rules.put("shipping", List.of(Rules.requiredArrayKeys("city")));
    rules.put("delivery", List.of(Rules.required(), Rules.requiredArrayKeys("city")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [billing, delivery]
    validator.getMessageBag().first("billing");
    // The billing field must contain entries for: city / zip.
    validator.getMessageBag().first("delivery");
    // The delivery field is required.
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "address" to mapOf("city" to "Homs", "zip" to null),
        "billing" to mapOf("city" to "Homs"),
    )

    val rules = mapOf(
        "address" to listOf(
            Rules.required(), Rules.array(), Rules.requiredArrayKeys("city", "zip"),
        ),
        "billing" to listOf(Rules.requiredArrayKeys("city", "zip")),
        "shipping" to listOf(Rules.requiredArrayKeys("city")),
        "delivery" to listOf(Rules.required(), Rules.requiredArrayKeys("city")),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    validator.errors().fields() // [billing, delivery]
    validator.getMessageBag().first("billing")
    // The billing field must contain entries for: city / zip.
    validator.getMessageBag().first("delivery")
    // The delivery field is required.
    ```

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
`make` and `sometimes` throw `DiwanContractsValidationRuleMisplacedException`, code
`VALIDATION_RULE_MISPLACED`.

## How a given value matches { #matching }

`presentIf`, `presentUnless`, `missingIf`, `missingUnless`, `requiredIf`, `requiredUnless`,
`prohibitedIf` and `prohibitedUnless` compare the value of the other field with the values you give:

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

A missing field matches only a given `null`. So `presentUnless("type", "guest")` and
`requiredUnless("type", "guest")` also require the field while `type` is missing, and
`missingUnless("type", "guest")` then refuses it. `prohibitedUnless("type", "guest")` then refuses a
value.

A given `null` in `requiredIf` therefore matches a `null` and a missing field, and so does one in
`prohibitedIf`:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("reason", List.of(Rules.requiredIf("coupon", null)));
    rules.put("note", List.of(Rules.requiredIf("coupon", "none", (Object) null)));

    Validator validator = new ValidatorFactory().make(Map.of(), rules);
    validator.errors().fields(); // [reason, note]
    validator.getMessageBag().first("reason");
    // The reason field is required when coupon is empty.
    validator.getMessageBag().first("note");
    // The note field is required when coupon is none / empty.
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "reason" to listOf(Rules.requiredIf("coupon", null)),
        "note" to listOf(Rules.requiredIf("coupon", "none", null)),
    )

    val validator: Validator = ValidatorFactory().make(emptyMap(), rules)
    validator.errors().fields() // [reason, note]
    validator.getMessageBag().first("reason")
    // The reason field is required when coupon is empty.
    validator.getMessageBag().first("note")
    // The note field is required when coupon is none / empty.
    ```

## Check the other field too { #check-other-field }

The condition reads the input value of the other field, never the value that its type rule casts it
to. A value you did not expect matches nothing: the text `"yes"` does not match `true`, so
`presentIf("gift", true)` does not require the field. A type rule alone does not close this, because
`string()` passes `"yes"`. When an unexpected value must not switch the condition off, add
[your own rule](rules.md#writing-a-rule) to the other field that accepts only the values you expect.

For a field with a number rule, give a number and not text. `integer()` accepts `"01"`, and
`missingIf("level", 1)` matches it, but `missingIf("level", "1")` does not.

In every rule that looks at another field, a dot in a name means nesting. A condition cannot name a
key that holds a dot: such a name reads as missing. See [Dotted keys](nested-data.md#dotted-keys).

The names and the given values appear in the failure message, as you wrote them, so none of them may
be a secret. Several of them are joined with ` / `, and a given `null` or `""` shows as `empty`. The
message never holds an input value.

## When these rules run { #run }

All the rules on this page except `requiredArrayKeys` are [implicit](rules.md#implicit):

- They also run for a missing field.
- They run before the type rule of the field, with the input value.
- Their failure ends the field, so the field reports only that failure. Other fields still run.
- [`Rules.nullable()`](rules.md#allows-null) does not switch them off.
- The rules that look at another field are `FieldAwareRule`s, so a wrapper of one must
  [implement that interface](rules.md#field-aware) too.

A `null` or `""` that the input holds and a presence rule passes, for example a prohibited rule or a
rule whose condition does not hold, is still checked by the type rule. So `integer()` fails `""`, and a `null` needs `nullable()`.
Put these rules in a rule list, of `make` or [`sometimes`](validator.md#sometimes). An
`after` rule has no field, so `after` refuses the implicit
ones with `VALIDATION_RULE_MISPLACED`.

## Other conditions { #other-conditions }

For a condition of another kind, use [`sometimes`](validator.md#sometimes), or write a
[rule that reads other fields](rules.md#field-aware).

## Errors { #errors }

A rule method throws `NullPointerException` for a `null` name, and `IllegalArgumentException` for an
empty name, a name with an empty segment such as `a..b`, or a given value it cannot compare with.
`requiredArrayKeys` throws `NullPointerException` for a `null` key name; it takes at least one name,
so a call without one does not compile. A name with more stars than the rule key, or an
implicit rule given to `after`, throws `VALIDATION_RULE_MISPLACED`. A
failed rule raises `VALIDATION_FAILED` from `validate()` and `validated()`. See
[Error codes](../reference/error-codes.md).
