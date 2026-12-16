# Errors

The sources raise two kinds of error: three codes of their own in the `diwan.config` namespace, and
one code of Diwan Contracts that they reuse. All of them extend `DiwanException`, so you read the
code, the kind and the context as described in [Errors](../contracts/errors.md). The
package root exception is `DiwanConfigException`.

Errors are value-free. A message and a context name keys, variables and files, never a configuration
value, because a value may be a password or a token.

## Codes of this package

| Code | Kind | When |
|---|---|---|
| `READ_FAILED` | `ENVIRONMENT` | `PropertiesConfigSource` could not read a file, a stream or a class path resource, or the text holds a malformed `\u` escape. The context key `source` holds the file or resource name, never a full path. The original failure is the cause. |
| `INTERPOLATION_SYNTAX` | `CONFIG` | A `${...}` reference in a value is unclosed, nested, empty or has a malformed name. The context key `key` holds the key whose value has the reference. |
| `INTERPOLATION_VARIABLE_MISSING` | `CONFIG` | A `${NAME}` reference without a fallback names a variable the variables source does not have. The context keys are `key` and `variable`. |

`READ_FAILED` is an `ENVIRONMENT` error: a retry will not fix it, so fix the file or its location.
The two interpolation codes are `CONFIG` errors: fix the value or add the variable.

The full table is in [Error codes](reference/error-codes.md).

=== "Java"

    ```java
    import org.aristonis.diwan.config.DiwanConfigException;
    import org.aristonis.diwan.config.PropertiesConfigSource;

    try {
        PropertiesConfigSource.fromClasspath("app.properties");
    } catch (DiwanConfigException e) {
        String code = e.errorCode().caseName();
        Object source = e.context().get("source");
        throw new IllegalStateException("Cannot read " + source + " (" + code + ")", e);
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.DiwanConfigException
    import org.aristonis.diwan.config.PropertiesConfigSource

    try {
        PropertiesConfigSource.fromClasspath("app.properties")
    } catch (e: DiwanConfigException) {
        val code = e.errorCode().caseName()
        val source = e.context()["source"]
        throw IllegalStateException("Cannot read $source ($code)", e)
    }
    ```

## Codes from Diwan Contracts

The sources check keys when they are built, and they raise one code of the `diwan.contracts`
namespace as a `ConfigException`. It is a `USAGE` error:

| Code | When a source raises it |
|---|---|
| `CONFIG_KEY_MALFORMED` | A key or a name is empty or has an empty segment: a key in a map, a name in a properties file or the environment map, or a key or prefix passed to a read. |

No source refuses a name because of the names around it: `FOO` and `FOO.BAR` are two names, and each
keeps its own value.

Their meaning and context keys are in the contracts docs:
[Config errors](../contracts/config.md#errors) and
[Error codes](../contracts/reference/error-codes.md).

## Native Java exceptions

A `null` argument to a factory or a read fails with a `NullPointerException`, which carries no code.
