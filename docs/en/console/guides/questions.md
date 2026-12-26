# Questions

A command asks the person who runs it with `run.ask()`. Somebody can answer only when the run was
started at a [terminal](terminal.md) with interactive input, and is not quiet, silent or started
with `-n`.

## The kinds of question { #kinds }

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import java.util.Locale;
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.Prompt;
    import org.aristonis.diwan.console.input.Values;

    enum Env { LOCAL, PRODUCTION }

    Command setup = Command.of(CommandSpec.of("app:setup"), run -> {
        Prompt ask = run.ask();
        String name = ask.text("Name?");
        String city = ask.text("City?", "Cairo");
        char[] password = ask.secret("Password?");
        Arrays.fill(password, '\0');
        boolean isSure = ask.confirm("Continue?", false);
        List<Env> envs = Arrays.asList(Env.LOCAL, Env.PRODUCTION);
        Env target = ask.choose("Target?", envs, env -> env.name().toLowerCase(Locale.ROOT));
        Env source = ask.choose(
                "Source?", envs, env -> env.name().toLowerCase(Locale.ROOT), Env.LOCAL);
        List<Env> copies = ask.chooseMany(
                "Copy to?", envs, env -> env.name().toLowerCase(Locale.ROOT));
        int days = ask.value("Days?", Values.integer());
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Values

    enum class Env { LOCAL, PRODUCTION }

    val setup = Command.of(CommandSpec.of("app:setup")) { run ->
        val ask = run.ask()
        val name = ask.text("Name?")
        val city = ask.text("City?", "Cairo")
        val password = ask.secret("Password?")
        password.fill('\u0000')
        val isSure = ask.confirm("Continue?", false)
        val envs = listOf(Env.LOCAL, Env.PRODUCTION)
        val target = ask.choose("Target?", envs) { it.name.lowercase() }
        val source = ask.choose("Source?", envs, { it.name.lowercase() }, Env.LOCAL)
        val copies = ask.chooseMany("Copy to?", envs) { it.name.lowercase() }
        val days = ask.value("Days?", Values.integer())
        0
    }
    ```

| Method | What is asked | What it accepts | Default |
|---|---|---|---|
| `text(question)` | A line of text. | Any line, an empty one too. | none |
| `text(question, default)` | A line of text. | Any line. An empty line gives the default. | yes |
| `secret(question)` | A text that is not shown while typed. It gives a `char[]`. | Any line. An empty one gives an empty array. | none |
| `confirm(question, default)` | Yes or no. | `y`, `yes`, `n` or `no`, in any ASCII case. | yes |
| `choose(question, choices, label)` | One of the choices. | A label or its number from 1. | none |
| `choose(question, choices, label, default)` | One of the choices. | The same. An empty line gives the default. | yes |
| `chooseMany(question, choices, label)` | One or several choices. | Labels or numbers with commas between them. | none |
| `value(question, type)` | A value of a [value type](input.md#value-types). | What the type accepts, an empty line too. | none |

Clear the array of `secret` when you are done with it.

The prompts look like this:

```text
City? [Cairo] 
Continue? (yes/no) [no]: 
Source? [local]
  1) local
  2) production
> 
Copy to? (separate with commas)
  1) local
  2) production
