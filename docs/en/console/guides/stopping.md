# Stopping

With [`ConsoleMain.exit`](entry-point.md), Ctrl+C and `kill` ask the running command to stop, and
give it time to finish. No thread is interrupted. A command learns of the stop when it uses one of
three methods of `CommandRun`:

| Method | What it does |
|---|---|
| `isStopRequested()` | Tells whether a stop was requested. |
| `awaitStop(timeout)` | Waits for a stop, at most for the given time. |
| `onStop(cleanup)` | Runs your code when a stop is requested. |

## What Ctrl+C does { #ctrl-c }

- A command that used none of the three methods is ended at once, and the end steps do not run. Do
  not rely on its `finally` blocks either.
- A command that used one of them is expected to end by itself. The process waits for it, up to the
  [stop limit](#limit), then ends anyway.
- While the end steps run, the process waits for them, up to the same limit.
- While a question waits for its answer, the process waits only for your cleanups. The read cannot be
  woken, no default is taken, and the end steps do not run.
- The process ends with 130 after Ctrl+C and 143 after `kill`, on Linux. The other shutdown hooks of
  your application still run.

`kill` acts the same way. `kill -9` ends the process at once: no cleanup and no end step runs.

Ctrl+C waits for a command only from its first use of one of the three methods on. A command that
takes part therefore calls one before its first piece of work.

## Work in rounds { #await-stop }

`awaitStop` takes the place of a sleep. It returns `true` as soon as a stop is requested, and `false`
when the time passed first:

=== "Java"
    ```java
    import java.time.Duration;
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;

    Command watch = Command.of(CommandSpec.of("queue:watch"), run -> {
        while (!run.awaitStop(Duration.ofSeconds(5))) {
            run.output().println("Checked");
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val watch = Command.of(CommandSpec.of("queue:watch")) { run ->
        while (!run.awaitStop(Duration.ofSeconds(5))) {
            run.output().println("Checked")
        }
        0
    }
    ```

A timeout of zero or less does not wait. `awaitStop` throws `InterruptedException` when the thread
is interrupted.

## Check between two pieces of work { #is-stop-requested }

`files` is a list of your own:

=== "Java"
    ```java
    Command importFiles = Command.of(CommandSpec.of("files:import"), run -> {
        for (String file : files) {
            if (run.isStopRequested()) {
                break;
            }
            run.output().println(file);
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    val importFiles = Command.of(CommandSpec.of("files:import")) { run ->
        for (file in files) {
            if (run.isStopRequested) {
                break
            }
            run.output().println(file)
        }
        0
    }
    ```

## Close what the command waits on { #on-stop }

A command that is blocked, for example in a server loop, cannot check. Register a cleanup that ends
the wait. `server` is your own object:

=== "Java"
    ```java
    Command serve = Command.of(CommandSpec.of("app:serve"), run -> {
        run.onStop(() -> server.shutdown());
        server.serve();
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    val serve = Command.of(CommandSpec.of("app:serve")) { run ->
        run.onStop { server.shutdown() }
        server.serve()
        0
    }
    ```

- The cleanup registered last runs first. Each registration runs at most once.
- When the stop was requested already, it runs at once on the calling thread.
- When the run ends without a stop, it is dropped. Release what must always be released in `finally`
  or with `use`.
- After Ctrl+C it runs on another thread than the command.
- It may close something, set a flag or write. It must not ask a question, call a command or wait
  for the command.
- An exception from it does not stop the other cleanups. The
  [`onFailure`](running.md#on-failure) receiver gets it, or it is logged by its class name. Its
  message is never printed.

A cleanup stays registered until the run ends. A long-running command therefore registers one
cleanup once and lets it close what is current, not one cleanup for each job. `jobs` is a list of
your own:

=== "Java"
    ```java
    import java.util.concurrent.atomic.AtomicReference;

    Command work = Command.of(CommandSpec.of("queue:work"), run -> {
        AtomicReference<Job> current = new AtomicReference<>();
        run.onStop(() -> {
            Job job = current.get();
            if (job != null) {
                job.close();
            }
        });
        for (Job job : jobs) {
            current.set(job);
            if (run.isStopRequested()) {
                break;
            }
            job.process();
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import java.util.concurrent.atomic.AtomicReference

    val work = Command.of(CommandSpec.of("queue:work")) { run ->
        val current = AtomicReference<Job>()
        run.onStop { current.get()?.close() }
        for (job in jobs) {
            current.set(job)
            if (run.isStopRequested) {
                break
            }
            job.process()
        }
        0
    }
    ```

## Stop from code { #request-stop }

`requestStop` asks every run of the kernel to stop, those that run now and every later one. Any
thread may call it:

=== "Java"
    ```java
    kernel.requestStop();
    ```
=== "Kotlin"
    ```kotlin
    kernel.requestStop()
    ```

The request stays, so do not use a stopped kernel again. The cleanups run on the calling thread,
unless another thread runs them already. No question is asked after a stop, and none takes a default.
Another kernel is not touched.

## Which commands stop together { #shared }

A command called with `run.call` or `run.callSilently` shares the stop of its caller. A command that
you reach with `kernel.call` or `kernel.handle` from inside a command has a stop of its own.
`requestStop`, Ctrl+C and `kill` reach all of them when they run on the same kernel, but the process
waits only for the command that `ConsoleMain` started. So use `run.call` for a command that has a
cleanup.

A read that a [terminal of your own](terminal.md#own-terminal) reports as interrupted stops only the
run that asked.

## The stop limit { #limit }

The process waits at most 30 seconds. Set
[`console.stop_timeout`](../reference/configuration.md) to change it. 0 means no wait.
`stopTimeout()` of the kernel returns the value.

## Do not call System.exit in a command { #system-exit }

`System.exit` inside a command ends the process with the status you give there. It is not a stop: no
cleanup and no end step runs. Return a status, or use `run.fail`.

`System.exit` from another thread of the application counts as a stop. When the command then takes
part and does not end, the exit waits up to the stop limit.

## Platforms

The clean stop is tested on Linux, with JDK 17, 21 and 25. It is not confirmed on Windows or macOS.
In particular, it is not confirmed that Ctrl+C at a question on Windows never takes the default.
