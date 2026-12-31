# Error codes

This page lists every code Diwan Database ships. A shipped code changes or is removed only on purpose, as a BREAKING change; a removed code is never reused. The
codes are listed in the order they were added. For how to catch and read them, see
[Errors](../errors.md).

Catch `DiwanException` for every Diwan error, then read `errorCode().code()`, the kind and
`context()`. The DWN column gives the `DWN-` code that matches a driver code in `error().code()`;
it is `—` for a package code.

## Diwan errors

Every error Diwan Database raises itself carries one of these codes or one of the driver codes below. A package error is thrown as
`DiwanDatabaseException` or one of its subclasses; a driver failure is thrown as `QueryException` or
`DriverException`, both `DiwanDatabaseDriverException`.

The package codes are split by who can raise them. `DiwanDatabaseErrorCode` holds the 143 codes any database or module can raise. The 20 migration and seeding codes are constants of `MigrationErrorCode` (`org.aristonis.diwan.database.migrations`, in the core artifact). A code that only one module can raise is a constant of that module's public enum: `EloquentErrorCode` (Eloquent, 86 codes), `TestingErrorCode` (testing, 21), `AndroidErrorCode` (Android, 3), `SqliteErrorCode` (SQLite, 4) and `PostgresErrorCode` (PostgreSQL, 1). The code strings are all `diwan.database.<NAME>`, whichever enum holds the constant.

