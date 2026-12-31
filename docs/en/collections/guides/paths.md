# Path helpers

`Arr` is a final class of static methods that read, write, remove, flatten and expand nested data
by a dot path such as `app.db.host`. The data is plain `java.util.Map` and `java.util.List`
values: there is no new type to wrap them in. Reads return the stored values, and writes return
new read-only copies. It can also
[copy or guard a whole tree](#copy-and-guard-a-whole-tree).

It lives in package `org.aristonis.diwan.collection.path`.

All the examples below read this tree:

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.path.Arr;

    Map<String, Object> app = new LinkedHashMap<>();
    app.put("name", "Diwan");
    app.put("port", 8080);
    app.put("debug", null);
    Map<String, Object> config = new LinkedHashMap<>();
    config.put("app", app);
    config.put("tags", Arrays.asList("a", "b"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.path.Arr

    val config = mapOf(
        "app" to mapOf("name" to "Diwan", "port" to 8080, "debug" to null),
        "tags" to listOf("a", "b"),
    )
    ```

## How a path is read

A `String` path is always split on every dot, so `"app.db.host"` has the segments `app`, `db` and
`host`. A key that holds a dot is reached with the [segment-list form](#keys-that-contain-dots).
The segments are then walked one at a time:

- A `Map` is read by the key that equals the segment exactly.
- A `List` is read by an index written as digits only: no sign and no leading zero, except `0`
  itself. The index must be below the list size.
- Anything else is not a node. An object with getters, an array or a `Set` is never walked, and a
  path that reaches one is missing.

An empty path or a path with an empty segment (`""`, `"."`, `"a."`, `".a"`, `"a..b"`) throws a
`DiwanCollectionsException` with the code `PATH_MALFORMED`. The message holds the member name and
the position of the empty segment, never the path text.

## Read a value

`get` returns the value at a path, or the fallback when the path is missing:

=== "Java"

    ```java
    Object name = Arr.get(config, "app.name", null);            // Diwan
    Object missing = Arr.get(config, "app.host", "localhost");  // localhost
    Object debug = Arr.get(config, "app.debug", "x");           // null (stored null)
    ```

=== "Kotlin"

    ```kotlin
    val name = Arr.get(config, "app.name", null)           // Diwan
    val missing = Arr.get(config, "app.host", "localhost") // localhost
    val debug = Arr.get(config, "app.debug", "x")          // null (stored null)
    ```

`get` returns `Object` in Java and `Any?` in Kotlin.
A stored `null` is a value, not a missing path: `debug` above is `null`, and the fallback `"x"` is
not used. The fallback is only a plain value. A `Supplier` or a Kotlin lambda given as the
fallback is returned as it is and never called.

### Read a typed value

`getAs` returns the value as the class you ask for, inside an `Optional`:

=== "Java"

    ```java
    import java.util.Optional;

    Optional<Integer> port = Arr.getAs(config, "app.port", Integer.class); // Optional[8080]
    Optional<Integer> none = Arr.getAs(config, "app.host", Integer.class); // Optional.empty
    ```

=== "Kotlin"

    ```kotlin
    val port = Arr.getAs(config, "app.port", Int::class.javaObjectType) // Optional[8080]
    val same = Arr.getAs(config, "app.port", Int::class.java)          // Optional[8080]
    ```

A missing path and a stored `null` both give an empty `Optional`. A value that is an instance of
the class, a subclass included, comes back as it is with no conversion, so an `Integer` is not a
`Long`. A primitive class such as `int.class` is boxed first, so Kotlin's `Int::class.java` works
too.

Any other value throws a `DiwanCollectionsException` with the code `PATH_VALUE_TYPE_MISMATCH`:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;

    try {
        Arr.getAs(config, "app.name", Integer.class);
    } catch (DiwanCollectionsException e) {
        e.errorCode().caseName(); // PATH_VALUE_TYPE_MISMATCH
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException

    val wrongType = try { // PATH_VALUE_TYPE_MISMATCH
        Arr.getAs(config, "app.name", Int::class.javaObjectType)
    } catch (e: DiwanCollectionsException) {
        e.errorCode().caseName()
    }
    ```

The message reads `diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value is java.lang.String,
expected java.lang.Integer`. It holds the member name and class names only, never the path or the
value. See [Error codes](../reference/error-codes.md).

## Check that a path exists

`has` tells whether a path exists. A stored `null` counts as present. It has a form for one path
and a form for an `Iterable` of paths, which is `true` only when every path exists:

=== "Java"

    ```java
    boolean port = Arr.has(config, "app.port");                               // true
    boolean debug = Arr.has(config, "app.debug");                             // true
    boolean host = Arr.has(config, "app.host");                               // false
    boolean all = Arr.has(config, Arrays.asList("app.name", "tags.0"));       // true
    boolean oneMissing = Arr.has(config, Arrays.asList("app.name", "x"));     // false
    ```

=== "Kotlin"

    ```kotlin
    Arr.has(config, "app.port")                          // true
    Arr.has(config, "app.debug")                         // true
    Arr.has(config, "app.host")                          // false
    Arr.has(config, listOf("app.name", "tags.0"))        // true
    Arr.has(config, listOf("app.name", "x"))             // false
    ```

An empty `Iterable` gives `false`. A `null` element throws `NullPointerException` whatever its
position, because every element is checked before any path is read.

## Write and remove

`set` writes a value at a path and `forget` removes the entry at a path. Both return a new
read-only `EnumerableMap`, and the input is never changed:

=== "Java"

    ```java
    Map<String, Object> updated = Arr.set(config, "app.port", 9090);
    Map<String, Object> deep = Arr.set(config, "db.host", "local");
    Map<String, Object> gone = Arr.forget(config, "app.debug");

    Arr.get(updated, "app.port", null); // 9090
    deep.get("db");                     // {host=local}
    Arr.has(gone, "app.debug");         // false
    Arr.get(config, "app.port", null);  // 8080, the input is unchanged
    ```

=== "Kotlin"

    ```kotlin
    val updated = Arr.set(config, "app.port", 9090)
    val deep = Arr.set(config, "db.host", "local")
    val gone = Arr.forget(config, "app.debug")

    Arr.get(updated, "app.port", null) // 9090
    deep["db"]                         // {host=local}
    Arr.has(gone, "app.debug")         // false
    Arr.get(config, "app.port", null)  // 8080, the input is unchanged
    ```

`set` creates the missing nodes as new maps. The value is stored as it is and may be `null`. A
`Map` you pass stays a `Map` and a `List` stays a `List`. `forget` on a missing path changes
nothing and throws nothing.

### A write that cannot continue

A write that has to go through a scalar or a stored `null` (`0`, `""` and `false` included) throws
a `DiwanCollectionsException` with the code `PATH_SET_CONFLICT`, and the input is unchanged.
Writing at the last segment replaces whatever is stored there:

=== "Java"

    ```java
    Arr.set(config, "app.name", "Other");      // replaces the String at the last segment
    Arr.set(config, "app.name.first", "D");    // PATH_SET_CONFLICT: app.name is a String
    Arr.set(config, "app.debug.level", 1);     // PATH_SET_CONFLICT: app.debug is null
    ```

=== "Kotlin"

    ```kotlin
    Arr.set(config, "app.name", "Other")      // replaces the String at the last segment
    Arr.set(config, "app.name.first", "D")    // PATH_SET_CONFLICT: app.name is a String
    Arr.set(config, "app.debug.level", 1)     // PATH_SET_CONFLICT: app.debug is null
    ```

The message holds the member name, the position of the segment and the class name of the value
met, never the path text or the value.

### Only the path is copied

The result copies only the nodes on the path. Every other branch is the same object as in the
input. You hand the input over, so:

- Do not change the input after the call.
- Do not keep a reference that changes it.

### List or map

A node you pass keeps its type: a `Map` stays a `Map` and a `List` stays a `List`. On a list, the
index equal to the size appends, and `forget` removes the element and shifts the rest down. A
larger index, or a segment that is not an index, throws `PATH_SET_CONFLICT`:

=== "Java"

    ```java
    Map<String, Object> appended = Arr.set(config, "tags.2", "c"); // tags: [a, b, c]
    Map<String, Object> removed = Arr.forget(config, "tags.0");    // tags: [b]
    Arr.set(config, "tags.5", "z");     // PATH_SET_CONFLICT: index past the end
    Arr.set(config, "tags.first", "z"); // PATH_SET_CONFLICT: not an index
    ```

=== "Kotlin"

    ```kotlin
    val appended = Arr.set(config, "tags.2", "c") // tags: [a, b, c]
    val removed = Arr.forget(config, "tags.0")    // tags: [b]
    Arr.set(config, "tags.5", "z")                // PATH_SET_CONFLICT: index past the end
    Arr.set(config, "tags.first", "z")            // PATH_SET_CONFLICT: not an index
    ```

A node that `Arr` creates itself, for example in `undot`, is a list only when its keys are the
indexes `0` to `n-1` in order, with `n` at least 1, and a map otherwise. The root of `set`, `forget`
and `undot` is always a map.

## Flatten and expand

`dot` flattens a nested map into one level of dot keys, and `undot` expands a map of dot keys into
nested maps and lists:

=== "Java"

    ```java
    Map<String, Object> flat = Arr.dot(config);
    // {app.name=Diwan, app.port=8080, app.debug=null, tags.0=a, tags.1=b}

    Map<String, Object> keys = new LinkedHashMap<>();
    keys.put("a.b", 1);
    keys.put("a.c", 2);
    keys.put("l.0", "x");
    keys.put("l.1", "y");
    Map<String, Object> nested = Arr.undot(keys); // {a={b=1, c=2}, l=[x, y]}
    ```

=== "Kotlin"

    ```kotlin
    val flat = Arr.dot(config)
    // {app.name=Diwan, app.port=8080, app.debug=null, tags.0=a, tags.1=b}

    val nested = Arr.undot(mapOf("a.b" to 1, "a.c" to 2, "l.0" to "x", "l.1" to "y"))
    // {a={b=1, c=2}, l=[x, y]}
    ```

`dot` flattens a nested map or list that has entries, and a list item takes its index as the key
segment. An empty nested map or list and every other value is a leaf and is stored as the same
object. Deep nesting is flattened without a limit on the depth. `dot` throws
`PATH_KEY_NOT_SEGMENT` for a key that is `null`, not a `String`, empty or holds a dot, because the
flat key could not be read back, and `PATH_CYCLE` for a map or list that contains itself. `undot`
throws `PATH_KEY_NOT_SEGMENT` for a `null` key.

`undot` splits every key on every dot. Entries apply in order. A node it builds is a list only when
its keys are `0` to `n-1` in order, so `a.0` and `a.1` give a list and `a.0` and `a.2` give a map.
The root is always a map, even when its keys are `0` and `1`. A key that would write through a
scalar throws `PATH_SET_CONFLICT`. Both results are new read-only `EnumerableMap` values.

## Wildcard paths

`dataGet`, `dataSet`, `dataFill` and `dataForget` take any node as the root, a map or a list, or
`null`. They add the wildcard segment `*`. A `null` root makes `dataSet` start a map, and a scalar root throws.

### Read with `*`

A `*` segment reads every element of a map, its values, or of a list, in iteration order. It gives
a new read-only `EnumerableList`, with `null` for an element whose rest of the path is missing:

=== "Java"

    ```java
    Map<String, Object> ada = new LinkedHashMap<>();
    ada.put("name", "Ada");
    ada.put("age", 36);
    Map<String, Object> grace = new LinkedHashMap<>();
    grace.put("name", "Grace");
    List<Object> users = Arrays.asList(ada, grace);

    Object names = Arr.dataGet(users, "*.name", null); // [Ada, Grace]
    Object ages = Arr.dataGet(users, "*.age", null);   // [36, null]
    ```

=== "Kotlin"

    ```kotlin
    val users = listOf(mapOf("name" to "Ada", "age" to 36), mapOf("name" to "Grace"))
    val names = Arr.dataGet(users, "*.name", null) // [Ada, Grace]
    val ages = Arr.dataGet(users, "*.age", null)   // [36, null]
    ```

A second `*` collapses the lists: the per-element lists are concatenated and every other result is
dropped. A `*` over something that is not a map or a list gives the fallback. A `null`, a scalar
or any other root that is not a node is missing, and a stored `null` is returned as `null`.

### Write with `*`

A `*` segment in `dataSet` replaces every element of a map or list: by the value when it is the
last segment, and otherwise by the write of the rest of the path. The keys stay:

=== "Java"

    ```java
    Object set = Arr.dataSet(users, "*.active", true);
    // [{name=Ada, age=36, active=true}, {name=Grace, active=true}]
    // users is unchanged: [{name=Ada, age=36}, {name=Grace}]
    ```

=== "Kotlin"

    ```kotlin
    val set = Arr.dataSet(users, "*.active", true)
    // [{name=Ada, age=36, active=true}, {name=Grace, active=true}]
    // users is unchanged: [{name=Ada, age=36}, {name=Grace}]
    ```

A map root gives an `EnumerableMap` and a list root gives an `EnumerableList`, by the list or map
rule above. The result is read-only, the input is left unchanged, and every untouched branch is
the same object as in the input. A `null` root starts a map. A scalar root, or a `*` that meets a scalar, throws
`PATH_SET_CONFLICT`.

### Fill only where missing

`dataFill` writes a value only where the last segment is missing, and keeps every value that is
already there. A stored `null`, `0`, an empty string, `false`, an empty list and an empty map all
count as present, so none of them is replaced. With `*`, the value goes only into the elements
that lack the key:

=== "Java"

    ```java
    Map<String, Object> first = new LinkedHashMap<>();
    first.put("name", "Ada");
    first.put("status", "active");
    first.put("secret", "x");
    Map<String, Object> second = new LinkedHashMap<>();
    second.put("name", "Grace");
    second.put("secret", "y");
    List<Object> rows = Arrays.asList(first, second);

    Object filled = Arr.dataFill(rows, "*.status", "new");
    // [{name=Ada, status=active, secret=x}, {name=Grace, secret=y, status=new}]
    ```

=== "Kotlin"

    ```kotlin
    val rows = listOf(
        mapOf("name" to "Ada", "status" to "active", "secret" to "x"),
        mapOf("name" to "Grace", "secret" to "y"),
    )
    val filled = Arr.dataFill(rows, "*.status", "new")
    // [{name=Ada, status=active, secret=x}, {name=Grace, secret=y, status=new}]
    ```

Rules of `dataFill`:

- A `*` as the last segment writes nothing.
- A missing parent is created as an empty map. This counts as a write, also when the last segment
  is then not written.
- A scalar or a stored `null` in the way of the path throws `PATH_SET_CONFLICT`, and nothing
  changes. Here `app.name` holds the string `Diwan`, so a fill below it fails:

=== "Java"

    ```java
    Arr.dataFill(config, "app.name.first", "D"); // throws PATH_SET_CONFLICT
    ```

=== "Kotlin"

    ```kotlin
    Arr.dataFill(config, "app.name.first", "D") // throws PATH_SET_CONFLICT
    ```

- The one value instance lands in every element that lacks the key, so pass an immutable value
  when the elements must not share it.
- When nothing is missing, nothing is written: the result is the root itself for a node the
  library copied, a read-only copy for a plain `Map` or `List`, and `null` for a `null` root.

The result is read-only and the input is left unchanged, as with `dataSet`.

### Remove with `*`

`dataForget` removes the value at the last segment. A stored `null` is removed like any other
value. With `*` and more segments after it, the rest of the path is applied to every element:

=== "Java"

    ```java
    Object cleaned = Arr.dataForget(rows, "*.secret");
    // [{name=Ada, status=active}, {name=Grace}]
    // rows is unchanged: [{name=Ada, status=active, secret=x}, {name=Grace, secret=y}]
    ```

=== "Kotlin"

    ```kotlin
    val cleaned = Arr.dataForget(rows, "*.secret")
    // [{name=Ada, status=active}, {name=Grace}]
    // rows is unchanged: [{name=Ada, status=active, secret=x}, {name=Grace, secret=y}]
    ```

Removing a list element shifts the later elements down by one, so the list stays a list with no
hole:

=== "Java"

    ```java
    Map<String, Object> lists = new LinkedHashMap<>();
    lists.put("tags", Arrays.asList("a", "b", "c"));

    Object removed = Arr.dataForget(lists, "tags.0"); // {tags=[b, c]}
    Arr.dataGet(removed, "tags.1", null);             // c, it was at index 2
    ```

=== "Kotlin"

    ```kotlin
    val lists = mapOf("tags" to listOf("a", "b", "c"))
    val removed = Arr.dataForget(lists, "tags.0") // {tags=[b, c]}
    Arr.dataGet(removed, "tags.1", null)          // c, it was at index 2
    ```

`dataForget` never throws on structure. Nothing is removed, and no error is raised, for a `null`
or scalar root, a scalar or a stored `null` in the middle of the path, a missing key, a list index
that is past the end or not a canonical index, and a `*` as the last segment. An element that is
not a map or list, or where the rest of the path finds nothing, stays as it is. In that case the
result is the root itself for a node the library copied, a read-only copy for a plain `Map` or
`List`, `null` for a `null` root and the scalar itself for a scalar root.

### Keys that contain dots

A path string is always split on every dot. To name a key that holds a dot, pass the segments as a
`List<String>`. Each segment is used as given, in `dataGet`, `dataSet`, `dataFill` and `dataForget`:

=== "Java"

    ```java
    Map<String, Object> root = new LinkedHashMap<>();
    root.put("a.b", "dotted");
    Object value = Arr.dataGet(root, List.of("a.b"), null); // dotted
    Object written = Arr.dataSet(root, List.of("a.b"), "new");
    // {a.b=new}
    ```

=== "Kotlin"

    ```kotlin
    val root = mapOf("a.b" to "dotted")
    val value = Arr.dataGet(root, listOf("a.b"), null) // dotted
    val written = Arr.dataSet(root, listOf("a.b"), "new")
    // {a.b=new}
    ```

`dataFill` and `dataForget` take the segment list the same way. Here the flat key `a.b` and the
nested `a` then `b` live side by side, and the segment list names only the flat key:

=== "Java"

    ```java
    Map<String, Object> flat = new LinkedHashMap<>();
    flat.put("a.b", "dotted");
    flat.put("a", Map.of("b", "nested"));

    Object gone = Arr.dataForget(flat, List.of("a.b"));    // {a={b=nested}}
    Object kept = Arr.dataFill(flat, List.of("a.b"), "new"); // {a.b=dotted, a={b=nested}}
    ```

=== "Kotlin"

    ```kotlin
    val flat = mapOf("a.b" to "dotted", "a" to mapOf("b" to "nested"))
    val gone = Arr.dataForget(flat, listOf("a.b"))      // {a={b=nested}}
    val kept = Arr.dataFill(flat, listOf("a.b"), "new") // {a.b=dotted, a={b=nested}}
    ```

The fill changes nothing because `a.b` is already present, so `kept` is a read-only copy equal to
`flat`.

An empty list of segments throws a `DiwanCollectionsException` with the code `EMPTY_PATH`. The
message reads `diwan.collections.EMPTY_PATH: dataGet segments must not be empty`. A `null` segment
throws `NullPointerException`.

In Kotlin, pass a typed path. `Arr.dataGet(root, null, null)` does not compile, because `null`
fits both the `String` and the `List<String>` form.

### No key named `*`

A segment equal to `*` is always the wildcard. There is no way to name a literal key `*`.

## Copy and guard a whole tree

`deepCopy` and `deepUnmodifiable` work on every map and list of a tree. Both take a `Map` or a
`List` as the root.

A read-only copy made by `EnumerableMap.of` copies one level only, so a nested map is still shared
with the source:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Object> db = new LinkedHashMap<>();
    db.put("host", "local");
    Map<String, Object> source = new LinkedHashMap<>();
    source.put("db", db);

    Map<String, Object> view = EnumerableMap.of(source);
    db.put("host", "remote");
    Arr.get(view, "db.host", null); // remote: the nested map is shared
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val db = mutableMapOf("host" to "local")
    val source = mapOf("db" to db)

    val view = EnumerableMap.of(source)
    db["host"] = "remote"
    Arr.get(view, "db.host", null) // remote: the nested map is shared
    ```

`deepCopy` only copies. Every map becomes a new `LinkedHashMap` and every list a new `ArrayList`,
so the result can be changed at every level:

=== "Java"

    ```java
    Map<String, Object> copy = Arr.deepCopy(source);
    db.put("host", "other");
    Arr.get(copy, "db.host", null);   // remote: the copy has its own maps

    Map<String, Object> copiedDb = (Map<String, Object>) copy.get("db");
    copiedDb.put("host", "test");     // the copy can be changed
    Arr.get(source, "db.host", null); // other
    ```

=== "Kotlin"

    ```kotlin
    val copy = Arr.deepCopy(source)
    db["host"] = "other"
    Arr.get(copy, "db.host", null)   // remote: the copy has its own maps

    val copiedDb = copy["db"] as MutableMap<String, Any?>
    copiedDb["host"] = "test"        // the copy can be changed
    Arr.get(source, "db.host", null) // other
    ```

`deepUnmodifiable` only guards. It puts a read-only cover over the root, and over each nested map
or list when you read it. It copies nothing, so a later change to the source shows through:

=== "Java"

    ```java
    EnumerableMap<String, Object> guarded = Arr.deepUnmodifiable(source);
    Map<String, Object> guardedDb = (Map<String, Object>) guarded.get("db");
    guardedDb.put("host", "x");        // throws UnsupportedOperationException

    db.put("host", "later");
    Arr.get(guarded, "db.host", null); // later: a source change shows through
    ```

=== "Kotlin"

    ```kotlin
    val guarded = Arr.deepUnmodifiable(source)
    val guardedDb = guarded["db"] as MutableMap<String, Any?>
    guardedDb["host"] = "x"          // throws UnsupportedOperationException

    db["host"] = "later"
    Arr.get(guarded, "db.host", null) // later: a source change shows through
    ```

For a read-only tree that later changes cannot reach, pass the copy to `deepUnmodifiable`:

=== "Java"

    ```java
    EnumerableMap<String, Object> safe = Arr.deepUnmodifiable(Arr.deepCopy(source));
    db.put("host", "newest");
    Arr.get(safe, "db.host", null); // later
    ```

=== "Kotlin"

    ```kotlin
    val safe = Arr.deepUnmodifiable(Arr.deepCopy(source))
    db["host"] = "newest"
    Arr.get(safe, "db.host", null) // later
    ```

To edit the data first, change the copy, then guard it, then read from the guarded tree. Do not
change `x` after that, because `y` reads it:

=== "Java"

    ```java
    Map<String, Object> x = Arr.deepCopy(source);
    ((Map<String, Object>) x.get("db")).put("port", 5432); // change the copy

    EnumerableMap<String, Object> y = Arr.deepUnmodifiable(x); // then guard it
    Arr.get(y, "db.port", null);      // 5432, read from the guarded tree
    Arr.has(source, "db.port");       // false
    ```

=== "Kotlin"

    ```kotlin
    val x = Arr.deepCopy(source)
    (x["db"] as MutableMap<String, Any?>)["port"] = 5432 // change the copy

    val y = Arr.deepUnmodifiable(x) // then guard it
    Arr.get(y, "db.port", null)     // 5432, read from the guarded tree
    Arr.has(source, "db.port")      // false
    ```

Limits:

- Only a `Map` and a `List` are copied or guarded. A `Set`, an array and every other object stay
  the same object, and can still be changed. Keys are the same objects too.
- In the copy, a sorted map becomes a plain `LinkedHashMap`. It keeps the order the source had,
  and a new key goes to the end.
- A map or list reached twice is one map or list in the copy, and a tree that contains itself
  gives a copy that contains itself.
- Two reads of one nested value from a guarded tree are equal, but may not be the same instance.
- `hashCode`, `equals` and `toString` of a tree that contains itself may overflow the stack.
- On a guarded tree, `toPrettyJson()` writes each nested map or list on one line.

## What is not offered

- No object access. A path walks maps and lists only, never the getters or fields of an object.
- No `Supplier` fallback. A fallback is a plain value and is never called.
- No new data type to convert to. The helpers take the plain `Map` and `List` you already have.

## Errors

| Code | When |
|---|---|
| `PATH_VALUE_TYPE_MISMATCH` | `getAs` finds a value that is not an instance of the requested class. |
| `EMPTY_PATH` | `dataGet`, `dataSet`, `dataFill` or `dataForget` gets an empty list of segments. |
| `PATH_MALFORMED` | A `String` path is empty or has an empty segment. |
| `PATH_SET_CONFLICT` | A write or fill meets a value it cannot write into, or a list index past the end. |
| `PATH_KEY_NOT_SEGMENT` | `dot` or `undot` meets a key that is `null`, not a `String`, empty or holds a dot. |
| `PATH_CYCLE` | `dot` meets a map or list that contains itself. |

Every error carries only the member name, a position or depth and class names, never a key, the
path text or a value. A `null` argument throws `NullPointerException` named by the parameter. All
codes are described in [Error codes](../reference/error-codes.md).

## Thread safety

Every member is a static method that keeps no state. The result of a write, `dot` or `undot` never
changes after it is built, so you can share it between threads once it is safely published. A
branch shared with the input is as thread-safe as the input. A `deepCopy` result is changeable, so
guard your own changes to it. A `deepUnmodifiable` result reads its source and is only as
thread-safe as the source.

## Members

| Member | Result |
|---|---|
| `get(root, path, fallback)` | The value at the path, `null` when stored as `null`, or the fallback. `Object` |
| `getAs(root, path, type)` | The value as the requested class. `Optional<T>` |
| `has(root, path)` | Whether the path exists. `boolean` |
| `has(root, paths)` | Whether every path exists. `boolean` |
| `set(root, path, value)` | A copy with the value written. `EnumerableMap<String, Object>` |
| `forget(root, path)` | A copy without the entry. `EnumerableMap<String, Object>` |
| `dot(root)` | One level of dot keys. `EnumerableMap<String, Object>` |
| `undot(root)` | Nested maps and lists from dot keys. `EnumerableMap<String, Object>` |
| `dataGet(root, path, fallback)` | The value at the path, with `*`. `Object` |
| `dataGet(root, segments, fallback)` | The same, with the segments as given. `Object` |
| `dataSet(root, path, value)` | A copy with the value written, with `*`. `Object` |
| `dataSet(root, segments, value)` | The same, with the segments as given. `Object` |
| `dataFill(root, path, value)` | A copy with the value written only where the last segment is missing, with `*`. `Object` |
| `dataFill(root, segments, value)` | The same, with the segments as given. `Object` |
| `dataForget(root, path)` | A copy without the entry, with `*`. `Object` |
| `dataForget(root, segments)` | The same, with the segments as given. `Object` |
| `deepCopy(root)` | A changeable copy of every map and list. `Map<K, Object>` / `List<Object>` |
| `deepUnmodifiable(root)` | A read-only cover over the tree, with no copy. `EnumerableMap<K, Object>` / `EnumerableList<Object>` |
