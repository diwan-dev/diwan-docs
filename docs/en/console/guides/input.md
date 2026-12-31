# Input

A command takes two kinds of input. An argument is read by its place among the words. An option is
read by its name, such as `--limit`. Each input is an object made once, added to a `CommandSpec`
with `input`, and passed to `run.get` to read its value. `Argument`, `Option` and `Values` are in
the package `org.aristonis.diwan.console.input`.

## Arguments

| Factory | What the user types | `run.get` gives |
|---|---|---|
| `Argument.required(name, type)` | The word. It must be given. | `T` |
| `Argument.value(name, type, default)` | The word, or nothing. | `T`, the default when not typed |
| `Argument.optional(name, type)` | The word, or nothing. | `Optional<T>` |
| `Argument.list(name, type)` | Any number of words. | `List<T>` |

=== "Java"

    ```java
    Argument<String> source = Argument.required("source", Values.text());
    Argument<Integer> days = Argument.value("days", Values.integer(), 30);
    Argument<Optional<String>> reason = Argument.optional("reason", Values.text());
    Argument<List<String>> extra = Argument.list("extra", Values.text());
    ```

=== "Kotlin"

    ```kotlin
    val source = Argument.required("source", Values.text())
    val days = Argument.value("days", Values.integer(), 30)
    val reason = Argument.optional("reason", Values.text())
    val extra = Argument.list("extra", Values.text())
    ```

A list argument must be the last argument. A required argument cannot follow one that can be left
out.

## Options

| Factory | What the user types | `run.get` gives |
|---|---|---|
| `Option.flag(name)` | The option, without a value. | `Boolean` |
| `Option.value(name, type, default)` | The option with a value, or nothing. | `T`, the default when not typed |
| `Option.optional(name, type)` | The option with a value, or nothing. | `Optional<T>` |
| `Option.list(name, type)` | The option with a value, any number of times. | `List<T>` |

An option is never required: an input that must be given is an argument. `shortName` adds a
one-character name, and `description` adds a text. Each returns a new object that reads the same
value, so keep the one you get:

=== "Java"

    ```java
    Option<Boolean> dryRun = Option.flag("dry-run").shortName('d');
    Option<Integer> limit = Option.value("limit", Values.integer(), 100).shortName('l');
    Option<Optional<String>> owner = Option.optional("owner", Values.text());
    Option<List<String>> tags = Option.list("tag", Values.text())
            .description("Only users with this tag");
    ```

=== "Kotlin"

    ```kotlin
    val dryRun = Option.flag("dry-run").shortName('d')
    val limit = Option.value("limit", Values.integer(), 100).shortName('l')
    val owner = Option.optional("owner", Values.text())
    val tags = Option.list("tag", Values.text())
        .description("Only users with this tag")
    ```

An input name is lower-case ASCII letters and digits with single dashes, and it starts with a
letter. A short name is one ASCII letter or digit. Two inputs of one command cannot have the same
name, and two options cannot have the same short name.

## Read the values

`run.get` gives the value in the type of the input. Every value is read before the body runs:

=== "Java"

    ```java
    CommandBody body = run -> {
        boolean isDryRun = run.get(dryRun);
        int max = run.get(limit);
        Optional<String> ownerName = run.get(owner);
        List<String> tagNames = run.get(tags);
        return 0;
    };
    ```

=== "Kotlin"

    ```kotlin
    val body = CommandBody { run ->
        val isDryRun = run.get(dryRun)
        val max = run.get(limit)
        val ownerName = run.get(owner)
        val tagNames = run.get(tags)
        0
    }
    ```

Only an input that was not typed counts as missing: 0 and the empty text are values.

An empty list means that nothing was typed. Never treat it as "all".

