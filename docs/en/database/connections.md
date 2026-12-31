# Connections and transactions

A `Connection` sends SQL to one database. A `DatabaseManager` builds named connections from configuration. Both are safe to share between threads.

## DatabaseManager

The manager reads a [configuration](configuration.md) made from a config file and a `ConfigSource`, and builds each connection the first time you ask for it, once per name even under concurrent calls.

Your code asks the manager for what it needs and never names a driver class: `manager.query()` returns the `QueryFactory`, `manager.schema()` the `Schema` and `Migrator.of(manager, name)` a `Migrator.Builder`, all built from the connection's `driver` setting. Switching from SQLite to PostgreSQL is a configuration change.

This example has its own connection names, so it uses a copy of the config file, the `ShopConfigFile` of [Two connections](configuration.md#two-connections): a PostgreSQL connection `main` and a SQLite connection `cache`.

=== "Java"

    ```java
    ConfigSource env = new MapSource(Map.of(      // your own source
            "DB_HOST", "db.internal",
            "DB_DATABASE", "shop",
            "DB_USERNAME", "shop",
            "DB_PASSWORD", System.getenv("DB_PASSWORD"),   // never in the source
            "DB_SSLMODE", "verify-full",
            "CACHE_DATABASE", "/var/lib/shop/cache.db"));

    DatabaseManager db = DatabaseManager.builder()
            .config(DatabaseConfig.from(new ShopConfigFile(), env))
            .connector(new PostgresConnector(), new SQLiteConnector())
            .build();

    QueryFactory shop = db.query();          // default connection
    Schema cache = db.schema("cache");       // built on first use
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf(      // your own source
        "DB_HOST" to "db.internal",
        "DB_DATABASE" to "shop",
        "DB_USERNAME" to "shop",
        "DB_PASSWORD" to System.getenv("DB_PASSWORD"),   // never in the source
        "DB_SSLMODE" to "verify-full",
        "CACHE_DATABASE" to "/var/lib/shop/cache.db"))

    val db = DatabaseManager.builder()
        .config(DatabaseConfig.from(ShopConfigFile(), env))
        .connector(PostgresConnector(), SQLiteConnector())
        .build()

    val shop = db.query()          // default connection
    val cache = db.schema("cache") // built on first use
    ```

Other accessors: `connection(name)`, `usingConnection(name, work)`, `getConnections()`, `hasConnection(name)`, `setDefaultConnection(name)`. An unknown name or a driver with no connector throws `DiwanDatabaseException` that lists the known names.

### A model stays on its connection

Since 0.8.0, a [model](models.md) that gets its connection from a `ConnectionResolver` stays on the connection it was loaded on, or first inserted on. With `ConnectionResolver.of(db)` as the default resolver, a model loaded inside `usingConnection` is still saved there after the block ends:

=== "Java"
    ```java
    User ada = db.usingConnection("tenantB", () -> User.query.findOrFail(1));
    ada.setAttribute("name", "Ada Lovelace");
    ada.save();      // written to tenantB, not to the default connection
    ```
=== "Kotlin"
    ```kotlin
    val ada = db.usingConnection("tenantB", Supplier { User.query.findOrFail(1) })
    ada.setAttribute("name", "Ada Lovelace")
    ada.save()       // written to tenantB, not to the default connection
    ```

- `delete`, `refresh`, `fresh`, relations, and children created or saved through a relation use the same connection.
- A new model that is not saved yet follows the default of the moment it is saved. A query keeps the connection it was built on, also when it runs later. `replicate()` keeps the connection of its source.
- `setDefaultConnection(name)` moves no model that is already loaded; new models and queries follow it.
- `setConnection` and `on(...)` win over all of this. Otherwise a class with `connectionName()` always uses that name.
- A new child saved through a relation of a parent bound with `on(...)` is written to the parent's connection and stays bound to it. If that is a transaction's connection, load the child again to save it after the transaction ends. A parent with its own resolver (`using(resolver)`) gives the resolver to such a child too. A parent whose class has `connectionName()` passes nothing on: give the related class the same `connectionName()`.
- A related model whose class has `connectionName()` is looked up in the resolver of its parent. With a parent from `using(resolver)` this covers relation reads and writes at any depth, `fresh()` and `load()`, also after `using(resolver).on(tx)`, and `setConnection` keeps the resolver. A name that resolver does not have throws `UNKNOWN_CONNECTION`. `using(resolver).on(factory)` keeps the resolver too. A parent that never had a resolver, bound only with `on(factory)`, has none, so these related models use the default one.
- If a resolver installed later does not know the name, the model throws `DiwanDatabaseException` with `UNKNOWN_CONNECTION`.

=== "Java"

    ```java
    // Invoice declares connectionName() "billing"
    User ada = User.query.using(ConnectionResolver.of(tenantDb)).findOrFail(1);
    ada.load("invoices");     // reads "billing" of tenantDb, not of the default resolver
    ```

=== "Kotlin"

    ```kotlin
    // Invoice declares connectionName() "billing"
    val ada = User.query.using(ConnectionResolver.of(tenantDb)).findOrFail(1)
    ada.load("invoices")      // reads "billing" of tenantDb, not of the default resolver
    ```

### Configuration keys

All keys start with `database.`. A connection is `database.connections.<name>.<key>`. `DatabaseConfigFile` has the connections `sqlite`, `pgsql` and `android` and reads env names such as `DB_HOST`.

All keys: [Configuration](configuration.md)

| Key | Meaning |
|---|---|
| `database.default` | Name of the default connection. Required. The shipped file reads `DB_CONNECTION`, `sqlite` when not set. |
| `driver` | `sqlite`, `pgsql` or `android`: a registered connector. |
| `url` | A complete JDBC URL. Replaces `host`, `port` and `database`. |
| `host`, `port`, `database` | In the shipped file `host` defaults to `127.0.0.1` and `port` to 5432 for `pgsql`. For `sqlite`, `database` is a file path or `:memory:`. |
| `username`, `password` | The password is masked wherever the configuration prints. |
| `prefix` | Table prefix, empty by default. |
| `thread_bound_transactions` | `true` by default. `false` stops root calls from joining a thread's transaction. See [Threads](#threads). |
| `strict_transactions` | `true` by default. Root calls from inside a transaction the thread is not bound to are refused. See [Strict transactions](#strict-transactions). |
| `sqlite`: `foreign_keys`, `busy_timeout`, `transaction_mode` | The shipped file turns foreign keys on; a copy without `foreign_keys` runs with them off. `busy_timeout` is how long a session waits for a lock, in milliseconds. `transaction_mode` is `deferred` (the default), `immediate` or `exclusive`. See [SQLite options](#sqlite-options). |
| `lock_wait` | How long a statement waits for a lock, in whole milliseconds (`5000` is 5 seconds). See [Lock wait](#lock-wait). |
| `pgsql`: `sslmode`, `search_path` (or `schema`) | Passed to the URL as `sslmode` and `currentSchema`. |
| `timezone` | Optional time zone of the database's wall times, such as `Asia/Dubai`, for every driver. On `pgsql` it also sets the session zone. Off by default. See [Configuration](configuration.md#connection-keys-all-drivers). |

Any other key is an option for the connector, see [Custom connectors](configuration.md#custom-connectors). Values are used exactly as written, with no trimming and no `${VAR}` expansion. A bad value throws `DatabaseConfigException` or the contracts `DiwanContractsConfigException`; both name the key and never the value. A value inside a connection is checked when the connector reads it, as the connection opens. See [When a value is checked](configuration.md#when-a-value-is-checked).

The values come from a config file and a `ConfigSource` you pass to `DatabaseConfig.from(file, env)`. See [The config file](configuration.md#the-config-file); write your own source as in [Your own source](configuration.md#your-own-source), or take one from the `diwan-config` package. An application that keeps all its config in one `diwan-config` repository passes it alone, see [With diwan-config](configuration.md#with-diwan-config).

### Read and write hosts

A connection can send plain reads to a second database, such as a replica, while every write goes to the main one. Name the read side under `read.`. `DatabaseConfigFile` gives these keys no value, so this example uses a copy that reads the replica host from `DB_READ_HOST`:

=== "Java"

    ```java
    public class ReplicaConfigFile implements ConfigFile {

        @Override
        public String key() {
            return "database";
        }

        @Override
        public Map<String, Object> values(ConfigSource env) {
            Map<String, Object> read = new LinkedHashMap<>();
            read.put("host", env.getString("DB_READ_HOST").orElse(null));   // not set: no read side

            Map<String, Object> pgsql = new LinkedHashMap<>();
            pgsql.put("driver", "pgsql");
            pgsql.put("host", env.getString("DB_HOST").orElse("127.0.0.1"));
            pgsql.put("port", env.getString("DB_PORT").orElse("5432"));
            pgsql.put("database", env.getString("DB_DATABASE").orElse(null));
            pgsql.put("username", env.getString("DB_USERNAME").orElse(null));
            pgsql.put("password", env.getString("DB_PASSWORD").orElse(null));
            pgsql.put("read", read);

            Map<String, Object> connections = new LinkedHashMap<>();
            connections.put("pgsql", pgsql);

            Map<String, Object> values = new LinkedHashMap<>();
            values.put("default", env.getString("DB_CONNECTION").orElse("pgsql"));
            values.put("connections", connections);
            return values;
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    class ReplicaConfigFile : ConfigFile {

        override fun key(): String = "database"

        override fun values(env: ConfigSource): MutableMap<String, Any?> {
            val read = linkedMapOf<String, Any?>(
                "host" to env.getString("DB_READ_HOST").orElse(null),   // not set: no read side
            )

            val pgsql = linkedMapOf<String, Any?>(
                "driver" to "pgsql",
                "host" to env.getString("DB_HOST").orElse("127.0.0.1"),
                "port" to env.getString("DB_PORT").orElse("5432"),
                "database" to env.getString("DB_DATABASE").orElse(null),
                "username" to env.getString("DB_USERNAME").orElse(null),
                "password" to env.getString("DB_PASSWORD").orElse(null),
                "read" to read,
            )

            return linkedMapOf(
                "default" to env.getString("DB_CONNECTION").orElse("pgsql"),
                "connections" to linkedMapOf("pgsql" to pgsql),
            )
        }
    }
    ```

Then give it the values:

=== "Java"

    ```java
    ConfigSource env = new MapSource(Map.of(
            "DB_HOST", "primary.internal",
            "DB_DATABASE", "shop",
            "DB_USERNAME", "shop",
            "DB_PASSWORD", System.getenv("DB_PASSWORD"),   // never in the source
            "DB_READ_HOST", "replica.internal"));

    DatabaseConfig config = DatabaseConfig.from(new ReplicaConfigFile(), env);
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf(
        "DB_HOST" to "primary.internal",
        "DB_DATABASE" to "shop",
        "DB_USERNAME" to "shop",
        "DB_PASSWORD" to System.getenv("DB_PASSWORD"),   // never in the source
        "DB_READ_HOST" to "replica.internal"))

    val config = DatabaseConfig.from(ReplicaConfigFile(), env)
    ```

The keys are `read.host`, `read.port`, `read.database`, `read.username`, `read.password` and `read.url`. Any other key under `read.` is refused with a `DatabaseConfigException` that names the connection and the key. `read.password` is masked wherever the configuration prints. See [Configuration](configuration.md#read-side-keys).

Each value you leave out is taken from the connection itself, so the example above reads with the same database, user and password. The base `url` is kept only when the read side sets none of `url`, `host`, `port` and `database`; if it sets any of them, the read side builds its own URL. `ConnectionConfig.readConfig()` returns the settings the read side ends up with, as an `Optional<ConnectionConfig>` (empty when there is no read side).


A statement runs on the read side only when all of these hold:

- It is `select`, `selectOne`, `scalar` or `cursor`, and its SQL starts with `select` (comments, spaces and an opening parenthesis before it are fine).
- It runs outside a transaction, a session or a thread-bound transaction.
- It is not a locked builder query (one with a lock clause).
- The thread is not inside a sticky scope that a write has marked (see below).

Everything else runs on the write side: `insert`, `update`, `delete`, `affectingStatement`, `statement` and `unprepared`, and also schema reads (introspection) and `truncate`, even though they only read or look like reads. Without a read side, every statement runs on the one source. A write that fails to run does not mark the scope.

A read that follows a write can miss it, because a replica lags behind. `stickyWrites` keeps the reads of one unit of work on the write side once that unit has written:

=== "Java"

    ```java
    Connection db = ...;
    Row saved = db.stickyWrites(scope -> {
        scope.insert("insert into users (name) values (?)", "Ada");
        return scope.selectOne("select * from users where name = ?", "Ada")
                .orElseThrow();                    // reads the write side, sees the new row
    });
    ```

=== "Kotlin"

    ```kotlin
    val db: Connection = ...
    val saved = db.stickyWrites { scope ->
        scope.insert("insert into users (name) values (?)", "Ada")
        scope.selectOne("select * from users where name = ?", "Ada")
            .orElseThrow()                    // reads the write side, sees the new row
    }
    ```

Before the first write in the scope, reads still go to the read side. Once any statement succeeds on the write side, every later read in that scope goes there too. A transaction or a session opened inside the scope marks it when it runs a successful statement other than a plain select. A rollback does not clear the mark. Scopes nest, and each thread has its own. On a connection without a read side, `stickyWrites` just runs the callback.

Limits to know:

- A raw `select nextval(...)` starts with `select`, so it goes to the read side. A sequence call on a replica fails or is wrong. Run it inside a transaction, or in a sticky scope after a write.
- When the read database is down, every plain read fails. Diwan never falls back to the write side, because that could send read load to the primary without you knowing. A failed open is not retried. A connection lost while a read runs is retried once on the same side.
- On SQLite, a `sqlite_version()` probe is a plain select, so it reads the read file.
- A listener's event may name the write-side connection as its source, even for a statement that ran on the read side.
- With `threadBoundTransactions(false)` and `strictTransactions(false)`, or in a callback that runs on another thread, the thread is not bound to the transaction. Its reads follow the plain-read rule and can reach the read side.
- A sticky scope belongs to the thread that called `stickyWrites`. Work handed to another thread does not carry the scope, so its reads follow the plain-read rule even after a write.
- A transaction or a session opened before the scope does not mark it, even when it runs writes inside the scope. Only one opened inside the scope marks it.

Without a manager, give `ConnectionBuilder` a second source. It can be pooled, like the main one:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(primaryPool)
            .readDataSource(replicaPool)     // or readDriver(driver)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(primaryPool)
        .readDataSource(replicaPool)     // or readDriver(driver)
        .build()
    ```

Set only one read source. A second call to `readDriver` or `readDataSource` throws `DiwanDatabaseException` ("a read driver source is already set"). You close a pool you pass in yourself.

Driver notes:

- SQLite: the read side is a second file. An in-memory read side is refused with a `DatabaseConfigException` that names the key. An in-memory write side cannot have a read side.
- SQLite: the read side always opens read-only, so a missing file fails instead of being created. An `open_mode` in `read.url`, or in a `url` the read side inherits, is refused with a `DatabaseConfigException` that names the full key. On the write side an `open_mode` in `url` is used as given. A read `url` must be a `jdbc:sqlite:` url.
- Android: a read side is refused with a `DatabaseConfigException` that names the key.

### SQLite options

`transaction_mode` sets how a transaction begins: `deferred`, `immediate` or `exclusive`, in any
case. It has no env name: set it in your [copy of the config file](configuration.md#changing-the-config). Unset, the driver's default applies, which is `deferred`. Diwan passes the value to the
driver in the URL, unless the URL already names it.

Both SQLite drivers, the JVM one and the Android one, read the option through the shared type `SqliteTransactionMode`.

Use `immediate` when transactions read a row and then update it. Two such transactions under
`deferred` both read first. The second one to write fails at once with a busy error, and
`busy_timeout` does not help, because the lock it needs is only taken at the update. Under
`immediate` the transaction takes the write lock at its start, so the second one waits up to
`busy_timeout` and then proceeds.

`busy_timeout` is passed to file databases too, when it is set. Unset, a file database keeps the
driver's own timeout, and an in-memory database waits 30000 ms.

A `DataSource` you supply is used as it is. Diwan builds no URL for it, so `foreign_keys`,
`transaction_mode` and `busy_timeout` do not apply.

On Android, the same option chooses the call that begins the transaction. Unset or `exclusive`
uses `beginTransaction()`. `immediate` uses `beginTransactionNonExclusive()`. `deferred` is
refused when the connection opens, because Android cannot begin a deferred transaction. In WAL
mode, `immediate` and `exclusive` behave alike. Android already queues writers inside one app, so
`immediate` there mostly matches the JDBC behaviour.

On Android, add `diwan-database-android` and `diwan-database-sqlite` (see [Android](android.md)), then use the shipped `android` connection with `DB_CONNECTION=android` (see [Your own source](configuration.md#your-own-source) for `MapSource`):

=== "Java"

    ```java
    ConfigSource env = new MapSource(Collections.singletonMap("DB_CONNECTION", "android"));
    DatabaseConfig config = DatabaseConfig.from(new DatabaseConfigFile(), env);

    DatabaseManager db = DatabaseManager.builder()
            .config(config)
            .connector(AndroidConnector.of(() -> helper, SQLiteQuery::of, SQLiteSchema::of))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val env: ConfigSource = MapSource(mapOf("DB_CONNECTION" to "android"))
    val config = DatabaseConfig.from(DatabaseConfigFile(), env)

    val db = DatabaseManager.builder()
        .config(config)
        .connector(AndroidConnector.of({ helper }, SQLiteQuery::of, SQLiteSchema::of))
        .build()
    ```

### Lock wait

`lock_wait` sets how long a session waits for a lock before it gives up. Write it as whole milliseconds:
`5000` is 5 seconds. The range is 1 to 2147483647. A value in any other form, such as `5s`, throws the
contracts `DiwanContractsConfigException`.

The shipped connections read it from `DB_LOCK_WAIT`:

```properties
DB_LOCK_WAIT=5000
```

- PostgreSQL: applied when the session connects, as the pgjdbc startup option `-c lock_timeout`.
  Your own `options` value is kept and `lock_wait` is added to it.
- SQLite: the same setting as `busy_timeout`. Setting both to different values is an error.
- Android: applied with `PRAGMA busy_timeout`.

A wait that runs out throws `QueryException` with `isConcurrencyFailure()` true.

On SQLite, `SQLITE_BUSY_SNAPSHOT` and `SQLITE_BUSY_RECOVERY` are a concurrency failure (`diwan.database.CONCURRENCY_FAILURE`), not a lock wait timeout: nothing waited for a lock.

Limits:

- On PostgreSQL the option bounds every lock wait of the session, including the DDL a migration
  runs. The migration lock itself is exempt. Leave it unset on a connection that runs long
  migrations, or give the migration its own connection.
- PgBouncer in transaction pooling mode may reject the `options` startup parameter. Use
  `TransactionOptions.lockWait(...)` there (see [Lock wait per transaction](#lock-wait-per-transaction)).

The order of precedence, strongest first: a statement (`lock(strength, Duration)`), a transaction
option, this configuration key, the database default.

### Lifecycle

!!! warning "Build the manager once"
    Build the `DatabaseManager` once at application startup, share it, close it at shutdown (it is `AutoCloseable`). If you use models, call `ConnectionResolver.setDefault(...)` once as well; it belongs to the eloquent module (see [Models](models.md)). Each manager keeps its own cache of built connections per name. With a data source supplier each manager builds its own pool, and without one every session opens its own physical connection. A manager built per request or per loop step and never closed keeps its connections open, memory grows, and the database eventually reaches its connection limit.

- `purge(name)` and `disconnect(name)` drop the built connection and close what it owns. The next call builds a new one.
- `reconnect(name)` purges and returns a new `Connection`.
- `close()` retires everything. Afterwards every call throws `DiwanDatabaseException`. Use the manager in try-with-resources in tests.
- Do not purge a connection that is running a statement.
- A connection the manager built holds no read connection between calls, so `purge(name)` and `close()` have nothing more to close on its read side. A pool you passed to `readDataSource` on a `Connection` you built yourself is yours to close.
- An in-memory SQLite database uses one real connection, lent to one session at a time. A second session on the same thread waits the full `busy_timeout` and then fails with `diwan.database.CONNECTION_UNAVAILABLE`.

## Without a manager

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)        // any javax.sql.DataSource, pooled or not
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)        // any javax.sql.DataSource, pooled or not
        .build()
    ```

!!! warning "Build the connection once"
    Build the root connection once at startup and share it; it is safe to share between threads. Every `build()` call returns a new connection. `Connection` has no `close()`, so close the data source you gave it at shutdown. A connection built per request or per loop step on its own data source leaves that source open and the database eventually reaches its connection limit.

| Builder method | Effect |
|---|---|
| `name(String)` | The name shown in errors and events. |
| `dataSource(DataSource)` | The JDBC source. Use `driver(Driver)` instead for Android, or `connectionProvider(...)` inside Spring. |
| `dialect(JdbcDialect)` | The database rules for the JDBC product. Diwan picks one from the product name when this is not set; see [Database dialect](#database-dialect). |
| `tablePrefix(String)` | Letters, digits and underscores only. Raw SQL is never rewritten. |
| `showBindingsInErrors(boolean)` | Off by default. See [Errors](errors.md). |
| `threadBoundTransactions(boolean)` | On by default: root calls from a thread inside a transaction join it. See [Threads](#threads). |
| `strictTransactions(boolean)` | On by default. Refuses root calls from a thread inside a transaction of this connection that it is not bound to. See [Strict transactions](#strict-transactions). |
| `listener(ConnectionListener)` | Attaches a listener. |
| `queryLogLimit(int)` | Size of the query log, 1000 by default. |
| `onCleanupFailure(Consumer<Throwable>)` | Receives a failure to return a connection after the work succeeded. The default logs a warning. |
| `retryPolicy(RetryPolicy)` | Decides whether a failed call runs again. `RetryPolicy.DEFAULT` unless set; `null` throws. See [Retry policy](#retry-policy). |

The methods you call on it:

| You want to | Call |
|---|---|
| Run any statement | `statement`, `unprepared` (raw SQL, no bindings) |
| Change rows and get a count | `insert`, `update`, `delete`, `affectingStatement` |
| Read rows | `select` (all rows as `Rows`), `selectOne` (first `Row` or empty), `scalar` (one value or empty), `cursor` (stream `Row` values) |
| Group work | `transaction(callback)`, `beginTransaction()` |
| See SQL without running it | `pretend(callback)` |

Each call outside a transaction borrows a pooled connection and returns it before the call ends. `scalar` throws `MultipleColumnsSelectedException` when the row has more than one column.

A result with two columns of the same label is refused with `DiwanDatabaseException`, code `diwan.database.DUPLICATE_COLUMN_LABEL` (context key `column`). Give the columns distinct aliases. The `queryFailed` event does not fire for it.

On SQLite and Android, a statement whose number of values differs from its placeholders is refused before it runs, with `DiwanDatabaseException`, code `diwan.database.BINDING_COUNT_MISMATCH` (context keys `expected` and `actual`).

To get the factories from a `Connection` you built yourself, use the grammar module directly: `SQLiteQuery.of(db)` and `SQLiteSchema.of(db)`, or `PostgresQuery.of(db)` and `PostgresSchema.of(db)`.

### Database dialect

A dialect holds the rules of one database that the JDBC standard does not cover: how a failure is read, how a lock wait runs, and how an isolation level is set. Diwan picks the dialect from the JDBC product name when the first session opens. Diwan has dialects for SQLite and PostgreSQL. A product with no dialect gets the generic one, which reads failures by standard SQLSTATE only.

To set the dialect yourself, for example when the product name is not the one you expect, pass it to the builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(dialect)              // a JdbcDialect; replaces the one picked from the product name
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(dialect)              // a JdbcDialect; replaces the one picked from the product name
        .build()
    ```

The order of `dialect(...)` and `dataSource(...)` does not matter. The dialect also applies to the read data source (see [Read and write hosts](#read-and-write-hosts)).

The PostgreSQL dialect is in the `diwan-database-pgsql` module, not in the core. Diwan finds it from the product name through Java's `ServiceLoader` when the module is on the class path or the module path. A connection that uses a plain `DataSource` for PostgreSQL needs that module. Without it, the first use of the connection fails with `diwan.database.DIALECT_MODULE_MISSING`, and the message names `diwan-database-pgsql`. `PostgresConnector` passes the dialect itself, so the lookup does not apply to it, but the module is still needed.

To skip the lookup for a PostgreSQL `DataSource`, pass the dialect to the builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(PostgresDialect.INSTANCE) // skips the ServiceLoader lookup
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(PostgresDialect.INSTANCE) // skips the ServiceLoader lookup
        .build()
    ```

The SQLite dialect is in the `diwan-database-sqlite-jdbc` module, not in the core. Diwan finds it from the product name when the module is on the class path or the module path. A connection that uses a plain `DataSource` for SQLite needs that module. Without it, the first use of the connection fails with `diwan.database.DIALECT_MODULE_MISSING`, and the message names `diwan-database-sqlite-jdbc`. `SQLiteConnector` passes the dialect itself.

To pick the SQLite dialect yourself, pass `XerialDialect.INSTANCE` to the builder:

=== "Java"
    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .dialect(XerialDialect.INSTANCE) // skips the product name lookup
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .dialect(XerialDialect.INSTANCE) // skips the product name lookup
        .build()
    ```

`DriverInfo.dialect()` names the dialect in use: `sqlite`, `postgresql` or `generic`. `databaseName()` still returns the product name. Read it with `db.getDriverInfo().dialect()`.

Dialect setup raises two errors. `diwan.database.DIALECT_MODULE_MISSING` (CONFIG) means Diwan found a supported database whose dialect module is not on the class path; the message names the artifact to add. `diwan.database.DIALECT_WITHOUT_JDBC_DRIVER` (USAGE) means `dialect(...)` was set on a connection that uses a non-JDBC driver, where it cannot apply. The [Error codes](reference/error-codes.md) page lists every code.

## Transactions

=== "Java"

    ```java
    int removed = db.transaction(tx -> {
        tx.update("update users set email = ? where id = ?", "ada@example.org", 1);
        return tx.delete("delete from users where email like ?", "%@spam.test");
    });
    ```

=== "Kotlin"

    ```kotlin
    val removed = db.transaction { tx ->
        tx.update("update users set email = ? where id = ?", "ada@example.org", 1)
        tx.delete("delete from users where email like ?", "%@spam.test")
    }
    ```

The transaction commits when the callback returns and rolls back when it throws. Any failure rolls back and reaches the caller unchanged, also a checked exception, such as an `IOException` thrown from Kotlin. The same holds for a `session(...)` callback. A rollback also puts back the models written in the transaction or the savepoint, see [After a rollback](models.md#after-a-rollback).

Inside the `transaction(...)` callback, every call the same thread makes on the root connection (`db`) runs in that transaction: a model save, a query, a relation write. You do not have to pass `tx` along. `tx` stays available when you want to be explicit.

=== "Java"

    ```java
    try {
        db.transaction(tx -> {
            user.save();                       // a model bound to db: part of the transaction
            db.update("update stats set users = users + 1");
            throw new IllegalStateException("stop");
        });
    } catch (IllegalStateException e) {
        // the saved user and the stats update are both rolled back
    }
    ```

=== "Kotlin"

    ```kotlin
    try {
        db.transaction {
            user.save()                        // a model bound to db: part of the transaction
            db.update("update stats set users = users + 1")
            error("stop")
        }
    } catch (e: IllegalStateException) {
        // the saved user and the stats update are both rolled back
    }
    ```

A `transaction(...)` call inside a transaction is a savepoint (see [Savepoints](#savepoints)). `afterCommit` callbacks run after the outermost commit (see [afterCommit and afterRollback](#aftercommit-and-afterrollback)).

### Threads

A transaction belongs to the thread that opened it. The sharp edges:

- Other threads are not joined to the transaction and are not refused. Their calls on the root connection run on their own sessions, outside the transaction.
- Work handed to an executor, a parallel stream, or a Kotlin coroutine that resumes on another thread runs outside the transaction. Pass `tx` explicitly there.
- Keep suspension points out of a transaction block in Kotlin. A coroutine that suspends inside the block may resume on a different thread, and the code after the suspension is then outside the transaction.
- A transaction opened on a connection you got from `session(...)` does not bind the thread. With strict transactions on, root calls from that thread are refused until it ends.
- A second connection (another name) is never joined. Its calls run in their own transactions.

=== "Java"

    ```java
    db.transaction(tx -> {
        executor.submit(() -> db.update("update stats set users = 0")).get();   // outside the transaction
        executor.submit(() -> tx.update("update stats set users = 0")).get();   // inside it
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        executor.submit { db.update("update stats set users = 0") }.get()   // outside the transaction
        executor.submit { tx.update("update stats set users = 0") }.get()   // inside it
    }
    ```

To turn the binding off for one connection, set `thread_bound_transactions=false` or call `threadBoundTransactions(false)` on the builder. See [Strict transactions](#strict-transactions).

A `beginTransaction()` scope does not bind the thread. Pass the scope where you would pass `tx`: a scope left open cannot capture the thread's later work.

With try-with-resources, a scope that rolls back on close unless `commit()` ran:

=== "Java"

    ```java
    try (TransactionScope tx = db.beginTransaction()) {
        tx.insert("insert into users (email) values (?)", "grace@example.com");
        tx.commit();
    }
    ```

=== "Kotlin"

    ```kotlin
    db.beginTransaction().use { tx ->
        tx.insert("insert into users (email) values (?)", "grace@example.com")
        tx.commit()
    }
    ```

### Savepoints

A transaction inside a transaction uses a savepoint. If the inner callback throws and the outer one catches it, only the inner work is undone:

=== "Java"

    ```java
    db.transaction(outer -> {
        outer.insert("insert into logs (msg) values (?)", "start");
        try {
            outer.transaction(inner -> inner.insert("insert into logs (msg) values (?)", "risky"));
        } catch (RuntimeException ignored) {
            // "risky" is undone, "start" survives
        }
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { outer ->
        outer.insert("insert into logs (msg) values (?)", "start")
        try {
            outer.transaction { inner -> inner.insert("insert into logs (msg) values (?)", "risky") }
        } catch (ignored: RuntimeException) {
            // "risky" is undone, "start" survives
        }
        null
    }
    ```

`transactionLevel()` returns 0 outside a transaction and 1 for the outermost one. Inside a transaction a container owns (Spring), the outermost Diwan level is a savepoint, and the container keeps commit and rollback.

### A failed statement on PostgreSQL

PostgreSQL aborts the whole transaction when one statement in it fails, and refuses every later statement until you roll back. Diwan checks this itself. After a failed statement, the next statement, commit or savepoint release throws `DiwanDatabaseException` with this message, and the first failure is its cause:

```text
The transaction was aborted by a failed statement; roll back (or roll back to the savepoint) first
```

A nested transaction (a savepoint) that rolls back clears the abort, so the outer transaction goes on. Rolling back the whole transaction clears it too. A `transaction` callback already rolls back when it throws, so you meet this only when your code catches a failure inside a transaction and carries on:

=== "Java"

    ```java
    db.transaction(tx -> {
        try {
            tx.insert("insert into users (email) values (?)", "ada@example.org");   // duplicate: fails
        } catch (UniqueConstraintViolationException e) {
            // the transaction is aborted now
        }
        tx.insert("insert into logs (msg) values (?)", "retry");   // DiwanDatabaseException
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        try {
            tx.insert("insert into users (email) values (?)", "ada@example.org")   // duplicate: fails
        } catch (e: UniqueConstraintViolationException) {
            // the transaction is aborted now
        }
        tx.insert("insert into logs (msg) values (?)", "retry")   // DiwanDatabaseException
        null
    }
    ```

To keep going after an expected failure, run the risky statement in a nested `tx.transaction(...)`, so its savepoint rolls back and the outer transaction stays usable. Only a failure that carries a database SQL state marks the transaction aborted; a client-side failure, such as a value that cannot be read, does not. A driver reports this through `DriverCapability.ERROR_ABORTS_TRANSACTION`, which the PostgreSQL driver declares.

### Attempts

=== "Java"

    ```java
    db.transaction(tx -> transfer(tx), 3);
    ```

=== "Kotlin"

    ```kotlin
    db.transaction({ tx -> transfer(tx) }, 3)
    ```

On a deadlock or serialization failure, the whole callback runs again, up to 3 times. Outside effects in the callback, such as an HTTP call, run again too. A failed `COMMIT` is not retried, because it may have landed, except a serialization failure (SQL state `40001`): the server has already rolled the transaction back, so the callback runs again. Only the outermost transaction retries; a nested one rethrows at once. `attempts` below 1 throws `DiwanDatabaseException`. `attempts` stays the cap: a [retry policy](#retry-policy) can stop a retry, but it cannot add one. An `InterruptedException` out of the callback is never retried, also after a conflict.

Each failed try puts the models it wrote back first, so a model made outside the callback is inserted again. A value you set before the save inside the callback is still set on the next try, so load the model inside the callback when you compute a new value from the old one. See [After a rollback](models.md#after-a-rollback).

### Lost connections

When the connection is lost (a network failure, a server restart or a failover; SQL state class `08`, or PostgreSQL `57P01`, `57P02`, `57P03` and `57P05`), a root call outside a transaction runs once more on a fresh connection from the pool, unless the SQL state is `08P01` or `08004`, which the default [retry policy](#retry-policy) does not retry. This applies only to reads: `select`, `selectOne`, `scalar` and the opening of a `cursor`, and only when the SQL starts with `SELECT`. Comments, spaces and an opening parenthesis before it are fine. `WITH ...` and `INSERT ... RETURNING` run through `select` are not run again, and neither is a read whose text holds a `;` followed by another statement (for example `select 1; insert ...`). A single trailing `;` is fine. The retry takes a fresh connection from the pool. After a failover the pool may hold other dead connections, so use a pool that checks a connection when it lends it (HikariCP does this by default), or the retry can fail too.

The `BEGIN` that starts a transaction (`transaction`, `beginTransaction`) also runs once more. The callback still runs once. This helps only when starting the transaction reaches the server (for example when a lock wait is set). With a plain JDBC connection a stale connection usually shows up at the first statement inside the transaction, and a statement inside a transaction is never run again, so the transaction fails and the caller decides what to repeat.

A lost connection with SQL state `08007` (the outcome of a commit is unknown) is never run again, and no retry policy can change that.

These are never run again:

- Writes: `insert`, `update`, `delete`, `statement`, `affectingStatement` and `unprepared`, because the database may already have applied them.
- Anything inside a transaction, a transaction scope or a thread bound to a transaction.
- Statements inside `session(...)`, and `pretend`.
- A commit or a rollback.
- A failure to get a connection from the pool.
- A cursor that fails after it opened.

There is one run again only. If it fails too, the `QueryException` is the second failure, with the first attached as suppressed. Listeners see one `QueryExecuted` or one `QueryFailed` per call, and the query log has one entry.

**Note:** because a read runs again once, a `SELECT` that changes data, for example one that calls a function with side effects such as `nextval`, can run twice. Run such a statement inside a transaction, where it is never run again.

### Retry policy

A retry policy decides one thing: whether Diwan runs a failed call again. Diwan still decides what kind of failure it is, because a lost connection also discards the session it ran on. A policy never turns a failure into a retry that the rules above forbid. It is asked last, only after Diwan has classified the failure and every guard has passed: reads only and one retry for a lost connection, no retry inside a transaction you own, none after the commit was sent (except `40001` at commit), and never past `attempts`. The policy can only say no to a retry that Diwan would otherwise make.

```java
@FunctionalInterface
public interface RetryPolicy {
    boolean shouldRetry(RetryAttempt attempt);
}
```

`RetryAttempt` describes the failure that just happened:

| Method | Returns |
|---|---|
| `kind()` | `RetryKind.LOST_CONNECTION` or `RetryKind.CONCURRENCY` (a deadlock, a serialization failure or a lock wait that ran out). |
| `failure()` | The `DriverException`, so `failure().sqlState()` gives the SQL state as an `Optional<String>`. |
| `attempt()` | The run that just failed, counted from 1. For a lost connection it is always 1. |
| `maxAttempts()` | The most runs this call may make. For a lost connection it is 2. For a transaction it is the `attempts` given to `transaction(callback, attempts)`. |

Two policies are ready to use:

- `RetryPolicy.DEFAULT` retries what Diwan retries, except a lost connection with SQL state `08P01` or `08004`. Those two are a protocol error and a refused connection, which a fresh connection usually hits again, so Diwan does not retry them. It is the policy a connection has when you set none.
- `RetryPolicy.NEVER` never retries.

Set the policy on the connection builder. A `null` policy throws `NullPointerException`.

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .retryPolicy(RetryPolicy.NEVER)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .retryPolicy(RetryPolicy.NEVER)
        .build()
    ```

Keep the default, but do not retry when the server says it is starting up (`57P03`):

=== "Java"

    ```java
    RetryPolicy policy = attempt ->
            !attempt.failure().sqlState().map("57P03"::equals).orElse(false)
                    && RetryPolicy.DEFAULT.shouldRetry(attempt);

    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .retryPolicy(policy)
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val policy = RetryPolicy { attempt ->
        attempt.failure().sqlState().map { it == "57P03" }.orElse(false).not()
            && RetryPolicy.DEFAULT.shouldRetry(attempt)
    }

    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .retryPolicy(policy)
        .build()
    ```

Branch on `kind()` to treat the two kinds differently. This policy does not run a transaction again after a lock wait that ran out (`55P03`), and leaves every other case to the default:

=== "Java"

    ```java
    RetryPolicy policy = attempt -> {
        boolean isLockTimeout = attempt.kind() == RetryKind.CONCURRENCY
                && attempt.failure().sqlState().map("55P03"::equals).orElse(false);
        return !isLockTimeout && RetryPolicy.DEFAULT.shouldRetry(attempt);
    };
    ```

=== "Kotlin"

    ```kotlin
    val policy = RetryPolicy { attempt ->
        val isLockTimeout = attempt.kind() == RetryKind.CONCURRENCY &&
            attempt.failure().sqlState().map { it == "55P03" }.orElse(false)
        !isLockTimeout && RetryPolicy.DEFAULT.shouldRetry(attempt)
    }
    ```

Rules for a policy:

- A policy that throws means no retry. The original failure is thrown, with the policy's exception added to it as suppressed.
- With `sanitizeDriverCause(true)`, the `DriverException` the policy sees carries the sanitized cause. See [Errors](errors.md).
- Do not use the connection inside the policy, and keep it fast. For a pooled call the policy runs after the connection was given back. Inside `session(...)` the session is still held while the policy runs.
- On Android a lost connection never occurs, so the policy is only asked about `RetryKind.CONCURRENCY`.

### Lock wait per transaction

=== "Java"

    ```java
    import java.time.Duration;
    import org.aristonis.diwan.database.TransactionOptions;

    db.transaction(tx -> transfer(tx), TransactionOptions.lockWait(Duration.ofSeconds(2)));

    db.transaction(tx -> transfer(tx),
            TransactionOptions.lockWait(Duration.ofMillis(500)).withAttempts(3));
    ```

=== "Kotlin"

    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.database.TransactionOptions

    db.transaction({ tx -> transfer(tx) }, TransactionOptions.lockWait(Duration.ofSeconds(2)))

    db.transaction({ tx -> transfer(tx) },
        TransactionOptions.lockWait(Duration.ofMillis(500)).withAttempts(3))
    ```

The transaction waits at most that long for any lock. On PostgreSQL Diwan runs
`SET LOCAL lock_timeout` right after `BEGIN`, so it ends with the transaction. On SQLite and
Android it sets `busy_timeout` before `BEGIN` and puts the old value back after the commit or the
failure.

- A wait that runs out throws `QueryException` with `isConcurrencyFailure()` true, so `attempts`
  runs the callback again.
- `TransactionOptions.attempts(n)` is the same as `transaction(callback, n)`. `Connection.transaction(callback, int)` is a default method that calls it.
- Only the outermost transaction takes a lock wait. A nested `transaction(...)` with `lockWait`
  throws `DiwanDatabaseException`.
- A transaction opened outside Diwan (a container transaction) gets no lock wait.
- The duration must be positive and at most `Integer.MAX_VALUE` milliseconds. A smaller part of a
  millisecond rounds up to 1 ms.

### Isolation level and read-only

=== "Java"

    ```java
    import org.aristonis.diwan.database.TransactionIsolation;
    import org.aristonis.diwan.database.TransactionOptions;

    // A report that needs one snapshot of the data from start to end.
    db.transaction(tx -> buildReport(tx),
            TransactionOptions.isolation(TransactionIsolation.REPEATABLE_READ).withReadOnly());

    // Read-only alone: the transaction refuses writes.
    db.transaction(tx -> loadSummary(tx), TransactionOptions.readOnly());
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.database.TransactionIsolation
    import org.aristonis.diwan.database.TransactionOptions

    // A report that needs one snapshot of the data from start to end.
    db.transaction({ tx -> buildReport(tx) },
        TransactionOptions.isolation(TransactionIsolation.REPEATABLE_READ).withReadOnly())

    // Read-only alone: the transaction refuses writes.
    db.transaction({ tx -> loadSummary(tx) }, TransactionOptions.readOnly())
    ```

The levels are `READ_COMMITTED`, `REPEATABLE_READ` and `SERIALIZABLE`. With no level, the database default applies.

| Database | Isolation level | Read-only |
|---|---|---|
| PostgreSQL | The transaction runs at the level you ask for. | Read-only for the whole transaction. Nothing is left set on the connection afterwards. |
| SQLite | Always serializable, so every level is accepted. | Writes are refused for the length of the transaction. |
| Android | Always serializable, so every level is accepted. | Writes are refused for the length of the transaction, as on SQLite. |

- Only the outermost transaction takes an isolation level or read-only. A nested `transaction(...)`
  that asks for either throws `DiwanDatabaseException`.
- Inside a transaction that Diwan did not begin (a container transaction), asking for either is
  refused the same way.
- `beginTransaction()` carries no settings.
- A driver that cannot apply the level or read-only throws `DiwanDatabaseException`.
- The settings combine with a lock wait and with attempts, for example
  `TransactionOptions.isolation(TransactionIsolation.SERIALIZABLE).withLockWait(Duration.ofSeconds(2)).withAttempts(3)`.

**Warning:** under `REPEATABLE_READ` or `SERIALIZABLE`, PostgreSQL may fail a statement, or the `COMMIT` itself, with SQL state `40001` (a serialization failure). With `attempts`, the whole callback runs again, including when the `COMMIT` failed with `40001`, because the server has already rolled the transaction back. Side effects outside the database, such as an HTTP call or a sent email, repeat.

Not available:

- Options on `beginTransaction()`.
- A default isolation level for a whole connection.
- `DEFERRABLE`.
- `READ UNCOMMITTED`.

### afterCommit and afterRollback

=== "Java"

    ```java
    db.transaction(tx -> {
        tx.insert("insert into orders (id, total) values (?, ?)", orderId, total);
        tx.afterCommit(() -> mailer.sendReceipt(orderId));
        tx.afterRollback(() -> LOG.warning("order was not saved"));
        return orderId;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        tx.insert("insert into orders (id, total) values (?, ?)", orderId, total)
        tx.afterCommit { mailer.sendReceipt(orderId) }
        tx.afterRollback { LOG.warning("order was not saved") }
        orderId
    }
    ```

- Outside a transaction, `afterCommit` runs at once and `afterRollback` is dropped.
- `afterCommit` callbacks run after the outermost commit. A rolled-back savepoint drops its own callbacks.
- A retried attempt drops the failed attempt's `afterCommit` callbacks, so a mail is not sent twice.
- Callbacks run after the transaction has fully ended. Use the root connection inside them, not `tx`.
- A callback that throws never rolls anything back. The first failure reaches the caller.
- If the connection drops during `COMMIT`, the outcome is unknown and `afterRollback` still runs. Check the database before you undo anything such as a payment.
- If `COMMIT` succeeds and only restoring auto-commit afterwards fails, the transaction counts as committed: the call returns and `afterCommit` runs. The failure goes to the cleanup failure handler (`onCleanupFailure`), and the database connection is discarded.
- Where the connection cannot see the commit, registering throws `DiwanDatabaseException` and `canDeferUntilCommit()` returns `false`:
    - inside a transaction opened outside the library, `afterCommit` throws `AFTER_COMMIT_IN_EXTERNAL_TRANSACTION`;
    - on a `session(...)` connection while its own transaction runs, `afterCommit` and `afterRollback` throw `CALLBACK_ON_WRONG_CONNECTION`, strict or not. Register them on `tx`;
    - on the root connection, inside a transaction the thread is not bound to, both throw `ROOT_CONNECTION_IN_TRANSACTION` in [strict mode](#strict-transactions). With strict mode off the root treats the call as outside a transaction: `afterCommit` runs at once.

### Strict transactions

With strict transactions on (the default), the root connection refuses a call from a thread that is inside a transaction of this connection it is not bound to. Such a call would borrow a second connection, write outside the rollback and can deadlock a small pool. It throws `diwan.database.ROOT_CONNECTION_IN_TRANSACTION`, for statements, reads included, `session`, `transaction`, `afterCommit` and `afterRollback`. The thread is not bound:

- in a transaction started on a `session(...)` connection, which `schema.withoutForeignKeyConstraints(...)` on SQLite also uses;
- in a `beginTransaction()` scope;
- in a `transaction(...)` callback, when `threadBoundTransactions(false)`.

A root `transaction(...)` binds its thread by default, so its root calls join it. Otherwise use the connection the callback receives, or the scope (see the example in [Sessions](#sessions)). To run a query factory or a schema inside the transaction, bind it with `queryFactory.on(tx)` or `schema.on(tx)`.

This turns the binding off:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .threadBoundTransactions(false)   // for a connection that must write outside its own transaction
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)   // for a connection that must write outside its own transaction
        .build()
    ```

In the configuration, the key is `database.connections.<name>.thread_bound_transactions`. It has no env name: set it to `false` in your [copy of the config file](configuration.md#changing-the-config).

Turn strict transactions off only for deliberate writes outside the transaction, like an audit log. The root connection then runs such calls on their own session:

=== "Java"

    ```java
    Connection db = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .strictTransactions(false)     // only for deliberate writes outside, like an audit log
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val db = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .strictTransactions(false)     // only for deliberate writes outside, like an audit log
        .build()
    ```

### Sessions

`session(callback)` holds one physical connection for a block, so a session setting such as SQLite's `PRAGMA foreign_keys` stays in force even with a pool. It starts no transaction.

Start a transaction inside the session with `transaction(...)`. While it runs, nest with the connection its callback receives, which makes a [savepoint](#savepoints). Another transaction started on the session connection itself throws `diwan.database.TRANSACTION_ALREADY_ACTIVE`. So does a call made through the session connection there that opens a transaction itself: a write to a [watched table](#row-changes), a `truncate` or schema change that takes several statements, `saveOrFail()` on a model bound to the session connection, and a pivot write of several statements such as `sync()`. A call of one statement, such as a one-statement `truncate` or `attach()`, runs in the outer transaction and rolls back with it. Make every call through the connection the callback receives.

While that transaction runs, the session connection also:

- refuses `afterCommit` and `afterRollback` (`diwan.database.CALLBACK_ON_WRONG_CONNECTION`), and `canDeferUntilCommit()` returns `false`;
- reports a table change of a write made on it after the commit, and not at all after a rollback;
- with strict transactions on, makes the root connection refuse calls from that thread (see [Strict transactions](#strict-transactions)).

Use the connection the callback receives:

=== "Java"

    ```java
    db.session(session -> session.transaction(tx -> {
        tx.update("update orders set paid = 1 where id = ?", orderId);   // not db or session
        tx.afterCommit(() -> mailer.sendReceipt(orderId));
        return null;
    }));
    ```

=== "Kotlin"

    ```kotlin
    db.session { session ->
        session.transaction { tx ->
            tx.update("update orders set paid = 1 where id = ?", orderId)   // not db or session
            tx.afterCommit { mailer.sendReceipt(orderId) }
        }
    }
    ```

When the callback returns normally, a session that still holds a transaction the library did not begin, such as a raw `BEGIN` sent inside the session, is dropped instead of going back to the pool. On PostgreSQL the connection is aborted, so the server rolls the transaction back. On Android the transaction is ended without a commit. A transaction that was open before the session started is never touched. SQLite over JDBC cannot see a raw `BEGIN`, so there the session is handed back as usual.

This rule covers `session(...)` only. A raw `BEGIN` sent through a plain root statement is not caught, and its connection goes back to the pool with the transaction still open. Do not send `BEGIN` as raw SQL; use `transaction(...)`.

## Events and the query log

Register listeners on the connection's `events()`:

=== "Java"

    ```java
    Registration slow = db.events().whenQueryTakesLongerThan(
            Duration.ofMillis(500),
            event -> LOG.warning("slow query " + event.time().toMillis() + " ms: " + event.redacted()));
    slow.remove();
    ```

=== "Kotlin"

    ```kotlin
    val slow = db.events().whenQueryTakesLongerThan(Duration.ofMillis(500)) { event ->
        LOG.warning("slow query ${event.time().toMillis()} ms: ${event.redacted()}")
    }
    slow.remove()
    ```

| Call | Use |
|---|---|
| `listen(handler)` | A lambda for `QueryExecuted`. |
| `addListener(ConnectionListener)` | Override `queryExecuted`, `queryFailed`, `transactionBeginning`, `transactionCommitting`, `transactionCommitted`, `transactionRolledBack`, `tablesChanged`. |
| `onTablesChanged(handler)` | Fires for every table change. See [Table changes](#table-changes). |
| `onTablesChanged(tables, handler)` | Fires only when one of the named tables changed. |
| `onRowsChanged(hook)` | Runs inside the transaction of each write, with the changed rows. See [Row changes](#row-changes). |
| `onRowsChangedExcept(tables, hook)` | The same for every table but the listed ones. |
| `withoutRowChanges(work)` | Runs work whose writes call no row hook. It returns no `Registration`. |
| `whenQueryTakesLongerThan(Duration, handler)` | Fires for each slow statement. |
| `whenQueryingForLongerThan(Duration, handler)` | Fires once when the total passes the limit. Call `resetTotalQueryDuration()` to re-arm. |

Every registration returns a `Registration`; `remove()` undoes it. To attach a listener to every connection a manager builds, use `DatabaseManager.builder().listener(...)`. To hear when the manager builds a connection, register a `ManagerListener` with `DatabaseManager.builder().managerListener(...)`; it hears `connectionEstablished` each time a connection is built, including after `purge`.

A `QueryExecuted` event holds the SQL, the bindings, the `Duration`, the connection name, the `QueryKind` and the transaction level. Bindings can hold passwords and names. Call `event.redacted()` before you send an event anywhere: it replaces each binding with `?`. On a `QueryFailed` it masks the exception of the copy too, so its message, causes and suppressed exceptions hold no values and no database text. The SQL text is not masked. Constraint, table and column names are kept. The message of the driver failure is kept, so a third-party driver that puts values in it keeps them.

A listener that throws after a successful statement raises `ListenerFailedException`; the statement is not undone. A failing `queryFailed` listener is added as a suppressed exception and never hides the `QueryException`.

On SQLite and Android a query listener that uses the root connection is refused with `ROOT_CONNECTION_IN_TRANSACTION` (strict transactions on) while a table rebuild or a truncate of linked tables runs, because the library opens a session transaction for it. On PostgreSQL the call joins the transaction.

### Query log

=== "Java"

    ```java
    ConnectionEvents events = db.events();
    events.enableQueryLog();
    List<LoggedQuery> log = events.getQueryLog();   // a copy, oldest first
    events.flushQueryLog();
    ```

=== "Kotlin"

    ```kotlin
    val events = db.events()
    events.enableQueryLog()
    val log = events.queryLog   // a copy, oldest first
    events.flushQueryLog()
    ```

The log is off by default and bounded. With `showBindingsInErrors` off, it stores `?` for every binding. Turn that on only in a debug build.

### Table changes

After data in a table changes through the query builder (models and relations included), Diwan tells listeners which tables changed and how: `TableChangeKind.INSERTED`, `UPDATED` or `DELETED`. Use it to refresh a screen or a cache when a table it shows changes.

=== "Java"

    ```java
    Registration live = db.events().onTablesChanged(List.of("bookings"), change -> {
        if (change.touches("bookings")) {
            reload(change.kinds("bookings"));   // a Set<TableChangeKind>
        }
    });
    // change.tables() lists every changed table, in change order
    live.remove();
    ```

=== "Kotlin"

    ```kotlin
    val live = db.events().onTablesChanged(listOf("bookings")) { change ->
        if (change.touches("bookings")) {
            reload(change.kinds("bookings"))   // a Set<TableChangeKind>
        }
    }
    // change.tables() lists every changed table, in change order
    live.remove()
    ```

The handler with a table list runs only when one of those tables changed. The handler without a list runs for every change.

| Where the write runs | When the event fires |
|---|---|
| Outside a transaction | Right after the statement. |
| Inside `transaction()`, also one started on a `session(...)` connection | One event after the outermost commit, with every changed table. |
| A rolled-back transaction | Nothing. |
| A commit whose outcome is unknown, such as a connection lost during `COMMIT` | The event still fires, because the rows may have changed. |
| A rolled-back savepoint | Its tables are left out. |
| A transaction retry | Only the attempt that committed counts. |
| A transaction your code opened itself on the driver (an external transaction, such as `SQLiteDatabase.beginTransaction` on Android) | Right after the statement. The event means the statement ran, not that it is committed. |

On commit the order is: `transactionCommitted` listeners, then `tablesChanged`, then `afterCommit` callbacks. The event runs on the thread that committed, after the connection is given back, so the handler may query.

These fire nothing:

- A write that changed no row: an update or delete that matched 0 rows, an empty insert. `truncate` always counts.
- Raw SQL: `statement`, `unprepared`, and raw `insert`, `update` and `delete` on the `Connection`, unless you report it with `tablesChanged` (see [Raw SQL and row changes](#raw-sql-and-row-changes)).
- Schema changes and the migrations table.
- Pretend mode, and statements run inside a listener.
- Changes the database makes on its own, such as foreign keys with `on delete cascade` or `set null`, `truncate ... cascade` and triggers. Only the table the builder named is reported.

Table names are as written in `table(...)`: an alias is removed, a schema part is kept, and the table prefix is not added. `touches` and `kinds` ignore letter case.

A handler that throws raises `ListenerFailedException` after every handler ran. The data stays committed. Outside a transaction the exception comes from the write call itself, so `insertGetId` loses its id.

To use the event from a `ConnectionListener`, override `tablesChanged(TablesChanged)` and register it with `DatabaseManager.builder().listener(...)`; it then survives `purge`. With the `rollback` mode of `RefreshDatabase` the test transaction rolls back, so no event fires (see [Testing](testing.md#rollback-or-truncate)).

For a Flow that re-runs a query on these events, see [Kotlin coroutines and Flow](kotlin.md).

### Row changes

A row hook tells your app which rows a write changed, inside the transaction of that write. Use it to keep a change log for sync: the data and the log row are saved together, or not at all.

A screen that only refreshes keeps using `onTablesChanged`: it needs no keys. See [Table changes](#table-changes).

#### Write a change log

In this example `db` is a `Connection` (`manager.connection()`), and `query` is the `QueryFactory` on it (`manager.query()`). The log table `change_log` has the columns `table_name`, `row_key` (nullable) and `kind`, plus an auto-increment `id` to keep the order.

=== "Java"

    ```java
    static String keyText(Map<String, Object> key) {
        StringJoiner text = new StringJoiner("|");
        for (Object value : key.values()) {
            if (value instanceof byte[] bytes) {
                StringBuilder hex = new StringBuilder();
                for (byte b : bytes) {
                    hex.append(String.format("%02x", b));
                }
                text.add(hex);
            } else {
                text.add(String.valueOf(value));
            }
        }
        return text.toString();
    }

    db.events().onRowsChangedExcept(List.of("change_log"), (tx, change) -> {
        String sql = "insert into change_log (table_name, row_key, kind) values (?, ?, ?)";
        if (!change.isEveryRowKnown()) {
            tx.insert(sql, change.table(), null, change.kind().name());   // sync the whole table
        }
        for (Map<String, Object> key : change.keys()) {
            tx.insert(sql, change.table(), keyText(key), change.kind().name());
        }
    });

    query.table("bookings").where("id", 5).update(Map.of("status", "paid"));
    // one transaction: the booking is paid, and change_log holds bookings, 5, UPDATED
    ```

=== "Kotlin"

    ```kotlin
    fun keyText(key: Map<String, Any?>): String = key.values.joinToString("|") { value ->
        if (value is ByteArray) value.joinToString("") { "%02x".format(it) } else value.toString()
    }

    db.events().onRowsChangedExcept(listOf("change_log")) { tx, change ->
        val sql = "insert into change_log (table_name, row_key, kind) values (?, ?, ?)"
        if (!change.isEveryRowKnown()) {
            tx.insert(sql, change.table(), null, change.kind().name)   // sync the whole table
        }
        for (key in change.keys()) {
            tx.insert(sql, change.table(), keyText(key), change.kind().name)
        }
    }

    query.table("bookings").where("id", 5).update(mapOf("status" to "paid"))
    // one transaction: the booking is paid, and change_log holds bookings, 5, UPDATED
    ```

`keyText` writes each key value by itself, and `byte[]` as hex, because the text of a map does not show the bytes of an array.

`onRowsChanged(hook)` watches every table. `onRowsChangedExcept(tables, hook)` watches every table but the listed ones. Skip the log table, so that deleting sent log rows through the builder is not logged too.

Both return a `Registration`; `remove()` takes the hook away. A hook added on `events()` belongs to that connection. To give it to every connection a manager builds, also after `purge`, use `DatabaseManager.builder().onRowsChanged(...)` or `onRowsChangedExcept(...)`. A connection you build yourself takes the same two calls on `Connection.builder()`.

Write with `tx`, the connection the hook gets. Writes made in the hook do not call row hooks. This includes the writes of an `afterCommit` or `afterRollback` callback that the hook adds.

The hook hears writes of the query builder, models and relations: inserts, upserts, updates, increments, deletes and `truncate`. A write usually calls it once for the table, with all its rows. A very large write may call it more than once, each time with other rows. A write that changed no row does not call it; `truncate` always does.

#### What the event holds

| Method of `RowsChanged` | Holds |
|---|---|
| `connectionName()` | The name of the connection the write ran on. |
| `table()` | The table as the write named it: without alias, with the schema when you wrote one, without the table prefix. |
| `kind()` | A `RowChangeKind`, see below. |
| `keys()` | One map for each changed row, from key column to the value the database returned, in key column order. |
| `columns()` | The columns an update or upsert set; empty for other writes. A JSON path stays as written, such as `meta->theme`. |
| `isEveryRowKnown()` | `false` when `keys()` cannot name the changed rows. |

| `RowChangeKind` | Writes |
|---|---|
| `INSERTED` | `insert`, `insertGetId`, `insertOrIgnore`, `insertUsing`, `insertOrIgnoreUsing`, saving a new model. |
| `UPDATED` | `update`, `increment`, `decrement`, saving a changed model, soft delete, `restore`, `touch`. |
| `DELETED` | `delete`, `forceDelete`, `truncate`. |
| `AFFECTED` | `upsert`, and a raw SQL report that does not name one kind: the rows changed, but how is not known. |

More kinds may come, so keep an `else` branch when you branch on `kind()`.

A number key can come as `Integer`, `Long` or `BigDecimal`, depending on the database. Compare keys as text.

Rows are not known for `truncate` and for a [raw SQL report](#raw-sql-and-row-changes). Then `keys()` is empty and `isEveryRowKnown()` is `false`: treat the whole table as changed. Rows that `insertOrIgnore` skipped, and rows an `upsert` with an empty update list left as they were, are not reported.

#### Which key is used

The key is the primary key. Its columns must all be `not null` (on SQLite an `integer primary key` counts). A primary key that allows null, possible on SQLite, cannot be used: the write is refused, even when the table has a unique index.

Only a table without a primary key uses a unique index: the one with the fewest columns, then the first by name. The index must cover `not null` columns only and have no condition and no expression. On PostgreSQL a deferrable primary key or index does not count. The key is read from the database at each write, so a migration that changes it is seen at the next write.

A watched table with no usable key refuses every write except `truncate` with `diwan.database.ROW_KEY_MISSING`, before any row is written. A table that does not exist and a view are refused the same way, and so, on SQLite, are a table `without rowid` and a table with a column named `rowid`. Add a key, or skip the table. This also holds for a many-to-many joining table: give it a primary key or a unique index.

#### Switch the hook off

By table, name it in `onRowsChangedExcept`. The list means the opposite of the one in `onTablesChanged`: it names the tables to skip. A name is compared, ignoring case, with the table as the write wrote it, without its alias. So `"public.orders"` and `"orders"` are two names: skipping one does not skip the other. A blank name throws `diwan.database.INVALID_TABLE_NAME`.

For one piece of work, use `withoutRowChanges`, for example while you apply changes pulled from a server, so they are not sent back:

=== "Java"

    ```java
    db.events().withoutRowChanges(() -> {
        query.table("bookings").where("id", 5).update(Map.of("status", "paid"));
    });

    int removed = db.events().withoutRowChanges(
            () -> query.table("bookings").where("status", "expired").delete());
    ```

=== "Kotlin"

    ```kotlin
    db.events().withoutRowChanges {
        query.table("bookings").where("id", 5).update(mapOf("status" to "paid"))
    }

    val removed = db.events().withoutRowChanges<Int> {   // name the type of a result
        query.table("bookings").where("status", "expired").delete()
    }
    ```

It applies to the current thread and this connection only, and calls can nest. `onTablesChanged` still hears these writes.

It does not cover what runs after a commit or a rollback. Writes in `afterCommit` and `afterRollback` callbacks, `onTablesChanged` handlers and commit listeners call the hooks, even when the commit happens inside the block.

#### Raw SQL and row changes

Diwan does not read raw SQL. Report the table with `tablesChanged`, in the same transaction as the statement:

=== "Java"

    ```java
    db.transaction(tx -> {
        tx.update("update bookings set status = ? where day < ?", "expired", today);
        tx.tablesChanged("bookings", TableChangeKind.UPDATED);
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    db.transaction { tx ->
        tx.update("update bookings set status = ? where day < ?", "expired", today)
        tx.tablesChanged("bookings", TableChangeKind.UPDATED)
    }
    ```

- The hook runs at the call, with no keys and `isEveryRowKnown()` `false`. `onTablesChanged` hears it after the commit, like any other change.
- One kind is passed on. With several kinds the hook gets `AFFECTED`. With none it also gets `AFFECTED`, and `onTablesChanged` gets all three kinds.
- Name the table as `table(...)` would, without the table prefix.
- Outside a transaction the raw SQL is already saved when the hook runs in its own transaction, so the app can stop between the two.
- If the hook fails, let the exception leave the transaction. If you catch it inside, the raw SQL stays and the hook's writes are undone.
- In [pretend mode](#pretend-mode) nothing happens. A blank name throws `diwan.database.INVALID_TABLE_NAME`, and a connection that is not one of Diwan's own throws `diwan.database.UNSUPPORTED_BY_DRIVER`.
- In [strict mode](#strict-transactions), `tablesChanged` on the root connection, called inside your own transaction, throws `diwan.database.ROOT_CONNECTION_IN_TRANSACTION`. Call it on `tx`.

#### When the hook fails

The exception reaches the caller of the write as it is. The write and everything the hook wrote with `tx` are undone, also when your own transaction catches the exception; its earlier writes stay. Later hooks do not run, `onTablesChanged` hears nothing about that write, and `afterCommit` callbacks the hook added do not run.

The hook runs again when a transaction is [retried](#attempts), so it must do database work only. Send to the network from the log, after the commit.

#### Writes that change the key

The hook reports each row by its key. If a write changes the key, the old key is lost, and a device that syncs keeps the old row forever. So Diwan refuses such a write with `diwan.database.ROW_KEY_CHANGED` before it runs. This covers an update that sets a key column, even to the value it already has, an upsert that changes one, a model saved after its key was changed, and `updateExistingPivot` with a key column. An upsert that only repeats its `uniqueBy` columns is allowed. On SQLite, setting `rowid`, `_rowid_` or `oid` on a table keyed by an `integer primary key` is refused too. On a table without the hook all of these work.

**Warning:** On a table watched by a row change hook, a write must not set a key column. Leave the key out of the update columns of `upsert`, and delete and insert the row to change its key.

=== "Java"

    ```java
    query.table("users").upsert(rows, List.of("email"), List.of("name"));   // the key is not updated
    ```

=== "Kotlin"

    ```kotlin
    query.table("users").upsert(rows, listOf("email"), listOf("name"))   // the key is not updated
    ```

#### If the app stops

The write, the hook's rows and the commit are one transaction. If the app stops before the commit, it has neither the data nor the log row. If it stops after the commit, it has both. A raw SQL statement has this only when you report it in the same transaction.

#### Limits

**All databases**

- Rows the database changes by itself are not reported: `on delete cascade`, `set null`, triggers and `truncate ... cascade`. A key that a trigger or a generated column changes is not noticed.
- Raw SQL is seen only when you report it. Writes made directly on the driver are not seen.
- What you write inside the hook is not reported, and neither is anything a query listener writes while the hook runs.
- A watched write opens a transaction. Inside a transaction started on a [session](#sessions) connection, make it through the connection the callback receives.
- Data migrations written with the builder call the hooks.
- A watched write costs a transaction or a savepoint and a key read. [Transaction listeners](#events-and-the-query-log) see that extra transaction or savepoint, and query listeners and the query log see the extra statements. A query event of a watched write reports the same `QueryKind` as without a hook.
- All keys of one bulk write are in memory while the hook runs.
- An `onTablesChanged` handler or a commit listener that fails after the commit makes the call throw, although the row is saved.
- In pretend mode the hook does not run.

**SQLite**

- A list insert runs row by row. In a table that refers to itself, put each parent before its children in the list. An update or delete of more than 20,000 rows of such a table runs in several statements and can fail between them.
- Every row of an `upsert` needs a plain value, not a raw expression, for each `uniqueBy` column.
- A very large update, split into several statements, refuses a subquery or a raw expression other than `increment` and `decrement` in its values.
- When a conflict clause or a trigger skips some rows of an update, the write is refused with `ROW_CHANGE_UNSUPPORTED`. Rows that a delete skips are left out of `keys()`.
- A watched `truncate` runs in a transaction, so a table that refers to itself with `on delete restrict` can be refused.
- With several writers, a watched write that opens its own transaction waits for the other writer. Inside a transaction that has already read, set `transaction_mode` to `immediate` (see [SQLite options](#sqlite-options)), or a busy error can appear.

**PostgreSQL**

- The database user needs the right to read the key columns.
- A parent table with inheritance children can report one key for two rows.
- Inside one transaction, prefer a list write to many single watched writes.
- Your transaction stays usable after a failed watched write. After a failed write that no hook watches, it is [aborted](#a-failed-statement-on-postgresql).

The errors are in [Error codes](reference/error-codes.md): `ROW_KEY_MISSING`, `ROW_KEY_CHANGED` and `ROW_CHANGE_UNSUPPORTED`. The last one means the rows cannot be reported, for example on a connection that is not one of Diwan's own.

## Pretend mode

=== "Java"

    ```java
    List<LoggedQuery> plan = db.pretend(p -> p.statement("drop table users"));
    ```

=== "Kotlin"

    ```kotlin
    val plan = db.pretend { p -> p.statement("drop table users") }
    ```

Nothing reaches the database. Reads return no rows, counts are 0, and `statement` returns `true`. Listeners see the statements with a time of zero.

## Pooling

The manager's own connections use `DriverManager` and open a new JDBC connection per checkout. That suits tests and small tools. A server should hand the manager a pooled `DataSource`, as in this HikariCP recipe for the shipped `pgsql` connection (`DB_CONNECTION=pgsql`):

=== "Java"

    ```java
    HikariConfig hikari = new HikariConfig();
    hikari.setJdbcUrl("jdbc:postgresql://db.internal:5432/shop");
    hikari.setUsername("shop");
    hikari.setPassword(System.getenv("DB_PASSWORD"));
    hikari.setMaximumPoolSize(10);

    DatabaseManager db = DatabaseManager.builder()
            .config(config)
            .connector(new PostgresConnector())
            .dataSource("pgsql", () -> new HikariDataSource(hikari))
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val hikari = HikariConfig().apply {
        jdbcUrl = "jdbc:postgresql://db.internal:5432/shop"
        username = "shop"
        password = System.getenv("DB_PASSWORD")
        maximumPoolSize = 10
    }

    val db = DatabaseManager.builder()
        .config(config)
        .connector(PostgresConnector())
        .dataSource("pgsql") { HikariDataSource(hikari) }
        .build()
    ```

The supplier runs when the connection is first built. Diwan closes a data source that is `AutoCloseable` on `purge` or `close`, and `HikariDataSource` is. A name that is not configured is refused when the manager is built. With a direct connection, pass the pool to `Connection.builder().dataSource(pool)` and close it yourself.

The connection's `url`, `host`, `port`, `database`, `username`, `password`, `sslmode`, `search_path`, `schema` and `lock_wait` are not applied to a data source you supply; set them on the pool. `timezone` still applies.

Size the pool for at least the threads that run transactions at once. A cursor holds its connection until it is closed, so a pool of one deadlocks if you write inside the loop.

When no connection can be handed out in time, the call throws `QueryException` coded `diwan.database.CONNECTION_UNAVAILABLE` (`DWN-CNX-0002`, kind `TRANSIENT`). Usually the server has no free connection slot (PostgreSQL SQL state 53300) or the pool has none to lend. Behind a pool, a slow or unreachable server can look the same on the first try, and a later try then reports the real failure. No statement ran, and Diwan does not retry by itself:

=== "Java"

    ```java
    try {
        db.select("select id from orders");
    } catch (QueryException e) {
        if (!"DWN-CNX-0002".equals(e.error().code())) {
            throw e;
        }
        // no statement ran: wait, then run the work again
    }
    ```

=== "Kotlin"

    ```kotlin
    try {
        db.select("select id from orders")
    } catch (e: QueryException) {
        if (e.error().code() != "DWN-CNX-0002") {
            throw e
        }
        // no statement ran: wait, then run the work again
    }
    ```

The pool rule is made for HikariCP, so another pool may report `diwan.core.UNKNOWN` (`DWN-UNK-0000`). The in-memory SQLite database reports `CONNECTION_UNAVAILABLE` when it is busy, and Android never raises it. A `HikariDataSource` that starts on first use (`new HikariDataSource()` with setters) throws its own `RuntimeException` when it cannot start.

## Method reference

Public methods that the sections above do not cover, one row per method name (overloads share a row).

| Method | On | What it does | Example |
|---|---|---|---|
| `getName` `getTablePrefix` `getDriverInfo` | `Connection` | Connection facts: the name the connection was built with, the prefix added to table names, and a description of the database behind it. | `conn.getTablePrefix()` |
| `stickyWrites` | `Connection` | Runs a callback in a scope where, after the first successful write, reads stay on the write side. See [Read and write hosts](#read-and-write-hosts). | `db.stickyWrites(c -> handle(request))` |
| `canDeferUntilCommit` | `Connection` | Tells whether `afterCommit(Runnable)` can wait for a commit on this connection; `false` where it refuses the callback. See [afterCommit and afterRollback](#aftercommit-and-afterrollback). | `conn.canDeferUntilCommit()` |
| `getDefaultConnection` | `DatabaseManager` | Returns the name of the connection `connection()` uses on this thread. | `db.getDefaultConnection()` |
| `Seeding.run` | `Seeding` | Runs a seeder on the manager's default connection, outside a transaction. See [Seeders](migrations.md#seeders). | `Seeding.run(db, UserSeeder::new)` |
| `TransactionOptions.isolation` `withIsolation` | `TransactionOptions` | Sets the isolation level of the outermost transaction. `isolation(level)` starts new options; `withIsolation(level)` changes a copy. | `TransactionOptions.isolation(TransactionIsolation.SERIALIZABLE)` |
| `TransactionOptions.readOnly` `withReadOnly` | `TransactionOptions` | Marks the outermost transaction read-only. `readOnly()` starts new options; `withReadOnly()` changes a copy. | `TransactionOptions.readOnly()` |
| `isolation` `isReadOnly` | `TransactionOptions` | Read the settings back: the level as an `Optional` (empty when none was set), and whether read-only was asked for. | `options.isolation()` |
| `READ_COMMITTED` `REPEATABLE_READ` `SERIALIZABLE` | `TransactionIsolation` | The isolation levels a transaction can ask for. See [Isolation level and read-only](#isolation-level-and-read-only). | `TransactionIsolation.REPEATABLE_READ` |
