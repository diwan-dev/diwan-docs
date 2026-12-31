# Output and calls

A running command writes through its `CommandRun`. The words of a run choose how much it shows, and
a command can call another command.

## Output and errors { #output-and-errors }

`run.output()` is the writer for the result of the command. `run.errors()` is the writer for
warnings and errors. Both are the writers that the caller gave, so write there and not to
`System.out` or `System.err`. Never close them. Text can wait in a writer until it is flushed. At the
[system terminal](terminal.md#system-terminal), `println` sends the line at once and `print` waits
for a line end or `flush()`. For a writer of your own, see
[Running commands](running.md#run-the-command-line). For colour and tables, see
[Terminal](terminal.md).

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.Verbosity;

    Command report = Command.of(CommandSpec.of("users:report"), run -> {
        run.output().println("Removed 3");
        run.errors().println("2 accounts are locked");
        if (run.shows(Verbosity.VERBOSE)) {
            run.output().println("Last removed id: 7");
        }
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.Verbosity

    val report = Command.of(CommandSpec.of("users:report")) { run ->
        run.output().println("Removed 3")
        run.errors().println("2 accounts are locked")
        if (run.shows(Verbosity.VERBOSE)) {
            run.output().println("Last removed id: 7")
        }
        0
    }
    ```

## Quiet and verbose { #quiet-and-verbose }

These words choose the level of a run. They stand after the command name and before `--`, and they
are not read as inputs of the command:

| Word | Level |
|---|---|
| `-q`, `--quiet` | `QUIET` |
| none | `NORMAL` |
| `-v`, `--verbose` | `VERBOSE` |
| `-vv` | `VERY_VERBOSE` |
| `-vvv` | `DEBUG` |

A quiet run asks no [question](questions.md#nobody). The words `-n` and `--no-interaction` are not a
level: they stop the run from asking.

When more than one is typed, quiet wins, and among the verbose words the highest one wins.

`run.shows(level)` is true when the level of the run is that level or one that shows more. In a
quiet run, what you write to `run.output()` is dropped, so you do not check the level for results.
`run.errors()` is still written. `Verbosity` is in the package `org.aristonis.diwan.console`. Later
versions can add levels, so a `switch` over them needs a default branch.

## Call another command { #call-another-command }

`run.call` runs another command and returns its status. The called command gets the writers and
the level of the run. It also shares the colour, the asking and the [stop](stopping.md#shared).
`run.callSilently` drops everything the called command writes, errors included. That command never
asks, and it still shares the stop:

=== "Java"

    ```java
    Command cleanup = Command.of(CommandSpec.of("app:cleanup"), run -> {
        int status = run.call("users:prune", "60");
        if (status == 0) {
            run.callSilently("cache:clear");
        }
        return status;
    });
    ```

=== "Kotlin"

    ```kotlin
    val cleanup = Command.of(CommandSpec.of("app:cleanup")) { run ->
        val status = run.call("users:prune", "60")
        if (status == 0) {
            run.callSilently("cache:clear")
        }
        status
    }
    ```

The name you give to `run.call` and `run.callSilently` is a fixed text of the developer, never typed
input, because an unknown name is written in the error. The help, version and level words are read
from the words of the call too, so put `--` before a value that came from input.

A status other than 0 is returned, not thrown. A command that cannot be run or that fails throws a
`DiwanException`. When you do not catch it, the outer command fails with it.

The words of the call can hold a level word, which counts for the called command only. A call from
a quiet run stays quiet, whatever its words say.

## The limit of nested calls { #the-limit-of-nested-calls }

The first command is level 1. A kernel lets 16 levels run, and the call of a 17th is refused with
`diwan.console.CALL_TOO_DEEP`. Set [`console.max_call_depth`](../reference/configuration.md) to
change the limit. `maxCallDepth()` of the kernel returns it.

The level belongs to the thread. A call that a command makes on another thread starts again at
level 1.

## Errors

| Code | When |
|---|---|
| `CALL_TOO_DEEP` | A call is nested deeper than the limit. |
| `UNKNOWN_COMMAND`, `CONTESTED_COMMAND` | The called name cannot be run. |

See [Error codes](../reference/error-codes.md).
