# Errors

The package raises ten codes in the `diwan.console` namespace. All of its exceptions extend
`DiwanException`, so you read the code, the kind and the context as described in
[Errors](../contracts/errors.md). The package root exception is the abstract
`DiwanConsoleException`, in package `org.aristonis.diwan.console`. Every code has its own exception
class in `org.aristonis.diwan.console.exception`. Catch the class; the code is for logs and
support. The message starts with the full code.

## Codes of this package

| Code | Class | Kind | When |
|---|---|---|---|
| `WRONG_INPUT` | `DiwanConsoleWrongInputException` | `USAGE` | The words given to a command do not fit its inputs. |
| `BAD_DEFINITION` | `DiwanConsoleBadDefinitionException` | `USAGE` | A command, an input or a kernel is defined wrongly, such as a command name that starts with `console:`, or `run.get` asks for an input the command does not hold. |
| `COMMAND_FAILED` | `DiwanConsoleCommandFailedException` | `DATA` | A command stopped itself with `run.fail`. |
| `UNKNOWN_COMMAND` | `DiwanConsoleUnknownCommandException` | `USAGE` | No command has the asked name, a flag stands before the command name, or `list` has no group with the name. `reason()` tells which. |
| `CONTESTED_COMMAND` | `DiwanConsoleContestedCommandException` | `USAGE` | Two different commands claim the asked name. `claimants()` names them. |
| `CALL_TOO_DEEP` | `DiwanConsoleCallTooDeepException` | `USAGE` | A command call is nested deeper than the limit. |
| `REENTRANT_BOOTSTRAP` | `DiwanConsoleReentrantBootstrapException` | `USAGE` | A start step calls its own kernel. |
| `NO_ANSWER` | `DiwanConsoleNoAnswerException` | `USAGE` | A [question](guides/questions.md) gets no answer. `reason()` tells why. |
| `INVALID_CONFIG` | `DiwanConsoleConfigException` | `CONFIG` | A [setting](reference/configuration.md) is out of range, or the config file has another top key. `key()` names it. |
| `HOOK_MISUSE` | `DiwanConsoleHookMisuseException` | `USAGE` | A [hook around a command](guides/running.md#around-command) calls it in a way that is not allowed. `command()` names it. |

`USAGE` means that the call is wrong: fix the code that defines or calls the command, or give other
words.
`DATA` means that the command chose to stop: handle it as a normal case. `CONFIG` means that the
settings of the application are wrong. The full table, with the context keys, is in
[Error codes](reference/error-codes.md).

## How a failure reaches you

[`handle`](guides/running.md#the-exit-status) does not throw an exception. It writes one line to
`errors`, returns status 1 and gives the exception to the receiver set with
[`onFailure`](guides/running.md#on-failure). [`call`](guides/running.md#call-from-code) throws the
failure to you as a `DiwanException`. An `Error` passes through both.
[`ConsoleMain.exit`](guides/entry-point.md) runs `handle`, so it shows the line and exits with
status 1. A [hook around commands](guides/running.md#around-command) can catch a failure before it
reaches you.

## Catch a definition error

A wrong definition fails when it is made, before anything runs:

=== "Java"

    ```java
    import org.aristonis.diwan.console.exception.BadDefinitionReason;
    import org.aristonis.diwan.console.exception.DiwanConsoleBadDefinitionException;
    import org.aristonis.diwan.console.input.Option;

    try {
        Option.flag("Dry Run");
    } catch (DiwanConsoleBadDefinitionException e) {
        BadDefinitionReason reason = e.reason(); // BAD_NAME
        String name = e.name();                  // Dry Run
        String code = e.errorCode().code();      // diwan.console.BAD_DEFINITION
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.exception.DiwanConsoleBadDefinitionException
    import org.aristonis.diwan.console.input.Option

    try {
        Option.flag("Dry Run")
    } catch (e: DiwanConsoleBadDefinitionException) {
        val reason = e.reason()         // BAD_NAME
        val name = e.name()             // Dry Run
        val code = e.errorCode().code() // diwan.console.BAD_DEFINITION
    }
    ```

## Read the values of an error

`DiwanConsoleWrongInputException` has a reader for each context value. Catch
`DiwanConsoleException` to catch every class of this package:

=== "Java"

    ```java
    import org.aristonis.diwan.console.DiwanConsoleException;
    import org.aristonis.diwan.console.exception.DiwanConsoleWrongInputException;

    static String describe(DiwanConsoleException e) {
        if (e instanceof DiwanConsoleWrongInputException wrong) {
            return wrong.command() + ": " + wrong.reason() + " " + wrong.inputs()
                    + " at " + wrong.position();
        }
        return e.errorCode().code() + " " + e.context();
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.DiwanConsoleException
    import org.aristonis.diwan.console.exception.DiwanConsoleWrongInputException

    fun describe(e: DiwanConsoleException): String {
        if (e is DiwanConsoleWrongInputException) {
            return "${e.command()}: ${e.reason()} ${e.inputs()} at ${e.position()}"
        }
        return "${e.errorCode().code()} ${e.context()}"
    }
    ```

## A question without an answer and a wrong setting

`describe` here reads the two classes:

=== "Java"

    ```java
    import org.aristonis.diwan.console.DiwanConsoleException;
    import org.aristonis.diwan.console.exception.DiwanConsoleConfigException;
    import org.aristonis.diwan.console.exception.DiwanConsoleNoAnswerException;
    import org.aristonis.diwan.console.exception.NoAnswerReason;

    static String describe(DiwanConsoleException e) {
        if (e instanceof DiwanConsoleNoAnswerException noAnswer) {
            return noAnswer.reason() == NoAnswerReason.NOBODY
                    ? noAnswer.command() + ": run it at a terminal"
                    : noAnswer.command() + ": " + noAnswer.reason();
        }
        if (e instanceof DiwanConsoleConfigException config) {
            return "check the setting " + config.key();
        }
        return e.errorCode().code();
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.DiwanConsoleException
    import org.aristonis.diwan.console.exception.DiwanConsoleConfigException
    import org.aristonis.diwan.console.exception.DiwanConsoleNoAnswerException
    import org.aristonis.diwan.console.exception.NoAnswerReason

    fun describe(e: DiwanConsoleException): String = when (e) {
        is DiwanConsoleNoAnswerException ->
            if (e.reason() == NoAnswerReason.NOBODY) "${e.command()}: run it at a terminal"
            else "${e.command()}: ${e.reason()}"
        is DiwanConsoleConfigException -> "check the setting ${e.key()}"
        else -> e.errorCode().code()
    }
    ```

## What a message never shows

A `WRONG_INPUT` error names only declared inputs, positions and allowed words. The message, the
context, the cause and the suppressed errors never hold a typed word, a value or a default. It has
no cause at all: when your value type fails, its exception is dropped and only its class name is
kept in `causeType`.

A `BAD_DEFINITION` error shows the name at fault, which you wrote in the code. A `NO_ANSWER` error
never holds a typed text, and an `INVALID_CONFIG` error never holds the value that was read.

An unknown or contested command name is shown only when it has the form of a command name. A name
given as a word to `help` or `list` is never shown.

The message of `COMMAND_FAILED` is the text you gave to `run.fail`. Diwan does not check it, so do
not put a secret or a typed value in it.

## Native Java exceptions

A `null` argument fails with a `NullPointerException`, which carries no code. A `null` default of
an argument or an option is different: it fails with `BAD_DEFINITION`. The full list is in
[Error codes](reference/error-codes.md#native-java-exceptions).
