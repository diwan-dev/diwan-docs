# Terminal

A `Terminal` is the place where a person reads what a command writes and types what it asks for. A
run at a terminal can write colour and [ask questions](questions.md). Every other run, such as
`handle` with two writers or `call`, writes plain text and never waits for a person.

[`ConsoleMain.exit`](entry-point.md) uses the terminal of the process. You can also give a terminal
to `handle`:

=== "Java"
    ```java
    import java.util.Arrays;
    import org.aristonis.diwan.console.terminal.Terminal;

    int status = kernel.handle(Arrays.asList("users:report"), Terminal.system());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.terminal.Terminal

    val status = kernel.handle(listOf("users:report"), Terminal.system())
    ```

## Status lines { #status-lines }

`run.styled()` writes lines in a colour that shows their kind:

=== "Java"
    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.StyledOutput;

    Command report = Command.of(CommandSpec.of("users:report"), run -> {
        StyledOutput styled = run.styled();
        styled.info("Reading users");
        styled.comment("Locked accounts are left out");
        styled.success("Done");
        styled.warn("2 accounts are locked");
        styled.error("1 account could not be read");
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val report = Command.of(CommandSpec.of("users:report")) { run ->
        val styled = run.styled()
        styled.info("Reading users")
        styled.comment("Locked accounts are left out")
        styled.success("Done")
        styled.warn("2 accounts are locked")
        styled.error("1 account could not be read")
        0
    }
    ```

| Method | Colour | Writer |
|---|---|---|
| `info` | green | output |
| `comment` | yellow | output |
| `success` | bold green | output |
| `warn` | yellow | errors |
| `error` | white on red | errors |

A [quiet](output.md#quiet-and-verbose) run drops what goes to the output, and keeps `warn` and
`error`.

The text is printed as data. It is split at its line breaks, a tab becomes one space, and control
characters and the characters that override the direction of text are removed. So a value from your
data cannot move the cursor or set a colour. To write such characters, use `run.output()` or
`run.errors()`.

`error` only prints. It does not throw, and the command goes on. In Kotlin, inside
`with(run.styled())`, a call `error("...")` with a string is this method and not the Kotlin function
`error`, so it does not throw either. With anything else than a `String`, such as `error(5)`, the
call is the function of Kotlin and throws.

## Table { #table }

`table` takes the headers and the rows, and writes them to the output with plain borders and without
colour:

=== "Java"
    ```java
    import java.util.Arrays;

    run.styled().table(
            Arrays.asList("Name", "Age"),
            Arrays.asList(Arrays.asList("Ann", 31), Arrays.asList("Bob", null)));
    ```
=== "Kotlin"
    ```kotlin
    run.styled().table(
        listOf("Name", "Age"),
        listOf(listOf("Ann", 31), listOf("Bob", null))
    )
    ```

```text
+------+-----+
| Name | Age |
+------+-----+
| Ann  | 31  |
| Bob  |     |
+------+-----+
```

- A cell shows `toString()` of its value. A `null` value gives an empty cell.
- A row shorter than the table is filled with empty cells. A row longer than the headers adds
  columns.
- A line break in a cell makes its row taller. Nothing is wrapped or cut.
- Each column is as wide as its longest cell, and all rows are held in memory. Limit long values
  and many rows before you call `table`.
- Han, Kana, Hangul, full-width forms and most pictures count as two columns.
- With no headers, the table holds the rows alone. With no header and no cell, nothing is written.

## When there is colour { #colour }

The system terminal decides with these rules, in this order. An empty variable counts as not set:

1. `NO_COLOR` is set: no colour.
2. `FORCE_COLOR` is set: colour.
3. There is no terminal, or `TERM` is `dumb`: no colour.
4. Colour when one of these holds: `TERM` is set, `WT_SESSION` is set, `ANSICON` is set,
   `ConEmuANSI` is `ON`, or `TERM_PROGRAM` is `vscode`. Else no colour.

The JVM cannot tell which of the two streams is redirected, so both get one answer. With
`2>err.log` and the output still on the screen, the file holds the colour codes. Set `NO_COLOR` to
keep them out.

## The system terminal { #system-terminal }

`Terminal.system()` is one object for the whole process. It reads from the console of the JVM
(`System.console()`) and never from `System.in`. When the JVM gives no console, as when the input or
the output is piped or redirected, there is no terminal: nothing is asked, and a piped text does not
answer a question. It writes in the encoding that the JVM reports for the console.

On JDK 22 to 24 the system terminal has no terminal unless the system property `jdk.console` is
`java.base`. `ConsoleMain` sets it. With an entry of your own, start the JVM with
`-Djdk.console=java.base`.

## A terminal of your own { #own-terminal }

Implement `Terminal` to run over a terminal library, or to change one answer of another terminal.
This one takes the colour away:

=== "Java"
    ```java
    import java.io.PrintWriter;
    import org.aristonis.diwan.console.terminal.Reply;
    import org.aristonis.diwan.console.terminal.Terminal;

    public final class PlainTerminal implements Terminal {

        private final Terminal base;

        public PlainTerminal(Terminal base) {
            this.base = base;
        }

        @Override
        public PrintWriter output() {
            return base.output();
        }

        @Override
        public PrintWriter errors() {
            return base.errors();
        }

        @Override
        public boolean isColorOutput() {
            return false;
        }

        @Override
        public boolean isColorErrors() {
            return false;
        }

        @Override
        public boolean isInteractive() {
            return base.isInteractive();
        }

        @Override
        public Reply<String> readLine(String prompt) {
            return base.readLine(prompt);
        }

        @Override
        public Reply<char[]> readHidden(String prompt) {
            return base.readHidden(prompt);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.io.PrintWriter
    import org.aristonis.diwan.console.terminal.Reply
    import org.aristonis.diwan.console.terminal.Terminal

    class PlainTerminal(private val base: Terminal) : Terminal {

        override fun output(): PrintWriter = base.output()

        override fun errors(): PrintWriter = base.errors()

        override fun isColorOutput(): Boolean = false

        override fun isColorErrors(): Boolean = false

        override fun isInteractive(): Boolean = base.isInteractive()

        override fun readLine(prompt: String): Reply<String> = base.readLine(prompt)

        override fun readHidden(prompt: String): Reply<CharArray> = base.readHidden(prompt)
    }
    ```

A read gives a `Reply`: `Reply.answer(value)`, `Reply.end()` when the input has ended, or
`Reply.interrupted()` when the person broke the read off, as with Ctrl+C. An interruption fails the
command and asks this run to [stop](stopping.md).

Diwan Console relies on these rules:

- The two writers and the two colour answers are read once, at the start of a run. Neither writer is
  `null`, and a read never returns `null`.
- The console never closes the terminal or its writers.
- While a question is open, the console holds the monitor of your terminal object, so two questions
  never mix. Other threads still call the other methods and write. Those methods must not lock the
  terminal object.
- A terminal that wraps another one does not share its lock. Use one terminal object for one
  screen.
- A prompt is plain text that can have several lines and can hold data. Escape it for your library,
  and never read it as a format or as markup.
- A hidden answer is an array that the console or your command clears. Your library may keep a copy
  of its own.
- `readHidden` must not fall back to a read that shows the text.

A terminal that fails never gives a default answer:

| Fault | Result |
|---|---|
| The terminal, or a writer of it, is `null`. | `NullPointerException` before the start steps. |
| `output`, `errors`, `isColorOutput` or `isColorErrors` throws. | The exception leaves `handle` before the start steps. |
| `isInteractive` or a read throws, or a read returns `null`. | The command fails with status 1 and one line. |
| An `Error` | It passes to the caller, after both writers are flushed. |
