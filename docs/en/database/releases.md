# Releases

The full list of changes in each version is in the
[changelog](https://github.com/diwan-dev/diwan-database/blob/main/CHANGELOG.md). Each tagged version
also has a page on [GitHub Releases](https://github.com/diwan-dev/diwan-database/releases), with the
same notes and the release files.

## 0.8.0 (RELEASE_DATE)

Error codes, one config file and change events. This release has breaking changes; see the
[upgrade guide](upgrade.md). It adds:

- **Error codes:** every exception carries a stable code. See [Errors](errors.md).
- **Configuration:** one config file, `DatabaseConfigFile`. See [Configuration](configuration.md).
- **Change events:** events for changed tables, and hooks for changed rows. See
  [Connections](connections.md).
- **Models:** automatic eager loading, and a model stays on its connection. See
  [Relations](relations.md).
- **Fixes:** many fixes. See the changelog.
- **Security:** fixes for long names, mass assignment of `rowid` and `oid`, masked URLs, `:resource:`
  database settings and very long JSON numbers. Some are breaking.

## 0.7.0 (2026-12-08)

Diwan packages. There is nothing to change in your code; see the [upgrade guide](upgrade.md). It adds:

- **Dependencies:** `diwan-database` depends on `diwan-collections` 0.1.0 and `diwan-contracts` 0.1.0,
  and both are brought in automatically.
- **Arrayable:** `Row` and `Model` are `Arrayable<String, Object>`.
- **Result lists:** `findFirst(Predicate)`, `findLast`, `lastWhere`, `firstOrFail`, `sole`,
  `containsWhere`, `doesntContainWhere`, `isNotEmpty` and `search`.

## 0.6.0 (2026-12-07)

Results, transactions and connections. Code compiled against 0.5.x must be recompiled, and several
behaviours change; see the [upgrade guide](upgrade.md). It adds:

- **Results:** query reads return `Rows` and `Row`, and every result is an `Enumerable`. See
  [Query builder](query-builder.md).
- **Transactions:** thread-bound root transactions, an isolation level and read-only mode per
  transaction, and a retry for a lost read or `BEGIN`. See [Connections](connections.md).
- **Connections:** a read side for reads, a `RetryPolicy`, and an option to sanitize driver causes.
  See [Connections](connections.md).
- **Models:** composite primary keys, including relations and factories. See [Models](models.md).
- **Schema and migrations:** typed `check` constraints and migration groups. See
  [Schema](schema.md) and [Migrations](migrations.md).
- **Breaking:** the boolean search overloads are removed, and the generated SQL aliases are renamed.

## 0.5.0 (2026-11-13)

Model data. Nothing breaks. It adds:

- **Search:** a `SearchOptions` argument for the escaped search methods. The boolean
  `caseSensitive` overloads are deprecated and go in 0.6.0. See [Query builder](query-builder.md).
- **Casts:** collection and object casts, encrypted casts and a hashed cast (you supply the
  encrypter and the hasher), and binary UUID and ULID casts. See [Models](models.md).
- **Factories:** `Factory` and `Sequence` with states, relations and `recycle`. See
  [Factories](factories.md) and [Factory relations](factory-relations.md).

## 0.4.0 (2026-11-11)

Schema, migrations and test support. Code compiled against 0.3.x must be recompiled; see the
[upgrade guide](upgrade.md). It adds:

- **Schema:** inspection (`getColumns`, `hasColumns`, `getIndexListing`, `hasIndex`), partial and
  ordered indexes, `rawIndex`, temporary tables, table comments and `foreignIdFor`. See
  [Schema](schema.md).
- **Migrations:** SQLite and Android file databases are locked while migrating. See
  [Migrations](migrations.md).
- **Testing:** rollback mode can restart PostgreSQL identities; template mode gives each test its
  own database copy; `Schema.createDatabase` and `dropDatabaseIfExists`. See [Testing](testing.md).
- **Fixes:** PostgreSQL aborted transactions fail clearly; an Android deferred-key commit rolls
  back; `OffsetTime` values; `DiwanError.table()`. See [Errors](errors.md).

## 0.3.1 (2026-11-09)

A fix release for 0.3.0. Nothing breaks.

- **SQLite and Android:** `truncate` and `RefreshDatabase` truncate mode no longer fail on a table
  whose `restrictOnDelete()` key refers to itself. See [Query builder](query-builder.md).
- **PostgreSQL:** a restrict violation (SQL state 23001) is a `ForeignKeyViolationException` that
  names its constraint. See [Errors](errors.md).

## 0.3.0 (2026-11-09)

What apps built on 0.2.0 asked for. It adds:

- **Testing:** the new `diwan-database-testing` artifact with `RefreshDatabase` (rollback or
  truncate between tests) and database assertions. See [Testing](testing.md).
- **Decimals:** strict `Casts.decimal(precision, scale)`, `Casts.decimalText`, and `sumDecimal`.
- **Queries:** `whereContains`, `whereStartsWith`, `whereEndsWith` for user input; lock wait limits
  per transaction, per statement and per connection; `truncate` of many tables.
- **Schema:** table and view listing, `dropAllTables`, `dropAllViews` and `Migrator.fresh()`.
- **Errors:** constraint names, columns and stable `DWN-` error codes on driver failures.

Nothing breaks; see the [upgrade guide](upgrade.md) for the one message change.

## 0.2.0 (2026-11-08)

Fixes and additions that apps built on 0.1.0 asked for. It adds:

- **Schema:** column collation with a portable binary order, and foreign key names from
  `constrained(table, column, name)`.
- **Models:** `fillAndInsert` and its siblings, `whereBelongsTo`, a keyed `pluck`, and
  `Casts.instant()`.
- **SQLite:** the `transaction_mode` option, key-level row locks as no-ops, and `busy_timeout` on
  file databases.
- **Errors:** driver failure messages that name the kind Diwan recognised.

Nothing breaks; see the [upgrade guide](upgrade.md) for the four behaviour changes.

## 0.1.0 (first release, 2026-11-07)

The first public version. It brings:

- **Connections:** nested transactions with savepoints, pretend mode, the database manager with
  configuration, and a JDBC adapter that can join a Spring transaction.
- **Query builder:** reads, writes, joins, unions, pagination, cursors and row locks, with
  method names such as `where`, `orderBy` and `upsert`.
- **Schema builder:** tables, columns, indexes, foreign keys, checks and `change()`.
- **Migrations:** the migrator with batches, rollback, status, a migration lock on PostgreSQL and
  optional checksums.
- **Models:** casts, accessors, events, scopes, soft deletes and relations with eager loading, with
  no reflection.
- **Platforms:** Java 17 or later, Android 9 (API 28) or later; SQLite and PostgreSQL.

To move between versions, see the [upgrade guide](upgrade.md).
