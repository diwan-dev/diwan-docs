# Diwan Validation

Diwan Validation checks input data, a map of values that may hold nested maps and lists, against
rules, and reports every failure. It implements the validation contracts of Diwan Contracts: you
write a rule as an object, give the rules for each field, and read the checked data or the errors.

## What is in 0.1.0

- [`ValidatorFactory`](getting-started.md), which builds a validator from the input data and the rules.
- Built-in [type rules](guides/type-rules.md): `string`, `integer`, `numeric`, `booleanValue`, `array`,
  `list`, `arrayKeys`, `date` and `dateFormat`.
- [`Rules.nullable()`](guides/rules.md#allows-null), which allows a present `null`, and
  [`Rules.bail()`](guides/rules.md#stops-on-failure), which stops a field at its first failure.
- [Presence rules](guides/presence-rules.md): `present`, `missing`, `filled`, `required`, the forms
  of `present`, `missing` and `required` that depend on another field, `prohibited` and its
  conditional forms, `prohibits`, and `requiredArrayKeys`.
- [Comparison rules](guides/comparison-rules.md): `accepted`, `declined` and their conditional
  forms, `same`, `different` and `confirmed`.
- [Size rules](guides/size-rules.md): `size`, `min`, `max`, `between`, `gt`, `gte`, `lt`, `lte`,
  `decimal`, the digits family and `multipleOf`.
- [Set rules](guides/set-rules.md): `oneOf`, `notIn`, `contains`, `doesntContain`, `inArray`,
  `inArrayKeys` and `distinct`.
- [Text rules](guides/text-rules.md): `alpha` and its siblings, `ascii`, `lowercase`, `uppercase`,
  `hexColor`, `base64`, `startsWith` and its siblings, `regex` and `notRegex`.
- [Date rules](guides/date-rules.md): `date`, `dateFormat`, `before`, `beforeOrEqual`, `after`,
  `afterOrEqual` and `dateEquals`.
- [Format rules](guides/format-rules.md): `email`, `uuid`, `ulid`, `ip`, `ipv4`, `ipv6`,
  `macAddress`, `url`, `activeUrl`, `json` and `timezone`.
- [Rules that hold rules](guides/holding-rules.md): `onlyWhen`, `forEach`, `anyOf` and `onError`, and
  [`Rules.of`](guides/rules.md#from-a-lambda) for a rule from a lambda.
- [Settings from config](guides/configuration.md) and [assertions for tests](guides/testing.md).
- A [validator](guides/validator.md) that runs its rules once: `fails()`, `validated()`, `sometimes`,
  `after` and `stopOnFirstFailure`.
- [Nested data](guides/nested-data.md): dot paths such as `address.city`, `*` for every item of a list
  or map, and checked data that keeps the shape of the input.
- [Errors](errors.md) by field and by rule, and a message bag.

The built-in type rules check the type of a value and the presence rules check that a field is there,
has a value or has none; the comparison rules ask for a yes or a no, or compare two fields; the size, set and
text rules check the value that the type rule gives; the date rules read and compare dates; the format
rules check the form of a text; `nullable` and `bail` only change how the rules
of a field run. For any other check,
you write a rule by implementing `ValidationRule`; see [Rules](guides/rules.md). There are no rule strings: a rule is
always an object.

## A short example

`Rules.string()` checks that the name is text:

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Collections.singletonMap("name", "Ali");
    Map<String, List<ValidationRule>> rules =
            Collections.singletonMap("name", Collections.singletonList(Rules.string()));

    Validator validator = new ValidatorFactory().make(input, rules);
    Map<String, Object> checked = validator.validated();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationRule
    import org.aristonis.diwan.contracts.validation.Validator
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val input = mapOf<String, Any?>("name" to "Ali")
    val rules = mapOf("name" to listOf<ValidationRule>(Rules.string()))

    val validator: Validator = ValidatorFactory().make(input, rules)
    val checked = validator.validated()
    ```

`validated()` returns the checked data, or throws when a rule failed.

## Install

=== "Gradle (Kotlin)"
    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-validation:0.1.0")
    }
    ```
=== "Gradle (Groovy)"
    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-validation:0.1.0'
    }
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-validation</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

The dependencies are Diwan Contracts (`org.aristonis:diwan-contracts`), whose types appear in the
public API, and Diwan Collections (`org.aristonis:diwan-collections`), used internally. On the module
path, the module is `org.aristonis.diwan.validation`; it exports `org.aristonis.diwan.validation`,
`org.aristonis.diwan.validation.config`, `org.aristonis.diwan.validation.exception` and `org.aristonis.diwan.validation.rule`, and requires the contracts module transitively.

## Requirements

- Java 17 or later at run time.
- Android 9 (API 28) or later.
- Kotlin code can call every type and method.

## Next steps

- [Getting started](getting-started.md): check your first input.
- [Validator](guides/validator.md): run the rules and read the result.
- [Type rules](guides/type-rules.md): the built-in type rules.
- [Presence rules](guides/presence-rules.md): require or refuse a field.
- [Comparison rules](guides/comparison-rules.md): accept, decline and compare fields.
- [Size rules](guides/size-rules.md): sizes, comparisons, decimals and digits.
- [Set rules](guides/set-rules.md): allowed and refused values, lists and duplicates.
- [Text rules](guides/text-rules.md): letters, case, formats and patterns.
- [Date rules](guides/date-rules.md): read dates and compare them.
- [Format rules](guides/format-rules.md): email, identifiers, addresses, URLs, JSON and time zones.
- [Rules](guides/rules.md): write your own rules.
- [Nested data](guides/nested-data.md): paths, wildcards and the shape of the checked data.
- [Rules that hold rules](guides/holding-rules.md): conditions, rules per item and alternatives.
- [Configuration](guides/configuration.md): the two settings and how to load them.
- [Testing](guides/testing.md): assert the result of a validator.
- [Errors](errors.md): read failures and handle exceptions.
- [Error codes](reference/error-codes.md): the table of codes.
