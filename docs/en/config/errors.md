# Errors

The package raises two kinds of error: five codes of its own in the `diwan.config` namespace, and
codes of Diwan Contracts that the sources and the [repository](guides/store.md) reuse. All of them
extend `DiwanException`, so you read the code, the kind and the context as described in
[Errors](../contracts/errors.md). The package root exception is the abstract `DiwanConfigException`, in package
`org.aristonis.diwan.config`, next to `DiwanConfigErrorCode`, the enum of its codes.
Every code of this package has its own exception class in `org.aristonis.diwan.config.exception`, and
each class extends `DiwanConfigException`. Catch the class; the code is for logs and support.

Errors are value-free. A message and a context name keys, variables and files, never a configuration
value, because a value may be a password or a token.

## Codes of this package

| Code | Class | Kind | When |
|---|---|---|---|
| `READ_FAILED` | `DiwanConfigReadFailedException` | `ENVIRONMENT` | `MapConfigSource.properties` or `MapConfigSource.propertiesFromClasspath` could not read a file, a stream or a class path resource, or the text is not valid UTF-8 or holds a malformed `\u` escape. The context key `source` holds the file name, the resource name you gave, or `stream`. The original failure is the cause; it can hold the full path of the file, so do not show it to end users. |
| `INTERPOLATION_SYNTAX` | `DiwanConfigInterpolationSyntaxException` | `CONFIG` | A `${...}` reference in a value is unclosed, nested, empty or has a malformed name. The context key `key` holds the key whose value has the reference. |
| `INTERPOLATION_VARIABLE_MISSING` | `DiwanConfigInterpolationVariableMissingException` | `CONFIG` | A `${NAME}` reference without a fallback names a variable the variables source does not have. The context keys are `key` and `variable`. |
| `NULL_CONFIG_FILE_RESULT` | `DiwanConfigFileNullResultException` | `USAGE` | A `ConfigFile` returned null from `key()` or from `values(env)`. The context keys are `file`, the class name of the config file, and `member`, which is `key` or `values`. Fix the file so it returns a non-null key and map. |
| `LIMIT_OUT_OF_RANGE` | `DiwanConfigLimitOutOfRangeException` | `CONFIG` | The key depth limit read when the repository is built is outside 3 to 1024. The context keys are `key`, `min` and `max`; the value that was read is never in the message. |

To catch one failure, name its class. Catch `DiwanConfigException` to catch all five. The errors of
Diwan Contracts keep their own classes, the case classes of `DiwanContractsConfigException`, and their codes.

`READ_FAILED` is an `ENVIRONMENT` error: a retry will not fix it, so fix the file or its location.
The two interpolation codes are `CONFIG` errors: fix the value or add the variable. `LIMIT_OUT_OF_RANGE` is a `CONFIG` error too: set the limit to a value from 3 to 1024.

The full table is in [Error codes](reference/error-codes.md).

Catch the class of the failure you can handle:

=== "Java"

    ```java
    import org.aristonis.diwan.config.exception.DiwanConfigReadFailedException;
    import org.aristonis.diwan.config.source.MapConfigSource;

    try {
        MapConfigSource.propertiesFromClasspath("app.properties");
    } catch (DiwanConfigReadFailedException e) {
        String code = e.errorCode().caseName();
        Object source = e.context().get("source");
        throw new IllegalStateException("Cannot read " + source + " (" + code + ")", e);
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.exception.DiwanConfigReadFailedException
    import org.aristonis.diwan.config.source.MapConfigSource

    try {
        MapConfigSource.propertiesFromClasspath("app.properties")
    } catch (e: DiwanConfigReadFailedException) {
        val code = e.errorCode().caseName()
        val source = e.context()["source"]
        throw IllegalStateException("Cannot read $source ($code)", e)
    }
    ```

## Codes from Diwan Contracts

The sources check keys when they are built, and the repository checks keys and values when it is
built and when you write to it. They raise codes of the `diwan.contracts` namespace as
case classes of `DiwanContractsConfigException`.

Building a source, or asking it for a key, raises two codes. They are `USAGE` errors:

| Code | When a source raises it |
|---|---|
| `CONFIG_KEY_MALFORMED` | A key or a name is empty or has an empty segment: a key in a map, a name in a properties file, or a key or prefix passed to a read. `MapConfigSource.environment()` skips such names instead. |
| `CONFIG_KEY_TOO_DEEP` | A key or a prefix has more segments than the limit of the source: 32 for every `MapConfigSource` factory except `interpolated`, which uses the limit of the source it wraps. A `LayeredConfigSource` uses the smallest limit of its layers. |

No source refuses a name because of the names around it: `FOO` and `FOO.BAR` are two names, and each
keeps its own value.

`MapConfigRepository` raises these:

| Code | Kind | When the repository raises it |
|---|---|---|
| `CONFIG_KEY_MALFORMED` | `USAGE` | A key or a prefix is empty or has an empty segment, in a build, a read or a write. |
| `CONFIG_KEY_TOO_DEEP` | `USAGE` | A key or a prefix has more segments than the limit in force, in a build, a read or a write. The limit is `config.max_key_depth`; see [Repository](guides/store.md#key-depth-limit). |
| `CONFIG_UNSUPPORTED_VALUE` | `USAGE` | A value is outside the accepted set: a map, a custom object, a nested list, a null list element, a non-finite double or a negative duration. A Kotlin `Float` such as `1.5f` is one of these; use `1.5`. Also a key below a list index: a list holds no map and no list. |
| `CONFIG_SET_CONFLICT` | `CONFIG` | A write collides with the stored state: the key lies below a single value or a stored null, or it is at a position of a stored list that is not an index or is past the end of the list. |
| `CONFIG_KEYS_CLASH` | `USAGE` | Two keys of one `setAll` sit on one path, where one is a prefix of the other, or two files given to `of(env, files...)` have the same key. A source never raises it. |
| `CONFIG_NOT_A_LIST` | `CONFIG` | A list is read or extended where the key does not hold a list: a single value, a stored null or a map key, or indexed children with a gap, a non-canonical index or a non-numeric sibling. |

`CONFIG_KEY_TOO_DEEP` is raised as `DiwanContractsConfigKeyTooDeepException`.

The reads that the sources and the repository inherit from `ConfigSource` raise their own codes:
`require` raises `CONFIG_KEY_MISSING`, `getStringList` raises `CONFIG_NOT_A_LIST`, and the typed
getters raise `CONFIG_VALUE_INVALID`, `CONFIG_UNSUPPORTED_TYPE`, `CONFIG_ENUM_AMBIGUOUS` and
`CONFIG_ENUM_UNAVAILABLE`; see the contracts docs.

Their meaning and context keys are in the contracts docs:
[Config errors](../contracts/config.md#errors) and
[Error codes](../contracts/reference/error-codes.md). The repository page shows how each one
happens: [Repository](guides/store.md).

## Native Java exceptions

A `null` argument to a factory, or a `null` key or prefix, fails with a `NullPointerException`, which
carries no code. A `null` value is different: `set` and `setAll` store it, and `push` and `prepend`
refuse it with `CONFIG_UNSUPPORTED_VALUE`. A `null` returned by a `ConfigFile` fails with the coded
`NULL_CONFIG_FILE_RESULT`, thrown as `DiwanConfigFileNullResultException`.
