# Error codes

This page lists every code Diwan Console ships. A shipped code changes or is removed only on
purpose, as a BREAKING change; a removed code is never reused. The codes are listed in the order
they were added. For how to catch and read them, see [Errors](../errors.md). The classes are in
`org.aristonis.diwan.console.exception`.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.console.WRONG_INPUT` | `USAGE` | `command`, `inputs`, `reason`, `position`, `causeType` | Thrown as `DiwanConsoleWrongInputException`. The words given to a command do not fit its inputs. `command` holds the command name, `inputs` a list of declared input names that may be empty, `reason` a `WrongInputReason`, `position` the place of the word among those after the command name, counted from 1, or 0 when an input is missing, and `causeType` the class name of the failure of a value type, or the empty text. | Give the words that the reason asks for. When `causeType` is set, check the value type. |
| `diwan.console.BAD_DEFINITION` | `USAGE` | `name`, `reason` | Thrown as `DiwanConsoleBadDefinitionException`. A command, an input or a kernel is defined wrongly. `name` holds the name at fault, the name of the enum for a choice with unusable constants, the command name for the choices of a question, or the empty text when no name is at fault, such as a choice without a constant; `reason` holds a `BadDefinitionReason`. | Fix the definition in the code. |
| `diwan.console.COMMAND_FAILED` | `DATA` | `command` | Thrown as `DiwanConsoleCommandFailedException`. A command stopped itself with `run.fail`. `command` holds the command name; the message is the text the command gave. | Handle it as a normal case. |
| `diwan.console.UNKNOWN_COMMAND` | `USAGE` | `command`, `reason` | Thrown as `DiwanConsoleUnknownCommandException`. No command has the asked name, or `list` is asked for a block that holds no command. `command` holds the asked name, or the empty text when it has not the form of a command name or was a word given to `help` or `list`; `reason` holds an `UnknownCommandReason`. | Check the name; `list` shows the commands. |
| `diwan.console.CONTESTED_COMMAND` | `USAGE` | `command`, `claimants` | Thrown as `DiwanConsoleContestedCommandException`. Two different commands claim the asked name, so neither runs under it. `command` holds that name, or the empty text when it was a word given to `help`. `claimants` lists the main names of the commands that claim it, and is empty when `command` is. The message reads like `more than one command claims the name db:seed: db:seed, data:load; run console:check for details`, or `more than one command claims that name` when the name is not written; without the built-in commands it does not name `console:check`. | Rename one of the commands. `console:check` shows both. |
| `diwan.console.CALL_TOO_DEEP` | `USAGE` | `command`, `limit` | Thrown as `DiwanConsoleCallTooDeepException`. A command call is nested deeper than the limit. `command` holds the name of the refused command, `limit` the number of levels allowed, which is 16 unless [configured](configuration.md). | Break the chain of calls, most often a command that calls itself. |
| `diwan.console.REENTRANT_BOOTSTRAP` | `USAGE` | none | Thrown as `DiwanConsoleReentrantBootstrapException`. A start step calls the kernel that is running it. | Remove the call from the start step. |
| `diwan.console.NO_ANSWER` | `USAGE` | `command`, `reason` | Thrown as `DiwanConsoleNoAnswerException`. A command needs an answer to a question and gets none. `command` holds the command name, `reason` a `NoAnswerReason`. | See [the reasons](#reasons-of-no-answer). |
| `diwan.console.INVALID_CONFIG` | `CONFIG` | `key` | Thrown as `DiwanConsoleConfigException`. A setting is out of range, or a config file has another top key than `console`. `key` holds the full config key, such as `console.stop_timeout`, or `console`. The message reads `config [<key>] is out of range, or the config file has another top key`. | Fix the [setting](configuration.md) or the key of the file. |
| `diwan.console.HOOK_MISUSE` | `USAGE` | `command` | Thrown as `DiwanConsoleHookMisuseException`. A [hook around a command](../guides/running.md#around-command) calls it a second time, on another thread, with another run or after the hook returned. The command does not run for that call. `command` holds the main name of the command; there is no cause. | Call `command.run(run)` at most once, on the thread of the hook, with its run, before the hook returns. |

## Reasons of wrong input

`inputs()`, `reason()`, `position()`, `causeType()` and `command()` read the context of
`DiwanConsoleWrongInputException`. When several required arguments are missing, `inputs` names them
all. More reasons can be added, so a `switch` over `WrongInputReason` needs a default branch.

| Reason | What happened | What to do |
|---|---|---|
| `UNKNOWN_OPTION` | A word has the form of an option that the command does not declare. | Check the option name. To give a word that starts with a dash as an argument, type `--` after the options, then the word. |
| `TOO_MANY_ARGUMENTS` | There are more arguments than the command takes. | Remove the extra words. |
| `MISSING` | A required argument is not given. | Give it. |
| `REPEATED` | An option or a flag that takes one value is given more than once. | Type it once. |
| `VALUE_NOT_EXPECTED` | A value is joined to a flag. | Type the flag alone. |
| `VALUE_MISSING` | An option that needs a value has none. | Add the value. |
| `VALUE_NEEDS_EQUALS` | A value that starts with a dash is not joined to its option. | Type `--name=VALUE`. |
| `JOINED_SHORT_OPTIONS` | Short options, or a short option and its value, are joined in one word. | Give each one as its own word. To give the word as an argument, type `--` after the options, then the word. |
| `BAD_VALUE` | The value type of an input does not accept the value. The message says what is expected. | Give a value of that type. |
| `LOST_CHARACTER` | A word holds the replacement character U+FFFD. | Check the character encoding of what sends the words. |

## Reasons of a bad definition

`name()` and `reason()` read the context of `DiwanConsoleBadDefinitionException`. More reasons can
be added, so a `switch` over `BadDefinitionReason` needs a default branch.

| Reason | What happened |
|---|---|
| `BAD_NAME` | A name does not have the allowed form. |
| `BAD_SHORT_NAME` | The short name of an option does not have the allowed form. |
| `DUPLICATE_INPUT` | Two inputs of one command have the same name. |
| `DUPLICATE_SHORT_NAME` | Two options of one command have the same short name. |
| `DUPLICATE_ALIAS` | An alias repeats a name of the command. |
| `LIST_NOT_LAST` | An argument follows a list argument. |
| `REQUIRED_AFTER_OPTIONAL` | A required argument follows one that can be left out. |
| `NULL_DEFAULT` | A default value is `null`. |
| `BAD_CHOICE` | The constants of a choice do not give a usable set of words. |
| `RESERVED_NAME` | An option uses a name that is kept for the library, or a command name or alias starts with `console:`. |
| `RESERVED_SHORT_NAME` | The short name of an option is kept for the library. |
| `UNKNOWN_INPUT` | `run.get` asks for an input that the command does not declare. |
| `UNKNOWN_DEFAULT_COMMAND` | The default command of a kernel is not a name of any command. |
| `MISSING_DEFAULT_COMMAND` | A kernel without the built-in commands is given no default command. `name` is empty. |
| `DEFAULT_NOT_OFFERED` | The default of a choice input is not one of the offered constants, or the default of a question is not one of its choices. |
| `BAD_CHOICE_LIST` | A question has no choice, or a label is blank, has several lines or is used twice, or holds a comma in `chooseMany`. |
| `QUESTION_NOT_ALLOWED` | `askWhenMissing` is called on an argument that is not required. |

## Reasons of an unknown command

`command()` and `reason()` read the context of `DiwanConsoleUnknownCommandException`. More reasons
can be added, so a `switch` over `UnknownCommandReason` needs a default branch.

| Reason | What happened | Message after the code |
|---|---|---|
| `NO_SUCH_COMMAND` | No command has the name. | `unknown command users:purge`, or `unknown command` when the name is not written. |
| `FLAG_BEFORE_COMMAND` | A word that starts with a dash stands where the command name belongs. | `unknown command; flags stand after the command name` |
| `NO_SUCH_GROUP` | The list has no group of commands with the name. | `no command group with that name` |

## Reasons of no answer { #reasons-of-no-answer }

`command()` and `reason()` read the context of `DiwanConsoleNoAnswerException`. More reasons can be
added, so a `switch` over `NoAnswerReason` needs a default branch.

| Reason | What happened | Message after the code | What to do |
|---|---|---|---|
| `NOBODY` | Nobody can answer the run. | `command <name> needs an answer, but nobody can answer` | Run it at a terminal without `-n` and `-q`, give the value as a word, or give the question a default. |
| `END_OF_INPUT` | The input has no more lines. | `command <name> needs an answer, but the input has ended` | Give the answer, or a default. |
| `INTERRUPTED` | The question was interrupted, or a stop was requested. | `the question of command <name> was interrupted` | Nothing: the run is stopping. |
| `TRIES_USED` | Every allowed try got an answer that is not valid. | `command <name> got no valid answer in the allowed tries` | Give a valid answer. |

## Codes from other Diwan packages

| Code | Kind | Context keys | Meaning |
|---|---|---|---|
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | A command or a start step threw an exception without a Diwan code, and `call`, `run.call`, `bootstrap` or `commandNames` passes it to you, or the `onFailure` receiver gets it for a failed start step. `causeType` holds its class name, and the exception is the cause. |
| `diwan.contracts.CONFIG_VALUE_INVALID` | `CONFIG` | `key`, `type` | A [setting](configuration.md) is not a whole number, or is a group or a list that is not empty. |

## Native Java exceptions

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | An argument of a factory or a method is null. A null default of an argument or an option is `BAD_DEFINITION` instead. |
| `IllegalArgumentException` | `Values.decimal(maxLength)` with a limit below 1, `Values.of` with an empty or blank label, `CommandKernel.builder` with a blank name or version, or `askWhenMissing` with a blank question. |
| `IllegalStateException` | `Reply.value()` of a reply that holds no answer. |
| `UnsupportedOperationException` | A change to a list that Diwan handed out, such as `aliases()`, `tokens()`, `commandNames()`, the list of `chooseMany` or `questions()` of a scripted terminal. |
