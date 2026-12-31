# Rules { #rules }

A rule is an object that checks one value. You write it as a class that implements the
`ValidationRule` contract, and you give it to a [validator](validator.md) under a field name. Diwan
Validation ships [type rules](type-rules.md), [presence rules](presence-rules.md), [comparison rules](comparison-rules.md),
[size rules](size-rules.md), [set rules](set-rules.md), [text rules](text-rules.md), [date rules](date-rules.md),
[format rules](format-rules.md),
[`Rules.nullable()`](#allows-null) and [`Rules.bail()`](#stops-on-failure); you write the other checks
yourself.

## Writing a rule { #writing-a-rule }

A rule has two methods you must write. `validate(attribute, value, fail)` checks the value and calls
`fail` for each thing that is wrong; a call that never calls `fail` means the value passed.
`ruleName()` returns a fixed name in lowercase letters, digits and underscores, starting with a
letter:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class AtLeast implements ValidationRule {
        private final int minimum;

        public AtLeast(int minimum) {
            this.minimum = minimum;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof Integer number) || number < minimum) {
                fail.fail("The " + attribute + " field must be at least " + minimum + ".");
            }
        }

        @Override
        public String ruleName() {
            return "at_least";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class AtLeast(private val minimum: Int) : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is Int || value < minimum) {
                fail.fail("The $attribute field must be at least $minimum.")
            }
        }

        override fun ruleName(): String = "at_least"
    }
    ```

`attribute` is the full field path, such as `age` or `tags.1`. The validator keeps your message as
you wrote it, so write a finished sentence. A rule can report under another field with
`fail(attribute, message)`.

## Give your rule a message key { #own-key }

Pass a key and parameters with the sentence, so that the application can
[write its own text](../errors.md#own-text):

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Sku implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String text) || !text.startsWith("SKU-")) {
                fail.fail(
                        "The " + attribute + " field must be a product code.",
                        "shop.sku",
                        Map.of("prefix", "SKU-"));
            }
        }

        @Override
        public String ruleName() {
            return "sku";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Sku : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || !value.startsWith("SKU-")) {
                fail.fail(
                    "The $attribute field must be a product code.",
                    "shop.sku",
                    mapOf("prefix" to "SKU-"),
                )
            }
        }

        override fun ruleName(): String = "sku"
    }
    ```

`fail(attribute, message, key, parameters)` does the same under another field. A failure reported
without a key has none, so the application shows your sentence. Choose a key that no built-in rule
uses, such as one with the name of your application first. The parameters are your rule's settings;
never put the validated value in them.

## A rule from a lambda { #from-a-lambda }

