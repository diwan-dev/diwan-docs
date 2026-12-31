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
| `int handle(List<String> arguments, PrintWriter output, PrintWriter errors)` | Runs the command named by the first token and returns its exit status. Starts one unit of work. |
| `int handle(List<String> arguments, PrintWriter output)` | Default method: `handle` with `output` as both writers. |
| `int call(String command, List<String> arguments, PrintWriter output, PrintWriter errors)` | Runs the named command from code and returns its exit status. |
| `int call(String command, List<String> arguments, PrintWriter output)` | Default method: `call` with `output` as both writers. |
| `List<String> commandNames()` | Lists every name that `call` accepts, aliases included, in `String.compareTo` order. |
| `void terminate(List<String> arguments, int status)` | Ends the unit of work that a `handle` run started. |
| `int DEFAULT_MAX_CALL_DEPTH` | The default limit of nested command calls: 16. |
| `int maxCallDepth()` | The nested-call limit this kernel really uses. Default method that returns `DEFAULT_MAX_CALL_DEPTH`, also before bootstrap, unless the implementation read its key when it was built. |

You implement the two forms that take `errors`. An implementation that overrides a one-writer form
keeps the result of its default.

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

**Writers.** A run has two writers, both of the caller: `output` for the result of the command and
`errors` for warnings and errors. The command receives both, and the kernel writes the text
of a run nowhere else.
The kernel keeps no last-output state and has no `output()` method. It flushes both writers before
it returns, on success, on failure and also when an `Error` propagates. It never closes or stores
either one. A failed write on either writer does not change the status: `PrintWriter.checkError` is
not read for it. Both parameters may be the same writer, and its text then keeps the order it was
written in. Between two different writers no order is promised. The one-writer forms of `handle` and
`call` pass their writer as both. `terminate` has no writer. A unit changes no default `Locale`, no
`user.timezone`, no system property, and neither standard output nor standard error.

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

**Failure is never silent.** Every `Exception` that `handle` turns into status 1 is reported to
`errors` as one line free of the arguments after the command word, and never to `output`. The line
is the message of a `DiwanException`, or only the class name of any other `Exception`. Each line
break in the message (`\r\n`, `\r` or `\n`) is written as one space. The status is
never the only trace. `call` reports a failure by throwing, so the kernel writes no line for it.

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
and no second `terminate`, and it writes to the writers it is given. A `handle` made from inside a command counts as a nested call. The top-level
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
`commandNames` on one kernel at once. The texts of concurrent
calls that were given different writers never mix. A writer you share between concurrent calls
receives their text interleaved.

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

`call` above takes one writer, so warnings of the command land in the same text as its result. Pass
a second writer to keep them apart.

## Run from the command line

The entry point calls `handle` with all tokens, calls `terminate` in a `finally` block, and exits
with the status. After an `Error` left `handle`, it lets the `Error` go on after `terminate`. It starts with status 1, so an `Error` that leaves `handle` still gives `terminate`
the status 1. The entry gives `handle` a writer on `System.out` and one on `System.err`. It never
closes them, because the kernel already flushed both:

=== "Java"

    ```java
    import java.io.PrintWriter;
    import java.util.List;
    import org.aristonis.diwan.contracts.console.ConsoleKernel;

    final class Main {

        static void run(ConsoleKernel kernel, String[] args) {
            PrintWriter output = new PrintWriter(System.out);
            PrintWriter errors = new PrintWriter(System.err);
            List<String> arguments = List.of(args);
            int status = 1;
            try {
                status = kernel.handle(arguments, output, errors);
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
            val errors = PrintWriter(System.err)
            val arguments = args.toList()
            var status = 1
            try {
                status = kernel.handle(arguments, output, errors)
            } finally {
                kernel.terminate(arguments, status)
            }
            exitProcess(status)
        }
    }
    ```

## Keep the output clean

A script that runs the entry above can read the result of a command from standard output, because
the failure line of `handle` and the warnings go to standard error:

```sh
if ! java -jar app.jar report 2026 > report.txt 2> report.log; then
    cat report.log >&2
    exit 1
fi
```

