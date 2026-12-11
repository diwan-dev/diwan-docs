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
| Call `ConfigKeys.requireKey` or `ConfigKeys.requirePrefix` first inside `get` and `keys` of a `ConfigSource`. | A bad key is then one error everywhere. | [Config](../config.md) |
| Read config through the named getters. From Kotlin call `getInt`, never `get(key, Int::class.java)`. | The named getters give one typed read with one error shape. | [Config](../config.md) |
| Override `getStringList` in a source that can change. | One call then reads one snapshot. | [Config](../config.md) |
| Classify a config failure by `errorCode()` and `kind()`, never by its message. | The code and kind are stable; the message text can change. | [Config](../config.md) |
| Read an exact decimal (money, rates) with `getString` and convert it yourself. | `getDouble` is approximate. | [Config](../config.md) |
| Treat a stored `null` as empty, the same as a missing key. | A source has one way to say a value is absent. | [Config](../config.md) |
| Run `ConfigSourceContract.verifyAll()` against every `ConfigSource` you write, and `ConfigRepositoryContract.verifyAll()` against every `ConfigRepository`. Take both from `org.aristonis:diwan-contracts-testing`. | The test kit checks the behavior every source and repository must share. | [Config](../config.md) |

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
| Change or reuse a shipped error code. | Callers depend on the code staying the same. Add a new code instead. | [Errors](../errors.md) |
| Return or log `originalMessage()`. | It can hold row values or personal data. Use it for local debugging only. | [Errors](../errors.md) |

See also [Getting started](../getting-started.md) for the module name and the requirements.
