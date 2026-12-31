# Error codes

This page lists every code Diwan Validation ships. A shipped code changes or is removed only on
purpose, as a BREAKING change; a removed code is never reused. For how to catch and read them, see
[Errors](../errors.md). The exception classes are in `org.aristonis.diwan.validation.exception`. New codes may be
added, so a `switch` over `DiwanValidationErrorCode` needs a default branch.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.validation.RULE_KEY_MALFORMED` | `USAGE` | `key` | Thrown as `DiwanValidationRuleKeyMalformedException` by `make` and `sometimes`. A rule key is empty, starts or ends with a dot, or has two dots in a row. `key` holds the rule key as you wrote it. | Fix the rule key: every segment between the dots needs at least one character. |
| `diwan.validation.INPUT_KEY_TOO_LONG` | `DATA` | `key`, `length`, `limit` | Thrown as `DiwanValidationInputKeyTooLongException` by the first result call and every later one. A `*` met a map key longer than the [limit](../guides/validator.md#key-length-limit). `key` is your rule key, `length` the length of the sender's key and `limit` the limit in force. | Answer it as other bad input. Raise the limit of the factory only if your data needs longer keys. |
| `diwan.validation.INVALID_CONFIG` | `CONFIG` | `key` | Thrown as `DiwanValidationConfigException` by [`ValidatorFactory.from`](../guides/configuration.md). `max_key_length` is below 1, or the config file has another key than `validation`. `key` holds the full config key, never the value. | Give a length of at least 1, and use `validation` as the key of the file. |
| `diwan.validation.RULES_NESTED_TOO_DEEP` | `USAGE` | `key`, `limit` | Thrown as `DiwanValidationRulesNestedTooDeepException` during the run. [Rules that hold rules](../guides/holding-rules.md) nest without data deeper than `limit` levels, such as a `forEach` that returns itself, or list entries of `anyOf` and `onError` inside each other. `key` is your rule key. | Return rules that end; write fewer levels. |
| `diwan.validation.INPUT_NESTED_TOO_DEEP` | `DATA` | `key`, `limit` | Thrown as `DiwanValidationInputNestedTooDeepException` during the run. The data of the sender nests deeper than the rule maps of [`anyOf`](../guides/holding-rules.md#where) may follow: more than 32 levels of maps, or too many fields checked again by maps that stand inside other maps (100,000, and 16 more for each field checked the first time). `key` is your rule key. | Answer it as other bad input, and limit the depth of the data before you validate it. |
| `diwan.validation.CAST_CYCLE` | `USAGE` | `key` | Thrown as `DiwanValidationCastCycleException` during the run. Two fields with [`anyOf`](../guides/holding-rules.md#any-of) each ask for the cast value of the other. `key` is your rule key. | Let only one of the two read the cast of the other, or read its input value with `get`. |

## Codes from other Diwan packages

A validator also raises these codes of Diwan Contracts. Their classes extend
`DiwanContractsException`, not `DiwanValidationException`. The full table is in the
[contracts error codes](../../contracts/reference/error-codes.md).

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.contracts.VALIDATION_FAILED` | `DATA` | `fieldCount`, `errorCount` | Thrown as `DiwanContractsValidationFailedException` by `validate()` and `validated()` when a rule failed. | Read the failures from `errors()` and show them to the user. |
| `diwan.contracts.VALIDATION_ALREADY_RUN` | `USAGE` | none | Thrown as `DiwanContractsValidationAlreadyRunException`. `sometimes`, `after` or `stopOnFirstFailure` was called after the run started. | Add rules and options before the first result call, or make a new validator. |
| `diwan.contracts.VALIDATION_RUN_IN_PROGRESS` | `USAGE` | none | Thrown as `DiwanContractsValidationRunInProgressException`. A result was asked for during the run, or after a `VirtualMachineError` ended it. | Do not call the validator from its own rules. After a `VirtualMachineError`, do not use it again. |
| `diwan.contracts.VALIDATION_TYPE_RULE_DUPLICATE` | `USAGE` | none | Thrown as `DiwanContractsValidationTypeRuleDuplicateException` by `make` and `sometimes`. A rule list holds more than one type rule. | Keep one type rule per list. |
| `diwan.contracts.VALIDATION_RULE_MISPLACED` | `USAGE` | `rule` | Thrown as `DiwanContractsValidationRuleMisplacedException`. A name or path has more `*` than the rule key, `confirmed()` stands on a key that ends in `*`, `distinct()` stands on a key without `*`, or a rule that works on a field, `forEach`, `onlyWhen` and `anyOf` included, was given to `after`. It comes from `make`, `sometimes` or `after`, or during the run when a rule asks for such a path. `rule` holds the rule name. | Ask for no more stars than the rule key has, use `confirmed(name)` on a key that ends in `*`, and give a rule that works on a field to a rule list. |
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | Thrown as `DiwanContractsMessageEmptyException`. A rule called `fail` with an empty message, or an empty message was added to a message bag. `key` holds the field or bag key. | Give every failure a message. |

## Native Java exceptions

These cases throw a standard Java exception, so they carry no code.

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | A required argument is null, such as the data, the rules, a key or a rule given to `make`, a key name given to `arrayKeys`, `requiredArrayKeys` or `inArrayKeys`, a field name given to a presence, comparison or size rule or to `inArray`, a number bound, pattern, text or value array given to a size, set or text rule, a path given to `FieldValues`, or a message given to `fail`. So does a null condition, callback, check, policy, listener or rule given to `onlyWhen`, `forEach`, `anyOf`, `of`, `onError` or `ErrorPolicy.fail`, or a null list returned by the callback of `forEach`. |
| `IllegalArgumentException` | `withMaxKeyLength` or `withMaxLimit` was given a value below 1; a presence or comparison rule was given an empty field name, a name with an empty segment or a value it cannot compare with; a size, set or text rule was given a minimum over its maximum, a negative count, a divisor of zero or one that is too large, no value or a value it cannot compare with, an empty field name, or an empty text for a `startsWith` rule; or `FieldValues` was asked for an empty path or a path with an empty segment. Also: `Rules.of` with a name that is empty or not a lowercase letter followed by lowercase letters, digits and underscores, `anyOf` with an empty entry or a list entry without a rule that checks the value itself, `withMaxAttempts` below 1, and [a rule placed where it may not stand](../guides/holding-rules.md#where), `distinct` inside an `anyOf` entry among them. |
| `IllegalStateException` | A rule kept its `Failures` or `FieldValues` object and used it after its call ended. |
| `UnsupportedOperationException` | Code changes an unmodifiable result, such as the checked data, a list of errors or a map that a rule read from `FieldValues`, or calls a `FieldAwareRule` without the view of the fields, or calls `validate` of `anyOf`, `onlyWhen`, `forEach` or `onError` itself, or `distinct` or `inArray` runs under another `Validator` implementation. A condition of `onlyWhen` or a callback of `forEach` called `getCast` or `hasCast`. |

An exception that a rule or a `sometimes` condition throws reaches you unchanged.
