# Models

A model is a class per table, with plain, familiar method names. It keeps its attributes, knows which
ones changed, and writes only those. Every query goes through the [query builder](query-builder.md),
so the SQL is the SQL you would get from `table(...)`.

Models live in `diwan-database-eloquent`:

=== "Gradle (Kotlin)"
    ```kotlin
    implementation("org.aristonis:diwan-database-eloquent:0.8.0")
    ```
=== "Gradle (Groovy)"
    ```groovy
    implementation 'org.aristonis:diwan-database-eloquent:0.8.0'
    ```
=== "Maven"
    ```xml
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-eloquent</artifactId>
        <version>0.8.0</version>
    </dependency>
    ```

## Define a model

A model needs one static entry. It uses no reflection, annotations or build plugin, so the same
class runs on Android.

=== "Java"
    ```java
    public final class User extends Model {
        public static final ModelQuery<User> query = ModelQuery.of(User.class, User::new);

        @Override
        protected List<String> fillable() {
            return List.of("name", "email");   // nothing is mass assignable until listed
        }
    }

    ModelQuery<User> users = User.query.on(manager.query());
    ```
=== "Kotlin"
    ```kotlin
    class User : Model() {
        override fun fillable(): List<String> {
            return listOf("name", "email")   // nothing is mass assignable until listed
        }

        companion object {
            val query: ModelQuery<User> = ModelQuery.of(User::class.java, ::User)
        }
    }

    val users: ModelQuery<User> = User.query.on(manager.query())
    ```

