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

## Never

| Rule | Why | Read |
|---|---|---|
| Modify a map you got from `toMap()`. | It may be a read-only view of the object's state, or the object's own map. | [Arrayable](../arrayable.md) |
| Return `null` from `toMap()`. | The contract says the result is never `null`. | [Arrayable](../arrayable.md) |
| Implement `Arrayable` on a list-shaped type. | A `java.util.List` is already plain list data. | [Arrayable](../arrayable.md) |
| Call or expect `toArray()` or `toList()` on an `Arrayable`. | The contract has only `toMap()`. "Array" in the name means plain data, not a Java array. | [Arrayable](../arrayable.md) |

See also [Getting started](../getting-started.md) for the module name and the requirements.
