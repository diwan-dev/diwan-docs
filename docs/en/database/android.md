# Android

Diwan runs on Android 9 (API 28) and later through `diwan-database-android`. It is a driver over
Android's own `SQLiteDatabase`, so the schema builder, migrations, query builder and models work as
on the desktop. The module is a plain JAR with no third-party runtime dependency.

=== "Gradle (Kotlin)"
    ```kotlin
    implementation("org.aristonis:diwan-database:0.8.0")
    implementation("org.aristonis:diwan-database-android:0.8.0")
    implementation("org.aristonis:diwan-database-sqlite:0.8.0")
    implementation("org.aristonis:diwan-database-eloquent:0.8.0")   // only if you use models
    ```
=== "Gradle (Groovy)"
    ```groovy
    implementation 'org.aristonis:diwan-database:0.8.0'
    implementation 'org.aristonis:diwan-database-android:0.8.0'
    implementation 'org.aristonis:diwan-database-sqlite:0.8.0'
    implementation 'org.aristonis:diwan-database-eloquent:0.8.0'   // only if you use models
    ```
=== "Maven"
    ```xml
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-android</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-sqlite</artifactId>
        <version>0.8.0</version>
    </dependency>
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-eloquent</artifactId>
        <version>0.8.0</version>
    </dependency>
    <!-- only if you use models -->
    ```

`diwan-collections` and `diwan-contracts` arrive through `diwan-database`, so add no extra dependency lines. No module descriptor is needed on Android.

## Set up the driver

Pass a `SQLiteOpenHelper` and let the driver open the database on first use, or pass an open
`SQLiteDatabase`:

=== "Java"
    ```java
    public final class AppDb extends SQLiteOpenHelper {
        AppDb(Context context) { super(context, "app.db", null, 1); }

        @Override public void onConfigure(SQLiteDatabase db) {
            db.setForeignKeyConstraintsEnabled(true);   // Android leaves foreign keys off
            db.enableWriteAheadLogging();
        }
        @Override public void onCreate(SQLiteDatabase db) { }
        @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }
    }

    Map<String, String> env = new HashMap<>();
    env.put("DB_CONNECTION", "android");
    env.put("DB_LOCK_WAIT", "5000");

    DatabaseConfig config = DatabaseConfig.from(new DatabaseConfigFile(), new MapSource(env));

    DatabaseManager manager = DatabaseManager.builder()
            .config(config)
            .connector(AndroidConnector.of(() -> new AppDb(context), SQLiteQuery::of, SQLiteSchema::of))
            .build();

    Migrator.of(manager, "android").migrations(migrations).build().run();
    QueryFactory db = manager.query();
    ```
=== "Kotlin"
    ```kotlin
    class AppDb(context: Context) : SQLiteOpenHelper(context, "app.db", null, 1) {
        override fun onConfigure(db: SQLiteDatabase) {
            db.setForeignKeyConstraintsEnabled(true)   // Android leaves foreign keys off
            db.enableWriteAheadLogging()
        }
        override fun onCreate(db: SQLiteDatabase) { }
        override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) { }
    }

    val env = mapOf(
        "DB_CONNECTION" to "android",
        "DB_LOCK_WAIT" to "5000",
    )

    val config = DatabaseConfig.from(DatabaseConfigFile(), MapSource(env))

    val manager = DatabaseManager.builder()
        .config(config)
        .connector(AndroidConnector.of({ AppDb(context) }, SQLiteQuery::of, SQLiteSchema::of))
        .build()

    Migrator.of(manager, "android").migrations(migrations).build().run()
    val db = manager.query()
    ```

`DatabaseConfigFile` holds every key and default. `DB_CONNECTION=android` is enough to connect. The database path comes from your `SQLiteOpenHelper`, so no path or url is set.

An Android app sets these values in code, not in a process environment. So `MapSource` here is your own `ConfigSource`, see [Configuration](configuration.md).

`DB_LOCK_WAIT` is whole milliseconds and may be left out. `transaction_mode` has no env name. To set it, copy `DatabaseConfigFile` into your app, change the `android` connection and pass your copy to `from`. On Android the value is `immediate` or `exclusive`; `deferred` is refused.

`of(SQLiteOpenHelper)` opens the database on the first call that needs it, and that call runs the
helper's `onCreate` or `onUpgrade`. Make the first call off the main thread. The driver never
closes the database; your app owns it.

