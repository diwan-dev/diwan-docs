# Error codes

This page lists every code Diwan Validation ships. A shipped code changes or is removed only on
purpose, as a BREAKING change; a removed code is never reused. For how to catch and read them, see
[Errors](../errors.md). The exception classes are in `org.aristonis.diwan.validation.exception`. New codes may be
added, so a `switch` over `DiwanValidationErrorCode` needs a default branch.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.validation.RULE_KEY_MALFORMED` | `USAGE` | `key` | Thrown as `DiwanValidationRuleKeyMalformedException` by `make` and `sometimes`. A rule key is empty, starts or ends with a dot, or has two dots in a row. `key` holds the rule key as you wrote it. | Fix the rule key: every segment between the dots needs at least one character. |
| `diwan.validation.INPUT_KEY_TOO_LONG` | `DATA` | `key`, `length`, `limit` | Thrown as `DiwanValidationInputKeyTooLongException` by the first result call and every later one. A `*` met a map key longer than the [limit](../guides/validator.md#key-length-limit). `key` is your rule key, `length` the length of the sender's key and `limit` the limit in force. | Answer it as other bad input. Raise the limit of the factory only if your data needs longer keys. |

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
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | Thrown as `DiwanContractsMessageEmptyException`. A rule called `fail` with an empty message, or an empty message was added to a message bag. `key` holds the field or bag key. | Give every failure a message. |

## Native Java exceptions

These cases throw a standard Java exception, so they carry no code.

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | A required argument is null, such as the data, the rules, a key or a rule given to `make`, a key name given to `arrayKeys` or `requiredArrayKeys`, a field name given to a presence rule, or a message given to `fail`. |
| `IllegalArgumentException` | `withMaxKeyLength` or `withMaxLimit` was given a value below 1; `arrayKeys` or `requiredArrayKeys` was called without a key name; a presence rule was given an empty field name, a name with an empty segment or a value it cannot compare with, was put on a rule key with fewer `*` than its field name, or was given to `after`; or `InputValues` was asked for an empty path, a path with an empty segment or one with more `*` than the rule key. |
| `IllegalStateException` | A rule kept its `Failures`, `CastValues` or `InputValues` object and used it after its call ended. |
| `UnsupportedOperationException` | Code changes an unmodifiable result, such as the checked data or a list of errors, or calls a `FieldAwareRule` without the view of the input. |

An exception that a rule or a `sometimes` condition throws reaches you unchanged.
