# Agent rules file

Your project's coding agent reads one rules file at the start of a session: `AGENTS.md` for most agents, `CLAUDE.md` for Claude Code. Add the block below to it. It is a copy of `ai/AGENTS.md` from the code repository, so take the newest copy from there when you upgrade Diwan Console.

## Include it

Paste the block into the file, under its own heading. Or keep a copy of `ai/AGENTS.md` in your repository and reference it from your file. Claude Code reads another file when your `CLAUDE.md` contains an `@ai/AGENTS.md` line.

## The block

````markdown
# Diwan Console rules

Diwan Console (`org.aristonis:diwan-console`) is the command library of the Diwan family. A command
is plain data (`CommandSpec`: name, texts, typed inputs) plus a body (`CommandBody`). It runs on
Java 17 or later and on Android 9 (API 28) or later, and its one dependency is
`org.aristonis:diwan-contracts`.

A `CommandKernel` holds the commands of one application and runs one by its name, from a command
line or from code. `ConsoleMain` is the one line of `main`.

## Entry points

- `org.aristonis.diwan.console`: `ConsoleMain`, `CommandKernel` (with `CommandKernel.Builder`),
  `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `StyledOutput`, `Prompt`, `StartStep`,
  `EndStep`, `AroundStep`, `Registration`, `Verbosity` and the abstract `DiwanConsoleException`.
- `org.aristonis.diwan.console.input`: `Argument`, `Option`, `Values` and `ValueType`.
- `org.aristonis.diwan.console.terminal`: `Terminal`, `ScriptedTerminal` and `Reply`.
- `org.aristonis.diwan.console.config`: `ConsoleConfigFile`.
- `org.aristonis.diwan.console.exception`: one exception class per error code, and the
  reason enums.

## Rules

Always:

- Declare each input as a typed constant (`Argument` or `Option`), add it with `input`, and read it
  with `run.get`. There is no signature text and there are no annotations.
- Return the exit status from the body, 0 for success. Keep the state of a run in local variables.
- Write data to `run.output()`. Write warnings and errors for people to `run.errors()` or with
  `run.styled()`.
- Give a question a default, or take the value from an argument or option, when a script or a
  pipeline runs the command: there, and with `-n`, nobody answers.
- Clear the `char[]` of a secret after use.
- Hand the commands to the builder as objects or as a list, with `add` and `addAll`. There is no
  class scan.
- Open what every command needs in an `aroundCommand` hook, not in each command. In the hook, call
  the command at most once and catch only the failures you report
  (`guides/running.md#around-command`).
- In `main`, call `ConsoleMain.exit(kernel, args)`. Code with its own entry calls
  `kernel.terminate(words, status)` in a `finally` block after `kernel.handle`.
- In a long-running command, watch for a stop with `run.awaitStop`, `isStopRequested` or `onStop`.
- In a command that handles many jobs, register an `onStop` cleanup for each job, check
  `isStopRequested` after `onStop`, and call `remove()` on its `Registration` when the job is done
  (`guides/stopping.md`).
- Test questions with `Terminal.scripted`.
- Make every `example` of a command a line that works, with real values and no placeholders.
- Run `console:check` in the tests or in the build pipeline.
- Make something that is required an argument. An option is never required.
- Keep the object that `shortName` and `description` return: each returns a new one.
- Name commands `group:action`, with one colon at most. A groupId in front, as in `org.acme:install`,
  is a tip for packages that others install.
- Treat an empty list as "nothing was typed", never as "all".
- Tell users to write a value that starts with a dash with the equals form, `--limit=-5`.
- Catch the exception classes (`DiwanConsoleException` for all of this package, `DiwanException`
  for everything `call` throws), not the message text.

Never:

- Never keep the state of a run in a field or a captured variable: one command serves many runs.
- Never write to `System.out` or `System.err` from a command, and never close a writer.
- Never call `System.exit` in a command: return the status.
- Never ask, call a command or wait for it from an `onStop` cleanup.
- Never repeat a key, environment name or default of `ConsoleConfigFile` in application code.
- Never put typed input or a secret into the message of `run.fail`.
- Never give `run.call` or `run.callSilently` a name that was typed: the name is a fixed text.
- Never start a command name or an alias with `console:`. It is kept for the library.
- Never use a mutable object or a secret as a default. A default is shared by every run, and help
  will show it.
- Never declare a reserved option name: `help`, `quiet`, `verbose`, `vv`, `vvv`, `no-interaction`,
  `ansi`, `no-ansi`, `version`, `silent`, `env`, or the short names `h`, `q`, `v`, `n`, `V`.

## Docs

The guides are in https://github.com/diwan-dev/diwan-docs under `docs/en/console/`
(`guides/entry-point.md`, `guides/commands.md`, `guides/input.md`, `guides/running.md`,
`guides/output.md`, `guides/terminal.md`, `guides/questions.md`, `guides/stopping.md`,
`guides/built-in-commands.md`, `reference/configuration.md`, `errors.md`,
`reference/error-codes.md`). They are the source of truth, and the Javadoc is the exact reference
for every type. The skills are `skills/diwan-console-usage` for writing and running commands and
`skills/diwan-console-report-issue` for reporting a bug.
````

## Keep it short

The block is the rules only. Task steps live in the [skills](skills.md), which load when needed. Do not paste the guides into the rules file.

Each rule has a reason and a guide page on [Rules](rules.md).
