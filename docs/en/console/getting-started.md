# Getting started

This page defines one command with two inputs. For the install lines, see
[Diwan Console](index.md#install).

This version defines commands and reads their input. Running them from the terminal comes with a
later part of version 0.1.0.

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
the exit status. `run.fail` stops the command with your message:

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

## Next steps

- [Commands](guides/commands.md): the rules of names, texts and the body.
- [Input](guides/input.md): every kind of input and value type.
- [Errors](errors.md): what a wrong definition or wrong input raises.
