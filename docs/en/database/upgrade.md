# Upgrade guide

This page lists the changes between releases, with the steps to take.
Start from [Getting started](getting-started.md).

## 0.5.0 to 0.6.0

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
