# Upgrade guide

This page lists the changes between releases, with the steps to take.
Start from [Getting started](getting-started.md).

## 0.7.0 to 0.8.0

This release changes the exception types (breaking). Every Diwan error now carries a stable code. Read [Errors](errors.md) and the [Error codes](reference/error-codes.md) page.

- `diwan-database` 0.8.0 requires `diwan-contracts` 0.2.0, which holds `DiwanException`. Gradle and Maven bring it in with the database artifact.
- `DatabaseException` and `EloquentException` are removed. Catch `DiwanException` for every Diwan error, or one of the two roots: `DiwanDatabaseException` for package errors and `DiwanDatabaseDriverException` for driver failures (`QueryException` and its subclasses, `DriverException`).
- `DatabaseConfigException`, `InvalidCastException`, `MigrationChecksumException`, `MissingMigrationsException`, `ForeignKeysOffRequiredException`, `InvalidRelationException` and `UnregisteredModelException` no longer extend `IllegalArgumentException` or `IllegalStateException`. A `catch` of those JDK types no longer catches them; catch the exception itself or a root.
- Every message starts with its code, for example `diwan.database.MODEL_NOT_FOUND: ...`. Code that matches on the start of a message must change; read `errorCode().code()` instead.
- The message of `ModelNotFoundException` no longer lists the ids. It gives their count. Read the ids with `getIds()`.
- The constructors of `ForeignKeysOffRequiredException` and `MassAssignmentException` changed. The first takes the table and the message. The second takes the model class and the list of attribute names.
- `QueryException.error()` returns the `DiwanError` directly, so `((DriverException) e.getCause()).error()` becomes `e.error()`.
- Error codes were added: 275 `diwan.database.*` codes, plus `diwan.core.UNKNOWN` for a driver failure with no code of its own. They are listed on the [Error codes](reference/error-codes.md) page.
- Every error Diwan raised as a plain `IllegalArgumentException`, `IllegalStateException` or `UnsupportedOperationException` for misuse, configuration, state or environment is now a `DiwanDatabaseException` with a code. `catch (IllegalArgumentException | IllegalStateException e)` no longer sees them. Catch `DiwanException` or `DiwanDatabaseException` and read `errorCode()`. The JDK types that stay are listed under [Native Java exceptions](reference/error-codes.md#native-java-exceptions).
- A `Row` read that does not fit the asked type throws `ROW_VALUE_OUT_OF_RANGE` instead of `ArithmeticException`.
- An unreadable config file throws `CONFIG_READ_FAILED`, and a SQLite database file that cannot be created or deleted throws `DATABASE_FILE_FAILED`, instead of `UncheckedIOException`.
- A relation of the wrong type in a factory call throws `RELATION_TYPE_MISMATCH` instead of `ClassCastException`.
- BREAKING: `timezone` is now read for every driver, and models write and read date-times in it (see [Time zone](models.md#time-zone)). A PostgreSQL app that sets a non-UTC `timezone` now gets model timestamps written and read in that zone. To keep the old storage, override the model hook `timeZone()` to return `ZoneOffset.UTC`, or migrate the rows.
- SQLite and Android connections now check `timezone` and throw on a bad value.
- On PostgreSQL an offset such as `+03:00` now means UTC+3. It gave UTC-3 before.
- BREAKING: a lock wait that ran out now reports `DWN-TXN-0002`, not `DWN-TXN-0001`, and its code is `diwan.database.LOCK_WAIT_TIMEOUT`. This covers a busy SQLite database and a PostgreSQL lock timeout (SQL state `55P03`). `isConcurrencyFailure()` and the transaction retry are unchanged, so only code that matches the code itself is affected.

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
7. A root `afterCommit(...)` called from inside a transaction waits for the outermost commit instead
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
