# Getting started

This page takes a map of input to checked data: write a rule, give the rules for each field, make a
validator and read the result. It uses two built-in [type rules](guides/type-rules.md) and one rule
of your own. For the install lines, see [Diwan Validation](index.md#install).

## Write a rule

The built-in type rules check the type of a value, and they skip a missing field. To require a field
or a value, Diwan has [presence rules](guides/presence-rules.md). For any other check, you write a
rule: a class that implements `ValidationRule`. It reports a failure through `fail`; a call that never
calls `fail` means the value passed. `ruleName()` is the name you later look errors up by.

This rule fails when a value is missing, null or empty text. `implicit()` returns true so the rule
also runs for a field that is not in the input:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.ValidationRule;

    public final class Required implements ValidationRule {
        @Override
        public void validate(String attribute, Object value, Failures fail) {
            if (value == null || "".equals(value)) {
                fail.fail("The " + attribute + " field is required.");
            }
        }

        @Override
        public String ruleName() {
            return "required";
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

    class Required : ValidationRule {
        override fun validate(attribute: String, value: Any?, fail: Failures) {
            if (value == null || value == "") {
                fail.fail("The $attribute field is required.")
            }
        }

        override fun ruleName(): String = "required"

        override fun implicit(): Boolean = true
    }
    ```

[Rules](guides/rules.md) explains every method of a rule.

## Make a validator

Give the input as a map, and the rules as a map from field name to a list of rules. The rule lists
run in the order of the rules map, so use a map that keeps insertion order, such as a
`LinkedHashMap`. `Rules.string()` checks that the name is text. `Rules.integer()` checks that the
age is a whole number and turns it into a `Long`:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = new LinkedHashMap<>();
    input.put("name", "Ali");
    input.put("age", "30");
    input.put("role", "admin");

    ValidationRule required = new Required();
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", Arrays.asList(required, Rules.string()));
    rules.put("age", Arrays.asList(required, Rules.integer()));

    Validator validator = new ValidatorFactory().make(input, rules);
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf<String, Any?>(
        "name" to "Ali",
        "age" to "30",
        "role" to "admin",
    )

    val required: ValidationRule = Required()
    val rules = mapOf(
        "name" to listOf(required, Rules.string()),
        "age" to listOf(required, Rules.integer()),
    )

    val validator: Validator = ValidatorFactory().make(input, rules)
    ```

`make` runs no rule. It takes its own copy of the maps and lists, so a later change to `input` or
`rules` does not reach the validator.

## Read the result

The first result call, such as `fails()`, runs the rules. Later calls read the stored result:

=== "Java"
    ```java
    if (validator.fails()) {
        for (String field : validator.errors().fields()) {
            System.out.println(validator.errors().field(field).first().get().message());
        }
    } else {
        Map<String, Object> checked = validator.validated();
        System.out.println(checked); // {name=Ali, age=30}
    }
    ```
=== "Kotlin"
    ```kotlin
    if (validator.fails()) {
        for (field in validator.errors().fields()) {
            println(validator.errors().field(field).first().get().message())
        }
    } else {
        val checked = validator.validated()
        println(checked) // {name=Ali, age=30}
    }
    ```

The `age` in the result is the `Long` 30, not the text. The checked data holds only the fields that
have rules: `role` is not in it. It is unmodifiable.

A field name printed or shown from the errors can hold user text; see
[Errors](errors.md#show-field-names-safely).

## Next steps

- [Validator](guides/validator.md): conditional rules, after rules and stopping early.
- [Type rules](guides/type-rules.md): every built-in type rule.
- [Presence rules](guides/presence-rules.md): require or refuse a field.
- [Rules](guides/rules.md): more about writing rules.
- [Nested data](guides/nested-data.md): check nested maps and lists.
- [Errors](errors.md): read and translate failures.
