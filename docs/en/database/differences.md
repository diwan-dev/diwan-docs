# Design choices

This page lists behaviours a reader should know up front. Each one is a deliberate choice, not a missing feature.

## Language and return shapes

| Topic | How Diwan does it |
|---|---|
| Not found | `find`, `first`, `selectOne` and `scalar` return `Optional`; `findOrFail` throws |
| Dates | `java.time` and `DateTimeFormatter` patterns (`yyyy-MM-dd`) |
| Rows | Read-only `Rows` of `Row`, in select order |
| Column listing | `getColumns` returns typed `ColumnInfo` objects |
| Lazy loading | `getAttribute("posts")` never loads a relation; use `related` or `relatedMany` |
| Relation lookup | A typed method plus a `RelationMap` entry, so R8 cannot break it |
| Morph and global-scope names | You pass the name |

## Connections and queries

| Topic | How Diwan does it |
|---|---|
| Transactions | Calls on the root inside its own `transaction(...)` join it (thread binding is on by default). With `threadBoundTransactions(false)` inside a `beginTransaction()` scope or inside a transaction started on a `session(...)` connection, strict mode refuses them; use the `tx` you are given |
| Binding values in errors | Hidden by default; turn on `showBindingsInErrors` |
| `upsert` with an empty update list | Leaves a conflicting row as it is |
| Lock modes | Typed `LockStrength` and `LockWait` only, no raw lock string |
| `paginate` on a `distinct` query | Counts distinct rows |
| `cursor()` | Returns a `QueryCursor` that you close; an unclosed one keeps its connection |
| Cursor and page tokens | Not signed; a forged one cannot inject SQL but can ask for other allowed rows |
| `chunk` on a growing table | Offset paging, so use `chunkById` |
| A failed statement in a PostgreSQL transaction | Diwan refuses the next statement, commit or savepoint release itself, with a message that says to roll back |
| `whereRaw('? is null', ...)` on PostgreSQL | A bare placeholder needs a cast, such as `?::text is null`, because the server cannot tell its type |
| PostgreSQL numeric `NaN` or Infinity | Fails with an error that names the column; `float` and `double` columns return NaN |

## Models

| Topic | How Diwan does it |
|---|---|
| Bad stored data | `InvalidCastException` naming the model, key and cast |
| Dirty checks | JSON compares by structure, floats within 4 ULP, moments as instants |
| `delete()` on a model not in the database | Returns `false` |
| `increment` on a model not in the database | Refused |
| `saveOrFail` | Saves in its own transaction and throws when a non-incrementing model has nothing to insert |
| Write through a relation from a parent with no key | `DiwanDatabaseException` before any SQL |
| Eager loads and null keys | Null keys are dropped |
| `with` on the same relation twice | Runs both constraints |
| `limit` in an eager constraint | Refused, since it would cut all parents together |
| Event listeners | Only a listener returning `false` halts |
| `withoutEvents` | Mutes the calling thread only, and the model's own hooks still run |
| Global scopes | Each class has the scopes registered on its own `ModelQuery` |
| `forceDelete()` on a builder | Skips only the soft-delete scope |
| Morph map | Required unless you call `requireMorphMap(false)` |
| `oldestOfMany` among ties | Returns the lowest key |
| `is` between two models without a key | `false`: such a model matches only itself |
| `unique()` on a model list | Keeps the first copy of each row, and never drops a model without a key |
| `unique`, `diff` and `intersection` on a model list | Compare key, table and connection, not the key alone |

## Schema inspection

| Topic | How Diwan does it |
|---|---|
| Hidden columns of a virtual table | Left out of `getColumns` |
| `hasIndex` | No index method type: SQLite has none. An `IndexType` enum (`PRIMARY`, `UNIQUE`) filters instead |

## Schema changes

| Topic | How Diwan does it |
|---|---|
| `foreignIdFor` | Takes a `ForeignKeySource`; `ModelKeys.of(User.class)` builds one from a model |
| Model key types | `ModelKeys` refuses a key that is not an integer, UUID or ULID with `DiwanDatabaseException`; a key source can still say what it needs |
| Table `comment()` | PostgreSQL writes it. SQLite and Android skip it without an error. MySQL is not supported |
| `temporary()` | `schema.table` on a temporary table works on SQLite for plain additions; a change that needs a table rebuild is refused with `DiwanDatabaseException` |
| `createDatabase(name)` on PostgreSQL | No encoding clause. The new database takes the server's default encoding, or its template's encoding when it copies one |
| `createDatabase(name)` on SQLite | Fails when the file exists, and never overwrites it |
| `dropDatabaseIfExists(name)` on SQLite | Returns `false` when no file exists, and also deletes the `-wal`, `-shm` and `-journal` files |

## Additional features

- Partial indexes: `where`, `whereNull` and `whereNotNull` on an index.
- Index order and collation: `asc`, `desc` and `collate` on an index.
- `DiwanError.table()`, the table a failure concerns.
- `QueryFactory.restartIdentities(tables)` and `RefreshDatabase.rollback(...).restartingIdentities()`, which set PostgreSQL identity and `serial` counters back so rollback-mode tests see the same ids on every run.
- `createDatabase(name, template)` and `createDatabase(name, template, CopyStrategy)`, which copy a database. `CopyStrategy` (`StandardCopyStrategy.FILE_COPY` or `PostgresCopyStrategy.WAL_LOG`) picks how PostgreSQL 15 and later copy it.
- `dropDatabaseIfExists(name, force)`, which ends the sessions on the database first, on PostgreSQL 13 and later.
- `RefreshDatabase.template(...)`, a test mode in which each test gets its own copy of a migrated template, so tests may commit and run in parallel.

## Not supported

- Custom event classes, string event names and wildcard listeners.
- `ObservedBy`; register an observer with `observe`.
- MySQL, SQL Server and other databases. SQLite, PostgreSQL and Android are supported.

See also [Models](models.md), [Relations](relations.md) and [Query builder](query-builder.md).
