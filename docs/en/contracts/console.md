# Console

`ConsoleKernel` is the contract of the entry that runs named commands for one application. A Diwan
library or your own code calls it to run a command by name, either from code with `call` or from
the command line with `handle`. You implement the kernel once for your application, and every
caller sees the same rules for names, arguments, output, exit status and errors.

The type lives in package `org.aristonis.diwan.contracts.console`. This page describes the contract
only. The contracts jar has no kernel, no command type and no dependency of its own for this.

The contract names no platform. The same kernel type serves a console entry, a queue worker, a
server or an Android app. The exit status belongs to the entry point, never to the kernel.

## The members

| Member | What it does |
|---|---|
| `void bootstrap()` | Prepares the application and registers the commands. It runs once per kernel. |
| `int handle(List<String> arguments, PrintWriter output)` | Runs the command named by the first token and returns its exit status. Starts one unit of work. |
| `int call(String command, List<String> arguments, PrintWriter output)` | Runs the named command from code and returns its exit status. |
| `List<String> commandNames()` | Lists every name that `call` accepts, aliases included, in `String.compareTo` order. |
| `void terminate(List<String> arguments, int status)` | Ends the unit of work that a `handle` run started. |
| `int DEFAULT_MAX_CALL_DEPTH` | The default limit of nested command calls: 16. |
| `int maxCallDepth()` | The nested-call limit this kernel really uses. Default method that returns `DEFAULT_MAX_CALL_DEPTH`, also before bootstrap, unless the implementation read its key when it was built. |

Read `maxCallDepth()`, not the constant, for the limit in force. The constant is a compile-time
value copied into the class files of its callers, so changing it is a breaking change.

## The rules

Every implementation follows these rules.

**Lookup.** The name must equal a registered name or alias exactly. It is case-sensitive, not
trimmed, not abbreviated and never compiled as a pattern. A prefix or another case is an unknown
command.

**Tokens.** Arguments are the tokens of a `List<String>`. The first token of `handle` is the command
name. The name of `call` is a separate parameter, and its list holds only the tokens after the name.
No arguments is `List.of()`. An empty list in `handle` runs the documented default command of your
implementation, and the status rules still hold.

**Copy.** The list is copied once on entry. Later changes by the caller are not seen, and the kernel
keeps no reference to the list.

**Nulls.** A null command, list, element or writer throws `NullPointerException` before bootstrap and
before any unit starts.

**Writer.** Output goes only to the writer of the caller. The kernel keeps no last-output state and
has no `output()` method. It flushes the writer before it returns, on success, on failure and also when an `Error`
propagates. A failed write does not change the status: `PrintWriter.checkError` is not read for it.
It never closes the writer and never stores it. A unit changes no default `Locale`, no `user.timezone`,
no system property, and neither standard output nor standard error.

**Status.** The status is from 0 to 255, and 0 means success only. A failure that the kernel reports is
1. A parent process on POSIX sees only 8 bits, and Windows has a 32-bit code with 259 to avoid, so a
command status outside 0 to 255 is reported as 1. It is never clamped and never masked, so 256 is
not 0. This holds in `handle` and in `call`. `terminate` receives the status that `handle` returns.

**Throwable policy.**

| Method | `DiwanException` | Other `Exception` | `Error` |
|---|---|---|---|
| `handle` | status 1, not thrown | status 1, not thrown | propagates |
| `call` | passes unchanged | wrapped as a `DiwanException` with `DiwanCoreErrorCode.UNKNOWN` | propagates |

The wrapper holds the context key `causeType` with the class name of the cause only, keeps the
cause, and has no value in its message. This applies to a failure of the command and to a failure of
bootstrap. When the `Exception` is an `InterruptedException`, the kernel sets the interrupt flag of the
current thread again before it reports: status 1 in `handle`, the wrapped `DiwanException` in `call`.

**Unknown command.** `call` throws a `DiwanException` of kind `ErrorKind.USAGE` with no foreign
cause. `handle` returns status 1 and does not throw. The contract names no code for it: the package
that implements the kernel owns the code and the wording of the message. A caller that needs the exact case matches
`ErrorCode.code()`.