For a short check you do not need a class. `Rules.of(name, check)` makes a rule from a lambda that
gets the attribute, the value and `fail`. The value is the cast one when the list has a type rule:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    ValidationRule even = Rules.of("even", (attribute, value, fail) -> {
        if (!(value instanceof Long number) || number % 2 != 0) {
            fail.fail("The " + attribute + " field must be an even number.");
        }
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("seats", "3"),
            Map.of("seats", List.of(Rules.integer(), even)));
    validator.errors().field("seats").rules(); // [even]
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val even = Rules.of("even") { attribute, value, fail ->
        if (value !is Long || value % 2 != 0L) {
            fail.fail("The $attribute field must be an even number.")
        }
    }

    val validator = ValidatorFactory().make(
        mapOf("seats" to "3"),
        mapOf("seats" to listOf(Rules.integer(), even)),
    )
    validator.errors().field("seats").rules() // [even]
    ```

`name` is the name errors are looked up by: a lowercase letter, then lowercase letters, digits and
underscores, in ASCII. An empty name or one of another form throws `IllegalArgumentException`. The rule is not implicit, so it does not
run for a missing field, and it may be an [`after`](validator.md#after) rule. What the check throws
ends the run; [`onError`](holding-rules.md#on-error) changes that.

To run rules only where a condition holds, or to pick them per item, see
[Rules that hold rules](holding-rules.md).

## Implicit rules { #implicit }

A field that is missing from the input is skipped by most rules. A rule whose `implicit()` returns
`true` also runs for a missing field, with a `null` value. `KnownTenant` fails unless the value is
one of the tenants of the app, so it also fails a field that was not sent:

=== "Java"
    ```java
    import java.util.Set;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class KnownTenant implements ValidationRule {
        private static final Set<String> TENANTS = Set.of("acme", "globex");

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String tenant) || !TENANTS.contains(tenant)) {
                fail.fail("The " + attribute + " field must name a known tenant.");
            }
        }

        @Override
        public String ruleName() {
            return "known_tenant";
        }

        @Override
        public boolean implicit() {
            return true;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class KnownTenant : ValidationRule {
        private val tenants = setOf("acme", "globex")

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || value !in tenants) {
                fail.fail("The $attribute field must name a known tenant.")
            }
        }

        override fun ruleName(): String = "known_tenant"

        override fun implicit(): Boolean = true
    }
    ```

An implicit rule that is not a type rule also runs before the other rules of its field and gets the
input value, not the cast value. When it fails, the other rules of the field are skipped.

For a missing field the validator calls `validateMissing(attribute, fail)` in place of `validate`. It
calls `validate` with `null` unless you override it, so override it when a missing field and a `null`
need different answers. To check only that a field is there or has a value, use the built-in
[presence rules](presence-rules.md).

## Allowing null { #allows-null }

By default a present `null` is checked like any other value, so a type rule fails on it. Add
`Rules.nullable()` to the rule list of a field to accept it. The `null` then stays in the validated
data:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator validator = new ValidatorFactory().make(
            Collections.singletonMap("age", null),
            Map.of("age", List.of(Rules.nullable(), Rules.integer())));
    validator.validated(); // {age=null}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator: Validator = ValidatorFactory().make(
        mapOf("age" to null),
        mapOf("age" to listOf(Rules.nullable(), Rules.integer())),
    )
    validator.validated() // {age=null}
    ```

- The place of `nullable` in the list does not matter.
- For a present `null`, only the [implicit rules](#implicit) of the field still run. An implicit type
  rule is one of them, and its cast value is the result.
- Only a real `null` counts. Empty text, zero, `false` and an empty list or map are not `null`. So
  `nullable` with `integer()` still fails on `""`: turn `""` into `null` before you call `make`.
- `nullable` changes nothing for a missing field.

The rule name is `nullable`. A rule of your own can allow `null` too: return `true` from its
`allowsNull()`.

## Stopping a field { #stops-on-failure }

By default a failed rule does not skip the next one. Add `Rules.bail()` to the rule list of a field,
at any place, and the first failure at that field skips the rules that remain there. Other fields
still run.

It helps when several rules of a field can fail. A failed type rule already skips the other rules of
its list. This example uses [`AtLeast`](#writing-a-rule) and a second rule:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Even implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof Integer number) || number % 2 != 0) {
                fail.fail("The " + attribute + " field must be an even number.");
            }
        }

        @Override
        public String ruleName() {
            return "even";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Even : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is Int || value % 2 != 0) {
                fail.fail("The $attribute field must be an even number.")
            }
        }

        override fun ruleName(): String = "even"
    }
    ```

The number 7 is neither at least 10 nor even. With `bail`, only the first failure is reported:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("quantity", 7),
            Map.of("quantity", List.of(Rules.bail(), new AtLeast(10), new Even())));
    validator.errors().field("quantity").rules(); // [at_least]
    ```
=== "Kotlin"
    ```kotlin
    val validator: Validator = ValidatorFactory().make(
        mapOf("quantity" to 7),
        mapOf("quantity" to listOf(Rules.bail(), AtLeast(10), Even())),
    )
    validator.errors().field("quantity").rules() // [at_least]
    ```

Without `bail`, the field reports both `at_least` and `even`.

The rule name is `bail`. A rule of your own can stop its field too: return `true` from its
`stopsOnFailure()`.

