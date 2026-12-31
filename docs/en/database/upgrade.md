# Upgrade guide

This page lists the changes between releases, with the steps to take.
Start from [Getting started](getting-started.md).

## 0.7.0 to 0.8.0

This release changes the exception types (breaking). Every Diwan error now carries a stable code. Read [Errors](errors.md) and the [Error codes](reference/error-codes.md) page.

- `diwan-database` 0.8.0 requires `diwan-contracts` 0.4.0, which holds `DiwanException`, and `diwan-collections` 0.2.0. Gradle and Maven bring both in with the database artifact.
- `DatabaseException` and `EloquentException` are removed. Catch `DiwanException` for every Diwan error, or one of the two roots: `DiwanDatabaseException` for package errors and `DiwanDatabaseDriverException` for driver failures (`QueryException` and its subclasses, `DriverException`).
- `DatabaseConfigException`, `InvalidCastException`, `MigrationChecksumException`, `MissingMigrationsException`, `ForeignKeysOffRequiredException`, `InvalidRelationException` and `UnregisteredModelException` no longer extend `IllegalArgumentException` or `IllegalStateException`. A `catch` of those JDK types no longer catches them; catch the exception itself or a root.
- BREAKING: models and JSON casts write JSON with a new writer, and stored text changes. Read [JSON text](#json-text-breaking).
- BREAKING: where an accessor, a cast or an attribute value gives a model, alone or inside a list or map, `toMap()` now holds that model as a map, not the live model. The hidden list of that model applies. Code that casts the value back to a model must change.
- Every message starts with its code, for example `diwan.database.MODEL_NOT_FOUND: ...`. Code that matches on the start of a message must change; read `errorCode().code()` instead.
- The message of `ModelNotFoundException` no longer lists the ids. It gives their count. Read the ids with `getIds()`.
- The constructors of `ForeignKeysOffRequiredException` and `MassAssignmentException` changed. The first takes the table and the message. The second takes the model class and the list of attribute names.
- `QueryException.error()` returns the `DiwanError` directly, so `((DriverException) e.getCause()).error()` becomes `e.error()`.
- Error codes are new. Every error has a `diwan.database.*` code, and a driver failure with no code of its own has `diwan.core.UNKNOWN`. `DiwanDatabaseErrorCode` holds the codes any database or module can raise. The codes only one part can raise are in `EloquentErrorCode`, `TestingErrorCode`, `AndroidErrorCode`, `SqliteErrorCode`, `PostgresErrorCode` and `MigrationErrorCode` (migrations and seeding). `DiwanDatabaseDriverErrorCode` holds the driver codes. All are listed on the [Error codes](reference/error-codes.md) page.
- Every error Diwan raised as a plain `IllegalArgumentException`, `IllegalStateException` or `UnsupportedOperationException` for misuse, configuration, state or environment is now a `DiwanDatabaseException` with a code. `catch (IllegalArgumentException | IllegalStateException e)` no longer sees them. Catch `DiwanException` or `DiwanDatabaseException` and read `errorCode()`. The JDK types that stay are listed under [Native Java exceptions](reference/error-codes.md#native-java-exceptions).
- A `Row` read that does not fit the asked type throws `ROW_VALUE_OUT_OF_RANGE` instead of `ArithmeticException`.
- A SQLite database file that cannot be created or deleted throws `DATABASE_FILE_FAILED`, instead of `UncheckedIOException`.
- A relation of the wrong type in a factory call throws `RELATION_TYPE_MISMATCH` instead of `ClassCastException`.
- BREAKING: `timezone` is now read for every driver, and models write and read date-times in it (see [Time zone](models.md#time-zone)). A PostgreSQL app that sets a non-UTC `timezone` now gets model timestamps written and read in that zone. To keep the old storage, override the model hook `timeZone()` to return `ZoneOffset.UTC`, or migrate the rows.
- SQLite and Android connections now check `timezone` and throw on a bad value.
- On PostgreSQL an offset such as `+03:00` now means UTC+3. It gave UTC-3 before.
- BREAKING: a lock wait that ran out now reports `DWN-TXN-0002`, not `DWN-TXN-0001`, and its code is `diwan.database.LOCK_WAIT_TIMEOUT`. This covers a busy SQLite database and a PostgreSQL lock timeout (SQL state `55P03`). `isConcurrencyFailure()` and the transaction retry are unchanged, so only code that matches the code itself is affected.
- BREAKING: the constant `DiwanErrorCodes.LOCK_WAIT_RESERVED` is removed. Read the code from `DiwanDatabaseDriverErrorCode.LOCK_WAIT_TIMEOUT.dwnCode()`.
- BREAKING: the failure rules and capabilities for MySQL and MariaDB, SQL Server and Oracle are removed from the core. Diwan supports SQLite, PostgreSQL and Android. On those databases, failures now map by standard SQLSTATE only, so check any error handling for them that relied on vendor-specific codes.
- BREAKING: a plain `DataSource` for PostgreSQL needs the `diwan-database-pgsql` module on the class path or module path. Without it, the first use fails with `diwan.database.DIALECT_MODULE_MISSING`. The dialect is `org.aristonis.diwan.database.pgsql.PostgresDialect` (`PostgresDialect.INSTANCE`).
- BREAKING: `ConstraintDetails.postgres(...)`, `ConstraintDetails.sqlite(String)` and `ConstraintDetails.hasServerError(...)` are removed. A dialect reads the names itself and passes them to `ConstraintDetails.of(...)`, which now drops an empty, over-128-character or control-character name.
- BREAKING: `DriverFailureMessages.sqliteCodeName(int)` is removed.
- BREAKING: the `JsonException(String)` constructor is removed. Code that creates this exception must change.
- BREAKING: a custom driver that reports a PostgreSQL shutdown or restart state (`57P01`, `57P02`, `57P03`, `57P05`) must set `DriverFailureKind.CONNECTION_LOST` to get the automatic retry. Core alone treats only SQL state class `08` as a lost connection; the PostgreSQL dialect marks those states for JDBC connections. With a plain `DataSource`, a failure on the very first connection, before the database is known, follows the generic rules (class `08` only).
- BREAKING: JVM apps that use SQLite replace `diwan-database-sqlite` with `diwan-database-sqlite-jdbc`. The new artifact depends on `diwan-database-sqlite` and brings the xerial driver `org.xerial:sqlite-jdbc` 3.54.1.0 as a runtime dependency, so you can drop your own `sqlite-jdbc` line. `SQLiteConnector` now comes from `diwan-database-sqlite-jdbc`. Android apps do not change: they keep `diwan-database-android` and `diwan-database-sqlite`.
- BREAKING: `SQLiteConnector` moves to `org.aristonis.diwan.database.sqlite.jdbc`. Change the import from `org.aristonis.diwan.database.sqlite.SQLiteConnector` to `org.aristonis.diwan.database.sqlite.jdbc.SQLiteConnector`. Its `java.util.logging` logger name changes the same way, so a logging setting that names the old logger must name the new one.
- BREAKING: `FileMigrationLock` moves to `org.aristonis.diwan.database.sqlite` and ships in `diwan-database-sqlite`. Change the import from `org.aristonis.diwan.database.migrations.FileMigrationLock`.
- BREAKING: the SQLite types `SQLiteText` and `SQLiteScripts` move from `org.aristonis.diwan.database.driver.sqlite` to `org.aristonis.diwan.database.sqlite`. Only code that used them is affected.
- BREAKING: the builder accepts only the operators the connection's database supports (see [Query builder](query-builder.md)). An unknown or unsupported operator in `where`, `whereColumn`, join `on`, `having`, the date wheres, `whereAll`, `whereAny`, `whereNone`, the subquery forms and `whereRowValues` throws `diwan.database.INVALID_WHERE_OPERATOR` before the clause is added. It is no longer taken as the value. `where(column, value)` is unchanged.
- BREAKING: a `null` value goes only with `=`, `<>` and `!=`. Another operator with `null` throws `INVALID_WHERE_OPERATOR`, including `like`, which used to become `is not null`. `<=>` is not an operator: use `whereNullSafeEquals`.
- BREAKING: a custom grammar no longer overrides `getOperators()`, which is now final. Override `unsupportedOperators()` for the standard operators your database cannot run and `extraOperators()` for its own. `eagerKeyChunkSize()` and `inlineKeyChunkSize()` are abstract, and `compileOnConflict` is removed. Write the `on conflict` text in your own `compileUpsert`.
- BREAKING: SQLite no longer accepts `ilike` and `^`, which SQLite cannot run. PostgreSQL no longer accepts `^`, which means power there, `is` and `is not`. On PostgreSQL a `where` or `having` with `&` or `|` is written `(column op ?) <> 0`, so it now runs.
- BREAKING: a plain `DataSource` on SQLite needs the `diwan-database-sqlite-jdbc` module on the class path or module path. Without it, the first use fails with `diwan.database.DIALECT_MODULE_MISSING`, and the message names that module. The SQLite dialect is `org.aristonis.diwan.database.sqlite.jdbc.XerialDialect`.
- BREAKING: `CopyStrategy` is now an interface, not an enum. The standard strategy moves to `StandardCopyStrategy.FILE_COPY` (package `org.aristonis.diwan.database.schema`), and `CopyStrategy.WAL_LOG` becomes `PostgresCopyStrategy.WAL_LOG` in `diwan-database-pgsql` (package `org.aristonis.diwan.database.pgsql`). Change the imports and the constants. `RefreshDatabase.strategy(...)` takes the same interface.
- BREAKING: `SchemaGrammar.supportsCopyStrategy` is removed. A strategy the database does not list is refused with `UNSUPPORTED_BY_DRIVER` before anything runs.
- BREAKING: a custom schema grammar must implement `maxIdentifierLength()` and `identifierLength(String)`, which state the identifier limit and how a name is counted (PostgreSQL 63 UTF-8 bytes, SQLite no limit). An index name over the limit throws `INVALID_INDEX_DEFINITION`, and the message says "longer than the database's limit of N".
- BREAKING: on SQLite, `createDatabase(name, template, strategy)` and `RefreshDatabase.strategy(...)` refuse a strategy other than `StandardCopyStrategy.FILE_COPY`. They ignored it before.
- BREAKING: `RefreshDatabase.directory(Path)` no longer throws on PostgreSQL; it is ignored there. Template mode now finds the template engine of each database on the class path.
- BREAKING: `RefreshDatabase.truncate` on PostgreSQL with an empty `search_path` now throws `SEARCH_PATH_EMPTY`. It assumed `public` before. The default schema is read from the database.
- BREAKING: `RefreshDatabase.truncate` with a custom `SchemaGrammar` that does not override `defaultSchemaName(Connection)` fails with `UNSUPPORTED_BY_DRIVER`. Override it to return the default schema of your database.
- BREAKING: `manager.migrator(name)` is removed. Use `Migrator.of(manager, name)` (`org.aristonis.diwan.database.migrations.Migrator`), which returns the same `Migrator.Builder` with the connection's lock.
- BREAKING: `DatabaseManager.Builder.migrationListener(...)` is removed. Add the listener on the migrator: `Migrator.of(manager, name).listener(...)`.
- BREAKING: `manager.seed(supplier)` and `manager.seed(supplier, options)` are removed. Use `Seeding.run(manager, supplier)` and `Seeding.run(manager, supplier, options)` (`org.aristonis.diwan.database.seeding.Seeding`).
- BREAKING: `org.aristonis.diwan.database.seeding.SeedRunner` is no longer public. Use `Seeding.run(manager, supplier)`.
- BREAKING: `MigrationLock` moves from `org.aristonis.diwan.database.migrations` to `org.aristonis.diwan.database.manager`. `MigrationFailedException`, `MigrationChecksumException` and `MissingMigrationsException` move from `org.aristonis.diwan.database.exception` to `org.aristonis.diwan.database.migrations`. Change the imports. An exception serialized by an older version cannot be read back.
- BREAKING: the migrations table name is limited by the database, not by a fixed 63: PostgreSQL 63 bytes, SQLite no limit. A migration name holds up to 191 characters, counted as Unicode code points. Migrations run in plain string order of their names.
- BREAKING: `DatabaseFamily` (public enum in `org.aristonis.diwan.database.driver`) is removed. Read the product name from `DriverInfo.databaseName()` and the dialect name from `DriverInfo.dialect()`.
- Migrations and seeding stay in the `diwan-database` artifact; there is no new dependency. Nothing else in the core depends on them.
- BREAKING: on a model that guards any key, mass assignment no longer sets `rowid` or `oid`, in any letter case, unless `fillable()` names them. SQLite takes them for the primary key. A table with a real column of that name must list it.
- BREAKING: a SQLite `database` setting that starts with `:resource:` is refused with `DatabaseConfigException`. A `url` is used as written.
- BREAKING: the standard JSON codec refuses a number literal longer than 10,000 characters with `JSON_DECODE_FAILED`.
- BREAKING: a SQLite table rebuild of a table with `on conflict` (other than `abort`) on a primary key, unique or not null constraint, or with a `deferrable initially deferred` foreign key, is refused with `UNSUPPORTED_SCHEMA_CHANGE`. The table stays as it was. A change that removes the key, constraint or column with the clause still works, and so do changes SQLite makes in place. Before, the rebuild dropped the clause.
- BREAKING: two result columns with one label now throw `DiwanDatabaseException` with `DUPLICATE_COLUMN_LABEL` (context key `column`), not `QueryException`, and `queryFailed` does not fire. Change a `catch (QueryException e)` that handled it.
- BREAKING: on SQLite and Android, a statement whose number of values differs from its placeholders is refused before it runs, with `DiwanDatabaseException` and `BINDING_COUNT_MISMATCH`. Before, a missing value became `NULL`, and an extra value threw `QueryException`. Pass one value for each placeholder.
- BREAKING: a number bound on a model date column that stores a date or wall-time text (in a `where`, a bulk `update`, or `setAttribute` on `created_at` or `updated_at` without a cast) was sent as written. It now throws `DATE_VALUE_NOT_STORABLE`, except that on a `timestamp` cast a `Long` or `Integer` is read as epoch seconds. Pass a `java.time` value, or a `String` in the stored form.
- Schema names (columns and indexes) now compare ignoring the case of ASCII letters only.
- An unknown `transaction_mode` on Android now reports `must be one of deferred, immediate, exclusive`. `deferred` is still refused on Android, with its own message.

=== "Java"
    ```java
    // Before
    try {
        migrator.run();
    } catch (DatabaseException e) {
        report(e);
    }

    // After
    try {
        migrator.run();
    } catch (DiwanException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        migrator.run()
    } catch (e: DatabaseException) {
        report(e)
    }

    // After
    try {
        migrator.run()
    } catch (e: DiwanException) {
        report(e.errorCode().code())
    }
    ```

Code that caught the JDK types changes the same way:

=== "Java"
    ```java
    // Before
    try {
        query.table("users").first().getInt("age");
    } catch (IllegalArgumentException | IllegalStateException e) {
        report(e);
    }

    // After
    try {
        query.table("users").first().getInt("age");
    } catch (DiwanDatabaseException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        query.table("users").first().getInt("age")
    } catch (e: IllegalArgumentException) {
        report(e)
    } catch (e: IllegalStateException) {
        report(e)
    }

    // After
    try {
        query.table("users").first().getInt("age")
    } catch (e: DiwanDatabaseException) {
        report(e.errorCode().code())
    }
    ```

Code that compared the old code for a busy database changes to the new one:

=== "Java"
    ```java
    // Before
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        if ("DWN-TXN-0001".equals(e.error().code())) {
            return "Please try again.";
        }
        throw e;
    }

    // After
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        if ("DWN-TXN-0001".equals(e.error().code())
                || "DWN-TXN-0002".equals(e.error().code())) {
            return "Please try again.";
        }
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        if (e.error().code() == "DWN-TXN-0001") {
            return "Please try again."
        }
        throw e
    }

    // After
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        if (e.error().code() in setOf("DWN-TXN-0001", "DWN-TXN-0002")) {
            return "Please try again."
        }
        throw e
    }
    ```

### Configuration (breaking)

Configuration is now a config file and a source. `DatabaseConfig.from(file, env)` takes `DatabaseConfigFile`, which holds every key and default, and a `ConfigSource` of `diwan-contracts`, which answers env names such as `DB_HOST`. In 0.7.0 the source held the keys themselves, such as `database.connections.main.driver`.

Before, in 0.7.0:

```properties
# 0.7.0: database.properties
database.default=main
database.connections.main.driver=pgsql
database.connections.main.host=db.internal
database.connections.main.database=shop
database.connections.main.username=shop
database.connections.main.password=secret
```

After, in 0.8.0, as environment variables. This is not a file: the code below reads the environment of the process, and Diwan reads no properties file any more. Use a `diwan-config` source, or load the file yourself.

```bash
# 0.8.0: environment variables, not a properties file
DB_CONNECTION=pgsql
DB_HOST=db.internal
DB_DATABASE=shop
DB_USERNAME=shop
DB_PASSWORD=secret
```

=== "Java"
    ```java
    // 0.7.0
    DatabaseConfig config = DatabaseConfig.from(
            LayeredConfigSource.of(
                    EnvConfigSource.system(),
                    PropertiesConfigSource.of(Path.of("database.properties"))));

    // 0.8.0: MapSource is the class from "Your own source"
    // (or take a source from diwan-config)
    DatabaseConfig config = DatabaseConfig.from(
            new DatabaseConfigFile(), new MapSource(System.getenv()));
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    val config = DatabaseConfig.from(
        LayeredConfigSource.of(
            EnvConfigSource.system(),
            PropertiesConfigSource.of(Path.of("database.properties"))))

    // 0.8.0: MapSource is the class from "Your own source"
    // (or take a source from diwan-config)
    val config = DatabaseConfig.from(DatabaseConfigFile(), MapSource(System.getenv()))
    ```

The shipped file names its connections `sqlite`, `pgsql` and `android`. Code that asks for `connection("main")` must ask for the new name, or you keep your names by copying the file, see [Changing the config](configuration.md#changing-the-config).

What breaks:

- `DatabaseConfig.from` takes `(ConfigFile, ConfigSource)`, or, for an application with a `diwan-config` repository, [the repository alone](configuration.md#with-diwan-config). In the first form the keys in your source are no longer read, and neither is the old environment form such as `DATABASE_CONNECTIONS_MAIN_HOST`. Only the env names of the config file are read.
- The classes `ConfigSource`, `MapConfigSource`, `EnvConfigSource`, `PropertiesConfigSource`, `LayeredConfigSource`, `ConfigInterpolator` and `LockWaitOption` of `org.aristonis.diwan.database.config` are removed. The package now holds `DatabaseConfigFile`. Ready-made sources belong to `diwan-config`; otherwise write your own, as shown in [Your own source](configuration.md#your-own-source).
- `DatabaseConfig.from(source, vars)` is removed. `${VAR}` is no longer replaced, and Diwan reads no file and no environment by itself: such text reaches the driver as written.
- `DatabaseConfig.builder()`, `DatabaseConfig.Builder`, `ConnectionConfig.builder(...)` and `ConnectionConfig.Builder` are removed.
- `ReadSide` and `ConnectionConfig.read()` are removed. Use `ConnectionConfig.readConfig()`, which returns the settings the read side ends up with.
- `ConnectionConfig.options()` is removed. `option(name, type)` reads one option and `key(name)` gives its full key.
- `ConnectionConfig.prefix()`, `strictTransactions()` and `threadBoundTransactions()` return an `Optional`.
- `ConnectionConfig.toString()` lists the option names, not the values, and no longer shows a read side.
- `PostgresConnector.DEFAULT_PORT` is removed. A connection with no port gives the URL no port, and the PostgreSQL driver uses 5432.
- A missing `database.default` or `driver` throws the contracts `DiwanContractsConfigException` with `CONFIG_KEY_MISSING`, not `DatabaseConfigException`.
- A bad value throws the contracts `DiwanContractsConfigException` (`CONFIG_VALUE_INVALID`), which is not a `DiwanDatabaseException`. Range and cross-key rules still throw `DatabaseConfigException` (`INVALID_CONFIG`).
- A list or a group (map) where a setting takes one value is refused with `CONFIG_VALUE_INVALID` and the full key. An empty list or group means not set. A connection entry that is a plain value fails as a missing `driver`. Write `search_path` as text, such as `tenant,public`.
- `DatabaseConfigException.key()` is the full key, and the messages changed.
- A value inside a connection is checked when it is read, not in `from`. `DatabaseConfig.connection(name)` reads nothing, so the error comes when the manager opens the connection. A setting the connector does not read is not checked.
- A config without `foreign_keys` runs SQLite with foreign keys off. In 0.7.0 they were on. `DatabaseConfigFile` turns them on; a copy of it must keep the key.
- A SQLite `database` value is no longer trimmed. A `url` that is empty is refused, and a SQLite connection refuses a `url` that does not start with `jdbc:sqlite:`, unless you supply a data source.
- A SQLite `database` value that holds `?` is refused; put driver settings in `url`.
- A SQLite read side is always read-only. An `open_mode` in `read.url`, or in a `url` that the read side inherits, is refused with `DatabaseConfigException`. Remove it from `read.url`. If the write `url` needs `open_mode`, give the read side its own `read.url` or `read.database`.
- `busy_timeout` above 2147483647 is refused.
- A PostgreSQL `host` that holds URL characters (`/ ? # & ; = @`), a space or a control character is refused.

Values are read exactly as written, with no trim. These forms are narrower than before:

| Key | Accepted before | Accepted now |
|---|---|---|
| `port`, `read.port` | `+5432`, ` 5432 ` | `5432` only |
| `strict_transactions`, `thread_bound_transactions` | ` true `, `TRUE` | `true` or `false`, ASCII case, no space |
| `foreign_keys` | `true`, `false`, `1`, `0`, `on`, `off`, spaces | `true` or `false` only |
| `lock_wait` | `5s`, `500ms`, `250`, spaces, upper case | whole milliseconds: `5000` |
| `busy_timeout` | `+5`, ` 5 `, non-ASCII digits | whole milliseconds: `5000`, 0 or more, up to 2147483647 |
| `transaction_mode` | spaces, other-script look-alike letters | `deferred`, `immediate` or `exclusive`, ASCII case |
| `timezone` | spaces around the name | no trim: ` Asia/Dubai ` fails, and so does an empty value |

To move:

1. Replace the `org.aristonis.diwan.database.config.ConfigSource` imports with `org.aristonis.diwan.contracts.config.ConfigSource`. The core already brings `diwan-contracts` with it.
2. Choose where the values come from: a source from `diwan-config`, or your own source, which has `get`, `keys` and `snapshot` (see [Your own source](configuration.md#your-own-source)). Reading files and the environment, layering and `${VAR}` are then done by that source or by your code.
3. Rename your keys to the env names of `DatabaseConfigFile`. If you need other names, more connections or a key with no env name (`prefix`, `busy_timeout`, `transaction_mode`, `search_path`, `migration_lock`, `read.*`, your own options), copy the class and pass your copy.
4. Replace `DatabaseConfig.builder()...` with a copy of the config file. In tests, use a map-backed source.
5. Change the values: `lock_wait=5s` becomes `DB_LOCK_WAIT=5000`; `foreign_keys=on` or `1` becomes `true`; remove spaces and plus signs. Delete empty lines such as `DB_PORT=`.
6. Catch `DiwanContractsConfigException` next to `DatabaseConfigException`, around `from(...)` and around the first use of a connection.

=== "Java"
    ```java
    // 0.7.0
    try {
        DatabaseConfig.from(source);
    } catch (DatabaseConfigException e) {
        report(e);
    }

    // 0.8.0
    try {
        DatabaseManager db = DatabaseManager.builder()
                .config(DatabaseConfig.from(new DatabaseConfigFile(), env))
                .connector(new SQLiteConnector(), new PostgresConnector())
                .build();
        db.connection();   // reads the default connection's settings; PostgreSQL is not contacted
    } catch (DiwanContractsConfigException | DatabaseConfigException e) {
        report(e);
    }
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    try {
        DatabaseConfig.from(source)
    } catch (e: DatabaseConfigException) {
        report(e)
    }

    // 0.8.0
    try {
        val db = DatabaseManager.builder()
            .config(DatabaseConfig.from(DatabaseConfigFile(), env))
            .connector(SQLiteConnector(), PostgresConnector())
            .build()
        db.connection()   // reads the default connection's settings; PostgreSQL is not contacted
    } catch (e: DiwanContractsConfigException) {
        report(e)
    } catch (e: DatabaseConfigException) {
        report(e)
    }
    ```

A custom connector reads an option with `option(name, type)`. `pool` is the settings object of your connection pool. Keep a default in your copy of the config file, not in the connector:

=== "Java"
    ```java
    // 0.7.0
    String size = config.options().get("pool_size");

    // 0.8.0
    config.option("pool_size", Integer.class).ifPresent(pool::setMaximumPoolSize);   // applied only when set
    ```
=== "Kotlin"
    ```kotlin
    // 0.7.0
    val size = config.options()["pool_size"]

    // 0.8.0
    config.option("pool_size", Int::class.java).ifPresent { pool.maximumPoolSize = it }   // applied only when set
    ```

### Collections (breaking)

`diwan-collections` 0.2.0 moves some classes. Change the imports, and the class names where your code names them:

| Before | After |
|---|---|
| `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

- Both exceptions now extend `DiwanCollectionsException`, a `DiwanException`. They are still `RuntimeException`s, and their messages start with the code, for example `diwan.collections.ITEM_NOT_FOUND`.
- `groupBy` returns an `EnumerableMap<K, EnumerableList<T>>` instead of a `Map<K, List<T>>`. In Java, declare the result as `EnumerableMap<K, EnumerableList<T>>` or `Map<K, ? extends List<T>>`. Kotlin code that assigns it to a `Map<K, List<T>>` still compiles. The map is read-only. Recompile code that was built against the earlier release.
- Kotlin: on result lists, `map`, `filter`, `flatMap`, `zip`, `take`, `takeLast`, `takeWhile`, `sortedBy`, `shuffled` and `reverse` now call the methods of the list itself, not the Kotlin ones. Their results are read-only `EnumerableList`s, so a change to a result throws `UnsupportedOperationException`. Check these places:
    - The lambdas are no longer inline. A `return` from the enclosing function, or a suspend call, inside one no longer compiles. Use a `for` loop, or call `toList()` first to get the Kotlin functions.
    - `reverse()` returns a new list and leaves the list as it was. Use the returned value.
    - `take(-n)` and `takeLast(-n)` throw `DiwanCollectionsCountTooSmallException`, not `IllegalArgumentException`. For the last `n` items, call `takeLast(n)`.
    - `sortedBy` throws `DiwanCollectionsNullSortKeyException` when a key is `null`.
    - `zip(other) { a, b -> }` stops at the shorter side, as before. To pad the shorter side with `null`, call `zipAll`.
- Kotlin: `partition { }` on a result list returns the `Partition` of `diwan-collections`, not a `Pair`. `val (passed, failed) = rows.partition { ... }` still works; code that reads `.first` and `.second` or stores a `Pair` must change.
- Result lists gain `toJson()` and `toPrettyJson()`. Hidden attributes of models stay out. With the built-in codec, an item of a model list is the same text as `Model.toJson()`. A value the writer cannot write throws `DiwanContractsJsonEncodingException`. On rows and plucked values, a date, a time, a UUID or a `byte[]` is such a value.

### JSON text (breaking)

`Model` is now a `Jsonable`, and models, JSON casts and result lists write JSON the same way. There is no migration to run: old rows stay as they are and still read.

**Stored text is raw.** The `json`, `array`, `collection` and `object` casts, and their `encrypted:` forms, wrote non-ASCII letters and emoji as unicode escapes. They now store the characters as UTF-8 text, as `json:unicode` does. `json:unicode` stays and now behaves as `json`; U+2028 and U+2029 are no longer escaped. `toJson()` changes the same way, so a test or a client that compares the text exactly must change.

**Old and new rows are mixed.** An old row is rewritten only when its value changes. A read and a dirty check compare by structure, so with the built-in JSON casts an old row stays clean. A cast class of your own that writes JSON needs `equals()` on its value or a `CastComparator`; without one, reading an old row marks it as changed and the next save rewrites it. Where the database compares the text itself, the two spellings of one value are different:

- On SQLite, and in a PostgreSQL text column: `=` in a `where`, a unique index, `group by`, `distinct` and `order by` on the whole column. The same holds for text search on it (`like`, `whereContains`) and for a lookup by its text, such as `firstOrCreate` or the conflict column of `upsert`.
- A PostgreSQL `jsonb` column treats both spellings as equal, so it needs no rewrite.
- A PostgreSQL `json` column keeps the exact text.

**PostgreSQL databases that are not UTF8** cannot hold characters outside their encoding, so a write of such a character fails where the escaped text was accepted. Check `show server_encoding` and move to a UTF8 database before you upgrade.

**Rewrite old rows** when you compare the stored text. Loading a model, setting the same value and saving does not rewrite it, because the model stays clean. Update each row with the query builder instead, one column at a time. The recipe touches only rows that hold an escape; in those rows a number can get another spelling of the same value (`1.0E10` becomes `1.0E+10`):

=== "Java"
    ```java
    JsonCodec codec = JsonCodec.standard();

    db.table("users").chunkById(500, rows -> {
        for (Row row : rows) {
            String stored = row.getString("options");
            if (stored == null || !stored.contains("\\u")) {
                continue;
            }
            String raw = codec.encoder().encode(codec.decode(stored));
            if (!raw.equals(stored)) {
                db.table("users")
                        .where("id", row.getLong("id"))
                        .where("options", stored)   // leaves a row that changed since it was read
                        .update(Map.of("options", raw));
            }
        }
        return true;
    });
    ```
=== "Kotlin"
    ```kotlin
    val codec = JsonCodec.standard()

    db.table("users").chunkById(500) { rows ->
        for (row in rows) {
            val stored = row.getString("options")
            if (stored == null || !stored.contains("\\u")) {
                continue
            }
            val raw = codec.encoder().encode(codec.decode(stored))
            if (raw != stored) {
                db.table("users")
                    .where("id", row.getLong("id"))
                    .where("options", stored)   // leaves a row that changed since it was read
                    .update(mapOf("options" to raw))
            }
        }
        true
    }
    ```

`where("options", stored)` needs a column type that has `=`. For a PostgreSQL `json` column, remove that line and run the rewrite while nothing else writes the column. A unique column that already holds both spellings of one value throws `UniqueConstraintViolationException` on the rewrite; merge those rows first. Text that the codec cannot read or write throws, and stops the run.

**Model lists in pretty form** put each model on one compact line. One model's `toPrettyJson()` is fully indented.

**The text is not HTML-safe.** Escape it before you put it in an HTML page or a script block.

**Custom codecs.** `JsonCodec` no longer writes by itself. It returns an `org.aristonis.diwan.contracts.support.JsonEncoder`:

1. Move `encode` into a class that implements `JsonEncoder`, add `encodePretty(Object)` there, and return it from `encoder()`. A codec without `encoder()` no longer compiles. Where you called `codec.encode(value)`, call `codec.encoder().encode(value)`.
2. Remove `encodeUnescaped`. It is gone from the interface. A Java method left without `@Override` still compiles but is never called; a Kotlin `override` no longer compiles.
3. Follow the `JsonEncoder` rules: write `Jsonable` and `Arrayable` values, keep the depth limit, never return `null`, and fail with the contracts JSON errors.
4. Check the encoder with `JsonEncoderContract` from `org.aristonis:diwan-contracts-testing`, see [JSON codec](models.md#json-codec).

**Refused on write.** A string with a lone surrogate is now refused with `diwan.contracts.JSON_INVALID_TEXT`, where it was written before and then could not be read.

**Errors to catch.** `JsonException` is now for reading only. `toJson()` throws the contracts errors, which `catch (JsonException e)` and `catch (DiwanDatabaseException e)` do not catch. A failed cast write still throws `InvalidCastException` (`CAST_FAILED`), with the contracts error as its cause.

=== "Java"
    ```java
    // Before
    try {
        respond(user.toJson());
    } catch (JsonException e) {
        report(e);
    }

    // After
    try {
        respond(user.toJson());
    } catch (DiwanContractsJsonEncodingException e) {
        report(e.errorCode().code());
    }
    ```
=== "Kotlin"
    ```kotlin
    // Before
    try {
        respond(user.toJson())
    } catch (e: JsonException) {
        report(e)
    }

    // After
    try {
        respond(user.toJson())
    } catch (e: DiwanContractsJsonEncodingException) {
        report(e.errorCode().code())
    }
    ```


### Which row a model is, and its connection (breaking)

How the connection rules work: [Comparing models](models.md#comparing-models) and [A model stays on its connection](connections.md#a-model-stays-on-its-connection).

| Before, in 0.7.0 | Now | What to do |
|---|---|---|
| A model loaded inside `usingConnection("tenantB", ...)` and saved after it was written to the default database. All releases since 0.1.0 did this. | It stays on the connection it was loaded on or first inserted on, also after the block ends or `setDefaultConnection` changes the default. | To move it, call `setConnection`. Check the default database for rows written there by mistake. |
| `parent.posts().save(new Post())` on a parent bound with `on(...)` wrote the child to the default connection. | The child is written to the parent's connection and stays bound to it, as with `create()`. | Bind the child yourself to write it elsewhere. After a transaction ends, load a child saved inside it again before you save it. |
| `is` compared the connection name the class declares, so loads of one key from two databases could match. | It compares the connection the model really uses. | Name different connections differently. |
| `is` on a model without a key answered `false` even for the model itself. | A model is always itself. | Nothing, unless you relied on `isNot` for it. |
| `indexOf` and `lastIndexOf` on a model list compared objects. | They compare rows as `is` does, and also take a key. | Compare with `==` (`===` in Kotlin) where you mean the object. |
| `load`, the aggregates and `fresh()` on a model list ran on one connection for the whole list. | They run once per connection, so each model gets the rows of its own database. | Nothing. A list of one database runs the same queries as before. |
| `fresh()` on a list of two model classes ran a query. | It throws `MODEL_CLASS_MISMATCH` before any query. | Call it on one class at a time. |

New in this release, on model lists: `filter` and the other methods that return a part of the list give a model list, so `contains(key)` works on the result and `setRelation` accepts it. A query's `create` and `fillAndInsert` convert dates in the [time zone](models.md#time-zone) of the query's connection.

### A second transaction on a session connection is refused (breaking)

Inside `session(...)`, starting a transaction on the session connection while a transaction of that connection is running now throws `diwan.database.TRANSACTION_ALREADY_ACTIVE` on every platform. On JDBC it committed the outer writes before. Nest with the connection the transaction callback receives, which makes a savepoint:

Java:

=== "Before"
    ```java
    db.session(s -> s.transaction(outer -> {
        outer.update("update accounts set balance = balance - 10 where id = ?", 1);
        return s.transaction(inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2));
    }));
    ```
=== "After"
    ```java
    db.session(s -> s.transaction(outer -> {
        outer.update("update accounts set balance = balance - 10 where id = ?", 1);
        return outer.transaction(inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2));
    }));
    ```

The same in Kotlin:

=== "Before"
    ```kotlin
    db.session { s ->
        s.transaction { outer ->
            outer.update("update accounts set balance = balance - 10 where id = ?", 1)
            s.transaction { inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2)
            }
        }
    }
    ```
=== "After"
    ```kotlin
    db.session { s ->
        s.transaction { outer ->
            outer.update("update accounts set balance = balance - 10 where id = ?", 1)
            outer.transaction { inner ->
                inner.update("update accounts set balance = balance + 10 where id = ?", 2)
            }
        }
    }
    ```

The same refusal reaches a call made through the session connection inside that transaction that opens a transaction itself: a write to a table watched by a row change hook, a `truncate` or schema change that takes several statements, `saveOrFail()` on a model bound to the session connection, and a pivot write of several statements such as `sync()`. A call of one statement, such as a one-statement `truncate` or `attach()`, runs in the outer transaction and rolls back with it. Make every call through the connection the callback receives. After the transaction ends, and in its `afterCommit` callbacks, the session connection can start the next one.

### Callbacks and root calls inside a session transaction (breaking)

1. `afterCommit` and `afterRollback` on a `session(...)` connection while its own transaction runs now throw `diwan.database.CALLBACK_ON_WRONG_CONNECTION`. Register them on `tx`.
2. With strict transactions on (the default), a transaction started on a session connection counts as the thread's transaction. Root statements, reads included, `session`, `transaction`, `afterCommit` and `afterRollback` on the root inside it throw `ROOT_CONNECTION_IN_TRANSACTION`. So do root `afterCommit` and `afterRollback` inside a `beginTransaction()` scope. With strict transactions off the root runs the callback at once, as before.
3. An SQLite migration that rebuilds a table other tables point to runs in such a transaction. Read and write through the connection the migration is given ([Migrations](migrations.md)).
4. On SQLite and Android, a query listener that uses the root connection is refused while a table rebuild or a truncate of linked tables runs, because the library opens a session transaction for it. On PostgreSQL it joins the transaction.
5. A model with after-commit listeners is refused there with `AFTER_COMMIT_UNAVAILABLE`, before any row is written.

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

### A related model with `connectionName()` follows its parent's resolver (breaking)

A related model whose class names a connection was looked up in the default resolver. It is now looked up in the resolver of its parent, for a parent from `using(resolver)`. A name that resolver does not have throws `UNKNOWN_CONNECTION`: add the connection to that resolver.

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

### Factories write nested models to the outer connection (breaking)

With a factory built on `using(resolver)` or `on(factory)`, the models it creates along the way (`has`, `hasAttached`, `forParent`, nested values) that had no connection of their own were written to the default one. They are now written to the factory's connection. To keep a model elsewhere, give its factory `connection(connection)`.

### `delete` and `update` refuse clauses they cannot write (breaking)

Without a limit or a join, a `delete` or `update` statement cannot carry an offset above 0, `groupBy`, `having` or a union. Diwan ignored them and changed more rows than the query matched. It now throws `diwan.database.UNSUPPORTED_WRITE_CLAUSE`, with the clause name under `clause`, and changes no row. `orderBy` alone, `offset(0)` and a query with a limit or a join work as before. This also holds for soft deletes, `increment` and `touch`.

A custom grammar that extends `QueryGrammar` and writes these clauses itself must return `true` from `writesFullSelect`. One that overrides `compileDelete` or `compileUpdate` without calling `super` does not get the check.

To skip rows with an offset, add a limit:

=== "Before"
    ```java
    query.table("orders").where("status", "draft")
            .orderBy("id").offset(100).delete();
    ```
=== "After"
    ```java
    query.table("orders").where("status", "draft")
            .orderBy("id").offset(100).limit(500).delete();
    ```

The same in Kotlin:

=== "Before"
    ```kotlin
    query.table("orders").where("status", "draft")
        .orderBy("id").offset(100).delete()
    ```
=== "After"
    ```kotlin
    query.table("orders").where("status", "draft")
        .orderBy("id").offset(100).limit(500).delete()
    ```

For `groupBy`, `having` or a union, move the clause into a `whereIn` subquery, so the write itself has plain conditions. This updates the orders of every customer with more than five:

=== "Java"
    ```java
    query.table("orders")
            .whereIn("customer_id", sub -> sub.from("orders")
                    .select("customer_id")
                    .groupBy("customer_id")
                    .havingRaw("count(*) > ?", List.of(5)))
            .update(Map.of("flagged", true));
    ```
=== "Kotlin"
    ```kotlin
    query.table("orders")
        .whereIn("customer_id") { sub ->
            sub.from("orders")
                .select("customer_id")
                .groupBy("customer_id")
                .havingRaw("count(*) > ?", listOf(5))
        }
        .update(mapOf("flagged" to true))
    ```

## 0.6.0 to 0.7.0

There is nothing to change in your code.

- `diwan-contracts` arrives through `diwan-database`, together with `diwan-collections`. Applications on the module path read both through `requires org.aristonis.diwan.database`.
- `Row` and `Model` are now `Arrayable<String, Object>`.
- `Rows`, `ModelCollection` and the lists from `pluck`, `values` and `modelKeys` gain `findFirst(Predicate)`, `findLast()`, `lastWhere(Predicate)`, `firstOrFail()`, `sole()`, `containsWhere(Predicate)`, `doesntContainWhere(Predicate)`, `isNotEmpty()` and `search(Predicate)`.
- The collection types (`Enumerable`, `EnumerableList`, `AbstractEnumerableList`) now come from the `diwan-collections` artifact, with the same package names and behaviour.

## 0.5.0 to 0.6.0

### Query results are `Rows` and `Row` (breaking)

Methods that returned rows as maps now return read-only result types.

| Where | Before | After |
|---|---|---|
| `get()` | `List<Map<String, Object>>` | `Rows` |
| `first()`, `find(id)` | `Optional<Map<String, Object>>` | `Optional<Row>` |
| `chunk`, `chunkById`, `chunkByIdDesc` callback | `Predicate<List<Map<String, Object>>>` | `Predicate<Rows>` |
| `each`, `eachById` callback | `Predicate<Map<String, Object>>` | `Predicate<Row>` |
| `chunkMap` mapper | `Function<Map<String, Object>, T>` | `Function<Row, T>` |
| `lazy`, `lazyById`, `lazyByIdDesc` | `Iterable<Map<String, Object>>` | `Enumerable<Row>` |
| `cursor()` | `QueryCursor<Map<String, Object>>` | `QueryCursor<Row>` |
| `items()` of `SimplePage`, `LengthAwarePage` and `CursorPage` | `List<Map<String, Object>>` | `Rows` |
| `Connection.select(...)` | `List<Map<String, Object>>` | `Rows` |
| `Connection.selectOne(...)` | `Optional<Map<String, Object>>` | `Optional<Row>` |
| `Connection.cursor(...)` | `QueryCursor<Map<String, Object>>` | `QueryCursor<Row>` |

Two behaviours differ:

1. Reading a column that is not in the row throws `IllegalArgumentException`. A map returned `null`.
   `row.has(column)` checks first.
2. Cursor rows are read-only. Rows that come from a cursor are not maps you can change.

Unchanged: `value`, `scalar`, `pluck`, every write method (insert, update and upsert still take maps),
factory attribute maps and model `toMap()`.

Migration steps:

1. Change the declared type to `Rows` or `Row`, or use `var`. A `Rows` is a read-only `List<Row>`, so
   iteration, `size()`, `get(i)` and `stream()` work as before.
2. Replace `row.get("id")` casts with typed getters such as `row.getLong("id")` and
   `row.getString("name")`. See [Result rows](query-builder.md#result-rows).
3. Where code needs a plain map, call `row.toMap()` for one row or `rows.toMaps()` for all of them.
4. Code that changed a returned list or map now throws `UnsupportedOperationException`. Copy it first
   with `rows.toList()` or `new LinkedHashMap<>(row.toMap())`.
5. Code that relied on `null` for a missing column checks `row.has(column)`.

### Lazy reads, cursors and `pluck` return `Enumerable` types (breaking)

- `lazy`, `lazyById` and `lazyByIdDesc` return `Enumerable` (they returned `Iterable`). Each loop or
  conversion runs the query again.
- `QueryCursor` is an `Enumerable` that is read once. Any one method is the read, and `isEmpty()` and
  `findFirst()` close it, so `if (!cursor.isEmpty()) cursor.toList()` throws.
- `pluck(column)`, `Rows.values(column)` and `modelKeys()` return `EnumerableList<Object>` (they returned
  `List<Object>`).

`ModelCollection` now refuses every change call, even one that would change nothing (for example `clear()`
on an empty result, `addAll` of an empty list, or `removeIf` that matches nothing).

Java source that only loops over or reads these values compiles unchanged. Recompile your code against
0.6.0.

Kotlin: `Rows`, `ModelCollection` and the `pluck`, `values` and `modelKeys` lists have their own `count()`,
which returns a `Long` (in Kotlin a class's own method is used before the standard one). Use `size` for an
`Int`. Kotlin's `first()` and `firstOrNull()` on these lists work as before. See [Result rows](query-builder.md#result-rows).

### Root calls inside a transaction now join it (breaking)

A root `transaction(...)` binds its thread by default. Root calls from that
thread (models, queries and relations) now run inside the transaction. This changes documented
behaviour, and no method is removed:

1. With strict transactions on, such a call no longer throws. It joins the transaction.
2. With `strict_transactions=false`, a root write inside a transaction no longer commits on its own
   session. It rolls back with the transaction.
3. After-commit listeners of such a write wait for the outermost commit.
4. Query events from such calls report the transaction's level instead of 0.
5. A root `transaction(cb, options)` called from inside a transaction on the same thread is now a
   savepoint. A lock-wait option on that call throws `IllegalStateException`. Before, the call ran
   on its own session. Values of `attempts` above 1 are ignored, so only the outermost transaction
   retries.
6. A root `session(cb)` called from inside a transaction runs on the transaction's session.
7. A root `afterCommit(...)` called from inside a transaction that binds the thread waits for the outermost commit instead
   of running at once.

To keep the old behaviour, turn binding off with `thread_bound_transactions=false` under
`database.connections.<name>`, or on the builder:

=== "Java"

    ```java
    Connection connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)
        .build();
    ```

=== "Kotlin"

    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .threadBoundTransactions(false)
        .build()
    ```

Migration steps when you keep binding on:

1. To keep an audit row outside the transaction, write it on a second connection, or in an
   `afterRollback` or `afterCommit` callback.
2. Delete `strict_transactions=false` workarounds that only existed to let models save inside a
   transaction.
3. Tests that expect the strict error build their connection with binding off.
4. Work handed to an executor inside a transaction runs outside it. Pass `tx` to that work.
5. In Kotlin, keep suspension points out of a transaction block.
6. Root calls inside a `beginTransaction()` scope still follow the old rules: strict mode refuses
   them, so pass the scope. Move such code to `transaction(cb)` if you want implicit joining.
   From 0.8.0 the refusal also covers root `afterCommit` and `afterRollback`, and transactions started
   on a `session(...)` connection; see the 0.7.0 to 0.8.0 section.

### Search overloads with a boolean flag are removed (breaking)

Source and binary break. The `boolean caseSensitive` search overloads are removed, and so is
`searchPattern(String, SearchWhere.Anchor, boolean)`. Use the `SearchOptions` overloads instead,
which take the same column and value plus a `SearchOptions` argument. Code compiled against
0.5.0 throws `NoSuchMethodError` at run time until it is recompiled.

The 27 removed members:

- `Builder`: 12 `(String, String, boolean)` overloads: `whereContains`, `orWhereContains`,
  `whereNotContains`, `orWhereNotContains`, `whereStartsWith`, `orWhereStartsWith`,
  `whereNotStartsWith`, `orWhereNotStartsWith`, `whereEndsWith`, `orWhereEndsWith`,
  `whereNotEndsWith` and `orWhereNotEndsWith`.
- `EloquentBuilder`: the same 12 overloads.
- `searchPattern(String, SearchWhere.Anchor, boolean)` on the query grammar, `SQLiteQueryGrammar`
  and `PostgresQueryGrammar`.

Migration steps:

1. Replace `true` with `SearchOptions.caseSensitive()`.
2. Replace `false` with `SearchOptions.DEFAULT`, or drop the argument, since the two-argument form
   uses the default.
3. When the flag is a variable, use `SearchOptions.DEFAULT.withCaseSensitive(flag)`.
4. Recompile all code built against 0.5.0.
5. If a custom grammar overrides `searchPattern`, move it to the `SearchOptions` form and mark it
   `@Override`.

```java
import org.aristonis.diwan.database.query.SearchOptions;

// 0.5.0
query.whereContains("email", "@example", true);
query.whereStartsWith("name", "A", false);

// 0.6.0
query.whereContains("email", "@example", SearchOptions.caseSensitive());
query.whereStartsWith("name", "A");
```

Custom grammars need the same change. Before, a grammar overrode the boolean form:

```java
// 0.5.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, boolean caseSensitive) {
    return super.searchPattern(value, anchor, caseSensitive);
}
```

After, it overrides the `SearchOptions` form:

```java
// 0.6.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, SearchOptions options) {
    return super.searchPattern(value, anchor, options);
}
```

Warning: a class that still declares `searchPattern(String, SearchWhere.Anchor, boolean)` without
`@Override` compiles against 0.6.0, but the method is never called. The builder calls the
`SearchOptions` form, so the search runs through the inherited method instead. Delete the boolean
method and declare the `SearchOptions` form with `@Override`, so the compiler checks it against the
base signature.

### A serialization failure at commit is retried (breaking)

With `attempts` above 1, a `COMMIT` that fails with SQL state `40001` (serialization failure) now
runs the whole callback again, as a failed statement does. PostgreSQL raises it at commit under
`SERIALIZABLE`, and it has already rolled the transaction back, so nothing was committed. Before,
any failed `COMMIT` was thrown at once. Other commit failures, such as a lost connection, are still
never retried. This changes documented behaviour, and no method is removed.

Migration steps:

1. Callbacks with side effects outside the database (an HTTP call, a message, a file) now repeat
   on such a retry too. Move that work to an `afterCommit` callback, or make it safe to repeat.
2. To keep the old behaviour for one transaction, run it with a single attempt: `transaction(cb)`
   or `TransactionOptions.attempts(1)`, and handle the `40001` failure yourself.

### `softDeleted` fires only when a row changed (breaking)

A model soft delete now fires `softDeleted` only when its `UPDATE` changed a row. When the row is
already gone, `deleting` and `deleted` still fire and `delete()` still returns `true`, but
`softDeleted` does not fire. Before 0.6.0 it fired in that case too. This changes documented
behaviour, and no method is removed.

Migration steps:

1. A listener that must run for a soft delete of a row that is already gone listens to `deleted`
   instead.

### A relation's own `or` is grouped (breaking)

Wheres declared on a relation (`where`, `orWhere`, `wherePivot`, `orWherePivot`) are added as one
group after the parent condition whenever they contain an `or`. A relation declared with
`.where("published", true).orWhere("pinned", true)` runs `... and ("published" = ? or "pinned" = ?)`.
Lazy reads, eager loads, `has`, `whereHas` and the `withCount` family all follow this, so their
results and counts no longer include other parents' rows. This changes documented behaviour, and no
method is removed.

Who is hit: relations declared with `orWhere` or `orWherePivot` that relied on the wide match. This
is rare and usually a bug.

Migration steps:

1. Correct code needs none.
2. To keep a wide match, put the condition on the outer query instead of in the relation.

### Model `pluck` and `value` read through casts (breaking)

On the model query builder, `pluck(column)`, `pluck(column, key)` and `value(column)` now return
values as `get()` reads them: through the accessor, else the cast, of the column's result name. See
[Plucked values read through casts](models.md#plucked-values-read-through-casts). The query builder
is unchanged: its `pluck` and `value` stay raw.

Who is hit: code that expected raw strings or numbers from a model `pluck` or `value`, for example
comparing an enum-cast column to a string.

Migration steps:

1. Compare against the cast type (the enum, for an enum-cast column).
2. For raw driver values, call `toBase().pluck(...)` or `toBase().value(...)`.

### Generated SQL aliases are renamed (breaking)

The aliases Diwan writes into SQL have new names. The related table of a self-relation existence
subquery (`has`, `whereHas`, `withCount` and the other aggregates, and the self-join of
`belongsToMany`) is now `diwan_self_N` instead of `laravel_reserved_N`, with `N` counting from 0 per
outer query. The hidden first-key column of `hasOneThrough` and `hasManyThrough` is now
`diwan_through_key` instead of `laravel_through_key`. Models never carry it as an attribute. Only raw
SQL is affected.

=== "Before"
    ```java
    categories.query().has("children")
        .whereRaw("laravel_reserved_0.active = ?", true);
    ```
=== "After"
    ```java
    categories.query().has("children")
        .whereRaw("diwan_self_0.active = ?", true);
    ```

Migration steps:

1. Search your code for `laravel_reserved_` and `laravel_through_key`.
2. Replace each with `diwan_self_` (same number) or `diwan_through_key`.
3. Update tests that compare generated SQL, a query log or a SQL assertion to the new names.

### Smaller behaviour changes

- On SQLite, a new boolean column gets a check that allows only 0 and 1. Existing boolean columns,
  including when a table is rebuilt, are left as they were. Code that stores other values in a new
  boolean column now fails.
- A lost connection with SQL state `08P01` or `08004` is no longer retried by default
  (`RetryPolicy.DEFAULT`). Set a `RetryPolicy` through `ConnectionBuilder.retryPolicy` to change this.
- On a connection with a read side, `Schema.connection()` returns the write side, so schema reads see
  writes at once. Without a read side nothing changes.
- `Connection.session(callback)` drops the session instead of handing it back when a transaction the
  library did not begin (a raw `BEGIN` sent through `statement` or `unprepared`) is still open after
  the callback returns.

## 0.3.0 to 0.4.0

Source compatible. `index()` and `unique()` now return an `IndexDefinition` where they returned
`void`, so code that ignores the result compiles unchanged. Code compiled against 0.3.0 must be
recompiled, because the method signature changed in the bytecode.

## 0.2.0 to 0.3.0

No code change is needed: 0.3.0 only adds API. One behaviour changed, in a way a test may notice:

- Every driver and query error message now ends with the Diwan error, for example
  `[DWN-CST-0001 unique violation: users_email_unique (email)]`. Nothing is replaced: the original
  text, `sqlState()`, `vendorCode()`, `kinds()` and `databaseMessage()` are unchanged. A test that
  compares the whole message fails; match the start, or read `error().code()` instead.

## 0.1.0 to 0.2.0

No code change is needed: 0.2.0 only adds API. Four behaviours changed, in ways a test may notice:

- On SQLite, `lock(LockStrength.NO_KEY_UPDATE)` and `lock(LockStrength.KEY_SHARE)` now run and
  write nothing, as the other strengths do; they no longer throw.
- A `DriverException` message keeps its old text and may add `: ` with the recognised kinds and,
  on SQLite, the result code name. Match the start of the message, not the whole of it.
- The `MigrationChecksumException` message now advises restoring the migration; repair is for
  recovery only.
- `busy_timeout`, when set, now also applies to SQLite file databases, so a busy writer waits that
  long instead of the driver's 3 seconds.
