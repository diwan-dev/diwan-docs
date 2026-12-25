# API reference

The Javadoc of `diwan-console`, version 0.1.0, is on javadoc.io:
[`diwan-console`](https://javadoc.io/doc/org.aristonis/diwan-console/0.1.0).

The group is `org.aristonis`, and the module is `org.aristonis.diwan.console`.

| Package | Contents |
|---|---|
| `org.aristonis.diwan.console` | `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `DiwanConsoleException`, `DiwanConsoleErrorCode` |
| `org.aristonis.diwan.console.input` | `Input`, `Argument`, `Option`, `ValueType` with `ValueType.Reader`, `Values` |
| `org.aristonis.diwan.console.exception` | `DiwanConsoleWrongInputException`, `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, `WrongInputReason`, `BadDefinitionReason` |

Classes in packages named `internal` are not part of the public API.

## Where each topic is documented

- Commands: [Commands](../guides/commands.md)
- Arguments, options and value types: [Input](../guides/input.md)
- Failures: [Errors](../errors.md) and [Error codes](error-codes.md)
