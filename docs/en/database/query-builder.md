# Query builder

The query builder reads and writes rows through a chain of method calls. Every value you pass is
bound as a parameter, so the builder never puts your data into the SQL text.

## Get a builder

Ask the `DatabaseManager` for a `QueryFactory`. It is built from the connection's configuration, so your code never names a driver class and switching the database is a configuration change. Call `table(...)` on it to start a query.

=== "Java"

    ```java
    import org.aristonis.diwan.database.query.QueryFactory;

    QueryFactory query = manager.query();            // the default connection
    QueryFactory cache = manager.query("cache");     // a connection from your own copy of the config file
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.database.query.QueryFactory

    val query = manager.query()            // the default connection
    val cache = manager.query("cache")     // a connection from your own copy of the config file
    ```

`manager` is the `DatabaseManager` from [Connections and transactions](connections.md). A builder is not thread-safe. `clone()` gives an independent copy. The examples on this page call the factory `query`.

Without a manager, take the factory from the grammar module of your database:

=== "Java"

    ```java
    QueryFactory query = SQLiteQuery.of(connection);       // SQLite, and Android through the same grammar
    // QueryFactory query = PostgresQuery.of(connection);  // PostgreSQL
    ```

=== "Kotlin"

    ```kotlin
    val query = SQLiteQuery.of(connection)       // SQLite, and Android through the same grammar
    // val query = PostgresQuery.of(connection)  // PostgreSQL
    ```

Inside a transaction, call `query.on(c)` so the work runs on the transaction, as the row locks example below does. On Android, see [Android](android.md).

## Select and filter

=== "Java"

    ```java
    Rows rows = query.table("orders")
            .select("id", "total")
            .where("status", "open")
            .where("total", ">", 1000)
            .orWhere("priority", true)
            .whereIn("region", List.of("eu", "us"))
            .whereNotNull("customer_id")
            .orderByDesc("id")
            .limit(10)
            .get();

    Optional<Row> one = query.table("users").find(7);
    Optional<Object> email = query.table("users").where("id", 7).value("email");
    boolean any = query.table("orders").where("status", "open").exists();
    ```

=== "Kotlin"

    ```kotlin
    val rows = query.table("orders")
        .select("id", "total")
        .where("status", "open")
        .where("total", ">", 1000)
        .orWhere("priority", true)
        .whereIn("region", listOf("eu", "us"))
        .whereNotNull("customer_id")
        .orderByDesc("id")
        .limit(10)
        .get()

    val one = query.table("users").find(7)
    val email = query.table("users").where("id", 7).value("email")
    val any = query.table("orders").where("status", "open").exists()
    ```

