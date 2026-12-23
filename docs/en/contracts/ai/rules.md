# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Return a non-null map from `toMap()`. | Callers do not check for `null`. An object with no data returns an empty map. | [Arrayable](../arrayable.md) |
| Keep every key non-null. Values may be `null`. | A map with a `null` key breaks code that sorts or converts the keys. A value may be absent. | [Arrayable](../arrayable.md) |
| Document whether the returned map is a fresh copy or a read-only view. | The caller needs to know whether the map changes when the object changes. | [Arrayable](../arrayable.md) |
| Return a nested `Arrayable` value as it is. | Converting it is the caller's job, so the caller decides how deep to go. | [Arrayable](../arrayable.md) |
| Use a `LinkedHashMap` when a value can be `null`. | `Map.of` and `Map.copyOf` reject `null` values. | [Arrayable](../arrayable.md) |
| Catch `DiwanException` for a Diwan error, not `RuntimeException`. | `DiwanException` is the base of every Diwan error, so one catch handles them all without hiding other failures. | [Errors](../errors.md) |
| Call `ConfigKeys.requireKey` or `ConfigKeys.requirePrefix` first inside `get`, `keys` and `snapshot` of a `ConfigSource`, on the full key or prefix from `ConfigKeys.join` or `joinPrefix`. | A bad key is then one error everywhere, and the error names the full key. | [Config](../config.md) |
| Take `snapshot(prefix)` where its values are used. | The values are fixed at the call, so a later change never shows in it. | [Config](../config.md) |
| Give a snapshot the full path of its branch as `prefix()`, and an empty source for a missing, value-only or stored-null prefix. | Every source then reports one prefix and one empty shape. | [Config](../config.md) |
| Read config through the named getters. From Kotlin call `getInt`, never `get(key, Int::class.java)`. | The named getters give one typed read with one error shape. | [Config](../config.md) |
| Override `getStringList` in a source that can change. | One call then reads one consistent state. | [Config](../config.md) |
| Classify a config failure by `errorCode()` and `kind()`, never by its message. | The code and kind are stable; the message text can change. | [Config](../config.md) |
| Read an exact decimal (money, rates) with `getString` and convert it yourself. | `getDouble` is approximate. | [Config](../config.md) |
| Treat a stored `null` as empty, the same as a missing key. | A source has one way to say a value is absent. | [Config](../config.md) |
| Run `ConfigSourceContract.verifyAll()` against every `ConfigSource` you write, and `ConfigRepositoryContract.verifyAll()` against every `ConfigRepository`. Take both from `org.aristonis:diwan-contracts-testing`. | The test kit checks the behavior every source and repository must share. | [Config](../config.md) |
| Run `MessageBagContract.verifyAll()` against every `MessageBag` you write. Its checks are named `bag.*`. | The test kit checks the behavior every bag must share. | [Message bag](../message-bag.md) |
| Build every `ValidationErrors` implementation immutable. | Callers share the result and must not see it change. | [Validation](../validation.md) |
| Run `UncompromisedVerifierContract.verifyAll()` against every `UncompromisedVerifier` you write. Its checks are named `verifier.*`. | The test kit checks the behavior every verifier must share, with no network. | [Validation](../validation.md) |
| Run `ValidatorContract.verifyAll()` against every `Factory` you write. Its checks are named `validator.*`. | The test kit checks the behavior every factory must share. | [Validation](../validation.md) |
| Run `KernelContract.verifyAll()` against every `ConsoleKernel` you write. Its checks are named `kernel.*`. | The test kit checks the behavior every kernel must share. | [Console](../console.md#test-your-own-kernel) |
| Give `ruleName()` the same text every time, matching `[a-z][a-z0-9_]*`. | A message key `<field>.<ruleName>` is split at its last dot, so a dot or a colon in the name breaks the lookup. | [Validation](../validation.md) |
| Give a `TypeRule` one `cast` that calls `fail` to fail and returns `null` without `fail` for a valid null; keep one per rule list. | The validator casts before the other rules that are not implicit and hands them the cast value, so two casts in a list are ambiguous and are rejected with `VALIDATION_TYPE_RULE_DUPLICATE`. | [Validation](../validation.md) |
| Keep the map a `DataAwareRule` gets as given, and build one rule for each validator. | The validator shares one read-only view with every data-aware rule, so a copy is waste and a shared rule holds the wrong view. | [Validation](../validation.md) |
| Forward `implicit()`, `allowsNull()`, `stopsOnFailure()` and `validateMissing` in a rule that wraps another rule. | The validator calls the rule it is given, so a wrapper that drops one loses it; without `validateMissing` a missing field reaches the wrapped rule as `null`. | [Validation](../validation.md#handle-a-throwing-rule) |
| Read other input fields with `FieldAwareRule`, unless the rule needs a cast value or the whole map. A wrapper of one implements it too and passes the view on. | The rule stores nothing, so it may be shared, and it tells a present `null` from a missing field. | [Validation](../validation.md) |
| Encode field paths and bag keys before you log them. | They are not sanitized and may hold user text. | [Validation](../validation.md) |
| Fail closed in an `UncompromisedVerifier`: throw `new DiwanContractsValidationVerifierUnavailableException()` when you get no answer. | Returning `true` would accept a value that was never checked. | [Validation](../validation.md) |

## Never

| Rule | Why | Read |
|---|---|---|
| Modify a map you got from `toMap()`. | It may be a read-only view of the object's state, or the object's own map. | [Arrayable](../arrayable.md) |
| Return `null` from `toMap()`. | The contract says the result is never `null`. | [Arrayable](../arrayable.md) |
| Implement `Arrayable` on a list-shaped type. | A `java.util.List` is already plain list data. | [Arrayable](../arrayable.md) |
| Call or expect `toArray()` or `toList()` on an `Arrayable`. | The contract has only `toMap()`. "Array" in the name means plain data, not a Java array. | [Arrayable](../arrayable.md) |
| Put row values or user data in an error's context. | Context is read by logs and callers, so it must hold no personal data. | [Errors](../errors.md) |
| Put a configuration value in an error's message, context or cause. | A configuration value can be a secret. | [Config](../config.md) |
| Split a list value on commas. | Each indexed child is one element, so `a,b` is one element. | [Config](../config.md) |
| Rely on a form that is rejected today staying rejected. | The accepted forms of a typed read may grow, never shrink. | [Config](../config.md) |
| Change or remove a shipped error code except on purpose, as a BREAKING change. Never reuse a removed code. | Callers depend on the code staying the same. Add a new code instead. | [Errors](../errors.md) |
| Return or log `originalMessage()`. | It can hold row values or personal data. Use it for local debugging only. | [Errors](../errors.md) |
| Put the input value in a rule's failure message. | The message is used as given and reaches logs and screens. | [Validation](../validation.md) |
| Throw for a wrong-typed value in a rule. | A wrong type is a rule failure. Report it through `fail`. | [Validation](../validation.md) |
| Call `sometimes`, `after` or `stopOnFirstFailure` after the first result call. | It throws `VALIDATION_ALREADY_RUN`. | [Validation](../validation.md) |
| Call a result method from inside a rule. | It throws `VALIDATION_RUN_IN_PROGRESS`. | [Validation](../validation.md) |
| Copy the data map in a `DataAwareRule`, or share a data-aware or cast-aware rule instance between validators. | The map is one read-only view for every rule, and a shared rule holds the view of the last validator. | [Validation](../validation.md) |
| Log or serialize `errors()`, or deserialize untrusted data into a `DiwanContractsValidationFailedException`. | `input()` always returns the raw value, and the errors are empty after deserialization. | [Validation](../validation.md) |
| Rely on `errors()` of a deserialized `DiwanContractsValidationFailedException`. | The errors are transient, so the list is empty after deserialization. | [Validation](../validation.md) |
| Keep an `InputValues` after its call, or call a field-aware rule without the view. | The view is valid for one call only, and the calls without it throw `UnsupportedOperationException`. | [Validation](../validation.md) |

See also [Getting started](../getting-started.md) for the module name and the requirements.
