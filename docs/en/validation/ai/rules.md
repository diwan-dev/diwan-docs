# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Get the built-in rules from `Rules`. It is the only way to get them. | They are the type rules `string()`, `integer()`, `numeric()`, `booleanValue()`, `array()`, `list()` and `arrayKeys(...)`, `nullable()`, `bail()`, the presence rules, the required rules, `requiredArrayKeys(...)`, the prohibited rules, `accepted`, `acceptedIf`, `declined`, `declinedIf`, `same`, `different`, `confirmed` and the size, comparison, digit, set, text, date, email, identifier and format rules. | [Type rules](../guides/type-rules.md), [Presence rules](../guides/presence-rules.md), [Comparison rules](../guides/comparison-rules.md), [Size rules](../guides/size-rules.md), [Set rules](../guides/set-rules.md), [Text rules](../guides/text-rules.md), [Date rules](../guides/date-rules.md), [Format rules](../guides/format-rules.md), [Allowing null](../guides/rules.md#allows-null), [Stopping a field](../guides/rules.md#stops-on-failure) |
| Put at most one type rule in a list. `arrayKeys(...)` stands without `array()`. | A list with two type rules is refused, and `arrayKeys(...)` already checks for a map. | [Type rules](../guides/type-rules.md) |
| Require a field with a value with `Rules.required()`. `present()` asks only for the key, `filled()` lets the field be left out but not empty, and `requiredArrayKeys(...)` asks a map for its keys and does not check a missing field. | A missing field passes a type rule, and a present `null` fails it unless the field has `Rules.nullable()`, which does not switch off `required()`, the presence rules, `accepted` or `declined`. | [present, missing, filled and required](../guides/presence-rules.md#basic), [Required keys of a map](../guides/presence-rules.md#array-keys) |
| To refuse a field a client must not set, use `Rules.missing()`. | `prohibited()` passes an empty value, and it stays in `validated()`. `missing()` refuses the key itself. | [Presence rules](../guides/presence-rules.md) |
| Put the type rule beside a size, digit, set or text rule. | These rules check the cast value, so `min(18)` alone measures the length of the text. | [Size rules](../guides/size-rules.md) |
| For an allowed list use `oneOf`, with numbers for a number field. Put `distinct()` on a key with a `*`, and give `inArray` the list's name without a star. | On a field without a type rule `oneOf(1)` also accepts `"01"`. `distinct()` compares the places of a starred key, and `inArray` names the list field itself. | [Set rules](../guides/set-rules.md) |
| `regex` matches the whole value and `notRegex` searches. Write `[0-9]`, not `\d`. | The two are not exact opposites, and Android reads `\d` by Unicode where the JDK reads ASCII. | [Text rules](../guides/text-rules.md) |
| Put `date()` or `dateFormat` on a field that a date comparison checks. Write `uuuu` for the year, and pass a `java.time` value, not date text. | A comparison never reads text, `yyyy` gives no date under strict parsing, and a text argument is a field name. | [Date rules](../guides/date-rules.md#compare-value) |
| Put a date comparison on the optional field: `after("starts")` on `ends`. | A comparison with a missing field fails, and a missing field with the rule is not checked. | [Compare with a field](../guides/date-rules.md#compare-field) |
| For a web link name the schemes, `url("http", "https")`. | `url()` accepts 312 schemes, `data` and `file` among them. | [url](../guides/format-rules.md#url) |
| For everyday email addresses use `email().withStrict()`. | The default also passes unusual forms, such as `user@localhost`. | [email](../guides/format-rules.md#email) |
| Accept only the values you expect at the field that a condition reads. | The condition compares the input value, so `"yes"` does not match `true` and the condition is then off. A type rule alone does not stop this. | [Check the other field too](../guides/presence-rules.md#check-other-field) |
| Use `Rules.string()` for a code with leading zeros, such as `"007"`. | A number rule drops the zeros, so `digits(3)` under `integer()` fails `"007"`. | [Type rules](../guides/type-rules.md), [Size rules](../guides/size-rules.md) |
| Compare a `BigDecimal` with `compareTo`. | `equals` tells 5.50 from 5.5, and number text keeps its scale. | [Type rules](../guides/type-rules.md) |
| Write every other rule as a class. Report a bad value with `fail.fail(message)`, a finished sentence. | There are no rule strings. A rule is an object that implements `ValidationRule` or `TypeRule<T>`. | [Writing rules](../guides/rules.md#writing-a-rule) |
| Pass the rules in an insertion-ordered map such as `LinkedHashMap`. | The rule lists run in the iteration order of the rule map. `Map.of` and `HashMap` give no defined order. | [Run order](../guides/validator.md#run-order) |
| Make a new validator for each input, and use it from one thread at a time. | A validator runs its rules once, on the first result call. Later calls read the stored result. | [Run once](../guides/validator.md#run-once), [Threads](../guides/validator.md#threads) |
| Override `implicit()` to return `true` in a rule that must run for a missing field. | A missing field skips every rule except the implicit ones. An implicit rule that must tell a missing field from a present `null` also overrides `validateMissing`. | [Implicit rules](../guides/rules.md#implicit) |
| Read other fields with `FieldAwareRule` and keep no state in the rule. Use `get` for input values and `getCast` for cast values. | The view is an argument of each call, so the rule may be shared. `get` never casts; `getCast` may cast and throw. | [Reading other fields](../guides/rules.md#other-fields) |
| Limit the size and depth of data from a client before `make`, and answer `diwan.validation.INPUT_KEY_TOO_LONG` like other bad input from the sender. | The library limits only the length of a map key that a `*` matches: 255 by default, another value with `withMaxKeyLength(int)`. A longer key ends the run with that code. The library sets no other size or depth limit. | [Limit untrusted input](../guides/validator.md#untrusted-input), [Error codes](../reference/error-codes.md) |
| Escape `field()` and the keys of the error maps and the message bag before you log or show them. | A `*` path holds keys the sender chose, so a key can hold any text. | [Errors](../guides/rules.md#errors), [Show field names safely](../errors.md#show-field-names-safely) |
| Give a parent that has rules under it a rule of its own when it must be sent or must be a map or a list. | A rule on `items.*.name` checks nothing when `items` is missing. `validated()` returns only the ruled children of a parent, and a plain value such as text passes the parent unless a rule fails it. | [The same item under a star](../guides/presence-rules.md#same-item), [A parent with rules under it](../guides/nested-data.md#parents) |
| Keep the data returned by `validate()` or `validated()`, not the raw input. | The checked data holds only the fields with rules and the cast values. | [What validated() returns](../guides/nested-data.md#validated) |

## Never

| Rule | Why | Read |
|---|---|---|
| Write a rule string such as `"required|max:255"`. | A rule is an object. The library has no rule parser. | [Writing rules](../guides/rules.md#writing-a-rule) |
| Implement `IntegerRule` or `NumericRule`. | Only `Rules` gives them, and they may get new methods. | [Type rules](../guides/type-rules.md) |
| Treat `activeUrl` as protection against requests to internal hosts. | A public name can point to an internal address, and can change before the request. Check the address when the connection is made. | [activeUrl](../guides/format-rules.md#active-url) |
| Use `withMaxLimit` to limit a value. | It protects from a huge number before one is built. Limit the value with `max` or `between`. | [Type rules](../guides/type-rules.md), [Size rules](../guides/size-rules.md) |
| Throw from a rule for bad input. | A thrown exception ends the whole run, and the same exception is thrown again by every later result call. Report the failure with `fail` instead. | [A rule that throws](../errors.md#a-rule-that-throws) |
| Put the value, or a part of it, in a message. | Messages can reach logs and users. The library's own messages hold no input data. | [Errors](../errors.md) |
| Give a conditional rule, `requiredArrayKeys`, `inArrayKeys`, `doesntContain` or a start or end rule a secret as a field name, value, key or text. | Its failure message shows them as they were written. | [Presence rules](../guides/presence-rules.md#check-other-field), [Set rules](../guides/set-rules.md), [Text rules](../guides/text-rules.md) |
| Write an own rule named `required`. | The built-in `Rules.required()` holds that name, and errors are read and translated by rule name. | [present, missing, filled and required](../guides/presence-rules.md#basic) |
| Log or serialize `errors()` as a whole. | Each error holds the raw input value in `input()`, which is not masked. | [Errors](../errors.md) |
| Keep `Failures` or `FieldValues` after the call that gave them. | Using them after the call ends throws `IllegalStateException`. | [What a rule must not do](../guides/rules.md#must-not) |
| Call the validator from inside one of its own rules. | The result calls are refused during the run with `diwan.contracts.VALIDATION_RUN_IN_PROGRESS`. | [Error codes](../reference/error-codes.md) |