`report.txt` holds only what the command wrote to `output`. The one-writer form is enough when one
reader takes all the text, such as a person or a test that captures everything.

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
            int run(List<String> arguments, PrintWriter output, PrintWriter errors) throws Exception;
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
        public int handle(List<String> arguments, PrintWriter output, PrintWriter errors) {
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            Objects.requireNonNull(errors, "errors");
            String name = tokens.isEmpty() ? DEFAULT_COMMAND : tokens.get(0);
            List<String> rest = tokens.isEmpty() ? tokens : tokens.subList(1, tokens.size());
            try {
                return call(name, rest, output, errors);
            } catch (DiwanException e) {
                errors.println(e.getMessage().replaceAll("\\r\\n|\\r|\\n", " "));
                return 1;
            } finally {
                output.flush();
                errors.flush();
            }
        }

        @Override
        public int call(
                String command, List<String> arguments, PrintWriter output, PrintWriter errors) {
            Objects.requireNonNull(command, "command");
            List<String> tokens = List.copyOf(arguments);
            Objects.requireNonNull(output, "output");
            Objects.requireNonNull(errors, "errors");
            int level = depth.get();
            try {
                if (level >= maxCallDepth()) {
                    throw new AppException(
                            AppErrorCode.TOO_DEEP,
                            "more than " + maxCallDepth() + " nested calls",
                            Map.of());
                }
                Command found = commands.get(command);
                if (found == null) {
                    throw new AppException(AppErrorCode.UNKNOWN_COMMAND, "unknown command", Map.of());
                }
                depth.set(level + 1);
                int status = found.run(tokens, output, errors);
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
                errors.flush();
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
        fun run(arguments: List<String>, output: PrintWriter, errors: PrintWriter): Int
    }

    class AppKernel(commands: Map<String, Command>) : ConsoleKernel {

        private val commands: Map<String, Command> = commands.toMap()
        private val depth: ThreadLocal<Int> = ThreadLocal.withInitial { 0 }

        override fun bootstrap() {
        }

        override fun handle(arguments: List<String>, output: PrintWriter, errors: PrintWriter): Int {
            val tokens = arguments.toList()
            val name = if (tokens.isEmpty()) DEFAULT_COMMAND else tokens[0]
            val rest = if (tokens.isEmpty()) tokens else tokens.subList(1, tokens.size)
            try {
                return call(name, rest, output, errors)
            } catch (e: DiwanException) {
                errors.println(e.message.orEmpty().replace(Regex("\\r\\n|\\r|\\n"), " "))
                return 1
            } finally {
                output.flush()
                errors.flush()
            }
        }

        override fun call(
            command: String,
            arguments: List<String>,
            output: PrintWriter,
            errors: PrintWriter,
        ): Int {
            val tokens = arguments.toList()
            val level: Int = depth.get()
            try {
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
                val status = found.run(tokens, output, errors)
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
                errors.flush()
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

## Test your own kernel

If you write your own `ConsoleKernel`, the contract test kit `KernelContract` checks it against
every rule above. It is plain Java. A broken rule is an `AssertionError`, so any test framework can
run it, and it needs no extra dependency. It is composition and not a base class to extend. It
lives in the test artifact `org.aristonis:diwan-contracts-testing`, in the same version as the
contracts jar. Add it in test scope, as shown on [Message bag](message-bag.md#test-your-own-bag).
The runtime jar never holds the kit.

The kit runs 60 checks, named `kernel.<group>.<rule>`. `verifyAll()` runs 59 of them and leaves
out `kernel.locale.turkishLookup`, which sets the JVM default locale. `checks()` returns all 60,
one `ContractCheck` per rule, with `name()` and `run()`.

### The fixture

You give the kit a factory. Each check builds its own kernels from the factory, with a new
`KernelFixture`, and the factory returns a new kernel built from that fixture. A check may call the
factory more than once. The fixture has these members:

| Member | What your factory does with it |
|---|---|
| `Map<String, KitCommand> commands()` | Registers every entry in the kernel, under its name. The map keeps insertion order and is never empty. |
| `Map<String, String> aliases()` | Registers every entry as an alternative name. Each value is a key of `commands()`. |
| `String defaultCommand()` | Sets it as the command that an empty argument list runs. It is a key of `commands()`. |
| `void bootstrapStep()` | Calls it once inside the kernel's own bootstrap work, never in the constructor. |
| `void endStep(List<String> arguments, int status)` | Calls it from the kernel's own `terminate`. |

A `KitCommand` has one method, `int run(List<String> arguments, PrintWriter output,
PrintWriter errors) throws Exception`. Your adapter passes it both writers of the run. The kit writes every body. The names are built at run time, so a kernel cannot pass by
knowing a fixed name. You call the fixture and do not implement it; members may be added later as
default methods.

The factory must return a new kernel on every call. It must not bootstrap the kernel and must not
run a command before it returns. A factory that does fails the check that asked for the kernel.

Register only the commands and aliases of the fixture, and turn off the commands your kernel brings
itself, such as `list` and `help`: the kit expects `commandNames()` to hold exactly the registered
names.

Because `KitCommand.run` declares `throws Exception`, a command body in your kernel that does not
declare it needs an adapter, as in the example below: it rethrows a `RuntimeException` or an
`Error` as it is and wraps a checked `Exception`. A body that declares `throws Exception` can take
`command::run` directly. Pass the bootstrap step as `fixture::bootstrapStep`, never as
`fixture.bootstrapStep()`.

### Call the kit

The example below uses `MyKernel`, a kernel of your own. Its `register` takes a command body that
does not declare `throws Exception`, so the Java factory adapts each `KitCommand`. The factory registers the entries of `commands()` and `aliases()`,
sets the default command, and wires `bootstrapStep()` and `endStep(...)` into the kernel. The test
ends with `verifyAll()`:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.console.KernelContract;
    import org.junit.jupiter.api.Test;

    class MyKernelContractTest {

        static KernelContract kit() {
            return new KernelContract(fixture -> {
                MyKernel kernel = new MyKernel();
                fixture.commands().forEach((name, command) ->
                        kernel.register(name, (arguments, output, errors) -> {
                            try {
                                return command.run(arguments, output, errors);
                            } catch (RuntimeException | Error e) {
                                throw e;
                            } catch (Exception e) {
                                throw new IllegalStateException(e);
                            }
                        }));
                fixture.aliases().forEach(kernel::alias);
                kernel.setDefault(fixture.defaultCommand());
                kernel.onBootstrap(fixture::bootstrapStep);
                kernel.onTerminate(fixture::endStep);
                return kernel;
            });
        }

        @Test
        void followsTheKernelContract() {
            kit().verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.console.KernelContract
    import org.junit.jupiter.api.Test

    class MyKernelContractTest {

        fun kit() = KernelContract { fixture ->
            val kernel = MyKernel()
            fixture.commands().forEach { (name, command) ->
                kernel.register(name) { arguments, output, errors ->
                    command.run(arguments, output, errors)
                }
            }
            fixture.aliases().forEach { (alias, name) -> kernel.alias(alias, name) }
            kernel.setDefault(fixture.defaultCommand())
            kernel.onBootstrap { fixture.bootstrapStep() }
            kernel.onTerminate { arguments, status -> fixture.endStep(arguments, status) }
            kernel
        }

        @Test
        fun followsTheKernelContract() {
            kit().verifyAll()
        }
    }
    ```

`verifyAll()` does not stop at the first broken rule. Its error lists every broken rule by name,
one per line, and attaches each failure as a suppressed error. To report each rule on its own, make
one test per element of `checks()`, named by `name()`.

### The locale check

The check `kernel.locale.turkishLookup` sets the JVM default locale for the whole process to prove
that command names are matched the same way in every locale, and restores it afterwards. Run it on
its own, never in parallel with tests that depend on the default locale. With JUnit, hold the
locale lock:

=== "Java"

    ```java
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.parallel.ResourceLock;
    import org.junit.jupiter.api.parallel.Resources;

    class MyKernelLocaleTest {

        @Test
        @ResourceLock(Resources.LOCALE)
        void matchesNamesInEveryLocale() {
            MyKernelContractTest.kit().checks().stream()
                    .filter(check -> check.name().equals("kernel.locale.turkishLookup"))
                    .forEach(check -> check.run());
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.parallel.ResourceLock
    import org.junit.jupiter.api.parallel.Resources

    class MyKernelLocaleTest {

        @Test
        @ResourceLock(Resources.LOCALE)
        fun matchesNamesInEveryLocale() {
            MyKernelContractTest().kit().checks()
                .filter { it.name() == "kernel.locale.turkishLookup" }
                .forEach { check -> check.run() }
        }
    }
    ```

The example reuses `kit()` from the first example, so both tests build the kernel the same way.

### The check groups

The 15 groups are listed below. Each check name has the shape `kernel.<group>.<rule>`.

| Group | What it checks |
|---|---|
| `lookup` | A command runs by its exact name or by an alias. A prefix, another case, a padded name or a pattern is unknown. |
| `args` | The command gets the tokens after its name, in order. An empty list reaches the command, and an empty `handle` runs the default command. A change to the caller's list is not seen. |
| `nulls` | `call` and `handle` reject `null` before any work starts. |
| `writer` | The result goes to `output`, and the failure line of `handle` goes to `errors`. The command gets both writers. Both are flushed before the call returns and never closed, and an error state on one keeps the status. The one-writer forms keep all the text. |
| `status` | A status in range passes through. A status out of range becomes 1. `terminate` gets the status of `handle`. |
| `throwable` | `handle` turns an exception into one failure line, with the line breaks of its message written as spaces. `call` keeps a `DiwanException` as it is and wraps any other exception. An `Error` propagates and the interrupt flag is kept. |
| `unknown` | An unknown command is a usage error from `call` and one line with status 1 from `handle`. |
| `privacy` | A failure never copies an argument or a foreign exception message into its text. |
| `terminate` | `terminate` does nothing for a run with no unit. A `handle` unit ends once. A `call` never ends a unit. An exception from an end step stays inside, and an `Error` propagates. |
| `bootstrap` | Bootstrap work runs once. A failure is final and releases the callers that wait. A second caller waits for the first. A call from inside bootstrap is a usage error. |
| `depth` | The nested-call limit allows exactly the limit's number of levels. `handle` counts as one level. The count is per thread, is restored after a failure, and a limit check comes before bootstrap. |
| `units` | Over many units the bootstrap step runs once. Units at the same time keep their own writers, arguments and status. A failed unit does not shorten the next one. |
| `global` | A unit leaves the default locales, the time zone, the system properties, `System.out` and `System.err` as it found them. |
| `names` | `commandNames()` holds exactly the registered names and aliases, in `String.compareTo` order, read-only, and as a snapshot. |
| `locale` | Names are matched the same way when the default locale is Turkish. This is the check that `verifyAll()` leaves out. |

### What the kit does not pin

The kit does not check these rules, so no check fails when your kernel breaks them. Test them
yourself:

- A bad depth-limit value. It is a configuration error that needs your own key, so the kit cannot
  set it.
- The rule that the kernel keeps no reference to the argument list or to a writer after a call
  returns.
- A change of the argument list by another thread during the copy.
- Leaks held inside the implementation, such as thread-locals and caches.
- An `Exception` thrown by an end step is reported, and the other end steps still run after it.
- A kernel whose waiting callers spin (stay `RUNNABLE`) instead of blocking: the bootstrap checks
  report it as not waiting.
- The process exit and the platform entry, such as a `main` method.

The kernel has no `output()` method, so the kit reads text only from the writers it passes to
`call` and `handle`.

The kit moves with the contract version. When a rule grows, the matching checks change in the same
release, so a new version of the kit can fail a kernel that passed the old one. A check name never
changes once shipped.

## See also

- [Errors](errors.md) for `DiwanException`, `ErrorKind` and the error codes.
- [Config](config.md) for `ConfigSource`, the way an implementation reads its depth-limit key.
