# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Get the built-in rules from `Rules`. It is the only way to get them. | They are the type rules `string()`, `integer()`, `numeric()`, `array()`, `list()` and `arrayKeys(...)`, `nullable()`, `bail()`, the presence rules, the required rules, `requiredArrayKeys(...)` and the prohibited rules. | [Type rules](../guides/type-rules.md), [Presence rules](../guides/presence-rules.md), [Allowing null](../guides/rules.md#allows-null), [Stopping a field](../guides/rules.md#stops-on-failure) |
| Put at most one type rule in a list. `arrayKeys(...)` stands without `array()`. | A list with two type rules is refused, and `arrayKeys(...)` already checks for a map. | [Type rules](../guides/type-rules.md) |
| Require a field with a value with `Rules.required()`. `present()` asks only for the key, `filled()` lets the field be left out but not empty, and `requiredArrayKeys(...)` asks a map for its keys and does not check a missing field. | A missing field passes a type rule, and a present `null` fails it unless the field has `Rules.nullable()`, which does not switch off `required()` or the presence rules. | [present, missing, filled and required](../guides/presence-rules.md#basic), [Required keys of a map](../guides/presence-rules.md#array-keys) |
| To refuse a field a client must not set, use `Rules.missing()`. | `prohibited()` passes an empty value, and it stays in `validated()`. `missing()` refuses the key itself. | [Presence rules](../guides/presence-rules.md) |
| Write your own rule for a maximum or minimum of a value. | No `max` or `min` rule is built in. | [Writing rules](../guides/rules.md#writing-a-rule) |
| Accept only the values you expect at the field that a condition reads. | The condition compares the input value, so `"yes"` does not match `true` and the condition is then off. A type rule alone does not stop this. | [Check the other field too](../guides/presence-rules.md#check-other-field) |
| Use `Rules.string()` for a code with leading zeros, such as `"007"`. | A number rule drops the zeros. | [Type rules](../guides/type-rules.md) |
| Compare a `BigDecimal` with `compareTo`. | `equals` tells 5.50 from 5.5, and number text keeps its scale. | [Type rules](../guides/type-rules.md) |
| Write every other rule as a class. Report a bad value with `fail.fail(message)`, a finished sentence. | There are no rule strings. A rule is an object that implements `ValidationRule` or `TypeRule<T>`. | [Writing rules](../guides/rules.md#writing-a-rule) |
| Pass the rules in an insertion-ordered map such as `LinkedHashMap`. | The rule lists run in the iteration order of the rule map. `Map.of` and `HashMap` give no defined order. | [Run order](../guides/validator.md#run-order) |
| Make a new validator for each input, and use it from one thread at a time. | A validator runs its rules once, on the first result call. Later calls read the stored result. | [Run once](../guides/validator.md#run-once), [Threads](../guides/validator.md#threads) |
| Override `implicit()` to return `true` in a rule that must run for a missing field. | A missing field skips every rule except the implicit ones. An implicit rule that must tell a missing field from a present `null` also overrides `validateMissing`. | [Implicit rules](../guides/rules.md#implicit) |
| Make a new instance of a `DataAwareRule` or `CastAwareRule` for each validator. | These rules hold state for one run. | [Reading other fields](../guides/rules.md#other-fields) |
| Limit the size and depth of data from a client before `make`, and answer `diwan.validation.INPUT_KEY_TOO_LONG` like other bad input from the sender. | The library limits only the length of a map key that a `*` matches: 255 by default, another value with `withMaxKeyLength(int)`. A longer key ends the run with that code. The library sets no other size or depth limit. | [Limit untrusted input](../guides/validator.md#untrusted-input), [Error codes](../reference/error-codes.md) |
| Escape `field()` and the keys of the error maps and the message bag before you log or show them. | A `*` path holds keys the sender chose, so a key can hold any text. | [Errors](../guides/rules.md#errors), [Show field names safely](../errors.md#show-field-names-safely) |
| Give a parent that has rules under it a rule of its own when it must be sent or must be a map or a list. | A rule on `items.*.name` checks nothing when `items` is missing. `validated()` returns only the ruled children of a parent, and a plain value such as text passes the parent unless a rule fails it. | [The same item under a star](../guides/presence-rules.md#same-item), [A parent with rules under it](../guides/nested-data.md#parents) |
| Keep the data returned by `validate()` or `validated()`, not the raw input. | The checked data holds only the fields with rules and the cast values. | [What validated() returns](../guides/nested-data.md#validated) |

## Never

| Rule | Why | Read |
|---|---|---|
| Write a rule string such as `"required|max:255"`. | A rule is an object. The library has no rule parser. | [Writing rules](../guides/rules.md#writing-a-rule) |
| Implement `IntegerRule` or `NumericRule`. | Only `Rules` gives them, and they may get new methods. | [Type rules](../guides/type-rules.md) |
| Use `withMaxLimit` to limit a value. | It protects from a huge number before one is built. Limit the value in your own rule. | [Type rules](../guides/type-rules.md) |
| Throw from a rule for bad input. | A thrown exception ends the whole run, and the same exception is thrown again by every later result call. Report the failure with `fail` instead. | [A rule that throws](../errors.md#a-rule-that-throws) |
| Put the value, or a part of it, in a message. | Messages can reach logs and users. The library's own messages hold no input data. | [Errors](../errors.md) |
| Give a conditional rule or `requiredArrayKeys` a secret as a field name, value or key. | Its failure message shows the names and the values as they were written. | [Presence rules](../guides/presence-rules.md#check-other-field) |
| Write an own rule named `required`. | The built-in `Rules.required()` holds that name, and errors are read and translated by rule name. | [present, missing, filled and required](../guides/presence-rules.md#basic) |
| Log or serialize `errors()` as a whole. | Each error holds the raw input value in `input()`, which is not masked. | [Errors](../errors.md) |
| Keep `Failures`, `CastValues` or `InputValues` after the call that gave them. | Using them after the call ends throws `IllegalStateException`. | [What a rule must not do](../guides/rules.md#must-not) |
| Call the validator from inside one of its own rules. | The result calls are refused during the run with `diwan.contracts.VALIDATION_RUN_IN_PROGRESS`. | [Error codes](../reference/error-codes.md) |
| Split `attribute` on dots to walk the input map under a `*` in a `DataAwareRule`. | A map key can hold a dot, so the split reaches another field. A `FieldAwareRule` reads the same item with `*`, and a `CastAwareRule` reads a cast value with `casts.get`. | [Reading other fields](../guides/rules.md#other-fields) |
