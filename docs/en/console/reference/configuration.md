# Configuration keys

Diwan Console reads three settings, under the key `console`. Without a `config` call on the builder
it reads nothing, no environment name either, and uses the defaults.

## Keys { #keys }

| Key | Environment name | Type and unit | Range | Default | Meaning |
|---|---|---|---|---|---|
| `console.max_call_depth` | `CONSOLE_MAX_CALL_DEPTH` | whole number, levels | at least 1 | `16` | How many levels of commands may [call each other](../guides/output.md#the-limit-of-nested-calls), the first one counted. |
| `console.stop_timeout` | `CONSOLE_STOP_TIMEOUT` | whole number, seconds | at least 0 | `30` | How long a [stop](../guides/stopping.md) waits for a command. 0 means no wait. |
| `console.question_tries` | `CONSOLE_QUESTION_TRIES` | whole number, answers | at least 1 | `3` | How many answers one [question](../guides/questions.md) takes. |

The kernel returns them with `maxCallDepth()`, `stopTimeout()` and `questionTries()`. The defaults
of the last two are also the constants `CommandKernel.DEFAULT_STOP_TIMEOUT` and
`CommandKernel.DEFAULT_QUESTION_TRIES`. Other keys are ignored.

## Give the settings { #give }

There are two ways. The last `config` call wins. The examples use the sources of Diwan Config
(`org.aristonis:diwan-config`); any `ConfigSource` of Diwan Contracts works.

With the config file of the package and the source of the environment names:

=== "Java"
    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.console.CommandKernel;
    import org.aristonis.diwan.console.config.ConsoleConfigFile;

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .config(new ConsoleConfigFile(), MapConfigSource.system())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.console.CommandKernel
    import org.aristonis.diwan.console.config.ConsoleConfigFile

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .config(ConsoleConfigFile(), MapConfigSource.system())
        .build()
    ```

With the configuration that your application already built, which holds the keys under `console`:

=== "Java"
    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(
            MapConfigSource.system(),
            new ConsoleConfigFile());

    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(prune)
            .config(config)
            .build();
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        MapConfigSource.system(),
        ConsoleConfigFile()
    )

    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(prune)
        .config(config)
        .build()
    ```

Do not pass the source of the environment names to `config(source)`: it has no key under `console`,
so the kernel would have the defaults.

## Change a default { #override }

Copy `ConsoleConfigFile` into the config package of your application and edit the copy. This one
makes a stop wait 5 seconds:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class ConsoleConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "console";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> values = new LinkedHashMap<>();
            values.put("max_call_depth", env.getInt("CONSOLE_MAX_CALL_DEPTH").orElse(16));
            values.put("stop_timeout", env.getInt("CONSOLE_STOP_TIMEOUT").orElse(5));
            values.put("question_tries", env.getInt("CONSOLE_QUESTION_TRIES").orElse(3));
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class ConsoleConfigFile : ConfigFile {

        override fun key(): String = "console"

        override fun values(env: ConfigSource): Map<String, Any> = linkedMapOf(
            "max_call_depth" to env.getInt("CONSOLE_MAX_CALL_DEPTH").orElse(16),
            "stop_timeout" to env.getInt("CONSOLE_STOP_TIMEOUT").orElse(5),
            "question_tries" to env.getInt("CONSOLE_QUESTION_TRIES").orElse(3)
        )
    }
    ```

Then pass your class to `config(file, env)` or to your repository. Its key must stay `console`.

## When the values are read { #read }

The kernel reads and checks the values when it boots, before your start steps, and only once. Before
that, the three methods return the defaults. A bad value fails the bootstrap for good: a run from the
command line gives status 1 and one line that names the key and not the value, and a call from code
throws. No default replaces a bad value, and no start step or end step of yours runs.

## Errors

| Case | Code |
|---|---|
| A value is out of range. | [`diwan.console.INVALID_CONFIG`](error-codes.md), with the full key. |
| The config file has another key than `console`. | `diwan.console.INVALID_CONFIG`, with the key `console`. |
| A value is not a whole number, or is a group or a list that is not empty. | [`diwan.contracts.CONFIG_VALUE_INVALID`](../../contracts/reference/error-codes.md) |

A value that is not a whole number is named by its environment name when the config file reads it,
and by its full key when it comes from your configuration. No error holds the value that was read.
