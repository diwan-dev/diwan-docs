# Configuration { #configuration }

A `ValidatorFactory` has two settings. `new ValidatorFactory()` uses the defaults, and
`withMaxKeyLength` and `withCodePointLength` set them in code. An application that keeps its settings
in config can read them with `ValidatorFactory.from`.

| Key | Environment name | Value | Default | Meaning |
|---|---|---|---|---|
| `validation.max_key_length` | `VALIDATION_MAX_KEY_LENGTH` | whole number, at least 1 | `255` | the [longest map key](validator.md#key-length-limit) a `*` may meet |
| `validation.code_point_length` | `VALIDATION_CODE_POINT_LENGTH` | `true` or `false` | `true` | whether a text is measured in code points and not in UTF-16 units |

The keys and their defaults are in `ValidationConfigFile`, in the package
`org.aristonis.diwan.validation.config`. To change a default in your application, copy the class into
your own config package and edit the copy.

`ValidatorFactory` reads any `ConfigSource` of Diwan Contracts. The examples use the sources of Diwan
Config (`org.aristonis:diwan-config`).

## From a config file { #from-file }

`ValidatorFactory.from(file, env)` reads the environment names of the file from `env`. Pass
`MapConfigSource.environment()` for the environment of the process; a map stands for it here:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;
    import org.aristonis.diwan.validation.ValidatorFactory;
    import org.aristonis.diwan.validation.config.ValidationConfigFile;

    ValidatorFactory factory = ValidatorFactory.from(
            new ValidationConfigFile(),
            MapConfigSource.of(Map.of("VALIDATION_MAX_KEY_LENGTH", "100")));
    factory.maxKeyLength(); // 100
    factory.isCodePointLength(); // true
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.config.ValidationConfigFile

    val factory = ValidatorFactory.from(
        ValidationConfigFile(),
        MapConfigSource.of(mapOf("VALIDATION_MAX_KEY_LENGTH" to "100")),
    )
    factory.maxKeyLength() // 100
    factory.isCodePointLength // true
    ```

## From the application's config { #from-config }

An application that builds one config tree from its config files passes that tree to
`ValidatorFactory.from(config)`:

=== "Java"
    ```java
    import org.aristonis.diwan.config.store.MapConfigRepository;

    MapConfigRepository config = MapConfigRepository.of(
            MapConfigSource.of(Map.of("VALIDATION_CODE_POINT_LENGTH", "false")),
            new ValidationConfigFile());

    ValidatorFactory factory = ValidatorFactory.from(config);
    factory.isCodePointLength(); // false
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.config.store.MapConfigRepository

    val config = MapConfigRepository.of(
        MapConfigSource.of(mapOf("VALIDATION_CODE_POINT_LENGTH" to "false")),
        ValidationConfigFile(),
    )

    val factory = ValidatorFactory.from(config)
    factory.isCodePointLength // false
    ```

Do not pass the source of the environment names to `from(config)`: it has no key under `validation`,
so the factory would have the defaults.

Both forms read the values once, so a later change of the config is not seen. A key that is missing or
`null` keeps its default, and other keys are ignored.

## Errors { #errors }

| Case | Code |
|---|---|
| `max_key_length` is below 1 | [`diwan.validation.INVALID_CONFIG`](../reference/error-codes.md) |
| the config file given to `from` has another key than `validation` | `diwan.validation.INVALID_CONFIG` |
| a value has the wrong form, such as text for a number or `yes` for a boolean, or is a group or a list that is not empty | [`diwan.contracts.CONFIG_VALUE_INVALID`](../../contracts/reference/error-codes.md) |

No error holds the value that was read.