**Failure is never silent.** Every `Exception` that `handle` turns into status 1 is reported to the
writer of the caller as one line free of the arguments after the command word. The line is the message of a
`DiwanException`, or only the class name of any other `Exception`. The status is never the only
trace.

**Privacy.** No error text and no text the kernel writes holds an argument after the command word. How
an unknown command is coded and worded belongs to the implementing package. No message carries
values. The message of a foreign exception is never copied, only its class name in `causeType`. The
kept cause is the caller's to log, and the kernel never writes it.

**Bootstrap.** The whole step runs once per kernel. A second call after success does nothing. A second
caller that arrives while the first is working waits and returns only after the first has finished,
so no caller sees a half-ready kernel. A failed bootstrap is final for that kernel object: every
later call throws again (`handle` returns 1 again), and no new attempt is made. To retry, make a new
kernel. When bootstrap fails, every waiting caller is released with the same failure. A call to
`bootstrap`, `handle`, `call` or `commandNames` from the thread that runs bootstrap throws a
`DiwanException` of kind `USAGE` at once (`handle` returns 1) and never waits for itself. `handle`,
`call` and `commandNames` run bootstrap themselves, so an explicit call is optional. `terminate`
does not.

**Nesting and the depth limit.** `handle` and `call` are one unit each. A call made from inside a
running command on the same thread is nested. It stays in the outer unit, with no second bootstrap
and no second `terminate`. A `handle` made from inside a command counts as a nested call. The top-level
`handle` or `call` is level 1, so a limit of n lets n levels run and level n+1 throws. The depth is
counted per thread and is restored after each call, even a failed one. A unit and its depth belong to
the thread that started them. Work handed to another thread is not nested: a call there is a new
top-level call. A call past the limit throws a `DiwanException` of kind `USAGE` whose message names
the effective limit, not the constant.

An implementation may read its own limit from a key of its own configuration through `ConfigSource`.
The implementing package documents that key and whether it reads the key at construction or at
bootstrap. This contract documents no key. The value is at least 1. A value below 1 or not a number
fails bootstrap with a `DiwanException` of kind `CONFIG`, with no fallback to the default and no
argument text in the message.

**Terminate.** `terminate` ends one unit. It is not an application shutdown, and a hard kill gives no
run at all. The entry code calls it in a `finally` block after `handle`, with the status `handle`
returned, or 1 when an `Error` left `handle`. The entry code then exits with the status or, after an
`Error` left `handle`, lets the `Error` go on after `terminate`. `handle` does not call it, and a `call` is not followed
by it. It runs on the thread that called `handle`. A unit never relies on it for durable state.
It does nothing when no unit ran, so `terminate(null, status)` after a `handle` that refused its input
never hides the `NullPointerException`. It does not run bootstrap. An `Exception` inside it stays
inside: the remaining end steps still run, and the implementation reports it and never drops it
silently. An `Error` propagates.

**Thread safety.** Implementations are thread-safe. Many threads may call `handle`, `call` and
`commandNames` on one kernel at once. The outputs of concurrent calls never mix.

**No global state.** No per-call data, such as the last output, a start time or a lazily built object,
lives in a field. The kernel lives as long as the application, and one kernel serves units one
after another or at once.

## Run a command from code

