# Error codes

This page lists every code Diwan Console ships. A shipped code changes or is removed only on
purpose, as a BREAKING change; a removed code is never reused. The codes are listed in the order
they were added. For how to catch and read them, see [Errors](../errors.md). The classes are in
`org.aristonis.diwan.console.exception`.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.console.WRONG_INPUT` | `USAGE` | `command`, `inputs`, `reason`, `position`, `causeType` | Thrown as `DiwanConsoleWrongInputException`. The words given to a command do not fit its inputs. `command` holds the command name, `inputs` a list of declared input names that may be empty, `reason` a `WrongInputReason`, `position` the place of the word among those after the command name, counted from 1, or 0 when an input is missing, and `causeType` the class name of the failure of a value type, or the empty text. | Give the words that the reason asks for. When `causeType` is set, check the value type. |
| `diwan.console.BAD_DEFINITION` | `USAGE` | `name`, `reason` | Thrown as `DiwanConsoleBadDefinitionException`. A command or an input is defined wrongly. `name` holds the name at fault, or `choice` for a choice with unusable constants; `reason` holds a `BadDefinitionReason`. | Fix the definition in the code. |
| `diwan.console.COMMAND_FAILED` | `DATA` | `command` | Thrown as `DiwanConsoleCommandFailedException`. A command stopped itself with `run.fail`. `command` holds the command name; the message is the text the command gave. | Handle it as a normal case. |

## Reasons of wrong input

`inputs()`, `reason()`, `position()`, `causeType()` and `command()` read the context of
`DiwanConsoleWrongInputException`. When several required arguments are missing, `inputs` names them
all. More reasons can be added, so a `switch` over `WrongInputReason` needs a default branch.

| Reason | What happened | What to do |
|---|---|---|
| `UNKNOWN_OPTION` | A word has the form of an option that the command does not declare. | Check the option name. To give a word that starts with a dash as an argument, type `--` before it. |
| `TOO_MANY_ARGUMENTS` | There are more arguments than the command takes. | Remove the extra words. |
| `MISSING` | A required argument is not given. | Give it. |
| `REPEATED` | An option or a flag that takes one value is given more than once. | Type it once. |
| `VALUE_NOT_EXPECTED` | A value is joined to a flag. | Type the flag alone. |
| `VALUE_MISSING` | An option that needs a value has none. | Add the value. |
| `VALUE_NEEDS_EQUALS` | A value that starts with a dash is not joined to its option. | Type `--name=VALUE`. |
| `JOINED_SHORT_OPTIONS` | Short options, or a short option and its value, are joined in one word. | Give each one as its own word. |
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
| `RESERVED_NAME` | An option uses a name that is kept for the library. |
| `RESERVED_SHORT_NAME` | The short name of an option is kept for the library. |
| `UNKNOWN_INPUT` | `run.get` asks for an input that the command does not declare. |

## Codes from other Diwan packages

This version raises no code of another package.

## Native Java exceptions

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | An argument of a factory or a method is null. A null default is `BAD_DEFINITION` instead. |
| `IllegalArgumentException` | `Values.decimal(maxLength)` with a limit below 1, or `Values.of` with an empty or blank label. |
| `UnsupportedOperationException` | A change to a list that Diwan handed out, such as `aliases()` or `tokens()`. |
