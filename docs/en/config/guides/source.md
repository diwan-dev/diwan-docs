# Sources

Every source implements `ConfigSource`, so it has `get`, `keys` and all the typed getters described
in [Config](../../contracts/config.md). This page gives the rules that are specific to each source.

The sources are the input side of configuration: the process environment and properties
files. A package's config class reads the names it needs from them by exact name, such as
`env.get("DB_HOST")`, and stores each value under its own config key. A source is not the config
tree of your application.

The application's config tree is the [repository](store.md), which is built from these sources
and is itself a `ConfigSource`.

These rules hold for every source:

- A source is built once through a static factory. A `MapConfigSource` never changes afterwards. A
  `LayeredConfigSource` is as fixed as its layers. Any number of threads can read a source at the
  same time.
- A key with dots is walked one segment at a time, as in the [key rules](../../contracts/config.md#keys).
- `toString()` and error messages name keys, variables and files, never a value.
- A name may hold a value and also have names below it, such as `FOO` and `FOO.BAR`. Each name keeps
  its own value, and no source refuses the pair. A malformed key is refused with
  `CONFIG_KEY_MALFORMED`, and a key with more segments than the source's limit with
  `CONFIG_KEY_TOO_DEEP`. The limit is 32 for the `MapConfigSource` factories except `interpolated`, which uses the limit of
  the source it wraps; a Layered source uses the smallest limit of its layers.
- Typed reads follow the [rule for each type](../../contracts/config.md#the-rule-for-each-type) and
  accept nothing looser. `getBoolean` reads only `true` or `false`, in any letter case, so `yes`, `1`
  and `on` fail with `CONFIG_VALUE_INVALID`. A package that wants such words reads the value with
  `get` and converts the text itself.
- Every source has `snapshot(prefix)`, a read-only `ConfigSource` over one branch with the same
  reads and keys relative to the prefix. A `MapConfigSource` is fixed after build, and a
  `LayeredConfigSource` fixes each layer at its own moment. The full rules are in
  [Read a branch](store.md#read-a-branch).

## MapConfigSource { #mapconfigsource }

`MapConfigSource` is the one source class for values in memory. It has one factory per kind of
input: [`of`](#mapconfigsource-of) for values written in code, [`environment`](#environment) for the process
environment, [`properties`](#properties) and [`propertiesFromClasspath`](#propertiesfromclasspath)
for `.properties` text, and [`interpolated`](#interpolated) for another source with its `${NAME}`
references resolved.

### of(map) { #mapconfigsource-of }

Values written in code.

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource source = MapConfigSource.of(Map.of(
            "DB_HOST", "localhost",
            "DB_PORT", "5432"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val source = MapConfigSource.of(
        mapOf("DB_HOST" to "localhost", "DB_PORT" to "5432")
    )
    ```

Rules:

- The map is copied when the source is built. Later changes to your map are not seen.
- The values are text. A `null` value is a stored null: the key exists, and `get` returns an empty
  result for it.
- A malformed key (empty, or with an empty segment such as `a..b`) fails at build with
  `CONFIG_KEY_MALFORMED`.
- A key with more segments than the limit (32) fails at build with `CONFIG_KEY_TOO_DEEP`.
- A `null` map or a `null` key fails with a `NullPointerException`.

## MapConfigSource.environment() { #environment }

Environment variables. `MapConfigSource.environment()` takes a snapshot of the process environment when
you call it; later changes to the environment are not seen.

=== "Java"

    ```java
    import java.util.Set;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource env = MapConfigSource.environment();
    String home = env.get("HOME").orElse("");
    Set<String> skipped = env.skippedNames();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val env = MapConfigSource.environment()
    val home: String = env.get("HOME").orElse("")
    val skipped: Set<String> = env.skippedNames()
    ```

Rules:

- Names are exact. `DB_HOST` is one key with one segment. There is no case folding and no mapping
  from `_` to `.`, so `get("db.host")` never finds `DB_HOST`. Read an environment name by its exact name, as in
  `env.get("DB_HOST")`, and let the package's config class store the result under its own config key.
  A file can also refer to the name as `${DB_HOST}` through an
  [`MapConfigSource.interpolated`](#interpolated).
- No config key is linked to an environment name by itself: the package's config class names every
  variable it reads. To use another variable name, copy the package's config class into your own
  config folder and change the name there.
- The environment can hold names that are not valid keys (an empty name, `a..b`, a leading or
  trailing dot, Windows names that start with `=`). `environment()` does not fail your application start
  for them. It skips only those names, and a name with more than 32 segments the same way as a malformed one. Every other name is kept with its value, so `FOO` and
  `FOO.BAR` are both kept. The result does not depend on the order of the environment.
- Nothing is skipped silently. `skippedNames()` lists the skipped names in natural string order,
  never their values.
- `MapConfigSource.of(map)` is the strict form, meant for tests: it skips nothing, `skippedNames()`
  is empty, and a malformed name or a name with more than 32 segments fails at build.
- Windows: `System.getenv` finds a name without regard to case, but the snapshot is case-sensitive,
  so `Path` and `PATH` are different names here. Use the spelling the system shows you.
- Android: an app cannot set its process environment. Use `MapConfigSource.of` or
  `MapConfigSource.properties` there.

## MapConfigSource.properties(...) { #properties }

A `.properties` file or an open stream, read once as UTF-8. A class path resource is read with
[`propertiesFromClasspath`](#propertiesfromclasspath).

=== "Java"

    ```java
    import java.io.InputStream;
    import java.nio.file.Path;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource fromFile = MapConfigSource.properties(Path.of("database.properties"));

    static MapConfigSource fromStream(InputStream stream) {
        return MapConfigSource.properties(stream);
    }
    ```

=== "Kotlin"

    ```kotlin
    import java.io.InputStream
    import java.nio.file.Path
    import org.aristonis.diwan.config.source.MapConfigSource

    val fromFile = MapConfigSource.properties(Path.of("database.properties"))

    fun fromStream(stream: InputStream): MapConfigSource = MapConfigSource.properties(stream)
    ```

Rules:

- The syntax is the one of Java properties files: a key and its value are separated by `=`, `:` or
  white space; a line that starts with `#` or `!` is a comment; a trailing backslash continues a
  value on the next line; escapes such as `\n` and `\u00e9` are read.
- The text is read as UTF-8, to the end, when the factory runs. The source holds no file or stream
  afterwards.
- `properties(Path)` reads a file. `properties(InputStream)` reads a stream.
- The stream is not closed. You opened it, so you close it.
- A properties file cannot hold a stored null: a key without a value reads as the empty text.
- There is no separate `.env` reader. A `.env` file made only of `KEY=VALUE` lines and `#` comments
  reads with `properties`, under the properties syntax: quotes around a value stay part of the
  value, and a line such as `export DB_HOST=db` is read as the key `export` with the value
  `DB_HOST=db`.
- A file that is missing or unreadable, a resource that is not found, bytes that are not valid
  UTF-8, or a malformed `\u` escape fails with `READ_FAILED`, thrown as `DiwanConfigReadFailedException`. The error names only the
  file name, the resource name you gave or `stream`, and never a value. The original failure is kept
  as the cause; it can hold the full path of the file, so do not show it to end users.
- Keys are checked like in every source: `CONFIG_KEY_MALFORMED` and `CONFIG_KEY_TOO_DEEP` (more than 32 segments) at build.
- Android: an asset is not on the class path. Open it with the asset manager and pass the stream to
  `properties(InputStream)`.

## MapConfigSource.propertiesFromClasspath(name) { #propertiesfromclasspath }

A `.properties` resource on the class path, read once as UTF-8 with the same syntax and rules as
[`properties`](#properties).

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource fromResource = MapConfigSource.propertiesFromClasspath("diwan.properties");
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val fromResource = MapConfigSource.propertiesFromClasspath("diwan.properties")
    ```

Rules:

- The context class loader is tried first, then the loader of this library, and a leading slash in
  the name is ignored.
- A resource that is not found fails with `READ_FAILED`, thrown as
  `DiwanConfigReadFailedException`, and the error names only the resource name. A name
  that is empty or ends with `/` is a folder and fails the same way.
- Android: it works only for a resource packaged in the application.

## LayeredConfigSource

Several sources in priority order, such as the process environment over a properties file.
List the highest priority first. It answers lookups by name for a package's config class; it is not
the config tree of your application.

=== "Java"

    ```java
    import org.aristonis.diwan.config.source.LayeredConfigSource;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    ConfigSource env = LayeredConfigSource.of(processEnv, fileValues, defaults);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.LayeredConfigSource
    import org.aristonis.diwan.contracts.config.ConfigSource

    val env: ConfigSource = LayeredConfigSource.of(processEnv, fileValues, defaults)
    ```

Rules:

- The first layer that has a value for a name wins. Later layers are not asked. A stored `null` and
  an empty list are not a value, so the next layer answers. A higher layer cannot clear a list.
- The layers are asked on every read. A later write to a repository used as a layer shows;
  `snapshot("")` gives a source that stays fixed.
- Nothing else is merged or checked. There are no rules for lists or maps and no check when the
  source is built. A name may be a value in one layer and have names below it in another; each read
  follows the same first-wins rule.
- `keys(prefix)` is the union of the names of every layer, so `DB_HOST` can come from one layer and
  `DB_PORT` from another.
- `getStringList` makes one call to the first layer that has the name, so a layer that can change is
  read as one snapshot. Items are never mixed across layers.
- A `null` array or a `null` layer fails with a `NullPointerException`.

## MapConfigSource.interpolated(source, variables) { #interpolated }

Replaces references in the values of one source with values from another. The first argument holds
the references; the second supplies the variables.

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.config.source.MapConfigSource;

    MapConfigSource values = MapConfigSource.of(Map.of(
            "DB_URL", "jdbc:postgresql://${DB_HOST:-127.0.0.1}/app"));
    MapConfigSource variables = MapConfigSource.of(Map.of("DB_HOST", "db.internal"));

    MapConfigSource source = MapConfigSource.interpolated(values, variables);
    String url = source.get("DB_URL").orElse(""); // jdbc:postgresql://db.internal/app
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.config.source.MapConfigSource

    val values = MapConfigSource.of(
        mapOf("DB_URL" to "jdbc:postgresql://\${DB_HOST:-127.0.0.1}/app")
    )
    val variables = MapConfigSource.of(mapOf("DB_HOST" to "db.internal"))

    val source = MapConfigSource.interpolated(values, variables)
    val url: String = source.get("DB_URL").orElse("") // jdbc:postgresql://db.internal/app
    ```

The grammar is read once, from left to right:

| Text | Result |
|---|---|
| `${NAME}` | The value of `NAME` in the variables source. |
| `${NAME:-fallback}` | The fallback when `NAME` is missing or set to the empty text, as in a shell. |
| `$${` | The literal text `${`. The scan continues after it. |
| `$` not followed by `{` | Plain text. |

Rules:

- References do not nest, and replacement text is never scanned again. A value that a variable
  brings in and that itself contains `${...}` stays as it is.
- Only the forms in the table are read. Other shell forms have no meaning here: in
  `${NAME-fallback}` or `${NAME:?message}` the whole text inside the braces is taken as one variable
  name, which is normally missing, so the build fails.
- A variable name must be a valid configuration key without white space or control characters. The
  characters `$` and backslash in values, variables and fallbacks are copied as they are.
- Every value is resolved once, when the source is built. A variables source that changes later is
  not read again, and the source never changes after the build.
- A missing variable without a fallback therefore fails at build, not at the first read.
- A reference that is unclosed, nested, has an empty name or a malformed name fails with
  `INTERPOLATION_SYNTAX` (`DiwanConfigInterpolationSyntaxException`). A missing variable without a fallback fails with
  `INTERPOLATION_VARIABLE_MISSING` (`DiwanConfigInterpolationVariableMissingException`). Both carry the key, the second also the variable name, never a
  value.
- A `null` source or a `null` variables source fails with a `NullPointerException`.
- Keep the process environment out of the first argument: every value there is resolved at build, so an unrelated environment value that contains `${` fails the build or is rewritten. Pass the environment as the second argument, or put it in a layer above the interpolated source.
