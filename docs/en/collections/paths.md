# Path helpers

`Arr` is a final class of static methods that read, write, remove, flatten and expand nested data
by a dot path such as `app.db.host`. The data is plain `java.util.Map` and `java.util.List`
values: there is no new type to wrap them in. Reads return the stored values, and writes return
new read-only copies.

It lives in package `org.aristonis.diwan.collection`.

All the examples below read this tree:

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.Arr;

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
    import org.aristonis.diwan.collection.Arr

    val config = mapOf(
        "app" to mapOf("name" to "Diwan", "port" to 8080, "debug" to null),
        "tags" to listOf("a", "b"),
    )
    ```

## How a path is read

A path is split on every dot, and empty segments are kept: `"a..b"` has the segments `a`, an empty
one and `b`, and `"a."` has `a` and an empty one. The segments are then walked one at a time:

- A `Map` is read by the key that equals the segment exactly.
- A `List` is read by an index written as digits only: no sign and no leading zero, except `0`
  itself. The index must be below the list size.
- Anything else is not a node. An object with getters, an array or a `Set` is never walked, and a
  path that reaches one is missing.

A cycle in the data is not detected. A member that meets one recurses until a
`StackOverflowError`.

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

`get` returns `Object` in Java and `Any?` in Kotlin. Before it splits the path, `get` tries the
whole path as one key of the root, so a key that contains dots is found.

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

The message reads `diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value at path app.name is
java.lang.String, expected java.lang.Integer`. It holds the path and class names only, never the
value. See [Error codes](error-codes.md).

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

`set` never tries the whole path as one key, so a path with dots always walks. It creates the
missing nodes, and a `null`, a scalar or a missing node on the path is replaced by a new map
without an error. The value is stored as it is and may be `null`. `forget` tries the whole path as
one key first, and a missing path changes nothing and throws nothing.

### Only the path is copied

The result copies only the nodes on the path. Every other branch is the same object as in the
input. You hand the input over, so:

- Do not change the input after the call.
- Do not keep a reference that changes it.

### List or map

A node you write is a list when its keys are the indexes `0` to `n-1` in order, with `n` at least
1, and a map otherwise. The root is always a map. This decides what an append, a gap and a removal
give:

=== "Java"

    ```java
    Map<String, Object> appended = Arr.set(config, "tags.2", "c");  // tags: [a, b, c]
    Map<String, Object> gap = Arr.set(config, "tags.5", "z");       // tags: {0=a, 1=b, 5=z}
    Map<String, Object> middle = Arr.forget(config, "tags.0");      // tags: {1=b}
    ```

=== "Kotlin"

    ```kotlin
    val appended = Arr.set(config, "tags.2", "c") // tags: [a, b, c]
    val gap = Arr.set(config, "tags.5", "z")      // tags: {0=a, 1=b, 5=z}
    val middle = Arr.forget(config, "tags.0")     // tags: {1=b}
    ```

A write at the index equal to the size appends and keeps a list. A write beyond the size leaves a
gap, so the node becomes a map. Removing the only element of a list leaves an empty list, and
removing any other element leaves a map keyed by the remaining indexes, which are not renumbered.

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
object. When two entries give an equal flat key, the later value replaces the earlier one and keeps
its position.

`undot` splits every key on every dot, with no shortcut for a key that holds a literal dot. Entries
apply in order, and a later key replaces what an earlier key built. The root is always a map, even
when its keys are `0` and `1`. Both results are new read-only `EnumerableMap` values.

## Wildcard paths

`dataGet` and `dataSet` take any node as the root, a map or a list, or `null`. They add the
wildcard segment `*`, and they never try the whole path as one key.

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
the same object as in the input. A `*` over something that is not a map or a list replaces it by
an empty map and writes nothing. A `null` or scalar root becomes an empty map.

### Keys that contain dots

A path string is always split on every dot. To name a key that holds a dot, pass the segments as a
`List<String>`. Each segment is used as given:

=== "Java"

    ```java
    Map<String, Object> root = new LinkedHashMap<>();
    root.put("a.b", "dotted");
    Object value = Arr.dataGet(root, Arrays.asList("a.b"), null); // dotted
    ```

=== "Kotlin"

    ```kotlin
    val root = mapOf("a.b" to "dotted")
    val value = Arr.dataGet(root, listOf("a.b"), null) // dotted
    ```

An empty list of segments throws a `DiwanCollectionsException` with the code `EMPTY_PATH`. The
message reads `diwan.collections.EMPTY_PATH: dataGet segments must not be empty`. A `null` segment
throws `NullPointerException`.

In Kotlin, pass a typed path. `Arr.dataGet(root, null, null)` does not compile, because `null`
fits both the `String` and the `List<String>` form.

### No key named `*`

A segment equal to `*` is always the wildcard. There is no way to name a literal key `*`.

## What is not offered

- No object access. A path walks maps and lists only, never the getters or fields of an object.
- No `Supplier` fallback. A fallback is a plain value and is never called.
- No wrapper type. The helpers work on the plain `Map` and `List` you already have.

## Errors

| Code | When |
|---|---|
| `PATH_VALUE_TYPE_MISMATCH` | `getAs` finds a value that is not an instance of the requested class. |
| `EMPTY_PATH` | `dataGet` or `dataSet` gets an empty list of segments. |

A `null` argument throws `NullPointerException` named by the parameter. Both codes are described
in [Error codes](error-codes.md).

## Thread safety

Every member is a static method that keeps no state. A result the library made never changes after
it is built, so you can share it between threads once it is safely published. A branch shared with
the input is as thread-safe as the input.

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
