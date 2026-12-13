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
| `DataAwareRule` | A rule that also needs the whole input map. |
| `ValidatorAwareRule` | A rule that also needs the validator that runs it. |
| `Factory` | Builds a `Validator` from data, rules, custom messages and attribute names. |
| `Validator` | Runs the rules once and gives the result. It is also a `MessageProvider`. |
| `ValidationErrors` | All errors of one run, grouped by field in insertion order. |
| `FieldErrors` | The errors of one field. It finds an error by rule name. |
| `ValidationError` | One failure: field, raw input, message and the rule object. |
| `ValidationException` | The error of the validation area. It carries the errors of a failed run. |
| `UncompromisedVerifier` | The hook a leaked-password rule uses to ask an outside source. |
| `ValidatesWhenResolved` | An input object that checks itself when it is created. |

A kit for your own verifier, `UncompromisedVerifierContract`, is in the separate test artifact. See
[Test your own verifier](#test-your-own-verifier).

## Write a rule

A rule has a name and one method. `ruleName()` is the name used in custom message keys and in
`FieldErrors.rule(name)`. It returns the same text on every call and matches `[a-z][a-z0-9_]*`: a
lowercase letter first, then lowercase letters, digits or underscores. It has no dot and no colon,
because a message key `<field>.<ruleName>` is split at its last dot. `implicit()` is `false`
unless you override it.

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
                fail.fail("The :attribute must be a text of at most " + limit + " characters.");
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
                fail.fail("The :attribute must be a text of at most $limit characters.")
            }
        }
    }
    ```

## The Failures callback

`Failures` has two methods.

- `fail(message)` reports against the attribute the rule runs for.
- `fail(attribute, message)` reports against another attribute, for a rule that checks a group of
  fields.

The message is used as given. The only text the validator replaces is `:attribute`, which becomes
the display name from `attributes`. The message never holds the input value. It is never empty: an
empty message is rejected with
`MESSAGE_EMPTY`, the same code the [message bag](message-bag.md) uses. A rule may report more than
one failure in one call of `validate`.

## Missing and null

A rule sees three cases.

- The attribute is present with a value: the rule gets the value.
- The attribute is present and `null`: the rule gets `null`.
- The attribute is missing: only rules whose `implicit()` is `true` run. Other rules are skipped.

Override `implicit()` for a rule that must fail on a missing field, such as a "required" rule.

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
                fail.fail("The :attribute is required.");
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
                fail.fail("The :attribute is required.")
            }
        }
    }
    ```

## Rules that need data or the validator

A rule that compares a field with another field implements `DataAwareRule`. It gets the input
through `setData(Map<String, Object> data)`. A rule that needs the validator, for example to read
`errors()` of an earlier field, implements `ValidatorAwareRule` and gets it through
`setValidator(Validator validator)`.

The validator calls these setters before it calls `validate` on the rule. The validator builds one
read-only copy of the input and gives that same view to every data-aware rule. A rule keeps the map
as given and never copies it, so a rule cannot change the data of the run. Create a data-aware rule
for each validator: one instance shared between validators would hold the view of the last one.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.Map;
    import java.util.Objects;
    import org.aristonis.diwan.contracts.validation.DataAwareRule;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    final class SameAs implements ValidationRule, DataAwareRule {
        private final String other;
        private Map<String, Object> data = Collections.emptyMap();

        SameAs(String other) {
            this.other = other;
        }

        @Override
        public void setData(Map<String, Object> data) {
            this.data = data;
        }

        @Override
        public String ruleName() {
            return "same";
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (!Objects.equals(value, data.get(other))) {
                fail.fail("The :attribute must match the " + other + " field.");
            }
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

        override fun setData(data: MutableMap<String, Any?>) {
            this.data = data
        }

        override fun ruleName(): String = "same"

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value != data[other]) {
                fail.fail("The :attribute must match the $other field.")
            }
        }
    }
    ```

## Build and run a validator

`Factory.make(data, rules)` builds a validator. `rules` maps a field to its list of rules. Use an
insertion-ordered map such as `LinkedHashMap`, because rules and errors keep that order.

A rule key may contain `*` as a whole path segment. It stands for each existing list item or map
value at that place. The rule then gets the concrete path, such as `tags.1`. When there are no
items, nothing runs.

The second form, `make(data, rules, messages, attributes)`, adds two maps.

- `messages` is keyed `<field>.<ruleName>`, for example `name.max_length`. The key is split at the
  last dot, so the field part may hold dots. It replaces the text of that rule for that field.
- `attributes` maps a field to a display name. The name replaces `:attribute` in the message text.
  No other placeholder is filled, and the validator never puts the input value into a message.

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
        Map<String, String> messages =
                Collections.singletonMap("name.max_length", ":attribute is too long.");
        Map<String, String> attributes = Collections.singletonMap("name", "Full name");
        return factory.make(data, rules, messages, attributes);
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
        val messages = mapOf("name.max_length" to ":attribute is too long.")
        val attributes = mapOf("name" to "Full name")
        return factory.make(data, rules, messages, attributes)
    }
    ```

