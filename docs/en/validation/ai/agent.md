# Agent rules file

An agent in your project reads one rules file at the start of a session: `AGENTS.md` for most agents, `CLAUDE.md` for Claude Code. Add the block below to it. It is a copy of `ai/AGENTS.md` in the code repository, so take the newer copy from there when you upgrade Diwan Validation.

## How to include it

Paste the block into the file under its own heading. Or keep a copy of `ai/AGENTS.md` in your repository and point to it from your file. Claude Code reads another file when `CLAUDE.md` holds the line `@ai/AGENTS.md`.

## The block

````markdown
# Diwan Validation rules

Diwan Validation (`org.aristonis:diwan-validation`) checks input data, a map of values that may
hold nested maps and lists, against rule objects and reports every failure. It implements the
validation contracts of `org.aristonis:diwan-contracts`. It runs on Java 17 or later and on
Android 9 (API 28) or later. Gradle and Maven bring in `org.aristonis:diwan-contracts` and
`org.aristonis:diwan-collections`.

The built-in rules all come from `Rules`. Nine are type rules: `string()`, `integer()` (gives a
`Long`), `numeric()` (gives a `BigDecimal`), `booleanValue()` (gives a `Boolean`), `array()`,
`list()` and `arrayKeys(...)` (these three give the map or list), `date()` (gives a `LocalDate`) and
`dateFormat(...)` (gives the named `java.time` type). `nullable()` accepts a present
`null`, and `bail()` stops a field at its first failure. `present()`, `missing()`, `filled()` and
`required()` check whether the input holds a field and has a value. While another field meets a
condition, `presentIf`, `presentUnless`, `presentWith`, `presentWithAll`, `missingIf`,
`missingUnless`, `missingWith`, `missingWithAll`, `requiredIf`, `requiredUnless`,
`requiredIfAccepted`, `requiredIfDeclined`, `requiredWith`, `requiredWithAll`, `requiredWithout` and
`requiredWithoutAll` do so. `requiredArrayKeys(...)` asks a map for its keys. `prohibited()`,
`prohibitedIf`, `prohibitedUnless`, `prohibitedIfAccepted`, `prohibitedIfDeclined` and `prohibits`
refuse a value that is not empty. `accepted()`, `acceptedIf`, `declined()` and `declinedIf` ask for
a yes or a no, and `same`, `different` and `confirmed` compare a field with others. `size`, `min`,
`max`, `between`, `gt`, `gte`, `lt`, `lte`, `decimal`, the digit rules and `multipleOf` check sizes
and numbers; `oneOf`, `notIn`, `contains`, `doesntContain`, `inArray`, `inArrayKeys` and
`distinct` check sets; `alpha`, `alphaNum`, `alphaDash`, `ascii`, `lowercase`, `uppercase`,
`hexColor`, `base64`, the start and end rules, `regex` and `notRegex` check text. `before`,
`beforeOrEqual`, `after`, `afterOrEqual` and `dateEquals` compare dates and times. `email`, `uuid`,
`ulid`, `ip`, `ipv4`, `ipv6`, `macAddress`, `url`, `activeUrl`, `json` and `timezone` check the
form of a text. `onlyWhen`, `forEach`, `anyOf` and `onError` hold other rules. There are no rule
strings. Any other rule is a lambda given to `Rules.of(name, check)` or a class you write,
implementing `ValidationRule` or `TypeRule<T>`.

## Entry points

`ValidatorFactory` (package `org.aristonis.diwan.validation`) is the entry point, and `Rules` in
the same package gives the built-in rules. `ValidatorFactory.from` reads the settings from config,
and tests use `ValidationAssert` from `org.aristonis:diwan-validation-testing`. `Validator`,
`ValidationRule`, `TypeRule`, `FieldAwareRule`, `FieldValues` and the error
types come from
`org.aristonis.diwan.contracts.validation`.

