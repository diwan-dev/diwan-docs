# Diwan Database

Diwan Database is a database layer for Java: a query builder, a schema builder, migrations and models. Its method names read like plain English: `where`, `orderBy`, `firstOrCreate`, `migrate`. It uses Java's own tools: `Optional`, `java.time`, try-with-resources and unchecked exceptions.

You write SQL, query builder calls, migrations and models. The library sends them to SQLite or PostgreSQL, on a server, on the desktop or on Android.

## A first look

Your code asks a `DatabaseManager` for what it needs. The driver is a configuration value, so moving from SQLite to PostgreSQL changes configuration, not code.

=== "Java"
    ```java
    QueryFactory db = manager.query();      // from the connection's configuration, no driver class in your code
    db.table("users").insert(Map.of("email", "ada@example.com"));
    Rows rows = db.table("users").orderByDesc("id").limit(10).get();
    ```
=== "Kotlin"
    ```kotlin
    val db = manager.query()      // from the connection's configuration, no driver class in your code
    db.table("users").insert(mapOf("email" to "ada@example.com"))
    val rows = db.table("users").orderByDesc("id").limit(10).get()
    ```

[Getting started](getting-started.md) builds the manager.

## Modules

| Module | Coordinates | What it gives you |
|---|---|---|
| Core | `org.aristonis:diwan-database:0.8.0` | `Connection`, transactions, `DatabaseManager`, the query builder, the schema builder, migrations. Its only runtime dependencies are `diwan-collections` and `diwan-contracts`. |
| SQLite | `org.aristonis:diwan-database-sqlite:0.8.0` | The SQLite grammars, schema and engine rules. Used with `diwan-database-sqlite-jdbc` on the JVM, or with `diwan-database-android` on Android. |
| SQLite on the JVM | `org.aristonis:diwan-database-sqlite-jdbc:0.8.0` | The `SQLiteConnector` for JVM apps. It brings the SQLite JDBC driver (`org.xerial:sqlite-jdbc`). |
| PostgreSQL | `org.aristonis:diwan-database-pgsql:0.8.0` | The PostgreSQL grammars and a migration lock. You add the PostgreSQL JDBC driver yourself. |
| Eloquent | `org.aristonis:diwan-database-eloquent:0.8.0` | Models, relations, eager loading, casts, scopes, soft deletes, model events. |
| Android | `org.aristonis:diwan-database-android:0.8.0` | A driver over Android's own `SQLiteDatabase`. |
| Testing | `org.aristonis:diwan-database-testing:0.8.0` | Test helpers, such as `RefreshDatabase`. |

## Platforms and databases

- Java 17 or later. The JAR is plain Java 17 bytecode and is tested on JDK 17, 21 and 25.
- Android 9 (API 28) or later, through the Android module. See [Android](android.md).
- Spring and other containers, through a connection provider that reports the container's transaction. Diwan then nests inside it with savepoints and never commits it.
- Databases: SQLite and PostgreSQL. MySQL and SQL Server are not supported.


## AI agents

Diwan ships an agent rules file and skills in the `ai/` folder of the code repository, so coding agents write correct Diwan code. Start with the [AI agents overview](ai/index.md), then read the [Agent rules file](ai/agent.md) and the [Skills](ai/skills.md).

## Security

Report a vulnerability privately, through [GitHub private vulnerability reporting](https://github.com/diwan-dev/diwan-database/security/advisories/new). Never open a public issue for it.

## Where to go next

| You want to | Read |
|---|---|
| Install the library and run a first query | [Getting started](getting-started.md) |
| Open connections, run transactions, listen to queries, set up a pool | [Connections and transactions](connections.md) |
| Read and write rows with `where`, `join`, `paginate` | [Query builder](query-builder.md) |
| Create and change tables | [Schema](schema.md) |
| Version your schema | [Migrations](migrations.md) |
| Work with classes instead of rows | [Models](models.md) and [Relations](relations.md) |
| Run on a phone | [Android](android.md) |
| Know the behaviours to expect up front | [Design choices](differences.md) |
| Catch and understand failures | [Errors](errors.md) |
| Look up a class or method | [API reference](api-reference.md) |
| Move between versions | [Upgrade](upgrade.md) |
| Help an AI coding agent write Diwan code | [AI agents overview](ai/index.md) |
| Decode a term | [Glossary](glossary.md) |
