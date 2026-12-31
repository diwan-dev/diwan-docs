# Diwan Contracts

Diwan Contracts is a set of shared Java interfaces. The Diwan libraries implement these interfaces
and accept them as input, so one library can convert or read another library's objects without
knowing their classes. It has no runtime dependency.

## Contracts

The package holds the shared interfaces and the shared error-code base:

| Contract | Package | What it is |
|---|---|---|
| [`Arrayable<K, V>`](arrayable.md) | `org.aristonis.diwan.contracts.support` | An object that turns itself into a `Map` of plain key and value data. |
| [Error base](errors.md): `DiwanException`, `ErrorCode`, `ErrorKind`, `DiwanCoreErrorCode` | `org.aristonis.diwan.contracts.error` | The base of every Diwan package error: a stable code, a kind and a context map. |
| [Config](config.md): `ConfigSource`, `ConfigRepository`, `ConfigValues` | `org.aristonis.diwan.contracts.config` | A read-only source of configuration values by dot-separated key, and a writable repository over it. |
| [Validation](validation.md): `ValidationRule`, `Failures`, `Validator`, `Factory`, `ValidationErrors`, `DiwanContractsValidationException` | `org.aristonis.diwan.contracts.validation` | Rules that check input data, a validator that runs them once, and the errors it reports by field. |
| [Message bag](message-bag.md): `MessageBag`, `MessageProvider` | `org.aristonis.diwan.contracts.support` | An ordered bag of text messages grouped under keys, with a test kit for your own bag. |
| [JSON](json.md): `Jsonable`, `JsonEncoder`, `DiwanContractsJsonEncodingException` | `org.aristonis.diwan.contracts.support` | An object that writes itself as JSON text, an encoder that writes a value as JSON text, and the error an encoder raises. Test kits check your own encoder and your own `Jsonable` classes. |
| [Console](console.md): `ConsoleKernel` | `org.aristonis.diwan.contracts.console` | The entry that runs named commands for one application, from code or from the command line. |

A contract is added when a Diwan library needs it, so the package stays small.

## Next steps

- [Getting started](getting-started.md): install the package and add the module.
- [Arrayable](arrayable.md): implement the contract and read objects that implement it.
- [Errors](errors.md): catch Diwan errors and define error codes for a package.
- [Config](config.md): read configuration values and implement a configuration source.
- [Validation](validation.md): write a rule, run a validator and read its errors.
- [Message bag](message-bag.md): collect messages under keys and test your own bag.
- [JSON](json.md): write objects as JSON text, write your own encoder and test it.
- [Console](console.md): run named commands from code or the command line, and implement the kernel once for your application.
- [Error codes](reference/error-codes.md): every code Diwan Contracts ships.
- [AI agents](ai/index.md): rules and skills so a coding agent writes correct Diwan Contracts code.

## Source

[github.com/diwan-dev/diwan-contracts](https://github.com/diwan-dev/diwan-contracts)
