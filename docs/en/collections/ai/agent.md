# Agent rules file

Your project's coding agent reads one rules file at the start of a session: `AGENTS.md` for most agents, `CLAUDE.md` for Claude Code. Add the block below to it. It is a copy of `ai/AGENTS.md` from the code repository, so take the newest copy from there when you upgrade Diwan Collections.

## Include it

Paste the block into the file, under its own heading. Or keep a copy of `ai/AGENTS.md` in your repository and reference it from your file. Claude Code reads another file when your `CLAUDE.md` contains an `@ai/AGENTS.md` line.

## The block

````markdown
# Diwan Collections rules

Diwan Collections (`org.aristonis:diwan-collections`) gives Java read-only sequences and lists that
turn into plain JDK collections: `Enumerable<T>`, `EnumerableList<T>` and
`AbstractEnumerableList<T>`, with two exceptions, `ItemNotFoundException` and
`MultipleItemsFoundException`. It runs on Java 17 or later and on Android 9 (API 28) or later, has
no runtime dependencies, and works from Kotlin. All public types are in the package
`org.aristonis.diwan.collection`.

## Entry points

Start from `EnumerableList`. It is a `java.util.List` and an `Enumerable` at once, and it is
read-only.

```java
EnumerableList<String> copy = EnumerableList.of(someList);       // read-only copy of any List
EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
EnumerableList<Integer> tens = EnumerableList.times(3, i -> i * 10);   // i counts from 1
EnumerableList<Integer> down = EnumerableList.range(3, 1);             // [3, 2, 1]
String grace = names.sole(n -> n.startsWith("G"));
```

`Enumerable<T>` is the smaller contract: implement `iterator()` and you get `stream`, `toList`,
`toSet`, `toMap`, `groupBy`, `count`, `isEmpty` and `findFirst`. For your own list, extend
`AbstractEnumerableList<T>` and supply `get(int)` and `size()`.

## Rules

Always:

- Treat every `EnumerableList` as read-only. `add`, `remove`, `set`, `sort`, `clear` and the other
  change methods throw `UnsupportedOperationException`. Copy to a new list to change data.
- Expect `toList`, `toSet`, `toMap` and `groupBy` to return unmodifiable copies, not live views.
- Use `findFirst`, `findLast` and `lastWhere` when "no match" is a normal result (they return an
  `Optional`). Use `firstOrFail` or `sole` when "no match" is an error.
- Catch `ItemNotFoundException` (nothing found) and `MultipleItemsFoundException` (`sole` found more
  than one; `getCount()` gives how many). Both are unchecked and in the public package.
- Pass a non-null predicate or function. A null one throws `NullPointerException`.
- In Kotlin, use the library names `firstOrFail`, `sole`, `findFirst` and `lastWhere`. Kotlin's
  `first()`, `last()` and `single()` are stdlib extensions: on an empty list they throw
  `NoSuchElementException`, not the library exceptions.
- Declare `RandomAccess` on an `AbstractEnumerableList` subclass only when `get` runs in constant
  time.
- Import only from `org.aristonis.diwan.collection`.

Never:

- Import from `org.aristonis.diwan.collection.internal`. It is not public API: the module exports it
  only to the Diwan database modules, and it can change in any release.
- Cast an `EnumerableList` to a writable list, or wrap it to write through. It will not accept
  writes.
- Override a change method in an `AbstractEnumerableList` subclass. They are `final`.
- Rely on a `null` element being returned as an `Optional` value: `Optional` results are empty for a
  null element, while `firstOrFail` and `sole` return it as `null`.
- Put secrets or personal data in an issue or a report.

## Docs

- Guides: https://github.com/diwan-dev/diwan-docs, pages under `docs/en/collections/`.
- Source and issues: https://github.com/diwan-dev/diwan-collections (public).
- Security problems: privately, as `SECURITY.md` in the repository says. Never a public issue.
- Skills: the `skills/` folder next to this file.
````

## Keep it short

The block is the rules only. Task steps live in the [skills](skills.md), which load when needed. Do not paste the guides into the rules file.

Each rule has a reason and a guide page on [Rules](rules.md).
