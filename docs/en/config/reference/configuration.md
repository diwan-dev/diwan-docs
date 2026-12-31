# Configuration keys

Every configuration key Diwan Config reads, in one place. The keys are read when the repository is built, from the environment source you pass to `MapConfigRepository.of(env, files...)`. A key is set by a `ConfigFile`, so you can change a default in code, or set the environment name outside the code. How a repository is built is in [The repository](../guides/store.md); how an environment source is read is in [Sources](../guides/source.md).

A value that is not allowed throws a Diwan error that names the key and never prints the value. The code for each key is in its table below and in [Error codes](error-codes.md).

## Config group `config` { #config }

The top key `config` is defined by the class `ConfigConfigFile`. It holds one key.

| Key | Type | Unit | Default | Allowed range | Environment name |
|---|---|---|---|---|---|
| `config.max_key_depth` | whole number | key segments | `32` (`ConfigSource.DEFAULT_MAX_KEY_DEPTH`) | 3 to 1024 | `CONFIG_MAX_KEY_DEPTH` |

`config.max_key_depth` is the most segments a key or a prefix may have: `database.pool.size` has three, and a list index counts as one. The repository reads it once, when it is built, and the limit stays fixed for the life of the repository. When the environment name is absent, the default applies.

The repository reads `CONFIG_MAX_KEY_DEPTH` only when you pass `new ConfigConfigFile()` to `of(env, files...)`, or your copy of it. Without that file the environment name is ignored and the limit is 32.

A value that is not a whole number throws `CONFIG_VALUE_INVALID` (a Diwan Contracts code). A whole number below 3 or above 1024 throws `diwan.config.LIMIT_OUT_OF_RANGE`, with the key and the range in its context and never the value. For what the limit does to a read or a write, see [Key depth limit](../guides/store.md#key-depth-limit).

## The config file class { #config-file-class }

`ConfigConfigFile` is a `ConfigFile`: `key()` returns `config`, and `values(env)` returns a new map that holds `max_key_depth`, read from `CONFIG_MAX_KEY_DEPTH` as a whole number, or `32` when the name is absent.

To change the default, copy the class into your own config folder and change the literal. Pass your copy in place of the package's file, never next to it: two files with the key `config` fail with `CONFIG_KEYS_CLASH`. The copy below uses `64` as the default, and the environment name still overrides it:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.config.store.MapConfigRepository;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class AppConfigConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "config";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> values = new LinkedHashMap<>();
            values.put("max_key_depth", env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64));
            return values;
        }
    }

    MapConfigRepository config = MapConfigRepository.of(env, new AppConfigConfigFile());
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository
    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class AppConfigConfigFile : ConfigFile {

        override fun key(): String = "config"

        override fun values(env: ConfigSource): Map<String, Any> =
            linkedMapOf("max_key_depth" to env.getInt("CONFIG_MAX_KEY_DEPTH").orElse(64))
    }

    val config = MapConfigRepository.of(env, AppConfigConfigFile())
    ```
