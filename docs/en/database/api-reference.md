# API reference

The Javadoc of each module, version 0.8.0, on javadoc.io:

[`diwan-database`](https://javadoc.io/doc/org.aristonis/diwan-database/0.8.0) · [`diwan-database-sqlite`](https://javadoc.io/doc/org.aristonis/diwan-database-sqlite/0.8.0) · [`diwan-database-sqlite-jdbc`](https://javadoc.io/doc/org.aristonis/diwan-database-sqlite-jdbc/0.8.0) · [`diwan-database-pgsql`](https://javadoc.io/doc/org.aristonis/diwan-database-pgsql/0.8.0) · [`diwan-database-android`](https://javadoc.io/doc/org.aristonis/diwan-database-android/0.8.0) · [`diwan-database-testing`](https://javadoc.io/doc/org.aristonis/diwan-database-testing/0.8.0) · [`diwan-database-eloquent`](https://javadoc.io/doc/org.aristonis/diwan-database-eloquent/0.8.0)

You can also build one combined site for every module, with search across them, from the
repository with `./gradlew apiDocs`.

All modules use the group `org.aristonis` and the version `0.8.0`. The packages sit under
`org.aristonis.diwan.database`.

| Module (artifact) | Add it when | Main entry classes |
|---|---|---|
| `diwan-database` | always | `Connection`, `TransactionScope`, `Migrator`, `Migration`, `Schema`, `Blueprint`, `QueryFactory`, `Builder`, `QueryCursor`, `DatabaseManager`, `DatabaseConfig`, `DatabaseConfigFile` |
| `diwan-collections` | always, brought in by `diwan-database` | `Enumerable`, `EnumerableList`, `EnumerableMap`, `AbstractEnumerableList` |
| `diwan-contracts` | always, brought in by `diwan-database` | `Arrayable`, `Jsonable`, `JsonEncoder`, `DiwanContractsJsonEncodingException` |
| `diwan-database-sqlite` | you use SQLite on Android, or on the JVM with `diwan-database-sqlite-jdbc` | `SQLiteSchema.of(db)`, `SQLiteQuery.of(db)` |
| `diwan-database-sqlite-jdbc` | you use SQLite on the JVM | `SQLiteConnector` |
| `diwan-database-pgsql` | you use PostgreSQL | `PostgresSchema.of(db)`, `PostgresQuery.of(db)`, `PostgresMigrationLock` |
| `diwan-database-android` | you run on Android | `AndroidSqliteDriver`, `AndroidConnector` |
| `diwan-database-testing` | your tests use the database (test scope) | `RefreshDatabase`, `DatabaseAssertions` |
| `diwan-database-eloquent` | you use models | `Model`, `ModelQuery`, `EloquentBuilder`, `ModelCollection`, `Scope`, `ModelObserver`, `Casts`, `RelationMap` |

## Packages

| Package | Contents |
|---|---|
| `org.aristonis.diwan.database` | `Connection`, `ConnectionBuilder`, `TransactionScope`, `LoggedQuery`, `Row`, `Rows` |
| `org.aristonis.diwan.collection` | `Enumerable`, `EnumerableList`, `EnumerableMap` |
| `org.aristonis.diwan.collection.list` | `AbstractEnumerableList` |
| `org.aristonis.diwan.collection.exception` | `DiwanCollectionsItemNotFoundException`, `DiwanCollectionsMultipleItemsFoundException` |
| `org.aristonis.diwan.contracts.support` | `Arrayable`, `Jsonable`, `JsonEncoder`, `DiwanContractsJsonEncodingException` |
| `...database.driver` and `...database.jdbc` | the driver interface and the JDBC adapter |
| `...database.schema` | `Schema`, `Blueprint`, `ColumnDefinition`, `ForeignKeyDefinition` |
| `...database.migrations` | `Migration`, `Migrator`, `MigrationChecksum`, `MigrationResult` |
| `...database.query` | `QueryFactory`, `Builder`, `JoinClause`, `LengthAwarePage`, `SimplePage`, `CursorPage`, `Cursor` |
| `...database.config` | `DatabaseConfigFile`: every configuration key of the package and its default, as a contracts `ConfigFile`. |
| `...database.manager` | `DatabaseManager`, `DatabaseConfig`, `ConnectionConfig`, `Connector`. |
| `...database.eloquent` | `Model`, `ModelQuery`, `EloquentBuilder`, `ModelCollection` |
| `...database.exception` | `QueryException` |
| `...database.eloquent.page` | `ModelPage` |
| `...database.eloquent.scope` | `Scope` |
| `...database.eloquent.casts` | `Cast`, `Casts`, `CastMap` |
| `...database.eloquent.json` | `JsonCodec` |
| `...database.eloquent.relations` | `HasOne`, `HasMany`, `BelongsTo`, `BelongsToMany`, `HasManyThrough`, `MorphTo`, `Pivot`, `MorphMap` |

Classes in packages named `internal` are not part of the public API.

## Configuration types

- `DatabaseConfig.from(ConfigFile file, ConfigSource env)` reads the config. `ConfigFile` and `ConfigSource` come from `org.aristonis.diwan.contracts.config`. Pass `new DatabaseConfigFile()` or your own copy of it.
- `DatabaseConfig.from(ConfigSource config)` reads the values under `database` in the application's config repository, a `MapConfigRepository` of `diwan-config` built with the config file. See [With diwan-config](configuration.md#with-diwan-config).
- `DatabaseConfigFile` is the definition, every key with its default. `DatabaseConfig` is the loaded result that the manager works with.
- `ConnectionConfig.prefix()` returns `Optional<String>`. `strictTransactions()` and `threadBoundTransactions()` return `Optional<Boolean>`. Each is empty when the value is not set.
- `ConnectionConfig.option(name, type)` reads one option of the connection and refuses a list or group. `key(name)` returns its full key. A custom connector uses both, see [Custom connectors](configuration.md#custom-connectors).
- `ConnectionConfig.readConfig()` returns the config of the read side, empty when there is none. In it, `option` and `key` use the `read` group for a setting that group sets.

All keys: [Configuration](configuration.md).

## Result types

| Type | Package | Contents |
|---|---|---|
| `Row` | `org.aristonis.diwan.database` | One read-only result row: `get`, `get(column, Class)`, `getString`, `getInt`, `getLong`, `getDouble`, `getBigDecimal`, `getBoolean`, `has`, `columns`, `toMap`, and `Row.of(map)`. A missing column throws `DiwanDatabaseException`; SQL `NULL` reads as `null`. |
| `Rows` | `org.aristonis.diwan.database` | A read-only `List<Row>` and an `Enumerable<Row>`: `values(column)`, `keyed(keyColumn, valueColumn)`, `toMaps()`, and `Rows.of(list)`. Returned by `get()`, `Connection.select` and the page `items()`. |
| `Enumerable<T>` | `org.aristonis.diwan.collection` | A read-only sequence of results: `stream`, `toList`, `toSet`, `toMap(key)`, `toMap(key, value)`, `groupBy(key)` (returns an `EnumerableMap`), `findFirst`, `count`, `isEmpty`. Only `iterator()` is abstract. |
| `EnumerableList<T>` | `org.aristonis.diwan.collection` | A read-only `List<T>` that is also an `Enumerable<T>`; every change throws `UnsupportedOperationException`. `EnumerableList.of(list)` makes a read-only copy. Returned by `pluck(column)`, `Rows.values(column)` and `modelKeys()`. |
| `EnumerableMap<K, V>` | `org.aristonis.diwan.collection` | A read-only `Map` that keeps the order of its entries. `groupBy(key)` returns an `EnumerableMap<K, EnumerableList<T>>`. |
| `AbstractEnumerableList<T>` | `org.aristonis.diwan.collection.list` | The base class of read-only enumerable lists; its change methods are final, and a subclass supplies `get(int)` and `size()` (and declares `RandomAccess` itself when `get` is constant-time). `Rows` and `ModelCollection` build on it. |
| `Arrayable<K, V>` | `org.aristonis.diwan.contracts.support` (module `org.aristonis.diwan.contracts`) | An object that can show itself as a map: one method, `toMap()`. `Row` and `Model` implement `Arrayable<String, Object>`. The map of a row is read-only and may be a view of the row; the map of a model is a new map on each call. |
| `Jsonable` | `org.aristonis.diwan.contracts.support` | An object that writes itself as JSON: `toJson()` and `toJson(JsonEncoder)`. `Model` implements it and adds `toPrettyJson()`. |
| `JsonCodec` | `org.aristonis.diwan.database.eloquent.json` | The model's JSON writer and reader: `encoder()` returns the `JsonEncoder` that writes, `decode` reads. `JsonCodec.standard()` is the built-in one. See [JSON codec](models.md#json-codec). |

`Rows`, `ModelCollection` and the lists returned by `pluck`, `values` and `modelKeys` are `EnumerableList`s. They offer `findFirst(Predicate)`, `findLast()`, `lastWhere(Predicate)`, `firstOrFail()`, `sole()`, `containsWhere(Predicate)`, `doesntContainWhere(Predicate)`, `isNotEmpty()` and `search(Predicate)`. `firstOrFail` and `sole` throw `DiwanCollectionsItemNotFoundException` when nothing is found, and `sole` throws `DiwanCollectionsMultipleItemsFoundException` when more than one item is found (both in `org.aristonis.diwan.collection.exception`). The lists also have `toJson()` and `toPrettyJson()`, and both take a `JsonEncoder` too, see [Serialization](models.md#serialization).

See [Result rows](query-builder.md#result-rows).

## Where each topic is documented

- Connection and transactions: [Connections](connections.md)
- Queries: [Query builder](query-builder.md)
- Tables: [Schema builder](schema.md) and [Migrations](migrations.md)
- Models: [Models](models.md) and [Relations](relations.md)
- Failures: [Errors](errors.md)