To stop the whole run instead, use [`stopOnFirstFailure()`](validator.md#stop-on-first-failure).

## Type rules and cast values { #type-rules }

A type rule implements `TypeRule<T>`. Its `cast` method turns the input value into the type that the
other rules of the field check. The validator calls `cast`, never `validate`, on a type rule. For
text, numbers, maps and lists, use the [built-in type rules](type-rules.md). The example shows how
to write one:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public final class IntegerType implements TypeRule<Integer> {
        @Override
        public Integer cast(String attribute, Object value, Failures fail) {
            if (value instanceof Integer number) {
                return number;
            }
            if (value instanceof String text && text.matches("-?[0-9]{1,9}")) {
                return Integer.valueOf(text);
            }
            fail.fail("The " + attribute + " field must be a whole number.");
            return null;
        }

        @Override
        public String ruleName() {
            return "integer";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class IntegerType : TypeRule<Int> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Int? {
            if (value is Int) {
                return value
            }
            if (value is String && value.matches(Regex("-?[0-9]{1,9}"))) {
                return value.toInt()
            }
            fail.fail("The $attribute field must be a whole number.")
            return null
        }

        override fun ruleName(): String = "integer"
    }
    ```

With `IntegerType` and `AtLeast` on `age`, the input text `"30"` reaches `AtLeast` as the number 30,
and `validated()` holds the number.

- A rule list holds at most one type rule. A second one is refused with
  `VALIDATION_TYPE_RULE_DUPLICATE`.
- The type rule runs first, wherever it is in the list.
- The cast failed when `cast` called `fail`. The other rules of that list are then skipped for the
  field, and the returned value is ignored.
- A `null` returned without a call to `fail` is the cast value.
- Errors report the input value, not the cast value.
- A type rule that is implicit and reached for a missing field can only fail it: its value is not
  added to the validated data.

A rule that wraps another rule must forward `implicit()`, `allowsNull()`, `stopsOnFailure()` and
both `validate` and `validateMissing`. A
wrapper of a type rule must also implement `TypeRule` and return the wrapped cast, or the validator
does not cast. A wrapper of a [rule that reads other fields](#sharing) implements `FieldAwareRule`
and passes the view on.

## Reading other fields { #other-fields }

A rule that needs another field implements `FieldAwareRule` in place of `ValidationRule`. The
validator hands a `FieldValues` view to each call of `validate` and `validateMissing`.

### The field view { #field-aware }

| Method | What it gives |
|---|---|
| `ruleKey()` | the key of the rule list that holds the rule |
| `has(path)` | whether the input holds the field, a `null` value included |
| `get(path)` | the input value |
| `hasCast(path)` | whether the field has a cast value: `false` when it is missing or its cast failed |
| `getCast(path)` | the value as the type rule of the path casts it |

A path is written like a rule key, with dots for nesting, and a `*` in it takes the item of the
current field. See [Paths under a star](#paths-under-a-star).

`ruleKey()` is the key as you wrote it, stars included. It stays that of the rule's own list when an
implicit rule runs ahead of the list. For rules added by
[`sometimes`](validator.md#sometimes) it is the name given there.

`get` returns `null`, a `String`, a `Number`, a `Boolean`, a map, a list, or another object as it was
given. A map or list is read-only at every depth. Check the type of each value you read, and report
a surprise with `fail`, not with an exception.

### Compare with a sibling field { #sibling }

A rule reads its own field with `get(ruleKey())` and a sibling with a suffix, such as
`get(ruleKey() + "_confirmation")`. Under `users.*.password` both stay in the same user. This rule
asks that the two inputs are equal, and that the confirmation was sent. Diwan ships this check as
[`confirmed()`](comparison-rules.md#confirmed); the class shows how a rule of your own reads a sibling:

=== "Java"
    ```java
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    public final class Confirmed implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            String key = fields.ruleKey();
            String confirmation = key + "_confirmation";
            if (!fields.has(confirmation)
                    || !Objects.equals(fields.get(key), fields.get(confirmation))) {
                fail.fail("The " + attribute + " field does not match its confirmation.");
            }
        }

        @Override
        public String ruleName() {
            return "confirmed";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class Confirmed : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val key = fields.ruleKey()
            val confirmation = key + "_confirmation"
            if (!fields.has(confirmation) || fields.get(key) != fields.get(confirmation)) {
                fail.fail("The $attribute field does not match its confirmation.")
            }
        }

        override fun ruleName(): String = "confirmed"
    }
    ```

One user sent a different confirmation, so only that one fails:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("users", List.of(
                    Map.of("password", "s3cret", "password_confirmation", "s3cret"),
                    Map.of("password", "s3cret", "password_confirmation", "s3cre7"))),
            Map.of("users.*.password", List.of(Rules.string(), new Confirmed())));

    validator.errors().fields(); // [users.1.password]
    ```
