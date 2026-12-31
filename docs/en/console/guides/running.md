# Running commands

A `CommandKernel` holds the commands of one application and runs one by its name, from a command
line or from code. It implements the `ConsoleKernel` contract of
[Diwan Contracts](../../contracts/index.md). Build one kernel when the application starts and keep
it. It is safe to share between threads.

## Build a kernel { #build-a-kernel }

The builder takes the name and the version of your application. Neither can be blank. The list and
version screens show them. `prune` and `clear` are commands, made as shown in
[Commands](commands.md):

=== "Java"

    ```java
    import org.aristonis.diwan.console.CommandKernel;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune, clear)
            .addAll(billingCommands) // a List<Command> of your own
            .build();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.CommandKernel

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune, clear)
        .addAll(billingCommands) // a List<Command> of your own
        .build()
    ```

`add` and `addAll` keep the order in which you register. One command object added twice counts
once. A kernel does not change after `build`, also when you go on using the builder. The kernel
also brings [built-in commands](built-in-commands.md).

## Run the command line { #run-the-command-line }

A command-line application gives its kernel and the words of `main` to
[`ConsoleMain.exit`](entry-point.md). `args` is the array of `main`:

=== "Java"

    ```java
    import org.aristonis.diwan.console.ConsoleMain;

    ConsoleMain.exit(kernel, args);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.ConsoleMain

    ConsoleMain.exit(kernel, args)
    ```

`ConsoleMain` calls `handle` and then `terminate`. `handle` takes the words of the command line, the
command name first. It runs that command, flushes both writers and returns the exit status. It never
closes a writer. It has three forms:

| Form | What the run can do |
|---|---|
| `handle(words, terminal)` | Write colour and [ask questions](questions.md), as far as the [terminal](terminal.md) allows. |
| `handle(words, output, errors)` | Write plain text to your two writers. It never asks. |
| `handle(words, output)` | Write plain text, results and errors, to one writer. It never asks. |

