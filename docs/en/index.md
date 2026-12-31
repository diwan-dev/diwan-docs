# Diwan

**Diwan** (ديوان) is an old name for a register, and for the office that kept it. Every operation
was written into the diwan: what it was, when it was registered, its status and where it was now.
An operation that was not in the diwan did not exist.

Diwan libraries play that role in your app. Database work, collections and shared contracts go
through Diwan, and each operation is logged, checked and has a status.

## Packages

| Package | What it is | Status |
|---|---|---|
| [Database](database/index.md) | A database layer for Java: connections, nested transactions, schema and query builders, migrations, models with relations. SQLite, PostgreSQL, Android. | 0.8.0 on Maven Central |
| [Collections](collections/index.md) | Read-only sequences that turn into plain JDK collections. | 0.2.0 on Maven Central |
| [Contracts](contracts/index.md) | Shared interfaces the Diwan libraries implement and accept, and their shared error codes. | 0.4.0 on Maven Central |
| [Config](config/index.md) | Settings for your app: read values from sources, typed and checked, with error codes. | 0.1.0 on Maven Central |
| [Console](console/index.md) | Commands with typed arguments and options, defined as plain Java objects. | 0.1.0 on Maven Central |
| [Validation](validation/index.md) | Check input data against your own rules, nested maps and lists included, and read every failure. | 0.1.0 on Maven Central |

All Java packages use the groupId `org.aristonis`, need Java 17 or later and depend on
no library outside Diwan at run time.

## AI agents

Every package ships rules and skills for coding agents such as Claude Code, Codex and Cursor.
To add them to your project, see [Use Diwan with AI agents](ai/index.md).

## Source

Each package lives in its own repository in the
[diwan-dev](https://github.com/diwan-dev) organization. Diwan is a project of
[Aristonis](https://aristonis.org).
