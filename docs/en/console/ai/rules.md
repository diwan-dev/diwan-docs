# Rules

These are the rules in `ai/AGENTS.md`, each with its reason and the page that explains it.

## Always

| Rule | Why | Read |
|---|---|---|
| Declare each input as a typed constant, add it with `input` and read it with `run.get`. | The type of the value is checked by the compiler. There is no signature text and there are no annotations. | [Input](../guides/input.md) |
| Return the exit status from the body, 0 for success, and keep the state of a run in local variables. | One command serves many runs, also at the same time. A status outside 0 to 255 counts as 1. | [Commands](../guides/commands.md#the-body-and-the-exit-status) |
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
| Put typed input or a secret into the message of `run.fail`. | The message is used as written and is not checked. | [Errors](../errors.md#what-a-message-never-shows) |
| Use a mutable object or a secret as a default. | A default is shared by every run, and help will show it. | [Input](../guides/input.md#read-the-values) |
| Declare a reserved option name. | Those names are kept for the library; declaring one is a definition error. | [Input](../guides/input.md#reserved-names) |