Missing or malformed configuration values are the contracts codes `diwan.contracts.CONFIG_KEY_MISSING`, `diwan.contracts.CONFIG_VALUE_INVALID` and `diwan.contracts.CONFIG_KEY_MALFORMED` (see the diwan-contracts error codes, and [Configuration errors](../errors.md#configuration-errors)).

JSON write errors are the contracts codes `diwan.contracts.JSON_UNSUPPORTED_TYPE`, `JSON_NOT_FINITE`, `JSON_KEY_NOT_STRING`, `JSON_TOO_DEEP` and `JSON_INVALID_TEXT`, see [JSON write errors](../errors.md#json-write-errors).

| Code | Kind | Context keys | DWN | Meaning | What to do |
|---|---|---|---|---|---|
| `diwan.database.INVALID_CONFIG` | `CONFIG` | none | — | Thrown as `DatabaseConfigException`. A configuration breaks a rule: a number out of range, a blank driver, an unknown default connection, an empty or unsupported url, settings that disagree, or a required setting of a driver is not there. `key()` returns the full key when the problem has one. The message never shows a value, except a connection or driver name. | Fix the configuration named in the message. |
| `diwan.database.MULTIPLE_COLUMNS_SELECTED` | `USAGE` | none | — | Thrown as `MultipleColumnsSelectedException`. `scalar` read a row with several columns. | Select one column. |
| `diwan.database.LISTENER_FAILED` | `USAGE` | `causeType` | — | Thrown as `ListenerFailedException`. A listener threw after the statement succeeded. `causeType` holds the class name of the listener failure. The statement is not undone. | Fix the listener. |
| `diwan.database.MIGRATION_FAILED` | `ENVIRONMENT` | `migration`, `direction`, `phase` | — | Thrown as `MigrationFailedException`. A migration failed. `phase` says whether the migration or only its record failed. Earlier migrations stay applied. | Read the cause, fix the migration and run it again. |
| `diwan.database.FOREIGN_KEY_CHECK_FAILED` | `DATA` | `table`, `referencedTable`, `rowCount` | — | Thrown as `ForeignKeyCheckException`. Rows broke a foreign key after a table rebuild. The change is undone. The message names tables and counts, never row values. | Fix the rows that point at a missing parent, then run the migration again. |
| `diwan.database.FOREIGN_KEYS_OFF_REQUIRED` | `USAGE` | `table` | — | Thrown as `ForeignKeysOffRequiredException`. A SQLite table rebuild needs foreign keys switched off. | Let the migrator handle it, or use `Schema.withoutForeignKeyConstraints`. |
| `diwan.database.MIGRATION_CHECKSUM_MISMATCH` | `USAGE` | `count` | — | Thrown as `MigrationChecksumException`. A migration that already ran was edited. Nothing ran. `count` is the number of changed migrations. | Restore the file and change the schema with a new migration. `repairChecksums` is recovery only. |
| `diwan.database.MIGRATIONS_MISSING` | `CONFIG` | `count` | — | Thrown as `MissingMigrationsException`. A rollback or reset would reach records whose migrations the migrator does not have. `count` is the number of missing migrations. | Deploy the newer code, or build with `allowMissingOnRollback()`. |
| `diwan.database.MODEL_NOT_FOUND` | `DATA` | `model`, `count` | — | Thrown as `ModelNotFoundException`. `findOrFail` and similar found no row. `count` is the number of ids asked for; read them with `getIds()`. | Treat it as a normal missing record. |
| `diwan.database.MULTIPLE_RECORDS_FOUND` | `DATA` | `count` | — | Thrown as `MultipleRecordsFoundException`. `sole()` matched more than one row. | Narrow the query. |
| `diwan.database.RELATION_NOT_FOUND` | `USAGE` | `model`, `relation` | — | Thrown as `RelationNotFoundException`. A relation name the class does not have. The message lists known names. | Use a relation the model defines. |
| `diwan.database.INVALID_RELATION` | `USAGE` | `model` | — | Thrown as `InvalidRelationException`. A relation is defined in a way that cannot work. | Fix the relation definition. |
| `diwan.database.MODEL_NOT_REGISTERED` | `USAGE` | `model` | — | Thrown as `UnregisteredModelException`. A relation names a model class with no `ModelQuery.of(...)` entry. | Register the model. |
| `diwan.database.LAZY_LOADING_VIOLATION` | `USAGE` | `model`, `relation` | — | Thrown as `LazyLoadingViolationException`. A relation was lazy loaded while `preventLazyLoading(true)` is set. | Load the relation up front. |
| `diwan.database.MASS_ASSIGNMENT` | `USAGE` | `model`, `attributes` | — | Thrown as `MassAssignmentException`. `fill` named keys the model does not allow. `attributes` holds the key names, never their values. At most ten names are listed, each cut to 64 characters, then "and N more". | Allow the keys on the model, or stop passing them. |
| `diwan.database.MORPH_NOT_MAPPED` | `CONFIG` | `model` | — | Thrown as `ClassMorphViolationException`. A polymorphic relation met a class with no alias, or a stored type that names no alias, while the morph map is required. | Add the class to the morph map. |
| `diwan.database.JSON_DECODE_FAILED` | `DATA` | none | — | Thrown as `JsonException`, which is only for reading. A JSON text could not be read, including a number literal longer than 10,000 characters. | Treat the stored or received text as bad data. |
| `diwan.database.CAST_FAILED` | `USAGE` | `key`, `cast` | — | Thrown as `InvalidCastException`. A cast could not be applied because of the caller's input. `key` and `cast` name the attribute and the cast. When a JSON cast cannot write the value, the cause is the contracts JSON error. | Change the value you set. |
| `diwan.database.CAST_DATA_UNREADABLE` | `DATA` | `key`, `cast` | — | Thrown as `InvalidCastException`. Stored data could not be read by its cast. | Fix the stored value. |
| `diwan.database.UNEXPECTED_DRIVER_RESULT` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. The driver returned a result Diwan cannot use (wrong shape or type). | Report it; check the driver and database version. |
| `diwan.database.INVALID_COLUMN_LIST` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A column list is empty, has a blank or null name, or repeats a name. | Fix the list. |
| `diwan.database.INVALID_DECIMAL_SCALE` | `USAGE` | `scale` | — | Thrown as `DiwanDatabaseException`. A decimal scale is negative. | Pass 0 or more. |
| `diwan.database.INVALID_WHERE_OPERATOR` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An operator is unknown or not supported by the database, or is not valid for the value, row-value or existence form. | Use a valid operator. |
| `diwan.database.WHERE_VALUE_NOT_SCALAR` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A list or subquery was given where one value is needed. | Use whereIn or the subquery method. |
| `diwan.database.INVALID_DATE_PART` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A day or month value is not a whole number. | Pass an integer. |
| `diwan.database.INVALID_BETWEEN_VALUES` | `USAGE` | `count` | — | Thrown as `DiwanDatabaseException`. A between clause did not get exactly two values. | Pass two values. |
| `diwan.database.INVALID_CHUNK_SIZE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A chunk size is below 1. | Pass 1 or more. |
| `diwan.database.ORDER_BY_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The operation needs an order by. | Add an orderBy. |
| `diwan.database.KEY_COLUMN_MISSING` | `USAGE` | `column` | — | Thrown as `DiwanDatabaseException`. The key column is missing in a chunk or keyset page result. | Select the key column. |
| `diwan.database.UNSUPPORTED_CURSOR_VALUE` | `USAGE` | `type` | — | Thrown as `DiwanDatabaseException`. A cursor cannot hold a value of this type. | Order by a column of a supported type. |
| `diwan.database.INVALID_CURSOR_TOKEN` | `DATA` | none | — | Thrown as `DiwanDatabaseException`. A cursor token text cannot be decoded. | Reject the token; ask the client for a new page. |
| `diwan.database.UTF8_UNAVAILABLE` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The JVM lacks UTF-8. | Fix the runtime. |
| `diwan.database.ROW_LOCK_IN_UNION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A union or union part carries a row lock. | Remove the lock. |
| `diwan.database.INVALID_WHERE_GROUP_INDEX` | `USAGE` | `count` | — | Thrown as `DiwanDatabaseException`. The where-group index is outside the where list. | Use an index in range. |
| `diwan.database.WRITE_TABLE_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A write was started on a query with no table name. | Call table(...) first. |
| `diwan.database.UNSUPPORTED_COLUMN_TYPE` | `USAGE` | `type` | — | Thrown as `DiwanDatabaseException`. A column is neither a String nor an Expression. | Pass a String or Expression. |
| `diwan.database.CURSOR_ORDER_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Cursor pagination needs an order by a column. | Add an order. |
| `diwan.database.CURSOR_ORDER_MISMATCH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The cursor was made for other order columns. | Use a cursor from the same query. |
| `diwan.database.EMPTY_CURSOR` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A cursor was built with no parameter. | Give a parameter. |
| `diwan.database.CURSOR_PARAMETER_NOT_FOUND` | `USAGE` | `parameter` | — | Thrown as `DiwanDatabaseException`. The cursor has no parameter of that name. | Ask for a parameter it holds. |
| `diwan.database.TABLE_PREFIX_MISMATCH` | `CONFIG` | none | — | Thrown as `DiwanDatabaseException`. Grammar and connection use different table prefixes. | Align them. |
| `diwan.database.INVALID_TABLE_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A table name is null or blank. | Pass a name. |
| `diwan.database.DRIVER_MISMATCH` | `CONFIG` | `expected`, `actual` | — | Thrown as `DiwanDatabaseException`. The connection's database differs from the one the grammar/schema writes SQL for. | Use a matching connection and grammar. |
| `diwan.database.AGGREGATE_NOT_COMPILED` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. The grammar compiled no aggregate for an aggregate query. | Report it. |
| `diwan.database.INSERT_NOT_COMPILED` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A one-row insert did not compile. | Report it. |
| `diwan.database.UNKNOWN_CLAUSE_TYPE` | `INTERNAL` | `type` | — | Thrown as `DiwanDatabaseException`. The grammar met a having, order or where type it has no case for. | Report it. |
| `diwan.database.INVALID_INSERT_ROWS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Insert rows are inconsistent (empty row mixed in, different columns). | Give rows with the same columns. |
| `diwan.database.EMPTY_UPDATE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An update has no column. | Give a column. |
| `diwan.database.NUL_IN_STRING` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Text with a NUL cannot be written as a SQL literal. | Remove the NUL or bind it. |
| `diwan.database.EMPTY_RAW_SQL` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A raw expression or raw subquery has no SQL. | Give SQL. |
| `diwan.database.INVALID_PAGE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The page or rows per page is below 1. | Pass 1 or more. |
| `diwan.database.INVALID_ORDER_DIRECTION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Order direction is not asc or desc. | Use asc or desc. |
| `diwan.database.INVALID_ALIAS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An alias is not of the form "name as alias". | Fix the alias. |
| `diwan.database.INVALID_INCREMENT_AMOUNT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An increment amount is not a finite standard number. | Pass a finite Number. |
| `diwan.database.NOT_AN_INTEGER` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A where value must be an integer and is not. | Pass an integer. |
| `diwan.database.ROW_VALUE_COUNT_MISMATCH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Row-value columns and values differ in count. | Match them. |
| `diwan.database.INVALID_UPSERT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An upsert has no unique column or a row with no column. | Give them. |
| `diwan.database.SEARCH_VALUE_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The search value is null. | Pass a value. |
| `diwan.database.INVALID_SCHEMA_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A table, column, index, collation, check or database name is blank or has illegal characters. | Pass a valid name. |
| `diwan.database.INVALID_COLUMN_DEFINITION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A column has a bad type argument or an invalid modifier mix. | Fix the declaration. |
| `diwan.database.INVALID_INDEX_DEFINITION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An index has a bad name, columns, expression or condition. | Fix the declaration. |
| `diwan.database.INVALID_FOREIGN_KEY_DEFINITION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A foreign key is declared incompletely or inconsistently. | Fix the declaration. |
| `diwan.database.INVALID_CHECK_DEFINITION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A check constraint has a bad rule or values. | Fix the declaration. |
| `diwan.database.INVALID_BLUEPRINT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A blueprint is invalid as a whole (no column, duplicate column, create-only or alter-only call misused). | Fix the blueprint. |
| `diwan.database.DEFINITION_FROZEN` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A column, index, foreign key or blueprint was changed after it was used. | Finish the declaration first. |
| `diwan.database.COLUMN_IN_USE` | `USAGE` | `column` | — | Thrown as `DiwanDatabaseException`. A column cannot be dropped or changed because a key, index or foreign key uses it. | Drop the user first. |
| `diwan.database.FOREIGN_KEYS_TOGGLE_IN_TRANSACTION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Foreign key enforcement was switched off inside a transaction. | Switch it outside the transaction. |
| `diwan.database.INTERNAL_SCHEMA_COMMAND` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A schema command reached the grammar malformed. | Report it. |
| `diwan.database.MISSING_DIGEST_ALGORITHM` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The runtime has no SHA-256. | Use a standard JRE. |
| `diwan.database.CHECKSUMS_UNSUPPORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The repository keeps no checksums. | Use a repository that does. |
| `diwan.database.INVALID_LOCK_WAIT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A lock wait is out of range. | Pass a valid wait. |
| `diwan.database.MIGRATION_LOCK_ALREADY_HELD` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. This lock object is already held. | Release before acquiring again. |
| `diwan.database.MIGRATION_LOCK_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The lock file could not be taken. | Check location and permissions. |
| `diwan.database.MIGRATION_LOCK_INTERRUPTED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The wait for the lock was interrupted (interrupt flag stays set). | Retry. |
| `diwan.database.MIGRATION_LOCK_RELEASE_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The lock file could not be released. | Check the lock file. |
| `diwan.database.MIGRATION_LOCK_TIMEOUT` | `TRANSIENT` | `waitMillis` | — | Thrown as `DiwanDatabaseException`. Another process held the lock past the wait. | Retry later. |
| `diwan.database.MIGRATION_LOCK_LOST` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The session no longer held the advisory lock at release (session ended or pool recycled it). | Check pool and session settings. |
| `diwan.database.MIGRATION_LOCK_POOL_HINT` | `CONFIG` | none | — | Thrown as `DiwanDatabaseException`. Hint attached as suppressed: a pool may drop the lock session. | Adjust the pool. |
| `diwan.database.FRESH_REFUSED_WITH_GROUP` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. fresh() was called on a grouped migrator. | Use an ungrouped migrator. |
| `diwan.database.INVALID_STEPS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Rollback steps are below 1. | Pass 1 or more. |
| `diwan.database.MIGRATION_IN_TRANSACTION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Migrations were started inside an open transaction. | Close it first. |
| `diwan.database.DUPLICATE_CONNECTION_NAME` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. A connection was added twice to the migrator. | Add it once. |
| `diwan.database.DUPLICATE_MIGRATION_NAME` | `USAGE` | `migration` | — | Thrown as `DiwanDatabaseException`. Two migrations share a name. | Rename one. |
| `diwan.database.UNKNOWN_MIGRATION_CONNECTION` | `USAGE` | `migration`, `connection` | — | Thrown as `DiwanDatabaseException`. A migration names a connection the migrator lacks. | Add the connection. |
| `diwan.database.INVALID_BATCH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A batch number is below 1. | Pass 1 or more. |
| `diwan.database.MIGRATION_ALREADY_RECORDED` | `DATA` | `migration` | — | Thrown as `DiwanDatabaseException`. The name is already recorded in another group. | Make names unique across groups. |
| `diwan.database.MIGRATIONS_TABLE_OUTDATED` | `CONFIG` | `table`, `column` | — | Thrown as `DiwanDatabaseException`. The migrations table lacks a needed column. | Add the column. |
| `diwan.database.MIGRATIONS_TABLE_UNREADABLE` | `DATA` | `table` | — | Thrown as `DiwanDatabaseException`. The migrations table holds an empty migration name. | Repair the table. |
| `diwan.database.INVALID_MIGRATION_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A migration name is blank, too long or has control characters. | Fix the name. |
| `diwan.database.INVALID_MIGRATIONS_TABLE_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The migrations table name breaks the pattern. | Fix the name. |
| `diwan.database.INVALID_MIGRATION_GROUP_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The group name breaks the pattern. | Fix the name. |
| `diwan.database.INVALID_MIGRATION_CHECKSUM` | `USAGE` | `migration` | — | Thrown as `DiwanDatabaseException`. A migration declared a bad checksum. | Fix the declaration. |
| `diwan.database.UNSUPPORTED_BY_DRIVER` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The driver, grammar or connection cannot do the requested operation (cursor, lock wait, isolation/read-only, JSON path, upsert, truncate cascade, change(), ...). | Drop the feature or use a driver that has it. |
| `diwan.database.UNSUPPORTED_SERVER_VERSION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The server version is too old (or unreadable) for the requested feature. | Upgrade the server or avoid the feature. |
| `diwan.database.JOINED_TRANSACTION_UNSUPPORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Joined transactions exist only on the root connection. | Call it on the root connection. |
| `diwan.database.UNSUPPORTED_IN_PRETEND_MODE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A cursor was asked for in pretend mode. | Avoid cursors while pretending. |
| `diwan.database.TRANSACTION_API_NOT_AVAILABLE_IN_SESSION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. beginTransaction was called on a session connection. | Use transaction(callback). |
| `diwan.database.TRANSACTION_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The call needs an open transaction (row lock, lock wait, savepoint, end). | Open one first. |
| `diwan.database.CURSOR_ALREADY_ITERATED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A one-pass cursor was iterated twice. | Open a new cursor. |
| `diwan.database.CURSOR_CLOSED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A cursor was used after close. | Do not use it after close. |
| `diwan.database.CURSOR_ALREADY_OPEN` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A second statement ran while a cursor is open. | Close the cursor first. |
| `diwan.database.CURSOR_WRONG_THREAD` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An Android cursor was used off its owner thread. | Use it on the opening thread. |
| `diwan.database.CALLBACK_CONNECTION_ENDED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A connection, scope, session or recorder was used after its callback ended. | Do not keep the handle past the callback. |
| `diwan.database.NULL_BINDINGS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The bindings list or array is null. | Pass a list. |
| `diwan.database.UNSUPPORTED_BINDING_TYPE` | `USAGE` | `bindingType` | — | Thrown as `DiwanDatabaseException`. A binding value has a type the driver cannot bind. | Convert the value. |
| `diwan.database.TRANSACTION_SETTINGS_NOT_OUTERMOST` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Lock wait, isolation or read-only was set on a nested transaction. | Set it on the outermost. |
| `diwan.database.EXTERNAL_TRANSACTION_SETTINGS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Settings changed in a transaction Diwan did not begin. | Begin through Diwan. |
| `diwan.database.COLUMN_NOT_IN_ROW` | `USAGE` | `column` | — | Thrown as `DiwanDatabaseException`. The asked column is absent from the row. | Fix the name. |
| `diwan.database.ROW_VALUE_TYPE_MISMATCH` | `USAGE` | `column`, `actualType`, `expectedType` | — | Thrown as `DiwanDatabaseException`. A row value is not the asked type. | Ask the right type. |
| `diwan.database.CONCURRENCY_CAUSE_MISSING` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A concurrency failure had no driver cause. | Report it. |
| `diwan.database.TRANSACTION_ABORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A statement ran after a failed statement aborted the transaction. | Roll back first. |
| `diwan.database.TRANSACTION_ROLLBACK_ONLY` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The transaction can only roll back. | Let the failure reach the outermost. |
| `diwan.database.AFTER_COMMIT_IN_EXTERNAL_TRANSACTION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. afterCommit was used in an externally owned transaction. | Begin through Diwan. |
| `diwan.database.INNER_SCOPE_STILL_OPEN` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A scope was begun while an inner one is open. | End the inner one first. |
| `diwan.database.ROOT_CONNECTION_IN_TRANSACTION` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. The root connection was used inside a transaction of it that the thread is not bound to, in [strict mode](../connections.md#strict-transactions). | Use the callback connection, or the scope. |
| `diwan.database.TRANSACTION_ALREADY_BOUND` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. The thread already has a bound transaction. | End it first. |
| `diwan.database.EXTERNAL_TRANSACTION_ACTIVE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The session is inside a transaction Diwan does not own. | End it. |
| `diwan.database.EXTERNAL_TRANSACTION_NOT_ENDED` | `USAGE` | `attempts` | — | Thrown as `DiwanDatabaseException`. Raw SQL left a transaction that would not end within the bound. | Fix the raw SQL. |
| `diwan.database.TRANSACTION_WRONG_THREAD` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A transaction was ended off its owner thread. | Use the owner thread. |
| `diwan.database.SESSION_CLOSED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A session was used after close. | Open a new one. |
| `diwan.database.INVALID_SAVEPOINT_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A savepoint name fails the format. | Pick a valid name. |
| `diwan.database.SAVEPOINT_ALREADY_EXISTS` | `USAGE` | `savepoint` | — | Thrown as `DiwanDatabaseException`. A savepoint name is already used. | Use another name. |
| `diwan.database.SAVEPOINT_NOT_FOUND` | `USAGE` | `savepoint` | — | Thrown as `DiwanDatabaseException`. No savepoint of that name. | Use an existing name. |
| `diwan.database.UNHANDLED_ISOLATION_LEVEL` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. An isolation level has no mapping. | Report it. |
| `diwan.database.UNEXPECTED_CHECKED_FAILURE` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A checked throwable reached the end of a transaction. | Report it. |
| `diwan.database.UNKNOWN_CONNECTION` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. The connection name is not configured or registered. | Fix the name or register it. |
| `diwan.database.INVALID_CONNECTION_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A connection name is blank. | Give a name. |
| `diwan.database.INVALID_TRANSACTION_LEVEL` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An event transaction level is out of range. | Pass a valid level. |
| `diwan.database.INVALID_DURATION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An event duration is negative. | Pass 0 or more. |
| `diwan.database.INVALID_QUERY_LOG_LIMIT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The query log limit is below 1. | Pass 1 or more. |
| `diwan.database.UNHANDLED_TRANSACTION_PHASE` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A switch met an unknown transaction phase. | Report it. |
| `diwan.database.DRIVER_SOURCE_ALREADY_SET` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The builder's driver source was set twice. | Set it once. |
| `diwan.database.INVALID_TABLE_PREFIX` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The table prefix has illegal characters. | Use letters, digits, underscore. |
| `diwan.database.CONNECTION_NAME_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The builder has no name. | Set a name. |
| `diwan.database.DRIVER_SOURCE_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The builder has no driver source. | Set one. |
| `diwan.database.INVALID_ATTEMPTS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An attempt count is out of range. | Pass valid counts. |
| `diwan.database.SEEDER_CYCLE` | `USAGE` | `seeder` | — | Thrown as `DiwanDatabaseException`. Seeders call each other in a cycle. | Remove the cycle. |
| `diwan.database.INSTANT_NOT_REPRESENTABLE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An instant cannot be stored at microsecond precision. | Truncate or range-check it. |
| `diwan.database.INSTANT_DATA_UNREADABLE` | `DATA` | none | — | Thrown as `DiwanDatabaseException`. A stored value is not an instant. | Fix the stored data. |
| `diwan.database.NON_FINITE_BINDING` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. NaN or infinity was bound. | Bind a finite value. |
| `diwan.database.DATE_NOT_REPRESENTABLE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A date is outside years 0000-9999. | Use a date in range. |
| `diwan.database.NO_CONNECTOR_REGISTERED` | `CONFIG` | `connection` | — | Thrown as `DiwanDatabaseException`. No connector is registered for the connection's driver. | Register one. |
| `diwan.database.MANAGER_CLOSED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The manager was used after close. | Make a new one. |
| `diwan.database.DRIVER_ALREADY_REGISTERED` | `USAGE` | `driver` | — | Thrown as `DiwanDatabaseException`. A driver was registered twice. | Register once. |
| `diwan.database.DATA_SOURCE_ALREADY_REGISTERED` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. A data source was registered twice. | Register once. |
| `diwan.database.CONNECTION_REQUESTED_WHILE_BUILDING` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. A listener asked for the connection while it was being built. | Use the event's connection. |
| `diwan.database.DATA_SOURCE_SUPPLIER_RETURNED_NULL` | `CONFIG` | `connection` | — | Thrown as `DiwanDatabaseException`. The data source supplier returned null. | Fix the supplier. |
| `diwan.database.DATA_SOURCE_CLOSE_FAILED` | `ENVIRONMENT` | `connection` | — | Thrown as `DiwanDatabaseException`. Closing the data source failed. | Inspect the cause. |
| `diwan.database.SEARCH_PATH_EMPTY` | `CONFIG` | none | — | Thrown as `DiwanDatabaseException`. search_path names no existing schema. | Create the schema or fix the path. |
| `diwan.database.INSERT_RETURNING_MISSING` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. An insert with RETURNING gave no row or no key column (also when the connection only pretends). | Report it, or do not pretend this call. |
| `diwan.database.IN_MEMORY_DATABASE_HAS_NO_FILE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A file operation was asked for an in-memory database. | Use a file database. |
| `diwan.database.TEMPLATE_FILE_NOT_FOUND` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The template database file does not exist. | Point at an existing file. |
| `diwan.database.INVALID_FILE_PATH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The text is not a valid file path. | Fix the path. |
| `diwan.database.FOREIGN_KEYS_RESTORE_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. Foreign key enforcement could not be switched back on; the connection was discarded. | Reopen; check the database. |
| `diwan.database.AUTO_INCREMENT_PRIMARY_KEY_CONFLICT` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. An auto-increment column is already the primary key. | Drop the extra key. |
| `diwan.database.RAW_COLUMN_WITHOUT_DEFINITION` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A RAW column has no SQL. | Report it. |
| `diwan.database.UNSUPPORTED_SCHEMA_CHANGE` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. A SQLite table rebuild cannot carry or rewrite this part of the table (temporary table, raw column, expression index, unnamed FK drop, column named in check/index/FK, an `on conflict` or `deferrable initially deferred` clause). | Drop or change that part first. |
| `diwan.database.TABLE_NOT_FOUND` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. The table to change does not exist (often a pretend run). | Create it first. |
| `diwan.database.COLUMN_ALREADY_EXISTS` | `USAGE` | `table`, `column` | — | Thrown as `DiwanDatabaseException`. The column name is taken. | Pick another. |
| `diwan.database.COLUMN_NOT_FOUND` | `USAGE` | `table`, `column` | — | Thrown as `DiwanDatabaseException`. The column does not exist. | Fix the name. |
| `diwan.database.AUTO_INCREMENT_COLUMN_LOCKED` | `USAGE` | `table`, `column` | — | Thrown as `DiwanDatabaseException`. An auto-increment column cannot be changed. | Do not change it. |
| `diwan.database.CHECK_ALREADY_EXISTS` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. The check name is used. | Pick another. |
| `diwan.database.CHECK_NOT_FOUND` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. No such check. | Fix the name. |
| `diwan.database.PRIMARY_KEY_ALREADY_EXISTS` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. The table already has a primary key. | Drop it first. |
| `diwan.database.PRIMARY_KEY_NOT_FOUND` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. The table has no primary key. | Do not drop it. |
| `diwan.database.FOREIGN_KEY_NOT_FOUND` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. No foreign key on those columns. | Fix the columns. |
| `diwan.database.INDEX_NOT_FOUND` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. No such index. | Fix the name. |
| `diwan.database.MALFORMED_TABLE_DEFINITION` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. Stored table SQL has a shape the parser cannot read. | Report it. |
| `diwan.database.INVALID_TIMEOUT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A timeout is negative. | Pass 0 or more. |
| `diwan.database.OPTION_NOT_APPLICABLE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A test option does not fit the chosen refresh mode or driver. | Remove it or change mode. |
| `diwan.database.PARALLEL_RUN_UNSUPPORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The mode or option cannot run tests in parallel. | Change mode. |
| `diwan.database.MIGRATION_LIST_CONFLICT` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. A connection was migrated with a different migration list. | One list per database. |
| `diwan.database.TEMPLATE_OPTIONS_CONFLICT` | `USAGE` | `template` | — | Thrown as `DiwanDatabaseException`. A template was set up with other options. | One option set per database. |
| `diwan.database.TEMPLATE_DIRECTORY_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Template mode on in-memory SQLite needs a directory. | Give directory(Path). |
| `diwan.database.TEMPLATE_DRIVER_UNSUPPORTED` | `USAGE` | `driver` | — | Thrown as `DiwanDatabaseException`. Template mode does not support this driver. | Use another mode. |
| `diwan.database.TEMPLATE_PROVIDER_CONFLICT` | `CONFIG` | `driver`, `providers` | — | Thrown as `DiwanDatabaseException`. Two template engines claim the same database. | Keep one engine on the class path. |
| `diwan.database.TEMPLATE_PROVIDER_FAILED` | `CONFIG` | `provider` | — | Thrown as `DiwanDatabaseException`. A template engine could not be loaded. | Fix the engine module on the class path. |
| `diwan.database.INVALID_COPY_NUMBER` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A copy number is negative. | Pass 0 or more. |
| `diwan.database.INVALID_RUN_ID` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A run id has the wrong shape. | Use the fixed shape. |
| `diwan.database.UNSAFE_DATABASE_NAME` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A generated database name failed the safety check. | Report it. |
| `diwan.database.PER_DATABASE_RETURNED_NULL` | `USAGE` | `database` | — | Thrown as `DiwanDatabaseException`. perDatabase returned null. | Return a manager. |
| `diwan.database.PER_DATABASE_WRONG_PATH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. perDatabase opened another database or file than the one it was given. Nothing is dropped. | Open the database or path that is passed in. |
| `diwan.database.COPY_OUTSIDE_TEMPLATE_DIRECTORY` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A copy is not in the template directory. | Pass a copy from it. |
| `diwan.database.TEMPLATE_FILE_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. A template file or directory step failed on disk. | Check disk and permissions. |
| `diwan.database.TEMPLATE_LOCK_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The run lock file could not be held or released. | Check disk and permissions. |
| `diwan.database.ROLE_CANNOT_CREATE_DATABASE` | `CONFIG` | none | — | Thrown as `DiwanDatabaseException`. The PostgreSQL role lacks CREATEDB. | Grant CREATEDB. |
| `diwan.database.TEMPLATE_IN_USE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A session is open on the template database. | Close sessions on it. |
| `diwan.database.WAIT_INTERRUPTED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. The thread was interrupted while waiting for a database (flag restored). | Retry. |
| `diwan.database.EMPTY_COMPARISON_VALUES` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An assertion got no values to compare. | Pass values. |
| `diwan.database.TEST_MANAGER_NOT_OPENED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. No manager was opened on the copy. | Open one first. |
| `diwan.database.INVALID_COMPOSITE_KEY` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A CompositeKey has no value or a null value. | Pass non-null values. |
| `diwan.database.MODEL_HAS_COMPOSITE_KEY` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A single-key API was used on a composite-key model. | Use the composite API. |
| `diwan.database.RELATION_USES_COMPOSITE_KEY` | `USAGE` | `model`, `relation` | — | Thrown as `DiwanDatabaseException`. A feature needing one key column was used on a multi-column relation. | Use a single-column relation. |
| `diwan.database.COMPOSITE_KEY_VALUE_MISSING` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A key column has no value on insert or key read. | Set every key column. |
| `diwan.database.KEY_SHAPE_MISMATCH` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The key passed has the wrong shape for the model. | Pass a matching key. |
| `diwan.database.INVALID_KEY_DECLARATION` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The model's key columns are declared wrongly. | Fix the declaration. |
| `diwan.database.QUERY_BINDING_LIMIT_EXCEEDED` | `DATA` | none | — | Thrown as `DiwanDatabaseException`. A key or constraint query would exceed the per-query binding limit. | Use fewer keys or a simpler constraint. |
| `diwan.database.LIMIT_SPANS_QUERIES` | `USAGE` | `count` | — | Thrown as `DiwanDatabaseException`. A limit/offset cannot apply because the keys need several queries. | Drop it or use fewer keys. |
| `diwan.database.SINGLE_KEY_REQUIRED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. find or findSole got more than one key. | Pass one key. |
| `diwan.database.MODEL_FACTORY_MISMATCH` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The constructor given to ModelQuery.of returned null or a wrong type. | Fix the supplier. |
| `diwan.database.SOFT_DELETES_NOT_ENABLED` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A soft-delete operation was used on a model that does not soft-delete. | Enable softDeletes or drop the call. |
| `diwan.database.INVALID_SOFT_DELETE_COLUMN` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The deleted-at column is null or blank. | Fix the name. |
| `diwan.database.INVALID_GLOBAL_SCOPE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A global scope has a blank or unstable name or changed more than clauses. | Name it and only add clauses. |
| `diwan.database.INVARIANT_BROKEN` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. An internal access or event state Diwan did not expect. | Report it. |
| `diwan.database.UNIQUE_ID_NOT_ENABLED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A unique id was asked from a model that generates none. | Enable UUID/ULID. |
| `diwan.database.NO_PRIMARY_KEY` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. An operation needs a primary key the model lacks. | Declare one. |
| `diwan.database.EMPTY_INSERT` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A model with no attributes and no key was inserted. | Set an attribute. |
| `diwan.database.MODEL_NOT_PERSISTED` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The operation needs a saved model. | Save it first. |
| `diwan.database.NO_CONNECTION_FOR_MODEL` | `CONFIG` | `model` | — | Thrown as `DiwanDatabaseException`. No connection is bound or installed for the model. | Bind one or install a resolver. |
| `diwan.database.RESOLVER_READ_ONLY` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A write operation was called on a read-through resolver. | Change the manager. |
| `diwan.database.ATTRIBUTE_OUT_OF_RANGE` | `DATA` | none | — | Thrown as `DiwanDatabaseException`. A stored number is outside int range. | Read it as long or fix the data. |
| `diwan.database.AFTER_COMMIT_UNAVAILABLE` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The model has after-commit listeners and its connection cannot wait for the commit: an external transaction, a session connection whose transaction runs, or the root in strict mode inside a transaction the thread is not bound to. Nothing is written; the message gives the reason. | Bind the model to the connection that owns the transaction. |
| `diwan.database.AFTER_COMMIT_EVENT_UNSUPPORTED` | `USAGE` | `event` | — | Thrown as `DiwanDatabaseException`. The event cannot wait for commit. | Use a supported event. |
| `diwan.database.RELATION_NOT_LOADED` | `USAGE` | `model`, `relation` | — | Thrown as `DiwanDatabaseException`. A relation was read before it was loaded. | Load it first. |
| `diwan.database.INVALID_RELATION_VALUE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A relation value is not a model, a model collection or null. | Pass a supported value. |
| `diwan.database.APPEND_ACCESSOR_MISSING` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. An appended attribute has no accessor. | Add it or remove the append. |
| `diwan.database.UNSUPPORTED_KEY_TYPE` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. foreignIdFor got a key type it does not support. | Use integer, UUID or ULID. |
| `diwan.database.CURSOR_EAGER_LOAD_UNSUPPORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Eager loading was combined with cursor(). | Use lazy(). |
| `diwan.database.INVALID_EAGER_LOAD_PATH` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An eager-load path lists an empty column. | Fix the path. |
| `diwan.database.FACTORY_SAVE_FAILED` | `DATA` | `model` | — | Thrown as `DiwanDatabaseException`. A factory save was stopped by a hook or stored no row. | Check the model event hooks. |
| `diwan.database.RELATION_TYPE_MISMATCH` | `USAGE` | `model`, `relation` | — | Thrown as `DiwanDatabaseException`. A factory call used a relation of the wrong kind. | Use a matching relation. |
| `diwan.database.RAW_CANNOT_CREATE_RELATED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. raw() was used where a related model must be created. | Use make() or create(). |
| `diwan.database.INVALID_FACTORY_ATTRIBUTE` | `USAGE` | `model`, `attribute` | — | Thrown as `DiwanDatabaseException`. An attribute value function did not accept the attribute map. | Fix the function type. |
| `diwan.database.FACTORY_RECURSION_LIMIT` | `USAGE` | `limit` | — | Thrown as `DiwanDatabaseException`. Factories create each other beyond the depth limit. | Break the cycle. |
| `diwan.database.EMPTY_FACTORY_INPUT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A factory helper got an empty list or sequence. | Pass at least one entry. |
| `diwan.database.SEQUENCE_TOO_LARGE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A crossJoin result exceeds the largest sequence. | Use smaller lists. |
| `diwan.database.MODEL_KEY_MISSING` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A model needed as a key source has no key value. | Save it or set the key first. |
| `diwan.database.MODEL_CLASS_MISMATCH` | `USAGE` | `expectedModel`, `actualModel` | — | Thrown as `DiwanDatabaseException`. Models of the wrong class were given to a relation or loader, or `load` or `fresh` ran on a list of two model classes. | Pass the expected class, or call it on one class at a time. |
| `diwan.database.RELATION_QUERY_ALREADY_BUILT` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. A relation option was set after its query was built. | Set it before the first read. |
| `diwan.database.INVALID_OFMANY_ALIAS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The ofMany alias is blank. | Give an alias. |
| `diwan.database.INVALID_OFMANY_COLUMNS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. ofMany has no column or a non-plain column. | Give plain column names. |
| `diwan.database.INVALID_OFMANY_AGGREGATE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The ofMany aggregate is not MIN or MAX. | Use MIN or MAX. |
| `diwan.database.RELATION_KEY_LIST_TOO_SHORT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A key-list relation has fewer than 2 pairs. | Give 2 or use the single-key form. |
| `diwan.database.ASSOCIATE_KEY_EXPECTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. associate(Object) got a model instead of a key. | Pass the key or use the model overload. |
| `diwan.database.UNSUPPORTED_RELATION_CONSTRAINT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An existence constraint uses groupBy/having/distinct/union. | Remove it. |
| `diwan.database.UNKNOWN_AGGREGATE_FUNCTION` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. The aggregate function name is not known. | Use a listed one. |
| `diwan.database.INVALID_AGGREGATE_COLUMN` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The aggregate column is not a String or Expression. | Pass one of those. |
| `diwan.database.INVALID_MORPH_TARGET` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A whereMorphedTo target is not a model, class, alias or collection of models. | Pass a valid target. |
| `diwan.database.EMPTY_MODEL_COLLECTION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A collection of models given to a filter is empty. | Skip the call when empty. |
| `diwan.database.INVALID_RELATION_NAME` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A morph query got a relation path, not one name. | Pass one name. |
| `diwan.database.INVALID_MORPH_TYPE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A morph type is not a model class or alias. | Pass a class or alias. |
| `diwan.database.INVALID_MORPH_ALIAS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A morph alias or name is null or empty. | Give a non-empty alias. |
| `diwan.database.MORPH_ALIAS_CONFLICT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An alias or class is already bound in the morph map. | Use a free alias or class. |
| `diwan.database.INVALID_RELATION_KEY_TYPE` | `USAGE` | `model`, `relation` | — | Thrown as `DiwanDatabaseException`. A model key is not an integer where one is required. | Use an integer key or another loader. |
| `diwan.database.INVALID_PIVOT_COLUMN` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A pivot column name holds a dot. | Name it without a table. |
| `diwan.database.INVALID_PIVOT_VALUE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A pivot column value is null. | Give a value. |
| `diwan.database.PIVOT_MORPH_TYPE_CONFLICT` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A pivot row sets the morph-type column to another value than the relation's. | Remove it or match. |
| `diwan.database.INVALID_PIVOT_ACCESSOR` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The pivot accessor name is empty. | Give a name. |
| `diwan.database.INVALID_PIVOT_CLASS` | `USAGE` | `pivotClass` | — | Thrown as `DiwanDatabaseException`. The pivot class does not extend MorphPivot. | Extend MorphPivot. |
| `diwan.database.INVALID_PIVOT_ATTRIBUTES` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. Pivot attributes are not maps, differ between rows or do not match the record count. | Fix the shape. |
| `diwan.database.INVALID_PIVOT_ID` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A pivot id is null. | Pass a real id. |
| `diwan.database.UNHANDLED_PIVOT_CLAUSE` | `INTERNAL` | none | — | Thrown as `DiwanDatabaseException`. A pivot clause kind has no handler. | Report it. |
| `diwan.database.UNSUPPORTED_MORPH_TO_EXISTENCE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. morphTo has no single owner table for existence queries. | Use whereHasMorph. |
| `diwan.database.THROUGH_KEY_NOT_RECORDED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A through result has no recorded key. | Use results read by this relation. |
| `diwan.database.INVALID_THROUGH_MODEL` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. Related and through table are the same. | Use another through model. |
| `diwan.database.LIMIT_IN_EAGER_CONSTRAINT` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. An eager constraint sets limit/offset, which cuts across parents. | Remove it. |
| `diwan.database.UNSUPPORTED_CURSOR_ORDER` | `USAGE` | `model` | — | Thrown as `DiwanDatabaseException`. cursorPaginate ordered by a column the cursor cannot read. | Order by a related column or alias. |
| `diwan.database.DUPLICATE_RELATION` | `USAGE` | `model`, `relation` | — | Thrown as `DiwanDatabaseException`. The relation name is already in the relation map. | Use another name. |
| `diwan.database.INVALID_CAST_DEFINITION` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A cast spec, factory argument or enum is not valid. | Fix the declaration. |
| `diwan.database.CAST_HOOK_MISSING` | `CONFIG` | `key`, `cast` | — | Thrown as `DiwanDatabaseException`. The model supplies no encrypter or hasher the cast needs. | Override the hook method. |
| `diwan.database.CAST_NOT_RESOLVED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. An unresolved cast spec was used before Casts.resolve. | Resolve it first. |
| `diwan.database.INVALID_BINARY_ID` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A UUID or ULID given to the byte helper is null, malformed or the wrong size. | Pass a valid id. |
| `diwan.database.VALUE_NOT_CONVERTIBLE` | `DATA` | none | — | Thrown as `DiwanDatabaseException`. A raw value cannot be read as a number, boolean or moment. | Check the value. |
| `diwan.database.INVALID_CAST_COLUMNS` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A CastColumns map is empty or has an empty column name. | Pass named columns. |
| `diwan.database.ROW_VALUE_OUT_OF_RANGE` | `DATA` | `column`, `expectedType` | — | Thrown as `DiwanDatabaseException`. A row value does not fit the type it is read as, such as a number past the long range. | Read the column as a wider type, such as BigDecimal. |
| `diwan.database.DATABASE_FILE_FAILED` | `ENVIRONMENT` | none | — | Thrown as `DiwanDatabaseException`. A SQLite database file could not be created or deleted. The I/O failure is the cause. | Check the directory and its permissions. |
| `diwan.database.DATE_VALUE_NOT_STORABLE` | `USAGE` | `model`, `column` | — | Thrown as `DiwanDatabaseException`. A value bound against a model date column cannot be put in the form the column stores. It is finer than the stored form and compared with `=`, `<>`, `in` or `not in`, or a range uses a date pattern that does not sort as text, or the column does not store numbers. It is also raised when the local time of the value occurs twice and the date format has no offset. | Bind a value the column can store, such as one truncated to the stored precision, or use a stored form that fits the comparison. |
| `diwan.database.DIALECT_MODULE_MISSING` | `CONFIG` | `database`, `artifact` | — | Thrown as `DiwanDatabaseException`. The JDBC product is a database Diwan supports, but no dialect for it is on the class path. The message names the artifact to add. | Add the named artifact, such as `diwan-database-pgsql`, to the dependencies. |
| `diwan.database.DIALECT_PROVIDER_FAILED` | `CONFIG` | `provider` | — | Thrown as `DiwanDatabaseException`. A dialect provider listed for service loading failed to load. The loading failure is the cause. | Check the provider class and its service entry, then fix or remove it. |
| `diwan.database.DIALECT_WITHOUT_JDBC_DRIVER` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A dialect was set on a connection that uses a non-JDBC driver, so the dialect cannot apply. | Remove `dialect(...)` from the builder, or use a JDBC source. |
| `diwan.database.ROW_KEY_MISSING` | `USAGE` | `table` | — | Thrown as `DiwanDatabaseException`. A table watched by a [row hook](../connections.md#row-changes) has no usable key: its primary key allows null, or it has no primary key and no usable unique index. Also a table that does not exist, or a view. The write is refused. Also a SQLite table declared `without rowid`, even with a primary key. | Check the table name, add a key, or skip the table with `onRowsChangedExcept`. |
| `diwan.database.ROW_KEY_CHANGED` | `USAGE` | `table`, `column` | — | Thrown as `DiwanDatabaseException`. A write sets a key column of a table watched by a row hook. The write is refused. | Leave the key out of the update columns of `upsert`, or delete and insert the row. |
| `diwan.database.ROW_CHANGE_UNSUPPORTED` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. The changed rows cannot be reported to the row hooks: the connection is not one of Diwan's own, the database cannot report them, or this write cannot, for example an update that SQLite partly skipped. The write is not kept. | Read the message; skip the table with `onRowsChangedExcept`, or write it another way. |
| `diwan.database.TRANSACTION_ALREADY_ACTIVE` | `USAGE` | none | — | Thrown as `DiwanDatabaseException`. A transaction was started while one is open, also on a `session(...)` connection whose transaction is running. | Use the connection the transaction callback receives, or end the open one first. |
| `diwan.database.UNSUPPORTED_WRITE_CLAUSE` | `USAGE` | `clause` | — | Thrown as `DiwanDatabaseException`. A `delete` or `update` without a limit or a join has an offset above 0, `groupBy`, `having` or a union. No row changes. | Add a limit, or move the clause into a `whereIn` subquery. |
| `diwan.database.CALLBACK_ON_WRONG_CONNECTION` | `USAGE` | `connection` | — | Thrown as `DiwanDatabaseException`. `afterCommit` or `afterRollback` was called on a `session(...)` connection while its own transaction runs. | Register it on the connection the transaction callback receives. |
| `diwan.database.DUPLICATE_COLUMN_LABEL` | `USAGE` | `column` | — | Thrown as `DiwanDatabaseException`. Two columns of a result have the same label. | Give the columns distinct aliases. |
| `diwan.database.BINDING_COUNT_MISMATCH` | `USAGE` | `expected`, `actual` | — | Thrown as `DiwanDatabaseException`. On SQLite and Android, a statement got more or fewer values than it has placeholders. It did not run. | Pass one value for each placeholder. |
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | `DWN-UNK-0000` | Thrown as `QueryException` or `DriverException`. A driver failure Diwan could not map to a code. `causeType` holds the class name of the cause. | Report it so it can get its own code.

## Driver codes

A driver failure maps to one of these sixteen codes. They are the constants of `DiwanDatabaseDriverErrorCode`,
a separate enum in the same namespace (`diwan.database`) as the package codes above, which are the constants
of `DiwanDatabaseErrorCode` or of a module enum. `code()` gives the `diwan.database.` text, and the DWN column gives `dwnCode()`.

| Code | Kind | Context keys | DWN | Meaning | What to do |
|---|---|---|---|---|---|
| `diwan.database.UNIQUE_VIOLATION` | `DATA` | none | `DWN-CST-0001` | Thrown as `UniqueConstraintViolationException`. A unique or primary key was broken. | Report a duplicate to the user, or use `upsert`. |
| `diwan.database.FOREIGN_KEY_VIOLATION` | `DATA` | none | `DWN-CST-0002` | Thrown as `ForeignKeyViolationException`. A foreign key was broken. On PostgreSQL this covers SQL state 23503 and 23001. | Insert the parent first, or delete the children. |
| `diwan.database.CHECK_VIOLATION` | `DATA` | none | `DWN-CST-0003` | Thrown as `QueryException` or `DriverException`. A check constraint was broken. | Fix the value. |
| `diwan.database.NOT_NULL_VIOLATION` | `DATA` | none | `DWN-CST-0004` | Thrown as `QueryException` or `DriverException`. A NOT NULL column received null. | Give the column a value. |
| `diwan.database.CONCURRENCY_FAILURE` | `TRANSIENT` | none | `DWN-TXN-0001` | Thrown as `QueryException` or `DriverException`. A deadlock, a serialization failure or a busy database. | Run the work again with `transaction(callback, attempts)`. |
| `diwan.database.COMMIT_OUTCOME_UNKNOWN` | `ENVIRONMENT` | none | `DWN-TXN-0003` | Thrown as `QueryException` or `DriverException`. A commit failed on a lost connection, so it may have landed. | Check the database before you retry or undo. |
| `diwan.database.CONNECTION_LOST` | `TRANSIENT` | none | `DWN-CNX-0001` | Thrown as `QueryException` or `DriverException`. The connection to the database was lost. A read outside a transaction is run once more and a write is not repeated; see [Lost connections](../connections.md#lost-connections). | Run the work again later. |
| `diwan.database.QUERY_CANCELLED` | `USAGE` | none | `DWN-QRY-0001` | Thrown as `QueryException` or `DriverException`. The database cancelled a statement, after a timeout or a cancel request. | Narrow the query or raise the timeout; Diwan does not retry it on its own. |
| `diwan.database.DATA_EXCEPTION` | `DATA` | none | `DWN-DAT-0001` | Thrown as `QueryException` or `DriverException`. The database refused a value by its shape or size: too long, out of range, divided by zero or of the wrong form. `dataReason()` names the reason where the driver gives one. | Change the value; running the same data again fails again. |
| `diwan.database.READ_ONLY` | `ENVIRONMENT` | none | `DWN-ACC-0001` | Thrown as `QueryException` or `DriverException`. A write was refused because the connection or the database is read-only. | Use a writable connection; a retry does not help. |
| `diwan.database.INSUFFICIENT_RESOURCES` | `ENVIRONMENT` | none | `DWN-RES-0001` | Thrown as `QueryException` or `DriverException`. The database ran out of memory or disk space, or another resource it needs. A server with no free connection slot reports `CONNECTION_UNAVAILABLE`. | Free the resource or raise the limit, then run the work again. |
| `diwan.database.LOCK_WAIT_TIMEOUT` | `TRANSIENT` | none | `DWN-TXN-0002` | Thrown as `QueryException` or `DriverException`. A lock was not free in time: a busy SQLite database after its busy timeout, or a PostgreSQL lock timeout (SQL state 55P03). It is also a concurrency failure, so a retry works as for `CONCURRENCY_FAILURE`. | Run the work again with `transaction(callback, attempts)`. |
| `diwan.database.ACCESS_DENIED` | `CONFIG` | none | `DWN-ACC-0002` | Thrown as `QueryException` or `DriverException`. The role or the connection lacks a permission the statement needs. | Grant the permission or fix the file permissions; a retry does not help. |
| `diwan.database.IO_ERROR` | `ENVIRONMENT` | none | `DWN-STO-0001` | Thrown as `QueryException` or `DriverException`. The storage under the database failed while it read or wrote, such as a disk error. | Check the disk; a retry may fail again until it is checked. |
| `diwan.database.CORRUPTION` | `ENVIRONMENT` | none | `DWN-STO-0002` | Thrown as `QueryException` or `DriverException`. The database file or an index is damaged, or the file is not a database. | Restore the database from a backup; a retry does not help. |
| `diwan.database.CONNECTION_UNAVAILABLE` | `TRANSIENT` | none | `DWN-CNX-0002` | Thrown as `QueryException` or `DriverException`. No connection could be handed out in time, usually because the server or the pool is full, so no statement ran. Diwan does not retry it by itself; see [Pooling](../connections.md#pooling). | Wait, then run the work again. |

## Native Java exceptions

A few failures keep their standard Java type, because a Java interface or the Java language defines
them. They carry no Diwan code.

| Type | Where | Why it stays a Java type |
|---|---|---|
| `NullPointerException` | Any method given `null` where a value is required. | The standard Java contract for a missing argument. |
| `UnsupportedOperationException` | `RowCursor.remove()`, and any change to a read-only result such as `Rows`, a `ModelCollection` or a returned map. | The contract of `Iterator.remove` and of read-only collections. |
| `NoSuchElementException` | `next()` on a cursor or a lazy read that has no more rows. | The contract of `Iterator.next`. |
| `IndexOutOfBoundsException` | `get(index)` or `subList` on a result list, and `CompositeKey.get(index)`. | The contract of `java.util.List`. |
| `IllegalArgumentException` | Building an `InvalidCastException` or a `JsonException` with a code of another kind, or a `MassAssignmentException` with no attributes. | Checks inside those exception classes; only code that builds them sees it. |
| `SQLException` | `DriverManagerDataSource` and `SingleConnectionDataSource`, the data sources Diwan provides. | The `javax.sql.DataSource` methods declare it. |
| `AssertionError` | The testing module's `DatabaseAssertions` and `ModelAssertions`. | Test frameworks report a failed assertion as an `AssertionError`. |
| `InvalidObjectException` | Reading a damaged serialized Diwan exception or error value. | The contract of Java serialization. |
| `ParameterResolutionException` | The testing module's JUnit extension. | JUnit's extension contract. |
