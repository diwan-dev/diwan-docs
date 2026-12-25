# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Declare each input as a typed constant, add it with `input` and read it with `run.get`. | The type of the value is checked by the compiler. There is no signature text and there are no annotations. | [Input](../guides/input.md) |
| Return the exit status from the body, 0 for success, and keep the state of a run in local variables. | One command serves many runs, also at the same time. A status outside 0 to 255 counts as 1. | [Commands](../guides/commands.md#the-body-and-the-exit-status) |
| Write results to `run.output()` and warnings and errors to `run.errors()`. | The caller of the command chooses the writers, and quiet drops only the results. | [Output](../guides/output.md) |
| Hand the commands to the builder as objects or as a list. | There are no annotations and no class scan. | [Running commands](../guides/running.md) |
| Call `terminate` in a `finally` block after `handle`. | The end steps belong to the entry code and must run also when an `Error` passes. | [Running commands](../guides/running.md) |
| Make every example a line that works. | `console:check` reads each one with the inputs of its command. | [Built-in commands](../guides/built-in-commands.md) |
| Run `console:check` in the tests or in the build pipeline. | It finds contested names and examples that do not work before a user does. | [Built-in commands](../guides/built-in-commands.md) |
| Make something that is required an argument. | There is no required option. | [Input](../guides/input.md#options) |
| Keep the object that `shortName` and `description` return. | Each returns a new object; the one you called it on does not change. | [Input](../guides/input.md#options) |
| Name commands `group:action`, with one colon at most. | A second colon is refused. A groupId in front is a tip for packages that others install, not a rule. | [Commands](../guides/commands.md#names) |
| Treat an empty list as "nothing was typed". | It never means "all". | [Input](../guides/input.md#read-the-values) |
| Write a value that starts with a dash with the equals form, `--limit=-5`. | A word that starts with a dash is read as an option. | [Input](../guides/input.md#how-typed-words-are-read) |
| Catch the exception classes, not the message text. | The class is stable; the text can change. | [Errors](../errors.md) |

## Never

| Rule | Why | Read |
|---|---|---|
| Keep the state of a run in a field or a captured variable. | Another run would see it. | [Commands](../guides/commands.md#one-command-many-runs) |
| Write to `System.out` or `System.err` from a command, or close a writer. | The text would miss the writer that the caller reads. | [Output](../guides/output.md) |
| Put typed input or a secret into the message of `run.fail`. | The message is used as written and is not checked. | [Errors](../errors.md#what-a-message-never-shows) |
| Give `run.call` or `run.callSilently` a name that was typed. | An unknown name is written in the error, so the name is a fixed text. | [Output](../guides/output.md#call-another-command) |
| Start a command name or an alias with `console:`. | Those names are kept for the library, and `build()` refuses them. | [Commands](../guides/commands.md#names) |
| Use a mutable object or a secret as a default. | A default is shared by every run, and help will show it. | [Input](../guides/input.md#read-the-values) |
| Declare a reserved option name. | Those names are kept for the library; declaring one is a definition error. | [Input](../guides/input.md#reserved-names) |
