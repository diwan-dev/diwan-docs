# Configuration reference

Every configuration key Diwan reads, in one place. The keys are the same for Maven and Gradle: Diwan reads them at run time from a source you give it, so nothing here depends on the build tool.

Configuration comes only through the contracts `ConfigSource` (`org.aristonis.diwan.contracts.config.ConfigSource`), in `DatabaseConfig.from(source)`. A source answers one question: what is the value of this key. The rules are:

- Values are read exactly as written. Diwan does not trim them, change their case or accept a wider form than the typed getter of the contracts accepts.
- A connection name and an option name read from a source contain no dot, because a key is walked one segment at a time.
- The source must not change after `from`: the drivers read their options from it again when a connection opens.
- A missing key and a key stored as `null` both mean "not set", so the default applies. An empty string is a value.

The `diwan-config` package gives ready sources: a map, the environment, a properties file, layered sources and `${VAR}` references. You can also write your own, see [Your own source](#your-own-source).

## Errors

- A value with the wrong form (a port that is not a number, a `foreign_keys` that is not `true` or `false`) is the contracts `DiwanContractsConfigException` with code `CONFIG_VALUE_INVALID`. It is not a `DiwanDatabaseException`. Its message names the full key, for example `database.connections.main.port`, and never the value. It reaches the caller of `from(...)`, or of the call that opens the connection, as thrown.
- A rule only Diwan knows (a range, two keys that must agree, a name that must exist) is a `DatabaseConfigException` with code `INVALID_CONFIG`. It names the connection and the key and never prints the value, so a mistyped secret does not reach a log.

## Building the manager from config

=== "Java"
    ```java
    ConfigSource source = new MapSource(Map.of(
            "database.default", "main",
            "database.connections.main.driver", "sqlite",
            "database.connections.main.database", ":memory:"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(source))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val source: ConfigSource = MapSource(mapOf(
        "database.default" to "main",
        "database.connections.main.driver" to "sqlite",
        "database.connections.main.database" to ":memory:",
    ))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(source))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

`MapSource` is the class from [Your own source](#your-own-source), or any source from `diwan-config`.

!!! warning "Build the manager once"
    Build the `DatabaseManager` once at application startup, share it, close it at shutdown (it is `AutoCloseable`). Each manager keeps its own cache of built connections per name. If you use models, call `ConnectionResolver.setDefault(...)` once as well; it belongs to the eloquent module (see [Models](models.md)). With a data source supplier each manager builds its own pool, and without one every session opens its own physical connection. A manager built per request or per loop step and never closed keeps its connections open, memory grows, and the database eventually reaches its connection limit.

## database.default

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `database.default` | `getString` | a connection name | none | none, required | Missing or stored as `null`: `DatabaseConfigException`, `Missing config key [database.default]`. A name with no connection under `database.connections.<name>`: `DatabaseConfigException` that lists the known connections. |

It is the connection `manager.connection()`, `manager.query()` and `manager.schema()` use when you give no name.

```properties
database.default=main
```

## Connection keys (all drivers)

A connection is `database.connections.<name>.<key>`. The `<name>` is the segment you choose; it is how you ask the manager for the connection and it appears in every error.

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `driver` | `getString` | `sqlite`, `pgsql` or `android`: the name of a registered connector | none | none, required | Missing or blank: `DatabaseConfigException`, `needs a driver`. |
| `url` | `getString` | A complete JDBC URL. When set, `host`, `port` and (for `pgsql`) `database` are not used. Masked wherever the config prints. | none | none | none |
| `host` | `getString` | Server host: a name, an IPv4 address, a bracketed IPv6 address, or several hosts separated by commas. An IPv6 address is bracketed for you. Required for `pgsql` when there is no `url`. | none | none | `pgsql`: a host holding `/ ? # & ; = @ \` `[` `]`, `%` (outside brackets), a space or a control character throws `DatabaseConfigException` |
| `port` | `getInt` | A whole number from 1 to 65535: digits with an optional leading minus, no plus sign, no space | none | `5432` for `pgsql` | Not a whole number: `DiwanContractsConfigException`. Outside 1 to 65535: `DatabaseConfigException`, `port must be between 1 and 65535`. |
| `database` | `getString` | For `pgsql`, the database name (required without `url`). For `sqlite`, a file path or `:memory:` (required without `url`). | none | none | `sqlite`: a value holding `?` throws `DatabaseConfigException`; put driver settings in `url` instead |
| `username` | `getString` | Login name, passed to the JDBC driver | none | none | none |
| `password` | `getString` | Password, passed to the JDBC driver. Masked as `***` wherever the config prints. | none | none | none |
| `prefix` | `getString` | ASCII letters, digits and underscores only, added in front of every table name | none | empty | `DiwanDatabaseException` when the connection is built. |
| `timezone` | `getString`, then the zone check | An IANA id (`Asia/Dubai`), a short id, `UTC` or a whole-minute offset (`+03:00`), as written. An empty value or one with a space fails. | none | none | `DatabaseConfigException`, `option timezone must name a time zone, a short id or a whole-minute offset` (or a message about characters that are not allowed). |
| `strict_transactions` | `getBoolean` | `true` or `false`, any ASCII case | none | `true` | `DiwanContractsConfigException`. |
| `thread_bound_transactions` | `getBoolean` | `true` or `false`, any ASCII case | none | `true` | `DiwanContractsConfigException`. |

- `timezone` is the zone the database's wall times are in. Models write and read date-times in it (see [Time zone](models.md#time-zone)). On `pgsql` it also sets the session zone of every connection.
- `strict_transactions` refuses a call from a thread that is inside a transaction it opened but goes through the root connection, when `thread_bound_transactions` is off (with binding on, the thread's root calls join the transaction instead). Switch it off only for code that writes outside the transaction on purpose.
- `thread_bound_transactions`: a root `transaction(...)` binds the thread that called it, so every other call that thread makes on the root (models, queries, relations) runs inside the transaction. Other threads are not joined. Switch it off to give the thread's root calls their own session again.

Any other key directly under a connection is an option for the connector: its name is listed on the connection and the connector reads it when the connection opens. The sections below list the ones the connectors read. An unknown option is ignored.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=localhost
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.prefix=app_
```

### Read side keys

A connection can name a second database for plain reads, under `database.connections.<name>.read.<key>`. See [Read and write hosts](connections.md#read-and-write-hosts).

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `read.host` | `getString` | Host of the read database | none | the connection's `host` | none |
| `read.port` | `getInt` | A whole number from 1 to 65535 | none | the connection's `port` | Not a whole number: `DiwanContractsConfigException`. Outside the range: `DatabaseConfigException` that names `database.connections.<name>.read.port`. |
| `read.database` | `getString` | Database name, or the file path for `sqlite` | none | the connection's `database` | none |
| `read.username` | `getString` | Login for the read database | none | the connection's `username` | none |
| `read.password` | `getString` | Password for the read database. Masked as `***` wherever the config prints. | none | the connection's `password` | none |
| `read.url` | `getString` | A complete JDBC URL for the read database. Masked wherever the config prints. | none | the connection's `url`, only when `read` sets none of `url`, `host`, `port` and `database` | none |

`read` is a group, not a value: giving `read` a value of its own, or any key under it other than the six above, throws a `DatabaseConfigException` that names the connection and the key. Whatever you do not set under `read.` the read side takes from the connection, including `driver` and `prefix`. A `sqlite` read side opens its database read-only, and an in-memory database cannot have one. On Android a read side is not accepted: the connection throws a `DatabaseConfigException` that names the connection.

```properties
database.connections.main.driver=pgsql
database.connections.main.host=primary.internal
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.read.host=replica.internal
```

## SQLite

Driver `sqlite`. Options are added to the JDBC URL, whether it comes from `url` or from `database`. A setting already written in the `url` itself is left as it is.

On the JVM, the `sqlite` connector comes with `diwan-database-sqlite-jdbc`, which also brings the SQLite JDBC driver. On Android, see [Android](android.md).

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `database` | `getString` | A file path or `:memory:`. A file opens that database. `:memory:` (also an empty target, `file::memory:` or `mode=memory`) opens one private in-memory database that lives as long as the connection. | none | none | Without `url` and `database`: `DatabaseConfigException`, `needs a database path or :memory:`. |
| `foreign_keys` | `getBoolean` | `true` or `false`, any ASCII case | none | `true` | `DiwanContractsConfigException`. |
| `busy_timeout` | `getLong` | A whole number from 0 to 2147483647 | milliseconds (`5000` = 5 seconds) | driver default (file); `30000` (in-memory) | Not a whole number: `DiwanContractsConfigException`. Below 0 or above 2147483647: `DatabaseConfigException`, `must be a number of milliseconds from 0 to 2147483647`. |
| `lock_wait` | `getLong` | A whole number from 1 to 2147483647 | milliseconds (`5000` = 5 seconds) | none | Not a whole number: `DiwanContractsConfigException`. Outside the range: `DatabaseConfigException`, `must be between 1 and 2147483647 milliseconds`. |
| `transaction_mode` | `getEnum` | `deferred`, `immediate` or `exclusive`, any ASCII case | none | the SQLite driver default, `deferred` | `DiwanContractsConfigException`. |

- `foreign_keys` turns on foreign key enforcement for every session.
- `busy_timeout` is how long a session waits for a lock before it fails. `lock_wait` is the same wait under the name every driver shares. When both are set they must give the same number of milliseconds, or the connection throws a `DatabaseConfigException`, `name the same wait and must agree`. On a file database `lock_wait` also sets how long a migration waits for the migration file lock (60 seconds when unset).
- `transaction_mode` is the kind of transaction `BEGIN` starts. Other letters that only look like these words (a dotless `i`, a long `s`) are refused.

```properties
database.connections.main.driver=sqlite
database.connections.main.database=/var/lib/shop/shop.db
database.connections.main.foreign_keys=true
database.connections.main.lock_wait=5000
database.connections.main.transaction_mode=immediate
```

## PostgreSQL

Driver `pgsql`. See also [connection keys](#connection-keys-all-drivers) for `host`, `port`, `database`, `username` and `password`.

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `sslmode` | `getString` | `disable`, `require`, `verify-full` and so on, as the PostgreSQL JDBC driver defines them. Added to the URL as the `sslmode` parameter; skipped when the `url` already has it. | none | none | none; an empty value is passed on as an empty parameter. |
| `search_path` | `getString` | The schema the session uses first. Added to the URL as `currentSchema`; skipped when the `url` already has `currentSchema`. | none | none | none |
| `schema` | `getString` | The same as `search_path`; used only when `search_path` is not set | none | none | none |
| `lock_wait` | `getLong` | A whole number from 1 to 2147483647. Adds `-c lock_timeout=<ms>` to the URL `options` parameter: how long a statement waits for a lock. | milliseconds (`5000` = 5 seconds) | none | Not a whole number: `DiwanContractsConfigException`. Outside the range: `DatabaseConfigException`. |
| `migration_lock` | `getString` | Name of the migration lock, a session advisory lock. Connections that name the same lock wait for each other. | none | `diwan-migrations` | Blank: `DatabaseConfigException`, `must not be blank`. |

The `timezone` key is shared by every driver (see [connection keys](#connection-keys-all-drivers)). On PostgreSQL Diwan also runs `SET TIME ZONE` on each connection it hands out, whether the data source is built from the settings or supplied. A pool that resets sessions with `DISCARD ALL` or `RESET ALL` undoes it: set the zone in the pool's init SQL or on the server instead. An offset such as `+03:00` means UTC+3. With no `timezone`, PostgreSQL converts a value with the session zone, which follows the JVM. Store an `Instant` in a `timestamptz` column, which keeps the moment whatever the zone.

A `pgsql` connection also gets a migration lock, a session advisory lock that keeps two processes from migrating one database at once. It uses the name `diwan-migrations` unless `migration_lock` names it otherwise, as in `database.connections.main.migration_lock=billing`. Separate applications that share one database should each use their own name, or they wait for each other's migrations.

```properties
database.connections.main.driver=pgsql
database.connections.main.url=jdbc:postgresql://db.internal:5432/shop
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10000
database.connections.main.timezone=UTC
```

## Android

Driver `android`. The database itself comes from the `SQLiteOpenHelper` you give `AndroidConnector.of(...)` in code, so the connection keys `url`, `host`, `port`, `database`, `username` and `password` are not read. `prefix`, `strict_transactions` and `thread_bound_transactions` still apply. See [Android](android.md).

| Key | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|
| `lock_wait` | `getLong` | A whole number from 1 to 2147483647. It is how long a session waits for a lock. It also sets how long a migration waits for the migration file lock (60 seconds when unset). | milliseconds (`5000` = 5 seconds) | unset: the database keeps its own timeout | Not a whole number: `DiwanContractsConfigException`. Outside the range: `DatabaseConfigException`. |
| `transaction_mode` | `getEnum` | `immediate` or `exclusive`, any ASCII case. `immediate` uses a non-exclusive transaction. | none | `exclusive` | Any other text: `DiwanContractsConfigException`. `deferred`: `DatabaseConfigException`, `Android cannot begin a deferred transaction; use immediate or exclusive`. |

```properties
database.connections.app.driver=android
database.connections.app.lock_wait=3000
database.connections.app.transaction_mode=immediate
```

## Custom connectors

A connector reads its own options from the source the user gave, through `config.source()`. The full key is `DatabaseConfig.CONNECTIONS + "." + config.name() + "." + option`, so an error names the connection that is wrong:

=== "Java"
    ```java
    String key = DatabaseConfig.CONNECTIONS + "." + config.name() + ".pool_size";
    int poolSize = config.source().getInt(key).orElse(10);
    ```
=== "Kotlin"
    ```kotlin
    val key = DatabaseConfig.CONNECTIONS + "." + config.name() + ".pool_size"
    val poolSize = config.source().getInt(key).orElse(10)
    ```

Use the typed getters and no parser of your own, so your keys follow the same rules as the ones above. The names of the options a connection has are listed in its `toString()`, never their values.

## Your own source

A source is a class with `get`, `keys` and `snapshot`. `snapshot(prefix)` returns a read-only source for one branch: its keys are relative to the prefix, and its values are fixed at the call. `prefix()` says which branch a source was read at, and is empty for a whole source.

This one reads a map. The key helpers in `ConfigKeys` join a key to the branch, check it and split it into segments the way the contract needs.

=== "Java"
    ```java
    import java.util.Collections;
    import java.util.HashMap;
    import java.util.List;
    import java.util.Map;
    import java.util.Optional;
    import java.util.Set;
    import java.util.TreeSet;
    import org.aristonis.diwan.contracts.config.ConfigKeys;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    final class MapSource implements ConfigSource {
        private final Map<String, String> entries;
        private final String branch;

        MapSource(Map<String, String> entries) {
            this(new HashMap<>(entries), "");
        }

        private MapSource(Map<String, String> entries, String branch) {
            this.entries = entries;
            this.branch = branch;
        }

        @Override
        public String prefix() {
            return branch;
        }

        @Override
        public Optional<String> get(String key) {
            String full = ConfigKeys.requireKey(ConfigKeys.join(branch, key));
            return Optional.ofNullable(entries.get(full));
        }

        @Override
        public Set<String> keys(String prefix) {
            String full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix));
            List<String> head = full.isEmpty()
                    ? Collections.<String>emptyList()
                    : ConfigKeys.segments(full);
            Set<String> names = new TreeSet<>();
            for (String key : entries.keySet()) {
                List<String> parts = ConfigKeys.segments(key);
                if (parts.size() > head.size() && parts.subList(0, head.size()).equals(head)) {
                    names.add(parts.get(head.size()));
                }
            }
            return Collections.unmodifiableSet(names);
        }

        @Override
        public ConfigSource snapshot(String prefix) {
            String full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix));
            return new MapSource(entries, full);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Collections
    import java.util.Optional
    import java.util.TreeSet
    import org.aristonis.diwan.contracts.config.ConfigKeys
    import org.aristonis.diwan.contracts.config.ConfigSource

    class MapSource private constructor(
        private val entries: Map<String, String>,
        private val branch: String,
    ) : ConfigSource {
        constructor(entries: Map<String, String>) : this(HashMap(entries), "")

        override fun prefix(): String = branch

        override fun get(key: String): Optional<String> {
            val full = ConfigKeys.requireKey(ConfigKeys.join(branch, key))
            return Optional.ofNullable(entries[full])
        }

        override fun keys(prefix: String): Set<String> {
            val full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix))
            val head: List<String> =
                if (full.isEmpty()) emptyList() else ConfigKeys.segments(full)
            val names = TreeSet<String>()
            for (key in entries.keys) {
                val parts = ConfigKeys.segments(key)
                if (parts.size > head.size && parts.subList(0, head.size) == head) {
                    names.add(parts[head.size])
                }
            }
            return Collections.unmodifiableSet(names)
        }

        override fun snapshot(prefix: String): ConfigSource {
            val full = ConfigKeys.requirePrefix(ConfigKeys.joinPrefix(branch, prefix))
            return MapSource(entries, full)
        }
    }
    ```

On Android API 28, write `new HashMap<>()` and `Collections.emptyList()` as above; do not use `Map.of`, `List.of` or `Set.of`, which Android only has from a later API level.

Check the class with the contract kit from `org.aristonis:diwan-contracts-testing` (test scope):

```java
import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;

