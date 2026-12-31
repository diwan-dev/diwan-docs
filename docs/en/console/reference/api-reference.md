# API reference

The Javadoc of `diwan-console`, version 0.1.0, is on javadoc.io:
[`diwan-console`](https://javadoc.io/doc/org.aristonis/diwan-console/0.1.0).

The group is `org.aristonis`, and the module is `org.aristonis.diwan.console`.

| Package | Contents |
|---|---|
| `org.aristonis.diwan.console` | `ConsoleMain`, `CommandKernel`, `CommandKernel.Builder`, `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `Registration`, `Prompt`, `StyledOutput`, `Verbosity`, `StartStep`, `EndStep`, `AroundStep`, `DiwanConsoleException`, `DiwanConsoleErrorCode` |
| `org.aristonis.diwan.console.input` | `Input`, `Argument`, `Option`, `ValueType` with `ValueType.Reader`, `Values` |
| `org.aristonis.diwan.console.terminal` | `Terminal`, `Reply`, `ScriptedTerminal` |
| `org.aristonis.diwan.console.config` | `ConsoleConfigFile` |
| `org.aristonis.diwan.console.exception` | `DiwanConsoleWrongInputException`, `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, `DiwanConsoleUnknownCommandException`, `DiwanConsoleContestedCommandException`, `DiwanConsoleCallTooDeepException`, `DiwanConsoleReentrantBootstrapException`, `DiwanConsoleNoAnswerException`, `DiwanConsoleConfigException`, `DiwanConsoleHookMisuseException`, `WrongInputReason`, `BadDefinitionReason`, `UnknownCommandReason`, `NoAnswerReason` |

Classes in packages named `internal` are not part of the public API.

## Where each topic is documented

- Commands: [Commands](../guides/commands.md)
- Arguments, options and value types: [Input](../guides/input.md)
- Running commands, the kernel and its builder, start and end steps, hooks around each command: [Running commands](../guides/running.md)
- Writers, levels and calls: [Output and calls](../guides/output.md)
- `ConsoleMain`: [Entry point](../guides/entry-point.md)
- Colour, tables and terminals: [Terminal](../guides/terminal.md)
- Questions and testing them: [Questions](../guides/questions.md)
- Ctrl+C and `requestStop`: [Stopping](../guides/stopping.md)
- The settings: [Configuration keys](configuration.md)
- `list`, `help`, `version` and `console:check`: [Built-in commands](../guides/built-in-commands.md)
- Failures: [Errors](../errors.md) and [Error codes](error-codes.md)
