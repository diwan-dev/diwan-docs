# Getting started

This page defines one command with two inputs and runs it. For the install lines, see
[Diwan Console](index.md#install).

## Declare the inputs

An argument is read by its place among the words. An option is read by its name. Here `days` is an
argument with the default 30, and `dry-run` is a flag:

=== "Java"

    ```java
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Option;
    import org.aristonis.diwan.console.input.Values;

    Argument<Integer> days = Argument.value("days", Values.integer(), 30);
    Option<Boolean> dryRun = Option.flag("dry-run");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Option
    import org.aristonis.diwan.console.input.Values

    val days = Argument.value("days", Values.integer(), 30)
    val dryRun = Option.flag("dry-run")
    ```

## Define the command

A command joins a `CommandSpec` with a body. The body reads each value with `run.get` and returns
the exit status. `run.output()` writes the result, and `run.fail` stops the command with your
message:

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;

    CommandSpec spec = CommandSpec.of("users:prune")
            .description("Delete old users")
            .input(days, dryRun);

    Command prune = Command.of(spec, run -> {
        if (run.get(days) < 1) {
            throw run.fail("days must be at least 1");
        }
        users.prune(run.get(days), run.get(dryRun)); // users is your own class
        run.output().println("Done");
        return 0;
    });
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val spec = CommandSpec.of("users:prune")
        .description("Delete old users")
        .input(days, dryRun)

    val prune = Command.of(spec) { run ->
        if (run.get(days) < 1) {
            throw run.fail("days must be at least 1")
        }
        users.prune(run.get(days), run.get(dryRun)) // users is your own class
        run.output().println("Done")
        0
    }
    ```

## Read the definition

Everything except the body can be read without running the command:

=== "Java"

    ```java
    String name = prune.spec().name();               // users:prune
    String text = prune.spec().description();        // Delete old users
    int inputCount = prune.spec().inputs().size();   // 2
    ```

=== "Kotlin"

    ```kotlin
    val name = prune.spec().name()               // users:prune
    val text = prune.spec().description()        // Delete old users
    val inputCount = prune.spec().inputs().size  // 2
    ```

## Run it { #run-it }

A `CommandKernel` holds your commands. Give it the words of the command line, and exit with the
status it returns. `prune` is the command from above:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.Arrays;
    import java.util.List;
    import org.aristonis.diwan.console.CommandKernel;

    public static void main(String[] args) {
        CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
                .add(prune)
                .build();
        List<String> words = Arrays.asList(args);
        PrintWriter output = new PrintWriter(System.out, true);
        PrintWriter errors = new PrintWriter(System.err, true);
        int status = 1;
        try {
            status = kernel.handle(words, output, errors);
        } finally {
            kernel.terminate(words, status);
        }
        System.exit(status);
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import kotlin.system.exitProcess
    import org.aristonis.diwan.console.CommandKernel

    fun main(args: Array<String>) {
        val kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .build()
        val words = args.asList()
        val output = PrintWriter(System.out, true)
        val errors = PrintWriter(System.err, true)
        var status = 1
        try {
            status = kernel.handle(words, output, errors)
        } finally {
            kernel.terminate(words, status)
        }
        exitProcess(status)
    }
    ```

Start your application with the words `users:prune 60 --dry-run`. The command runs and prints:

```text
Done
```

The words `help users:prune` show how to use the command:

```text
Description:
  Delete old users

Usage:
  users:prune [options] [--] [<days>]

Arguments:
  days  [default: 30]

Options:
      --dry-run
```

## Next steps

- [Commands](guides/commands.md): the rules of names, texts and the body.
- [Input](guides/input.md): every kind of input and value type.
- [Running commands](guides/running.md): start and end steps, statuses and failures.
- [Built-in commands](guides/built-in-commands.md): `list`, `help`, `version` and `console:check`.
- [Errors](errors.md): what a wrong definition or wrong input raises.
