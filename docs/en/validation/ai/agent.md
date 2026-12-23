# Diwan Validation rules

Diwan Validation (`org.aristonis:diwan-validation`) checks input data, a map of values that may
hold nested maps and lists, against rule objects and reports every failure. It implements the
validation contracts of `org.aristonis:diwan-contracts`. It runs on Java 17 or later and on
Android 9 (API 28) or later. Gradle and Maven bring in `org.aristonis:diwan-contracts` and
`org.aristonis:diwan-collections`.

There are no built-in rules and no rule strings. A rule such as `required` or `email` is a class
you write, implementing `ValidationRule` or `TypeRule<T>`.

## Entry points

`ValidatorFactory` (package `org.aristonis.diwan.validation`) is the entry point. `Validator`,
`ValidationRule`, `TypeRule`, `DataAwareRule`, `CastAwareRule` and the error types come from
`org.aristonis.diwan.contracts.validation`.

```java
Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();   // iteration order is run order
rules.put("name", List.of(new Required()));                        // Required is your own class
rules.put("tags.*", List.of(new Required()));                      // * is each item or map value

Validator validator = new ValidatorFactory().make(input, rules);   // runs nothing
if (validator.fails()) {                                           // the first call runs the rules
    ValidationErrors errors = validator.errors();
} else {
    Map<String, Object> data = validator.validated();           // read-only, ruled fields only
}
```

## Rules

Always:

- Write each rule as a class. Report a bad value with `fail.fail(message)`, a finished sentence.
- Pass the rules in an insertion-ordered map such as `LinkedHashMap`. `Map.of` and `HashMap`
  give no defined run order.
- Make a new validator for each input, and use it from one thread at a time.
- Override `implicit()` to return `true` in a rule that must run for a missing field.
- Make a new instance of a `DataAwareRule` or `CastAwareRule` for each validator.
- Limit the size and depth of data from a client before `make`. The library limits only the length
  of a map key that a `*` matches: 255 by default, another value with `withMaxKeyLength(int)`.
  A longer key ends the run with `diwan.validation.INPUT_KEY_TOO_LONG`; answer it like other bad
  input from the sender.
- Escape `field()` and the keys of the error maps and the message bag before you log or show
  them: a `*` path holds keys the sender chose.
- Give a parent that has rules under it a rule of its own when it must be a map or a list.
- Keep the data returned by `validate()` or `validated()`, not the raw input.

Never:

- Never write a rule string such as `"required|max:255"`; a rule is an object.
- Never throw from a rule for bad input. A throw ends the whole run.
- Never put the value, or a part of it, in a message.
- Never log or serialize `errors()` as a whole: each error holds the raw input value.
- Never keep `Failures` or `CastValues` after the call that gave them.
- Never call the validator from inside one of its own rules.
- Never split `attribute` on dots to walk the input map under a `*` in a `DataAwareRule`: a map
  key can hold a dot, so the split reaches another field. Use a `CastAwareRule` and `casts.get`.

## Docs

The guides are in https://github.com/diwan-dev/diwan-docs under `docs/en/validation/`. The Javadoc
is the exact reference for every type. A skill that matches the task is in `skills/`:
`diwan-validation-usage` for writing code and `diwan-validation-report-issue` for reporting a bug.
