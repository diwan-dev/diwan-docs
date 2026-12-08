# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Treat every `EnumerableList` as read-only. Copy to a new list to change data. | Every change method throws `UnsupportedOperationException`. | [Lists](../lists.md#read-it) |
| Expect `toList`, `toSet`, `toMap` and `groupBy` to return unmodifiable copies. | They are new copies, not live views, so a later change to the source does not show in them. | [Lists](../lists.md#read-it) |
| Use `findFirst`, `findLast` and `lastWhere` when no match is a normal result; use `firstOrFail` or `sole` when it is an error. | The first group returns an empty `Optional`; the second throws. | [Lists](../lists.md#find-items) |
| Catch `ItemNotFoundException` and `MultipleItemsFoundException`. | Both are unchecked, so the compiler does not remind you. `getCount()` says how many items `sole` found. | [Lists](../lists.md#errors) |
| Pass a non-null test or function. | A `null` one throws `NullPointerException`. | [Lists](../lists.md#find-items) |
| In Kotlin, use `firstOrFail`, `sole`, `findFirst` and `lastWhere`. | Kotlin's `first()`, `last()` and `single()` are standard library functions: on an empty list they throw `NoSuchElementException`, not the library exceptions. | [Lists](../lists.md#from-kotlin) |
| Declare `RandomAccess` on an `AbstractEnumerableList` subclass only when `get` runs in constant time. | Code that sees `RandomAccess` reads the list by index in loops. | [Custom lists](../custom-lists.md#abstractenumerablelist) |
| Import only from `org.aristonis.diwan.collection`. | It is the only package the module exports to your code. | [Getting started](../getting-started.md#modules) |

## Never

| Rule | Why | Read |
|---|---|---|
| Import from `org.aristonis.diwan.collection.internal`. | It is not public API. The module exports it only to the Diwan database modules, and it can change in any release. | [Getting started](../getting-started.md#modules) |
| Cast an `EnumerableList` to a writable list, or wrap it to write through. | It does not accept writes. | [Lists](../lists.md#read-it) |
| Override a change method in an `AbstractEnumerableList` subclass. | They are `final`, so a subclass cannot make the list writable. | [Custom lists](../custom-lists.md#abstractenumerablelist) |
| Rely on a `null` item coming back inside an `Optional`. | An `Optional` cannot hold `null`, so the result is empty. `firstOrFail` and `sole` return the item as `null`. | [Lists](../lists.md#find-items) |
| Put secrets or personal data in an issue or a report. | Issues are public. | [Report an issue](report-issue.md) |