A default is one object, shared by every run, so it must be immutable. The
[help screen](built-in-commands.md#help) shows it, so it is never a place for a secret. A `null`
default is a definition error.

## Value types

A value type turns one typed word into a value. `Values` makes these:

| Factory | Value | Accepts |
|---|---|---|
| `text()` | `String` | The word as typed, the empty text too. |
| `integer()` | `Integer` | ASCII digits with an optional leading minus, in the range of `int`. |
| `longNumber()` | `Long` | The same form, in the range of `long`. |
| `decimal()`, `decimal(maxLength)` | `BigDecimal` | An optional minus, digits and at most one point with digits on both sides. |
| `choice(constants...)` | your enum | The word of one of the given constants. |
| `of(label, reader)` | your type | What your function reads. |

=== "Java"

    ```java
    Argument<String> title = Argument.required("title", Values.text());
    Option<Integer> retries = Option.value("retries", Values.integer(), 3);
    Option<Optional<Long>> afterId = Option.optional("after-id", Values.longNumber());
    Option<BigDecimal> rate = Option.value("rate", Values.decimal(), new BigDecimal("1.5"));
    Argument<BigDecimal> price = Argument.required("price", Values.decimal(12));
    ```

=== "Kotlin"

    ```kotlin
    val title = Argument.required("title", Values.text())
    val retries = Option.value("retries", Values.integer(), 3)
    val afterId = Option.optional("after-id", Values.longNumber())
    val rate = Option.value("rate", Values.decimal(), BigDecimal("1.5"))
    val price = Argument.required("price", Values.decimal(12))
    ```

Numbers refuse the empty text, a plus sign, spaces and exponents such as `1e3`. A decimal keeps the
scale as typed. `decimal()` accepts at most `Values.DEFAULT_MAX_DECIMAL_LENGTH` (1000) characters,
the minus and the point included; `decimal(maxLength)` sets another limit, at least 1.

## Choose from an enum

The word of a constant is its name in lower case with dashes for underscores, the same under every
system language: `DARK_BLUE` is typed as `dark-blue`. The word is matched exactly. You pass the
constants you accept, in the order to show them:

=== "Java"

    ```java
    enum Color { DARK_BLUE, LIGHT_PINK }

    Option<Color> color = Option.value(
            "color",
            Values.choice(Color.DARK_BLUE, Color.LIGHT_PINK), // typed as dark-blue or light-pink
            Color.DARK_BLUE);
    ```

=== "Kotlin"

    ```kotlin
    enum class Color { DARK_BLUE, LIGHT_PINK }

    val color = Option.value(
        "color",
        Values.choice(Color.DARK_BLUE, Color.LIGHT_PINK), // typed as dark-blue or light-pink
        Color.DARK_BLUE
    )
    ```

`choice` needs at least one constant, and each constant must give a different word that has the
form of an input name. The default of a choice must be one of the constants you pass, else it is a
definition error.

## Your own type

`Values.of` takes a short label, which the error message shows, and a function that reads one word.
The function may throw. A `null` result is wrong input:

=== "Java"

    ```java
    Option<Optional<LocalDate>> since =
            Option.optional("since", Values.of("date", LocalDate::parse));
    ```

=== "Kotlin"

    ```kotlin
    val since = Option.optional("since", Values.of("date") { text -> LocalDate.parse(text) })
    ```

A value type is shared by every run and thread, so it keeps no state. It does no slow or outside
work, such as reading a file or calling a service. When it fails, the error keeps only the class
name of its exception, never the message. An `Error` passes through, and an interrupt of the thread
is kept.

## How typed words are read

Words are taken as they arrive: no quotes are removed, nothing is trimmed and no file pattern is
expanded. A word that starts with a dash and has more after it is an option; a lone dash is an
argument. Options may stand before or after the arguments.

Some words belong to the run and are not read as inputs before `--`: the
[quiet and verbose words](output.md#quiet-and-verbose), `-n` and `--no-interaction`
([nobody to answer](questions.md#nobody)) and the
[help and version flags](built-in-commands.md#dash-words).

| The user types | Result |
|---|---|
| `--limit=5` or `--limit 5` | The value of `limit` is 5. |
| `-l 5` | The same, with the short name. |
| `--limit -5` | Wrong input: a value that starts with a dash needs `--limit=-5`. |
| `--limit=-5` | The value of `limit` is -5. |
| `--name=a=b` | The value is `a=b`: the split is at the first `=`. |
| `-- -5` | Two dashes end the options, so `-5` is an argument. |

A short name can be a digit, so `-5` alone is read as an option. To give it as an argument, type
two dashes before it. The two dashes go after the options, because every word after them is an
argument.

These are wrong input:

- An option that the command does not declare, or more arguments than it takes.
- A required argument that is not given.
- A flag with a value, or an option without its value.
- Joined short options such as `-dl`, and a value attached to a short option such as `-l5`. Give
  each one as its own word.
- An option or a flag typed twice. The short and the long form are the same option. A list option
  may repeat, and it keeps the typed order.
- A value that the value type does not accept.
- A word that holds the Unicode replacement character U+FFFD: a character was lost before the word
  arrived.

## Ask for a missing argument { #ask-when-missing }

A required argument can carry a question, which is asked when the user typed no value:
`Argument.required("id", Values.integer()).askWhenMissing("Which user?")`. See
[Questions](questions.md#missing-argument).

## Reserved names

An option cannot use these names, which are kept for the library. Declaring one is a definition
error.

| Long names | Short names |
|---|---|
| `help`, `quiet`, `verbose`, `vv`, `vvv`, `no-interaction`, `ansi`, `no-ansi`, `version`, `silent`, `env` | `h`, `q`, `v`, `n`, `V` |

## Errors

A wrong definition raises `DiwanConsoleBadDefinitionException` when it is made, and so does
`run.get` with an input that the command does not hold. Words that do not fit raise
`DiwanConsoleWrongInputException`. It names the declared inputs and the position, never what was
typed. See [Errors](../errors.md) and [Error codes](../reference/error-codes.md).
