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
| `Factory` | Builds a `Validator` from data and rules. It never changes rule text. |
| `Validator` | Runs the rules once and gives the result. It is also a `MessageProvider`. |
| `ValidationErrors` | All errors of one run, grouped by field in insertion order. |
| `FieldErrors` | The errors of one field. It finds an error by rule name. |
| `ValidationError` | One failure: field, raw input, message and the rule object. |
| `DiwanContractsValidationException` | The abstract base of the validation errors. Each error code has its own public final class in `org.aristonis.diwan.contracts.validation.exception`. `DiwanContractsValidationFailedException` carries the errors of a failed run. |
| `UncompromisedVerifier` | The hook a leaked-password rule uses to ask an outside source. |
| `ValidatesWhenResolved` | An input object that checks itself when it is created. |

A kit for your own validator, `ValidatorContract`, is in the separate test artifact. See
[Test your own validator](#test-your-own-validator). A kit for your own verifier,
`UncompromisedVerifierContract`, is in the separate test artifact. See
[Test your own verifier](#test-your-own-verifier).

## Write a rule

A rule has a name and one method. `ruleName()` is the name used in `FieldErrors.rule(name)` and by
an application to find a translation. It returns the same text on every call and matches
`[a-z][a-z0-9_]*`: a lowercase letter first, then lowercase letters, digits or underscores. It has
no dot and no colon. `implicit()` is `false` unless you override it. The message a rule reports is
a finished sentence that may name the field.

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

`Failures` has two methods.

- `fail(message)` reports against the attribute the rule runs for.
- `fail(attribute, message)` reports against another attribute, for a rule that checks a group of
  fields.

The message is used as given. The validator never changes it. It is a finished sentence that may
name the field and never holds the input value. It is never empty: an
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
                fail.fail("The " + attribute + " must match the " + other + " field.");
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
                fail.fail("The $attribute must match the $other field.")
            }
        }
    }
    ```

## Type rules

A type rule turns the input value into the type the other rules of its field check. It is a
`TypeRule<T>`, which is a `ValidationRule` with one more method, `cast(attribute, value, fail)`. It
returns the value the other rules receive, such as the number 25 for the text `"25"`. The validator
calls `cast` and never `validate` on a type rule. Name the rule with `ruleName()` as for any other
rule.

- **Run order.** In each rule list the type rule runs first, whatever its place in the list.
- **A failed cast.** A cast failed when the rule called `fail` at least once during `cast`, on any
  attribute. The value it returned is then ignored. The other rules of that list are skipped at that
  path, and the failure is reported under the `ruleName()` of the type rule. The rules of other
  fields and of other paths still run.
- **The cast value.** The other rules of the list get the cast value as their `value`. A null return without a call to `fail` is the cast
  value: a field that may be null.
- **The result.** `validate()` and `validated()` hold the cast value for a path whose list has a
  type rule, and the input value for every other path. With the input
  `{name: "jhon Duo", age: "25"}`, `name` with a plain rule and `age` with a type rule to `Integer`,
  the result is `{name="jhon Duo", age=25}`.
- **The input.** The input map is never changed. A data-aware rule and an `after` rule see the input
  values, not the cast values.
- **A wrapping rule.** A rule that wraps a type rule (nullable, message, stop early) must itself implement `TypeRule` and return the wrapped cast. A nullable wrapper returns `null` without calling `fail`.
- **A missing field.** A field missing from the input stays out of `validate()` and `validated()`, even when an implicit type rule was called for it; that cast can only fail the field.
- **Two lists, one path.** When two rule lists with type rules reach one path, `validated()` holds the cast of the last list in run order.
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

## Build and run a validator

`Factory.make(data, rules)` builds a validator. `rules` maps a field to its list of rules. Use an
insertion-ordered map such as `LinkedHashMap`, because rules and errors keep that order.

A rule key may contain `*` as a whole path segment. It stands for each existing list item or map
value at that place. The rule then gets the concrete path, such as `tags.1`. When there are no
items, nothing runs.

A list index in a rule key is `0|[1-9][0-9]*`. `tags.01` and `tags.+1` name no list item. This applies only when the segment addresses a list. When it addresses a map, the segment is matched against the map keys by `equals`, so a key such as `01` is found.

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

## Run once

The first call of `fails()`, `errors()`, `failed()`, `validated()`, `validate()` or
`getMessageBag()` runs the rules once. Every rule of a field runs by default, so a rule that fails
does not skip the rules after it. The one exception is a failed cast of a
[type rule](#type-rules), which skips the other rules of its list at that path. A rule that stops
early is a rule that wraps others. Later calls
return the same result and run nothing.

`sometimes(...)` adds rules for fields when a condition on the data is true. `after(rule)` adds a
`ValidationRule` that runs once after all field rules. Both must come before the first result call.
Called once the run has started, during it or after it, they throw `DiwanContractsValidationAlreadyRunException`, code
`VALIDATION_ALREADY_RUN`.

An `after` rule is called with the attribute `""` and the read-only input map as its value. It
reports with `fail(attribute, message)`; `fail(message)` records under `""`. Its errors carry its own
`ruleName()`. It may also implement `DataAwareRule`.

A rule that throws an exception or an `Error` ends the run. The first result call rethrows that same
object, and every later result call throws the same object again without running anything. A
`VirtualMachineError` (`StackOverflowError`, `OutOfMemoryError`, `InternalError`) is the exception:
it passes through the run unstored, and the validator must not be used after one. To try again,
build a new validator. To handle one case without ending the run, wrap the rule: see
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
        public void validate(String attribute, Object value, Failures fail) {
            try {
                inner.validate(attribute, value, fail);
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

        override fun validate(attribute: String, value: Any?, fail: Failures) {
            try {
                inner.validate(attribute, value, fail)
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

A `ValidationError` has `field()`, `input()`, `message()` and `rule()`. `input()` is the raw value
that failed, and `null` when the field was missing. Masking a sensitive value before it is shown
or logged is the job of the application. Do not log or serialize `errors()` as it is, because
`input()` always returns the raw value. Field paths are not sanitized either. A path can hold user
text, such as a newline, control characters or markup. Escape it before you log it, and encode it
for the output format, for example HTML or JSON, before you send it out.

`validated()` returns only the input keys that are present and have a rule of their own, plus the
parent maps or lists needed to hold them. A parent key with a rule and no rule under it comes back
with its whole value, because that value is what the rule checked. When a parent and keys under it
both have rules, only the ruled keys under it come back. A present key whose value is null is kept with the value null. The keys come in rule order. The result is an unmodifiable nested copy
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

## Translate an error message

The validator never renders or translates text. The message of an error is one finished English
sentence. It may name the field and never holds the input value. The contract carries no `Locale`.

An application translates on its own, with the tools of its platform. It reads `error.rule().ruleName()`
and `error.field()`, looks up a text for the rule name and puts the field into it. When no text is
found, it shows `error.message()`.

On a desktop app, with a `ResourceBundle` for the user's locale:

=== "Java"
    ```java
    import java.text.MessageFormat;
    import java.util.Locale;
    import java.util.ResourceBundle;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    // messages_ar.properties: validation.max_length=الحقل {0} طويل جدا.
    static String translate(ValidationError error, Locale locale) {
        ResourceBundle bundle = ResourceBundle.getBundle("messages", locale);
        String key = "validation." + error.rule().ruleName();
        return bundle.containsKey(key)
                ? MessageFormat.format(bundle.getString(key), error.field())
                : error.message();
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.text.MessageFormat
    import java.util.Locale
    import java.util.ResourceBundle
    import org.aristonis.diwan.contracts.validation.ValidationError

    // messages_ar.properties: validation.max_length=الحقل {0} طويل جدا.
    fun translate(error: ValidationError, locale: Locale): String {
        val bundle = ResourceBundle.getBundle("messages", locale)
        val key = "validation." + error.rule().ruleName()
        return if (bundle.containsKey(key)) {
            MessageFormat.format(bundle.getString(key), error.field())
        } else {
            error.message()
        }
    }
    ```

In a Spring web app, with the `MessageSource` and the locale of the request:

=== "Java"
    ```java
    import java.util.Locale;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.springframework.context.MessageSource;

    static String translate(MessageSource messageSource, ValidationError error, Locale locale) {
        return messageSource.getMessage(
                "validation." + error.rule().ruleName(),
                new Object[] {error.field()},
                error.message(),
                locale);
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Locale
    import org.aristonis.diwan.contracts.validation.ValidationError
    import org.springframework.context.MessageSource

    fun translate(messageSource: MessageSource, error: ValidationError, locale: Locale): String =
        messageSource.getMessage(
            "validation." + error.rule().ruleName(),
            arrayOf(error.field()),
            error.message(),
            locale,
        )
    ```

On Android, with the string resources of the device language:

=== "Java"
    ```java
    import android.content.Context;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    // res/values-ar/strings.xml: <string name="validation_max_length">الحقل %1$s طويل جدا.</string>
    static String translate(Context context, ValidationError error) {
        String name = "validation_" + error.rule().ruleName();
        int id = context.getResources().getIdentifier(name, "string", context.getPackageName());
        return id != 0 ? context.getString(id, error.field()) : error.message();
    }
    ```
=== "Kotlin"
    ```kotlin
    import android.content.Context
    import org.aristonis.diwan.contracts.validation.ValidationError

    // res/values-ar/strings.xml: <string name="validation_max_length">الحقل %1$s طويل جدا.</string>
    fun translate(context: Context, error: ValidationError): String {
        val name = "validation_" + error.rule().ruleName()
        val id = context.resources.getIdentifier(name, "string", context.packageName)
        return if (id != 0) context.getString(id, error.field()) else error.message()
    }
    ```

The rule name is the key, so a rule keeps one text for every field. Use a rule name that is a valid
resource name on Android, such as `max_length`. The fallback is the rule's own sentence, so an
untranslated rule still shows a readable message.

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

The kit has 66 checks. Each name has the shape `validator.<group>.<rule>`.

| Group | What it checks |
|---|---|
| `validator.run.*` | a run calls each rule once, whichever result method comes first, and later calls give the same result |
| `validator.throwing.*` | a rule that throws makes every later call throw the same object, and the rule does not run again |
| `validator.progress.*` | a result method called from inside a rule is refused with a usage error, and the validator stays usable |
| `validator.sometimes.*` | conditional rules run in call order, copy their input at the call, and are refused after the run |
| `validator.after.*` | after rules run once, after the field rules, with an empty attribute and a read-only input |
| `validator.report.*` | a passing rule leaves no error, and each failure goes to its named field |
| `validator.errors.*` | errors are found by field and rule name, counted per error, and missing input is null |
| `validator.input.*` | implicit rules run for missing input, and present falsy values reach every rule |
| `validator.make.*` | `make` copies the data and the rules, so later changes by the caller do not reach the validator |
| `validator.wildcard.*` | a star expands to one path per item, and empty or non-container items are handled |
| `validator.path.*` | list indexes are plain digits only |
| `validator.messages.*` | messages are kept as given, and the message bag mirrors the errors |
| `validator.validated.*` | validated data keeps only the checked keys, in the shape of the input |
| `validator.type.*` | a type rule runs first, a failed cast skips the other rules of its list, the other rules and the validated data get the cast value, the input stays unchanged, a second type rule in one list is refused, a field missing from the input stays out of the result, and the cast of the last list wins on a shared path |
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

A validator is built for one run on one thread. Build a new one for each input. Rules may be shared
between validators only if they keep no state, so a rule that implements `DataAwareRule` or
`ValidatorAwareRule` should be created for each validator.

## Errors and codes

`DiwanContractsValidationException` is abstract and extends `DiwanContractsException` (a `DiwanException`). Each code has its own public final class in `org.aristonis.diwan.contracts.validation.exception` (`MESSAGE_EMPTY` has its class in `org.aristonis.diwan.contracts.support.exception`), and a catch of the base covers all the validation classes. The codes belong to `DiwanContractsErrorCode`.

| Code | Class | Kind | When |
|---|---|---|---|
| `VALIDATION_FAILED` | `DiwanContractsValidationFailedException` | `DATA` | `validate()`, `validated()` or `validateResolved()` found a failed rule. |
| `VALIDATION_ALREADY_RUN` | `DiwanContractsValidationAlreadyRunException` | `USAGE` | `sometimes` or `after` was called after the first result. |
| `VALIDATION_VERIFIER_UNAVAILABLE` | `DiwanContractsValidationVerifierUnavailableException` | `TRANSIENT` | A verifier could not reach its source. |
| `MESSAGE_EMPTY` | `DiwanContractsMessageEmptyException` | `USAGE` | A rule reported an empty message. |
| `VALIDATION_RUN_IN_PROGRESS` | `DiwanContractsValidationRunInProgressException` | `USAGE` | A result method was called from inside a rule while the run was in progress. |
| `VALIDATION_TYPE_RULE_DUPLICATE` | `DiwanContractsValidationTypeRuleDuplicateException` | `USAGE` | A rule list given to `make` or `sometimes` holds two or more type rules. |

See the [error code reference](reference/error-codes.md) for the context keys and what to do.