```java
Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();   // iteration order is run order
rules.put("name", List.of(Rules.required(), Rules.string()));          // sent, with a value
rules.put("price", List.of(Rules.nullable(), Rules.numeric()));    // missing or null passes
rules.put("tags.*", List.of(Rules.string()));                      // * is each item or map value

Validator validator = new ValidatorFactory().make(input, rules);   // runs nothing
if (validator.fails()) {                                           // the first call runs the rules
    ValidationErrors errors = validator.errors();
} else {
    Map<String, Object> data = validator.validated();           // read-only, ruled fields only
}
```

## Rules

Always:

- Get the built-in rules from `Rules`. It is the only way to get them.
- Put at most one type rule in a list. `arrayKeys(...)` stands without `array()`.
- Require a field with a value with `Rules.required()`. `present()` asks only for the key,
  `filled()` lets the field be left out but not empty, and `requiredArrayKeys(...)` asks a map for
  its keys and does not check a missing field. A missing field passes a type rule. A present `null`
  fails it unless the field has `Rules.nullable()`, which does not switch off `required()`, the
  presence rules, `accepted` or `declined`.
- To refuse a field a client must not set, use `Rules.missing()`. `prohibited()` passes an empty
  value, and it stays in `validated()`.
- Put the type rule beside a size, digit, set or text rule: it checks the cast value. `min(18)`
  alone measures the length of the text.
- For an allowed list use `oneOf`, with numbers for a number field. Put `distinct()` on a key with
  a `*`, and give `inArray` the list's name without a star.
- Put `string()` first beside `notIn`: without a type rule a list or map gets through.
- `regex` matches the whole value and `notRegex` searches. Write `[0-9]`, not `\d`.
- Put `date()` or `dateFormat` on a field that a date comparison checks: the comparison never reads
  text. In a pattern write `uuuu` for the year. Pass a `java.time` value, not date text.
- A date comparison fails when the other field is missing, so put it on the optional field:
  `after("starts")` on `ends`.
- For a web link name the schemes, `url("http", "https")`: `url()` accepts 312, `data` and `file`
  among them. For everyday email addresses use `email().withStrict()`.
- For an address that goes into a mail header or a page, use `email().withStrict()` and still
  escape it.
- On the field that a condition reads, such as `type` in `requiredIf("type", "card")`, accept only
  the values you expect with your own rule. A type rule
  alone lets `"Card"` through, and the condition is then off. For a number field give a number.
- Use `Rules.string()` for a code with leading zeros, such as `"007"`; a number rule drops them,
  and `digits(3)` under `integer()` then fails it.
- Compare a `BigDecimal` with `compareTo`: `equals` tells 5.50 from 5.5.
- Write every other rule with `Rules.of` or as a class. Report a bad value with
  `fail.fail(message, messageKey, parameters)`: a finished sentence, a key and the rule's settings.
- Build the text your user reads from `messageKey()` and `parameters()` of each error, with
  `message()` as the fallback. Fill placeholders in one literal pass, never with `MessageFormat`
  or chained `replace`.
- In a wrapper with its own `Failures`, pass the two keyed `fail` methods on, or the key and the
  parameters are lost.
- In the condition of `onlyWhen` and the callback of `forEach`, read input values only, with `get`
  and `has`. A field they give no rule is left out of `validated()`.
- Put `distinct()` beside `anyOf`, not inside an entry. The rules beside an `anyOf` that casts
  check the cast value.
- With `ErrorPolicy.fail`, log the real error in the listener. Retry, with `withMaxAttempts`, only
  a check that is safe to repeat.
- Pass the rules in an insertion-ordered map such as `LinkedHashMap`. `Map.of` and `HashMap`
  give no defined run order.
- Make a new validator for each input, and use it from one thread at a time.
- Override `implicit()` to return `true` in a rule that must run for a missing field. Override
  `validateMissing` when a missing field must be told from a present `null`.