`call` is for code that runs a command by name. The tokens do not include the name. The example
catches the `DiwanException` of an unknown command and reads its kind:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.io.StringWriter;
    import java.util.List;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    final class Reports {

        static String run(ConsoleKernel kernel) {
            StringWriter text = new StringWriter();
            PrintWriter output = new PrintWriter(text);
            try {
                int status = kernel.call("report", List.of("2026"), output);
                return status + ": " + text;
            } catch (DiwanException e) {
                if (e.errorCode().kind() == ErrorKind.USAGE) {
                    return "unknown command or nesting too deep";
                }
                throw e;
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import java.io.StringWriter
    import org.aristonis.diwan.contracts.console.ConsoleKernel
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorKind

    class Reports {

        fun run(kernel: ConsoleKernel): String {
            val text = StringWriter()
            val output = PrintWriter(text)
            try {
                val status = kernel.call("report", listOf("2026"), output)
                return "$status: $text"
            } catch (e: DiwanException) {
                if (e.errorCode().kind() == ErrorKind.USAGE) {
                    return "unknown command or nesting too deep"
                }
                throw e
            }
        }
    }
    ```

## Run from the command line

The entry point calls `handle` with all tokens, calls `terminate` in a `finally` block, and exits
with the status. After an `Error` left `handle`, it lets the `Error` go on after `terminate`. It starts with status 1, so an `Error` that leaves `handle` still gives `terminate`
the status 1. The entry never closes the writer, because the kernel already flushed it:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.List;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;

    final class Main {

        static void run(ConsoleKernel kernel, String[] args) {
            PrintWriter output = new PrintWriter(System.out);
            List<String> arguments = List.of(args);
            int status = 1;
            try {
                status = kernel.handle(arguments, output);
            } finally {
                kernel.terminate(arguments, status);
            }
            System.exit(status);
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import kotlin.system.exitProcess
    import org.aristonis.diwan.contracts.console.ConsoleKernel

    object Main {

        fun run(kernel: ConsoleKernel, args: Array<String>) {
            val output = PrintWriter(System.out)
            val arguments = args.toList()
            var status = 1
            try {
                status = kernel.handle(arguments, output)
            } finally {
                kernel.terminate(arguments, status)
            }
            exitProcess(status)
        }
    }
    ```

## Implement it

The example below is a small kernel that follows the rules above. Its commands are lambdas in a map,
its default command is `list`, and it has no bootstrap work and no end steps. It owns two codes of
kind `USAGE`, one for an unknown command and one for nesting that is too deep. A real
implementation adds its own commands, its own configuration and its own end steps:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.List;
    import java.util.Map;
    import java.util.Objects;
    import java.util.Set;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;
    import org.aristonis.diwan.contracts.error.DiwanCoreErrorCode;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorCode;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    enum AppErrorCode implements ErrorCode {
        UNKNOWN_COMMAND,
        TOO_DEEP;

        @Override
        public String namespace() {
            return "app";
        }

        @Override
        public String caseName() {
            return name();
        }

        @Override
        public ErrorKind kind() {
            return ErrorKind.USAGE;
        }

        @Override
        public Set<String> contextKeys() {
            return Set.of();
        }
    }

    final class AppException extends DiwanException {

        AppException(ErrorCode code, String message, Map<String, Object> context) {
            super(code, message, context);
        }

        AppException(ErrorCode code, String message, Map<String, Object> context, Throwable cause) {
            super(code, message, context, cause);
        }
    }

    final class AppKernel implements ConsoleKernel {

        interface Command {
            int run(List<String> arguments, PrintWriter output) throws Exception;
        }

        private static final int MAX_STATUS = 255;
        private static final String DEFAULT_COMMAND = "list";

        private final Map<String, Command> commands;
        private final ThreadLocal<Integer> depth = ThreadLocal.withInitial(() -> 0);

        AppKernel(Map<String, Command> commands) {
            this.commands = Map.copyOf(commands);
        }

        @Override
        public void bootstrap() {
        }

        @Override
        public int handle(List<String> arguments, PrintWriter output) {
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            String name = tokens.isEmpty() ? DEFAULT_COMMAND : tokens.get(0);
            List<String> rest = tokens.isEmpty() ? tokens : tokens.subList(1, tokens.size());
            try {
                return call(name, rest, output);
            } catch (DiwanException e) {
                output.println(e.getMessage());
                return 1;
            } finally {
                output.flush();
            }
        }

        @Override
        public int call(String command, List<String> arguments, PrintWriter output) {
            Objects.requireNonNull(command, "command");
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            int level = depth.get();
            if (level >= maxCallDepth()) {
                throw new AppException(
                        AppErrorCode.TOO_DEEP, "more than " + maxCallDepth() + " nested calls", Map.of());
            }
            Command found = commands.get(command);
            if (found == null) {
                throw new AppException(AppErrorCode.UNKNOWN_COMMAND, "unknown command", Map.of());
            }
            depth.set(level + 1);
            try {
                int status = found.run(tokens, output);
                return status < 0 || status > MAX_STATUS ? 1 : status;
            } catch (DiwanException e) {
                throw e;
            } catch (Exception e) {
                if (e instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                }
                throw new AppException(
                        DiwanCoreErrorCode.UNKNOWN,
                        "unexpected failure",
                        Map.of("causeType", e.getClass().getName()),
                        e);
            } finally {
                depth.set(level);
                output.flush();
            }
        }

        @Override
        public List<String> commandNames() {
            return commands.keySet().stream().sorted().toList();
        }

        @Override
        public void terminate(List<String> arguments, int status) {
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.PrintWriter
    import org.aristonis.diwan.contracts.console.ConsoleKernel
    import org.aristonis.diwan.contracts.error.DiwanCoreErrorCode
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    enum class AppErrorCode : ErrorCode {
        UNKNOWN_COMMAND,
        TOO_DEEP;

        override fun namespace(): String = "app"

        override fun caseName(): String = name

        override fun kind(): ErrorKind = ErrorKind.USAGE

        override fun contextKeys(): Set<String> = emptySet()
    }

    class AppException : DiwanException {

        constructor(code: ErrorCode, message: String, context: Map<String, Any>) :
            super(code, message, context)

        constructor(code: ErrorCode, message: String, context: Map<String, Any>, cause: Throwable) :
            super(code, message, context, cause)
    }

    fun interface Command {
        fun run(arguments: List<String>, output: PrintWriter): Int
    }

    class AppKernel(commands: Map<String, Command>) : ConsoleKernel {

        private val commands: Map<String, Command> = commands.toMap()
        private val depth: ThreadLocal<Int> = ThreadLocal.withInitial { 0 }

        override fun bootstrap() {
        }

        override fun handle(arguments: List<String>, output: PrintWriter): Int {
            val tokens = arguments.toList()
            val name = if (tokens.isEmpty()) DEFAULT_COMMAND else tokens[0]
            val rest = if (tokens.isEmpty()) tokens else tokens.subList(1, tokens.size)
            try {
                return call(name, rest, output)
            } catch (e: DiwanException) {
                output.println(e.message)
                return 1
            } finally {
                output.flush()
            }
        }

        override fun call(command: String, arguments: List<String>, output: PrintWriter): Int {
            val tokens = arguments.toList()
            val level: Int = depth.get()
            if (level >= maxCallDepth()) {
                throw AppException(
                    AppErrorCode.TOO_DEEP,
                    "more than ${maxCallDepth()} nested calls",
                    emptyMap<String, Any>(),
                )
            }
            val found = commands[command]
                ?: throw AppException(
                    AppErrorCode.UNKNOWN_COMMAND,
                    "unknown command",
                    emptyMap<String, Any>(),
                )
            depth.set(level + 1)
            try {
                val status = found.run(tokens, output)
                return if (status < 0 || status > MAX_STATUS) 1 else status
            } catch (e: DiwanException) {
                throw e
            } catch (e: Exception) {
                if (e is InterruptedException) Thread.currentThread().interrupt()
                throw AppException(
                    DiwanCoreErrorCode.UNKNOWN,
                    "unexpected failure",
                    mapOf<String, Any>("causeType" to e.javaClass.name),
                    e,
                )
            } finally {
                depth.set(level)
                output.flush()
            }
        }

        override fun commandNames(): List<String> = commands.keys.sorted()

        override fun terminate(arguments: List<String>?, status: Int) {
        }

        private companion object {
            const val MAX_STATUS = 255
            const val DEFAULT_COMMAND = "list"
        }
    }
    ```

The example sorts with `sorted()`, which uses the natural `String` order and no locale, as the
contract requires. A kernel that is bootstrapped from several threads needs a lock or a holder
class around its own bootstrap work, because the contract asks that a second caller waits for the
first.

## What is not in contracts

`ConsoleKernel` is only the entry that runs a command by name. The contracts jar does not hold:

- a queue, or any way to run a command later or on another thread;
- an application type that owns the kernel, the configuration and the providers;
- a lock that lets only one copy of a command run at a time;
- a way to ask the user for a missing argument;
- a command type. The commands are yours, and a Diwan package that offers commands defines its own
  type for them;
- an error code for an unknown command or for nesting that is too deep. The package that implements
  the kernel owns those codes.

## See also

- [Errors](errors.md) for `DiwanException`, `ErrorKind` and the error codes.
- [Config](config.md) for `ConfigSource`, the way an implementation reads its depth-limit key.