> 
```

An answer is taken as typed. It is never trimmed, so in `chooseMany` type `1,2`: `1, 2` is not
accepted. A choice typed twice is given once, in the typed order. When a label and a number both
match, the label wins.

The default of a text question is returned as you gave it. Only the text on the screen is cleaned.

The question, the shown default and the labels are shown as data: control characters and the
characters that override the direction of text are removed.

`choose` and `chooseMany` need at least one choice. A label cannot be blank, have several lines or
be used twice, and in `chooseMany` it cannot hold a comma. The default must be one of the choices,
by `equals`. Else they throw `BAD_DEFINITION` before anything is shown.

## Wrong answers { #wrong-answers }

A refused answer is asked again, with a first line such as `Not a valid answer.` For `value` and a
missing argument the line also says what is expected. An answer that holds the replacement character
U+FFFD, because a character was lost in reading, is refused too.

A question takes 3 answers, or the number set by
[`console.question_tries`](../reference/configuration.md). After the last wrong one it throws
`NO_ANSWER` with the reason `TRIES_USED`, also when it has a default.

## Nobody to answer { #nobody }

Nobody can answer in these runs:

- `handle` with two writers, and `call` from code.
- A terminal whose input is not interactive, such as a piped or redirected one.
- A run with `-n` or `--no-interaction`, and every command it calls.
- A [quiet](output.md#quiet-and-verbose) run.
- A command called with `run.callSilently`.

The words `-n` and `--no-interaction` stand after the command name and before `--`. They are not
read as inputs.

| Case | A question with a default | A question without one |
|---|---|---|
| Nobody can answer. | The default, and nothing is shown. | `NO_ANSWER`, reason `NOBODY`. |
| The input has ended. | The default. | `NO_ANSWER`, reason `END_OF_INPUT`. |
| The read is interrupted, or a [stop](stopping.md) is requested. | `NO_ANSWER`, reason `INTERRUPTED`. | The same. |

When the input ends, nothing more is asked in that run and in the commands it calls with `run.call`.
A piped text is not an answer: `echo yes | shop app:setup` asks nothing with the system terminal.

A terminal that throws never gives a default. See
[a terminal of your own](terminal.md#own-terminal). A read of your own terminal must not throw an
exception that holds what was typed.

## Ask for a missing argument { #missing-argument }

`askWhenMissing` adds a question to a required argument. It returns a copy, so keep that one:

=== "Java"
    ```java
    import org.aristonis.diwan.console.input.Argument;

    Argument<Integer> id = Argument.required("id", Values.integer())
            .askWhenMissing("Which user?");

    Command show = Command.of(CommandSpec.of("users:show").input(id), run -> {
        run.output().println("User " + run.get(id));
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.input.Argument

    val id = Argument.required("id", Values.integer())
        .askWhenMissing("Which user?")

    val show = Command.of(CommandSpec.of("users:show").input(id)) { run ->
        run.output().println("User " + run.get(id))
        0
    }
    ```

`shop users:show` then asks `Which user?`, and the body reads the answer with `run.get`.

- The question is asked before the body runs, after every typed word was accepted.
- It is asked only when every missing argument has a question. Several are asked in the order they
  were declared.
- A typed value that the type refuses stays wrong input. A refused answer, an empty one included, is
  asked again.
- When nobody can answer or the input ends, the run fails with `WRONG_INPUT` and the reason
  `MISSING`, which names every argument that was missing.
- An interrupted read, a stop or too many wrong answers give `NO_ANSWER`.
- `askWhenMissing` on an argument that is not required throws `BAD_DEFINITION` with the reason
  `QUESTION_NOT_ALLOWED`. A blank question throws `IllegalArgumentException`.

## Test with a scripted terminal { #testing }

`Terminal.scripted` is a terminal for tests. It gives your answers in order, to plain and hidden
questions alike, and then reports the end of the input. It is interactive and has no colour.
`kernel` holds the command `app:setup` from above:

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.List;
    import org.aristonis.diwan.console.terminal.ScriptedTerminal;
    import org.aristonis.diwan.console.terminal.Terminal;

    ScriptedTerminal terminal = Terminal.scripted(
            "Ann", "", "s3cret", "yes", "1", "", "1,2", "7");

    int status = kernel.handle(Arrays.asList("app:setup"), terminal);

    List<String> questions = terminal.questions(); // the prompts, in order
    String printed = terminal.outputText();
    String warnings = terminal.errorText();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val terminal = Terminal.scripted("Ann", "", "s3cret", "yes", "1", "", "1,2", "7")

    val status = kernel.handle(listOf("app:setup"), terminal)

    val questions = terminal.questions() // the prompts, in order
    val printed = terminal.outputText()
    val warnings = terminal.errorText()
    ```

The layout of a prompt can change, so look for your own question in `questions()` instead of
comparing the whole text. The prompts are not part of `outputText()`, and the answers are never
recorded. Call
`kernel.terminate` too when the test needs your end steps.

## Errors

| Code | When |
|---|---|
| `NO_ANSWER` | A question gets no answer. |
| `BAD_DEFINITION` | The choices of a question are wrong, or a question is given to an argument that is not required. |

An error never holds a typed text. See [Error codes](../reference/error-codes.md).
