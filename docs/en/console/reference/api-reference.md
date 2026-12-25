# API reference

The Javadoc of `diwan-console`, version 0.1.0, is on javadoc.io:
[`diwan-console`](https://javadoc.io/doc/org.aristonis/diwan-console/0.1.0).

The group is `org.aristonis`, and the module is `org.aristonis.diwan.console`.

| Package | Contents |
|---|---|
| `org.aristonis.diwan.console` | `CommandKernel`, `CommandKernel.Builder`, `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `Verbosity`, `StartStep`, `EndStep`, `DiwanConsoleException`, `DiwanConsoleErrorCode` |
| `org.aristonis.diwan.console.input` | `Input`, `Argument`, `Option`, `ValueType` with `ValueType.Reader`, `Values` |
| `org.aristonis.diwan.console.exception` | `DiwanConsoleWrongInputException`, `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, `DiwanConsoleUnknownCommandException`, `DiwanConsoleContestedCommandException`, `DiwanConsoleCallTooDeepException`, `DiwanConsoleReentrantBootstrapException`, `WrongInputReason`, `BadDefinitionReason`, `UnknownCommandReason` |

Classes in packages named `internal` are not part of the public API.

## Where each topic is documented

- Commands: [Commands](../guides/commands.md)
- Arguments, options and value types: [Input](../guides/input.md)
- Running commands, the kernel and its builder, start and end steps: [Running commands](../guides/running.md)
- Writers, levels and calls: [Output and calls](../guides/output.md)
- `list`, `help`, `version` and `console:check`: [Built-in commands](../guides/built-in-commands.md)
- Failures: [Errors](../errors.md) and [Error codes](error-codes.md)
