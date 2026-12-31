# Configuration reference

Every configuration key Diwan reads, in one place. The keys are the same for Maven and Gradle: Diwan reads them at run time, so nothing here depends on the build tool.

Configuration has two parts:

- A config file, `DatabaseConfigFile` (`org.aristonis.diwan.database.config`). It is the one place for every key and default. It reads environment names such as `DB_HOST`.
- A `ConfigSource` (`org.aristonis.diwan.contracts.config.ConfigSource`) that you supply. It answers those names with values.

You give both to `DatabaseConfig.from(file, env)`. `from` reads the file once and keeps a copy. A later change of the source is not seen. An application that uses `diwan-config` has a [second way](#with-diwan-config).

The `diwan-config` package gives ready sources (map, environment, properties file, layered sources and `${VAR}` references) and `MapConfigRepository`, the application's config tree built from `ConfigFile` objects (`of(env, files...)`, `of(Map)`, `empty()`), which is itself a `ConfigSource`. An application that keeps all its config in one repository passes it to `DatabaseConfig.from(config)`, see [With diwan-config](#with-diwan-config). You can also write your own source, see [Your own source](#your-own-source).

## Building the manager from config

There are two ways to give the database its config. Choose by where your application keeps its config.

### Diwan Database alone { #diwan-database-alone }

Call `DatabaseConfig.from(new DatabaseConfigFile(), env)`. `env` answers the `DB_` names.

=== "Java"
    ```java
    ConfigSource env = new MapSource(Map.of(
            "DB_CONNECTION", "sqlite",
            "DB_DATABASE", "/var/lib/shop/shop.db"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(new DatabaseConfigFile(), env))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val env: ConfigSource = MapSource(mapOf(
        "DB_CONNECTION" to "sqlite",
        "DB_DATABASE" to "/var/lib/shop/shop.db",
    ))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(DatabaseConfigFile(), env))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

`MapSource` is the class from [Your own source](#your-own-source), or any source from `diwan-config`. `new MapSource(System.getenv())` reads the process environment.

### With diwan-config { #with-diwan-config }

Use this way when your application keeps all its config in one repository, a `MapConfigRepository` (`org.aristonis.diwan.config.store`). Build it with `DatabaseConfigFile` among its files, then pass it alone to `from`.

=== "Java"
    ```java
    // env is the source of the example above
    MapConfigRepository config = MapConfigRepository.of(env,
            new DatabaseConfigFile());   // add the config files of your other packages here
    config.set("database.connections.sqlite.lock_wait", "5000");   // set before from, so it is read

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(config))
            .connector(new SQLiteConnector(), new PostgresConnector())
            .build();
    ```
=== "Kotlin"
    ```kotlin
    // env is the source of the example above
    val config = MapConfigRepository.of(env,
        DatabaseConfigFile())   // add the config files of your other packages here
    config.set("database.connections.sqlite.lock_wait", "5000")   // set before from, so it is read

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(config))
        .connector(SQLiteConnector(), PostgresConnector())
        .build()
    ```

`from(config)` reads the values under `database`, changes made with `config.set(...)` before the call included. It takes a fixed copy: a later change of the repository does not reach a running database. Connection values are checked at the same moment and with the same errors as in the first way.

!!! warning "Do not mix the two ways"
    - `from(new DatabaseConfigFile(), config)` passes the repository as `env`. The file asks it for `DB_` names, so the `database` values in the repository are ignored.
    - `from(env)` passes the env source as the config. It fails with `CONFIG_KEY_MISSING` for `database.default`.

`DatabaseConfigFile` is the definition: every key with its default. `DatabaseConfig` is the loaded result that the manager works with.

!!! warning "Build the manager once"
    Build the `DatabaseManager` once at application startup, share it, close it at shutdown (it is `AutoCloseable`). Each manager keeps its own cache of built connections per name. If you use models, call `ConnectionResolver.setDefault(...)` once as well; it belongs to the eloquent module (see [Models](models.md)). With a data source supplier each manager builds its own pool, and without one every session opens its own physical connection. A manager built per request or per loop step and never closed keeps its connections open, memory grows, and the database eventually reaches its connection limit.

## The config file

`DatabaseConfigFile` holds `default` and three connections: `sqlite`, `pgsql` and `android`. All its keys sit under `database`. The name in the list is the connection name. `driver` is a field inside the connection.

| Env name | Sets | Default | Connections that read it |
|---|---|---|---|
| `DB_CONNECTION` | `default` | `sqlite` | all |
| `DB_URL` | `url` | not set | `sqlite`, `pgsql` |
| `DB_HOST` | `host` | `127.0.0.1` | `pgsql` |
| `DB_PORT` | `port` | `5432` | `pgsql` |
| `DB_DATABASE` | `database` | not set | `sqlite`, `pgsql` |
| `DB_USERNAME` | `username` | not set | `pgsql` |
| `DB_PASSWORD` | `password` | not set | `pgsql` |
| `DB_FOREIGN_KEYS` | `foreign_keys` | `true` | `sqlite` |
| `DB_LOCK_WAIT` | `lock_wait` | not set | all |
| `DB_SSLMODE` | `sslmode` | not set | `pgsql` |
| `DB_TIMEZONE` | `timezone` | not set | all |

With only the class and no env values, the default connection is `sqlite` and its first use fails with `Config key [database.connections.sqlite.database] must name a database path or :memory:`.

!!! warning "Some env names are shared"
    `DB_URL`, `DB_DATABASE`, `DB_LOCK_WAIT` and `DB_TIMEZONE` are read by more than one connection. Set `DB_CONNECTION` to match them. A PostgreSQL `DB_URL` without `DB_CONNECTION=pgsql` reaches the `sqlite` connection, which refuses it. An application that uses two connections at the same time needs its own env names, see [Two connections](#two-connections). `DB_CONNECTION` is easy to forget. With both connectors registered, `DB_HOST` and `DB_DATABASE=shop` but no `DB_CONNECTION`, the application works without any error on a local SQLite file named `shop`. Register only the connectors the application uses: then a wrong connection fails at its first use, because no connector is registered for its driver.

## Values

Values are read exactly as written. Diwan does not trim them, change their case or accept a wider form than the typed getter of the contracts accepts. A SQLite path with a space at the end names a file with that space, and `":memory: "` with a space at the end is a file, not memory.

A missing key, a key stored as `null` and an empty list or group all mean "not set". Diwan adds no default of its own: a key that the file leaves out is left to the connection or to the database driver.

An empty string is a value. If your source loads a `.env` file, check for lines that end at the `=`.

!!! warning "Empty values, flags and `null`"
    - `DB_PORT=`, `DB_LOCK_WAIT=`, `DB_FOREIGN_KEYS=` and `DB_TIMEZONE=` are refused when the connector reads them.
    - `DB_URL=` is refused. Delete the line instead.
    - `DB_PASSWORD=` is an empty password.
    - `DB_PASSWORD=null` is the password `null`, four letters. Delete the line to leave it not set.
    - `DB_FOREIGN_KEYS` takes `true` or `false` in any letter case. `0`, `1`, `yes`, `no`, `on` and `off` are refused.

A connection name and an option name contain no dot, because a key is walked one segment at a time.

## When a value is checked

`DatabaseConfig.from(file, env)` checks only the file as a whole:

- the file's `key()` is `database`;
- no name has a dot, and every value has a type a config can hold (text, number, boolean, enum, duration, list, map);
- `default` is set and names a connection.

`DatabaseConfig.from(config)` checks only `default`. The repository has already checked the names and value types. A file with another `key()` sits under that key, so `from(config)` does not find it and fails with `CONFIG_KEY_MISSING` for `database.default`.

A value inside a connection is checked when it is read, and the connector reads it when the manager opens the connection. `DatabaseConfig.connection(name)` reads nothing, so it does not throw for a wrong value. A setting the connector does not read is not checked, such as a bad `port` on `sqlite`, or a bad `host` on `pgsql` when `url` is set. So a bad `DB_PORT` never stops an application that uses only `sqlite`. With a supplied data source, `timezone` and `lock_wait` are always checked first. `migration_lock` is read when a migrator for the connection is first built.

On a server, `db.connection()` reads the settings of the default connection only, and it does not contact PostgreSQL. To find a wrong host or password at startup, open each connection the application uses by its name and run one query:

=== "Java"
    ```java
    // The connections this application uses, by name.
    for (String name : List.of("pgsql", "sqlite")) {
        db.connection(name).statement("select 1");   // opens the connection and runs one query
    }
    ```
=== "Kotlin"
    ```kotlin
    // The connections this application uses, by name.
    for (name in listOf("pgsql", "sqlite")) {
        db.connection(name).statement("select 1")   // opens the connection and runs one query
    }
    ```

Do not loop over `names()`: the shipped file holds connections that an application has no connector for, and a later version may add more. `statement` runs on the write side. A [read side](connections.md#read-and-write-hosts) is contacted only by a read, such as `selectOne("select 1")`.

## Errors

| Problem | Error |
|---|---|
| A required key is missing or `null`: `database.default`, or the `driver` of a connection. A connection that is a plain value instead of a group has no `driver`. | contracts `DiwanContractsConfigException`, code `CONFIG_KEY_MISSING` |
| A wrong form (a port that is not a number, `foreign_keys=0`), or a list or group that is not empty where a setting takes one value | contracts `DiwanContractsConfigException`, code `CONFIG_VALUE_INVALID` |
| A rule only Diwan knows: a range, a blank driver, an unknown default, an unknown read key, an `open_mode` on a SQLite read side, an empty `url`, a missing database path or host, `busy_timeout` and `lock_wait` that differ, a file whose key is not `database` | `DatabaseConfigException`, code `INVALID_CONFIG` |

A contracts exception is not a `DiwanDatabaseException`. It reaches the caller of `from(...)`, or of the call that opens the connection, as thrown.

The error for a bad value names the full key, for example `database.connections.pgsql.port`, and `key()` of a `DatabaseConfigException` returns that full key. After the error code, most of its messages read `Config key [<full key>] ...`. Two do not: an unknown default (`Default connection [x] is not configured. Known connections: ...`) and a wrong file key (`The config file must have the key [database]`). A refused read side value names `read.<option>`. No error shows a value, so a mistyped secret does not reach a log. A connection name or a driver name may be shown.

## database.default

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `database.default` | `DB_CONNECTION` | `require` | the name of a connection | none | `sqlite` | Missing or `null`: `CONFIG_KEY_MISSING`. A name with no connection, an empty one included: `DatabaseConfigException` that lists the known connections. |

It is the connection `manager.connection()`, `manager.query()` and `manager.schema()` use when you give no name.

## Connection keys (all drivers)

A connection is `database.connections.<name>.<key>`. The `<name>` is how you ask the manager for the connection, and it appears in every error about it. The env names and defaults below are those of `DatabaseConfigFile`.

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `driver` | none | `require` | `sqlite`, `pgsql`, `android`, or the name of your own connector | none | `sqlite`, `pgsql`, `android` | Missing or `null`: `CONFIG_KEY_MISSING`. Blank: `DatabaseConfigException`, `must name a driver`. No connector registered for it: `DiwanDatabaseException`. |
| `url` | `DB_URL` (`sqlite`, `pgsql`) | `getString` | A complete JDBC URL. When set, `host`, `port` and (for `pgsql`) `database` are not used. Masked wherever the config prints. | none | not set | Empty: `DatabaseConfigException`, `must not be empty`. |
| `host` | `DB_HOST` (`pgsql`) | `getString` | Server host: a name, an IPv4 address, a bracketed or bare IPv6 address, or several hosts separated by commas. Required for `pgsql` when there is no `url`. | none | `127.0.0.1` (`pgsql`) | `pgsql`: empty, or holding `/ ? # & ; = @ \` `[` `]`, `%` (outside brackets), a space or a control character: `DatabaseConfigException`, `is not a plain host name or address`. |
| `port` | `DB_PORT` (`pgsql`) | `getInt` | A whole number from 1 to 65535: digits, no plus sign, no space | none | `5432` (`pgsql`). Not set: the URL holds no port and the PostgreSQL driver uses 5432. | Not a whole number: `CONFIG_VALUE_INVALID`. Outside the range: `DatabaseConfigException`, `must be between 1 and 65535`. |
| `database` | `DB_DATABASE` (`sqlite`, `pgsql`) | `getString` | For `pgsql`, the database name. For `sqlite`, a file path or `:memory:`. Required without `url`. | none | not set | Missing or blank without `url`: `DatabaseConfigException`. |
| `username` | `DB_USERNAME` (`pgsql`) | `getString` | Login name, passed to the JDBC driver | none | not set | none |
| `password` | `DB_PASSWORD` (`pgsql`) | `getString` | Password, passed to the JDBC driver. Masked as `***` wherever the config prints. | none | not set | none |
| `prefix` | none | `getString` | ASCII letters, digits and underscores only, added in front of every table name | none | empty | `DiwanDatabaseException` when the connection is built. |
| `lock_wait` | `DB_LOCK_WAIT` | `getLong` | A whole number from 1 to 2147483647 | milliseconds (`5000` = 5 seconds) | not set | Not a whole number: `CONFIG_VALUE_INVALID`. Outside the range: `DatabaseConfigException`, `must be between 1 and 2147483647 milliseconds`. |
| `timezone` | `DB_TIMEZONE` | `getString`, then the zone check | An IANA id (`Asia/Dubai`), a short id, `UTC` or a whole-minute offset (`+03:00`) | none | not set | An empty value, a space or another bad value: `DatabaseConfigException`. |
| `strict_transactions` | none | `getBoolean` | `true` or `false`, any ASCII case | none | `true` | `CONFIG_VALUE_INVALID`. |
| `thread_bound_transactions` | none | `getBoolean` | `true` or `false`, any ASCII case | none | `true` | `CONFIG_VALUE_INVALID`. |