=== "Kotlin"
    ```kotlin
    val validator: Validator = ValidatorFactory().make(
        mapOf("users" to listOf(
            mapOf("password" to "s3cret", "password_confirmation" to "s3cret"),
            mapOf("password" to "s3cret", "password_confirmation" to "s3cre7"),
        )),
        mapOf("users.*.password" to listOf(Rules.string(), Confirmed())),
    )

    validator.errors().fields() // [users.1.password]
    ```

`Confirmed` compares two input values, so it reads its own with `get(ruleKey())` and does not use
`value`. With a type rule in the list, `value` is the cast value: `Rules.integer()` turns the text
`"5"` into a number, which is not equal to the text `"5"` of the confirmation. Read this way, the
rule gives the same answer with or without a type rule.

Under a rule key that ends in a star, such as `tags.*`, the second path is `tags.*_confirmation`. Its
last segment is not a star, so it names a map key of that exact text.

### Input value or cast value { #input-or-cast }

Compare like with like. `value` is the cast value when the rule list has a type rule and the rule is
not implicit, and the input value otherwise. Compare a cast `value` with `getCast`, and an input
value with `get`. `get` and `has` never run a cast.

A rule cannot tell which of the two its `value` is, because that depends on the list it is put in. A
rule that has to be right in every list reads both sides through the view:
`getCast(ruleKey())` with `getCast(other)`, or `get(ruleKey())` with `get(other)`.

Here `DateType` casts text to a date, and `AfterDate` checks that the end of an item follows its
start:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public final class DateType implements TypeRule<LocalDate> {
        @Override
        public LocalDate cast(String attribute, Object value, Failures fail) {
            if (value instanceof String text) {
                try {
                    return LocalDate.parse(text);
                } catch (DateTimeParseException e) {
                    fail.fail("The " + attribute + " field must be a date.");
                    return null;
                }
            }
            fail.fail("The " + attribute + " field must be a date.");
            return null;
        }

        @Override
        public String ruleName() {
            return "date";
        }
    }

    public final class AfterDate implements FieldAwareRule {
        private final String other;

        public AfterDate(String other) {
            this.other = other;
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (!(value instanceof LocalDate end)) {
                fail.fail("The " + attribute + " field must be a date.");
            } else if (fields.getCast(other) instanceof LocalDate start && !end.isAfter(start)) {
                fail.fail("The " + attribute + " field must be after the start.");
            }
        }

        @Override
        public String ruleName() {
            return "after_date";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import java.time.format.DateTimeParseException
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.TypeRule

    class DateType : TypeRule<LocalDate> {
        override fun cast(attribute: String, value: Any?, fail: Failures): LocalDate? {
            if (value is String) {
                try {
                    return LocalDate.parse(value)
                } catch (e: DateTimeParseException) {
                    fail.fail("The $attribute field must be a date.")
                    return null
                }
            }
            fail.fail("The $attribute field must be a date.")
            return null
        }

        override fun ruleName(): String = "date"
    }

    class AfterDate(private val other: String) : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (value !is LocalDate) {
                fail.fail("The $attribute field must be a date.")
                return
            }
            val start = fields.getCast(other)
            if (start is LocalDate && !value.isAfter(start)) {
                fail.fail("The $attribute field must be after the start.")
            }
        }

        override fun ruleName(): String = "after_date"
    }
    ```

Give both fields the type rule. The order of the two keys does not matter, because a field is cast
when it is first asked for:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.end", List.of(new DateType(), new AfterDate("items.*.start")));
    rules.put("items.*.start", List.of(new DateType()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("start", "2026-01-10", "end", "2026-01-12"),
                    Map.of("start", "2026-01-10", "end", "2026-01-05"))),
            rules);

    validator.errors().fields(); // [items.1.end]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf<String, List<ValidationRule>>(
        "items.*.end" to listOf(DateType(), AfterDate("items.*.start")),
        "items.*.start" to listOf(DateType()),
    )

    val validator: Validator = ValidatorFactory().make(
        mapOf("items" to listOf(
            mapOf("start" to "2026-01-10", "end" to "2026-01-12"),
            mapOf("start" to "2026-01-10", "end" to "2026-01-05"),
        )),
        rules,
    )

    validator.errors().fields() // [items.1.end]
    ```

