# Agent rules file

Your project's coding agent reads one rules file at the start of a session: `AGENTS.md` for most agents, `CLAUDE.md` for Claude Code. Add the block below to it. It is a copy of `ai/AGENTS.md` from the code repository, so take the newest copy from there when you upgrade Diwan Contracts.

## Include it

Paste the block into the file, under its own heading. Or keep a copy of `ai/AGENTS.md` in your repository and reference it from your file. Claude Code reads another file when your `CLAUDE.md` contains an `@ai/AGENTS.md` line.

## The block

````markdown
# Diwan Contracts rules

Diwan Contracts (`org.aristonis:diwan-contracts`) is a set of shared Java interfaces that the Diwan
libraries implement and accept. It has no runtime dependency. It runs on Java 17 or later and on
Android 9 (API 28) or later. Version 0.1.0 has one contract, `Arrayable<K, V>`. Version 0.2.0 adds
the error package.

## Entry point

`org.aristonis.diwan.contracts.support.Arrayable<K, V>` has one method, `Map<K, V> toMap()`. A
class implements it to give its data as keys and values. Code that accepts an `Arrayable` calls
`toMap()` and converts nested values itself. On the module path, add
`requires org.aristonis.diwan.contracts;` to `module-info.java`.

## Rules

Always:

- Return a non-null map from `toMap()`. An object with no data returns an empty map.
- Keep every key non-null. Values may be `null`.
- Document whether the returned map is a fresh copy or a read-only view of the object's state.
- Return a nested `Arrayable` value as it is. The caller converts it.
- Build the map with a `LinkedHashMap` (wrapped read-only if needed) when a value can be `null`.
  `Map.of` and `Map.copyOf` reject `null` values.

Never:

- Modify a map you got from `toMap()`.
- Return `null` from `toMap()`.
- Implement `Arrayable` on a list-shaped type. A `java.util.List` is already plain list data.
- Call or expect `toArray()` or `toList()` on an `Arrayable`. The contract has only `toMap()`;
  "Array" in the name means plain data, not a Java array.

## Docs

- Guides: `docs/en/contracts/` in https://github.com/diwan-dev/diwan-docs (getting started and
  `arrayable.md`).
- Source and issues: https://github.com/diwan-dev/diwan-contracts (public).
- Skills: the `skills/` folder next to this file.
````

## Keep it short

The block is the rules only. Task steps live in the [skills](skills.md), which load when needed. Do not paste the guides into the rules file.

Each rule has a reason and a guide page on [Rules](rules.md).
