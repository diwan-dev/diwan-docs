# Getting started

This page builds a source, reads typed values from it and layers the process environment over a
properties file. For the install lines, see [Diwan Config](index.md#install).

The sources of this package are the input side of configuration: process environment, `.env` text
and properties files. A package reads the names it needs from them by exact name, for example
`env.get("DB_HOST")`, and stores the value under its own config key. The config tree of your
application is built from them: see [Build the application config](#build-the-application-config).

## Build a source from a map

`MapConfigSource.of` takes a map of dot keys to text and returns a `ConfigSource`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432",
            "CACHE_ENABLED", "true"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = MapConfigSource.of(
        mapOf(
            "DB_HOST" to "localhost",
            "DB_PORT" to "5432",
            "CACHE_ENABLED" to "true",
        )
    )
    ```

## Read typed values

Every source stores text. The getters of the `ConfigSource` contract turn it into a typed value.
`get`, `getInt` and `getBoolean` return an `Optional`, empty when the key has no value:

=== "Java"

    ```java
    String host = env.get("DB_HOST").orElse("127.0.0.1");
    int port = env.getInt("DB_PORT").orElse(5432);
    boolean isCacheEnabled = env.getBoolean("CACHE_ENABLED").orElse(false);
    ```

=== "Kotlin"

    ```kotlin
    val host: String = env.get("DB_HOST").orElse("127.0.0.1")
    val port: Int = env.getInt("DB_PORT").orElse(5432)
    val isCacheEnabled: Boolean = env.getBoolean("CACHE_ENABLED").orElse(false)
    ```

The other getters, `require`, lists and the rules for each type are in the contracts docs:
[Config](../contracts/config.md#read-typed-values).

## Layer the process environment over a file

A common setup is a properties file with the names and their defaults, where a variable of the
process environment replaces a value. Each name is read exactly as written: `DB_HOST` is one name,
never `db.host`.

The file `env.properties` on the class path:

```properties
DB_HOST = localhost
DB_PORT = 5432
```

Build the file source and the environment source, and list the environment first so that it wins:

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.EnvConfigSource;
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.config.source.PropertiesConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource file = PropertiesConfigSource.fromClasspath("env.properties");
    ConfigSource env = LayeredConfigSource.of(EnvConfigSource.system(), file);

    int port = env.getInt("DB_PORT").orElse(5432); // the process value, or 5432 from the file
    String host = env.get("DB_HOST").orElse("");   // the process value, or localhost
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.EnvConfigSource
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.config.source.PropertiesConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val file: ConfigSource = PropertiesConfigSource.fromClasspath("env.properties")
    val env: ConfigSource = LayeredConfigSource.of(EnvConfigSource.system(), file)

    val port: Int = env.getInt("DB_PORT").orElse(5432) // the process value, or 5432 from the file
    val host: String = env.get("DB_HOST").orElse("")   // the process value, or localhost
    ```

The first source that has a name answers; the later ones are not asked. The layered source only
answers lookups by name. What a package does with them, and under which config key it stores the
result, is the package's own config class, not this source. The rules of each source are in
[Sources](guides/source.md).

## Build the application config

The config tree of your application is a `MapConfigRepository`. Build it once, when the application
starts, from the layered source of the previous section and one `ConfigFile` for each package the
application uses. A `ConfigFile` is the package's list of keys with their defaults; each package
ships one. The examples below use two of them, `DatabaseConfigFile` and `CacheConfigFile`.

=== "Java"

    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(env,
            new DatabaseConfigFile(), new CacheConfigFile());
    int port = config.getInt("database.port").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(env, DatabaseConfigFile(), CacheConfigFile())
    val port: Int = config.getInt("database.port").orElse(5432)
    ```

The values are read at startup. A change to the environment or to a file takes effect after a
restart. The `set`, `setAll`, `prepend` and `push` methods exist for tests and rare changes while
the application runs. The repository also works as a `ConfigSource`, so code that only reads can
take it as one. The rules of the repository, its factories and its null handling are in
[Repository](guides/store.md).

## Next steps

- [Sources](guides/source.md): the rules of each source.
- [Repository](guides/store.md): the application config tree.
- [Errors](errors.md): what a bad file or reference raises.