## Run once

The first call of `fails()`, `errors()`, `failed()`, `validated()`, `validate()` or
`getMessageBag()` runs every rule once. Later calls return the same result and run nothing.

`sometimes(...)` adds rules for fields when a condition on the data is true. `after(rule)` adds a
`ValidationRule` that runs once after all field rules. Both must come before the first result call.
Called after the run, they throw `ValidationException` with code `VALIDATION_ALREADY_RUN`.

An `after` rule is called with the attribute `""` and the read-only input map as its value. It
reports with `fail(attribute, message)`; `fail(message)` records under `""`. Its errors carry its own
`ruleName()`. It may also implement `DataAwareRule`.

A rule that throws ends the run. The first result call throws that exception, and every later
result call throws the same exception again without running anything. To try again, build a new
validator. A result call made from inside a rule, while the run is in progress, throws
`ValidationException` with code `VALIDATION_RUN_IN_PROGRESS`. If a `sometimes` condition throws,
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

## Read the errors

`errors()` returns `ValidationErrors`, grouped by field in insertion order.

- `field(name)` gives the `FieldErrors` of one field. `rule(ruleName)` there finds an error by the
  name from `ruleName()`.
- `has(name)`, `fields()`, `all()`, `isEmpty()` and `count()` read the whole result. `count()` is
  the number of errors, not of fields.
- `toMap()` gives every field with its list of errors as an unmodifiable copy.

A `ValidationError` has `field()`, `input()`, `message()` and `rule()`. `input()` is the raw value
that failed, and `null` when the field was missing. Masking a sensitive value before it is shown
or logged is the job of the application. Do not log or serialize `errors()` as it is, because
`input()` always returns the raw value. Field paths are not sanitized either, so treat a path that
came from user data as user data and encode it before you log it.

`validated()` returns only the input keys that are present and have a rule of their own, plus the
parent maps needed to hold them. A parent key with a rule and no rule under it comes back with its
whole value, because that value is what the rule checked. When a parent and keys under it both have
rules, only the ruled keys under it come back. The result is an unmodifiable nested copy in rule
order.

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

## ValidationException

`validate()` and `validated()` return the validated data when every rule passes. When a rule fails,
they throw `ValidationException` with code `VALIDATION_FAILED`. This is a normal case, not a bug.

- `errors()` returns a frozen copy of the errors of the run. Later changes to the source do not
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
    import org.aristonis.diwan.contracts.validation.ValidationException;
    import org.aristonis.diwan.contracts.validation.Validator;

    static void run(Validator validator) {
        try {
            validator.validate();
        } catch (ValidationException e) {
            int fields = (Integer) e.context().get("fieldCount");
            System.out.println(e.errorCode().caseName() + ": " + fields + " fields failed");
            e.errors().all().forEach(error -> System.out.println(error.message()));
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationException
    import org.aristonis.diwan.contracts.validation.Validator

    fun run(validator: Validator) {
        try {
            validator.validate()
        } catch (e: ValidationException) {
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
  `ValidationException` with code `VALIDATION_VERIFIER_UNAVAILABLE`. The check fails closed: an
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
                fail.fail("The :attribute has appeared in a data leak. Choose another.");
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
                fail.fail("The :attribute has appeared in a data leak. Choose another.")
            }
        }
    }
    ```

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
`ValidationException.verifierUnavailable()` with no cause, no text and no value of the signal. The
factory must return a new verifier on every call.

`verifyAll()` runs every check and reports all the broken rules together. `checks()` returns one
`ContractCheck` per rule, with `name()` and `run()`, so a test framework can report each rule on
its own.

JUnit, one test method, or one dynamic test per check:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract;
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract;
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract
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
    import org.aristonis.diwan.contracts.testing.UncompromisedVerifierContract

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
data passes. When it fails, it throws `ValidationException` with code `VALIDATION_FAILED`, the same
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

A validator is built for one run on one thread. Build a new one for each input. Rules may be shared
between validators only if they keep no state, so a rule that implements `DataAwareRule` or
`ValidatorAwareRule` should be created for each validator.

## Errors and codes

`ValidationException` extends `DiwanContractsException` (a `DiwanException`) and uses the codes of `DiwanContractsErrorCode`.

| Code | Kind | When |
|---|---|---|
| `VALIDATION_FAILED` | `DATA` | `validate()`, `validated()` or `validateResolved()` found a failed rule. |
| `VALIDATION_ALREADY_RUN` | `USAGE` | `sometimes` or `after` was called after the first result. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `TRANSIENT` | A verifier could not reach its source. |
| `MESSAGE_EMPTY` | `USAGE` | A rule reported an empty message. |
| `VALIDATION_RUN_IN_PROGRESS` | `USAGE` | A result method was called from inside a rule while the run was in progress. |

See the [error code reference](reference/error-codes.md) for the context keys and what to do.
