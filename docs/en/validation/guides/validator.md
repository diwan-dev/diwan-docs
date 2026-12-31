# Validator { #validator }

A validator holds your input and your rules, runs the rules once and keeps the outcome. You make one
for each set of input. A rule is an object that implements `ValidationRule`; Diwan Validation ships
[type rules](type-rules.md), [presence rules](presence-rules.md), [comparison rules](comparison-rules.md),
[size rules](size-rules.md), [set rules](set-rules.md), [text rules](text-rules.md), [date rules](date-rules.md),
[format rules](format-rules.md), [`Rules.nullable()`](rules.md#allows-null) and
[`Rules.bail()`](rules.md#stops-on-failure). The examples on this page use `Rules.required()` and
the small rules that [Rules](rules.md) writes: `AtLeast` and `IntegerType`.

## Make a validator { #make }

`ValidatorFactory.make(data, rules)` takes the input, a tree of maps and lists, and the rules of each
field. It runs nothing. The rule map's iteration order is the run order, so pass an ordered map:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("name", "Ann", "age", "30", "role", "admin");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.required()));
    rules.put("age", List.of(Rules.required(), new IntegerType(), new AtLeast(18)));

    Validator validator = new ValidatorFactory().make(input, rules);
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf("name" to "Ann", "age" to "30", "role" to "admin")

    val rules = mapOf(
        "name" to listOf(Rules.required()),
        "age" to listOf(Rules.required(), IntegerType(), AtLeast(18)),
    )

    val validator = ValidatorFactory().make(input, rules)
    ```

`make` copies every map and list of the data, at every depth, and the rule map with its lists. A
later change to your objects never reaches the run. Every other value, a set and an array included,
and every rule object is kept by reference.

## Run once { #run-once }

The first call of `fails()`, `errors()`, `failed()`, `validated()`, `validate()` or
`getMessageBag()` runs the rules. Every later call reads the stored outcome and runs nothing again.

Check for failures, then read the errors or the validated data:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationError;

    if (validator.fails()) {
        Map<String, List<ValidationError>> errors = validator.errors().toMap();
    } else {
        Map<String, Object> data = validator.validated(); // {name=Ann, age=30}
    }
    ```
=== "Kotlin"
    ```kotlin
    if (validator.fails()) {
        val errors = validator.errors().toMap()
    } else {
        val data = validator.validated() // {name=Ann, age=30}
    }
    ```

Here `age` is the `Integer` 30 that the type rule made, and `role` is not there because it has no
rule.

## Result calls { #result-calls }

| Call | Returns |
|---|---|
| `fails()` | `true` when at least one rule reported a failure |
| `validated()` | the validated data; throws when any rule failed |
| `validate()` | the same map as `validated()`, and throws the same way |
| `errors()` | the failures grouped by field, in order of first error |
| `failed()` | the rule objects that failed, by field, in order of first failure |
| `getMessageBag()` | the messages grouped by field; identical texts under one field appear once |

Use `validate()` to check and get the data in one step. When a rule failed it throws
`DiwanContractsValidationFailedException`, code `VALIDATION_FAILED`, which carries the errors:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    try {
        Map<String, Object> data = validator.validate();
    } catch (DiwanContractsValidationFailedException e) {
        for (ValidationError error : e.errors().all()) {
            System.out.println(error.field() + ": " + error.message());
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    try {
        val data = validator.validate()
    } catch (e: DiwanContractsValidationFailedException) {
        for (error in e.errors().all()) {
            println(error.field() + ": " + error.message())
        }
    }
    ```

Read the errors of one field, the failed rules or the message bag:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    String first = validator.errors().field("age").first()
            .map(error -> error.message())
            .orElse("");

    Map<String, List<ValidationRule>> failed = validator.failed();
    Map<String, List<String>> messages = validator.getMessageBag().toMap();
    ```
=== "Kotlin"
    ```kotlin
    val first: String = validator.errors().field("age").first()
        .map { error -> error.message() }
        .orElse("")

    val failed = validator.failed()
    val messages = validator.getMessageBag().toMap()
    ```

The data, the errors and the failed rules are read-only. `getMessageBag()` builds a new bag on every
call, so keep the returned bag if you add messages to it. For what `validated()` holds for nested
input, see [Nested data](nested-data.md#validated).

## Stop on the first failure { #stop-on-first-failure }

By default every rule list runs. `stopOnFirstFailure()` stops the run at the first failure:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(input, rules).stopOnFirstFailure();
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(input, rules).stopOnFirstFailure()
    ```

The rule list in progress finishes its current field first, so that field can still report more than
one error. After that no other field, rule list or `after` rule runs, and their failures are not
reported.

## Add rules on a condition { #sometimes }

`sometimes(attribute, rules, condition)` adds rules when a test on the input holds. Give one field
name or a collection of names:

=== "Java"
    ```java
    import java.util.List;

    validator.sometimes("company", List.of(Rules.required()),
            data -> "business".equals(data.get("type")));

    validator.sometimes(List.of("street", "city"), List.of(Rules.required()),
            data -> data.containsKey("street") || data.containsKey("city"));
    ```
=== "Kotlin"
    ```kotlin
    validator.sometimes("company", listOf(Rules.required())) { data -> data["type"] == "business" }

    validator.sometimes(listOf("street", "city"), listOf(Rules.required())) { data ->
        data.containsKey("street") || data.containsKey("city")
    }
    ```

The condition is called at once, not at the run, with a read-only view of the input. When it returns
`true`, the rules are added after all the rules already there. The rule list and the collection of
names are copied at the call. If the condition throws, you get that exception from `sometimes`,
nothing is added and the validator stays usable.

To require or refuse a field because of another field, the
[presence rules](presence-rules.md#other-field), [`requiredIf`](presence-rules.md#required-if),
[`prohibitedIf`](presence-rules.md#prohibited) and their families among them, need no condition of
your own, and neither do [`acceptedIf` and `declinedIf`](comparison-rules.md#accepted-if).

## Check after all fields { #after }

An `after` rule runs once, after all field rules. Use it for a check that belongs to no single
field. It gets `""` as the attribute and the whole read-only input as the value, and it names the
field it reports under with `fail(attribute, message)`:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class EmailOrPhone implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value instanceof Map<?, ?> data
                    && data.get("email") == null && data.get("phone") == null) {
                fail.fail("email", "Give an email address or a phone number.");
            }
        }

        @Override
        public String ruleName() {
            return "email_or_phone";
        }
    }

    validator.after(new EmailOrPhone());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class EmailOrPhone : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value is Map<*, *> && value["email"] == null && value["phone"] == null) {
                fail.fail("email", "Give an email address or a phone number.")
            }
        }

        override fun ruleName(): String = "email_or_phone"
    }

    validator.after(EmailOrPhone())
    ```

Several `after` rules run in the order you added them. `fail(message)` records under the field `""`.
An `after` rule can read [other fields and their cast values](rules.md#other-fields). Its
`allowsNull()` and `stopsOnFailure()` are not read. After `stopOnFirstFailure()`, no `after` rule
runs once a failure is recorded.

The built-in [presence, required and prohibited rules](presence-rules.md) work on a field, so `after`
refuses them with `VALIDATION_RULE_MISPLACED`. It refuses the
[comparison rules](comparison-rules.md) in the same way. `requiredArrayKeys` checks the value only, so it is
not one of them. It also refuses the [size rules](size-rules.md), the [text rules](text-rules.md)
and the [set rules](set-rules.md) except `inArrayKeys`. The same holds for the date comparisons
of the [date rules](date-rules.md) and for the [format rules](format-rules.md).

## Run order { #run-order }

The rule lists run in the order of the rule map, then the lists that `sometimes` added, then the
`after` rules. A rule list finishes one field, its type rule and then its other rules, before it
starts the next one. A key with `*` stands for [several fields](nested-data.md#wildcards).

The rules of a field are those of every rule list that reaches it. At one field:

1. When the field is first reached, its implicit rules run, from every list, with the input value.
   The first one that fails ends the field. A type rule is not one of them.
2. If the value is a present `null` and a rule of the field allows null, such as
   [`Rules.nullable()`](rules.md#allows-null), only implicit rules are called for it.
3. In each list the type rule runs first, wherever it is in the list. A failed cast skips the other
   rules of that list for the field.
4. The other rules of the list that are not implicit run in list order, with the cast value.
5. When a rule of the field stops on failure, such as [`Rules.bail()`](rules.md#stops-on-failure),
   the first failure there skips the rest.

A missing field reaches only implicit rules. One rule object listed twice in the same list is called
once.

## Count text length { #text-length }

A built-in rule that measures a text, such as [`max`](size-rules.md#size), counts its characters as
Unicode code points. `withCodePointLength(false)` returns a factory whose validators count as Java's
`String.length()` does, so a character such as 🙂 counts as 2. `isCodePointLength()` returns the
setting, which is `true` by default. It and `withMaxKeyLength` keep each other's setting, and the
key length limit is not changed by it. For example:

=== "Java"
    ```java
    ValidatorFactory units = new ValidatorFactory().withCodePointLength(false);
    units.isCodePointLength(); // false
    ```
=== "Kotlin"
    ```kotlin
    val units = ValidatorFactory().withCodePointLength(false)
    units.isCodePointLength() // false
    ```

## Threads { #threads }

`ValidatorFactory` holds only its two settings, which never change, so one factory can serve every thread. A validator is not
thread-safe: use it from one thread at a time. A stateless or immutable rule can be shared, a
`FieldAwareRule` included: the validator hands the fields to each call. See
[Reading other fields](rules.md#other-fields).

## Limit untrusted input { #untrusted-input }

The factory limits one thing, the length of a map key that a [`*`](nested-data.md#wildcards)
matches. It sets no other limit, so limit the size and depth of data from a client before you call
`make`. A client that chooses map keys with equal hash codes can make any JDK hash map slow, most of
all when the keys are not `Comparable`.

A field takes far more memory than its text. As a rough guide, for short names on a 64-bit JVM, a
field takes 300 bytes during the run and 700 bytes once it has failed. So 500,000 failing items, a
body of about 2 MB, need some 350 MB.

### Key length limit { #key-length-limit }

A map key matched by a `*` may hold at most 255 characters, the value of
`ValidatorFactory.DEFAULT_MAX_KEY_LENGTH`. Every field below a key repeats the key in its path, so a
small request with one very long key and many fields under it could use up the memory.

Set another limit with `withMaxKeyLength`, which returns a new factory. A value below 1 throws
`IllegalArgumentException`, and `maxKeyLength()` returns the limit in force. Literal rule keys, and
keys that no `*` reaches, have no limit.

A longer key makes the first result call throw `DiwanValidationInputKeyTooLongException`, code
`INPUT_KEY_TOO_LONG`, and every later result call throws it too, so the run never reads as a pass.
The sender caused it, so answer it as you answer other bad input. Its context holds `key`, your
rule key, `length`, the length of the sender's key, and `limit`. The sender's key itself is never
shown. This example sets a small limit to show the error:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;
    import org.aristonis.diwan.validation.exception.DiwanValidationInputKeyTooLongException;

    ValidatorFactory factory = new ValidatorFactory().withMaxKeyLength(8);
    factory.maxKeyLength(); // 8

    Validator validator = factory.make(
            Map.of("prices", Map.of("united-states-dollar", 10)),
            Map.of("prices.*", List.of(Rules.required())));

    try {
        validator.fails();
    } catch (DiwanValidationInputKeyTooLongException e) {
        Object ruleKey = e.context().get("key"); // prices.*
        Object length = e.context().get("length"); // 20
        Object limit = e.context().get("limit"); // 8
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.exception.DiwanValidationInputKeyTooLongException

    val factory = ValidatorFactory().withMaxKeyLength(8)
    factory.maxKeyLength() // 8

    val validator = factory.make(
        mapOf("prices" to mapOf("united-states-dollar" to 10)),
        mapOf("prices.*" to listOf(Rules.required())),
    )

    try {
        validator.fails()
    } catch (e: DiwanValidationInputKeyTooLongException) {
        val ruleKey = e.context()["key"] // prices.*
        val length = e.context()["length"] // 20
        val limit = e.context()["limit"] // 8
    }
    ```

## Errors { #errors }

| Code | When |
|---|---|
| `VALIDATION_FAILED` | `validate()` or `validated()` when a rule failed |
| `VALIDATION_ALREADY_RUN` | `sometimes`, `after` or `stopOnFirstFailure` once the run has started |
| `VALIDATION_RUN_IN_PROGRESS` | a result call while the run is in progress, such as from a rule |
| `VALIDATION_TYPE_RULE_DUPLICATE` | two type rules in one rule list, from `make` or `sometimes` |
| `VALIDATION_RULE_MISPLACED` | a rule cannot work where it was placed, from `make`, `sometimes`, `after` or the run |
| `RULE_KEY_MALFORMED` | a [malformed rule key](nested-data.md#malformed-keys) |
| `INPUT_KEY_TOO_LONG` | a result call when a `*` meets a [map key over the limit](#key-length-limit) |
| `RULES_NESTED_TOO_DEEP` | the run finds [rules that hold rules](holding-rules.md#where) nested deeper than the limit at one field |
| `INPUT_NESTED_TOO_DEEP` | the run finds data that nests deeper than the maps of [`anyOf`](holding-rules.md#any-of) may follow, or that makes them repeat more checks than allowed |
| `CAST_CYCLE` | the run finds two [`anyOf`](holding-rules.md#any-of) fields that ask for the cast value of each other |

An exception or an `Error` thrown by a rule ends the run. The first result call throws that same
object, and so does every later one, so a run that broke never reads as a pass. To retry, make a new
validator. After a `VirtualMachineError`, such as `OutOfMemoryError`, do not use the validator again;
a later result call is refused with `VALIDATION_RUN_IN_PROGRESS`.

See [Error codes](../reference/error-codes.md) and [Errors](../errors.md).