new ConfigSourceContract(MapSource::new).verifyAll();
```

`verifyAll()` skips the check that runs under the Turkish locale, because it changes the JVM default locale. Run that check alone, from `checks()`, and never in parallel with other tests.

## Connection settings in code

These are not config keys. You set them on `Connection.builder()` when you assemble a connection yourself; a connector built through `DatabaseManager` sets `name`, `tablePrefix`, `strictTransactions` and `threadBoundTransactions` from the config for you.

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `name(...)` | text | none, required | The connection name shown in every `QueryException`. A blank name throws. |
| `tablePrefix(...)` | text | empty | Same as the `prefix` key. Anything but ASCII letters, digits and underscores throws `DiwanDatabaseException`. |
| `strictTransactions(...)` | `boolean` | `true` | Same as the `strict_transactions` key. |
| `threadBoundTransactions(...)` | `boolean` | `true` | Same as the `thread_bound_transactions` key. |
| `showBindingsInErrors(...)` | `boolean` | `false` | Appends binding values to `QueryException` messages. Bindings can hold personal data, so it is off; the exception carries them in `getBindings()` either way. |
| `onCleanupFailure(...)` | `Consumer<Throwable>` | logs a warning through `java.util.logging` | Receives a failure to give a session back after the work already succeeded. Such a failure never fails the call. May be called from any thread. |
| `queryLogLimit(...)` | whole number, 1 or more | `1000` | How many statements the query log keeps once `enableQueryLog()` is on; the oldest entry is dropped when it is full. |
| `listener(...)` | `ConnectionListener` | none | Adds a listener for query and transaction events; call it once per listener. |
| `DatabaseManager.builder().dataSource(name, supplier)` | `Supplier<DataSource>` | none | Gives a connection your own data source (for example a pool) instead of the JDBC URL from the config. |

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .tablePrefix("app_")
            .strictTransactions(true)
            .threadBoundTransactions(true)
            .showBindingsInErrors(false)
            .onCleanupFailure(e -> log.warn("cleanup failed", e))
            .queryLogLimit(500)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .tablePrefix("app_")
        .strictTransactions(true)
        .threadBoundTransactions(true)
        .showBindingsInErrors(false)
        .onCleanupFailure { e -> log.warn("cleanup failed", e) }
        .queryLogLimit(500)
        .build()
    ```


