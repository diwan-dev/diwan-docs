# Diwan Contracts

Diwan Contracts is a set of shared Java interfaces. The Diwan libraries implement these interfaces
and accept them as input, so one library can convert or read another library's objects without
knowing their classes. It has no runtime dependency.

**In progress:** Diwan Contracts is not published yet. This page grows with the package.

## Contracts

Version 0.1.0 has one contract:

| Contract | Package | What it is |
|---|---|---|
| [`Arrayable<K, V>`](arrayable.md) | `org.aristonis.diwan.contracts.support` | An object that turns itself into a `Map` of plain key and value data. |

A contract is added when a Diwan library needs it, so the package stays small.

## Next steps

- [Getting started](getting-started.md): install the package and add the module.
- [Arrayable](arrayable.md): implement the contract and read objects that implement it.
- [AI agents](ai/index.md): rules and skills so a coding agent writes correct Diwan Contracts code.

## Source

[github.com/diwan-dev/diwan-contracts](https://github.com/diwan-dev/diwan-contracts)
