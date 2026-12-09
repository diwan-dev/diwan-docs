# Error codes

This page lists every code Diwan Database ships. A shipped code never changes or goes away. The
codes are listed in the order they were added. For how to catch and read them, see
[Errors](../errors.md).

Catch `DiwanException` for every Diwan error, then read `errorCode().code()`, the kind and
`context()`. The DWN column gives the `DWN-` code that matches a driver code in `error().code()`;
it is `—` for a package code.

| Code | Kind | Context keys | DWN | Meaning | What to do |
|---|---|---|---|---|---|
| `diwan.database.INVALID_CONFIG` | `CONFIG` | none | — | Thrown as `DatabaseConfigException`. The configuration is not valid. The message names the key, never its value. | Fix the configuration named in the message. |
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
| `diwan.database.JSON_ENCODE_FAILED` | `USAGE` | none | — | Thrown as `JsonException`. A value could not be written as JSON. | Check the value you pass in. |
| `diwan.database.JSON_DECODE_FAILED` | `DATA` | none | — | Thrown as `JsonException`. A JSON text could not be read. | Treat the stored or received text as bad data. |
| `diwan.database.CAST_FAILED` | `USAGE` | `key`, `cast` | — | Thrown as `InvalidCastException`. A cast could not be applied because of the caller's input. `key` and `cast` name the attribute and the cast. | Change the value you set. |
| `diwan.database.CAST_DATA_UNREADABLE` | `DATA` | `key`, `cast` | — | Thrown as `InvalidCastException`. Stored data could not be read by its cast. | Fix the stored value. |
| `diwan.database.UNIQUE_VIOLATION` | `DATA` | none | `DWN-CST-0001` | Thrown as `UniqueConstraintViolationException`. A unique or primary key was broken. | Report a duplicate to the user, or use `upsert`. |
| `diwan.database.FOREIGN_KEY_VIOLATION` | `DATA` | none | `DWN-CST-0002` | Thrown as `ForeignKeyViolationException`. A foreign key was broken. On PostgreSQL this covers SQL state 23503 and 23001. | Insert the parent first, or delete the children. |
| `diwan.database.CHECK_VIOLATION` | `DATA` | none | `DWN-CST-0003` | Thrown as `QueryException` or `DriverException`. A check constraint was broken. | Fix the value. |
| `diwan.database.NOT_NULL_VIOLATION` | `DATA` | none | `DWN-CST-0004` | Thrown as `QueryException` or `DriverException`. A NOT NULL column received null. | Give the column a value. |
| `diwan.database.CONCURRENCY_FAILURE` | `TRANSIENT` | none | `DWN-TXN-0001` | Thrown as `QueryException` or `DriverException`. A deadlock, a serialization failure or a busy database. | Run the work again with `transaction(callback, attempts)`. |
| `diwan.database.COMMIT_OUTCOME_UNKNOWN` | `ENVIRONMENT` | none | `DWN-TXN-0003` | Thrown as `QueryException` or `DriverException`. A commit failed on a lost connection, so it may have landed. | Check the database before you retry or undo. |
| `diwan.database.CONNECTION_LOST` | `TRANSIENT` | none | `DWN-CNX-0001` | Thrown as `QueryException` or `DriverException`. The connection to the database was lost. A read outside a transaction is run once more and a write is not repeated; see [Lost connections](../connections.md#lost-connections). | Run the work again later. |
| `diwan.database.QUERY_CANCELLED` | `USAGE` | none | `DWN-QRY-0001` | Thrown as `QueryException` or `DriverException`. The database cancelled a statement, after a timeout or a cancel request. | Narrow the query or raise the timeout; Diwan does not retry it on its own. |
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | `DWN-UNK-0000` | Thrown as `QueryException` or `DriverException`. A driver failure Diwan could not map to a code. `causeType` holds the class name of the cause. | Report it so it can get its own code.
