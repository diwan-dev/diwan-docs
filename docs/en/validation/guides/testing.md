# Testing { #testing }

`diwan-validation-testing` gives assertions on the result of a validator. It works with any test
framework: a failed assertion throws a plain `AssertionError`, and it needs no other test library.

## Add the module { #add }

Add it to the test scope only. It brings Diwan Validation with it.

=== "Gradle (Kotlin)"
    ```kotlin
    dependencies {
        testImplementation("org.aristonis:diwan-validation-testing:0.1.0")
    }
    ```
=== "Gradle (Groovy)"
    ```groovy
    dependencies {
        testImplementation 'org.aristonis:diwan-validation-testing:0.1.0'
    }
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-validation-testing</artifactId>
      <version>0.1.0</version>
      <scope>test</scope>
    </dependency>
    ```

On the module path, the module is `org.aristonis.diwan.validation.testing`.

## Assert a result { #assert }

`ValidationAssert.assertThat(validator)` starts the assertions. The first one runs the rules, and the
later ones read the same result. They chain:

=== "Java"
    ```java
    import static org.aristonis.diwan.validation.testing.ValidationAssert.assertThat;

    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("email", List.of(Rules.required()));
    rules.put("age", List.of(Rules.required()));

    assertThat(new ValidatorFactory().make(Map.of("name", "Ali"), rules))
            .fails()
            .hasErrorCount(2)
            .hasError("email")
            .hasFailedRule("age", "required");
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.testing.ValidationAssert.assertThat

    val rules = mapOf(
        "email" to listOf(Rules.required()),
        "age" to listOf(Rules.required()),
    )

    assertThat(ValidatorFactory().make(mapOf("name" to "Ali"), rules))
        .fails()
        .hasErrorCount(2)
        .hasError("email")
        .hasFailedRule("age", "required")
    ```

| Assertion | Passes when |
|---|---|
| `passes()` | no rule failed |
| `fails()` | a rule failed |
| `hasError(field)` | the field has an error |
| `hasErrorCount(count)` | there are exactly `count` errors, counted as errors and not as fields |
| `hasFailedRule(field, ruleName)` | that rule failed on the field; others may have failed too |

A field is a concrete path, such as `lines.0.qty`: a `*` is not expanded. An exception or an error
thrown by a rule reaches the test as the same object.

## The failure text { #text }

The text says what was expected and lists the failed fields with their rule names, the first 20 fields
at most. It never holds an input value or a rule message, so a test log does not show a password:

=== "Java"
    ```java
    try {
        assertThat(new ValidatorFactory().make(Map.of("name", "Ali"), rules)).passes();
    } catch (AssertionError failure) {
        failure.getMessage();
        // Expected the validator to pass, but these fields failed: email [required]; age [required]
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        assertThat(ValidatorFactory().make(mapOf("name" to "Ali"), rules)).passes()
    } catch (failure: AssertionError) {
        failure.message
        // Expected the validator to pass, but these fields failed: email [required]; age [required]
    }
    ```

## Next to AssertJ { #assertj }

AssertJ has an `assertThat` too. Import both by name, not with `*`, and the compiler picks by the type
of the argument. Or write the class name, `ValidationAssert.assertThat(validator)`:

=== "Java"
    ```java
    import static org.aristonis.diwan.validation.testing.ValidationAssert.assertThat;
    import static org.assertj.core.api.Assertions.assertThat;
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.testing.ValidationAssert.assertThat
    import org.assertj.core.api.Assertions.assertThat
    ```
