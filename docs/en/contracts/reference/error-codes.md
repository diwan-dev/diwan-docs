# Error codes

This page lists every code Diwan Contracts ships. A shipped code changes or is removed only on purpose, as a BREAKING change; a removed code is never reused. The
codes are listed in the order they were added. For how to catch and read them, see
[Errors](../errors.md).

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | An outside failure reached a Diwan package and the package had no code for it. `causeType` holds the class name of the cause. | Report it so it can get its own code. For local debugging, read `rootCause()` and `originalMessage()`. |
| `diwan.contracts.CONFIG_KEY_MISSING` | `CONFIG` | `key` | A value was required and the key is missing or holds a stored null. `key` holds the requested key. | Set the key, or read it with a default or an optional read. |
| `diwan.contracts.CONFIG_VALUE_INVALID` | `CONFIG` | `key`, `type` | A stored text or native value cannot be converted to the asked type: bad grammar, out of range, an unknown enum name, a negative or non-ISO duration, or a number that does not fit. `key` holds the key that was read; `type` holds the class name of the asked type. | Fix the stored value, or ask for a type that fits it. |
| `diwan.contracts.CONFIG_NOT_A_LIST` | `CONFIG` | `key` | A list was read or extended where the key does not hold a list: a single value, a stored null, a map key, or indexed children with a gap, a non-canonical index or a non-numeric sibling. `key` holds the key of the list. | Store the key as a list with consecutive indexes from 0, or read it as a single value. |
| `diwan.contracts.CONFIG_SET_CONFLICT` | `CONFIG` | `key` | A write collides with the stored state: the key lies below a single value, or the key itself has children. `key` holds the key that was written. | Remove the conflicting value or children first, or write to a different key. |
| `diwan.contracts.CONFIG_UNSUPPORTED_TYPE` | `USAGE` | `type` | A typed read asked for a class outside the supported set, such as a list class. `type` holds the class name of the asked type. | Ask for a supported type. Read lists with the list read methods. |
| `diwan.contracts.CONFIG_UNSUPPORTED_VALUE` | `USAGE` | `key`, `type` | A write was given a value outside the accepted set, such as a map, a custom object, a nested list, a null list element or a non-finite double. `key` holds the key that was written; `type` holds the class name of the value. `ConfigValues.copyTree` raises it too when it checks a tree: a value outside the accepted set, a key that is not a string, or a map nested deeper than the limit. For a tree it holds the full dotted key of the value or map, or the path of the parent map for a key that is not a string. | Convert the value to a supported type before writing it. |
| `diwan.contracts.CONFIG_KEY_MALFORMED` | `USAGE` | `key` | A key is empty or has an empty segment. `key` holds the malformed key; for a prefix read it holds the prefix. `ConfigValues.copyTree` also raises it for a tree key that is empty or holds a dot, and `key` holds the full dotted path. | Pass a non-empty key whose segments are all non-empty. |
| `diwan.contracts.CONFIG_KEYS_CLASH` | `USAGE` | `key`, `otherKey` | A bulk write holds two keys on one path, where one is a prefix of the other. `key` holds the first key; `otherKey` holds the key it clashes with. | Keep only one of the two keys in the bulk write. |
| `diwan.contracts.CONFIG_ENUM_AMBIGUOUS` | `USAGE` | `type` | An enum type has two constants that differ only by letter case, so a text cannot pick one. `type` holds the class name of the enum type. | Rename one of the constants, or avoid reading this enum by text. |
| `diwan.contracts.CONFIG_ENUM_UNAVAILABLE` | `CONFIG` | `type` | The constants of an enum type cannot be listed because a shrinker removed `values()`. `type` holds the class name of the enum type. | Keep `values()` of the enum in the shrinker rules. |
| `diwan.contracts.VALIDATION_FAILED` | `DATA` | `fieldCount`, `errorCount` | `validate()`, `validated()` or `validateResolved()` ran and at least one rule failed. | Read `errors()` of the exception and show the messages. This is a normal case, not a bug. |
| `diwan.contracts.VALIDATION_ALREADY_RUN` | `USAGE` | none | `sometimes` or `after` was called after the first result. | Register `sometimes` and `after` before calling `fails()`, `errors()`, `validate()` or any other result method. |
| `diwan.contracts.VALIDATION_VERIFIER_UNAVAILABLE` | `TRANSIENT` | none | A verifier could not reach its source, so the value is not accepted. | Retry later, or show a message that the check is not available. Do not treat the value as safe. |
| `diwan.contracts.MESSAGE_EMPTY` | `USAGE` | `key` | An empty message was given to `add` or `merge`. `key` holds the key. | Pass a non-empty message. |
| `diwan.contracts.VALIDATION_RUN_IN_PROGRESS` | `USAGE` | none | A result method (`fails()`, `errors()`, `validate()` and the others) was called while the run was in progress, for example from inside a rule. | Do not read the result from inside a rule. Use the attribute, the value and `Failures` that the rule is given. |
| `diwan.contracts.JSON_UNSUPPORTED_TYPE` | `USAGE` | `type` | The JSON encoder met a value whose type is outside the value model, such as a custom object. `type` holds the class name of that type. The encoder throws `JsonEncodingException`. | Make the class `Jsonable` or `Arrayable`, or convert the value to a supported type first. See [JSON](../json.md). |
| `diwan.contracts.JSON_NOT_FINITE` | `USAGE` | none | A `Float` or `Double` value is NaN or infinite, which JSON cannot hold. The encoder throws `JsonEncodingException`. | Replace the value with a finite number before encoding. See [JSON](../json.md). |
| `diwan.contracts.JSON_KEY_NOT_STRING` | `USAGE` | `type` | A map key is `null` or is not a `String`. `type` holds the class name of the key, or `null` for a null key. The encoder throws `JsonEncodingException`. | Use `String` keys only. See [JSON](../json.md). |
| `diwan.contracts.JSON_TOO_DEEP` | `USAGE` | `depth`, `limit` | A value nests deeper than the limit in force, `maxDepth()` (512 levels by default), of `Map`, `List` and `Arrayable` values. `depth` holds the depth where the encoder stopped, at least `limit` + 1, and `limit` holds the limit in force. The encoder throws `JsonEncodingException`. | Reduce the nesting to `limit` levels or less. See [JSON](../json.md). |
| `diwan.contracts.JSON_INVALID_TEXT` | `USAGE` | none | A string value or a map key holds a lone or reversed UTF-16 surrogate, which is not valid text. The encoder never replaces it and throws `JsonEncodingException`. | Fix the text where it is built, so every surrogate sits in a valid pair. See [JSON](../json.md). |

## Native Java exceptions

These cases throw a standard Java exception, not a Diwan error, so they carry no code.

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | A key, prefix, type, map, value, message, rule or data argument is null. |
| `IllegalArgumentException` | A threshold given to a verifier is negative. |
| `UnsupportedOperationException` | The caller changes an unmodifiable result: the keys, a list the map from `toMap`, or a result list, set or map. |