- `getCast` gives the input value when the path has no type rule, even when paths below it have one.
- When several rule lists with a type rule reach a path, the last list in run order whose type rule
  is called for the value decides.
- A field whose cast failed has `has` `true` and `hasCast` `false`, and `getCast` gives `null`. A
  missing field has both `false`. `AfterDate` passes a bad start, which already has its own error.
- A `null` that the path allows is not cast, so `getCast` gives `null`, unless the type rule is
  implicit.
- A field is cast once by each rule list, also when a rule asks first. The failures of a cast made
  on demand are recorded at the field's own turn, and are discarded when that turn never comes.
- `hasCast` and `getCast` may run the cast, and then throw what it threw. The run ends with that
  throw even when your rule catches it.
- Each map and list that `getCast` returns is a read-only copy.
- A cast path is looked up in the input, never inside the cast value of a parent.
- A type rule never receives the view. A rule that is both is only asked to `cast`.

### A missing field { #missing-field }

A rule that is [implicit](#implicit) is also called for a missing field, through
`validateMissing(attribute, fields, fail)`. That calls `validate` with a `null` value unless you
override it. `GiftCode` answers a missing field with `validateMissing` and a present value with
`validate`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    public final class GiftCode implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (isGift(fields) && !(value instanceof String code && code.startsWith("G-"))) {
                fail.fail("The " + attribute + " field must be a gift code.");
            }
        }

        @Override
        public void validateMissing(String attribute, FieldValues fields, Failures fail) {
            if (isGift(fields)) {
                fail.fail("The " + attribute + " field must be sent for a gift.");
            }
        }

        @Override
        public String ruleName() {
            return "gift_code";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        private boolean isGift(FieldValues fields) {
            return "gift".equals(fields.get("items.*.type"));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class GiftCode : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (isGift(fields) && !(value is String && value.startsWith("G-"))) {
                fail.fail("The $attribute field must be a gift code.")
            }
        }

        override fun validateMissing(attribute: String, fields: FieldValues, fail: Failures) {
            if (isGift(fields)) {
                fail.fail("The $attribute field must be sent for a gift.")
            }
        }

        override fun ruleName(): String = "gift_code"

        override fun implicit(): Boolean = true

        private fun isGift(fields: FieldValues): Boolean = fields.get("items.*.type") == "gift"
    }
    ```

The second item holds a `null` code, so it gets the `validate` message:

=== "Java"
    ```java
    Map<String, Object> first = Map.of("type", "gift");
    Map<String, Object> second = new LinkedHashMap<>();
    second.put("type", "gift");
    second.put("code", null);

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(first, second, Map.of("type", "book"))),
            Map.of("items.*.code", List.of(new GiftCode())));

    validator.errors().fields(); // [items.0.code, items.1.code]
    ```
=== "Kotlin"
    ```kotlin
    val first = mapOf("type" to "gift")
    val second = mapOf("type" to "gift", "code" to null)

    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(first, second, mapOf("type" to "book"))),
        mapOf("items.*.code" to listOf(GiftCode())),
    )

    validator.errors().fields() // [items.0.code, items.1.code]
    ```

The messages are `The items.0.code field must be sent for a gift.` and
`The items.1.code field must be a gift code.`

### Paths under a star { #paths-under-a-star }

A path that a rule gives to the view is read from the top of the input, not from the current field.
A `*` takes the item of the current field: the first star of the path stands for the item of the
first star of the rule key, the second for the second, and so on. A rule on `items.*.code` that
asks for `items.*.type` reads the type of the same item.

The star is filled with the map key or list position itself, not with its text. So a key that holds a
dot, is empty, is `null` or is not a `String` leads to its own item. With the rule key
`prices.*.amount`, a rule called for the key `usd.eur` that asks for `prices.*.currency` reads the
`currency` under `usd.eur`, not under `eur` inside `usd`.

Outside a star, a dot always means nesting, a list item is named by its position, such as `0`, and
a map key is matched as it is written.

A path that you name in `fail(attribute, message)` is different: it is looked up next to the current
field first. When the path of the current field or of one of its parents begins that text, up to a
dot, the nearest such one is used and only the rest is read level by level. `input()` of the error
is the value found this way.

**Warning:** under a `*`, a key chosen by the sender may hold a dot. Do not split the `attribute`
text to walk the input: the pieces can lead to another field. Ask the view with a `*` instead.

These mistakes are refused by all four path methods before anything is read or cast:

| Path | Exception |
|---|---|
| `null` | `NullPointerException` |
| empty, or with an empty segment such as `a..b` | `IllegalArgumentException` |
| more stars than the rule key | `DiwanContractsValidationRuleMisplacedException`, code `VALIDATION_RULE_MISPLACED` |

The last one ends the run when your rule does not catch it.

### In an after rule { #after-rule }

A `FieldAwareRule` can be given to [`after`](validator.md#after). It belongs to no field, so
`ruleKey()` is empty, and `get("")` is an `IllegalArgumentException`. Plain paths read input and cast
values as usual. A path with a `*` is a misplaced rule.

### State, sharing and wrappers { #sharing }

The view is handed to the call, so the rule stores nothing. One object can serve many fields,
validators and threads. The view works only during the call it was given to, and only on the thread
of that call.

A rule that wraps a `FieldAwareRule` implements `FieldAwareRule` too, and passes the view on in both
`validate` and `validateMissing`. A call without the view throws `UnsupportedOperationException`.


## What a rule must not do { #must-not }

- **Keep state per field.** One rule object can be used on several fields. Keep only settings, such
  as the minimum, in its fields.
- **Throw for bad input.** A value of the wrong type is a failure: report it with `fail`. An
  exception or an `Error` from a rule ends the whole run, and every result call throws it.
- **Put the value in the message.** A message may name the field, never the value or a part of it.
- **Keep `Failures` or `FieldValues`.** They work only during the call they were given to; a later
  use throws `IllegalStateException`.
- **Call the validator.** A result call from inside a rule throws `VALIDATION_RUN_IN_PROGRESS`.
- **Send an empty message.** `fail` refuses it with an exception, which ends the run.
- **Call `validate` of `anyOf`, `onlyWhen`, `forEach` or `onError`.** Only the validator can run
  them, so the call throws `UnsupportedOperationException`. Put these rules in the rule list
  directly. To handle a rule that throws, use [`onError`](holding-rules.md#on-error); to choose rules
  by a condition, use [`onlyWhen`](holding-rules.md#only-when) or
  [`forEach`](holding-rules.md#for-each).
- **Run another built-in rule inside your own.** Many of them, such as `min`, `same`, `notIn` and the
  date comparisons, are a `FieldAwareRule`: called without the view, they throw
  `UnsupportedOperationException`. The others see only the value you give them, without the placement
  and cast handling they have in the rule list. List them directly.

## Errors { #errors }

The codes a rule can lead to are `VALIDATION_FAILED`, `VALIDATION_TYPE_RULE_DUPLICATE`,
`VALIDATION_RULE_MISPLACED` and `VALIDATION_RUN_IN_PROGRESS`. See [Error codes](../reference/error-codes.md).
