# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Declare each input as a typed constant, add it with `input` and read it with `run.get`. | The type of the value is checked by the compiler. There is no signature text and there are no annotations. | [Input](../guides/input.md) |
| Return the exit status from the body, 0 for success, and keep the state of a run in local variables. | One command serves many runs, also at the same time. A status outside 0 to 255 counts as 1. | [Commands](../guides/commands.md#the-body-and-the-exit-status) |
| Write data to `run.output()`, and warnings and errors for people to `run.errors()` or with `run.styled()`. | Another program reads the output, the caller chooses the writers, and quiet drops only the output. | [Output](../guides/output.md), [Terminal](../guides/terminal.md) |
| Give a question a default, or take the value from an argument or option, for scripts and pipelines. | There, and with `-n`, nobody answers. | [Questions](../guides/questions.md) |
| Clear the `char[]` of a secret after use. | The secret does not stay in memory longer than needed. | [Questions](../guides/questions.md) |
| Hand the commands to the builder as objects or as a list. | There are no annotations and no class scan. | [Running commands](../guides/running.md) |
| Open what every command needs in an `aroundCommand` hook, not in each command; call the command at most once and catch only the failures you report. | One hook holds it for the outermost command of a run, and a failure the hook catches is reported by nobody. | [Running commands](../guides/running.md#around-command) |
| Call `ConsoleMain.exit` in `main`; code with its own entry calls `terminate` in a `finally` block after `handle`. | The end steps run and the process exits with the status. | [Entry point](../guides/entry-point.md) |
| Watch for a stop in a long-running command. | Ctrl+C then waits for the command to end by itself. | [Stopping](../guides/stopping.md) |
| In a command that handles many jobs, register an `onStop` cleanup for each job, check `isStopRequested` after `onStop`, and call `remove()` when the job is done. | A cleanup stays registered until it is removed or the run ends. | [Stopping](../guides/stopping.md#on-stop) |
| Test questions with `Terminal.scripted`. | The test gives the answers and reads the text, with no person. | [Questions](../guides/questions.md) |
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
| Call `System.exit` in a command. | An exit runs no cleanup. | [Stopping](../guides/stopping.md) |
| Ask, call a command or wait for it from an `onStop` cleanup. | A cleanup can run on another thread while the command still works. | [Stopping](../guides/stopping.md) |
| Repeat a key, environment name or default of `ConsoleConfigFile` in application code. | The two copies drift apart. | [Configuration](../reference/configuration.md) |
| Put typed input or a secret into the message of `run.fail`. | The message is used as written and is not checked. | [Errors](../errors.md#what-a-message-never-shows) |
| Give `run.call` or `run.callSilently` a name that was typed. | An unknown name is written in the error, so the name is a fixed text. | [Output](../guides/output.md#call-another-command) |
| Start a command name or an alias with `console:`. | Those names are kept for the library, and `build()` refuses them. | [Commands](../guides/commands.md#names) |
| Use a mutable object or a secret as a default. | A default is shared by every run, and help will show it. | [Input](../guides/input.md#read-the-values) |
| Declare a reserved option name. | Those names are kept for the library; declaring one is a definition error. | [Input](../guides/input.md#reserved-names) |