- Read other fields with `FieldAwareRule` and its `FieldValues` view. The rule holds no state and may
  be shared; a wrapper passes the view on, and a type rule never gets it. `get` reads the input and
  never casts; `getCast` and `hasCast` may cast and throw. `get(ruleKey())` is the rule's own input
  value, `get(ruleKey() + "_confirmation")` a sibling, and a `*` is the same item. `ruleKey()` is
  empty in an `after` rule. To compare, read both sides the same way: `getCast(ruleKey())` with
  `getCast(other)`, or `get` with `get`. Never build a path from an input value or key.
- Limit the size and depth of data from a client before `make`. The library limits only the length
  of a map key that a `*` matches: 255 by default, another value with `withMaxKeyLength(int)`.
  A longer key ends the run with `diwan.validation.INPUT_KEY_TOO_LONG`, and data too deep for the
  maps of `anyOf` with `diwan.validation.INPUT_NESTED_TOO_DEEP`; answer both like other bad input
  from the sender.
- Escape `field()` and the keys of the error maps and the message bag before you log or show
  them: a `*` path holds keys the sender chose.
- Give a parent that has rules under it a rule of its own when it must be sent or must be a map
  or a list: `required()` on `items.*.name` checks nothing when `items` is missing.
- Keep the data returned by `validate()` or `validated()`, not the raw input.

Never:

- Never write a rule string such as `"required|max:255"`; a rule is an object.
- Never implement `IntegerRule` or `NumericRule`.
- Never treat `activeUrl` as protection against requests to internal hosts; your host check decides
  what active means, and the address is checked when the connection is made.
- Never wrap `activeUrl` in `onError` to catch an exception of your check: it is already a
  validation failure, so `onError` catches nothing.
- Never call `validate` of `anyOf`, `onlyWhen`, `forEach` or `onError` from your own rule: it
  throws `UnsupportedOperationException`. List them in the rule list. `min`, `same`, `notIn`,
  the date comparisons and other rules that read fields throw it too when called without the
  `FieldValues` view.
- Never use `withMaxLimit` to limit a value. It limits the size of a number the rule will read.
- Never throw from a rule for bad input. A throw ends the whole run.
- Never put the value, or a part of it, in a message.
- Never give a conditional rule, `requiredArrayKeys`, `inArrayKeys`, `doesntContain` or a start or
  end rule a secret as a field name, value, key or text: its failure message shows them.
- Never write an own rule named `required`; use `Rules.required()`.
- Never log or serialize `errors()` as a whole: each error holds the raw input value.
- Never keep `Failures` or `FieldValues` after the call that gave them.
- Never call the validator from inside one of its own rules.

## Docs

The guides are in https://github.com/diwan-dev/diwan-docs under `docs/en/validation/`; the
built-in type rules are in `guides/type-rules.md`, the presence, required and prohibited rules in
`guides/presence-rules.md`, the accepted, declined, boolean and comparison rules in
`guides/comparison-rules.md`, the size, comparison and digit rules in `guides/size-rules.md`, the
set rules in `guides/set-rules.md`, the text format rules in `guides/text-rules.md`, the date rules
in `guides/date-rules.md`, the email, identifier and format rules in `guides/format-rules.md`, and
`nullable()` and `bail()` in `guides/rules.md`, the rules that hold rules in
`guides/holding-rules.md`, the settings in `guides/configuration.md` and the test assertions in
`guides/testing.md`. The message keys of the built-in rules are in `reference/message-keys.md`.
The Javadoc is the
exact reference for every type. A skill that matches the task is in `skills/`:
`diwan-validation-usage` for writing code and `diwan-validation-report-issue` for reporting a bug.
````

## Keep it short

The block is rules only. Task steps are in the [skills](skills.md), which load when they are needed. Do not paste the guides into the rules file.

Each rule has a reason and a guide page in [Rules](rules.md).
