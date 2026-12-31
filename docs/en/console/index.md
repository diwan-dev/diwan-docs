# Diwan Console

Diwan Console is the command library of the Diwan family. A command has a name, typed inputs and a
body, and it is built on the console contracts of Diwan Contracts. It is for applications and
libraries that offer commands.

A kernel runs the commands by name, from the command line or from code. It brings the commands
`list`, `help`, `version` and `console:check`. One line in `main` runs it at the terminal, where a
command can write colour, ask questions and stop cleanly on Ctrl+C.

## Commands, inputs and the kernel

| Type | What it is |
|---|---|
| `CommandSpec` | The data of a command: its name, texts and inputs. |
| `Command` | A `CommandSpec` with the code to run. |
| `CommandBody` | The code to run. It returns the exit status. |
| `CommandRun` | One run: the values of the inputs, the typed words, the two writers, status lines, questions, the stop, calls to other commands and `fail`. |
| `Argument` and `Option` | The inputs. Each one has a value type made by `Values`. |
| `CommandKernel` | Holds the commands and runs one by its name. |
| `AroundStep` | A hook that runs around each command. |
| `ConsoleMain` | The entry of a command-line application. |
| `Terminal` | Where a person reads and types. |

The inputs are objects you keep and pass back to read their values, so the compiler knows the type
of each value:

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Values;

    Argument<String> name = Argument.required("name", Values.text());

    Command greet = Command.of(
            CommandSpec.of("greet").description("Greet one person").input(name),
            run -> run.get(name).isEmpty() ? 1 : 0);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Values

    val name = Argument.required("name", Values.text())

    val greet = Command.of(
        CommandSpec.of("greet").description("Greet one person").input(name)
    ) { run -> if (run.get(name).isEmpty()) 1 else 0 }
    ```

## Install

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-console:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-console:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-console</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

The one dependency is Diwan Contracts (`org.aristonis:diwan-contracts`). On the module path, the
module is `org.aristonis.diwan.console`; it exports five packages:
`org.aristonis.diwan.console`, `org.aristonis.diwan.console.input`,
`org.aristonis.diwan.console.exception`, `org.aristonis.diwan.console.terminal` and
`org.aristonis.diwan.console.config`.

## Requirements

- Java 17 or later at run time.
- Android 9 (API 28) or later. Android has no command line, so only calls from code apply there.
- Kotlin can use the same types and methods.

## Next steps

- [Getting started](getting-started.md): define your first command and run it.
- [Commands](guides/commands.md): names, texts, the body and the exit status.
- [Input](guides/input.md): arguments, options, value types and how typed words are read.
- [Entry point](guides/entry-point.md): one line in `main`.
- [Running commands](guides/running.md): the kernel, exit statuses, start and end steps, hooks around each command.
- [Output and calls](guides/output.md): the two writers, quiet and verbose, calls between commands.
- [Terminal](guides/terminal.md): colour, status lines, tables and a terminal of your own.
- [Questions](guides/questions.md): ask the person who runs the command.
- [Stopping](guides/stopping.md): Ctrl+C and `kill`.
- [Built-in commands](guides/built-in-commands.md): `list`, `help`, `version` and `console:check`.
- [Errors](errors.md): how a failure reaches you.
- [Error codes](reference/error-codes.md): the table of shipped codes.
- [Configuration keys](reference/configuration.md): the three settings.