`AndroidConnector.of(...)` takes the two grammar factories once, here. After that your code asks the manager for `query()`, `schema()` and `Migrator.of(manager, name)` and never names a grammar class. Build the first connection off the main thread.

Without a manager, build a `Connection` with `Connection.builder().name("app").driver(AndroidSqliteDriver.of(new AppDb(context))).build()` and use `SQLiteSchema.of(connection)` and `SQLiteQuery.of(connection)`.

All keys: [Configuration](configuration.md)

## Adopt an existing Room database file

An app that already has a database file full of user data can let Diwan use that same file. Nothing
is copied or converted: the helper opens the file, and Diwan runs on top of it.

- **The helper owns `user_version`.** Diwan passes your `SQLiteOpenHelper` through and never reads
  or writes `user_version`, so the version number stays yours.
- **Open the file with the same name and a version at or above the last one the file was written
  with.** Android calls `onDowngrade` for a lower version, and the default `onDowngrade` throws.
- **Leave `onCreate` and `onUpgrade` empty.** From now on Diwan migrations own the schema.
- **Make the first migration a baseline.** Guard each create with `hasTable`, so the tables that are
  already in the file stay as they are. A fresh install has none, so the migration creates them. Later
  migrations change the schema as usual.

=== "Java"
    ```java
    public final class AppDb extends SQLiteOpenHelper {
        // The old file name; 7 is the version the file was last opened with.
        AppDb(Context context) { super(context, "app.db", null, 7); }

        @Override public void onConfigure(SQLiteDatabase db) {
            db.setForeignKeyConstraintsEnabled(true);
            db.enableWriteAheadLogging();
        }
        @Override public void onCreate(SQLiteDatabase db) { }
        @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }
    }

    final class Baseline extends Migration {
        @Override public String name() { return "2026_12_01_000000_baseline"; }

        @Override public void up(Schema schema) {
            if (!schema.hasTable("notes")) {
                schema.create("notes", table -> {
                    table.id();
                    table.string("title");
                });
            }
        }
        @Override public void down(Schema schema) { }
    }
    ```
=== "Kotlin"
    ```kotlin
    class AppDb(context: Context) : SQLiteOpenHelper(context, "app.db", null, 7) {
        override fun onConfigure(db: SQLiteDatabase) {
            db.setForeignKeyConstraintsEnabled(true)
            db.enableWriteAheadLogging()
        }
        override fun onCreate(db: SQLiteDatabase) { }
        override fun onUpgrade(db: SQLiteDatabase, from: Int, to: Int) { }
    }

    class Baseline : Migration() {
        override fun name() = "2026_12_01_000000_baseline"

        override fun up(schema: Schema) {
            if (!schema.hasTable("notes")) {
                schema.create("notes") { table ->
                    table.id()
                    table.string("title")
                }
            }
        }
        override fun down(schema: Schema) { }
    }
    ```

