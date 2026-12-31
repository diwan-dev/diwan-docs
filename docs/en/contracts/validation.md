# Validation

The validation contracts describe how a Diwan library checks a map of input data against rules and
reports what failed. They fix the shape of a rule, of a validator and of its errors. They do not
ship any rule, so the rules and the engine come from the library that implements them.

They live in package `org.aristonis.diwan.contracts.validation`. They were added in 0.4.0.

## The types

| Type | What it is |
|---|---|
| `ValidationRule` | One check on one value. You write `ruleName()` and `validate`. |
| `Failures` | The callback a rule uses to report a failure. |
| `FieldAwareRule` | A rule that reads other fields through a view it gets with each call. |
| `FieldValues` | The view of input values and cast values that a field-aware rule reads. |
| `Factory` | Builds a `Validator` from data and rules. It never changes rule text. |
| `Validator` | Runs the rules once and gives the result. It is also a `MessageProvider`. |
| `ValidationErrors` | All errors of one run, grouped by field in insertion order. |
| `FieldErrors` | The errors of one field. It finds an error by rule name. |
| `ValidationError` | One failure: field, raw input, message, rule object, message key, parameters and rule key. |
| `DiwanContractsValidationException` | The abstract base of the validation errors. Each error code has its own public final class in `org.aristonis.diwan.contracts.validation.exception`. `DiwanContractsValidationFailedException` carries the errors of a failed run. |
| `UncompromisedVerifier` | The hook a leaked-password rule uses to ask an outside source. |
| `ValidatesWhenResolved` | An input object that checks itself when it is created. |