## Migrations

The migrations settings are set in code on the `Migrator.Builder`; no properties key exists for them. `Migrator.of(manager, name)` already adds the connection's own lock when its connector has one (`pgsql` does; `sqlite` does for a file database, a `.migrate.lock` file beside the database file, and has none in memory; `android` does when the helper has a database name).

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `table(...)` | text | `migrations` | The migrations table, without the connection `prefix`. The prefixed name must be lowercase letters, digits and underscores, start with a letter or underscore, and be at most 63 characters, otherwise `build()` throws. |
| `lock(...)` | `MigrationLock` | `MigrationLock.NONE` | The lock taken around every run, rollback and reset. |
| `group(...)` | text | none | Gives the migrator its own group of migration records: lowercase letters, digits and underscores, 1 to 63 characters. A grouped migrator reads and writes only the rows of its group. |
| `allowMissingOnRollback()` | none | off: rollback and reset are refused when a record has no migration | Lets them go ahead and reports unknown records as `NOT_FOUND`. |

=== "Java"
    ```java
    Migrator migrator = Migrator.of(db, "main")
            .table("schema_history")
            .allowMissingOnRollback()
            .migrations(migrations)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val migrator = Migrator.of(db, "main")
        .table("schema_history")
        .allowMissingOnRollback()
        .migrations(migrations)
        .build()
    ```


## Full example

```properties
# src/main/resources/database.properties
database.default=main

# PostgreSQL, the main database
database.connections.main.driver=pgsql
database.connections.main.host=localhost
database.connections.main.port=5432
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=change-me
database.connections.main.prefix=app_
database.connections.main.strict_transactions=true
database.connections.main.sslmode=require
database.connections.main.search_path=app
database.connections.main.lock_wait=10000

# SQLite, a local cache
database.connections.cache.driver=sqlite
database.connections.cache.database=/var/lib/shop/cache.db
database.connections.cache.foreign_keys=true
database.connections.cache.busy_timeout=5000
database.connections.cache.transaction_mode=immediate

# SQLite, in memory (tests)
database.connections.test.driver=sqlite
database.connections.test.database=:memory:

# Android (the helper is given in code)
database.connections.app.driver=android
database.connections.app.lock_wait=3000
database.connections.app.transaction_mode=immediate
```

A source from `diwan-config` can load this file; the keys and plain values above are the only input Diwan needs.