`on(...)` binds the entry to a query factory, normally `manager.query()`, so the model never names a driver class. Inside a transaction, a model bound to the root connection joins the transaction on the same thread; see [Models inside a transaction](#models-inside-a-transaction). With thread-bound transactions switched off, bind with `User.query.on(db.on(tx))` so every statement runs on the transaction. A related model whose class has `connectionName()` is looked up in its parent's resolver; see [A model stays on its connection](connections.md#a-model-stays-on-its-connection).

## Configure a model

Override these methods to change the defaults:

| Method | Default |
|---|---|
| `table()` | snake-case plural of the class name (`BlogPost` gives `blog_posts`) |
| `primaryKey()`, `keyType()`, `incrementing()` | `id`, `int`, `true` |
| `connectionName()` | the default connection |
| `timestamps()`, `createdAtColumn()`, `updatedAtColumn()` | on, `created_at`, `updated_at` |
| `timestampFormat()`, `dateFormat()` | text `yyyy-MM-dd HH:mm:ss` in the model's [time zone](#time-zone) (UTC by default); `TimestampFormat.INSTANT` for instant columns |
| `uniqueIdKind()` | `UniqueIdKind.NONE`; `UUID` (version 7) or `ULID` generates the key on insert |
| `perPage()` | the page size for `paginate()` with no argument |
| `softDeletes()`, `deletedAtColumn()` | off, `deleted_at` |
| `compositeKey()` | empty; a non-empty list makes the key composite, see [Composite keys](#composite-keys) |
| `attributeEncrypter()` | no encrypter (an `encrypted` cast on a non-null value then fails) |
| `attributeHasher()` | no hasher (a `hashed` cast on a non-null value then fails) |

The plural comes from a short English rule set. Override `table()` when it guesses wrong.

## Mass assignment

`fill` sets only the keys in `fillable()` and drops the rest. With the default guards (`guarded()`
is `*` and `fillable()` is empty), `fill` throws `MassAssignmentException`. `forceFill` and
`Model.unguarded(...)` bypass the guards.

=== "Java"
    ```java
    User user = users.make(request);   // fills; "is_admin" in request is dropped
    user.save();
    ```
=== "Kotlin"
    ```kotlin
    val user = users.make(request)   // fills; "is_admin" in request is dropped
    user.save()
    ```

On a model that guards any key, mass assignment sets `rowid` and `oid`, in any letter case, only when `fillable()` names them, because SQLite takes both for the primary key. A table with a real column of one of these names must list it. A model with an empty `guarded()` takes both, as it takes the primary key.

## Attributes, accessors and casts

=== "Java"
    ```java
    found.setAttribute("name", "Ada L.");
    found.isDirty("name");      // true
    found.getDirty();           // {name=Ada L.}
    found.save();               // writes name and updated_at only
    found.save();               // clean: runs nothing
    ```
=== "Kotlin"
    ```kotlin
    found.setAttribute("name", "Ada L.")
    found.isDirty("name")      // true
    found.dirty                // {name=Ada L.}
    found.save()               // writes name and updated_at only
    found.save()               // clean: runs nothing
    ```

Declare casts in `casts()` with the string form or the typed factories in `Casts`:

=== "Java"
    ```java
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("price", "decimal:2")                      // BigDecimal, scale 2
                .put("is_admin", "bool")                        // Boolean
                .put("options", "json")                         // Map or List
                .put("tags", "collection")                      // List
                .put("settings", "object")                      // Map
                .put("secret", "encrypted")                     // String, encrypted
                .put("payload", "encrypted:json")               // Map or List, encrypted
                .put("password", "hashed")                      // String, hashed
                .put("token", "binary:uuid")                    // UUID, 16 bytes
                .put("born_on", "date")                         // LocalDate
                .put("paid_at", Casts.datetime("dd/MM/yyyy"))   // Instant
                .put("status", Casts.enumOf(Status.class))      // the enum constant
                .build();
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("price", "decimal:2")                      // BigDecimal, scale 2
            .put("is_admin", "bool")                        // Boolean
            .put("options", "json")                         // Map or List
            .put("tags", "collection")                      // List
            .put("settings", "object")                      // Map
            .put("secret", "encrypted")                     // String, encrypted
            .put("payload", "encrypted:json")               // Map or List, encrypted
            .put("password", "hashed")                      // String, hashed
            .put("token", "binary:uuid")                    // UUID, 16 bytes
            .put("born_on", "date")                         // LocalDate
            .put("paid_at", Casts.datetime("dd/MM/yyyy"))   // Instant
            .put("status", Casts.enumOf(Status::class.java)) // the enum constant
            .build()
    }
    ```

Reading an attribute goes through its cast; the attributes map keeps the stored form:

=== "Java"
    ```java
    Order order = orders.findOrFail(1);
    BigDecimal price = (BigDecimal) order.getAttribute("price");
    order.getAttributes().get("price");   // the stored form, "12.50"
    ```
=== "Kotlin"
    ```kotlin
    val order = orders.findOrFail(1)
    val price = order.getAttribute("price") as BigDecimal
    order.attributes["price"]   // the stored form, "12.50"
    ```

Bad stored data, such as broken JSON or `"abc"` under `int`, throws `InvalidCastException`.
A bad value is never read as `null` or `0`. The dirty check compares by meaning: JSON by structure, moments
as instants, dates as dates. Reading a cast value never makes a model dirty, but changing a map a
`json` cast returned does. For a cast of your own, implement `Cast<T>` (`get` and `set`).

The `collection` cast reads a JSON array as a `List` and the `object` cast reads a JSON object as a
`Map` that keeps the stored key order. A stored value of the other shape throws
`InvalidCastException`, and so does writing a value of the wrong type; neither message holds the
value. A null column, an empty string and the JSON text `null` read as `null`, and writing `null`
stores SQL NULL. Both results can be changed in place like a `json` result, and writes encode as
`json` does. For typed elements, a typed map or a DTO, implement `Cast<T>` yourself, as described above.

The `json`, `array`, `json:unicode`, `collection` and `object` casts store their value as JSON text, and so do their `encrypted:` forms before encryption:

- Non-ASCII letters and emoji are stored as they are, as UTF-8 text. `json:unicode` behaves the same as `json`.
- A value can hold a `Model` or any other `Jsonable`. A model is stored as a copy of its `toMap()` at that moment and reads back as a `Map`, not as a model. The copy leaves hidden attributes out, but it holds `encrypted` attributes as decrypted text, and appended values and loaded relations too. Hide what must not be stored, or use an `encrypted:json` cast. The text of a `Jsonable` of your own is stored unchecked, so a `toJson()` that returns bad text makes a row that cannot be read.
- A value that cannot be written throws `InvalidCastException` with the code `diwan.database.CAST_FAILED`, the attribute in `key` and the cast in `cast`. Its cause is the `DiwanContractsJsonEncodingException` that says why.

An `encrypted` cast stores its value as text that an encrypter produces. The cast strings are
`encrypted` (a `String`), `encrypted:array` and `encrypted:json` (a `Map` or `List`),
`encrypted:collection` (a `List`) and `encrypted:object` (a `Map`); `Casts.encrypted()` and
`Casts.encrypted(Cast)` are the typed forms. Diwan does no cryptography. You supply an
`AttributeEncrypter` by overriding `attributeEncrypter()` on the model, and it holds your own cipher
and keys:

=== "Java"
    ```java
    public final class MyEncrypter implements AttributeEncrypter {
        @Override
        public String encrypt(String plain) { return yourOwnCipher.seal(plain); }

        @Override
        public String decrypt(String cipher) { return yourOwnCipher.open(cipher); }
    }

    // in the model
    private static final AttributeEncrypter ENCRYPTER = new MyEncrypter();

    @Override
    protected AttributeEncrypter attributeEncrypter() { return ENCRYPTER; }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncrypter : AttributeEncrypter {
        override fun encrypt(plain: String): String = yourOwnCipher.seal(plain)

        override fun decrypt(cipher: String): String = yourOwnCipher.open(cipher)
    }

    private val ENCRYPTER = MyEncrypter()  // one shared instance

    // in the model
    override fun attributeEncrypter(): AttributeEncrypter = ENCRYPTER
    ```

Keep these limits in mind:

- The column must be a text type, not `jsonb`.
- An encrypted column cannot be used in a `where` clause, because the database holds only the
  encrypter's output.
- A null value stores SQL NULL and reads as `null` without calling the encrypter.
- An exception from `encrypt` or `decrypt`, or a non-null value with no encrypter, reaches you as an
  `InvalidCastException` whose cause is the original exception.
- If `hasPreviousKeys()` returns `true`, an encrypted attribute whose stored text changed is dirty
  even when the decrypted value is the same, so the next save re-encrypts it under the current key.
  An encrypted JSON value that you only read also turns dirty.
- `toMap()` and `toJson()` return the decrypted value. List encrypted attributes in `hidden()`
  unless you mean to expose them.
- Only `setAttribute` and `fill` encrypt. Raw attribute writes and query builder inserts or
  updates store what you pass.
- Diwan calls `attributeEncrypter()` on every read, write and dirty check, so return one shared,
  thread-safe instance. Use an authenticated cipher with a fresh nonce per value, load keys from
  the environment or a key store, and keep plaintext and keys out of exception messages.

A `hashed` cast stores a one-way hash of a `String` in a text column. The cast string is `hashed`;
`Casts.hashed()` is the typed form. Diwan does no hashing. You supply an `AttributeHasher` by
overriding `attributeHasher()` on the model, and it wraps your own hash library. Use a proper
password hash, bcrypt or argon2, and return one shared, thread-safe instance:

=== "Java"
    ```java
    public final class MyHasher implements AttributeHasher {
        @Override
        public String hash(String plain) { return yourOwnHash.make(plain); }

        @Override
        public boolean isHashed(String value) { return yourOwnHash.isHash(value); }

        @Override
        public boolean isCurrent(String hashed) { return yourOwnHash.isUpToDate(hashed); }  // override to refuse hashes below your minimum cost
    }

    // in the model
    private static final AttributeHasher HASHER = new MyHasher();

    @Override
    protected AttributeHasher attributeHasher() { return HASHER; }
    ```
=== "Kotlin"
    ```kotlin
    class MyHasher : AttributeHasher {
        override fun hash(plain: String): String = yourOwnHash.make(plain)

        override fun isHashed(value: String): Boolean = yourOwnHash.isHash(value)

        override fun isCurrent(hashed: String): Boolean = yourOwnHash.isUpToDate(hashed)  // override to refuse hashes below your minimum cost
    }

    private val HASHER = MyHasher()  // one shared instance

    // in the model
    override fun attributeHasher(): AttributeHasher = HASHER
    ```

Keep these limits in mind:

- The cast is write-only. A read returns the stored hash, and verifying a password is your hasher's
  job.
- The cast takes a `String` only. Any other value reaches you as an `InvalidCastException`.
- A value that `isHashed` accepts is already a hash. It is kept as given if `isCurrent` returns
  `true` and refused otherwise. So a request that sends a hash-shaped value skips your hasher and
  your password rules. Validate untrusted input as plain text first, or keep the attribute out of
  `fillable()` and set it yourself. Make `isHashed` match the full format and length, and override
  `isCurrent` to refuse hashes below your minimum cost.
- Verifying, constant-time comparison and input limits (bcrypt reads only the first 72 bytes) are
  your hash library's job. Cap the input length before you set it.
- A null value stays SQL NULL and the hasher is not called.
- An exception from the hasher, or a non-null value with no hasher, reaches you as an
  `InvalidCastException` whose cause is the original exception.
- Setting the same plain value again is dirty when your hasher's output differs, as a salted hash
  does.
- `toMap()` and `toJson()` return the hash. List hashed attributes in `hidden()`.
- Use a text column wide enough for the hash.
- Only `setAttribute` and `fill` hash. Raw attribute writes and query builder inserts or updates
  store what you pass.

A binary cast stores a UUID or a ULID as 16 bytes. The cast strings are `binary:uuid` and
`binary:ulid`; `Casts.binaryUuid()` and `Casts.binaryUlid()` are the typed forms. Use a `binary()`
column, not `uuid()`:

=== "Java"
    ```java
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("token", "binary:uuid")    // java.util.UUID
                .put("ref", "binary:ulid")      // String, 26 lower-case characters
                .build();
    }

    // a where clause on a binary column takes the bytes
    Optional<Device> found = devices.query().where("token", BinaryIds.uuidBytes(uuid)).first();
    ```
=== "Kotlin"
    ```kotlin
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("token", "binary:uuid")    // java.util.UUID
            .put("ref", "binary:ulid")      // String, 26 lower-case characters
            .build()
    }

    // a where clause on a binary column takes the bytes
    val found = devices.query().where("token", BinaryIds.uuidBytes(uuid)).first()
    ```

Keep these limits in mind:

- `binary:uuid` reads and writes a `java.util.UUID`, and a write takes a `UUID` only.
- `binary:ulid` reads a lower-case 26-character `String` and writes a strict 26-character ULID in
  any case: digits 0-9 and letters A-Z without I, L, O and U, the first character 0 to 7. Any other
  text fails as `InvalidCastException`.
- Any other value type fails as `InvalidCastException`.
- A `where` clause on such a column compares bytes. Pass `BinaryIds.uuidBytes(uuid)` or
  `BinaryIds.ulidBytes(text)`; a `UUID` or text does not match.
- `toMap()` and `toJson()` give the text form.
- A null value stays SQL NULL.
- A stored value that is not exactly 16 bytes fails as `InvalidCastException`.
- The key of a model with a binary key is not generated as bytes. This is not supported.

Date formats are Java `DateTimeFormatter` patterns. Write `yyyy-MM-dd`, not `Y-m-d`: that
form compiles in Java and means something else.

`Casts.instant()` stores an `Instant` whatever the model's `timestampFormat()`. Use it for
`Blueprint.instant` columns. `created_at`, `updated_at` and `deleted_at` are also written directly
by soft delete, bulk update and touch, always in the model's format. So when those columns are
`instant`, the model needs `TimestampFormat.INSTANT`. A model on the TEXT format that puts the
instant cast on one of them fails at first use, and the message names the column.

=== "Java"
    ```java
    @Override
    protected TimestampFormat timestampFormat() { return TimestampFormat.INSTANT; }

    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create().put("sent_at", Casts.instant()).build();   // any other instant column
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun timestampFormat(): TimestampFormat = TimestampFormat.INSTANT

    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create().put("sent_at", Casts.instant()).build()   // any other instant column
    }
    ```

Accessors and mutators are registered in `accessors()`, not discovered by name:

=== "Java"
    ```java
    @Override
    protected Map<String, Attribute<?>> accessors() {
        Map<String, Attribute<?>> map = new LinkedHashMap<>();
        map.put("display_name", Attribute.get((model, value, attrs) -> attrs.get("first") + " " + attrs.get("last")));
        map.put("email", Attribute.set((model, value, attrs) -> value.toString().toLowerCase(Locale.ROOT)));
        return map;
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun accessors(): Map<String, Attribute<*>> {
        val map = LinkedHashMap<String, Attribute<*>>()
        map["display_name"] = Attribute.get<Any> { model, value, attrs -> "${attrs["first"]} ${attrs["last"]}" }
        map["email"] = Attribute.set<Any> { model, value, attrs -> value.toString().lowercase(Locale.ROOT) }
        return map
    }
    ```

`casts()` and `accessors()` are read once per class, so they must not depend on instance state.

### Strict decimals

`decimal:2` reads and writes any number with two decimals and rounds extra decimals half up.
When a value must keep its exact scale, declare the column with the same numbers as its migration, so the cast
checks what the column can hold:

=== "Java"
    ```java
    // migration: table.decimal("total", 6, 2)   -- 6 digits in all, 2 after the point
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("total", Casts.decimal(6, 2))                          // decimal:6,2
                .put("tax", Casts.decimal(6, 2, RoundingMode.HALF_EVEN))    // decimal:6,2,HALF_EVEN
                .build();
    }
    ```
=== "Kotlin"
    ```kotlin
    // migration: table.decimal("total", 6, 2)   -- 6 digits in all, 2 after the point
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("total", Casts.decimal(6, 2))                          // decimal:6,2
            .put("tax", Casts.decimal(6, 2, RoundingMode.HALF_EVEN))    // decimal:6,2,HALF_EVEN
            .build()
    }
    ```

The spec strings work too: `decimal:6,2` and `decimal:6,2,HALF_EVEN` (the mode name in any
case). The first number is the total digits and the second the digits after the point. Both must
satisfy `0 <= scale <= precision`; the precision is 1 to 1000 and the scale at most 30. A bad
declaration throws `DiwanDatabaseException`.

When a value is set:

- More decimals than the scale are refused by default. The mode decides what happens to them
  instead: `Casts.decimal(6, 2)` refuses `10.125`, and `Casts.decimal(6, 2, HALF_UP)` stores
  `10.13`.
- More integer digits than `precision - scale` are always refused, whatever the mode. With
  `decimal:6,2`, `10000.00` is refused, and so is `9999.999` under `HALF_UP`, because rounding
  carries it to `10000.00`.
- A refused value throws `InvalidCastException`. The message names the model, the attribute and the
  rule it broke. It never contains the value.

Reading returns a `BigDecimal` at the declared scale, so `12.5` comes back as `12.50`.

| Mode | Rule | Example, `decimal:6,2,MODE` | Stored |
|---|---|---|---|
| `UNNECESSARY` (default) | Refuses any extra decimal. | `10.12` stays `10.12`; `10.125` throws | `10.12` |
| `HALF_UP` | Rounds to the nearest, a tie away from zero. | `10.125` | `10.13` |
| `HALF_EVEN` | Rounds to the nearest, a tie to the even digit (banker's rounding). | `10.125` | `10.12` |
| `DOWN` | Cuts toward zero. | `10.129` | `10.12` |
| `UP` | Rounds away from zero. | `10.121` | `10.13` |
| `FLOOR` | Rounds toward negative infinity. | `-10.121` | `-10.13` |
| `CEILING` | Rounds toward positive infinity. | `-10.129` | `-10.12` |

### The 15-digit rule on SQLite

SQLite keeps a decimal column as a double, which holds about 15 significant digits. The strict cast
therefore refuses a value with more than 15 significant digits on SQLite. The `InvalidCastException`
names the column, never the value. PostgreSQL stores exact decimals and is unchanged.

This is a behavior change for upgraders: a value that was accepted before and carries more than 15
digits now throws. To keep longer exact values on SQLite, use a text column with
`Casts.decimalText(precision, scale)`, which keeps the strict precision and scale rules but skips the 15-digit limit:

=== "Java"
    ```java
    // migration: table.string("rate")   -- text column, exact digits
    .put("rate", Casts.decimalText(30, 15))
    ```
=== "Kotlin"
    ```kotlin
    // migration: table.string("rate")   -- text column, exact digits
    .put("rate", Casts.decimalText(30, 15))
    ```

`Casts.decimal(scale)` (`decimal:2`) is unchanged: it has no precision limit and rounds half up.
Use the strict form so that a stored value always fits its column.

## Save, create and find

=== "Java"
    ```java
    User ada = users.create(Map.of("name", "Ada", "email", "ada@example.com"));  // id, timestamps set
    User found = users.findOrFail(ada.getKey());
    Optional<User> maybe = users.find(42);
    Optional<User> first = users.query().where("email", "ada@example.com").first();

    found.update(Map.of("name", "Ada Lovelace"));
    found.increment("logins");
    found.delete();            // false when the model is not in the database
    ```
=== "Kotlin"
    ```kotlin
    val ada = users.create(mapOf("name" to "Ada", "email" to "ada@example.com"))  // id, timestamps set
    val found = users.findOrFail(ada.key)
    val maybe: Optional<User> = users.find(42)
    val first: Optional<User> = users.query().where("email", "ada@example.com").first()

    found.update(mapOf("name" to "Ada Lovelace"))
    found.increment("logins")
    found.delete()            // false when the model is not in the database
    ```

`saveOrFail()` saves, and runs its touches, in one transaction. It throws `DiwanDatabaseException`
when a model with a non-incrementing key has nothing to insert. Plain `save()` returns `true` there.

In a hook that runs inside `saveOrFail()`, a model you make, create or read through a relation of
the saved model, a pivot, and a `fresh()` or `replicate()` copy use the transaction while it is
open and the saved model's connection afterwards. If the transaction rolls back, these models refuse
every query with `CALLBACK_CONNECTION_ENDED`, because they may hold values that were never stored:
load them again, or call `replicate()` for a new row. One that the hook saved as a new row also has
no id any more, so a relation write on it fails with `MODEL_KEY_MISSING`. A model you bound to the transaction yourself,
with `on(...)` or `setConnection(...)`, cannot be used after it.

Find or make a row:

=== "Java"
    ```java
    User sam = users.firstOrCreate(Map.of("email", "sam@example.com"), Map.of("name", "Sam"));
    users.updateOrCreate(Map.of("email", "sam@example.com"), Map.of("name", "Samuel"));
    users.firstOrNew(Map.of("email", "new@example.com"), Map.of("name", "New"));   // not saved
    ```
=== "Kotlin"
    ```kotlin
    val sam = users.firstOrCreate(mapOf("email" to "sam@example.com"), mapOf("name" to "Sam"))
    users.updateOrCreate(mapOf("email" to "sam@example.com"), mapOf("name" to "Samuel"))
    users.firstOrNew(mapOf("email" to "new@example.com"), mapOf("name" to "New"))   // not saved
    ```

`upsert` and `insertOrIgnore` write many rows in one statement. They skip model events and casts,
but fill unique ids and timestamps:

=== "Java"
    ```java
    users.query().upsert(rows, List.of("email"));          // needs a unique index on email
    users.query().upsert(rows, List.of("email"), List.of("name"));
    users.query().insertOrIgnore(rows);
    ```
=== "Kotlin"
    ```kotlin
    users.query().upsert(rows, listOf("email"))          // needs a unique index on email
    users.query().upsert(rows, listOf("email"), listOf("name"))
    users.query().insertOrIgnore(rows)
    ```

`upsert` needs SQLite 3.24 or later, which means Android API 30 or later. See [Android](android.md).

`fillAndInsert`, `fillAndInsertOrIgnore` and `fillAndInsertGetId` fill each row as `fill` does, then
insert it. They are called on the model builder, not on `ModelQuery`:

=== "Java"
    ```java
    Member.query.on(db).query().fillAndInsert(rows);
    int added = Member.query.on(db).query().fillAndInsertOrIgnore(rows);
    Object id = Member.query.on(db).query().fillAndInsertGetId(row);
    ```
=== "Kotlin"
    ```kotlin
    Member.query.on(db).query().fillAndInsert(rows)
    val added = Member.query.on(db).query().fillAndInsertOrIgnore(rows)
    val id = Member.query.on(db).query().fillAndInsertGetId(row)
    ```

The fill skips the fillable guard, so never pass request data to these methods unchecked. Casts
apply, unique ids and timestamps are set, and a `created_at` or `updated_at` the row already has is
kept. `beforeWrite()` runs on each row, but no model event fires. The list forms write every row in
one statement, so all rows need the same columns, and a large batch must stay under the binding
limit (999 on SQLite before 3.32).

To build models for tests and seeding, see [factories](factories.md): `Factory` makes, creates or inserts
models from a definition you write.

## Comparing models

`a.is(b)` asks whether two models are the same row: the same key, table and connection. `equals`
asks whether they are the same object.

=== "Java"
    ```java
    User first = users.findOrFail(1);
    User again = users.findOrFail(1);
    first.is(again);          // true: the same row
    first.equals(again);      // false: two objects

    ModelCollection<User> all = users.all();
    all.contains(again);      // true: the same row
    all.filter(user -> user.getKey() != null).contains("1");   // true: a key
    ```
=== "Kotlin"
    ```kotlin
    val first = users.findOrFail(1)
    val again = users.findOrFail(1)
    first.`is`(again)          // true: the same row
    first.equals(again)        // false: two objects

    val all: ModelCollection<User> = users.all()
    all.contains(again)        // true: the same row
    (all.filter { it.key != null } as List<Any>).contains("1")   // true: a key
    ```

Kotlin types `contains` on a model list to the model class, so to ask by key, view the list as
`List<Any>`, as above.

How `is` decides:

- A model is always itself, saved or not. Two models without a key never match. Two unsaved models with the same key set by hand match.
- Other attributes do not count. Whole numbers compare by value, so `1` and `1L` match. `1` and `"1"` differ, as do the `BigDecimal` values `1.0` and `1.00`. `byte[]` keys never match.
- The connection is the one the model really uses (see [A model stays on its connection](connections.md#a-model-stays-on-its-connection)). `is` and the set operations of a model list compare the connection name only, so equal rows of two tenants (two resolvers) with equal connection names count as the same row: name them differently. A model you keep also keeps its resolver alive. `is` runs no SQL and opens no connection.

`equals` and `hashCode` compare objects on purpose: a model has no key before its insert, so a hash
made from the key would change while the model sits in a `HashSet`. So `HashSet`, `HashMap`,
`toSet()`, `stream().distinct()` and `List.equals` treat two loads of one row as two. To look models
up by key, use `users.toMap(User::getKey)` on a model list.

On a `ModelCollection`:

- `unique()`, `duplicates()`, `diff`, `intersection`, `mode()`, `contains`, `indexOf` and `lastIndexOf` compare rows with the rule of `is`. `unique()` keeps the first copy and the order of the list, and never drops a model without a key.
- `contains`, `indexOf` and `lastIndexOf` also take a key, matched as `find` matches it: `1`, `1L` and `"1"` are the same key.
- `diff` and `intersection` take models, not keys. For keys, use `reject(user -> ids.contains(user.getKey()))`.
- `filter`, `reject`, `sortedBy`, `take`, `skip`, the `where` methods, `concat`, `partition`, `chunk`, the groups of `groupBy` and `subList` return a model list too. The declared type stays `EnumerableList`. A `concat` with a `null` gives a plain list.
- `map`, `flatMap` and `pluck` return plain lists, which compare with `equals`.
- `fresh`, `load`, `loadMissing`, `loadMorph` and the aggregates such as `loadCount` run once per connection, so in a list with models of two databases each model gets the rows of its own. The list is grouped by database: the resolver and connection name of each model, or the connection it is bound to. So equal names of two resolvers run apart, and two resolvers of one manager count as one. A callback given to them runs once per connection too. On a list of two model classes, both throw `DiwanDatabaseException` with `MODEL_CLASS_MISMATCH` before any query.

## Composite keys

Use a composite key when the table is keyed by two or more columns together, such as a price row
keyed by a product and a level. Override `compositeKey()` and return the columns:

=== "Java"
    ```java
    public class ProductLevelPrice extends Model {
        public static final ModelQuery<ProductLevelPrice> query =
            ModelQuery.of(ProductLevelPrice.class, ProductLevelPrice::new);

        @Override
        protected List<String> compositeKey() { return List.of("product_id", "level_id"); }
    }

    ProductLevelPrice price = prices.find(CompositeKey.of(7, 3));
    price.getKey();            // CompositeKey.of(7, 3)
    price.getKeyNames();       // ["product_id", "level_id"]
    price.isCompositeKey();    // true
    ```
=== "Kotlin"
    ```kotlin
    class ProductLevelPrice : Model() {
        companion object {
            val query: ModelQuery<ProductLevelPrice> =
                ModelQuery.of(ProductLevelPrice::class.java, ::ProductLevelPrice)
        }

        override fun compositeKey(): List<String> = listOf("product_id", "level_id")
    }

    val price = prices.find(CompositeKey.of(7, 3))
    price.key                  // CompositeKey.of(7, 3)
    price.keyNames             // ["product_id", "level_id"]
    price.isCompositeKey       // true
    ```

The list needs at least two distinct, non-blank column names, or the model throws
`DiwanDatabaseException` when it is first used. Declare only `compositeKey()`: a model that also
overrides `primaryKey()` to anything but `id` throws `DiwanDatabaseException`. `getKeyNames()`
returns the key columns of any model (an empty list when it has no key), and `isCompositeKey()`
tells whether the key spans several columns.

### The key value

`getKey()` returns a `CompositeKey`. Build one with `CompositeKey.of(7, 3)`; the values follow the
order of `compositeKey()`. Two keys are equal when they hold equal values in the same order, so a
`CompositeKey` works in a `Set` or as a `Map` key. `size()`, `get(int)` and `values()` read its parts.

### Read

`find`, `findOrFail`, `findMany`, `whereKey`, `whereKeyNot` and `destroy` take a `CompositeKey`, or
a collection of them, where a single-key model takes an id. A plain value, a key of the wrong
size or `null` throws `DiwanDatabaseException`.

=== "Java"
    ```java
    prices.find(CompositeKey.of(7, 3));
    prices.findMany(List.of(CompositeKey.of(7, 3), CompositeKey.of(8, 3)));
    prices.query().whereKeyNot(CompositeKey.of(7, 3)).get();
    prices.destroy(CompositeKey.of(7, 3));
    ```
=== "Kotlin"
    ```kotlin
    prices.find(CompositeKey.of(7, 3))
    prices.findMany(listOf(CompositeKey.of(7, 3), CompositeKey.of(8, 3)))
    prices.query().whereKeyNot(CompositeKey.of(7, 3)).get()
    prices.destroy(CompositeKey.of(7, 3))
    ```

`findMany`, `destroy` and `fresh` on a collection split a large key list into several queries that
stay under the binding limit. `whereKey` and `whereKeyNot` send one query, so a list that needs
more bindings than the limit throws `DiwanDatabaseException` and names the limit; use
`findMany` or `destroy` for such a list.

### Write

`save()` inserts a new model with no generated key, so every key column needs a value. A null key
column throws `DiwanDatabaseException` and names the column, never its value. An update, `delete()`,
a soft delete, `refresh()`, `fresh()`, `increment` and `touch` match each key column by the
value it had when the model was loaded. A changed key column therefore updates the row you loaded,
not a row that does not exist yet. `delete()` returns `false` for a model that is not stored.

### Factories

A factory builds a composite model from a row that holds every key column. `make()` returns the
model unsaved, and `create()` stores it, after which `getKey()` returns the `CompositeKey`.

=== "Java"
    ```java
    Factory<ProductLevelPrice> factory = Factory.of(ProductLevelPrice.query.on(db),
        () -> Map.of("product_id", 7, "level_id", 3, "price", 1200));

    ProductLevelPrice draft = factory.make();    // not stored
    ProductLevelPrice price = factory.create();  // stored
    price.getKey();                              // CompositeKey.of(7, 3)
    ```
=== "Kotlin"
    ```kotlin
    val factory = Factory.of(ProductLevelPrice.query.on(db)) {
        mapOf<String, Any>("product_id" to 7, "level_id" to 3, "price" to 1200)
    }

    val draft = factory.make()      // not stored
    val price = factory.create()    // stored
    price.key                       // CompositeKey.of(7, 3)
    ```

A row without a key column fails at save with the `Cannot insert model` message. `raw()` returns
the row as it is and builds no model.

### Paging

`chunkById` and `lazyById` on a composite model page by every key column in order. `cursorPaginate`
does the same when the query has no order, ordering by every qualified key column. On the core
builder, `chunkById`, `chunkByIdDesc`, `eachById`, `lazyById` and `lazyByIdDesc` also take a
`List<String>` of columns:

=== "Java"
    ```java
    prices.query().chunkById(100, batch -> { /* ... */ return true; });

    db.table("product_level_prices").chunkById(100, rows -> { /* ... */ return true; },
        Arrays.asList("product_id", "level_id"));
    ```
=== "Kotlin"
    ```kotlin
    prices.query().chunkById(100) { batch -> /* ... */ true }

    db.table("product_level_prices").chunkById(100, { rows -> /* ... */ true },
        listOf("product_id", "level_id"))
    ```

The list needs at least one name, with no null, blank or duplicate name, or the call throws
`DiwanDatabaseException`. The second page of the query above is:

```sql
select * from "product_level_prices" where "product_id" >= ? and ("product_id" > ? or ("product_id" = ? and ("level_id" > ?))) order by "product_id" asc, "level_id" asc limit 100
```

A page binds at most 2n values for n key columns. A page inside one large group of the first
column scans the rest of that group. If the last row of a page has a null key part, the run stops
with an error that names the table and the column.

The key columns passed to the list forms must be unique per row together, so end the list with the
primary key. A composite `cursorPaginate` needs NOT NULL key columns.

### Aggregates

`loadCount`, `loadSum`, `loadMax` and `loadAggregate` work on a composite model and on a
collection of them. The relation must name explicit columns. The keys are read in chunks, one
query per chunk, and a model with a null key part is skipped.

=== "Java"
    ```java
    price.loadCount("items");
    collection.loadSum("items", "quantity");
    ```
=== "Kotlin"
    ```kotlin
    price.loadCount("items")
    collection.loadSum("items", "quantity")
    ```

### Not available

A composite key does not work with:

- relations that use the composite key as the local, owner or parent key, except `hasOne`, `hasMany`
  and `belongsTo` declared with key lists, which work; see [Composite keys](relations.md#composite-keys);
- a model-valued or factory-valued attribute of a factory, and factory `for` and `has`;
- `ModelKeys` and `foreignIdFor`;
- `getForeignKey()`.

`getKeyName()` throws `DiwanDatabaseException` on a composite model; use `getKeyNames()`. Relations
that name explicit non-key columns still work.

### Example

The `ProductLevelPrice` model above, on SQLite or PostgreSQL:

```sql
-- find(CompositeKey.of(7, 3)), bindings [7, 3]
select * from "product_level_prices" where "product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ? limit 1

-- findMany of two keys, bindings [7, 3, 8, 3]
select * from "product_level_prices" where (("product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ?) or ("product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ?))

-- save() after changing level_id, bindings [price, time, 7, original level]
update "product_level_prices" set "price" = ?, "updated_at" = ? where "product_id" = ? and "level_id" = ?
```

## Query shortcuts

`whereBelongsTo` filters the children of a parent through the `belongsTo` relation the child
declares. Without a name it uses the parent's class name in camel case, so `user` for `User`. Under
R8 or other renaming, pass the relation name:

=== "Java"
    ```java
    ModelQuery<Post> posts = Post.query.on(db);
    posts.query().whereBelongsTo(ada).get();                          // relation "user"
    posts.query().whereBelongsTo(ada, "author").get();
    posts.query().whereBelongsTo(List.of(ada, sam), "author").get();  // one in clause
    posts.query().where("pinned", true).orWhereBelongsTo(ada, "author").get();
    ```
=== "Kotlin"
    ```kotlin
    val posts = Post.query.on(db)
    posts.query().whereBelongsTo(ada).get()                          // relation "user"
    posts.query().whereBelongsTo(ada, "author").get()
    posts.query().whereBelongsTo(listOf(ada, sam), "author").get()  // one in clause
    posts.query().where("pinned", true).orWhereBelongsTo(ada, "author").get()
    ```

The methods refuse an empty collection, a parent of the wrong class and a parent without a key
value.

### Plucked values read through casts

`pluck(column)`, `pluck(column, key)` and `value(column)` return values the way `get()` reads them:
through the model's accessor, else its cast (including casts added with `withCasts`), looked up by
the column's result name (the alias in `col as alias`, else the part after the last dot).
`pluck(column, key)` returns a map from the key column to the column; the key is read the same way,
so an enum cast on the key gives enum keys, and a repeated key keeps the last value.

=== "Java"
    ```java
    Map<Object, Object> ids = Member.query.on(db).query().pluck("id", "code");   // code -> id
    List<Object> statuses = Member.query.on(db).query().pluck("status");        // Status values, given an enum cast on status
    ```
=== "Kotlin"
    ```kotlin
    val ids = Member.query.on(db).query().pluck("id", "code")   // code -> id
    val statuses = Member.query.on(db).query().pluck("status")  // Status values, given an enum cast on status
    ```

When the result name has an accessor or a cast, one model is built per row, so the model's
`retrieved` hook runs for each row. That model holds only the plucked column (and the key
column), so an accessor that reads other attributes sees them as absent. With neither, the raw
values come back and no model is built.
For raw driver values use `toBase().pluck(...)` or `toBase().value(...)`.

## Scopes

A global scope adds a constraint to every query of a model, including eager loads and `whereHas`.
Register it once at start-up, with a name:

=== "Java"
    ```java
    posts.addGlobalScope("tenant", q -> q.where("tenant_id", 7));

    posts.query().withoutGlobalScope("tenant").get();   // one query without it
    posts.query().withoutGlobalScopes().get();
    ```
=== "Kotlin"
    ```kotlin
    posts.addGlobalScope("tenant", Consumer<EloquentBuilder<*>> { q -> q.where("tenant_id", 7) })

    posts.query().withoutGlobalScope("tenant").get()   // one query without it
    posts.query().withoutGlobalScopes().get()
    ```

A scope may add query clauses only. It must be stateless and must not run a query itself. A class
that implements `Scope` registers through `addGlobalScope(Scope)`; a lambda needs a name. A local
scope is a reusable step you apply to one query:

=== "Java"
    ```java
    posts.query().scope(q -> q.where("published", true)).get();
    ```
=== "Kotlin"
    ```kotlin
    posts.query().scope { q -> q.where("published", true) }.get()
    ```

## Soft deletes

Turn them on with `softDeletes()` returning `true`. Then:

| You want to | Use |
|---|---|
| Soft delete | `delete()` sets `deleted_at` (and `updated_at`) |
| Remove the row for good | `forceDelete()` |
| Restore | `restore()` |
| Check | `trashed()` |
| Read with trashed rows, or only those | `query().withTrashed()`, `query().onlyTrashed()` |
| Find a trashed row or create it | `restoreOrCreate(attributes)`, `createOrRestore(attributes)` on the query |

A unique index also covers trashed rows, so a plain `create` that reuses a key held by a trashed
row fails. `restoreOrCreate` finds the trashed row and restores it. `forceDelete()` on a query skips
only the soft-delete scope, so a tenant scope still applies.

## Models inside a transaction

A model bound to the root connection joins a transaction that the same thread opened with
`db.transaction(...)`. The model needs no `tx` for this. A `beginTransaction()` scope does not bind the thread, so pass the scope.

=== "Java"
    ```java
    db.transaction(tx -> {
        User ada = users.create(Map.of("name", "Ada", "email", "ada@example.com"));
        ada.increment("logins");
        ada.touch();
        throw new IllegalStateException("payment declined");   // the create and both updates roll back
    });
    ```
=== "Kotlin"
    ```kotlin
    db.transaction {
        val ada = users.create(mapOf("name" to "Ada", "email" to "ada@example.com"))
        ada.increment("logins")
        ada.touch()
        throw IllegalStateException("payment declined")   // the create and both updates roll back
    }
    ```

These writes roll back with the transaction: `save`, `update`, `delete`, soft delete, `restore`,
`forceDelete`, `increment`, `decrement`, `touch`, and the relation writes `create`, `save`, `attach`,
`detach`, `sync`, `toggle` and `updateExistingPivot`.

- `saveOrFail()` inside the transaction is a savepoint. When it fails, only that save rolls back.
- After-commit listeners and observers run once, after the outermost commit. They never run when the
  transaction rolls back, and a rolled-back savepoint drops only the listeners registered inside it.
- Other threads do not join the transaction. For the limits, see
  [Threads](connections.md#threads).
- With thread-bound transactions switched off (`threadBoundTransactions(false)`), bind each model to
  the transaction with `User.query.on(db.on(tx))`.

### After a rollback

When the transaction or a savepoint rolls back, each model written in it gets back, at once, what it
had before its first write at that level: `exists()`, `wasRecentlyCreated()`, id, attributes,
originals, unsaved changes and connection. This covers `save`, `saveOrFail`, relation saves, `touch`,
`increment`, `decrement`, `delete`, `forceDelete`, soft delete and `restore`. So the next `save()`
writes the right row:

=== "Java"
    ```java
    User ada = users.newModel();
    ada.setAttribute("email", "ada@example.com");
    try {
        db.transaction(tx -> {
            ada.save();
            throw new IllegalStateException("payment declined");
        });
    } catch (IllegalStateException e) {
        ada.exists();   // false: the insert was rolled back
        ada.getKey();   // null
    }
    ada.save();         // inserts the row
    ```
=== "Kotlin"
    ```kotlin
    val ada = users.newModel()
    ada.setAttribute("email", "ada@example.com")
    try {
        db.transaction {
            ada.save()
            throw IllegalStateException("payment declined")
        }
    } catch (e: IllegalStateException) {
        ada.exists()   // false: the insert was rolled back
        ada.key        // null
    }
    ada.save()         // inserts the row
    ```

A value you set after that write and did not save is dropped. With `transaction(callback, attempts)`,
a model made outside the callback is inserted again on the next try.

The limits:

- A rollback by an outside owner of the transaction (Spring, a raw JDBC connection) is not seen.
- These are not put back: a model you only read or refreshed, a copy made with `withoutRelations()`,
  and a foreign key you set with `associate()`.
- On a retry, a value set before the save inside the callback is still set. So
  `set(get() + 10)` on a model made outside the callback adds 20. Load the model inside the callback.
- A write made directly on a `session(...)` connection while its own transaction is open is not
  tracked. Save through the connection the callback gives you.
- A commit whose outcome is unknown counts as a rollback, as in `saveOrFail()`; the row may exist.
- A `beginTransaction()` scope you never close is never rolled back by Diwan, so its models are not put back. Use try-with-resources.
- A `Connection` wrapper of your own must forward every method. Kotlin's `by` skips Java default methods, so models saved through it are not put back.

## Events and observers

Register listeners once, at start-up, on the model's `ModelQuery`:

=== "Java"
    ```java
    posts.events()
            .saving(post -> {                       // return false to stop the save
                if (post.getString("slug") == null) {
                    post.setAttribute("slug", slugOf(post.getString("title")));
                }
                return true;
            })
            .created(post -> auditLog.record("post created", post.getKey()));

    posts.events().observe(new PostObserver());     // a ModelObserver<Post>
    ```
=== "Kotlin"
    ```kotlin
    posts.events()
        .saving { post ->                       // return false to stop the save
            if (post.getString("slug") == null) {
                post.setAttribute("slug", slugOf(post.getString("title")))
            }
            true
        }
        .created { post -> auditLog.record("post created", post.key) }

    posts.events().observe(PostObserver())     // a ModelObserver<Post>
    ```

The events are `retrieved`, `saving`, `saved`, `creating`, `created`, `updating`, `updated`,
`deleting`, `deleted`, `softDeleted`, `restoring`, `restored`, `forceDeleting`, `forceDeleted` and
`replicating`. The six that run before a write can halt it by returning `false`. Only `false`
halts; `true` lets the next listener run.

`events().afterCommit()` and `ModelObserver.afterCommit()` hold a listener until the outermost
transaction commits. A rollback drops it. Where the model's connection cannot wait for the commit (see [afterCommit and afterRollback](connections.md#aftercommit-and-afterrollback)), a write to a model with such listeners throws `diwan.database.AFTER_COMMIT_UNAVAILABLE` before any row is written, and the message gives the reason. Bind the model to the connection that owns the transaction, such as `posts.on(tx)`. Skip events with `Model.withoutEvents(() -> ...)` (this
thread only) or `saveQuietly()`, `deleteQuietly()`. A listener that saves its own model must use
`saveQuietly()`, or it calls itself again. Builder writes such as `query().update(...)` load no
model and fire no event.

A [row change hook](connections.md#row-changes) is not a model event: it also hears `saveQuietly()`, `deleteQuietly()` and builder writes. When it fails, the save fails and nothing is written. On a table it watches, a model whose key was changed cannot be saved.

## Time zone

A model hands date-times to your code as `Instant`. The time zone says which moment a stored wall
time stands for (text `yyyy-MM-dd HH:mm:ss`, a `LocalDateTime`, a `timestamp` column without zone),
and how a moment is written back. A value that carries an offset is already a moment and is not
affected.

A model finds its zone in this order:

1. the model's `timeZone()` hook;
2. the connection's `timezone` option (see [Configuration](configuration.md));
3. UTC.

A model that was loaded or saved keeps the zone it was read or written with, so `toMap()`, `toJson()` and `getInstant` still work after the database manager is closed or the default resolver is reset. `replicate()` and `withoutRelations()` copy the zone, a rollback puts it back, `setConnection` drops it and `refresh()` takes it again. A `timeZone()` hook always wins. It also writes its dates in that zone, so load the model again after you switch resolvers.

A model with no connection uses UTC. Set the option on the connection, then override the hook only
for a table that keeps another zone. `DatabaseConfigFile` reads the option from `DB_TIMEZONE`:

```properties
DB_TIMEZONE=Asia/Dubai
```

=== "Java"
    ```java
    public class ImportedBooking extends Model {
        @Override
        protected ZoneId timeZone() { return ZoneOffset.UTC; }   // this table stores UTC
    }

    ZoneId zone = booking.getTimeZone();   // Asia/Dubai on a Booking with no override
    ```
=== "Kotlin"
    ```kotlin
    class ImportedBooking : Model() {
        override fun timeZone(): ZoneId = ZoneOffset.UTC   // this table stores UTC
    }

    val zone: ZoneId = booking.getTimeZone()   // Asia/Dubai on a Booking with no override
    ```

With `Asia/Dubai`, a stored `2026-12-09 14:30:00` is read as `2026-12-09T10:30:00Z`, and saving that
moment writes `2026-12-09 14:30:00` back.

The zone applies to timestamps (`created_at`, `updated_at`), the soft delete `deleted_at`, the
`datetime` and `datetime:<format>` casts (they store wall times in the zone), the `date` cast (the date in the zone), `getInstant`,
dirty checks and eager loading by date-time keys. It does not apply to:

- `toMap()` and `toJson()`, which stay UTC ISO-8601 with `Z`, including the `datetime:<format>` output;
- the plain query builder (`toBase()`) and the moments that drivers bind;
- models that use `TimestampFormat.INSTANT`.

To show a serialized moment in the zone, convert it in your code:

=== "Java"
    ```java
    ZonedDateTime local = Instant.parse((String) booking.toMap().get("created_at"))
            .atZone(booking.getTimeZone());
    ```
=== "Kotlin"
    ```kotlin
    val local = Instant.parse(booking.toMap()["created_at"] as String)
        .atZone(booking.getTimeZone())
    ```

### Where clauses

A moment you bind in a `where` on the model query, against a model date column, is converted to
the column's stored form in the model's time zone. This holds on every driver. Model date columns
are the timestamps (`created_at`, `updated_at`), `deleted_at`, and columns with a `datetime`,
`timestamp`, `date` or `instant` cast.

=== "Java"
    ```java
    Instant from = Instant.parse("2026-12-09T00:00:00Z");
    Instant to = Instant.parse("2026-12-10T00:00:00Z");

    List<Booking> recent = Booking.query.on(manager.query())
            .where("created_at", ">=", from)
            .get();

    List<Booking> day = Booking.query.on(manager.query())
            .whereBetween("created_at", from, to)
            .get();
    ```
=== "Kotlin"
    ```kotlin
    val from = Instant.parse("2026-12-09T00:00:00Z")
    val to = Instant.parse("2026-12-10T00:00:00Z")

    val recent = Booking.query.on(manager.query())
        .where("created_at", ">=", from)
        .get()

    val day = Booking.query.on(manager.query())
        .whereBetween("created_at", from, to)
        .get()
    ```

With `Asia/Dubai`, the first query compares against `2026-12-09 04:00:00`.

These value types are accepted:

- `Instant`, `OffsetDateTime` and `ZonedDateTime`.
- `LocalDateTime`, read in the model's zone like `save()` does. A time in a DST gap moves
  forward. A time in an overlap takes the earlier offset.
- `LocalDate` on a datetime column is the start of that day in the zone.
- A `Long` or `Integer` on a `timestamp` cast is epoch seconds.
- A `String` is sent as written, so `fromDateTime(...)` still works but is optional.
- Any other number on a text date column throws `DATE_VALUE_NOT_STORABLE`.

The conversion covers `where`, `orWhere`, `whereNot`, `orWhereNot`, `where(Map)`, the `whereIn`
family, the `whereBetween` family, `whereRowValues`, and `whereDate`, `whereTime`, `whereDay`,
`whereMonth` and `whereYear`. It also covers `firstWhere`, `firstOrCreate` and the other lookup
methods, scopes, and `whereHas` and `whereRelation` (these use the related model's zone).

#### Precision

The stored form can be coarser than the value. The default pattern stores whole seconds, so
`10:00:00.700` cannot be stored exactly. A value that is exact keeps its operator. Otherwise:

| Operator | Becomes |
|---|---|
| `>=`, `>` | `>` stored |
| `<`, `<=` | `<=` stored |
| `between` | `>` low and `<=` high |
| `=`, `<>`, `in`, `not in` | throws `DATE_VALUE_NOT_STORABLE` |

For example, a row stored as `10:00:00` and the value `10:00:00.700`: `created_at >= value`
becomes `created_at > '10:00:00'`, so the row is not returned, which is right because it is
earlier than the value. `created_at <= value` becomes `created_at <= '10:00:00'` and returns it.

The lookup creators (`firstOrCreate`, `updateOrCreate`, `firstOrNew`, `createOrFirst`) look up the
value as it would be stored, so they find the row they create.

Ranges need a date pattern that sorts as text. It holds the fields from year down to fraction, and
may use quoted literals and the separators `-`, `:`, `.`, space and `/`. With any other pattern a
range throws, and equality still works.

Good to know:

- A `LocalDate` on a datetime column means midnight in the model zone, so `=` matches only
  midnight. Use `whereDate` for a whole day.
- On an `INSTANT` form column a number is sent as written (microseconds since the epoch), not
  converted.
- On a `timestamp` cast a `Long` or `Integer` is epoch seconds. A value in milliseconds lands far
  in the future.
- A `String` is sent as written and compared as text. Pass the stored form (`fromDateTime`) or a
  `java.time` value.
- `firstOrCreate`, `updateOrCreate`, `firstOrNew` and `createOrFirst` match any row in the same
  stored unit (a whole second with the default pattern).
- `whereRowValues`: a value finer than the stored form throws for any operator. It is not
  rewritten.

#### What stays as written

These are not converted:

- nested `where(q -> ...)` closures;
- `toBase()` and `whereRaw`;
- a relation's `rawUpdate`, which uses the base query;
- a column of another (joined) table;
- a column name in another case, or with a JSON path.

A column name is converted when it is the bare attribute name or is qualified with the model's own
table (or the alias on an aliased query). Other qualifiers stay as written.

!!! note "Daylight saving overlap"
    When the clocks go back, the repeated hour is not ordered in wall text. A range across it can
    miss or repeat rows. For such a table, prefer UTC, a fixed offset, or the `INSTANT` form.

On PostgreSQL `timestamptz` (the `INSTANT` form), `whereDate` takes the date in the server's session
zone.

A `datetime:<format>` cast pattern only shapes output. Storage and `where` use the model's
`dateFormat`.

A model's `timeZone()` hook changes only how that model reads and writes. It does not change the
session zone, so database defaults such as `CURRENT_TIMESTAMP` on that connection still use the
connection's zone.

#### Bulk writes

`update(Map)`, the extra columns of `increment` and `decrement`, and `upsert` rows convert moments
on model date columns like `save()` does, floored to the stored form. Values Diwan fills itself
(`updated_at`, `deleted_at`) are unchanged. `setAttribute` on `created_at` or `updated_at` without a
cast now stores the stored form too.

### Changing the zone

!!! warning "Changing the zone does not change stored rows"
    Rows written before the change are read in the new zone, so each shifts by the difference
    between the zones. Change the zone only together with a migration that rewrites those columns.

A PostgreSQL migration that moves a `timestamp` column from UTC to Dubai wall time runs the
conversion in SQL:

=== "Java"
    ```java
    @Override
    public void up(Schema schema) {
        schema.connection().update(
            "update bookings set created_at = (created_at at time zone 'UTC') at time zone 'Asia/Dubai'");
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun up(schema: Schema) {
        schema.connection().update(
            "update bookings set created_at = (created_at at time zone 'UTC') at time zone 'Asia/Dubai'")
    }
    ```

SQLite has no zone functions, so read the rows and write them back:

=== "Java"
    ```java
    ZoneId zone = ZoneId.of("Asia/Dubai");
    DateTimeFormatter text = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    for (Row row : query.table("bookings").select("id", "created_at").get()) {
        Instant moment = LocalDateTime.parse(row.getString("created_at"), text)
                .toInstant(ZoneOffset.UTC);
        connection.update("update bookings set created_at = ? where id = ?",
                text.format(moment.atZone(zone)), row.getLong("id"));
    }
    ```
=== "Kotlin"
    ```kotlin
    val zone = ZoneId.of("Asia/Dubai")
    val text = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    for (row in query.table("bookings").select("id", "created_at").get()) {
        val moment = LocalDateTime.parse(row.getString("created_at"), text)
            .toInstant(ZoneOffset.UTC)
        connection.update("update bookings set created_at = ? where id = ?",
            text.format(moment.atZone(zone)), row.getLong("id"))
    }
    ```

### Daylight saving

Any zone works. In the hour that repeats when clocks go back, one wall time stands for two moments
and is read as the earlier one. A wall time inside the hour that clocks skip is moved forward. For a
new table, prefer UTC or a fixed offset, or store moments with `TimestampFormat.INSTANT` and
`timestampTz` columns (see [column types](schema.md#column-types)).

For an exact match (`where`, `whereIn`), a date format without an offset writes both moments of the repeated hour as the same text. A match on the first one works, and a match on the second is refused with `DATE_VALUE_NOT_STORABLE`, saying that the local time occurs twice. A format that holds an offset, such as `yyyy-MM-dd HH:mm:ssxxx`, matches each of them. Such a format cannot be used for a range.

### SQLite defaults

On SQLite, a `CURRENT_TIMESTAMP` default is always UTC. On a connection with another zone, let the
model fill the timestamps instead of using `useCurrent()`.

## Serialization

`toMap()`, `toJson()` and `toPrettyJson()` apply `visible()`, then `hidden()`, then `appends()`. Moments come out as
ISO-8601 UTC with microseconds, whatever the model's [time zone](#time-zone). Loaded relations follow the attributes, and a cycle ends.
A `Model` is a `Jsonable` (`org.aristonis.diwan.contracts.support`), so it also has `toJson(JsonEncoder)`, which writes `toMap()` with the encoder you pass.

=== "Java"
    ```java
    @Override
    protected List<String> hidden() { return List.of("password"); }

    String json = user.toJson();              // compact
    String pretty = user.toPrettyJson();      // indented, relations included
    ```
=== "Kotlin"
    ```kotlin
    override fun hidden(): List<String> = listOf("password")

    val json = user.toJson()              // compact
    val pretty = user.toPrettyJson()      // indented, relations included
    ```

`toJson()` and `toPrettyJson()` use the model's [JSON codec](#json-codec). The built-in codec and the result lists use the same writer, so
with it `user.toJson()` equals the item of that user in `users.toJson()`. A `ModelCollection` and the other result lists have `toJson()` and
`toPrettyJson()` too. They leave hidden attributes out. In the pretty form of a list, each model is one compact line, with its relations inside that line.
For a fully indented text of one model, call its own `toPrettyJson()`.

=== "Java"
    ```java
    ModelCollection<User> all = users.all();
    String json = all.toJson();             // each item is the text of that model
    String pretty = all.toPrettyJson();     // one compact line per model
    ```
=== "Kotlin"
    ```kotlin
    val all = users.all()
    val json = all.toJson()             // each item is the text of that model
    val pretty = all.toPrettyJson()     // one compact line per model
    ```

What the built-in writer does with a value:

- Non-ASCII letters and emoji are written as they are. So are `/`, `<`, `>`, `&`, U+2028 and U+2029: the text is not HTML-safe, so escape it before you put it in an HTML page or a script block.
- A value it cannot write, such as a `NaN` or infinite number, a `byte[]`, or a string with a lone surrogate, throws `DiwanContractsJsonEncodingException` (`org.aristonis.diwan.contracts.support`), with a `diwan.contracts.JSON_*` code. The message does not name the model. See [JSON write errors](errors.md#json-write-errors).
- A map or list that holds itself, and nesting past 512 levels, throws `DiwanContractsJsonTooDeepException` from both `toMap()` and `toJson()`.

Rows and plucked values are written as the database driver returned them, so `toJson()` on them fails when a column holds a date, a time, a UUID or a `byte[]`. Turn such a column into text first, or read models: `toMap()` of a model gives moments as text.

### JSON codec

A `JsonCodec` is the model's JSON writer and reader: `encoder()` returns the `JsonEncoder` of diwan-contracts that writes, and `decode` reads.
The model uses it for `toJson()`, `toPrettyJson()`, the JSON casts and the dirty check. The built-in one, `JsonCodec.standard()`, is strict RFC 8259 and
adds no JSON dependency. It refuses to read a number literal longer than 10,000 characters, with `JSON_DECODE_FAILED`. To use Jackson or Gson, implement `JsonCodec` and return it from `jsonCodec()`:

=== "Java"
    ```java
    public final class MyEncoder implements JsonEncoder {
        @Override
        public String encode(Object value) { return yourJson.compact(value); }

        @Override
        public String encodePretty(Object value) { return yourJson.pretty(value); }
    }

    public final class MyCodec implements JsonCodec {
        private static final JsonEncoder ENCODER = new MyEncoder();

        @Override
        public JsonEncoder encoder() { return ENCODER; }

        @Override
        public Object decode(String text) { return yourJson.read(text); }
    }

    // in the model
    private static final JsonCodec CODEC = new MyCodec();

    @Override
    protected JsonCodec jsonCodec() { return CODEC; }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncoder : JsonEncoder {
        override fun encode(value: Any?): String = yourJson.compact(value)

        override fun encodePretty(value: Any?): String = yourJson.pretty(value)
    }

    class MyCodec : JsonCodec {
        private val encoder = MyEncoder()

        override fun encoder(): JsonEncoder = encoder

        override fun decode(text: String): Any? = yourJson.read(text)
    }

    private val CODEC = MyCodec()  // one shared instance

    // in the model
    override fun jsonCodec(): JsonCodec = CODEC
    ```

Your encoder follows every rule of `JsonEncoder`: it writes a `Jsonable` and an `Arrayable`, keeps the depth limit, never returns `null`, and fails with
the contracts JSON errors. `decode` throws `JsonException`. A JSON library used on its own does not do all of this, so check the encoder with
`JsonEncoderContract` from `org.aristonis:diwan-contracts-testing`, in the same version as diwan-contracts, added in test scope:

=== "Java"
    ```java
    class MyEncoderContractTest {

        @Test
        void followsTheEncoderContract() {
            new JsonEncoderContract(MyEncoder::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncoderContractTest {

        @Test
        fun followsTheEncoderContract() {
            JsonEncoderContract { MyEncoder() }.verifyAll()
        }
    }
    ```

A result list does not use the model's codec: `users.all().toJson()` uses the built-in writer. Pass your encoder to write a list with it:

=== "Java"
    ```java
    String json = users.all().toJson(new MyEncoder());
    ```
=== "Kotlin"
    ```kotlin
    val json = users.all().toJson(MyEncoder())
    ```

## Chunks, lazy reads, cursors and pages

=== "Java"
    ```java
    users.query().orderBy("id").chunk(500, batch -> { batch.forEach(this::sync); return true; });
    users.query().chunkById(500, batch -> { /* rows may change here */ return true; });

    for (User u : users.query().orderBy("id").lazy(1000)) { /* one page at a time */ }

    try (QueryCursor<User> cursor = users.query().orderBy("id").cursor()) {
        for (User u : cursor) { /* streams one row at a time */ }
    }

    ModelPage<User> page = users.query().orderBy("name").paginate(20, 2);
    page.items();   // ModelCollection<User>
    page.total();
    ```
=== "Kotlin"
    ```kotlin
    users.query().orderBy("id").chunk(500) { batch -> batch.forEach { sync(it) }; true }
    users.query().chunkById(500) { batch -> /* rows may change here */ true }

    for (u in users.query().orderBy("id").lazy(1000)) { /* one page at a time */ }

    users.query().orderBy("id").cursor().use { cursor ->
        for (u in cursor) { /* streams one row at a time */ }
    }

    val page = users.query().orderBy("name").paginate(20, 2)
    page.items()   // ModelCollection<User>
    page.total()
    ```

`chunk` pages by offset, so use `chunkById` when rows change during the loop. Always close a
`cursor()`: an open one keeps its connection. A cursor refuses eager loads; `lazy()` loads them per
page. `simplePaginate` and `cursorPaginate` work as on the query builder. `whereRowValues` and `orWhereRowValues` work as there too; see [Row values](query-builder.md#row-values). On a model with a
composite key they page by every key column; see [Paging](#paging).

## Limits

- Models are not thread-safe. Share the `ModelQuery`; give each thread its own instances.
- Without a `bool` cast, a `Boolean` set on a SQLite column reads back as `1` and stays dirty
  against `true`.
- Diwan does no cryptography. An encrypted column must be text, cannot be used in a `where`
  clause, and an encrypter failure surfaces as `InvalidCastException`.
- Diwan does no hashing. A hashed column must be text, a `hashed` cast takes a `String` only,
  and a hasher failure surfaces as `InvalidCastException`.
- A `binary:uuid` or `binary:ulid` column must be `binary()`, a `where` clause on it takes the bytes from `BinaryIds`, and a stored value that is not 16 bytes surfaces as `InvalidCastException`.
- Listeners and scopes belong to the class registered with `ModelQuery.of`; a subclass registered
  separately has its own list.
- A composite key does not work with relations keyed on it, except `hasOne`, `hasMany` and `belongsTo` declared with key lists; see [Composite keys](relations.md#composite-keys). It also does not work with `ModelKeys`, `foreignIdFor`, `getForeignKey()`, factory `for` and `has`, or a model-valued factory attribute.

See [Relations](relations.md) for relations, and [Errors](errors.md).

## Method reference

Public methods that the sections above do not cover, one row per method name (overloads share a row).

| Method | On | What it does | Example |
|---|---|---|---|
| `getInteger` `getLong` `getDouble` `getBigDecimal` `getBoolean` `getInstant` | `Model` | Typed reads of an attribute: from any whole number or numeric text (`getInteger`, `getLong`), a number (`getDouble`), an exact decimal (`getBigDecimal`), a boolean (`getBoolean`: non-zero or `1`/`true`) or a moment (`getInstant`). | `post.getInteger("views")` |
| `hasAttribute` | `Model` | Returns whether the model holds an attribute, even a null one. | `post.hasAttribute("title")` |
| `hasCast` `getCasts` `mergeCasts` `withCasts` | `Model`, `EloquentBuilder` | Casts: `hasCast` tells whether an attribute has one, `getCasts` returns the resolved casts, `mergeCasts` adds casts to one instance and `withCasts` (on a query) casts columns of every model it reads. | `post.mergeCasts(Map.of("meta", "json"))` |
| `getOriginal` `getRawOriginal` `originalIsEquivalent` | `Model` | `getOriginal` returns an attribute's original value through its accessor or cast, `getRawOriginal` as stored with no cast, and `originalIsEquivalent` tells whether the current value equals the original. | `post.getRawOriginal("title")` |
| `isClean` `wasChanged` `getChanges` `getPrevious` | `Model` | Dirty tracking: `isClean` (no given attribute differs from its original), `wasChanged` and `getChanges` (what the last save changed) and `getPrevious` (the values it replaced). | `post.wasChanged("title")` |
| `syncOriginal` `syncOriginalAttribute` `syncOriginalAttributes` `syncChanges` `discardChanges` `setRawAttributes` | `Model` | Reset the change baseline: make current values the originals (all, one or several), record the last save's changes (`syncChanges`), put every attribute back to its original (`discardChanges`), or replace every attribute raw (`setRawAttributes`). | `post.discardChanges()` |
| `preventSilentlyDiscardingAttributes` | `Model` | Sets, for every model in the process, whether `fill` throws for keys it would otherwise drop silently. | `Model.preventSilentlyDiscardingAttributes(true)` |
| `getFillable` `getGuarded` `isFillable` `isGuarded` `isUnguarded` `totallyGuarded` | `Model` | Mass assignment settings: the fillable and guarded keys, whether one key may be set, whether guarding is off on this thread, and whether the model allows no mass assignment at all. | `post.isFillable("title")` |
| `getHidden` `getVisible` `setHidden` `setVisible` `makeHidden` `makeVisible` `getAppends` `setAppends` `append` `withoutAppends` | `Model` | Serialization lists: read or replace the hidden, visible and appended (computed) attributes, add to them (`makeHidden`, `append`), show hidden ones (`makeVisible`) or remove every appended one (`withoutAppends`). | `post.makeHidden("secret")` |
| `compositeKey` | `Model` | The columns of a composite key, two or more; empty by default. Override it to make the key composite. | `protected List<String> compositeKey() { return List.of("product_id", "level_id"); }` |
| `getKeyNames` `isCompositeKey` | `Model` | The key column names (empty with no key) and whether the key spans several columns. | `price.getKeyNames()` |
| `CompositeKey.of` | `CompositeKey` | Builds a key from its values in column order; `size`, `get` and `values` read it back, and equal values make equal keys. | `CompositeKey.of(7, 3)` |
| `getTable` `getKeyName` `getKeyType` `getIncrementing` `getQualifiedKeyName` `qualifyColumn` `getForeignKey` `getPerPage` `getUniqueIdKind` | `Model` | Model settings as the model resolves them: table, primary key name and type, whether the database assigns the key, the key qualified by table (`users.id`), a column qualified by table, the foreign key name other tables use for this model, the default page size and the unique id kind. | `post.getQualifiedKeyName()` |
| `getConnection` `getConnectionName` `setConnection` `getQueryFactory` `newBaseQuery` | `Model` | Connection access: the model's connection and its name, binding the model to a query factory (`setConnection`), the factory it uses, and a new base query builder on the model's table. | `post.newBaseQuery().where("id", 1)` |
| `timeZone` `getTimeZone` | `Model` | The zone of the model's stored wall times: override `timeZone()` to set it; `getTimeZone()` returns it (the hook, else the connection's `timezone`, else UTC). | `booking.getTimeZone()` |
| `Casts.instant` | `Casts` | A cast that stores an `Instant` whatever the model's timestamp format, for `Blueprint.instant` columns. Timestamp columns also need `TimestampFormat.INSTANT`. | `.put("sent_at", Casts.instant())` |
| `Casts.encrypted` | `Casts` | The `encrypted` cast: `encrypted()` stores a string as the encrypter's text, `encrypted(Cast)` wraps another cast (`Casts.json()`, `Casts.jsonUnicode()`, `Casts.collection()`, `Casts.object()`). The model needs an `attributeEncrypter()`. | `.put("secret", Casts.encrypted())` |
| `Casts.hashed` | `Casts` | The `hashed` cast: stores a `String` as the hasher's hash and takes a `String` only. The model needs an `attributeHasher()`. | `.put("password", Casts.hashed())` |
| `Casts.binaryUuid` `Casts.binaryUlid` `BinaryIds` | `Casts` | The `binary:uuid` and `binary:ulid` casts: store a `UUID` or a ULID `String` as 16 bytes in a `binary()` column. `BinaryIds.uuidBytes` and `BinaryIds.ulidBytes` give the bytes for a `where` clause. | `.put("token", Casts.binaryUuid())` |
| `attributeEncrypter` `getAttributeEncrypter` | `Model` | The encrypter the model's `encrypted` casts use: override `attributeEncrypter()` to return your `AttributeEncrypter`, and `getAttributeEncrypter()` reads it. None by default. | `post.getAttributeEncrypter()` |
| `attributeHasher` `getAttributeHasher` | `Model` | The hasher the model's `hashed` casts use: override `attributeHasher()` to return your `AttributeHasher`, and `getAttributeHasher()` reads it. None by default. | `user.getAttributeHasher()` |
| `Casts.decimal` | `Casts` | `decimal(scale)` is the rounding `decimal:N` cast. `decimal(precision, scale[, mode])` is the strict cast: precision and scale as in `Blueprint.decimal`, extra decimals refused unless a rounding mode is given. | `.put("total", Casts.decimal(6, 2))` |
| `getJsonCodec` `getDateFormat` `getTimestampFormat` `setClock` | `Model` | Time and JSON settings: the codec behind JSON casts and the JSON form, the pattern of text timestamps, how timestamps are written, and the clock the model reads timestamps from. | `post.setClock(clock)` |
| `getCreatedAtColumn` `getUpdatedAtColumn` `getDeletedAtColumn` `getQualifiedDeletedAtColumn` `usesTimestamps` | `Model` | Timestamp columns: the created-at, updated-at and deleted-at column names (the last one also qualified by table), and whether the model writes timestamps now. | `post.usesTimestamps()` |
| `freshTimestamp` `freshTimestampValue` `fromDateTime` `updateTimestamps` | `Model` | Timestamp helpers: the current moment from the model's clock, in the form the model stores, converting a moment to that form, and setting `updated_at` (and `created_at` on a new model) unless already dirty. | `post.updateTimestamps()` |
| `withoutTimestamps` `withoutTouchingOn` `touch` `touchQuietly` `touchOwners` | `Model` | Touching: `touch` updates the timestamps and saves, `touchQuietly` does it with listeners silenced, `touchOwners` sets `updated_at` on the relations named in `touches()`, `withoutTimestamps` and `withoutTouchingOn` run a callback with timestamps or owner touches off on this thread. | `post.touch()` |
| `decrement` | `Model`, `EloquentBuilder` | Subtracts an amount (1 by default) from a column of this model's row, as `increment` does for adding; returns the affected rows. | `post.decrement("stock")` |
| `is` `isNot` | `Model` | Tell whether another model is the same row (same key, table and connection in use), or not. A model is always itself, and two models without a key never match. See [Comparing models](#comparing-models). | `a.is(b)` |
| `fresh` | `Model`, `ModelCollection` | Returns a new instance loaded from the database by the key as last read. A collection returns the fresh list, read with one query per connection, and refuses a list of two model classes (`MODEL_CLASS_MISMATCH`). | `post.fresh()` |
| `newInstance` `withoutRelations` `replicate` `replicateQuietly` | `Model` | Copies: `newInstance` makes an empty instance bound to the same connection and clock, `withoutRelations` copies the model without loaded relations, `replicate` makes an unsaved copy without the key and timestamps, and `replicateQuietly` copies with the registered listeners silenced. | `post.replicate()` |
| `forceDeleteQuietly` `restoreQuietly` `updateQuietly` | `Model` | Delete for good, restore or update a model with the registered listeners silenced. | `post.updateQuietly(Map.of("title", "x"))` |
| `isForceDeleting` `isSoftDeletable` `wasRecentlyCreated` | `Model` | State checks: a `forceDelete()` is running, the model opts in to soft deletes, the last save inserted the row. | `post.wasRecentlyCreated()` |
| `getMorphClass` | `Model` | Returns the name stored in a morph type column for this model. | `post.getMorphClass()` |
| `relation` `getRelation` `getRelationValue` `getRelations` `relationLoaded` `setRelation` `setRelations` `unsetRelation` | `Model` | Relation state: build a relation by name (`relation`), read a loaded one without loading (`getRelation`), read it or load it lazily (`getRelationValue`), read all loaded relations, test whether one is loaded, and set, replace or forget loaded relations. | `post.relationLoaded("user")` |
| `loadAggregate` `loadAvg` `loadMax` `loadMin` `loadSum` `loadMorph` `loadMorphCount` | `Model`, `ModelCollection` | Load aggregates of a related column onto the model (`loadSum`, `loadAvg`, `loadMax`, `loadMin`, `loadAggregate`), and load relations or counts onto the owner a morph-to relation has loaded, chosen by the owner's class (`loadMorph`, `loadMorphCount`). They also exist on `ModelCollection`. | `post.loadSum("comments", "votes")` |
| `count` | `EloquentBuilder` | Counts the matching rows (the aggregate forms `sum`, `avg`, `min` and `max` work the same way). | `Post.query.on(db).query().where("published", true).count()` |
| `all` | `ModelQuery` | Returns every model of the table. | `Post.query.on(db).all()` |
| `destroy` `forceDestroy` | `ModelQuery` | Load the models with the given keys and delete each one, so each runs its hooks (`forceDestroy` includes trashed ones and deletes them for good). | `Post.query.on(db).destroy(1, 2)` |
| `forceCreate` | `EloquentBuilder`, `ModelQuery` | Fills a new model from a map ignoring the guards, and saves it. | `Post.query.on(db).forceCreate(attrs)` |
| `createOrFirst` | `EloquentBuilder` | Creates a model; when a unique index refuses it, returns the existing match instead. | `Post.query.on(db).query().createOrFirst(attrs)` |
| `findMany` `findOr` `findOrNew` `firstOr` `firstOrFail` `firstWhere` `sole` | `EloquentBuilder` (`findMany` also `ModelQuery`) | More finders: `findMany` (several keys, no query for an empty list), `findOr`/`firstOr` (callback result when none), `findOrNew` (a new unsaved model), `firstOrFail`, `firstWhere` (column equals value) and `sole` (the only match, reading at most two rows). | `Post.query.on(db).query().firstWhere("slug", s)` |
| `each` `lazyById` | `EloquentBuilder` | Read in bulk: `each` hands every model to a predicate (until it returns false); `lazyById` returns the models as a lazy sequence read in chunks by primary key. | See [Chunks, lazy reads, cursors and pages](#chunks-lazy-reads-cursors-and-pages) |
| `hydrate` | `EloquentBuilder`, `ModelQuery` | Builds models from raw rows without running a query. | `Post.query.on(db).hydrate(rows)` |
| `getModel` `getModelClass` `newModel` | `EloquentBuilder`, `ModelQuery` | The model the query is built on: an instance of it (`getModel`), its class (`getModelClass`), or a new empty model bound to the entry's connection and clock (`newModel`). | `Post.query.on(db).newModel()` |
| `using` `withClock` | `ModelQuery` | Return an entry whose models find their factory by connection name in a resolver (`using`), or read timestamps from a given clock (`withClock`). | `Post.query.on(db).withClock(clock)` |
| `preventsLazyLoading` | `ModelQuery` | Returns whether lazy loading is prevented, as set by `preventLazyLoading(boolean)`. | `ModelQuery.preventsLazyLoading()` |
| `addGlobalScopes` `clearGlobalScopes` `getGlobalScope` `getGlobalScopes` `hasGlobalScope` `removeGlobalScope` `withGlobalScope` `withoutGlobalScopesExcept` `removedScopes` `scopes` | `ModelQuery`, `EloquentBuilder` | Scope registry: add several global scopes at once, clear, get, list, test or remove them by name, add one to a single query, drop every scope but the named ones, list the removed names, and apply several local scopes in order (`scopes`). | `Post.query.on(db).query().withoutGlobalScopesExcept("tenant")` |
| `withoutTrashed` | `EloquentBuilder` | Excludes soft-deleted rows, also after `withTrashed()`. | `Post.query.on(db).query().withoutTrashed()` |
| `withOnly` `without` `getEagerLoads` | `EloquentBuilder` | Eager loads: `withOnly` replaces every eager load, `without` removes eager loads by exact path (`without("posts")` keeps `posts.comments`), `getEagerLoads` returns the current set. | `Post.query.on(db).query().withOnly("user")` |
| `toBase` `getBindings` `toSql` `lock` `lockForUpdate` `sharedLock` | `EloquentBuilder` | Reach the SQL layer: a copy of the wrapped query builder with global scopes applied (`toBase`), the select's bindings and SQL (`getBindings`, `toSql`), and row locks (`lock`, `lockForUpdate`, `sharedLock`). | `Post.query.on(db).query().lockForUpdate()` |
| `forPage` `skip` `take` `reorder` `inRandomOrder` `oldest` `orderByDesc` `orderByRaw` `pluck` `value` `selectRaw` `leftJoin` | `EloquentBuilder` | Query builder methods that `EloquentBuilder` forwards, with the same meaning as on the query builder: paging (`forPage`, `skip`, `take`), ordering (`reorder`, `inRandomOrder`, `oldest`, `orderByDesc`, `orderByRaw`), `selectRaw` and `leftJoin`. `pluck` (also `pluck(column, key)`, which returns a map) and `value` read through casts and accessors, see [Plucked values read through casts](#plucked-values-read-through-casts). | See [Query builder](query-builder.md) |
| `whereBelongsTo` `orWhereBelongsTo` | `EloquentBuilder` | Filters children by a parent through the `belongsTo` relation: by default the parent's class name in camel case, or the relation name given second. A collection gives one `in` clause. The `or` form joins with OR. | `Post.query.on(db).query().whereBelongsTo(ada, "author")` |
| `fillAndInsert` `fillAndInsertOrIgnore` `fillAndInsertGetId` | `EloquentBuilder` | Fill each row as `fill` does, without the fillable guard, then insert the rows in one statement (`fillAndInsertGetId` inserts one row and returns its key). | `Member.query.on(db).query().fillAndInsert(rows)` |
| `whereKey` `whereKeyNot` | `EloquentBuilder` | Constrain the qualified primary key: `users.id = ?`, or `in` for a collection (`whereKeyNot` excludes). | `Post.query.on(db).query().whereKey(ids)` |
| `whereGroup` `orWhereGroup` | `EloquentBuilder` | Add a parenthesised group of clauses built on an `EloquentBuilder` for the same model (`orWhereGroup` joins with OR). | `q.whereGroup(g -> g.where("a", 1).orWhere("b", 2))` |
| `whereInstantBetween` | `EloquentBuilder` | Adds a clause for moments in a half-open range. | `q.whereInstantBetween("created_at", from, to)` |
| `whereBetween` `whereNotBetween` `orWhereBetween` `whereColumn` `orWhereColumn` `whereDate` `whereDay` `whereMonth` `whereYear` `whereTime` `whereExists` `whereNotExists` `whereIn` `whereNotIn` `orWhereIn` `orWhereNotIn` `whereLike` `whereNotLike` `orWhereLike` `whereNot` `orWhereNot` `whereNull` `orWhereNull` `whereNotNull` `orWhereNotNull` `whereRaw` `orWhereRaw` | `EloquentBuilder` | The query builder's `where` family, also available on `EloquentBuilder` with the same meaning (`or...` forms join with OR). | See [Query builder](query-builder.md) |
| `whereDoesntHave` `orWhereDoesntHave` `orDoesntHave` `orHas` `orWhereHas` `orWhereRelation` | `EloquentBuilder` | Relation existence with `OR` and negation: no related model matching a constraint (`whereDoesntHave`), the `or` forms, and an or condition on a related model's column (`orWhereRelation`). | `Post.query.on(db).query().whereDoesntHave("comments")` |
| `whereDoesntHaveMorph` `doesntHaveMorph` `orDoesntHaveMorph` `orHasMorph` `orWhereDoesntHaveMorph` `orWhereHasMorph` `whereMorphRelation` `whereMorphDoesntHaveRelation` `orWhereMorphRelation` `orWhereMorphDoesntHaveRelation` `whereNotMorphedTo` `orWhereMorphedTo` `orWhereNotMorphedTo` | `EloquentBuilder` | Morph-to existence queries: an owner of one of the given types (or none), with a constraint or a column comparison, and whether a morph-to points at a target. The `or` forms join with OR. | `q.orHasMorph("imageable", Post.class)` |
| `contains` `modelKeys` `size` | `ModelCollection` | Collection basics: whether the list holds a model (the same row, as `is`) or a key (matched as `find` does), the primary keys in list order, and the number of models. See [Comparing models](#comparing-models). | `posts.modelKeys()` |
| `toMap` `groupBy` `toSet` `findFirst` `stream` | `ModelCollection` | `ModelCollection` is an `EnumerableList`: a read-only `List` that is also an `Enumerable`, so it offers `toMap`, `groupBy`, `toSet`, `findFirst` and `stream`. It refuses every change, even one that would change nothing, and `modelKeys()` returns an `EnumerableList<Object>`. Model `lazy` and `cursor` follow the same rules as the query builder, see [Result rows](query-builder.md#result-rows). | `posts.toMap(Model::getKey)` |
| `hasMorePages` | `ModelPage`, `SimpleModelPage` | Returns whether a page follows this one. | `page.hasMorePages()` |
| `currentPage` `lastPage` | `ModelPage`, `SimpleModelPage` | Page numbers on a page object: the current page from 1, and the last page. | `page.lastPage()` |
| `nextCursor` `previousCursor` | `CursorModelPage` | Return the cursor of the page after, or before, this one. | `page.nextCursor()` |
