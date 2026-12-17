# Error codes

This page lists every code Diwan Config ships. A shipped code changes or is removed only on purpose,
as a BREAKING change; a removed code is never reused. The codes are listed in the order they were
added. For how to catch and read them, see [Errors](../errors.md). The classes are in `org.aristonis.diwan.config.exception`.

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.config.READ_FAILED` | `ENVIRONMENT` | `source` | Thrown as `DiwanConfigReadFailedException`. A properties file, stream or class path resource could not be read, or it holds a malformed `\u` escape. `source` holds the file or resource name, or `stream`, never a full path. The original failure is the cause. | Check that the file exists and is readable UTF-8, or that the resource is on the class path. |
| `diwan.config.INTERPOLATION_SYNTAX` | `CONFIG` | `key` | Thrown as `DiwanConfigInterpolationSyntaxException`. A `${...}` reference in a value is unclosed, empty, nested or has a malformed name. `key` holds the configuration key whose value has the reference. | Fix the reference in that value. Write `$${` for a literal `${`. |
| `diwan.config.INTERPOLATION_VARIABLE_MISSING` | `CONFIG` | `key`, `variable` | Thrown as `DiwanConfigInterpolationVariableMissingException`. A `${NAME}` reference without a fallback names a variable that the variables source does not have. `key` holds the configuration key whose value has the reference; `variable` holds the variable name. | Set the variable, or write a fallback as `${NAME:-fallback}`. |
| `diwan.config.NULL_CONFIG_FILE_RESULT` | `USAGE` | `file`, `member` | Thrown as `DiwanConfigFileNullResultException`. A `ConfigFile` returned null from `key()` or from `values(env)`. `file` holds the class name of the config file; `member` holds `key` or `values`. | Return a non-null key and a non-null map, an empty one if the file has no values. |

## Codes from Diwan Contracts

The sources also raise `diwan.contracts.CONFIG_KEY_MALFORMED`. It is listed in the
[contracts error codes](../../contracts/reference/error-codes.md).

## Native Java exceptions

| Exception | When it is thrown |
|---|---|
| `NullPointerException` | A factory argument, a key, a prefix, a layer or a map name is null. |