With [an entry of your own](entry-point.md#own-entry), call `terminate` in a `finally` block. A
writer of your own made with `new PrintWriter(System.out, true)` flushes at each `println`. Without
the `true` the text waits until the command ends and is lost on Ctrl+C.

The kernel never calls `terminate` itself. It belongs to the entry code. With an entry of your own, an `Error` passes through
`handle`, so `System.exit` is not reached: `finally` still runs `terminate`, and a thread that is not
a daemon can keep the program alive. Close such threads in an end step. A failed start step is
followed by no end step, so it closes what it opened itself.

## The exit status { #the-exit-status }

| What happens | `handle` gives |
|---|---|
| The command returns a status from 0 to 255. | That status. |
| The command returns any other number. | 1 |
| A help or version screen is asked for. | 0 |
| The command cannot be found or run, or an exception is thrown. | 1, and one line in `errors`. |
| An `Error` is thrown. | Nothing: the `Error` passes on to you. |

A [hook around the command](#around-command) can return another status, or catch the exception
and so leave no line.

The line of a failure is the message of a Diwan error, which starts with its code, on one line. For
any other exception it is only the class name, so that no typed word or value is written.

## Call a command from code { #call-from-code }

`call` runs a command by its exact name or alias, with the words after the name. It returns the
status of the command:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.io.StringWriter;
    import java.util.Arrays;

    StringWriter text = new StringWriter();
    PrintWriter writer = new PrintWriter(text);
    int status = kernel.call("users:prune", Arrays.asList("60", "--dry-run"), writer);
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import java.io.StringWriter

    val text = StringWriter()
    val writer = PrintWriter(text)
    val status = kernel.call("users:prune", listOf("60", "--dry-run"), writer)
    ```

With one writer, warnings and errors go to the same writer as the result. A second writer keeps
them apart. A failure is thrown to you as a `DiwanException`, and no line is written for it. An
exception without a Diwan code arrives as a `DiwanException` of code `diwan.core.UNKNOWN`, with the
original exception as its cause:

=== "Java"

    ```java
    import java.util.Collections;
    import org.aristonis.diwan.console.exception.DiwanConsoleUnknownCommandException;

    try {
        kernel.call("users:purge", Collections.emptyList(), writer);
    } catch (DiwanConsoleUnknownCommandException e) {
        String name = e.command(); // users:purge
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.exception.DiwanConsoleUnknownCommandException

    try {
        kernel.call("users:purge", emptyList(), writer)
    } catch (e: DiwanConsoleUnknownCommandException) {
        val name = e.command() // users:purge
    }
    ```

A call is plain: it writes no colour and asks no question, also when it is made from inside a run at
a terminal. It does not share the [stop](stopping.md#shared) state of a command that makes it; use
`run.call` for that.

The words of a call are read like typed words, so a value such as `--help` shows the help. When a
word from your data can start with a dash, put the word `--` before it.

`commandNames` returns every name that `call` accepts, aliases included, in a list that cannot be
changed.

## Start and end steps { #start-and-end-steps }

`atBootstrap` adds a step that prepares your application. `atTerminate` adds a step that `terminate`
runs after a command-line run. `onFailure` sets the receiver of causes:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .atBootstrap(() -> app.start()) // app and log are your own objects
            .atTerminate((words, status) -> app.flush())
            .onFailure(failure -> log.error("command failed", failure))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .atBootstrap { app.start() } // app and log are your own objects
        .atTerminate { words, status -> app.flush() }
        .onFailure { failure -> log.error("command failed", failure) }
        .build()
    ```

A start step is a `StartStep` and an end step is an `EndStep`. Both may throw a checked exception.

Start steps run once for each kernel, in the order added, before the first command. You can also run
them early with `bootstrap`. When a start step fails, the kernel stays failed: every later `handle`,
`call` and `commandNames` fails the same way, and no end step runs.

A start step must not call its own kernel. Other callers wait for the start steps without a limit,
so a start step must also not wait for a thread that calls the kernel: both would block for ever.

`terminate` runs the end steps once, for the `handle` run of the same thread. Each step gets the
words, which it cannot change, and the status. It does nothing after `call` or inside a command. A
failed end step is reported, and the next one still runs. An `Error` of an end step passes on at
once.

## Hooks around each command { #around-command }

A hook binds something for the time of each command, or decides what a failure means, in one place
instead of in every command. `aroundCommand` on the builder takes an `AroundStep`. It gets the run
and the rest of the run, which it calls with `command.run(run)`, and returns the exit status.

The example has two hooks. The first prints the fields of a refused input. The second opens what the
command works with, and commits when the status is 0. `Work` and `Works` are your own types: `Work`
extends `AutoCloseable` and has `<T> T call(Callable<T> body) throws Exception` and `commit()`, and
`Works.open()` returns a `Work`:

=== "Java"

    ```java
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.contracts.validation.ValidationError;
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .aroundCommand((run, command) -> {
                try {
                    return command.run(run);
                } catch (DiwanContractsValidationFailedException invalid) {
                    run.styled().error("The input was refused:");
                    for (ValidationError error : invalid.errors().all()) {
                        run.styled().error(error.field() + ": " + error.message());
                    }
                    return 1;
                }
            })
            .aroundCommand((run, command) -> {
                try (Work work = Works.open()) {
                    int status = work.call(() -> command.run(run));
                    if (status == 0) {
                        work.commit();
                    }
                    return status;
                }
            })
            .build();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.contracts.validation.exception.DiwanContractsValidationFailedException

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .aroundCommand { run, command ->
            try {
                command.run(run)
            } catch (invalid: DiwanContractsValidationFailedException) {
                run.styled().error("The input was refused:")
                for (error in invalid.errors().all()) {
                    run.styled().error("${error.field()}: ${error.message()}")
                }
                1
            }
        }
        .aroundCommand { run, command ->
            Works.open().use { work ->
                val status = work.call { command.run(run) }
                if (status == 0) {
                    work.commit()
                }
                status
            }
        }
        .build()
    ```

- The first hook added is the outer one.
- Keep this order. The failure passes through `work.call` before the printing hook catches it. In
  the other order the printing hook is inside and turns the failure into status 1, so a hook that
  decides by exceptions does not see it.
- The hooks run once for a run, around the outermost command of a command line or of a
  [call from code](#call-from-code). They do not run for a command that a command or a hook calls
  on the same thread, for `list`, `help`, `version`, `console:check`, `--help` or `--version`, or
  when no command runs, as for an unknown name or wrong input.
- The words are read, and missing arguments are asked, before the first hook.
- `run.command()` gives the main name of the command, so a hook can treat one differently, for
  example a worker that runs all day.
- A hook may leave the command out and return a status of its own.
- A hook may call the command at most once, on its own thread, with the run it got and before it
  returns. Any other call fails with `HOOK_MISUSE`, and the command does not run.
- A failure that a hook catches is not printed, does not reach [`onFailure`](#on-failure) and does
  not reach the caller of `kernel.call`. So catch only what you report.
- After you catch an `InterruptedException`, set the interrupt flag of the thread again.
- One hook object serves all runs and threads, so do not keep the state of a run in its fields.

A hook also has a part in [what Ctrl+C does](stopping.md#hooks).

## Read the causes of failures { #on-failure }

The receiver set with `onFailure` gets the exception of each failed `handle` run and of each failed
end step, so you can log it with its stack trace. A second call of `onFailure` replaces the first.

A failed start step reaches the receiver as a `DiwanException`: the one the step threw, or else one
of code `diwan.core.UNKNOWN` with the real exception as its cause. An `Error` is never handed to
the receiver.

The receiver does not get the failure of a `call`, which is thrown to you. The one exception is a
second failure that has no other way out, such as a writer that fails to flush after the command
already failed.

Without a receiver, a failed `handle` run has its line in `errors`. A failure with no other trace,
such as a failed end step, is logged by its class name with `java.util.logging`, under the logger
`org.aristonis.diwan.console`. By default it writes to standard error.

## Settings { #settings }

`config` on the builder reads the three settings of the package: the depth of calls, the stop limit
and the tries of a question. See [Configuration keys](../reference/configuration.md). A bad value
fails the bootstrap.

## The default command { #the-default-command }

An empty command line runs the default command, which is `list`. `defaultCommand` names another
one:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune, clear)
            .defaultCommand("cache:clear")
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune, clear)
        .defaultCommand("cache:clear")
        .build()
    ```

`build` refuses a default name that no command has.

## Two commands with one name { #two-commands-with-one-name }

Two different commands can claim one name or alias, for example when two libraries you use pick the
same word. The kernel still builds. Only the claimed name is refused when it is run. Here the
command `data:load` has the alias `db:seed`, which is the name of another command:

```text
diwan.console.CONTESTED_COMMAND: more than one command claims the name db:seed: db:seed, data:load; run console:check for details
```

The other names of both commands still work. `commandNames` leaves the claimed name out, and
`list` shows each command under a name that is still its own, and leaves out a command that has none,
here the one named `db:seed`. A command of yours that takes the
name of a built-in, such as `list`, is claimed in the same way.
[`console:check`](built-in-commands.md#console-check) reports every claimed name, so run it in your
tests or your build. Without the built-in commands, the line ends before `; run console:check`.

Names that start with `console:` belong to the library. `build` refuses a command whose name or
alias starts with it.

## Errors

| Code | When |
|---|---|
| `UNKNOWN_COMMAND` | No command has the name. |
| `CONTESTED_COMMAND` | Two different commands claim the name. |
| `REENTRANT_BOOTSTRAP` | A start step calls its own kernel. |
| `HOOK_MISUSE` | A hook calls its command in a way that is not allowed. |
| `BAD_DEFINITION` | `build` finds no usable default command, or a command name or alias that starts with `console:`. |
| `INVALID_CONFIG` | A setting is out of range when the kernel boots. |

See [Errors](../errors.md) and [Error codes](../reference/error-codes.md).
