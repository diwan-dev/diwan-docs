# Built-in commands

A kernel brings four commands. They are in `commandNames` and can be called like your own.

| Command | What it does |
|---|---|
| `list` | Lists the commands. It is the default command. |
| `help` | Shows how to use a command. |
| `version` | Shows the name and version of the application. |
| `console:check` | Checks the commands for problems. |

The screens on this page come from an application named `shop`, version 2.4.0, with two commands of
its own: `users:prune`, with the alias `prune`, and `cache:clear`. The screens are results, so a
[quiet](output.md#quiet-and-verbose) run drops them.

## list { #list }

`list` shows the commands without a colon first, then one block for each word before the colon. A
hidden command is not shown, but it still runs. The other names of a command stand in brackets:

```text
shop 2.4.0

Commands:
  help           Shows how to use a command
  list           Lists the commands
  version        Shows the name and version of the application
 cache
  cache:clear    Empty the cache
 console
  console:check  Checks the commands for problems
 users
  users:prune    [prune] Delete old users
```

With the name of a block, `list users` shows only that block:

```text
shop 2.4.0

Commands:
 users
  users:prune  [prune] Delete old users
```

A name that no block has fails with its own message:

```text
diwan.console.UNKNOWN_COMMAND: no command group with that name
```

## help { #help }

`help users:prune` shows how to use one command, from its `CommandSpec`. A section with nothing to
say is left out. Without a command name, `help` shows the list:

```text
Description:
  Delete old users

Usage:
  users:prune [options] [--] [<days>]

Arguments:
  days  Days without a sign-in [default: 30]

Options:
  -d, --dry-run  Only count the users

Aliases:
  prune

Examples:
  users:prune 60 --dry-run

Help:
  Deletes the users that did not sign in for the given number of days.
```

A default is shown when its text can be typed and read back as an equal value. Otherwise it is left
out. A choice is shown with its word.

## version { #version }

`version` shows one line:

```text
shop 2.4.0
```

## The dash words { #dash-words }

| Word | Same as |
|---|---|
| `--help`, `-h` | `help` |
| `--version`, `-V` | `version` |

They are names of the two commands, so `shop --help` shows the list and `shop --version` shows the
version. After the name of a command they are flags: `users:prune --help` shows the help of
`users:prune`, and `users:prune --version` shows the version of the application. The command does
not run. When both are typed, help wins. After `--` they are ordinary words.

Any other word that starts with a dash and stands where the command name belongs, as in
`-v users:prune`, gives a hint:

```text
diwan.console.UNKNOWN_COMMAND: unknown command; flags stand after the command name
```

## console:check { #console-check }

`console:check` looks at every command without running one, the four built-in ones included. An
`ERROR` is a name that two commands claim, or an example that does not work. A `NOTE` is a command
or an input without a description, or names that differ only in letter case. The status is 1 when
there is an error, else 0. A later version can report new kinds of findings. They start as notes, so
an upgrade does not turn a status of 0 into 1.

This output comes from the same application after three more commands were added: `cache:warm`,
whose example has an option that it does not declare, `users:purge`, which also takes the alias
`prune`, and `Cache:Clear`:

```text
ERROR  name "prune" is claimed by 2 commands:
         users:prune (alias)  Delete old users
         users:purge (alias)  Remove every user
ERROR  cache:warm: example "cache:warm --all" does not work: unknown option at position 1; to give it as an argument, write -- after the options, then the word
NOTE   cache:warm: no description
NOTE   cache:warm: input force has no description
NOTE   names Cache:Clear and cache:clear differ only in letter case
2 errors, 3 notes in 5 commands.
```

The last line counts only the commands of your application. The built-in ones are still checked.
With nothing to report, it prints one line:

```text
No problems in 2 commands.
```

The check reads each example given with `CommandSpec.example`. It splits the example at spaces,
expects a name of the command as the first word and reads the other words like typed ones, which
runs the functions of your value types. So write each example as a line that works, with real values
and not placeholders such as `<days>`. An example that holds a quote is skipped, because quotes
belong to the shell. An example may leave out a
[required argument that has a question](questions.md#missing-argument).

## Turn the built-ins off { #without-built-ins }

`withoutBuiltIns()` removes the four commands, their dash words and the help and version flags. The
quiet and verbose words stay, and so do `-n` and `--no-interaction`. The kernel then needs a
`defaultCommand`:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(clear)
            .withoutBuiltIns()
            .defaultCommand("cache:clear")
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(clear)
        .withoutBuiltIns()
        .defaultCommand("cache:clear")
        .build()
    ```