A kit for your own validator, `ValidatorContract`, is in the separate test artifact. See
[Test your own validator](#test-your-own-validator). A kit for your own verifier,
`UncompromisedVerifierContract`, is in the separate test artifact. See
[Test your own verifier](#test-your-own-verifier).

## Write a rule

A rule has a name and one method. `ruleName()` is the name used in `FieldErrors.rule(name)`. It
returns the same text on every call and matches
`[a-z][a-z0-9_]*`: a lowercase letter first, then lowercase letters, digits or underscores. It has
no dot and no colon. `implicit()`, [`allowsNull()`](#accept-a-null-value) and
[`stopsOnFailure()`](#stop-a-field-after-a-failure) are `false` unless you override them. The message
a rule reports is a finished sentence that may name the field.

A rule reports a failure through `Failures` and returns. It never throws for bad input. A value of
the wrong type is a failure like any other, not an exception. A rule never puts the value in its
message, because the value may be a password or a token.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class MaxLength implements ValidationRule {
        private final int limit;

        MaxLength(int limit) {
            this.limit = limit;
        }

        @Override
        public String ruleName() {
            return "max_length";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof String) || ((String) value).length() > limit) {
                fail.fail("The " + attribute + " must be a text of at most " + limit + " characters.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class MaxLength(private val limit: Int) : ValidationRule {
        override fun ruleName(): String = "max_length"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is String || value.length > limit) {
                fail.fail("The $attribute must be a text of at most $limit characters.")
            }
        }
    }
    ```

## The Failures callback

`Failures` has two methods that an implementation writes.

- `fail(message)` reports against the attribute the rule runs for.
- `fail(attribute, message)` reports against another attribute, for a rule that checks a group of
  fields.

The message is used as given. The validator never changes it. It is a finished sentence that may
name the field and never holds the input value. It is never empty: an
empty message is rejected with
`MESSAGE_EMPTY`, the same code the [message bag](message-bag.md) uses. A rule may report more than
one failure in one call of `validate`.

A rule can also pass a message key and parameters, for an application that
[writes its own text](#write-your-own-message-text):

- `fail(message, messageKey, parameters)` reports against the attribute the rule runs for.
- `fail(attribute, message, messageKey, parameters)` reports against another attribute.

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class MaxTags implements ValidationRule {
        private final int limit;

        MaxTags(int limit) {
            this.limit = limit;
        }

        @Override
        public String ruleName() {
            return "max_tags";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value instanceof java.util.List<?> tags && tags.size() > limit) {
                fail.fail(
                        "The " + attribute + " field must have at most " + limit + " tags.",
                        "shop.max_tags",
                        Map.of("max", String.valueOf(limit)));
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class MaxTags(private val limit: Int) : ValidationRule {
        override fun ruleName(): String = "max_tags"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value is List<*> && value.size > limit) {
                fail.fail(
                    "The $attribute field must have at most $limit tags.",
                    "shop.max_tags",
                    mapOf("max" to limit.toString()),
                )
            }
        }
    }
    ```

The key is never empty, and the key, the parameters, their names and their values are never null. An
empty key throws `IllegalArgumentException` and a null throws `NullPointerException`. The parameters
are the settings of the rule, never the validated value or any part of it. The validator copies the
map at the call, keeps its order and gives it read-only. A failure reported with the two-argument
forms has no key and no parameters.

Both methods have a default that checks the arguments and calls the matching method without a key, so
a `Failures` that writes only the two methods keeps working. It drops the key and the parameters. A
wrapper that hands a rule its own `Failures` must override the two methods with a key and pass them
on. The same goes for a wrapper around `ValidationError`, for example one that masks `input()`: pass
`messageKey()`, `parameters()` and `ruleKey()` on.

## Missing and null

A rule sees three cases.

- The attribute is present with a value: the rule gets the value.
- The attribute is present and `null`: the rule gets `null`, unless a rule of the path
  [accepts null](#accept-a-null-value).
- The attribute is missing: only rules whose `implicit()` is `true` run. Other rules are skipped.
  The validator calls [`validateMissing(attribute, fail)`](#tell-a-missing-field-from-a-null-value)
  on those rules instead of `validate`, and `cast` with `null` on a type rule.

Override `implicit()` for a rule that must fail on a missing field, such as a "required" rule. An
implicit rule that is not a type rule also runs before the other rules of its path, with the input
value, and when it fails the rest of the path is skipped. See [Run order](#run-order).

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Required implements ValidationRule {
        @Override
        public String ruleName() {
            return "required";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value == null) {
                fail.fail("The " + attribute + " is required.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Required : ValidationRule {
        override fun ruleName(): String = "required"

        override fun implicit(): Boolean = true

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value == null) {
                fail.fail("The $attribute is required.")
            }
        }
    }
    ```

## Tell a missing field from a null value

`validate` gets `null` for a field that is present and `null`. For a field that is missing, the
validator calls `validateMissing(attribute, fail)` on an implicit rule. Its default calls
`validate(attribute, null, fail)`, so a rule such as `Required` treats both cases the same. Override
it to treat them differently. `Present` below is your own rule. It accepts a `null` and fails only
when the field is missing:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Present implements ValidationRule {
        @Override
        public String ruleName() {
            return "present";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // The field is there, so there is nothing to check.
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            fail.fail("The " + attribute + " field must be present.");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Present : ValidationRule {
        override fun ruleName(): String = "present"

        override fun implicit(): Boolean = true

        // The field is there, so there is nothing to check.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit

        override fun validateMissing(attribute: String, fail: Failures) {
            fail.fail("The $attribute field must be present.")
        }
    }
    ```

| Input | Method the validator calls | Result of `present` |
|---|---|---|
| The field is missing | `validateMissing` | fails |
| The field is present and `null` | `validate` | passes |
| The field is present with a value | `validate` | passes |

- Overriding `validateMissing` has no effect unless `implicit()` returns `true`.
- It is never called on an `after` rule or on a [type rule](#type-rules). An implicit type rule gets
  `cast(attribute, null, fail)` for a missing field.
- A [field-aware rule](#rules-that-read-other-fields) gets the same two calls with a view of the
  fields: `validateMissing(attribute, fields, fail)`.

## Type rules

A type rule turns the input value into the type the other rules of its field check. It is a
`TypeRule<T>`, which is a `ValidationRule` with one more method, `cast(attribute, value, fail)`. It
returns the value the other rules receive, such as the number 25 for the text `"25"`. The validator
calls `cast` and never `validate` on a type rule. Name the rule with `ruleName()` as for any other
rule.

- **Run order.** In each rule list the type rule runs first, whatever its place in the list. Implicit
  rules that are not type rules run before it, with the input value. See [Run order](#run-order).
- **A failed cast.** A cast failed when the rule called `fail` at least once during `cast`, on any
  attribute. The value it returned is then ignored. The other rules of that list are skipped at that
  path, and the failure is reported under the `ruleName()` of the type rule. The rules of other
  fields and of other paths still run. When the type rule is implicit, a failed cast skips the rest of
  the path in every rule list.
- **The cast value.** The other rules of the list that are not implicit get the cast value as their
  `value`. A null return without a call to `fail` is the cast value: a field that may be null.
- **The result.** `validate()` and `validated()` hold the cast value for a path whose list has a
  type rule, and the input value for every other path. With the input
  `{name: "jhon Duo", age: "25"}`, `name` with a plain rule and `age` with a type rule to `Integer`,
  the result is `{name="jhon Duo", age=25}`.
- **The input.** The input map is never changed. `get` of a field view and the value of an `after`
  rule are input values. To read a cast value of another field, see
  [Read cast values](#read-cast-values).
- **A wrapping rule.** A rule that wraps a type rule, for example to change its message, must itself
  implement `TypeRule` and return the wrapped cast. It forwards `implicit()`, `allowsNull()` and
  `stopsOnFailure()`. To [accept null](#accept-a-null-value) or to
  [stop a field](#stop-a-field-after-a-failure) you need no wrapper.
- **A missing field.** A field missing from the input stays out of `validate()` and `validated()`,
  even when an implicit type rule was called for it; that cast can only fail the field.
- **Two lists, one path.** When two rule lists with type rules reach one path, `validated()` holds the
  cast of the last list in run order.
- **One per list.** A rule list holds at most one type rule. A second one makes `make` or
  `sometimes` throw `DiwanContractsValidationTypeRuleDuplicateException`, code
  `VALIDATION_TYPE_RULE_DUPLICATE`, kind `USAGE`. See the
  [error code reference](reference/error-codes.md).

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class ToInteger implements TypeRule<Integer> {
        @Override
        public String ruleName() {
            return "integer";
        }

        @Override
        public Integer cast(String attribute, Object value, Failures fail) {
            String text = String.valueOf(value);
            if (!text.matches("[0-9]{1,9}")) {
                fail.fail("The " + attribute + " must be a whole number.");
                return null;
            }
            return Integer.valueOf(text);
        }
    }

    static Map<String, Object> typed(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "jhon Duo");
        data.put("age", "25");
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Collections.<ValidationRule>singletonList(new MaxLength(20)));
        rules.put("age", Arrays.<ValidationRule>asList(new ToInteger()));
        return factory.make(data, rules).validated();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class ToInteger : TypeRule<Int> {
        override fun ruleName(): String = "integer"

        override fun cast(attribute: String, value: Any?, fail: Failures): Int? {
            val text = value.toString()
            if (!Regex("[0-9]{1,9}").matches(text)) {
                fail.fail("The $attribute must be a whole number.")
                return null
            }
            return text.toInt()
        }
    }
    ```

## Accept a null value

A rule accepts a present `null` for its field by returning `true` from `allowsNull()`. The validator
then skips the other checks of that path, so a field may be left empty and still be checked when it
has a value. The contracts ship no such rule. `Nullable` below is your own, and it uses `ToInteger`
from [Type rules](#type-rules):

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Nullable implements ValidationRule {
        @Override
        public String ruleName() {
            return "nullable";
        }

        @Override
        public boolean allowsNull() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // Nothing to check: the declaration is the whole rule.
        }
    }

    static Map<String, Object> optionalAge(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("age", null);
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("age", Arrays.<ValidationRule>asList(new Nullable(), new ToInteger()));
        return factory.make(data, rules).validated(); // {age=null}
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Nullable : ValidationRule {
        override fun ruleName(): String = "nullable"

        override fun allowsNull(): Boolean = true

        // Nothing to check: the declaration is the whole rule.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit
    }

    fun optionalAge(factory: Factory): Map<String, Any?> {
        val data: Map<String, Any?> = mapOf("age" to null)
        val rules = linkedMapOf<String, List<ValidationRule>>("age" to listOf(Nullable(), ToInteger()))
        return factory.make(data, rules).validated() // {age=null}
    }
    ```

When the input value is present and `null` and any rule of the path allows it:

- Only the implicit rules of the path are called. This holds for every rule list that reaches the
  path, lists added by `sometimes` included, wherever the declaring rule stands.
- A type rule that is not implicit is not called, and `validated()` keeps `null`. An implicit type
  rule is called, and its cast value is the result.

Only a real `null` counts. Empty text, zero, `false`, an empty list or map, a missing field and a
cast that returns `null` do not.

`allowsNull()` returns the same value on every call, and the validator reads it before any rule of
the path runs. It has no meaning on an `after` rule. A rule that wraps another rule forwards it.

## Rules that read other fields

A rule that needs more than its own value implements `FieldAwareRule`. The validator gives it a
`FieldValues` view as an argument of the call. You write `ruleName()` and
`validate(attribute, value, fields, fail)`. The rule stores nothing, so one object may serve many
validators and threads. An `after` rule may be field-aware too.

The view reads two kinds of value:

| Method | What it gives | Runs a cast |
|---|---|---|
| `has(path)` | `true` when the field is present in the input, a `null` value included. | No |
| `get(path)` | The input value. `null` both for a `null` value and for a missing field. | No |
| `hasCast(path)` | `false` when the field is missing or its cast failed, `true` otherwise. | It may |
| `getCast(path)` | The value as the [type rule](#type-rules) of the path casts it. `null` for a `null` value and when `hasCast` is `false`. | It may |
| `ruleKey()` | The rule key of the rule list that holds the rule. | No |

### Read input values

`RequiredWhen` below is your own rule. It is on `items.*.code` and needs the code only when the type
of the same item is `"book"`:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class RequiredWhen implements FieldAwareRule {
        private final String other;
        private final Object expected;

        RequiredWhen(String other, Object expected) {
            this.other = other;
            this.expected = expected;
        }

        @Override
        public String ruleName() {
            return "required_when";
        }

        @Override
        public boolean implicit() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (value == null && expected.equals(fields.get(other))) {
                fail.fail("The " + attribute + " is required.");
            }
        }
    }

    static Validator orderLines(Factory factory) {
        Map<String, Object> data = Collections.<String, Object>singletonMap("items", Arrays.asList(
                Collections.singletonMap("type", "book"),
                Collections.singletonMap("type", "pen")));
        Map<String, List<ValidationRule>> rules = Collections.singletonMap("items.*.code",
                Collections.<ValidationRule>singletonList(new RequiredWhen("items.*.type", "book")));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class RequiredWhen(private val other: String, private val expected: Any) : FieldAwareRule {
        override fun ruleName(): String = "required_when"

        override fun implicit(): Boolean = true

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (value == null && expected == fields[other]) {
                fail.fail("The $attribute is required.")
            }
        }
    }

    fun orderLines(factory: Factory): Validator {
        val data: Map<String, Any?> =
            mapOf("items" to listOf(mapOf("type" to "book"), mapOf("type" to "pen")))
        val rules = mapOf<String, List<ValidationRule>>(
            "items.*.code" to listOf(RequiredWhen("items.*.type", "book")),
        )
        return factory.make(data, rules)
    }
    ```

The first item is a book without a code, so `items.0.code` fails. The second item is a pen, so it
passes. `RequiredWhen` is implicit, so it also runs for a missing field: the default
`validateMissing(attribute, fields, fail)` calls `validate` with a `null` value. Override it to treat
a missing field differently from a present `null`.

A path follows these rules:

- It is written like a rule key, with dots for nesting, and is always read from the top of the input.
  A list item is named by `0|[1-9][0-9]*` and a map key is matched by `equals`.
- A `*` takes the item of the current field. The first star of the path stands for the item that the
  first star of the rule key stands for in this call, the second for the second, and so on.
- A star is filled with the map key or the list position itself, so an item whose key holds a dot, is
  empty, is `null` or is not a `String` is found. Where one path has a list and the other a map,
  position 0 and the key `"0"` name each other.

`get` may return `null`, a `String`, a `Number`, a `Boolean`, a map, a list or any other object. A
map or list is read-only at every depth. Any other object is returned as it is. Check the type of
each value you read, and report an unexpected one as a failure, never as an exception.

### Read your own field and a sibling

`ruleKey()` is the key as written, stars included. `get(ruleKey())` reads the input value of the
field the rule is called for, and `get(ruleKey() + "_confirmation")` reads the field beside it.
Under a key such as `users.*.password`, both stay in the item of the call. `Confirmed` below is your
own rule:

=== "Java"
    ```java
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;

    final class Confirmed implements FieldAwareRule {
        @Override
        public String ruleName() {
            return "confirmed";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            String own = fields.ruleKey();
            String confirmation = own + "_confirmation";
            if (!fields.has(confirmation)
                    || !Objects.equals(fields.get(own), fields.get(confirmation))) {
                fail.fail("The " + attribute + " confirmation does not match.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues

    class Confirmed : FieldAwareRule {
        override fun ruleName(): String = "confirmed"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val own = fields.ruleKey()
            val confirmation = "${own}_confirmation"
            if (!fields.has(confirmation) || fields[own] != fields[confirmation]) {
                fail.fail("The $attribute confirmation does not match.")
            }
        }
    }
    ```

`Confirmed` reads both values with `get`, so it compares input with input, even when the field has a
type rule.

- The key stays that of the rule's own list when the rule runs ahead of it, as an implicit rule
  does.
- For rules added by `sometimes`, it is the attribute given there.
- When the key ends in a star, as `tags.*` does, `ruleKey() + "_confirmation"` is
  `tags.*_confirmation`. Its last segment is not a star, so it names a map key of that exact text.
- For an `after` rule the key is empty, so `get(ruleKey())` is an empty path and throws.

### Read cast values

`value` is the cast value when the rule list has a type rule and your rule is not implicit, and the
input value otherwise. Compare like with like:

| Your rule's `value` is | Read the other field with |
|---|---|
| A cast value: the list has a type rule and the rule is not implicit. | `getCast` |
| An input value: the list has no type rule, or the rule is implicit. | `get` |

A rule cannot tell which of the two its `value` is, because that depends on the list it is put in. A
rule that has to be right in every list reads both sides through the view:
`getCast(ruleKey())` with `getCast(other)`, or `get(ruleKey())` with `get(other)`.

In this example `After` is your own rule, and `end` must be a later date than `start`:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.time.format.DateTimeParseException;
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.TypeRule;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class ToDate implements TypeRule<LocalDate> {
        @Override
        public String ruleName() {
            return "date";
        }

        @Override
        public LocalDate cast(String attribute, Object value, Failures fail) {
            try {
                return LocalDate.parse(String.valueOf(value));
            } catch (DateTimeParseException e) {
                fail.fail("The " + attribute + " must be a date such as 2026-01-31.");
                return null;
            }
        }
    }

    final class After implements FieldAwareRule {
        private final String other;

        After(String other) {
            this.other = other;
        }

        @Override
        public String ruleName() {
            return "after";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            Object earlier = fields.getCast(other);
            if (!(value instanceof LocalDate) || !(earlier instanceof LocalDate)
                    || !((LocalDate) value).isAfter((LocalDate) earlier)) {
                fail.fail("The " + attribute + " must be a date after the " + other + " field.");
            }
        }
    }

    static Validator booking(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("end", Arrays.<ValidationRule>asList(new ToDate(), new After("start")));
        rules.put("start", Collections.<ValidationRule>singletonList(new ToDate()));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import java.time.format.DateTimeParseException
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.TypeRule
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class ToDate : TypeRule<LocalDate> {
        override fun ruleName(): String = "date"

        override fun cast(attribute: String, value: Any?, fail: Failures): LocalDate? =
            try {
                LocalDate.parse(value.toString())
            } catch (e: DateTimeParseException) {
                fail.fail("The $attribute must be a date such as 2026-01-31.")
                null
            }
    }

    class After(private val other: String) : FieldAwareRule {
        override fun ruleName(): String = "after"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            val earlier = fields.getCast(other)
            if (value !is LocalDate || earlier !is LocalDate || !value.isAfter(earlier)) {
                fail.fail("The $attribute must be a date after the $other field.")
            }
        }
    }

    fun booking(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "end" to listOf(ToDate(), After("start")),
            "start" to listOf(ToDate()),
        )
        return factory.make(data, rules)
    }
    ```

`end` stands before `start` in the map, and the comparison still sees the `LocalDate` of `start`. On
`items.*.end`, `new After("items.*.start")` reads the start of the same item in the same way.

`getCast` may run a cast, and then throws what the cast threw. So may `hasCast`. A throw from a cast
made this way ends the run with that same object, even when the asking rule catches it.

`has` and `hasCast` answer different questions. `has` true with `hasCast` false means the cast
failed. Both false means the field is missing.

- **Cast once.** A field is cast when it is first asked for or at its own turn, whichever comes
  first. Each rule list casts a path at most once per run, and a `null` cast value is kept. A field
  is cast on demand even when its own rules are skipped.
- **Which value.** A path with a type rule gives the cast value. A path without a type rule of its own
  gives the input value, even when paths below it have type rules. When several rule lists with a
  type rule reach the path, the last list in run order whose type rule is called for the value
  decides, lists added by `sometimes` included.
- **The input path.** A path is looked up in the input, never inside the cast value of a parent.
- **A null that is allowed.** A present `null` that a rule [accepts](#accept-a-null-value) is not cast
  by a type rule that is not implicit. An implicit type rule is called, and the view gives its value.
- **Read-only.** Each map and list that `getCast` returns is an unmodifiable copy, so a later change
  to the object the cast returned does not show in it. Any other object is returned as it is.
- **Errors.** The failures of a cast made on demand are held and reported under the type rule at the
  field's own turn. They are dropped when that turn never comes, because the run stopped first or the
  path was skipped.

A type rule never gets the view, even when it also implements `FieldAwareRule`. The validator calls
its `cast` only, so a cast cannot ask for another cast.

### Read the fields in an after rule

A field-aware `after` rule has no field of its own. Its `ruleKey()` is empty, its paths are plain,
without a star, and it reports with `fail(attribute, message)`. Its view reads input values and cast
values like any other. `DateOrder` below is your own rule and uses `ToDate` from above:

=== "Java"
    ```java
    import java.time.LocalDate;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.FieldAwareRule;
    import org.aristonis.diwan.contracts.validation.FieldValues;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class DateOrder implements FieldAwareRule {
        @Override
        public String ruleName() {
            return "date_order";
        }

        @Override
        public void validate(String attribute, Object value, FieldValues fields, Failures fail) {
            if (!fields.hasCast("start") || !fields.hasCast("end")) {
                return; // A missing field or a failed cast: there is nothing to compare.
            }
            Object start = fields.getCast("start");
            Object end = fields.getCast("end");
            if (!(start instanceof LocalDate) || !(end instanceof LocalDate)
                    || !((LocalDate) end).isAfter((LocalDate) start)) {
                fail.fail("end", "The end must be a date after the start field.");
            }
        }
    }

    static Validator period(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("start", Collections.<ValidationRule>singletonList(new ToDate()));
        rules.put("end", Collections.<ValidationRule>singletonList(new ToDate()));
        return factory.make(data, rules).after(new DateOrder());
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.time.LocalDate
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.FieldAwareRule
    import org.aristonis.diwan.contracts.validation.FieldValues
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class DateOrder : FieldAwareRule {
        override fun ruleName(): String = "date_order"

        override fun validate(attribute: String, value: Any?, fields: FieldValues, fail: Failures) {
            if (!fields.hasCast("start") || !fields.hasCast("end")) {
                return // A missing field or a failed cast: there is nothing to compare.
            }
            val start = fields.getCast("start")
            val end = fields.getCast("end")
            if (start !is LocalDate || end !is LocalDate || !end.isAfter(start)) {
                fail.fail("end", "The end must be a date after the start field.")
            }
        }
    }

    fun period(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "start" to listOf(ToDate()),
            "end" to listOf(ToDate()),
        )
        return factory.make(data, rules).after(DateOrder())
    }
    ```

### Mistakes in a path

These are mistakes in the code, and they throw. A throw ends the run, as for
[any rule](#run-once). All four path methods behave the same, and each refuses the path before the
input is read or a cast is run. A mistaken path is never read as a missing field.

| Mistake | What is thrown |
|---|---|
| A `null` path | `NullPointerException` |
| An empty path, or a path with an empty segment | `IllegalArgumentException` |
| A path with more stars than the rule key | `DiwanContractsValidationRuleMisplacedException`, code `VALIDATION_RULE_MISPLACED` |
| Any star in a path asked by an `after` rule | `DiwanContractsValidationRuleMisplacedException`, code `VALIDATION_RULE_MISPLACED` |
| A call of `validate(attribute, value, fail)` or `validateMissing(attribute, fail)` on a field-aware rule | `UnsupportedOperationException` |

Never build a path from an input value or from a map key of the input: a dot, a `*` or an empty part
in it changes which field the path names, or makes the call throw. Read the map or list with `get` and
look inside it instead. The `IllegalArgumentException` does not quote the path. The
`DiwanContractsValidationRuleMisplacedException` names the rule only. The two calls without the view
throw so that a check that could not run is never taken for a pass. Do not override them.

The view is valid only during the call it was given for. Do not keep it. It is not thread-safe.

### Wrap a field-aware rule

A rule that wraps a field-aware rule implements `FieldAwareRule` too. It passes the view on in both
`validate` and `validateMissing`, and forwards `ruleName()`, `implicit()`, `allowsNull()` and
`stopsOnFailure()`.

In Kotlin, do not write the wrapper with `by`: Kotlin does not forward the default methods of a Java
interface, so `implicit()` turns `false` and the rule may never run. Forward each method yourself.

## Build and run a validator

`Factory.make(data, rules)` builds a validator. `rules` maps a field to its list of rules. Use an
insertion-ordered map such as `LinkedHashMap`, because rules and errors keep that order.

A rule key may contain `*` as a whole path segment. It stands for each existing list item or map
value at that place. The rule then gets the concrete path, such as `tags.1`. When there are no
items, nothing runs. The list of such a key runs path by path: it finishes one concrete path, its
cast and then its rules, before it starts the next.

A list index in a rule key is `0|[1-9][0-9]*`. `tags.01` and `tags.+1` name no list item. This applies only when the segment addresses a list. When it addresses a map, the segment is matched against the map keys by `equals`, so a key such as `01` is found.

An implementation may refuse a rule that it knows cannot work where it was placed: `make` and
`sometimes` then throw `DiwanContractsValidationRuleMisplacedException` for a rule that asks for more
stars than its rule key has, and `after` for a rule that works on a field only. See the
[error code reference](reference/error-codes.md).

### Size of input

The contract sets no limit on the input. Bound the body size, the nesting depth and the list length
at the parser or HTTP layer, before you call `make`. For JSON, Jackson's `StreamReadConstraints`
sets these limits. Keep the number of rule keys with several `*` segments small, because each `*`
multiplies the paths the run visits.

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    static Validator build(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "A very long name");
        data.put("tags", Arrays.asList("a", "b"));
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Arrays.<ValidationRule>asList(new Required(), new MaxLength(5)));
        rules.put("tags.*", Collections.<ValidationRule>singletonList(new MaxLength(3)));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    fun build(factory: Factory): Validator {
        val data: Map<String, Any?> = mapOf("name" to "A very long name", "tags" to listOf("a", "b"))
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "name" to listOf(Required(), MaxLength(5)),
            "tags.*" to listOf(MaxLength(3)),
        )
        return factory.make(data, rules)
    }
    ```

## Run order

The rule lists run in the order of the map, and lists added by `sometimes` run after them. A list
finishes one path, its cast and then its rules, before it starts the next one. The rules of a path
are those of every rule list that reaches it.

At each path the validator works in this order:

1. When the path is first reached, the implicit rules that are not type rules run, from every list
   that reaches the path, with the input value, or through `validateMissing` when the field is
   missing. The first one that fails ends the path: the other rules there, implicit ones and type rules included, are skipped in every list.
2. When the input value is present and `null` and a rule of the path
   [allows it](#accept-a-null-value), only an implicit type rule is still called.
3. In each list the [type rule](#type-rules) runs first, whatever its place. The other rules of the
   list that are not implicit follow in list order, with the cast value.

## Run once

The first call of `fails()`, `errors()`, `failed()`, `validated()`, `validate()` or
`getMessageBag()` runs the rules once. Later calls return the same result and run nothing.

Every rule of a field runs by default, so a rule that fails does not skip the rules after it. A
failure skips rules only in these cases:

- A failed cast of a [type rule](#type-rules) skips the other rules of its list at that path.
- A failed implicit rule skips the rest of its path.
- A rule of the path [stops the field](#stop-a-field-after-a-failure).
- The validator [stops the whole run](#stop-the-whole-run).

`sometimes(...)` adds rules for fields when a condition on the data is true. `after(rule)` adds a
`ValidationRule` that runs once after all field rules. Both, and `stopOnFirstFailure()`, must come
before the first result call. Called once the run has started, during it or after it, they throw
`DiwanContractsValidationAlreadyRunException`, code `VALIDATION_ALREADY_RUN`.

An `after` rule is called with the attribute `""` and the read-only input map as its value. It
reports with `fail(attribute, message)`; `fail(message)` records under `""`. Its errors carry its own
`ruleName()`. It may also implement `FieldAwareRule`, see
[Read the fields in an after rule](#read-the-fields-in-an-after-rule). Its `allowsNull()` and
`stopsOnFailure()` are not read.

A rule that throws an exception or an `Error` ends the run. The first result call rethrows that same
object, and every later result call throws the same object again without running anything. A
`VirtualMachineError` (`StackOverflowError`, `OutOfMemoryError`, `InternalError`) is the exception:
it passes through the run unstored, and the validator must not be used after one: every later result
call throws `VALIDATION_RUN_IN_PROGRESS`, so a broken run never reads as a pass. To try again,
build a new validator. A type rule that throws while it is
[cast on demand](#read-cast-values) ends the run in the same way, even when
the asking rule catches it. To handle one case without ending the run, wrap the rule: see
[Handle a throwing rule](#handle-a-throwing-rule). A result call made from inside a rule, while the run is in progress, throws
`DiwanContractsValidationRunInProgressException`, code `VALIDATION_RUN_IN_PROGRESS`. If a `sometimes` condition throws,
the exception leaves `sometimes(...)`, nothing is stored and the validator stays usable.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class NoSpareKeys implements ValidationRule {
        @Override
        public String ruleName() {
            return "no_spare_keys";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            Map<?, ?> input = (Map<?, ?>) value;
            if (input.size() > 3) {
                fail.fail("form", "The form has too many fields.");
            }
        }
    }

    static boolean check(Validator validator) {
        validator.sometimes("nickname", Collections.<ValidationRule>singletonList(new MaxLength(10)),
                data -> data.containsKey("nickname"));
        validator.after(new NoSpareKeys());
        return validator.fails();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class NoSpareKeys : ValidationRule {
        override fun ruleName(): String = "no_spare_keys"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if ((value as Map<*, *>).size > 3) {
                fail.fail("form", "The form has too many fields.")
            }
        }
    }

    fun check(validator: Validator): Boolean {
        validator.sometimes("nickname", listOf(MaxLength(10))) { data -> data.containsKey("nickname") }
        validator.after(NoSpareKeys())
        return validator.fails()
    }
    ```

## Stop a field after a failure

By default a failing rule does not skip the rules after it. A rule that returns `true` from
`stopsOnFailure()` changes that for its path: the first failure there skips the rules that remain.
The contracts ship no such rule. `Bail` below is your own:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class Bail implements ValidationRule {
        @Override
        public String ruleName() {
            return "bail";
        }

        @Override
        public boolean stopsOnFailure() {
            return true;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            // Nothing to check: the declaration is the whole rule.
        }
    }

    static Validator signUp(Factory factory, Map<String, Object> data) {
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("password", Arrays.<ValidationRule>asList(
                new Bail(), new MaxLength(64), new Confirmed()));
        return factory.make(data, rules);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator

    class Bail : ValidationRule {
        override fun ruleName(): String = "bail"

        override fun stopsOnFailure(): Boolean = true

        // Nothing to check: the declaration is the whole rule.
        override fun validate(attribute: String, value: Any?, fail: Failures) = Unit
    }

    fun signUp(factory: Factory, data: Map<String, Any?>): Validator {
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "password" to listOf(Bail(), MaxLength(64), Confirmed()),
        )
        return factory.make(data, rules)
    }
    ```

If the password is longer than 64 characters, `Confirmed` does not run.

- A failure by any rule running at the path counts, whatever attribute it reports under. A failed
  cast counts too.
- It covers every rule list that reaches the path, lists added by `sometimes` included, wherever the
  declaring rule stands.
- A failure reported under this path by a rule that runs at another path does not count. Other paths
  still run.

`stopsOnFailure()` returns the same value on every call, and the validator reads it before any rule of
the path runs. It has no meaning on an `after` rule. A rule that wraps another rule forwards it.

## Stop the whole run

`stopOnFirstFailure()` on the validator ends the run at its first failure. Without it, every rule
list runs:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Factory;
    import org.aristonis.diwan.contracts.validation.ValidationErrors;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    static ValidationErrors firstFailure(Factory factory) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("name", "A very long name");
        data.put("city", "A very long city");
        Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
        rules.put("name", Collections.<ValidationRule>singletonList(new MaxLength(5)));
        rules.put("city", Collections.<ValidationRule>singletonList(new MaxLength(5)));
        return factory.make(data, rules).stopOnFirstFailure().errors();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Factory
    import org.aristonis.diwan.contracts.validation.ValidationErrors
    import org.aristonis.diwan.contracts.validation.ValidationRule

    fun firstFailure(factory: Factory): ValidationErrors {
        val data: Map<String, Any?> = mapOf("name" to "A very long name", "city" to "A very long city")
        val rules = linkedMapOf<String, List<ValidationRule>>(
            "name" to listOf(MaxLength(5)),
            "city" to listOf(MaxLength(5)),
        )
        return factory.make(data, rules).stopOnFirstFailure().errors()
    }
    ```

Both values are too long, but the errors hold the failure of `name` only: `city` is not checked.

The rule list in progress finishes its current path first, so that path may report more than one
failure. After that no further path, rule list or `after` rule runs, and their failures are not
reported. A failure recorded by an `after` rule also stops the `after` rules that follow it. A second
call of `stopOnFirstFailure()` changes nothing. Call it before the first result call. Once the run
has started it throws `DiwanContractsValidationAlreadyRunException`, code `VALIDATION_ALREADY_RUN`.

## Handle a throwing rule

A rule that throws ends the run for the whole validator. To keep the run going, wrap the rule in
a rule of your own. The wrapper catches the `Throwable` and decides what to do with it:

- A `VirtualMachineError` is rethrown. The process is in no state to carry on.
- A `DiwanContractsValidationRunInProgressException` is rethrown. It reports a
  misuse of the validator, not a fault in the rule.
- On an `InterruptedException` the wrapper sets the interrupt flag again.
- Every other throwable is logged through the application's own logger: its class and stack, and
  never the input value. Then the wrapper records a failure for the field through
  `Failures.fail`, so the field is reported as invalid and the other fields still run.

A throw is never treated as a pass.

The wrapper must forward `implicit()`, `allowsNull()`, `stopsOnFailure()` and `validateMissing`.
Without the first three, the validator loses those declarations. Without `validateMissing`, a missing
field reaches the inner `validate` as `null`, so a wrapped
[`present`](#tell-a-missing-field-from-a-null-value) rule accepts a missing field. The one below wraps a plain rule. A wrapper of a `TypeRule` or a
`FieldAwareRule` must implement the same interface and pass the calls on.

A wrapper cannot keep the run going after a throw from a cast made on demand. When the inner rule
calls `getCast` or `hasCast` and that cast throws, the run still ends with the object the cast
threw, even though the wrapper catches it.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationRunInProgressException;

    final class Guarded implements ValidationRule {
        private static final System.Logger LOG = System.getLogger("app.validation");

        private final ValidationRule inner;

        Guarded(ValidationRule inner) {
            this.inner = inner;
        }

        @Override
        public String ruleName() {
            return inner.ruleName();
        }

        @Override
        public boolean implicit() {
            return inner.implicit();
        }

        @Override
        public boolean allowsNull() {
            return inner.allowsNull();
        }

        @Override
        public boolean stopsOnFailure() {
            return inner.stopsOnFailure();
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            guard(attribute, fail, () -> inner.validate(attribute, value, fail));
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            guard(attribute, fail, () -> inner.validateMissing(attribute, fail));
        }

        private void guard(String attribute, Failures fail, Runnable call) {
            try {
                call.run();
            } catch (VirtualMachineError fatal) {
                throw fatal;
            } catch (Throwable thrown) {
                if (thrown instanceof DiwanContractsValidationRunInProgressException) {
                    throw (DiwanContractsValidationRunInProgressException) thrown;
                }
                if (thrown instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                LOG.log(System.Logger.Level.ERROR,
                        "Rule " + inner.ruleName() + " threw " + thrown.getClass().getName(), thrown);
                fail.fail("The " + attribute + " could not be checked. Try again later.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationRunInProgressException

    class Guarded(private val inner: ValidationRule) : ValidationRule {
        private companion object {
            val LOG: System.Logger = System.getLogger("app.validation")
        }

        override fun ruleName(): String = inner.ruleName()

        override fun implicit(): Boolean = inner.implicit()

        override fun allowsNull(): Boolean = inner.allowsNull()

        override fun stopsOnFailure(): Boolean = inner.stopsOnFailure()

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            guard(attribute, fail) { inner.validate(attribute, value, fail) }
        }

        override fun validateMissing(attribute: String, fail: Failures) {
            guard(attribute, fail) { inner.validateMissing(attribute, fail) }
        }

        private fun guard(attribute: String, fail: Failures, call: () -> Unit) {
            try {
                call()
            } catch (fatal: VirtualMachineError) {
                throw fatal
            } catch (thrown: Throwable) {
                if (thrown is DiwanContractsValidationRunInProgressException) {
                    throw thrown
                }
                if (thrown is InterruptedException) {
                    Thread.currentThread().interrupt()
                }
                LOG.log(
                    System.Logger.Level.ERROR,
                    "Rule ${inner.ruleName()} threw ${thrown.javaClass.name}",
                    thrown,
                )
                fail.fail("The $attribute could not be checked. Try again later.")
            }
        }
    }
    ```

The wrapper decides, for one rule, what a throw means. The validator itself never treats a throw
as a pass. Without a wrapper, the first result call throws the rule's `Throwable`. The wrapper
above reports a failure after it catches and logs, so no error is lost. The log line holds the
rule name and the throwable, never the input value.

For a rule that may fail for a short time, such as a call to an outside service, the catch block
can call the inner rule again a fixed number of times before it records the failure. Keep the
count in a named constant. Retry only a rule that fails before it calls `fail`: a message recorded
on one try stays recorded on the next.

## Read the errors

`errors()` returns `ValidationErrors`, grouped by field in insertion order.

- `field(name)` gives the `FieldErrors` of one field. `rule(ruleName)` there finds an error by the
  name from `ruleName()`.
- `has(name)`, `fields()`, `all()`, `isEmpty()` and `count()` read the whole result. `count()` is
  the number of errors, not of fields.
- `toMap()` gives every field with its list of errors as an unmodifiable copy.

A `ValidationError` has `field()`, `input()`, `message()`, `rule()`, `messageKey()`, `parameters()`
and `ruleKey()`. `messageKey()` is empty and `parameters()` is an empty map when the rule gave none.
`ruleKey()` is the rule key as written, such as `tags.*`, when the failure is under exactly the path
the rule was called for. Otherwise it is the reported field, also for a child of that path, and for
an `after` rule it is always the reported field. `input()` is the raw value
that failed, and `null` when the field was missing. Masking a sensitive value before it is shown
or logged is the job of the application. Do not log or serialize `errors()` as it is, because
`input()` always returns the raw value. Field paths are not sanitized either. A path can hold user
text, such as a newline, control characters or markup. Escape it before you log it, and encode it
for the output format, for example HTML or JSON, before you send it out.

`validated()` returns only the input keys that are present and have a rule of their own, plus the
parent maps or lists needed to hold them. A parent key with a rule and no rule under it comes back
with its whole value, because that value is what the rule checked. When a parent and keys under it
both have rules, only the ruled keys under it come back. When the input value at such a parent is a map
or a list, the cast of a type rule on the parent is not in the result; a ruled key under it still holds its
own cast. A present key whose value is null is kept with the value null. The keys come in rule order. The result is an unmodifiable nested copy
that keeps the input shape: a map stays a map, and kept list items stay a List in input order,
renumbered from 0.

`failed()` on the validator returns `Map<String, List<ValidationRule>>`: for each failed field, the
rules that failed.

=== "Java"
    ```java
    import java.util.Optional;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.Validator;

    static String maxLengthMessage(Validator validator) {
        Optional<ValidationError> error = validator.errors().field("name").rule("max_length");
        int total = validator.errors().count();
        return error.map(ValidationError::message).orElse("no max_length error, " + total + " in all");
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator

    fun maxLengthMessage(validator: Validator): String {
        val error = validator.errors().field("name").rule("max_length")
        val total = validator.errors().count()
        return error.map { it.message() }.orElse("no max_length error, $total in all")
    }
    ```

## Write your own message text

The application owns the text its user reads. The validator never renders or translates text, and the
contract carries no `Locale`. An error gives `messageKey()`, `parameters()`, `ruleKey()` and
`message()`, a finished English sentence that may name the field and never holds the input value. That
sentence is the fallback.

Look up your template by the message key, and fill its `{name}` placeholders from the parameters:

=== "Java"
    ```java
    import java.util.Map;
    import java.util.regex.Matcher;
    import java.util.regex.Pattern;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    static final Pattern PLACEHOLDER = Pattern.compile("\\{(\\w+)\\}");

    static String text(ValidationError error, Map<String, String> templates) {
        String template = templates.get(error.messageKey().orElse(""));
        if (template == null) {
            return error.message();
        }
        Matcher matcher = PLACEHOLDER.matcher(template);
        StringBuffer text = new StringBuffer();
        while (matcher.find()) {
            String value = error.parameters().getOrDefault(matcher.group(1), matcher.group());
            matcher.appendReplacement(text, Matcher.quoteReplacement(value));
        }
        return matcher.appendTail(text).toString();
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationError

    val placeholder = Regex("\\{(\\w+)\\}")

    fun text(error: ValidationError, templates: Map<String, String>): String {
        val template = templates[error.messageKey().orElse("")] ?: return error.message()
        return placeholder.replace(template) { match ->
            error.parameters()[match.groupValues[1]] ?: match.value
        }
    }
    ```

The templates can come from any source your platform has, such as a resource bundle, string resources
or a database. Read the raw template and fill it yourself:

=== "Java"
    ```java
    Map<String, String> templates = Map.of(
            "shop.max_tags", "Don't add more than {max} tags.");

    for (ValidationError error : validator.errors().all()) {
        String line = text(error, templates);
    }
    ```
=== "Kotlin"
    ```kotlin
    val templates = mapOf(
        "shop.max_tags" to "Don't add more than {max} tags.",
    )

    for (error in validator.errors().all()) {
        val line = text(error, templates)
    }
    ```

Fill all placeholders in one pass. `MessageFormat` reads an apostrophe as a quotation mark: it drops
the apostrophe and leaves a `{0}` after it unfilled. A chain of `replace` calls can also replace text
that an earlier call has just inserted.

Each rule chooses its own key, so the library that ships the rules lists its keys. Your own rules give
theirs as shown in [The Failures callback](#the-failures-callback). A failure without a key, or with a
key you have no template for, keeps its sentence. To name the field, look up a label by `ruleKey()`:
it is `tags.*` when `tags.1` failed, so one label covers every item. A rule on `items.*.start` that
reports `items.2.end` gives the rule key `items.2.end`, not `items.*.end`. For a label, replace the
index segments yourself.

## DiwanContractsValidationFailedException

`validate()` and `validated()` return the validated data when every rule passes. When a rule fails,
they throw `DiwanContractsValidationFailedException`, code `VALIDATION_FAILED`. This is a normal case, not a bug.

- `errors()` exists only on this class, not on the base or on the other validation errors. It returns a frozen copy of the errors of the run. Later changes to the source do not
  show in it.
- The context holds `fieldCount` and `errorCount`.
- The message is a constant text. It never contains a field name or a value.

An exception read back from a serialization stream has an empty `errors()`. Only the code, the
message and the two counts survive, because the errors hold raw input and rule objects and are not
serialized. Never decide anything on the errors of a deserialized exception, and never deserialize
data from an untrusted source into it.

`toString()` of every error and result type prints counts only. No field name, key or value is in
any text. Field paths and bag keys are not sanitized, so do not put secrets in them.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    static void run(Validator validator) {
        try {
            validator.validate();
        } catch (DiwanContractsValidationFailedException e) {
            int fields = (Integer) e.context().get("fieldCount");
            System.out.println(e.errorCode().caseName() + ": " + fields + " fields failed");
            e.errors().all().forEach(error -> System.out.println(error.message()));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    fun run(validator: Validator) {
        try {
            validator.validate()
        } catch (e: DiwanContractsValidationFailedException) {
            val fields = e.context()["fieldCount"] as Int
            println("${e.errorCode().caseName()}: $fields fields failed")
            e.errors().all().forEach { println(it.message()) }
        }
    }
    ```

## Plug in a leaked-password check

`UncompromisedVerifier` is the hook a rule calls to ask whether a value appears in a list of leaked
values. The contract has one method, `verify(CharSequence value, int threshold)`. It returns
`true` when the value was seen at most `threshold` times.

- An empty value returns `false` without asking the source. The text `"0"` is a value like any
  other.
- When the source cannot be reached, or answers with an error, the verifier throws
  `DiwanContractsValidationVerifierUnavailableException`, code `VALIDATION_VERIFIER_UNAVAILABLE`. The check fails closed: an
  unreachable source never means the value is safe. The exception has no cause and no URL.
- Other `RuntimeException`s propagate unchanged.
- A negative `threshold` throws `IllegalArgumentException`.

The contract has no hashing and no HTTP. The implementation decides how to ask, and what it sends
is its own concern.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.UncompromisedVerifier;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class Uncompromised implements ValidationRule {
        private final UncompromisedVerifier verifier;

        Uncompromised(UncompromisedVerifier verifier) {
            this.verifier = verifier;
        }

        @Override
        public String ruleName() {
            return "uncompromised";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!(value instanceof CharSequence) || !verifier.verify((CharSequence) value, 0)) {
                fail.fail("The " + attribute + " has appeared in a data leak. Choose another.");
            }
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.UncompromisedVerifier
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Uncompromised(private val verifier: UncompromisedVerifier) : ValidationRule {
        override fun ruleName(): String = "uncompromised"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value !is CharSequence || !verifier.verify(value, 0)) {
                fail.fail("The $attribute has appeared in a data leak. Choose another.")
            }
        }
    }
    ```

## Test your own validator

If you write your own `Factory`, the contract test kit `ValidatorContract` checks it against every
rule above. It is plain Java. A broken rule is an `AssertionError`, so any test framework can run
it, and it needs no extra dependency. It lives in the test artifact
`org.aristonis:diwan-contracts-testing`, in the same version as the contracts jar. Add it in test
scope, as shown on [Message bag](message-bag.md#test-your-own-bag).

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

Give the kit a supplier that returns a new factory on every call, such as `MyFactory::new` in Java
or `{ MyFactory() }` in Kotlin. The kit calls the supplier once for every check, so each check
gets its own factory and no check sees another check's state. A supplier that returns a shared
instance breaks that rule. A supplier that returns `null` fails the check that asked for the
factory. The kit supplies its own rules to the factory, so your application rules are not needed.

`verifyAll()` runs every check and reports all the broken rules together. `checks()` returns one
`ContractCheck` per rule, with `name()` and `run()`, so a test framework can report each rule on
its own.

JUnit, one test method, or one dynamic test per check:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyValidatorContractTest {

        @Test
        void followsTheValidatorContract() {
            new ValidatorContract(MyFactory::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new ValidatorContract(MyFactory::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyValidatorContractTest {

        @Test
        fun followsTheValidatorContract() {
            ValidatorContract { MyFactory() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            ValidatorContract { MyFactory() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

TestNG, one test method:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract;
    import org.testng.annotations.Test;

    public class MyValidatorContractTest {

        @Test
        public void followsTheValidatorContract() {
            new ValidatorContract(MyFactory::new).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract
    import org.testng.annotations.Test

    class MyValidatorContractTest {

        @Test
        fun followsTheValidatorContract() {
            ValidatorContract { MyFactory() }.verifyAll()
        }
    }
    ```

Kotest, one test per check:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.validation.ValidatorContract

    class MyValidatorContractTest : FunSpec({
        ValidatorContract { MyFactory() }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

The kit has 127 checks. Each name has the shape `validator.<group>.<rule>`.

| Group | What it checks |
|---|---|
| `validator.run.*` | a run calls each rule once, whichever result method comes first, and later calls give the same result |
| `validator.throwing.*` | a rule that throws makes every later call throw the same object, and the rule does not run again |
| `validator.progress.*` | a result method called from inside a rule is refused with a usage error, and the validator stays usable |
| `validator.sometimes.*` | conditional rules run in call order, copy their input at the call, and are refused after the run |
| `validator.after.*` | after rules run once, after the field rules, with an empty attribute and a read-only input |
| `validator.report.*` | a passing rule leaves no error, each failure goes to its named field, and its message key, parameters and rule key arrive, in order and read-only |
| `validator.errors.*` | errors are found by field and rule name, counted per error, and missing input is null |
| `validator.input.*` | implicit rules run for missing input through `validateMissing`, a field-aware rule getting its view there, a present null goes to `validate`, and present falsy values reach every rule |
| `validator.make.*` | `make` copies the data and the rules, so later changes by the caller do not reach the validator |
| `validator.wildcard.*` | a star expands to one path per item, a path is finished before the next starts, and empty or non-container items are handled |
| `validator.path.*` | list indexes are plain digits only |
| `validator.messages.*` | messages are kept as given, and the message bag mirrors the errors |
| `validator.validated.*` | validated data keeps only the checked keys, in the shape of the input |
| `validator.type.*` | a type rule runs first, a failed cast skips the other rules of its list, the other rules and the validated data get the cast value, the input stays unchanged, a second type rule in one list is refused, a field missing from the input stays out of the result, and the cast of the last list wins on a shared path |
| `validator.allowsNull.*` | a present null that a rule allows reaches only implicit rules, on every list at the path, and other values reach every rule |
| `validator.stopsOnFailure.*` | a failure at a path that declares it skips the rest of that path, and no other path |
| `validator.implicit.*` | implicit rules run first at a path with the input value, and a failing one skips the rest of the path |
| `validator.stopOnFirstFailure.*` | the run stops after the path of the first failure, after rules included, and the option is refused once the run has started |
| `validator.casts.*` | a field-aware rule reads another field's cast value, each field is cast once, missing, failed and null values stay apart, and a type rule never gets the view |
| `validator.fields.*` | a field-aware rule gets the view with its calls, its failures are recorded, next to a type rule it gets the cast value, input values and cast values are read apart and read-only, a present null is told from a missing field, a star names the item of the holding list's key, an `after` rule reads plain paths, a mistaken path throws, and a rule that is also a type rule is only cast |
| `validator.order.*` | failed fields keep the recorded order, and each failed rule keeps its identity |
| `validator.readOnly.*` | returned results cannot be changed and do not follow later changes to the source |
| `validator.leak.*` | no error text, trace or field path holds an input value |

A check name never changes and never disappears once shipped. When the rules grow, checks are added
in the same release, so a new version of the kit can fail an implementation that passed the old
one.

## Test your own verifier

If you write your own `UncompromisedVerifier`, the contract test kit `UncompromisedVerifierContract`
checks it against every rule above. It is plain Java. A broken rule is an `AssertionError`, so any
test framework can run it, and it needs no network and no list of leaked values. It lives in the
test artifact `org.aristonis:diwan-contracts-testing`, in the same version as the contracts jar.
Add it in test scope, as shown on [Message bag](message-bag.md#test-your-own-bag).

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

Give the kit a factory. It receives a `VerifierSource` and returns a new verifier that asks that
source for the count of a value, through `timesSeen(CharSequence)`. The kit decides what the source
answers: a count, or one of two failure signals, `VerifierSource.Unreachable` and
`VerifierSource.ErrorAnswer`. Your verifier must turn each signal into
`new DiwanContractsValidationVerifierUnavailableException()` with no cause, no text and no value of the signal. The
factory must return a new verifier on every call.

`verifyAll()` runs every check and reports all the broken rules together. `checks()` returns one
`ContractCheck` per rule, with `name()` and `run()`, so a test framework can report each rule on
its own.

JUnit, one test method, or one dynamic test per check:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyVerifierContractTest {

        @Test
        void followsTheVerifierContract() {
            new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new UncompromisedVerifierContract(source -> new MyVerifier(source))
                    .checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyVerifierContractTest {

        @Test
        fun followsTheVerifierContract() {
            UncompromisedVerifierContract { source -> MyVerifier(source) }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            UncompromisedVerifierContract { source -> MyVerifier(source) }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

TestNG, one test method:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract;
    import org.testng.annotations.Test;

    public class MyVerifierContractTest {

        @Test
        public void followsTheVerifierContract() {
            new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract
    import org.testng.annotations.Test

    class MyVerifierContractTest {

        @Test
        fun followsTheVerifierContract() {
            UncompromisedVerifierContract { source -> MyVerifier(source) }.verifyAll()
        }
    }
    ```

Kotest, one test per check:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.validation.UncompromisedVerifierContract

    class MyVerifierContractTest : FunSpec({
        UncompromisedVerifierContract { source -> MyVerifier(source) }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

The kit has 8 checks. Each name has the shape `verifier.<group>.<rule>`.

| Group | What it checks |
|---|---|
| `verifier.threshold.*` | a count at the threshold passes, a count above it fails, a negative threshold is rejected |
| `verifier.empty.*` | an empty value fails without asking the source, and `"0"` is a value like any other |
| `verifier.unavailable.*` | an unreachable source and an error answer both throw the unavailable error, and a value is never accepted without an answer |

A check name never changes and never disappears once shipped. When the rules grow, checks are added
in the same release, so a new version of the kit can fail an implementation that passed the old
one.

## Input objects

A type that implements `ValidatesWhenResolved` checks itself. `validateResolved()` returns when the
data passes. When it fails, it throws `DiwanContractsValidationFailedException`, code `VALIDATION_FAILED`, the same
as `validate()`.

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.ValidatesWhenResolved;
    import org.aristonis.diwan.contracts.validation.Validator;

    final class SignUp implements ValidatesWhenResolved {
        private final Validator validator;

        SignUp(Validator validator) {
            this.validator = validator;
        }

        @Override
        public void validateResolved() {
            validator.validate();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidatesWhenResolved
    import org.aristonis.diwan.contracts.validation.Validator

    class SignUp(private val validator: Validator) : ValidatesWhenResolved {
        override fun validateResolved() {
            validator.validate()
        }
    }
    ```

## Thread safety

A validator is built for one run on one thread. Build a new one for each input. A rule keeps no
state from one call to the next, so one rule object may serve many validators and threads. A
`FieldAwareRule` gets its view with each call, so it has nothing to store.

## Errors and codes

`DiwanContractsValidationException` is abstract and extends `DiwanContractsException` (a `DiwanException`). Each code has its own public final class in `org.aristonis.diwan.contracts.validation.exception` (`MESSAGE_EMPTY` has its class in `org.aristonis.diwan.contracts.support.exception`), and a catch of the base covers all the validation classes. The codes belong to `DiwanContractsErrorCode`.

| Code | Class | Kind | When |
|---|---|---|---|
| `VALIDATION_FAILED` | `DiwanContractsValidationFailedException` | `DATA` | `validate()`, `validated()` or `validateResolved()` found a failed rule. |
| `VALIDATION_ALREADY_RUN` | `DiwanContractsValidationAlreadyRunException` | `USAGE` | `sometimes`, `after` or `stopOnFirstFailure` was called once the run had started. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `DiwanContractsValidationVerifierUnavailableException` | `TRANSIENT` | A verifier could not reach its source. |
| `MESSAGE_EMPTY` | `DiwanContractsMessageEmptyException` | `USAGE` | A rule reported an empty message. |
| `VALIDATION_RUN_IN_PROGRESS` | `DiwanContractsValidationRunInProgressException` | `USAGE` | A result method was called from inside a rule while the run was in progress, or after a `VirtualMachineError` ended the run. |
| `VALIDATION_TYPE_RULE_DUPLICATE` | `DiwanContractsValidationTypeRuleDuplicateException` | `USAGE` | A rule list given to `make` or `sometimes` holds two or more type rules. |
| `VALIDATION_RULE_MISPLACED` | `DiwanContractsValidationRuleMisplacedException` | `USAGE` | A rule asked for a path with more stars than its rule key, a rule that works on a field was given to `after`, or a rule that builds a field name from its rule key has a key that ends in a star. |

See the [error code reference](reference/error-codes.md) for the context keys and what to do.