`get()` returns [`Rows`](#result-rows). Other filters include `whereBetween`, `whereLike`,
`whereContains` (see below), `whereColumn`, `whereAny`, `whereAll`, `whereNone`, grouped conditions
with `where(q -> ...)`, and `groupBy` with `having`. `toSql()` and `getBindings()` show what a builder will run.

`where(column, operator, value)` accepts only the operators the connection's database supports.
Operators match ignoring the case of ASCII letters and are written in lower case.

- SQLite: `=`, `<`, `>`, `<=`, `>=`, `<>`, `!=`, `like`, `not like`, `is`, `is not`, `&`, `|`, `<<`, `>>`.
- PostgreSQL: `=`, `<`, `>`, `<=`, `>=`, `<>`, `!=`, `like`, `not like`, `between`, `ilike`,
  `not ilike`, `~`, `~*`, `!~`, `!~*`, `similar to`, `not similar to`, `~~*`, `!~~*`, `&`, `|`, `<<`,
  `>>`, `&&`, `@>`, `<@`, `||`, `-`, `@@`, `#-`, `is distinct from`, `is not distinct from`.

An operator the database does not support, or an unknown one, is refused with
`diwan.database.INVALID_WHERE_OPERATOR` before the clause is added. This holds for `where` with three
arguments, `whereColumn`, join `on`, `having`, the date wheres, `whereAll`, `whereAny`, `whereNone`,
subquery forms and `whereRowValues`. `where("total", "=>", 10)` therefore throws; it does not compare
`total` with the text `=>`. `where(column, value)` is unchanged.

A `null` value goes only with `=`, `<>` and `!=`; in `where` they write `is null` and `is not null`. Any other
operator with `null` throws `INVALID_WHERE_OPERATOR`. `<=>` is not an operator: use
`whereNullSafeEquals`. On PostgreSQL, a `where` or `having` with `&` or `|` is written as
`(column op ?) <> 0`, so it runs on `smallint`, `integer` and `bigint` columns.

### Empty lists

An empty `whereIn` list matches no row (`0 = 1`). An empty `whereNotIn` list matches every row
(`1 = 1`). That is the right answer for "every row except none", but in a delete it
removes everything the other conditions select. Make sure an empty list really means "none" and not
"not loaded":

=== "Java"

    ```java
    // "delete the task's alarms except these": with keep empty, every alarm of the task goes
    query.table("alarms").where("task_id", taskId).whereNotIn("id", keep).delete();
    ```

=== "Kotlin"

    ```kotlin
    // "delete the task's alarms except these": with keep empty, every alarm of the task goes
    query.table("alarms").where("task_id", taskId).whereNotIn("id", keep).delete()
    ```

Date wheres (`whereDate`, `whereMonth` and the others) are for text date columns. On an instant
column use `whereInstantBetween(column, from, to)`.

### Row values

`whereRowValues(columns, operator, values)` compares a row of columns with a row of values, and
`orWhereRowValues` joins with OR. It suits keyset comparisons. The model query builder has both too.

=== "Java"

    ```java
    query.table("events").whereRowValues(List.of("year", "seq"), ">", List.of(2026, 41)).get();
    // where (year, seq) > (?, ?)
    posts.query().whereRowValues(List.of("year", "seq"), ">", List.of(2026, 41)).get();   // on a model
    ```

=== "Kotlin"

    ```kotlin
    query.table("events").whereRowValues(listOf("year", "seq"), ">", listOf(2026, 41)).get()
    posts.query().whereRowValues(listOf("year", "seq"), ">", listOf(2026, 41)).get()   // on a model
    ```

## Result rows

`get()` returns `Rows`; `first()` and `find(id)` return `Optional<Row>`. A `Row` is one read-only result
row with typed getters:

=== "Java"

    ```java
    Rows rows = query.table("users").select("id", "name").get();
    for (Row row : rows) {
        long id = row.getLong("id");
        String name = row.getString("name");
    }

    Map<String, Object> plain = rows.get(0).toMap();     // one row as a plain map
    List<Map<String, Object>> plainRows = rows.toMaps(); // every row as a plain map
    List<Object> names = rows.values("name");

    Map<Long, Row> byId = rows.toMap(r -> r.getLong("id"));
    EnumerableMap<Object, EnumerableList<Row>> byRole = rows.groupBy(r -> r.get("role"));
    ```

=== "Kotlin"

    ```kotlin
    val rows = query.table("users").select("id", "name").get()
    for (row in rows) {
        val id = row.getLong("id")
        val name = row.getString("name")
    }

    val plain = rows[0].toMap()          // one row as a plain map
    val plainRows = rows.toMaps()        // every row as a plain map
    val names = rows.values("name")

    val byId = rows.toMap { it.getLong("id") }
    val byRole = rows.groupBy { it.get("role") }
    ```

- A `Row` is read-only. Its columns keep the select order, and `columns()` lists them.
- A column that is not in the row throws `DiwanDatabaseException`; `has(column)` checks first.
- An SQL `NULL` reads as `null` from every getter.
- The numeric getters widen across the integer classes, so `getLong` reads an `INTEGER`, a `BIGINT` or a
  `NUMERIC` without a fraction, whatever class the driver returned. A value that does not fit throws
  `DiwanDatabaseException`, and a value of another kind (a text read with `getLong`) throws
  `DiwanDatabaseException`. The messages name the column and the Java types, never the value.
- `get(column)` returns the raw value, and `get(column, Class)` reads it as that type.
- `Rows` is an `EnumerableList<Row>`: a read-only `List<Row>` that is also an `Enumerable<Row>`. Its helpers are
  `values(column)` (one column of every row), `keyed(keyColumn, valueColumn)` (a map from one column to another),
  `toMaps()`, `toList()`, `toSet()`, `toMap(key)`, `groupBy(key)`, `stream()` and `count()`. `pluck(column)` and
  `values(column)` return an `EnumerableList<Object>`. The results are unmodifiable, and any change through the
  list throws `UnsupportedOperationException`.
- `groupBy(key)` returns a read-only `EnumerableMap` from each key to an `EnumerableList` of its items. Keys keep
  the order in which they first appear.
- `Row.of(map)` and `Rows.of(list)` build them from plain maps, which suits tests.
- `Enumerable.findFirst()` returns the first element as an `Optional`. It is empty when there is no element, and
  also when the first element is `null`.
- In Kotlin, `Rows`, `ModelCollection` and the `pluck`, `values` and `modelKeys` lists have their own `count()`,
  which returns a `Long` (a class's own method is used before the standard one). Use `size` for an `Int`.
  Kotlin's `first()` and `firstOrNull()` on these lists work as before.
- `lazy*` and `lazyById*` return an `Enumerable<Row>`. Each loop or conversion runs the query again from the
  first page.
- `cursor()` returns a `QueryCursor`, an `Enumerable` that is read once. Any one method (`toList`, `count`,
  `isEmpty`, `findFirst`, and so on) is that single read, and `isEmpty()` and `findFirst()` close the cursor. So
  `if (!cursor.isEmpty()) cursor.toList()` throws.

=== "Java"

    ```java
    Map<Long, Row> byId = query.table("users").orderBy("id").lazy(1000)
        .toMap(r -> r.getLong("id"));

    try (QueryCursor<Row> cursor = query.table("users").orderBy("id").cursor()) {
        List<Row> all = cursor.toList();   // the single read
    }
    ```

=== "Kotlin"

    ```kotlin
    val byId = query.table("users").orderBy("id").lazy(1000)
        .toMap { it.getLong("id") }

    query.table("users").orderBy("id").cursor().use { cursor ->
        val all = cursor.toList()   // the single read
    }
    ```

## Searching user input

`whereContains`, `whereStartsWith` and `whereEndsWith` find text that a user typed. They always
treat the text as literal: `%`, `_` and `!` match themselves, never as wildcards.

=== "Java"

    ```java
    Rows rows = query.table("users")
            .whereContains("name", userInput)            // the name holds the input, as typed
            .orWhereStartsWith("email", prefix)
            .whereNotEndsWith("email", ".test", SearchOptions.caseSensitive())    // case-sensitive
            .get();
    ```

=== "Kotlin"

    ```kotlin
    val rows = query.table("users")
        .whereContains("name", userInput)            // the name holds the input, as typed
        .orWhereStartsWith("email", prefix)
        .whereNotEndsWith("email", ".test", SearchOptions.caseSensitive())    // case-sensitive
        .get()
    ```

Each method takes `(column, value)` or `(column, value, options)`. The options default to
`SearchOptions.DEFAULT`, a case-insensitive match; `SearchOptions.caseSensitive()` makes the match
respect case. Each anchor has four forms: `whereContains`, `orWhereContains`,
`whereNotContains` and `orWhereNotContains`, and the same for `StartsWith` and `EndsWith`.

- A `null` value throws `DiwanDatabaseException`.
- An empty value matches every row whose column is not null, because every text starts and ends
  with the empty text. A null column never matches.

The value is bound as one parameter. Diwan escapes it first, with `!` as the escape character:
`!` becomes `!!`, then `%` and `_` gain a `!` in front. The SQL depends on the database:

| Database | Default options | `SearchOptions.caseSensitive()` |
|---|---|---|
| PostgreSQL | `col::text ilike ? escape '!'` | `col::text like ? escape '!'` |
| SQLite | `col like ? escape '!'` | `col glob ?` |

SQLite's GLOB has no escape character, so the case-sensitive form wraps `*`, `?` and `[` in
brackets, which makes each one match itself.

Notes:

- SQLite's default match folds case for ASCII letters only, so `É` does not match `é` there.
- SQLite does not use an index for `LIKE` with an `ESCAPE` clause. A case-sensitive
  `whereStartsWith` uses `GLOB` instead, which can use an index on a column with the `BINARY`
  collation.
- On PostgreSQL, a case-sensitive `whereStartsWith` can use a `text_pattern_ops` index on a text
  column. `ilike` cannot use a plain B-tree index; on a large table, a `pg_trgm` GIN index
  (`create index ... using gin (col gin_trgm_ops)`) serves contains, starts-with and ends-with in
  both case modes. The column is compared as `col::text`, so an index on a non-text column does not
  match.

### whereLike stays raw

With `whereLike` the pattern is raw LIKE syntax, so `%` and `_` are wildcards and
nothing is escaped. Use it for patterns that you write yourself. Do not pass user input to
`whereLike`, not even with `%` added around it. Use `whereContains`, `whereStartsWith` or
`whereEndsWith` for that.

=== "Java"

    ```java
    query.table("users").whereLike("name", "A%");   // names that start with A, as written
    ```

=== "Kotlin"

    ```kotlin
    query.table("users").whereLike("name", "A%")   // names that start with A, as written
    ```

## Joins, subqueries and unions

=== "Java"

    ```java
    Rows rows = query.table("orders")
            .join("customers", "customers.id", "=", "orders.customer_id")
            .leftJoinSub(query.table("payments").selectRaw("order_id, sum(amount) as paid")
                    .groupBy("order_id"), "p", "p.order_id", "=", "orders.id")
            .whereExists(q -> q.from("notes").whereColumn("notes.order_id", "orders.id"))
            .select("orders.id", "customers.name", "p.paid")
            .get();

    List<Object> ids = query.table("orders").select("id").where("status", "open")
            .union(query.table("archived_orders").select("id"))
            .orderByDesc("id")
            .limit(20)
            .pluck("id");
    ```

=== "Kotlin"

    ```kotlin
    val rows = query.table("orders")
        .join("customers", "customers.id", "=", "orders.customer_id")
        .leftJoinSub(query.table("payments").selectRaw("order_id, sum(amount) as paid")
            .groupBy("order_id"), "p", "p.order_id", "=", "orders.id")
        .whereExists { q -> q.from("notes").whereColumn("notes.order_id", "orders.id") }
        .select("orders.id", "customers.name", "p.paid")
        .get()

    val ids = query.table("orders").select("id").where("status", "open")
        .union(query.table("archived_orders").select("id"))
        .orderByDesc("id")
        .limit(20)
        .pluck("id")
    ```

A subquery is copied when you attach it, so changing it afterward does not change the outer query.
A right join needs SQLite 3.39 or later, which Android 14 (API 34) and later ship. Older Android
SQLite reports its own error as a `QueryException`.

## Aggregates

=== "Java"

    ```java
    long total = query.table("orders").count();
    Number revenue = query.table("orders").sum("total");          // 0 when there are no rows
    Optional<Object> biggest = query.table("orders").max("total");
    Optional<Number> mean = query.table("orders").avg("total");
    ```

=== "Kotlin"

    ```kotlin
    val total = query.table("orders").count()
    val revenue = query.table("orders").sum("total")          // 0 when there are no rows
    val biggest = query.table("orders").max("total")
    val mean = query.table("orders").avg("total")
    ```

### Exact decimal sums

`sum` returns a `Number`. When the sum must not round, use `sumDecimal`, which returns a `BigDecimal` at the scale you give:

=== "Java"

    ```java
    BigDecimal paid = query.table("payments").sumDecimal("amount", 2);                       // HALF_UP
    BigDecimal net = query.table("payments").sumDecimal("amount", 2, RoundingMode.HALF_EVEN);
    ```

=== "Kotlin"

    ```kotlin
    val paid = query.table("payments").sumDecimal("amount", 2)                      // HALF_UP
    val net = query.table("payments").sumDecimal("amount", 2, RoundingMode.HALF_EVEN)
    ```

- On PostgreSQL the sum is exact.
- On SQLite `SUM` is a double that Diwan rounds back to the scale. That is fine for normal totals and approximate for very large ones (millions of large values).
- No rows gives zero at the scale (`0.00`).
- The Eloquent builder has the same methods through `query()`.

## Insert, update and delete

=== "Java"

    ```java
    Object id = query.table("users").insertGetId(Map.of("email", "ada@example.com"));
    query.table("users").insert(List.of(Map.of("email", "a@x"), Map.of("email", "b@x")));
    query.table("users").where("id", id).update(Map.of("email", "ada@example.org"));
    query.table("posts").where("id", 3).increment("views");
    query.table("users").where("id", id).delete();
    query.table("archive").insertUsing(List.of("id", "total"),
            q -> q.from("orders").select("id", "total").where("status", "closed"));
    ```

=== "Kotlin"

    ```kotlin
    val id = query.table("users").insertGetId(mapOf("email" to "ada@example.com"))
    query.table("users").insert(listOf(mapOf("email" to "a@x"), mapOf("email" to "b@x")))
    query.table("users").where("id", id).update(mapOf("email" to "ada@example.org"))
    query.table("posts").where("id", 3).increment("views")
    query.table("users").where("id", id).delete()
    query.table("archive").insertUsing(listOf("id", "total")) { q ->
        q.from("orders").select("id", "total").where("status", "closed")
    }
    ```

To empty several tables at once, call `truncate` on the factory:

=== "Java"

    ```java
    query.truncate(List.of("posts", "comments"));          // empty them, restart identities
    query.truncate(List.of("users"), true);                // cascade: also empty tables that refer to users
    ```

=== "Kotlin"

    ```kotlin
    query.truncate(listOf("posts", "comments"))          // empty them, restart identities
    query.truncate(listOf("users"), true)                // cascade: also empty tables that refer to users
    ```

An empty list runs nothing; a null or blank name throws. On PostgreSQL this is one `truncate ... restart identity` statement, and `cascade` is the native one. On SQLite and Android the rows are deleted children first, with the usual key actions (`cascadeOnDelete()`, `nullOnDelete()`). A `restrictOnDelete()` key between listed tables, a table that refers to itself included, is checked row by row, so outside a transaction those deletes run with foreign key enforcement switched off; no key action runs then, and before the commit any row outside the emptied tables that still points at one of them fails the truncate and undoes it. Inside a transaction SQLite cannot switch enforcement off, and a restrict key that refers to its own table still fails. `cascade` is emulated: every table that refers to the listed ones, directly or through other tables, is emptied too, children first, as PostgreSQL does; the emulation follows only tables that carry the connection prefix. The matching `sqlite_sequence` rows are reset, and a database that has no `sqlite_sequence` table is handled. Truncating one table with the builder is unchanged.

To set the identity and `serial` counters of some tables back without emptying them, call `restartIdentities` on the factory:

=== "Java"

    ```java
    query.restartIdentities(List.of("users", "posts"));
    ```

=== "Kotlin"

    ```kotlin
    query.restartIdentities(listOf("users", "posts"))
    ```

The next insert gets the id that follows the highest committed id, or the start value of an empty table. PostgreSQL never rolls a counter change back, so the reset stays even if the surrounding transaction is undone. An empty list runs nothing; a null or blank name throws. Only PostgreSQL sends anything, and it needs version 10 or later; SQLite and Android do nothing, because their counter rolls back with the rows. A sequence that no column of the tables owns is left alone. The rows are not touched. Call it only when no other session is writing to the tables: the counter can move back below an id that another open transaction already holds, and that transaction then fails on a duplicate key. For tests, see [Testing](testing.md#restart-identities).

An update or delete may join other tables. On SQLite that needs a table with a rowid. Writes need a
table, not a subquery or raw `from`.

### Keys, `orWhere` and clauses a write cannot carry

`find`, `delete(id)`, `chunkById`, `lazyById`, `cursorPaginate` and `updateOrInsert` apply their key condition to everything written before it: after `where(a).orWhere(b)` they match `(a or b) and key`. The model query builder does the same, also in `findMany`, `firstOrNew`, `firstOrCreate` and `createOrFirst`. An `or` written inside the text of `whereRaw` is not bracketed, so put your own parentheses around it.

Without a limit or a join, `delete` and `update` throw `diwan.database.UNSUPPORTED_WRITE_CLAUSE` for an offset above 0, `groupBy`, `having` or a union, and change no row. `orderBy` alone and `offset(0)` are accepted. To skip rows with an offset, add a limit. For the other clauses, move them into a `whereIn` subquery:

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

### insertOrIgnore, upsert and updateOrInsert

=== "Java"

    ```java
    query.table("users").insertOrIgnore(rows);                       // skips rows that break a unique key
    query.table("users").upsert(rows, List.of("email"));             // updates every column of the first row
    query.table("users").upsert(rows, List.of("email"), List.of("name"));
    query.table("users").upsert(rows, List.of("email"),
            Map.of("votes", Expression.raw("users.votes + 1")));
    query.table("users").updateOrInsert(Map.of("email", "a@x"), Map.of("name", "A"));
    ```

=== "Kotlin"

    ```kotlin
    query.table("users").insertOrIgnore(rows)                        // skips rows that break a unique key
    query.table("users").upsert(rows, listOf("email"))              // updates every column of the first row
    query.table("users").upsert(rows, listOf("email"), listOf("name"))
    query.table("users").upsert(rows, listOf("email"),
        mapOf("votes" to Expression.raw("users.votes + 1")))
    query.table("users").updateOrInsert(mapOf("email" to "a@x"), mapOf("name" to "A"))
    ```

- `insertOrIgnore` returns the number of rows inserted. On SQLite it also skips a row that fails a
  `not null` or `check` constraint, not only a unique one.
- `upsert` needs a unique index on exactly the columns in `uniqueBy`, or the database refuses it.
  It needs SQLite 3.24 or later (Android API 30 and up). Older versions throw
  `DiwanDatabaseException` before any SQL runs.
- With two rows that share a unique key, SQLite applies them in order and the last wins. PostgreSQL
  refuses the statement. Remove duplicates first.
- An empty update list leaves a conflicting row as it is.
- `updateOrInsert` reads, then writes, so it is not atomic. Two callers can both insert. Use
  `upsert` on a unique index when that matters.
- `insertOrIgnore` and `upsert` send all rows in one statement. Rows times columns must stay under
  the driver's binding limit: 999 on SQLite before 3.32, 32766 on SQLite 3.32 and later, 65535 on
  PostgreSQL. Split larger batches yourself, inside a transaction when they must succeed together.

**Note:** on a table watched by a [row change hook](connections.md#row-changes), a write must not set a key column, so leave the key out of the update columns of `upsert`.

## Row locks

=== "Java"

    ```java
    connection.transaction(c -> {
        var accounts = query.on(c).table("accounts").where("id", 1).lockForUpdate().get();
        var jobs = query.on(c).table("jobs")
                .lock(LockStrength.UPDATE, LockWait.SKIP_LOCKED).limit(10).get();
        return null;
    });
    ```

=== "Kotlin"

    ```kotlin
    connection.transaction { c ->
        val accounts = query.on(c).table("accounts").where("id", 1).lockForUpdate().get()
        val jobs = query.on(c).table("jobs")
            .lock(LockStrength.UPDATE, LockWait.SKIP_LOCKED).limit(10).get()
        null
    }
    ```

`lockForUpdate()` and `sharedLock()` are shortcuts for `lock(LockStrength.UPDATE)` and
`lock(LockStrength.SHARE)`. There is no raw string lock.

- PostgreSQL needs a transaction for a locked select and throws `DiwanDatabaseException` outside one.
  Run the query on the connection the `transaction(...)` callback gives you.
- SQLite has no row locks. Every strength (`UPDATE`, `SHARE`, `NO_KEY_UPDATE` and `KEY_SHARE`) writes
  nothing there: SQLite locks the whole database, and only at a transaction's first write. `NOWAIT` and
  `SKIP_LOCKED` throw `DiwanDatabaseException`. Code that relies on a lock for mutual
  exclusion is safe only on PostgreSQL.
- Aggregates, `exists` and the count behind `paginate` leave the lock out. A union with a lock is
  refused.

### Timed lock

=== "Java"

    ```java
    connection.transaction(c -> {
        var row = query.on(c).table("accounts").where("id", 1)
                .lock(LockStrength.UPDATE, Duration.ofSeconds(2)).first();
        return row;
    });
    ```

=== "Kotlin"

    ```kotlin
    connection.transaction { c ->
        val row = query.on(c).table("accounts").where("id", 1)
            .lock(LockStrength.UPDATE, Duration.ofSeconds(2)).first()
        row
    }
    ```

`lock(strength, Duration)` waits at most that long for the row lock, then throws a `QueryException` with `isConcurrencyFailure()` true.

- PostgreSQL only. It needs an open transaction and throws `DiwanDatabaseException` outside one. SQLite and Android throw `DiwanDatabaseException`.
- It applies to that statement only. Diwan restores the earlier `lock_timeout` after the statement.
- On a locking cursor the limit holds only while the cursor opens. Later fetches are not bounded.
- A statement limit wins over a transaction `lockWait` and the `lock_wait` configuration key. See [Connections](connections.md#lock-wait).

## Pagination

=== "Java"

    ```java
    LengthAwarePage page = query.table("orders").orderBy("id").paginate(20, 3);   // per page, page number
    long total = page.total();
    SimplePage simple = query.table("orders").orderBy("id").simplePaginate(20, 3);
    boolean more = simple.hasMorePages();

    CursorPage first = query.table("orders").orderByDesc("created_at").orderBy("id").cursorPaginate(20);
    String token = first.nextCursor().map(Cursor::encode).orElse(null);           // send to the client
    if (token != null) {                                                          // null on the last page
        CursorPage next = query.table("orders").orderByDesc("created_at").orderBy("id")
                .cursorPaginate(20, Cursor.decode(token));
    }
    ```

=== "Kotlin"

    ```kotlin
    val page = query.table("orders").orderBy("id").paginate(20, 3)   // per page, page number
    val total = page.total()
    val simple = query.table("orders").orderBy("id").simplePaginate(20, 3)
    val more = simple.hasMorePages()

    val first = query.table("orders").orderByDesc("created_at").orderBy("id").cursorPaginate(20)
    val token = first.nextCursor().map { it.encode() }.orElse(null)   // send to the client
    if (token != null) {   // null on the last page
        val next = query.table("orders").orderByDesc("created_at").orderBy("id")
            .cursorPaginate(20, Cursor.decode(token))
    }
    ```

`cursorPaginate` needs an `orderBy` and should order by columns that are never null, since a null
can make it skip rows. With two or more order columns and a cursor, a plain bound on the first column is added so the database can use an index on deep pages; it matches no extra rows. Cursor tokens are not signed. A forged token cannot inject SQL, but it can
ask for any rows the query already allows.

A token is URL-safe text. Keep it opaque: pass it back as you received it. Its first line gives the
direction (`d=next` or `d=prev`), and there is no version line. A token that is malformed, too long
or has no direction makes `Cursor.decode` throw `DiwanDatabaseException`.

A held cursor session is single-threaded. While a cursor is open on a session, any other statement on
that session fails with `DiwanDatabaseException`, and opening a second cursor there fails the same
way. Do not use one held session from two threads at once; give each thread its own session.

A cursor value can be `null`, a string, a number, a boolean, a `UUID`, an `Instant`, or a `LocalDate`, `LocalTime`, `LocalDateTime`, `OffsetDateTime` or `OffsetTime`, so a PostgreSQL `timetz` column works as an order column.

When a sort column comes from a user, check it against a fixed list before it reaches the builder:

=== "Java"

    ```java
    private static final Set<String> SORTABLE = Set.of("created_at", "total", "id");

    String column = SORTABLE.contains(requested) ? requested : "id";
    query.table("orders").orderBy(column).orderBy("id").cursorPaginate(20);
    ```

=== "Kotlin"

    ```kotlin
    val sortable = setOf("created_at", "total", "id")

    val column = if (requested in sortable) requested else "id"
    query.table("orders").orderBy(column).orderBy("id").cursorPaginate(20)
    ```

Column and direction names are quoted as identifiers, not bound as values, so an allowlist is your
job.

## Reading large tables

=== "Java"

    ```java
    // Offset batches. Return false to stop. Needs an order.
    query.table("orders").orderBy("id").chunk(500, rows -> { rows.forEach(this::recalculate); return true; });

    // Key batches. Safe when rows change during the loop.
    query.table("orders").where("status", "open").chunkById(500, rows -> { /* ... */ return true; });

    // One page per step, no connection held between pages.
    for (Row row : query.table("orders").orderBy("id").lazy(1000)) {
        export(row);
    }

    // Streams rows from one open statement.
    try (QueryCursor<Row> rows = query.table("orders").orderBy("id").cursor()) {
        for (Row row : rows) {
            export(row);
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    // Offset batches. Return false to stop. Needs an order.
    query.table("orders").orderBy("id").chunk(500) { rows -> rows.forEach { recalculate(it) }; true }

    // Key batches. Safe when rows change during the loop.
    query.table("orders").where("status", "open").chunkById(500) { rows -> /* ... */ true }

    // One page per step, no connection held between pages.
    for (row in query.table("orders").orderBy("id").lazy(1000)) {
        export(row)
    }

    // Streams rows from one open statement.
    query.table("orders").orderBy("id").cursor().use { rows ->
        for (row in rows) {
            export(row)
        }
    }
    ```

`chunk` pages by offset, so rows inserted or deleted during the loop can be skipped or read twice.
Use `chunkById` or `lazyById` for a table that changes. On Android the cursor refills its window by
running the query again, so prefer those two there too.

Always open a `QueryCursor` in try-with-resources. One that is neither read to the end nor closed
keeps its pooled connection for good, and a few of them can exhaust the pool. On PostgreSQL it also
leaves the server session idle in a transaction, which blocks vacuum. On SQLite it holds a read
lock, so another connection's write waits or fails as busy. Inside a transaction no other
statement runs on the connection until the cursor closes.

`iterator()` and `stream()` share one single use, and a second call throws
`DiwanDatabaseException`. Closing the stream closes the cursor, so keep it in try-with-resources:

=== "Java"

    ```java
    try (Stream<Row> rows = query.table("orders").orderBy("id").cursor().stream()) {
        rows.limit(10).forEach(this::export);
    }
    ```

=== "Kotlin"

    ```kotlin
    query.table("orders").orderBy("id").cursor().stream().use { rows ->
        rows.limit(10).forEach { export(it) }
    }
    ```

On Android a cursor works only on the thread that opened it.

## Raw expressions

`selectRaw`, `whereRaw`, `orderByRaw`, `groupByRaw`, `havingRaw`, `fromRaw` and `Expression.raw` write
SQL exactly as you give it. Put values in the bindings list, never in the string.

=== "Java"

    ```java
    query.table("orders").whereRaw("total > ? and status = ?", List.of(100, status)).get();
    // Never: whereRaw("status = '" + status + "'")
    ```

=== "Kotlin"

    ```kotlin
    query.table("orders").whereRaw("total > ? and status = ?", listOf(100, status)).get()
    // Never: whereRaw("status = '" + status + "'")
    ```

Build raw SQL from constants. The SQL text itself must never come from user input.

Next: [Schema builder](schema.md), [Models](models.md).

## Method reference

Public methods that the sections above do not cover, one row per method name (overloads share a row).

| Method | On | What it does | Example |
|---|---|---|---|
| `addBinding` `addBindings` `setBindings` `getRawBindings` | `Builder` | Reads or changes the bound values by bucket, a `BindingType` (`SELECT`, `FROM`, `JOIN`, `WHERE`, `GROUP_BY`, `HAVING`, `ORDER`, `UNION`, `UNION_ORDER`). `addBinding` and `addBindings` append, `setBindings` replaces a bucket, `getRawBindings` returns a `Map<BindingType, List<Object>>` of all buckets. | `q.addBinding(5, BindingType.WHERE)` |
| `addSelect` `selectSub` | `Builder` | Adds to the select list: plain columns (`addSelect(columns...)`) or a subquery under an alias, with the alias first in `addSelect(as, query)` and last in `selectSub(query, as)`. | `q.selectSub(sub, "post_count")` |
| `distinct` | `Builder` | Makes the query return only distinct rows. | `q.distinct().select("city")` |
| `average` `min` | `Builder` | `average` is an alias of `avg`. `min` returns the smallest value of a column. | `q.min("price")` |
| `first` | `Builder` | Runs the query limited to one row, on a copy, and returns that row. | `q.where("id", 1).first()` |
| `doesntExist` | `Builder` | Returns whether no row matches. | `q.where("email", e).doesntExist()` |
| `each` `eachById` `chunkMap` | `Builder` | Hand rows to a callback or map them page by page: `each` reads 1000 rows per page, `eachById` pages by id, `chunkMap` maps every row and returns the results. | See [Reading large tables](#reading-large-tables) |
| `chunkByIdDesc` `lazyByIdDesc` | `Builder` | Read id pages from the highest id down, as a chunk callback (`chunkByIdDesc`) or a lazy iterable (`lazyByIdDesc`). | See [Reading large tables](#reading-large-tables) |
| `forPage` `forPageAfterId` `forPageBeforeId` | `Builder` | Select one page of rows. `forPage` uses offset and limit, `forPageAfterId` takes ids above the last one (lowest first), `forPageBeforeId` takes ids below it (highest first). | `q.forPage(2, 15)` |
| `getCountForPagination` | `Builder` | Counts the rows all pages would show together, on a copy so the builder is unchanged. | See [Pagination](#pagination) |
| `crossJoin` `crossJoinSub` `leftJoin` `leftJoinWhere` `rightJoin` `rightJoinSub` `rightJoinWhere` `joinSub` `joinWhere` | `Builder` | More join forms: `crossJoin` without conditions, `leftJoin` and `rightJoin` on two columns, the `...Sub` forms on a subquery, and the `...Where` forms compare a column with a bound value. | `q.leftJoin("posts", "users.id", "=", "posts.user_id")` |
| `fromSub` `getFrom` | `Builder` | `fromSub` reads from a subquery under an alias. `getFrom` returns the table. | `q.fromSub(sub, "recent")` |
| `unionAll` | `Builder` | Joins a query with `union all`, which keeps duplicate rows. | See [Joins, subqueries and unions](#joins-subqueries-and-unions) |
| `hasJoins` `newQuery` | `Builder`, `JoinClause` | `hasJoins` tells whether the query has joins. `newQuery` returns a new empty builder on the same connection, grammar and processor. | `q.newQuery().table("posts")` |
| `getConnection` `connection` `grammar` `getGrammar` `processor` `getProcessor` | `Builder`, `QueryFactory` | Return the parts a query runs on: the connection, the grammar that compiles SQL, and the processor that shapes results. On `QueryFactory` they are the factory's own. | `q.getGrammar()` |
| `query` | `QueryFactory` | Starts a query without a table, for example for `selectRaw("1")`. | `factory.query().selectRaw("1")` |
| `decrement` `decrementEach` `incrementEach` | `Builder` | `decrement` subtracts 1 (or an amount) from a column of the matching rows. `incrementEach` and `decrementEach` change several columns at once. | `q.where("id", 1).decrement("stock")` |
| `insertOrIgnoreUsing` | `Builder` | Inserts the rows a subquery returns and skips rows that break a unique or primary key constraint. | See [insertOrIgnore, upsert and updateOrInsert](#insertorignore-upsert-and-updateorinsert) |
| `truncate` | `Builder` | Empties the table. | `q.table("logs").truncate()` |
| `latest` `oldest` | `Builder` | Order by `created_at`, newest first (`latest`) or oldest first (`oldest`). | `q.latest()` |
| `inRandomOrder` | `Builder` | Orders randomly. | `q.inRandomOrder().limit(1)` |
| `reorder` `reorderDesc` | `Builder` | `reorder` removes every order and its bindings, including the orders of a union. `reorderDesc` replaces every order with one column, descending. | `q.reorder("id")` |
| `offset` `skip` `take` | `Builder` | `offset` skips rows (a negative value means zero). `skip` is an alias of `offset`, and `take` is an alias of `limit`. | `q.skip(10).take(5)` |
| `toRawSql` | `Builder` | `toRawSql` compiles the query with its bindings written in as literals, for display and logging only. | `q.where("id", 1).toRawSql()` |
| `whereNot` `orWhereNot` | `Builder` | A negated condition comparing a column with a value using `=` (`orWhereNot` joins with OR). | `q.whereNot("status", "draft")` |
| `whereNull` `orWhereNull` | `Builder`, `JoinClause` | Condition that each column is null (`orWhereNull` joins with OR). | `q.whereNull("deleted_at")` |
| `whereNotNull` `orWhereNotNull` | `Builder` | Condition that each column is not null (`orWhereNotNull` joins with OR). | `q.whereNotNull("email")` |
| `whereNotIn` `orWhereIn` `orWhereNotIn` | `Builder` | IN and NOT IN conditions, here on the rows of a subquery, with the `or` forms. | `q.orWhereIn("id", sub)` |
| `whereNotBetween` `orWhereBetween` `orWhereNotBetween` | `Builder` | BETWEEN and NOT BETWEEN a pair of values, with the `or` forms. | `q.whereNotBetween("age", List.of(18, 65))` |
| `whereBetweenColumns` `whereNotBetweenColumns` `orWhereBetweenColumns` `orWhereNotBetweenColumns` | `Builder` | A column is (or is not) between two other columns, with the `or` forms. | `q.whereBetweenColumns("price", List.of("min", "max"))` |
| `whereValueBetween` `whereValueNotBetween` `orWhereValueBetween` `orWhereValueNotBetween` | `Builder` | A value is (or is not) between two columns, with the `or` forms. | `q.whereValueBetween(5, List.of("low", "high"))` |
| `orWhereColumn` | `Builder` | Compares two columns for equality (`orWhereColumn` joins with OR). | `q.orWhereColumn("a", "b")` |
| `whereNotExists` `orWhereExists` `orWhereNotExists` | `Builder` | Subquery EXISTS and NOT EXISTS conditions, with the `or` forms. | `q.whereNotExists(sub -> ...)` |
| `whereNotLike` `orWhereLike` `orWhereNotLike` | `Builder` | Case-insensitive LIKE and NOT LIKE conditions, with the `or` forms. | `q.whereNotLike("name", "a%")` |
| `whereContains` `whereStartsWith` `whereEndsWith`, with `or`, `Not` and `orNot` forms | `Builder` | Text search for user input, with the value always literal and an optional `SearchOptions` argument. | `q.whereContains("name", input)` |
| `orWhereAll` `orWhereAny` `orWhereNone` | `Builder` | `or` groups over several columns: every column equals the value (`All`), at least one (`Any`), or none (`None`). | `q.orWhereAny(cols, "x")` |
| `whereDay` `whereYear` `whereTime` `orWhereDate` `orWhereDay` `orWhereMonth` `orWhereYear` `orWhereTime` | `Builder` | Conditions on one part of a text date or time column: day, month, year or time (and the date part with `orWhereDate`), compared with `=`. The `or` forms join with OR. | `q.whereYear("created_at", 2026)` |
| `whereIntegerInRaw` | `Builder` | A column is in a list of integers written into the SQL, not bound; an empty list matches no row. | `q.whereIntegerInRaw("id", List.of(1, 2))` |
| `whereNullSafeEquals` `orWhereNullSafeEquals` | `Builder` | A comparison that treats two nulls as equal, with the `or` form. | `q.whereNullSafeEquals("a", null)` |
| `whereRowValues` `orWhereRowValues` | `Builder` | Compares a row of columns with a row of values: `(a, b) < (?, ?)`. | `q.whereRowValues(cols, "<", vals)` |
| `orWhereRaw` `orHavingRaw` | `Builder` | Trusted SQL joined to the earlier conditions with OR, in `where` or `having`. | `q.orWhereRaw("a > b")` |
| `groupWheresAt` | `Builder` | Regroups the where conditions around an index. | - |
| `orHaving` `orHavingBetween` `orHavingNotBetween` `orHavingNull` `orHavingNotNull` `orHavingNested` `havingBetween` `havingNotBetween` `havingNull` `havingNotNull` `havingNested` | `Builder` | Having conditions: between and not between, null and not null, and a nested group in parentheses. The `orHaving...` forms join with OR. | `q.havingNotNull("total")` |
| `on` `orOn` | `JoinClause` | Inside a join, adds a condition comparing two columns with `=` (`orOn` joins with OR). | `join.on("a.id", "b.a_id")` |
| `getTable` `getType` | `JoinClause` | On a `JoinClause`, return the joined table and the join type. | `join.getType()` |
| `close` `isClosed` | `QueryCursor` | Release the statement and everything the cursor holds (a second call does nothing), and tell whether the cursor is closed. | `try (var c = q.cursor()) { ... }` |
| `items` `perPage` | `LengthAwarePage`, `SimplePage`, `CursorPage` | Read a page object: the rows and the page size. | `page.items()` |
| `currentPage` | `LengthAwarePage`, `SimplePage` | The page number, from 1. | `page.currentPage()` |
| `lastPage` `total` | `LengthAwarePage` | The last page number (1 when no row matches), and the total row count. | `page.lastPage()` |
| `hasMorePages` | `LengthAwarePage`, `SimplePage` | Tells whether a page follows this one. | `page.hasMorePages()` |
| `nextCursor` | `CursorPage` | Returns the cursor of the page after this one, as an `Optional`. | `page.nextCursor()` |
| `previousCursor` | `CursorPage` | Returns the cursor of the page before this one. | `page.previousCursor()` |
| `encode` | `Cursor` | Writes a cursor as URL-safe text (base64url without padding). | `cursor.encode()` |
| `parameter` `parameters` | `Cursor` | Return the value of one order column, or every order value of the cursor. | `cursor.parameter("id")` |
| `pointsToNextItems` `pointsToPreviousItems` | `Cursor` | Tell whether the cursor leads to the rows after, or before, its position. | `cursor.pointsToNextItems()` |
| `toString` `equals` `hashCode` | `LengthAwarePage`, `SimplePage`, `CursorPage`, `Cursor` | Standard text, equality and hash for page and cursor values. | - |
| `on` | `QueryFactory` | Returns this factory bound to another connection of the same database, such as the one a transaction gives you. It throws `DiwanDatabaseException` for another kind of database or a different table prefix. | `query.on(tx)` |
