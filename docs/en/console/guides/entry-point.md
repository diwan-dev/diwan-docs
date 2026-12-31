# Entry point

`ConsoleMain.exit` is the whole entry of a command-line application. It runs the words of the
command line at the terminal of the process, runs your end steps and exits with the status. Ctrl+C
and `kill` then [stop the command](stopping.md) cleanly.

## One line in main { #one-line-in-main }

Build the kernel, then give it and the words to `ConsoleMain.exit`. `prune` is a command of your
own:

=== "Java"
    ```java
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.console.ConsoleMain;

    public static void main(String[] args) {
        CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
                .add(prune)
                .build();
        ConsoleMain.exit(kernel, args);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.console.ConsoleMain

    fun main(args: Array<String>) {
        val kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .build()
        ConsoleMain.exit(kernel, args)
    }
    ```

The call does these steps in order:

1. It runs the command line at [`Terminal.system()`](terminal.md), so the command can
   [ask questions](questions.md) and write [colour](terminal.md#status-lines).
2. It runs the end steps with the words and the status, as
   [`terminate`](running.md#start-and-end-steps) does.
3. It ends the process with `System.exit` and the status.

`exit` does not return. Call it from `main`, as the last line.

On JDK 22 to 24 it also sets the system property `jdk.console` to `java.base`, unless you set it
already. This changes the whole JVM. When your application uses `System.console()` before it calls
`exit`, start the JVM with `-Djdk.console=java.base`. Without it a piped text could answer a
question.

## Status { #status }

| What happens | The process exits with |
|---|---|
| The command returns a status from 0 to 255. | That status. |
| The command returns another number. | 1. |
| The command cannot be run, or throws an exception. | 1, with one line on the error stream. |
| Ctrl+C or `kill` ends the process. | 130 or 143 on Linux, not the status of the command. |
| The process is ending already when `exit` is called. | The status of that ending. No command runs. |

When a serious JVM error (an `Error`) ends the command, or your terminal fails during it, the end
steps still run, with the status 1. When the terminal fails before that, because it cannot give its
writers or its colour answers, no start step, command or end step runs. In each case the process
shows the failure and ends with 1, also when threads of your application still run. The failure is
shown by the uncaught exception handler of the thread that called `exit`, which by default prints
it. Never call `exit` from a shutdown hook.

## Streams { #streams }

The command writes to the standard output and the standard error of the process. The writers of the
[system terminal](terminal.md#system-terminal) write to those streams directly, not through
`System.out` and `System.err`, so `System.setOut` does not redirect them. Write through
`run.output()` and `run.errors()`, and the text stays in order.

A text that holds a line end, such as one written by `println`, is sent at once. A text without one,
such as one written by `print`, waits until the next line end or `flush()`. Both writers are flushed
when the run ends, and before each question.

## A terminal of your own { #own-terminal }

The form with three arguments runs at the [`Terminal`](terminal.md#own-terminal) you give, for
example one over a terminal library:

=== "Java"
    ```java
    ConsoleMain.exit(kernel, args, terminal);
    ```
=== "Kotlin"
    ```kotlin
    ConsoleMain.exit(kernel, args, terminal)
    ```

The console never closes the terminal.

## An entry of your own { #own-entry }

Code that must not end the process calls `handle` with a terminal, then `terminate` in a `finally`
block:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import org.aristonis.diwan.console.terminal.Terminal;

    List<String> words = Arrays.asList(args);
    int status = 1;
    try {
        status = kernel.handle(words, Terminal.system());
    } finally {
        kernel.terminate(words, status);
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val words = args.asList()
    var status = 1
    try {
        status = kernel.handle(words, Terminal.system())
    } finally {
        kernel.terminate(words, status)
    }
    ```

Such an entry gets no [clean stop on Ctrl+C](stopping.md): the JVM ends the process as it always
does. On JDK 22 to 24, start the JVM with `-Djdk.console=java.base`, or the system terminal asks
nothing.
