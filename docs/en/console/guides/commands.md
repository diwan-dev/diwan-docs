# Commands

A command is plain data plus a body. The data is a `CommandSpec`: the name, the description, the
help text, the examples, the aliases, the hidden mark and the inputs. The body is a `CommandBody`,
the code to run. `Command.of` joins the two.

A [kernel](running.md) runs a command by its name.

## Define a command

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Option;
    import org.aristonis.diwan.console.input.Values;

    static final Argument<Integer> DAYS = Argument.value("days", Values.integer(), 30);
    static final Option<Boolean> DRY_RUN = Option.flag("dry-run");

    Command prune = Command.of(
            CommandSpec.of("users:prune").description("Delete old users").input(DAYS, DRY_RUN),
            run -> {
                users.prune(run.get(DAYS), run.get(DRY_RUN)); // users is your own class
                return 0;
            });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Option
    import org.aristonis.diwan.console.input.Values

    val DAYS = Argument.value("days", Values.integer(), 30)
    val DRY_RUN = Option.flag("dry-run")

    val prune = Command.of(
        CommandSpec.of("users:prune").description("Delete old users").input(DAYS, DRY_RUN)
    ) { run ->
        users.prune(run.get(DAYS), run.get(DRY_RUN)) // users is your own class
        0
    }
    ```

`prune.spec()` gives the `CommandSpec` back. A command, its spec and its inputs never change after
they are made.

## Texts, aliases and the hidden mark

Each method of `CommandSpec` returns a new spec; the spec you call it on stays as it was:

=== "Java"

    ```java
    CommandSpec spec = CommandSpec.of("users:prune")
            .description("Delete old users")
            .help("Deletes the users that did not sign in for the given number of days.")
            .example("users:prune 60 --dry-run")
            .alias("prune")
            .hidden()
            .input(DAYS, DRY_RUN);
    ```

=== "Kotlin"

    ```kotlin
    val spec = CommandSpec.of("users:prune")
        .description("Delete old users")
        .help("Deletes the users that did not sign in for the given number of days.")
        .example("users:prune 60 --dry-run")
        .alias("prune")
        .hidden()
        .input(DAYS, DRY_RUN)
    ```

| Method | Adds | Read with |
|---|---|---|
| `description` | A short text about the command. | `description()` |
| `help` | A longer text. | `help()` |
| `example` | One usage example. Call it again for more. | `examples()` |
| `alias` | Another name of the command. Call it again for more. | `aliases()` |
| `hidden` | The mark for a command that [`list`](built-in-commands.md#list) does not show. It still runs. | `isHidden()` |
| `input` | One or more inputs, in order. | `inputs()` |

A text you do not give is empty. The lists cannot be changed. The [help screen](built-in-commands.md#help) shows these texts.

## The body and the exit status

The body takes a `CommandRun` and returns an `int`, the exit status. It may throw a checked
exception. A status from 0 to 255 is kept; any other number counts as 1.

The `CommandRun` of one run gives:

| Method | Gives |
|---|---|
| `get(input)` | The value of an input of this command. See [Input](input.md). |
| `command()` | The main name of the command, also when an alias was typed. |
| `tokens()` | Every word after the command name, unchanged, in a list that cannot be changed. |
| `fail(message)` | Stops the command. |
| `output()`, `errors()` | The writers of the run. See [Output and calls](output.md). |
| `shows(level)` | Whether the run shows what belongs to a level. |
| `call(name, words...)`, `callSilently(name, words...)` | Runs another command. |

## Stop with a message

`run.fail` stops the command and raises `DiwanConsoleCommandFailedException`
(`diwan.console.COMMAND_FAILED`). The message is used as you wrote it, never as a format:

=== "Java"

    ```java
    Command strictPrune = Command.of(spec, run -> {
        int days = run.get(DAYS);
        if (days < 1) {
            throw run.fail("days must be at least 1");
        }
        users.prune(days, run.get(DRY_RUN));
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    val strictPrune = Command.of(spec) { run ->
        val days = run.get(DAYS)
        if (days < 1) {
            throw run.fail("days must be at least 1")
        }
        users.prune(days, run.get(DRY_RUN))
        0
    }
    ```

`fail` throws by itself, so `run.fail("...")` without `throw` also stops the command. Writing
`throw` shows the compiler and the reader that the body ends there.

## One command, many runs

One command can serve many runs, also at the same time. Each run has its own values. Keep no state
of a run in a field or in a variable that the body captures: another run would see it. Keep it in
local variables of the body.

## Names

A command name is made of ASCII letters and digits, with single dots, dashes or underscores between
them. It has at most one colon, which splits the group from the action, as in `users:prune`. The
group is optional: `migrate` is a name. Two colons are refused. Case counts: `migrate` and
`Migrate` are two names. Nothing is trimmed. An alias follows the same form, and it must differ
from the name and from the other aliases.

Names and aliases that start with `console:` belong to the library. `build()` refuses them, also
when the built-in commands are off, with `diwan.console.BAD_DEFINITION` and the reason
`RESERVED_NAME`.

A tip, not a rule: a package that others install can put its groupId in front, as in
`org.acme:install`. It is one way to avoid clashes.

## Errors

A wrong name or a wrong set of inputs raises `DiwanConsoleBadDefinitionException` when the command
or the input is made. In a static field, or a Kotlin top-level `val`, it arrives as the cause of an
`ExceptionInInitializerError`, and later uses of that class give `NoClassDefFoundError`. `run.fail` raises `DiwanConsoleCommandFailedException`. See
[Errors](../errors.md) and [Error codes](../reference/error-codes.md).
