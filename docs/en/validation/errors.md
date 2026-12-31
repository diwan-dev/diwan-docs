# Errors

There are two different things here. A **validation failure** is a rule saying that a value is not
valid: it is a normal result, which you read from the validator. An **exception** means a call could
not be done, or `validated()` was asked for data that did not pass.

The examples use the `validator` of [Getting started](getting-started.md).
That input passes; leave `age` out of it to see an error.

## Read errors by field

`errors()` returns a `ValidationErrors`. It groups the errors by field, in the order of each field's
first error:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.FieldErrors;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.ValidationErrors;

    ValidationErrors errors = validator.errors();
    boolean isClean = errors.isEmpty();
    int total = errors.count();
    boolean hasAgeError = errors.has("age");

    FieldErrors age = errors.field("age");
    String message = age.first().map(ValidationError::message).orElse("");
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.FieldErrors
    import org.aristonis.diwan.contracts.validation.ValidationErrors

    val errors: ValidationErrors = validator.errors()
    val isClean: Boolean = errors.isEmpty()
    val total: Int = errors.count()
    val hasAgeError: Boolean = errors.has("age")

    val age: FieldErrors = errors.field("age")
    val message: String = age.first().map { it.message() }.orElse("")
    ```

A field without errors gives an empty `FieldErrors`, never null. `errors.fields()` lists the fields
that have errors, `errors.all()` every error, and `errors.toMap()` the errors of each field. A wildcard
rule reports under the concrete path, such as `tags.1`; see [Nested data](guides/nested-data.md).

Each `ValidationError` holds:

| Method | What it gives |
|---|---|
| `field()` | The path of the field that failed. |
| `rule()` | The rule object that failed. Its name is `rule().ruleName()`. |
| `message()` | The text exactly as the rule reported it. |
| `messageKey()` | The key of the message, empty when the rule gave none. See [Message keys](reference/message-keys.md). |
| `parameters()` | The rule's settings by name, such as `min`. Read-only, empty when the failure has none. |
| `ruleKey()` | The rule key as you wrote it, such as `tags.*`. It is the reported field when a rule reports under another field, and for an `after` rule. |
| `input()` | The raw input value, or null when the field is missing or null. It is not masked, so hiding a password or a token is your job. |

## Read errors by rule

Ask a field for one rule by its name, or for the names of all rules that failed there:

=== "Java"
    ```java
    boolean isMissing = validator.errors().field("age").rule("required").isPresent();
    List<String> failedNames = validator.errors().field("age").rules();
    ```
=== "Kotlin"
    ```kotlin
    val isMissing: Boolean = validator.errors().field("age").rule("required").isPresent
    val failedNames: List<String> = validator.errors().field("age").rules()
    ```

`failed()` gives the rule objects instead, as a map from field to the rules that failed, with the
fields in the order of their first failure. The classes of the built-in rules are not public, so
tell a built-in rule by its name:

=== "Java"
    ```java
    for (Map.Entry<String, List<ValidationRule>> entry : validator.failed().entrySet()) {
        for (ValidationRule rule : entry.getValue()) {
            boolean isRequired = rule.ruleName().equals("required");
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    for ((field, failedRules) in validator.failed()) {
        for (rule in failedRules) {
            val isRequired: Boolean = rule.ruleName() == "required"
        }
    }
    ```

## Show field names safely

A field path comes from the input as it is. When a rule uses `*` over a map, the keys in the path are
chosen by whoever sent the data and may hold any text, even a newline. Escape `field()`, and the keys
of `fields()`, `failed()`, `toMap()` and the message bag, before you log or show them. Use the
escaping of the place you write to, such as HTML escaping for a page. For a log line, removing control
characters is one way:

=== "Java"
    ```java
    for (ValidationError error : validator.errors().all()) {
        String safeField = error.field().replaceAll("\\p{Cntrl}", "?");
        System.out.println(safeField + ": " + error.rule().ruleName());
    }
    ```
=== "Kotlin"
    ```kotlin
    for (error in validator.errors().all()) {
        val safeField = error.field().replace(Regex("\\p{Cntrl}"), "?")
        println("$safeField: ${error.rule().ruleName()}")
    }
    ```

A message may name the field too, when the rule puts the attribute in its text, so escape messages
in the same way.

A field name joins the keys with dots. An input key that holds a dot, such as `a.b` in `meta["a.b"]`,
gives the same name, `meta.a.b`, as nested keys do. So when the sender chooses the keys, the name is
not a unique path. `validated()` is not affected.

## The message bag

`getMessageBag()` gives the same failures as plain text, keyed by field:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    MessageBag bag = validator.getMessageBag();
    Optional<String> firstAgeMessage = bag.first("age");
    List<String> allMessages = bag.all();
    Map<String, List<String>> byField = bag.toMap();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    val bag: MessageBag = validator.getMessageBag()
    val firstAgeMessage = bag.first("age")
    val allMessages: List<String> = bag.all()
    val byField = bag.toMap()
    ```

The bag has the same keys, texts and order as `errors()`, except that the same text under one field
appears once. Each call builds a new bag, so a change to one bag does not reach the validator or a
later bag.

## Write your own message text { #own-text }

The application owns the text its user reads. A failure gives you what you need to write it:
`messageKey()`, `parameters()` and `ruleKey()`. The English sentence of `message()` is the fallback.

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

A failure without a key, or with a key you have no template for, keeps its sentence. Use the function
on every error:

=== "Java"
    ```java
    Map<String, String> templates = Map.of(
            "required", "Please fill in this field.",
            "min.number", "Don't go below {min}.");

    for (ValidationError error : validator.errors().all()) {
        String line = text(error, templates);
    }
    ```
=== "Kotlin"
    ```kotlin
    val templates = mapOf(
        "required" to "Please fill in this field.",
        "min.number" to "Don't go below {min}.",
    )

    for (error in validator.errors().all()) {
        val line = text(error, templates)
    }
    ```

Fill all placeholders in one pass, as above. `MessageFormat` reads an apostrophe as a quotation mark:
it drops the apostrophe and leaves a `{0}` after it unfilled. A chain of `replace` calls can also
replace text that an earlier call has just inserted.

[Message keys](reference/message-keys.md) lists every key of the built-in rules with its parameters.
A rule of your own gives a key too; see [Rules](guides/rules.md#own-key). A wrapper that hands a rule
its own `Failures` must override the two `fail` methods that take a key and pass them on, or the key
and the parameters are lost. The same goes for a wrapper around `ValidationError`, for example one
that masks `input()`: pass `messageKey()`, `parameters()` and `ruleKey()` on.

To name the field in your text, look up a label by `ruleKey()`. It is `tags.*` when `tags.1` failed,
so one label covers every item. It is the reported field when a rule reports under another field, and
for an `after` rule. `field()` holds the path with the index, such as `tags.1`.

A rule on `items.*.start` that reports `items.2.end` gives the rule key `items.2.end`, not
`items.*.end`. For a label, replace the index segments yourself. Built-in rules always report under
their own field.

Do not read values out of `message()`: the wording may change in a later version. Use
`parameters()`.

## The failure exception

`validated()` and `validate()` throw `DiwanContractsValidationFailedException`, code
`VALIDATION_FAILED`, when any rule failed. Its `errors()` holds the failures:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    try {
        Map<String, Object> checked = validator.validated();
    } catch (DiwanContractsValidationFailedException e) {
        ValidationErrors errors = e.errors();
        Object fieldCount = e.context().get("fieldCount");
        Object errorCount = e.context().get("errorCount");
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    try {
        val checked = validator.validated()
    } catch (e: DiwanContractsValidationFailedException) {
        val errors = e.errors()
        val fieldCount = e.context()["fieldCount"]
        val errorCount = e.context()["errorCount"]
    }
    ```

The message and the context of the exception hold only counts. The errors themselves keep the input
values and the rule objects, so do not log or serialize `errors()`. An exception read back from a
serialized form has empty errors.

## Calls at the wrong time

Add rules and options before the first result call. Once the run has started, `sometimes`, `after` and
`stopOnFirstFailure` throw `DiwanContractsValidationAlreadyRunException`
(`VALIDATION_ALREADY_RUN`):

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationAlreadyRunException;

    validator.fails();
    try {
        validator.stopOnFirstFailure();
    } catch (DiwanContractsValidationAlreadyRunException e) {
        System.out.println(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationAlreadyRunException

    validator.fails()
    try {
        validator.stopOnFirstFailure()
    } catch (e: DiwanContractsValidationAlreadyRunException) {
        println(e.errorCode().code())
    }
    ```

A rule must not ask its own validator for a result. A result call made while the run is in progress
throws `DiwanContractsValidationRunInProgressException` (`VALIDATION_RUN_IN_PROGRESS`).

## A rule that throws

A rule reports an invalid value through `fail`; it does not throw for it. If a rule does throw, the
run ends: the first result call throws that same object, and every later result call throws it again
without running anything. A validator never counts a throw as a pass. To try again, make a new
validator.

A `VirtualMachineError`, such as `OutOfMemoryError` or `StackOverflowError`, is not stored. It passes
through, and you must not use the validator after it; a later result call throws
`VALIDATION_RUN_IN_PROGRESS`.

To handle an exception of one rule, wrap the rule in another rule that catches it and reports a
failure. The wrapper passes on the name and the declarations of the rule it wraps:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Guarded implements ValidationRule {
        private final ValidationRule rule;

        public Guarded(ValidationRule rule) {
            this.rule = rule;
        }

        @Override
        public void validate(String attribute, Object value, Failures fail) {
            try {
                rule.validate(attribute, value, fail);
            } catch (RuntimeException e) {
                fail.fail("The " + attribute + " field could not be checked.");
            }
        }

        @Override
        public void validateMissing(String attribute, Failures fail) {
            try {
                rule.validateMissing(attribute, fail);
            } catch (RuntimeException e) {
                fail.fail("The " + attribute + " field could not be checked.");
            }
        }

        @Override
        public String ruleName() {
            return rule.ruleName();
        }

        @Override
        public boolean implicit() {
            return rule.implicit();
        }

        @Override
        public boolean allowsNull() {
            return rule.allowsNull();
        }

        @Override
        public boolean stopsOnFailure() {
            return rule.stopsOnFailure();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.ValidationRule

    class Guarded(private val rule: ValidationRule) : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            try {
                rule.validate(attribute, value, fail)
            } catch (e: RuntimeException) {
                fail.fail("The $attribute field could not be checked.")
            }
        }

        override fun validateMissing(attribute: String, fail: Failures) {
            try {
                rule.validateMissing(attribute, fail)
            } catch (e: RuntimeException) {
                fail.fail("The $attribute field could not be checked.")
            }
        }

        override fun ruleName(): String = rule.ruleName()

        override fun implicit(): Boolean = rule.implicit()

        override fun allowsNull(): Boolean = rule.allowsNull()

        override fun stopsOnFailure(): Boolean = rule.stopsOnFailure()
    }
    ```

This wrapper is for a plain rule. When the wrapped rule is a `TypeRule` or a `FieldAwareRule`, the
wrapper must implement the same interface and pass the calls on; see
[Rules](guides/rules.md). `anyOf`, `onlyWhen`, `forEach` and `onError` cannot be wrapped, since only
the validator can run them. Many built-in rules, such as `min` and `same`, are a `FieldAwareRule`. To
handle a built-in rule or a rule that holds rules, use
[`onError`](guides/holding-rules.md#on-error).

A `sometimes` condition that throws is different: the exception comes out of the `sometimes` call,
nothing is added, and the validator stays usable.

## A map key that is too long

When a `*` in a rule key meets a map key longer than the factory's limit, the first result call
throws `DiwanValidationInputKeyTooLongException` (`INPUT_KEY_TOO_LONG`), and so does every later
one. Its kind is `DATA`: the sender of the input caused it, so answer it as you answer other bad
input. The context key `key` holds your rule key; `length` and `limit` hold the length of the
sender's key and the limit. It is not a
validation failure: `errors()` does not list it, but throws it as every result call does. See
[Key length limit](guides/validator.md#key-length-limit).

## Errors in the calls themselves

A rule key that is empty, starts or ends with a dot, or has two dots in a row is a mistake in your
code. `make` and `sometimes` throw `DiwanValidationRuleKeyMalformedException`
(`RULE_KEY_MALFORMED`); the context key `key` holds the key you wrote:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException;
    import org.aristonis.diwan.validation.Rules;

    try {
        new ValidatorFactory().make(
                Collections.emptyMap(),
                Collections.singletonMap(
                        "address..city", Collections.singletonList(Rules.required())));
    } catch (DiwanValidationRuleKeyMalformedException e) {
        Object key = e.context().get("key"); // address..city
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException
    import org.aristonis.diwan.validation.Rules

    try {
        ValidatorFactory().make(
            emptyMap(),
            mapOf("address..city" to listOf<ValidationRule>(Rules.required())),
        )
    } catch (e: DiwanValidationRuleKeyMalformedException) {
        val key = e.context()["key"] // address..city
    }
    ```

A rule placed where it cannot work is a mistake in your code too. A field name with more `*` than the
rule key, [`confirmed()`](guides/comparison-rules.md#confirmed) on a key that ends in a star,
[`distinct()`](guides/set-rules.md#distinct) on a key without a star, or a
rule that works on a field given to `after`, throws
`DiwanContractsValidationRuleMisplacedException` (`VALIDATION_RULE_MISPLACED`); the context key
`rule` holds the rule name. A built-in rule is refused by `make`, `sometimes` or `after`. A
rule of your own that asks the [view](guides/rules.md#paths-under-a-star) for too many stars throws it
during the run.

Every exception with a code extends `DiwanException`, so you read the code, the kind and the context
in the same way; see the [contracts errors](../contracts/errors.md). Catch a class for one failure.
`DiwanValidationException` covers the codes of this package only, not the contracts codes that the
validator also throws. A `null` argument fails with a `NullPointerException`. The full list is in
[Error codes](reference/error-codes.md).
