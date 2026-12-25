# Diwan Console rules

Diwan Console (`org.aristonis:diwan-console`) is the command library of the Diwan family. A command
is plain data (`CommandSpec`: name, texts, typed inputs) plus a body (`CommandBody`). It runs on
Java 17 or later and on Android 9 (API 28) or later, and its one dependency is
`org.aristonis:diwan-contracts`.

This version defines commands and reads their input. Running them from the terminal comes with a
later part of version 0.1.0. There is no kernel yet and no public way to run a command, so do not
write a `main` method, a runner or a test that pretends to run one.

## Entry points

- `org.aristonis.diwan.console`: `Command`, `CommandSpec`, `CommandBody`, `CommandRun` and the
  abstract `DiwanConsoleException`.
- `org.aristonis.diwan.console.input`: `Argument`, `Option`, `Values` and `ValueType`.
- `org.aristonis.diwan.console.exception`: one exception class per error code.

## Rules

Always:

- Declare each input as a typed constant (`Argument` or `Option`), add it with `input`, and read it
  with `run.get`. There is no signature text and there are no annotations.
- Return the exit status from the body, 0 for success. Keep the state of a run in local variables.
- Make something that is required an argument. An option is never required.
- Keep the object that `shortName` and `description` return: each returns a new one.
- Name commands `group:action`, with one colon at most. A groupId in front, as in `org.acme:install`,
  is a tip for packages that others install.
- Treat an empty list as "nothing was typed", never as "all".
- Tell users to write a value that starts with a dash with the equals form, `--limit=-5`.
- Catch the exception classes (`DiwanConsoleWrongInputException`,
  `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, or
  `DiwanConsoleException` for all three), not the message text.

Never:

- Never keep the state of a run in a field or a captured variable: one command serves many runs.
- Never put typed input or a secret into the message of `run.fail`.
- Never use a mutable object or a secret as a default. A default is shared by every run, and help
  will show it.
- Never declare a reserved option name: `help`, `quiet`, `verbose`, `vv`, `vvv`, `no-interaction`,
  `ansi`, `no-ansi`, `version`, `silent`, `env`, or the short names `h`, `q`, `v`, `n`, `V`.

## Docs

The guides are in https://github.com/diwan-dev/diwan-docs under `docs/en/console/`
(`guides/commands.md`, `guides/input.md`, `errors.md`, `reference/error-codes.md`). They are the
source of truth, and the Javadoc is the exact reference for every type. The skills are
`skills/diwan-console-usage` for writing commands and `skills/diwan-console-report-issue` for
reporting a bug.
