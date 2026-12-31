# Diwan Config

Diwan Config gives ready-made sources for the `ConfigSource` contract of Diwan Contracts: values from
a map, from environment variables, from a `.properties` file, from several sources in priority order,
and with `${NAME}` references resolved. It is optional. These sources are the input side of
configuration: the process environment and properties files. A package's config class
reads the names it needs from them by exact name, such as `env.get("DB_HOST")`, and stores each value
under its own config key. The application's config tree is a `MapConfigRepository`, built from these
sources and one `ConfigFile` per package. It is itself a `ConfigSource`. You can also write your own
source; see [Config](../contracts/config.md) in the contracts docs.

## Sources

Version 0.1.0 has two source classes, both in package `org.aristonis.diwan.config.source`:

| Source | What it reads |
|---|---|
| [`MapConfigSource.of`](guides/source.md#mapconfigsource-of) | Values written in code, from a map of dot keys to text. |
| [`MapConfigSource.environment`](guides/source.md#environment) | A snapshot of the process environment, with exact names. |
| [`MapConfigSource.properties`](guides/source.md#properties) and [`propertiesFromClasspath`](guides/source.md#propertiesfromclasspath) | A `.properties` file, stream or classpath resource, read as UTF-8. |
| [`LayeredConfigSource`](guides/source.md#layeredconfigsource) | Several sources in priority order: the first that has a name wins. |
| [`MapConfigSource.interpolated`](guides/source.md#interpolated) | Another source, with `${NAME}` references replaced by values from a third source. |

The application's config tree is not one of these sources. It is [`MapConfigRepository`](guides/store.md), in package `org.aristonis.diwan.config.store`,
the one type of this module that changes after it is built.

Both are final classes built with static factories. A `MapConfigSource` is
immutable once built, a `LayeredConfigSource` is as fixed as its layers, and both are safe to read from
many threads. A short example:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432"));
    int port = env.getInt("DB_PORT").orElse(5432);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = MapConfigSource.of(
        mapOf("DB_HOST" to "localhost", "DB_PORT" to "5432")
    )
    val port: Int = env.getInt("DB_PORT").orElse(5432)
    ```

## Install

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-config:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-config:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-config</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

The dependencies are Diwan Contracts (`org.aristonis:diwan-contracts`) and Diwan Collections (`org.aristonis:diwan-collections`). On the module path, the module is
`org.aristonis.diwan.config`; it exports five packages: `org.aristonis.diwan.config`, `org.aristonis.diwan.config.config`, `org.aristonis.diwan.config.exception`, `org.aristonis.diwan.config.source` and `org.aristonis.diwan.config.store`.

## Requirements

- Java 17 or later at run time. The JAR is plain Java 17 bytecode.
- Android 9 (API 28) or later.
- Kotlin code can call every type and method.

## Next steps

- [Getting started](getting-started.md): build a source and read typed values.
- [Repository](guides/store.md): build the application config tree and read it.
- [Sources](guides/source.md): the rules of each source.
- [Errors](errors.md): the codes the sources raise.
- [Error codes](reference/error-codes.md): the table of shipped codes.
