# Errors

Every exception in Diwan Database is unchecked and carries a stable error code. Database failures arrive as `QueryException` or one of its subclasses. Every error Diwan raises itself carries a code, so one catch handles them all.

## Where they live

| Package | Holds |
|---|---|
| `org.aristonis.diwan.database.exception` | Every core exception, and the two roots `DiwanDatabaseException` and `DiwanDatabaseDriverException`. |
| `org.aristonis.diwan.database.eloquent.exception` | Every model exception. They extend `DiwanDatabaseException`. |

Two roots, both under `DiwanException` from diwan-contracts:

- `DiwanDatabaseException` is the root of package errors: a bad configuration, a failed migration, a model that was not found, a misused relation.
- `DiwanDatabaseDriverException` is the root of driver failures: `DriverException`, `QueryException`, `UniqueConstraintViolationException` and `ForeignKeyViolationException`.

Catch `DiwanException` to handle every Diwan error in one place, or one of the two roots for one group. Read `errorCode().code()`, the kind and `context()` from it. The context holds names and counts only, never row values. Every message starts with its code, for example `diwan.database.MODEL_NOT_FOUND: ...`. The codes are listed on the [Error codes](reference/error-codes.md) page.

Misuse, bad configuration, a wrong state and a missing environment are all coded errors: Diwan throws `DiwanDatabaseException` with a code, never a plain `IllegalArgumentException`, `IllegalStateException` or `UnsupportedOperationException`. Catching `DiwanException` is enough, and `errorCode()` says which case it is. A configuration value that is missing or has the wrong form is an error of diwan-contracts, not a `DiwanDatabaseException`; `DiwanException` covers it too, see [Configuration errors](#configuration-errors). Only a few JDK types remain, listed in [Native Java exceptions](#native-java-exceptions).

## QueryException

A `QueryException` means the database refused a statement. It carries:

| Method | Returns |
|---|---|
| `getConnectionName()` | The connection the statement ran on. |
| `getSql()` | The SQL text. |
| `getBindings()` | The values you passed, as a list. |
| `sqlState()` | An `Optional<String>` with the SQL state, empty when the database gave none. |
| `vendorCode()` | The database's own error code. |
| `isConcurrencyFailure()` | `true` for a deadlock, serialization failure or busy database. |
| `error()` | The `DiwanError` of the failure, read directly with no cast. |
| `getCause()` | The `DriverException` from the driver. |

### Kinds

| Type | When | What you do |
|---|---|---|
| `UniqueConstraintViolationException` | A unique or primary key was broken. | Report a duplicate to the user, or use `upsert`. |
| `ForeignKeyViolationException` | A foreign key was broken. | Insert the parent first, or delete the children. |
| `QueryException` with `isConcurrencyFailure()` | Deadlock, serialization failure or busy database. | Run the work again with `transaction(callback, attempts)`. |
| `QueryException` | Anything else the database refused: bad SQL, a missing table, a lost connection. A read outside a transaction is run once more first; see [Lost connections](connections.md#lost-connections). | Read `sqlState()` and `getCause()`. |

The subclasses extend `QueryException`, so one `catch` covers all of them. Catch the specific type first:

=== "Java"
    ```java
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (UniqueConstraintViolationException e) {
        return "That email is already registered.";
    } catch (QueryException e) {
        LOG.warning("insert failed on " + e.getConnectionName() + ", state " + e.sqlState().orElse("unknown"));
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: UniqueConstraintViolationException) {
        return "That email is already registered."
    } catch (e: QueryException) {
        LOG.warning("insert failed on ${e.connectionName}, state ${e.sqlState().orElse("unknown")}")
        throw e
    }
    ```

The driver classifies the failure. The classes are `DriverFailureKind.UNIQUE_VIOLATION`, `FOREIGN_KEY_VIOLATION`, `CHECK_VIOLATION`, `NOT_NULL_VIOLATION`, `CONCURRENCY`, `CANCELLED`, `CONNECTION_LOST`, `COMMIT_OUTCOME_UNKNOWN`, `DATA_EXCEPTION`, `READ_ONLY`, `INSUFFICIENT_RESOURCES`, `LOCK_WAIT_TIMEOUT`, `ACCESS_DENIED`, `IO_ERROR`, `CORRUPTION` and `CONNECTION_UNAVAILABLE`. A lock-wait timeout also carries `CONCURRENCY`, so it is retried like any concurrency failure. A read outside a transaction that fails with `CONNECTION_LOST` is run once more; a write is not repeated (see [Lost connections](connections.md#lost-connections)). Set a [retry policy](connections.md#retry-policy) to stop or narrow a retry. If `COMMIT` fails with a lost connection, the commit may have landed. Check the database before you retry or undo.

The `getCause()` of a `QueryException` is a `DriverException`. Its message starts with the code and then has a fixed form:

```text
diwan.database.LOCK_WAIT_TIMEOUT: Database failure (SQL state unknown, vendor code 5): concurrency, lock wait timeout, SQLITE_BUSY
```

The first part always appears. The kinds the driver recognised follow after `: `, as lower-case
words, and the SQLite result code name follows them when Diwan knows the code. With neither a
kind nor a known code, the message is the first part only. The message never holds values or
database text. The Diwan error code that ends the message, described below, holds only constraint
and column names.

## A transaction aborted by a failed statement

On PostgreSQL a failed statement aborts its transaction. Diwan then refuses the next statement, commit or savepoint release with a `DiwanDatabaseException` coded `TRANSACTION_ABORTED`, not a `QueryException`, whose message is:

```text
The transaction was aborted by a failed statement; roll back (or roll back to the savepoint) first
```

`getCause()` is the first failure. The server's own error `25P02` never reaches you. Roll back, or roll back to the savepoint, and the transaction is usable again. A `transaction` callback rolls back by itself, so this appears only when code catches a failure and continues. See [Connections and transactions](connections.md#a-failed-statement-on-postgresql).

## What messages never contain

The message of a `QueryException` reads like this:

```text
diwan.database.UNIQUE_VIOLATION: SQL: insert into users (email) values (?) (Connection: main, SQL state 23505, vendor code 0)
```

By default it holds no binding values and no database error text, because both can hold personal data. That text stays in `getCause()`.

- `showBindingsInErrors(true)` on the connection builder adds the values and the database's reason to the message. Use it in development.
- `getBindings()` carries the values either way. Do not log it where personal data must not go.
- A log line that prints the whole cause chain shows the database's text whatever the setting. Send `getMessage()` to shared logs.
- Line breaks and control characters in the SQL are escaped, long SQL is cut after 1000 characters, and a `byte[]` shows as `<n bytes>`.
- Passwords never appear. `ConnectionConfig` prints `***`, and `DatabaseConfigException` names the key but never the value.
- Events carry raw values. Call `redacted()` on a `QueryExecuted` or `QueryFailed` before you log it. On a `QueryFailed` it masks the exception too; the SQL text and constraint, table and column names are not masked (see [Events and the query log](connections.md#events-and-the-query-log)).
- A serialized `QueryException` leaves out hidden bindings.

## Sanitized driver causes

The text of a driver's exception can echo the values it was given, and a log line that prints the
cause chain shows that text. `sanitizeDriverCause(true)` on the connection builder replaces each
driver exception with a safe copy before it reaches you. The copy is used in the cause chain, in the
suppressed failures, and in what `onCleanupFailure` receives. It keeps the driver's class name as its
message, the SQL state, the vendor code and the stack trace. It drops the driver's own text and its
suppressed exceptions.

Causes below a driver exception are reduced the same way, not only the JDBC and Android driver exceptions. Each keeps its class name, SQL state and code, and drops its text.

`databaseMessage()` on the `DriverException` still returns the database text on purpose, because
reading it is a deliberate call. The option is off by default, which keeps the
driver's exception as the cause.

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("main")
            .dataSource(dataSource)
            .sanitizeDriverCause(true)
            .build();
    ```
=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("main")
        .dataSource(dataSource)
        .sanitizeDriverCause(true)
        .build()
    ```

## Diwan error codes

`DriverException.error()` gives the unified error of a failure: a stable code, the constraint or
index name, and the columns involved. `QueryException` has the same `error()`, so no cast of the cause is needed:

=== "Java"
    ```java
    try {
        db.insert("insert into users (email) values (?)", email);
    } catch (QueryException e) {
        DiwanError error = e.error();
        switch (error.code()) {
            case "DWN-CST-0001":
                return "That email is already registered.";
            case "DWN-TXN-0001", "DWN-TXN-0002":
                return "Please try again.";
            default:
                throw e;
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (email) values (?)", email)
    } catch (e: QueryException) {
        val error = e.error()
        return when (error.code()) {
            "DWN-CST-0001" -> "That email is already registered."
            "DWN-TXN-0001", "DWN-TXN-0002" -> "Please try again."
            else -> throw e
        }
    }
    ```

Each `DWN-` code maps to a Diwan code: `DWN-CST-0001` is `diwan.database.UNIQUE_VIOLATION`, `DWN-TXN-0001` is `diwan.database.CONCURRENCY_FAILURE`, and so on. The driver codes are the constants of `DiwanDatabaseDriverErrorCode`; the package codes are the constants of `DiwanDatabaseErrorCode` and of the module enums `EloquentErrorCode`, `TestingErrorCode`, `AndroidErrorCode`, `SqliteErrorCode` and `PostgresErrorCode`, which hold the codes only that module can raise. `e.errorCode().code()` returns the Diwan code, and `e.error().code()` returns the `DWN-` code. A failure Diwan cannot map reports `diwan.core.UNKNOWN` and `DWN-UNK-0000`, with the cause's class name in the context under `causeType`. The full table of codes, with the `DWN-` code of each, is on the [Error codes](reference/error-codes.md) page.

A data failure, `DWN-DAT-0001`, can also name why the database refused the value. `dataReason()` on `DriverException` and `QueryException` returns an `Optional<DataReason>`: `VALUE_TOO_LONG`, `NUMERIC_OVERFLOW`, `DIVISION_BY_ZERO`, `INVALID_VALUE` or `OTHER`. It is empty when the driver gives no reason. PostgreSQL gives every reason. SQLite gives only `VALUE_TOO_LONG` and `INVALID_VALUE`, and most SQLite data errors, such as a division by zero, do not reach Diwan as a data failure at all, so `dataReason()` is empty for them.

=== "Java"
    ```java
    try {
        db.insert("insert into users (nickname) values (?)", nickname);
    } catch (QueryException e) {
        if ("DWN-DAT-0001".equals(e.error().code())) {
            DataReason reason = e.dataReason().orElse(DataReason.OTHER);
            if (reason == DataReason.VALUE_TOO_LONG) {
                return "That nickname is too long.";
            }
        }
        throw e;
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        db.insert("insert into users (nickname) values (?)", nickname)
    } catch (e: QueryException) {
        if (e.error().code() == "DWN-DAT-0001"
                && e.dataReason().orElse(DataReason.OTHER) == DataReason.VALUE_TOO_LONG) {
            return "That nickname is too long."
        }
        throw e
    }
    ```

A failure can have more than one kind. Its code is the first of these whose kind it has: unique, foreign key, check, not null, commit outcome unknown, lock wait timeout, concurrency, connection lost, cancelled, corruption, I/O error, connection unavailable, insufficient resources, read-only, access denied, data exception. For example, a failure with both
`CONCURRENCY` and `CONNECTION_LOST` reports `DWN-TXN-0001`.

Codes are public API. A shipped code (its name, kind and context keys) changes or is removed only
on purpose, as a BREAKING change: a minor version bump while the version is 0.x, a major bump from
1.0. A removed code is never reused with another meaning. A
new failure gets a new code, and a new driver only maps its own errors to the existing codes. New Diwan codes are added at the end of the list. Write
code against `code()`, not against the message text or the vendor code.

`key()` is the name of the constraint or index, and `columns()` lists the columns involved. Both
are empty when the driver cannot give them. They hold schema names, never row values. Each driver
gives:

| Failure | PostgreSQL | SQLite |
|---|---|---|
| Unique | key: the constraint name. Columns: none, since the server does not name them for this error. | Key: none. Columns: the columns of the index. |
| Foreign key | Key: the constraint name. Columns: none. | Nothing. |
| Check | Key: the constraint name. Columns: none. | Key: the constraint name. On older SQLite, such as the one in Android 9, an unnamed check reports its expression text as the key. Name your checks. |
| Not null | Key: none. Columns: the column. | Columns: the column. |
| Table (`table()`) | The table the server names. For a foreign key, the child table that holds the key, even when you deleted the parent. | The table of a unique or not null failure, read from the message. Empty for a foreign key and a check, and when the columns come from two tables. |

PostgreSQL gives these values from the server's structured error fields, not from the message
text, so they do not depend on the server's language.

`table()` is empty when the driver cannot name a table. A serialized `DiwanError` written by an older
version reads `table()` as empty.

The message of a `DriverException` and of a `QueryException` starts with the Diwan code and ends with the `DWN-` code, the words of its
kind, and then the key and columns when they are known:

```text
... [DWN-CST-0001 unique violation: users_email_unique (email)]
```

The form is `[<code> <kind words>[: <key>][ (<columns>)]]`. Without a key the colon part is left
out, and without columns the parentheses are left out. A failure Diwan does not recognise ends with
`[DWN-UNK-0000]`. The accessors `sqlState()`, `vendorCode()`, `kinds()` and `databaseMessage()` are
unchanged.

## Exceptions by area

### Connection and manager

| Exception | Meaning |
|---|---|
| `DiwanDatabaseException` (strict transactions) | The root connection was used from inside a transaction of it that the thread is not bound to (`ROOT_CONNECTION_IN_TRANSACTION`): one started on a `session(...)` connection, a `beginTransaction()` scope, or any transaction with `threadBoundTransactions(false)`. A root `transaction(...)` binds its thread by default, so its root calls join it. Use `tx`, or build with `strictTransactions(false)`. |
| `DiwanDatabaseException` (callback on a session) | `afterCommit` or `afterRollback` was called on a `session(...)` connection while its own transaction runs (`CALLBACK_ON_WRONG_CONNECTION`). Register it on `tx`. |
| `MultipleColumnsSelectedException` | `scalar` read a row with several columns. |
| `ListenerFailedException` | A listener threw after the statement succeeded. The statement is not undone. The cause is the first listener failure. |
| `DatabaseConfigException` | A configuration breaks a rule of Diwan. Code `INVALID_CONFIG`. See [Configuration errors](#configuration-errors). |
| `DiwanContractsConfigException` (`org.aristonis.diwan.contracts.config`) | A configuration value is missing or has the wrong form. It is not a `DiwanDatabaseException`. See [Configuration errors](#configuration-errors). |
| `DiwanDatabaseException` | An unknown connection name (`UNKNOWN_CONNECTION`), a driver with no connector (`NO_CONNECTOR_REGISTERED`), `attempts` below 1 (`INVALID_ATTEMPTS`), a closed manager (`MANAGER_CLOSED`), or a listener that asked for the connection being built (`CONNECTION_REQUESTED_WHILE_BUILDING`). |

### Configuration errors

The errors of a configuration come at two moments:

- `DatabaseConfig.from(file, env)` checks the file. Its key must be `database`, and `database.default` must be set and name a connection. The map may hold only allowed keys and value types.
- A value inside a connection is checked when it is read, as the connector opens the connection. A setting the connector does not read is not checked. So a bad `DB_PORT` never stops an application that uses only SQLite, and `manager.connection(name)` can throw.

| Problem | Error |
|---|---|
| A required key is missing or `null`: `database.default`, or the `driver` of a connection. A connection that is a plain value has no `driver`. | `diwan.contracts.CONFIG_KEY_MISSING` |
| A value has the wrong form, such as a port `abc`, `lock_wait=5s` or `foreign_keys=0`. Also a list or group that is not empty where a setting takes one value. | `diwan.contracts.CONFIG_VALUE_INVALID` |
| A rule of Diwan is broken: a number out of range, a blank driver, an unknown default connection, an unknown key under `read`, an `open_mode` on a SQLite read side, a `read` side that is a value and not a group, a time zone that names no zone, an empty url, a SQLite url that does not start with `jdbc:sqlite:`, `busy_timeout` and `lock_wait` that differ, no database path, no host, or a config file with another key. | `DatabaseConfigException`, code `INVALID_CONFIG` |

The contracts errors are `DiwanContractsConfigException` subclasses. They are not `DiwanDatabaseException`, so catch them next to `DatabaseConfigException`, or catch `DiwanException`. A map key that holds a dot, or a value of a type a config may not hold, also fails in `from` with a contracts error, such as `diwan.contracts.CONFIG_KEY_MALFORMED`.

Each of these errors names the full key, for example `database.connections.pgsql.port`. A contracts error holds it in `context()` under `key`, and `DatabaseConfigException.key()` returns it. No message shows a value, except that it may name a connection or a driver.

### Schema and migrations

| Exception | Meaning |
|---|---|
| `MigrationFailedException` | A migration failed. The cause is the real failure. `phase()` says whether the migration or only its record failed. Earlier migrations stay applied. |
| `MigrationChecksumException` | A migration that already ran was edited. Nothing ran. Restore it and change the schema with a new migration. `repairChecksums` is recovery only. |
| `MissingMigrationsException` | A rollback or reset would reach records whose migrations the migrator does not have. Deploy the newer code, or build with `allowMissingOnRollback()`. |
| `ForeignKeysOffRequiredException` | A SQLite table rebuild needs foreign keys off. The migrator handles it. Elsewhere, use `Schema.withoutForeignKeyConstraints`. |
| `ForeignKeyCheckException` | Rows broke a foreign key after a table rebuild. The change is undone. The message names tables and counts, never row values. |

### Models

| Exception | Meaning |
|---|---|
| `ModelNotFoundException` | `findOrFail` and similar found no row. Message: `diwan.database.MODEL_NOT_FOUND: No query results for model [app.User] (2 ids).` The ids are not in the message; read them with `getIds()`. |
| `MultipleRecordsFoundException` | `sole()` matched more than one row. |
| `MassAssignmentException` | `fill` named a key the model does not allow. |
| `RelationNotFoundException` | A relation name the class does not have. The message lists known names. |
| `LazyLoadingViolationException` | A relation was lazy loaded while `preventLazyLoading(true)` is set. |
| `ClassMorphViolationException` | A polymorphic relation met a class with no alias, or a stored type string that names no alias, a missing class or a class that is not a `Model`, while the morph map is required. Add it to the map. |
| `UnregisteredModelException` | A relation names a model class with no `ModelQuery.of(...)` entry. |
| `InvalidCastException`, `InvalidRelationException`, `JsonException` | A cast or a relation definition failed, or JSON text could not be read. |

The messages of the model exceptions name the class and the relation, never an attribute value.

## JSON write errors

Writing JSON fails with the errors of diwan-contracts, not with a Diwan Database exception. They extend `DiwanException`, so catch that, or `DiwanContractsJsonEncodingException` (`org.aristonis.diwan.contracts.support`) for JSON writes only. A `catch` of `DiwanDatabaseException` does not see them.

| Code | When |
|---|---|
| `diwan.contracts.JSON_UNSUPPORTED_TYPE` | A value of a type that has no JSON form, such as a `byte[]`. |
| `diwan.contracts.JSON_NOT_FINITE` | A `NaN` or infinite number. |
| `diwan.contracts.JSON_KEY_NOT_STRING` | A map key that is `null` or not a `String`. |
| `diwan.contracts.JSON_TOO_DEEP` | Nesting past 512 levels, which is also how a map or list that holds itself fails. |
| `diwan.contracts.JSON_INVALID_TEXT` | A string or key with a lone surrogate. |

- `toJson()` and `toPrettyJson()` throw them as they are. The message does not name the model.
- A failed cast write throws `InvalidCastException` with `diwan.database.CAST_FAILED`, `key` and `cast`. The contracts error is its cause.
- `toMap()` and `toJson()` of a model throw `JSON_TOO_DEEP` for a map or list that holds itself.
- `JsonException` is only for reading JSON text.

## Native Java exceptions

A few failures keep their standard Java type, because a Java interface or the Java language defines them: `NullPointerException` for a `null` argument, `UnsupportedOperationException` on read-only results, `NoSuchElementException` and `IndexOutOfBoundsException` from iterators and lists, `SQLException` from the data sources, and `AssertionError` from the test assertions. They carry no Diwan code. The full list is in the [Error codes](reference/error-codes.md#native-java-exceptions) reference.

## Suppressed exceptions

Diwan never swallows a failure. When a second failure happens while handling the first, such as a rollback that fails or a listener that throws, it is added to the first with `addSuppressed`. Print the full stack trace or read `getSuppressed()` to see it.
