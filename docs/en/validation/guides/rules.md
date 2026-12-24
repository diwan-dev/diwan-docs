# Rules { #rules }

A rule is an object that checks one value. You write it as a class that implements the
`ValidationRule` contract, and you give it to a [validator](validator.md) under a field name. Diwan
Validation ships [type rules](type-rules.md), [presence rules](presence-rules.md),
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
you wrote it, so write a finished sentence. To translate it, use `ruleName()` and the field. A rule
can report under another field with `fail(attribute, message)`.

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
does not cast. A wrapper of a rule that reads other fields implements the same interface and passes
the call on.

## Reading other fields { #other-fields }

A rule can read other fields in three ways: `FieldAwareRule` for some fields as they are in the input,
`DataAwareRule` for the whole input, and `CastAwareRule` for the cast value of another field.

### Some other fields { #field-aware }

A rule that implements `FieldAwareRule` gets an `InputValues` view with each call. `get(path)` gives
the input value and `has(path)` tells a missing field from a `null`. A `*` in the path stands for the
same item as in the rule key. The rule stores nothing, so one object can serve many validators.

With a type rule in the same list, `value` is the cast value while `get` still gives the input value.
To compare cast values, use a [`CastAwareRule`](#other-fields).

`GiftCode` answers a missing field with `validateMissing` and a present value with `validate`:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.InputValues;

    public final class GiftCode implements FieldAwareRule {
        @Override
        public void validate(String attribute, Object value, InputValues input, Failures fail) {
            if (isGift(input) && !(value instanceof String code && code.startsWith("G-"))) {
                fail.fail("The " + attribute + " field must be a gift code.");
            }
        }

        @Override
        public void validateMissing(String attribute, InputValues input, Failures fail) {
            if (isGift(input)) {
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

        private boolean isGift(InputValues input) {
            return "gift".equals(input.get("items.*.type"));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.InputValues

    class GiftCode : FieldAwareRule {
        override fun validate(attribute: String, value: Any?, input: InputValues, fail: Failures) {
            if (isGift(input) && !(value is String && value.startsWith("G-"))) {
                fail.fail("The $attribute field must be a gift code.")
            }
        }

        override fun validateMissing(attribute: String, input: InputValues, fail: Failures) {
            if (isGift(input)) {
                fail.fail("The $attribute field must be sent for a gift.")
            }
        }

        override fun ruleName(): String = "gift_code"

        override fun implicit(): Boolean = true

        private fun isGift(input: InputValues): Boolean = input.get("items.*.type") == "gift"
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

### The whole input { #data-aware }

A rule that implements `DataAwareRule` receives the whole input, read-only, before each call. It
holds input values, never cast values:

=== "Java"
    ```java
    import java.util.Map;
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.DataAwareRule;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class SameAs implements ValidationRule, DataAwareRule {
        private final String other;
        private Map<String, Object> data;

        public SameAs(String other) {
            this.other = other;
        }

        @Override
        public void setData(Map<String, Object> data) {
            this.data = data;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!Objects.equals(value, data.get(other))) {
                fail.fail("The " + attribute + " field must match " + other + ".");
            }
        }

        @Override
        public String ruleName() {
            return "same_as";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.DataAwareRule
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class SameAs(private val other: String) : ValidationRule, DataAwareRule {
        private var data: Map<String, Any?> = emptyMap()

        override fun setData(data: Map<String, Any?>) {
            this.data = data
        }

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value != data[other]) {
                fail.fail("The $attribute field must match $other.")
            }
        }

        override fun ruleName(): String = "same_as"
    }
    ```

A rule that needs the cast value of another field implements `CastAwareRule`. It reads it from a
`CastValues` view with a full field path. Here `DateType` casts text to a date and `AfterDate` checks
that one date follows another:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import org.aristonis.diwan.contracts.validation.CastAwareRule;
    import org.aristonis.diwan.contracts.validation.CastValues;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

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

    public final class AfterDate implements ValidationRule, CastAwareRule {
        private final String other;
        private CastValues casts;

        public AfterDate(String other) {
            this.other = other;
        }

        @Override
        public void setCasts(CastValues casts) {
            this.casts = casts;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof LocalDate date)) {
                fail.fail("The " + attribute + " field must be a date.");
            } else if (casts.get(other) instanceof LocalDate start && !date.isAfter(start)) {
                fail.fail("The " + attribute + " field must be after " + other + ".");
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
    import org.aristonis.diwan.contracts.validation.CastAwareRule
    import org.aristonis.diwan.contracts.validation.CastValues
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule
    import org.aristonis.diwan.contracts.validation.ValidationRule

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

    class AfterDate(private val other: String) : ValidationRule, CastAwareRule {
        private lateinit var casts: CastValues

        override fun setCasts(casts: CastValues) {
            this.casts = casts
        }

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is LocalDate) {
                fail.fail("The $attribute field must be a date.")
                return
            }
            val start = casts.get(other)
            if (start is LocalDate && !value.isAfter(start)) {
                fail.fail("The $attribute field must be after $other.")
            }
        }

        override fun ruleName(): String = "after_date"
    }
    ```

Use it with a type rule on both fields. The order of the two keys does not matter, because a field is
cast when it is first asked for:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("end", List.of(new DateType(), new AfterDate("start")));
    rules.put("start", List.of(new DateType()));
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "end" to listOf(DateType(), AfterDate("start")),
        "start" to listOf(DateType()),
    )
    ```

`casts.get(path)` gives the cast value, or the input value when the path has no type rule.
`casts.has(path)` is `false` for a missing field and for a failed cast, and `true` for a field whose
value is `null`. A path with `*` names nothing. A type rule never receives a `CastValues` view.

### Paths under a star { #paths-under-a-star }

A path that a rule gives to `casts.get` or `casts.has`, or names in `fail(attribute, message)`, is
looked up next to the current field first. When the path of the current field or of one of its
parents begins the asked path, up to a dot, the nearest such one is used, and only the rest is read
level by level from there. Any other path is read level by level from the top of the input, as is every path an `after` rule
asks for.

So a data key with a dot does not lead to another field. With the rule key `prices.*.amount`, a rule
called for `prices.usd.eur.amount` that asks for `prices.usd.eur.currency` reads the `currency`
under the key `usd.eur`, not under `eur` inside `usd`. For an error reported with
`fail(attribute, message)`, `input()` is the value found this way.

**Warning for a data-aware rule:** under a `*`, a key chosen by the sender may hold a dot. Do not
split the `attribute` text to walk the input map: the pieces can lead to another field, and your
rule would then compare with a value the sender placed there. Use a cast-aware rule instead. To
reach a sibling field, replace the last part of `attribute`, which your rule key fixes, and give the
result to `casts.get`.

## What a rule must not do { #must-not }

- **Keep state per field.** One rule object can be used on several fields. Keep only settings, such
  as the minimum, in its fields. The view that `setData` or `setCasts` gives is set again before
  each call, and a rule that receives one must not be shared between validators.
- **Throw for bad input.** A value of the wrong type is a failure: report it with `fail`. An
  exception or an `Error` from a rule ends the whole run, and every result call throws it.
- **Put the value in the message.** A message may name the field, never the value or a part of it.
- **Keep `Failures`, `CastValues` or `InputValues`.** They work only during the call they were given to; a later
  use throws `IllegalStateException`.
- **Call the validator.** A result call from inside a rule throws `VALIDATION_RUN_IN_PROGRESS`.
- **Send an empty message.** `fail` refuses it with an exception, which ends the run.

## Errors { #errors }

The codes a rule can lead to are `VALIDATION_FAILED`, `VALIDATION_TYPE_RULE_DUPLICATE` and
`VALIDATION_RUN_IN_PROGRESS`. See [Error codes](../reference/error-codes.md).