Build the manager as in [Set up the driver](#set-up-the-driver) and run the migrator with
`Baseline` in the list.

### The `room_master_table` table

Room keeps a bookkeeping table named `room_master_table` in its files. Diwan treats it as an
internal table:

- Leave it alone while Room can still open the file.
- Drop it once Room is gone from the app, in a later migration.
- The schema inspection (`getTables`) does not list it. Like `android_metadata`, names starting with
  `sqlite_` and the shadow tables of FTS and R-Tree virtual tables, it is treated as internal.
- `dropAllTables`, `Migrator.fresh()` and `RefreshDatabase` (which runs `Migrator.fresh()` once per test
  run) leave it in place and drop your other tables. Drop it by name (`schema.drop("room_master_table")`)
  once Room no longer opens the file.
- Diwan adds its own migrations table, named `migrations` by default, to the adopted file. A Room
  table with that name would clash.

## Threading

Android ties a transaction to the thread that began it. Diwan records that thread and refuses to
commit, roll back or close from another one, so keep a whole `transaction(...)` callback on one
thread. Do not switch coroutine contexts or hand work to an executor inside it. A cursor works the
same way: use it only from the thread that opened it.

Run database work off the main thread. Diwan does not move it for you.
For coroutine helpers that do this, see [Kotlin coroutines and Flow](kotlin.md).

## Cursor windows and large reads

Android reads rows through windows of about 2 MB, and Diwan reads whole results into memory except
through `cursor()`. For large tables:

- Page with `limit`, or use `chunkById` and `lazyById`.
- Avoid `cursor()` on a table that changes while you read. The window refills by running the query
  again, so changed rows can be skipped or repeated.
- Keep large blobs out of rows you query in bulk.

## Write-ahead logging

Diwan begins Android transactions with the exclusive `beginTransaction`, or with
`beginTransactionNonExclusive` when the connection sets `transaction_mode` to `immediate` (see
[Connections](connections.md)). Without write-ahead logging, a long transaction blocks reads from
other threads. Call `enableWriteAheadLogging()` in `onConfigure`, as above, and keep
transactions short.

## Deferred foreign keys and commit

With `defer_foreign_keys` on and `foreign_keys` on, `commit()` runs `PRAGMA foreign_key_check` first.
Only the outermost commit does this. If the check finds a broken key, the transaction rolls back,
none of its writes stay, and the commit throws a foreign key `DriverException` that names the child
table. The connection can begin a new transaction after that.

Limits:

- A key declared `DEFERRABLE INITIALLY DEFERRED` in raw DDL is not checked, because the check runs
  only when `defer_foreign_keys` is on.
- The check scans the whole database. An orphan row left from before the transaction also fails the
  commit.

## Row changes

[Row change hooks](connections.md#row-changes) work on Android too. Diwan sees only its own writes: a write your code makes directly on `SQLiteDatabase` or through Room is not seen, so report it with `tablesChanged`, see [Raw SQL and row changes](connections.md#raw-sql-and-row-changes).

## What needs a newer Android

Android ships its own SQLite, and its version follows the API level.

| Feature | Needs | On older Android |
|---|---|---|
| `upsert` (query builder and models) | SQLite 3.24, API 30 | `DiwanDatabaseException` naming the version, before any SQL |
| Right join | SQLite 3.39, API 34 | SQLite's own error as a `QueryException` |
| Column details in `getColumns` (generated-column information) | SQLite 3.26 | plain column list, no generated info |
| `insertOrIgnore`, `updateOrInsert` | any version | works |

`updateOrInsert` reads, then writes, and is not atomic. On API 28 and 29, write a read-then-write
in a transaction instead of `upsert`.

## Decimals and dates

A `decimal` column has numeric affinity, so `10.10` reads as the double `10.1`. For exact values,
use a scaled integer column, or text with a fixed scale. Dates are stored as
`yyyy-MM-dd HH:mm:ss` text, and an `Instant` as UTC text or whole microseconds, as on the desktop
SQLite driver.
An `OffsetTime` binding is stored as UTC text, `HH:mm:ss+00:00`, on both.

## Debug query log

=== "Java"
    ```java
    Connection connection = Connection.builder()
            .name("app").driver(androidDriver).queryLogLimit(200).build();
    if (BuildConfig.DEBUG) {
        connection.events().enableQueryLog();
    }
    for (LoggedQuery entry : connection.events().getQueryLog()) {
        Log.d("diwan", entry.sql() + " " + entry.bindings());
    }
    ```
=== "Kotlin"
    ```kotlin
    val connection = Connection.builder()
        .name("app").driver(androidDriver).queryLogLimit(200).build()
    if (BuildConfig.DEBUG) {
        connection.events().enableQueryLog()
    }
    for (entry in connection.events().queryLog) {
        Log.d("diwan", "${entry.sql()} ${entry.bindings()}")
    }
    ```

## R8 and ProGuard

Diwan uses no reflection, and it finds migrations from the list you give the `Migrator`, not by
scanning. The only thing R8 can break is a default derived from a class name. Do one of these:

- Pass the names explicitly. Override `table()` on each model, and give relations their foreign
  keys, pivot table and `chaperone` names.
- Or keep the model class names:

```
-keepnames class * extends org.aristonis.diwan.database.eloquent.Model
```

Name each migration with a fixed string in `name()` (for example
`2026_10_31_000000_create_users_table`), never from the class name. Do not use compiled bytecode to
detect an edited migration; use `checksum()` instead, see [Migrations](migrations.md).

On Android, `toMap()`, `push()` and `touchOwners()` recurse once per level of the loaded graph. A
very deep chain can overflow a small thread stack, so load it in pieces.

See also [Getting started](getting-started.md) and [Connections](connections.md).