- `lock_wait` is how long a session waits for a lock. See [Lock wait](connections.md#lock-wait).
- `timezone` is the zone the database's wall times are in. Models write and read date-times in it (see [Time zone](models.md#time-zone)). On `pgsql` it also sets the session zone of every connection.
- `strict_transactions` refuses a root call from a thread inside a transaction of the connection that it is not bound to: one started on a `session(...)` connection, a `beginTransaction()` scope, or any transaction when `thread_bound_transactions` is off. See [Strict transactions](connections.md#strict-transactions). Switch it off only for code that writes outside the transaction on purpose.
- `thread_bound_transactions`: a root `transaction(...)` binds the thread that called it, so every other call that thread makes on the root (models, queries, relations) runs inside the transaction. Other threads are not joined. Switch it off to give the thread's root calls their own session again.

Any other key directly under a connection is an option. A connector reads it when the connection opens, and an option that no connector reads is ignored. The sections below list the options the built-in connectors read.

A setting takes a single value. A list or a group (map) under a setting that is read is refused with the contracts `CONFIG_VALUE_INVALID`, which names the full key. An empty list or group means not set.

### Read side keys

A connection can name a second database for plain reads, under `database.connections.<name>.read.<key>`. See [Read and write hosts](connections.md#read-and-write-hosts). `DatabaseConfigFile` lists these keys with no env name and no value, so it has no read side. To get one, give the keys a value in your [copy](#changing-the-config).

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `read.host` (`pgsql`) | none | `getString` | Host of the read database | none | the connection's `host` | As `host`. |
| `read.port` (`pgsql`) | none | `getInt` | A whole number from 1 to 65535 | none | the connection's `port` | Not a whole number: `CONFIG_VALUE_INVALID`. Outside the range: `DatabaseConfigException`. |
| `read.database` (`sqlite`, `pgsql`) | none | `getString` | Database name, or the file path for `sqlite` | none | the connection's `database` | As `database`. |
| `read.username` (`pgsql`) | none | `getString` | Login for the read database | none | the connection's `username` | none |
| `read.password` (`pgsql`) | none | `getString` | Password for the read database. Masked as `***` wherever the config prints. | none | the connection's `password` | none |
| `read.url` (`sqlite`, `pgsql`) | none | `getString` | A complete JDBC URL for the read database. Masked wherever the config prints. | none | the connection's `url`, only when `read` sets none of `url`, `host`, `port` and `database` | Empty: `DatabaseConfigException`. |

The connection names in brackets are the ones whose `read` group the shipped file lists. `read` is a group, not a value: giving `read` a value of its own, or any key under it other than the six above, throws a `DatabaseConfigException`. Whatever you do not set under `read.` the read side takes from the connection, including `driver` and `prefix`. A `sqlite` read side always opens its database read-only. An `open_mode` in `read.url`, or in a `url` that the read side inherits, is refused with a `DatabaseConfigException` that names the full key. On the write side, an `open_mode` in `url` is used as given. An in-memory database cannot have a read side. On Android a read side is not accepted.

## SQLite

Driver `sqlite`. Options are added to the JDBC URL, whether it comes from `url` or from `database`. A setting already written in the `url` itself is left as it is. The one exception is `open_mode` on a [read side](#read-side-keys), which is refused.

On the JVM, the `sqlite` connector comes with `diwan-database-sqlite-jdbc`, which also brings the SQLite JDBC driver. On Android, see [Android](android.md).

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `url` | `DB_URL` | `getString` | A URL that starts with `jdbc:sqlite:`, in any letter case | none | not set | Another URL: `DatabaseConfigException`, `must start with jdbc:sqlite:`. Not checked when you supply a data source. |
| `database` | `DB_DATABASE` | `getString` | A file path or `:memory:`. A file opens that database. A value that starts with `:resource:` is refused; a `url` is used as written. `:memory:` (also an empty target, `file::memory:` or `mode=memory`) opens one private in-memory database that lives as long as the connection. | none | not set | Without `url` and `database`, or blank: `DatabaseConfigException`, `must name a database path or :memory:`. A `?` in it: `must not contain a ? character`; put driver settings in `url`. Starting with `:resource:`: `DatabaseConfigException`. |
| `foreign_keys` | `DB_FOREIGN_KEYS` | `getBoolean` | `true` or `false`, any ASCII case | none | `true`. A file without the key: foreign keys off. | `CONFIG_VALUE_INVALID`. |
| `busy_timeout` | none | `getLong` | A whole number from 0 to 2147483647 | milliseconds (`5000` = 5 seconds) | not set: driver default (file), `30000` (in-memory) | Not a whole number: `CONFIG_VALUE_INVALID`. Outside the range: `DatabaseConfigException`. |
| `transaction_mode` | none | `getEnum` | `deferred`, `immediate` or `exclusive`, any ASCII case | none | not set: the SQLite driver default, `deferred` | `CONFIG_VALUE_INVALID`. |

!!! warning "A copy without `foreign_keys` runs with foreign keys off"
    SQLite leaves foreign keys off unless a connection turns them on. `DatabaseConfigFile` turns them on. A copy of the file that leaves out `foreign_keys` runs without them, and no error says so.

- `busy_timeout` is how long a session waits for a lock before it fails. `lock_wait` is the same wait under the name every driver shares. When both are set they must give the same number of milliseconds, or the connection throws a `DatabaseConfigException`, `must agree with busy_timeout: both name the same wait`. On a file database `lock_wait` also sets how long a migration waits for the migration file lock (60 seconds when unset).
- `transaction_mode` is the kind of transaction `BEGIN` starts.
- A data source you supply is used as it is, so `url`, `database`, `foreign_keys`, `busy_timeout` and `transaction_mode` are not applied to it.

## PostgreSQL

Driver `pgsql`. See also [connection keys](#connection-keys-all-drivers) for `url`, `host`, `port`, `database`, `username`, `password`, `lock_wait` and `timezone`.

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `sslmode` | `DB_SSLMODE` | `getString` | `disable`, `require`, `verify-full` and so on, as the PostgreSQL JDBC driver defines them. Added to the URL as the `sslmode` parameter; skipped when the `url` already has it. | none | not set | A list or a group: `CONFIG_VALUE_INVALID`. An empty text is passed on as an empty parameter. |
| `search_path` | none | `getString` | Text: one schema, or several separated by commas, such as `tenant,public`, never a list. It becomes the session's `search_path`. Added to the URL as `currentSchema`; skipped when the `url` already has `currentSchema`. | none | not set | A list or a group: `CONFIG_VALUE_INVALID`. |
| `schema` | none | `getString` | The same as `search_path`; used only when `search_path` is not set | none | not set | A list or a group: `CONFIG_VALUE_INVALID`. |
| `migration_lock` | none | `getString` | Name of the migration lock, a session advisory lock. Connections that name the same lock wait for each other. | none | `diwan-migrations` | Blank: `DatabaseConfigException`, `must not be blank`. A list or a group: `CONFIG_VALUE_INVALID`. |

With no `sslmode`, in the settings or in the `url`, the PostgreSQL JDBC driver uses `prefer`. It falls back to plain text when the server, or someone on the network, refuses TLS. For a remote server use `verify-full`: it encrypts and checks the server's certificate and host name. It needs the certificate of the authority that signed the server's certificate, which the driver reads from `~/.postgresql/root.crt` by default. `require` encrypts but does not check the server. See the [driver's SSL page](https://jdbc.postgresql.org/documentation/ssl/).

On `pgsql`, `lock_wait` adds `-c lock_timeout=<ms>` to the URL `options` parameter.

A data source you supply is used as it is, so `url`, `host`, `port`, `database`, `username`, `password`, `sslmode`, `search_path`, `schema` and `lock_wait` are not applied to it. Set them on your pool. `timezone` and `migration_lock` still apply.

On PostgreSQL Diwan also runs `SET TIME ZONE` for `timezone` on each connection it hands out, whether the data source is built from the settings or supplied. A pool that resets sessions with `DISCARD ALL` or `RESET ALL` undoes it: set the zone in the pool's init SQL or on the server instead. An offset such as `+03:00` means UTC+3. With no `timezone`, PostgreSQL converts a value with the session zone, which follows the JVM. Store an `Instant` in a `timestamptz` column, which keeps the moment whatever the zone.

A `pgsql` connection also gets a migration lock, a session advisory lock that keeps two processes from migrating one database at once. Separate applications that share one database should each use their own `migration_lock` name, or they wait for each other's migrations.

## Android

Driver `android`. The database itself comes from the `SQLiteOpenHelper` you give `AndroidConnector.of(...)` in code, so the connection keys `url`, `host`, `port`, `database`, `username` and `password` are not used. `prefix`, `timezone`, `strict_transactions` and `thread_bound_transactions` still apply. `DB_CONNECTION=android` is enough to use the shipped `android` connection. A read side is refused with a `DatabaseConfigException`. See [Android](android.md).

| Key | Env name | Getter | Accepted values | Unit | Default | Error when bad |
|---|---|---|---|---|---|---|
| `lock_wait` | `DB_LOCK_WAIT` | `getLong` | A whole number from 1 to 2147483647. It is how long a session waits for a lock. It also sets how long a migration waits for the migration file lock (60 seconds when unset). | milliseconds (`5000` = 5 seconds) | not set: the database keeps its own timeout | Not a whole number: `CONFIG_VALUE_INVALID`. Outside the range: `DatabaseConfigException`. |
| `transaction_mode` | none | `getEnum` | `immediate` or `exclusive`, any ASCII case. `immediate` uses a non-exclusive transaction. | none | not set: `exclusive` | Any other text: `CONFIG_VALUE_INVALID`. `deferred`: `DatabaseConfigException`, `must be immediate or exclusive`. |

## Changing the config

To change a key or a default, to name connections your own way, or to use two connections of one driver, copy `DatabaseConfigFile` into your application's own config package, edit the copy and pass it to `from` (or, [with diwan-config](#with-diwan-config), to `MapConfigRepository.of`). Copy it, do not extend it. Nothing is merged: the copy is the whole configuration.

After you upgrade Diwan, compare your copy with the shipped class. A key that your copy lacks is not set, and no error says so (only `default` and `driver` are required).

This copy changes one default: without `DB_DATABASE`, the `sqlite` connection opens `app.db`.

=== "Java"
    ```java
    package com.example.app.config;

    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.config.ConfigFile;
    import org.aristonis.diwan.contracts.config.ConfigSource;

    public class DatabaseConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> sqliteRead = new LinkedHashMap<>();
            sqliteRead.put("url", null);
            sqliteRead.put("database", null);

            Map<String, Object> sqlite = new LinkedHashMap<>();
            sqlite.put("driver", "sqlite");
            sqlite.put("url", env.getString("DB_URL").orElse(null));
            sqlite.put("database", env.getString("DB_DATABASE").orElse("app.db"));   // changed
            sqlite.put("prefix", "");
            sqlite.put("foreign_keys", env.getString("DB_FOREIGN_KEYS").orElse("true"));
            sqlite.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            sqlite.put("busy_timeout", null);
            sqlite.put("transaction_mode", null);
            sqlite.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            sqlite.put("strict_transactions", "true");
            sqlite.put("thread_bound_transactions", "true");
            sqlite.put("read", sqliteRead);

            Map<String, Object> pgsqlRead = new LinkedHashMap<>();
            pgsqlRead.put("url", null);
            pgsqlRead.put("host", null);
            pgsqlRead.put("port", null);
            pgsqlRead.put("database", null);
            pgsqlRead.put("username", null);
            pgsqlRead.put("password", null);

            Map<String, Object> pgsql = new LinkedHashMap<>();
            pgsql.put("driver", "pgsql");
            pgsql.put("url", env.getString("DB_URL").orElse(null));
            pgsql.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            pgsql.put("port", env.getString("DB_PORT").orElse("5432"));
            pgsql.put("database", env.getString("DB_DATABASE").orElse(null));
            pgsql.put("username", env.getString("DB_USERNAME").orElse(null));
            pgsql.put("password", env.getString("DB_PASSWORD").orElse(null));
            pgsql.put("prefix", "");
            pgsql.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            pgsql.put("sslmode", env.getString("DB_SSLMODE").orElse(null));
            pgsql.put("search_path", null);
            pgsql.put("schema", null);
            pgsql.put("migration_lock", "diwan-migrations");
            pgsql.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            pgsql.put("strict_transactions", "true");
            pgsql.put("thread_bound_transactions", "true");
            pgsql.put("read", pgsqlRead);

            Map<String, Object> android = new LinkedHashMap<>();
            android.put("driver", "android");
            android.put("prefix", "");
            android.put("lock_wait", env.getString("DB_LOCK_WAIT").orElse(null));
            android.put("transaction_mode", null);
            android.put("timezone", env.getString("DB_TIMEZONE").orElse(null));
            android.put("strict_transactions", "true");
            android.put("thread_bound_transactions", "true");

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("sqlite", sqlite);
            connections.put("pgsql", pgsql);
            connections.put("android", android);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("sqlite"));
            values.put("connections", connections);
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    package com.example.app.config

    import org.aristonis.diwan.contracts.config.ConfigFile
    import org.aristonis.diwan.contracts.config.ConfigSource

    class DatabaseConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val sqlite = linkedMapOf<String, Any?>(
                "driver" to "sqlite",
                "url" to env.getString("DB_URL").orElse(null),
                "database" to env.getString("DB_DATABASE").orElse("app.db"),   // changed
                "prefix" to "",
                "foreign_keys" to env.getString("DB_FOREIGN_KEYS").orElse("true"),
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "busy_timeout" to null,
                "transaction_mode" to null,
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
                "read" to linkedMapOf<String, Any?>("url" to null, "database" to null),
            )

            val pgsql = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "url" to env.getString("DB_URL").orElse(null),
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "prefix" to "",
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "sslmode" to env.getString("DB_SSLMODE").orElse(null),
                "search_path" to null,
                "schema" to null,
                "migration_lock" to "diwan-migrations",
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
                "read" to linkedMapOf<String, Any?>(
                    "url" to null, "host" to null, "port" to null,
                    "database" to null, "username" to null, "password" to null),
            )

            val android = linkedMapOf<String, Any?>(
                "driver" to "android",
                "prefix" to "",
                "lock_wait" to env.getString("DB_LOCK_WAIT").orElse(null),
                "transaction_mode" to null,
                "timezone" to env.getString("DB_TIMEZONE").orElse(null),
                "strict_transactions" to "true",
                "thread_bound_transactions" to "true",
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("sqlite"),
                "connections" to linkedMapOf("sqlite" to sqlite, "pgsql" to pgsql, "android" to android),
            )
        }
    }
    ```

Pass the copy where you passed the shipped file:

=== "Java"
    ```java
    DatabaseConfig config = DatabaseConfig.from(new com.example.app.config.DatabaseConfigFile(), env);
    ```
=== "Kotlin"
    ```kotlin
    val config = DatabaseConfig.from(com.example.app.config.DatabaseConfigFile(), env)
    ```

### Two connections

A file can name its connections and env names as it likes. This one has a PostgreSQL connection `main`, the default, and a SQLite connection `cache` with its own env name, so the two do not share `DB_DATABASE`.

=== "Java"
    ```java
    public class ShopConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> main = new LinkedHashMap<>();
            main.put("driver", "pgsql");
            main.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            main.put("port", env.getString("DB_PORT").orElse("5432"));
            main.put("database", env.getString("DB_DATABASE").orElse(null));
            main.put("username", env.getString("DB_USERNAME").orElse(null));
            main.put("password", env.getString("DB_PASSWORD").orElse(null));
            main.put("sslmode", env.getString("DB_SSLMODE").orElse(null));

            Map<String, Object> cache = new LinkedHashMap<>();
            cache.put("driver", "sqlite");
            cache.put("database", env.getString("CACHE_DATABASE").orElse("cache.db"));
            cache.put("foreign_keys", "true");

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("main", main);
            connections.put("cache", cache);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("main"));
            values.put("connections", connections);
            return values;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    class ShopConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val main = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "sslmode" to env.getString("DB_SSLMODE").orElse(null),
            )

            val cache = linkedMapOf<String, Any?>(
                "driver" to "sqlite",
                "database" to env.getString("CACHE_DATABASE").orElse("cache.db"),
                "foreign_keys" to "true",
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("main"),
                "connections" to linkedMapOf("main" to main, "cache" to cache),
            )
        }
    }
    ```

## Custom connectors

A custom connector reads one option of its connection with `config.option(name, type)`. The result is empty when the option is not set. A list or group, or a value that cannot be converted, is refused with `CONFIG_VALUE_INVALID`, which names the full key. The type is one that `ConfigSource.get` converts to: text, `int`, `long`, `double`, `boolean` (boxed classes too), `Duration` or an enum.

`pool` below is the settings object of your connection pool, such as a `HikariConfig`. Apply an option only when it is set:

=== "Java"
    ```java
    config.option("pool_size", Integer.class).ifPresent(pool::setMaximumPoolSize);   // applied only when set
    ```
=== "Kotlin"
    ```kotlin
    config.option("pool_size", Int::class.java).ifPresent { pool.maximumPoolSize = it }   // applied only when set
    ```

Keep the default in your copy of the config file, not in the connector:

=== "Java"
    ```java
    pgsql.put("pool_size", env.getString("DB_POOL_SIZE").orElse("10"));
    ```
=== "Kotlin"
    ```kotlin
    pgsql["pool_size"] = env.getString("DB_POOL_SIZE").orElse("10")
    ```

`config.key("pool_size")` gives the full key of an option, `database.connections.<name>.pool_size`, for your own error messages.

In the config that `config.readConfig()` returns, `option` and `key` use the value and the key of the `read` group when that group sets the setting. The `read` group allows only the [read side keys](#read-side-keys), so your own options always come from the connection.

`config.toString()` is safe to log: it masks secrets and lists only the names of your options.

`config.prefix()`, `config.strictTransactions()` and `config.threadBoundTransactions()` return an `Optional`. Pass each one to the builder only when it is present.

## Your own source

A source is a class with `get`, `keys` and `snapshot`. `snapshot(prefix)` returns a read-only source for one branch: its keys are relative to the prefix, and its values are fixed at the call. `prefix()` says which branch a source was read at, and is empty for a whole source.

This one reads a map. Its keys are the env names, such as `DB_HOST`. The key helpers in `ConfigKeys` join a key to the branch, check it and split it into segments the way the contract needs.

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

These are not config keys. You set them on `Connection.builder()` when you assemble a connection yourself; a connector built through `DatabaseManager` sets `name`, and `tablePrefix`, `strictTransactions` and `threadBoundTransactions` when the config sets them.

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `name(...)` | text | none, required | The connection name shown in every `QueryException`. A blank name throws. |
| `tablePrefix(...)` | text | empty | Same as the `prefix` key. Anything but ASCII letters, digits and underscores throws `DiwanDatabaseException`. |
| `strictTransactions(...)` | `boolean` | `true` | Same as the `strict_transactions` key: refuses root calls, `afterCommit` and `afterRollback` included, inside a transaction the thread is not bound to. |
| `threadBoundTransactions(...)` | `boolean` | `true` | Same as the `thread_bound_transactions` key. |
| `showBindingsInErrors(...)` | `boolean` | `false` | Appends binding values to `QueryException` messages. Bindings can hold personal data, so it is off; the exception carries them in `getBindings()` either way. |
| `onCleanupFailure(...)` | `Consumer<Throwable>` | logs a warning through `java.util.logging` | Receives a failure to give a session back after the work already succeeded. Such a failure never fails the call. May be called from any thread. |
| `queryLogLimit(...)` | whole number, 1 or more | `1000` | How many statements the query log keeps once `enableQueryLog()` is on; the oldest entry is dropped when it is full. |
| `listener(...)` | `ConnectionListener` | none | Adds a listener for query and transaction events; call it once per listener. |
| `DatabaseManager.builder().dataSource(name, supplier)` | `Supplier<DataSource>` | none | Gives a connection your own data source (for example a pool) instead of the JDBC URL from the config. On `sqlite`, the URL options are not applied to it (see [SQLite](#sqlite)). |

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

The migrations settings are set in code on the `Migrator.Builder`; no config key exists for them. `Migrator.of(manager, name)` already adds the connection's own lock when its connector has one (`pgsql` does; `sqlite` does for a file database, a `.migrate.lock` file beside the database file, and has none in memory; `android` does when the helper has a database name).

| Setting | Type | Default | Meaning |
|---|---|---|---|
| `table(...)` | text | `migrations` | The migrations table, without the connection `prefix`. The prefixed name must be lowercase letters, digits and underscores, start with a letter or underscore, and fit the database's name limit (63 bytes on PostgreSQL, no limit on SQLite), otherwise `build()` throws. |
| `lock(...)` | `MigrationLock` | `MigrationLock.NONE` | The lock taken around every run, rollback and reset. |
| `group(...)` | text | none | Gives the migrator its own group of migration records: lowercase letters, digits and underscores, 1 to 63 characters. A grouped migrator reads and writes only the rows of its group. |
| `allowMissingOnRollback()` | none | off: rollback and reset are refused when a record has no migration | Lets them go ahead and reports unknown records as `NOT_FOUND`. |

=== "Java"
    ```java
    Migrator migrator = Migrator.of(db, db.getDefaultConnection())
            .table("schema_history")
            .allowMissingOnRollback()
            .migrations(migrations)
            .build();
    ```

=== "Kotlin"
    ```kotlin
    val migrator = Migrator.of(db, db.getDefaultConnection())
        .table("schema_history")
        .allowMissingOnRollback()
        .migrations(migrations)
        .build()
    ```


## Full example

The env values of a PostgreSQL application that uses the shipped file:

```properties
DB_CONNECTION=pgsql
DB_HOST=db.internal
DB_PORT=5432
DB_DATABASE=shop
DB_USERNAME=shop
DB_PASSWORD=change-me
DB_SSLMODE=verify-full
DB_LOCK_WAIT=10000
DB_TIMEZONE=UTC
```

Do not commit a `.env` or properties file that holds a password.

Diwan reads no file and no environment by itself. A source from `diwan-config`, or your own source, gives these values to `DatabaseConfig.from`.
