# Arrayable

`Arrayable<K, V>` is an object that can turn itself into plain key and value data. It has one
method, `toMap()`, which returns the object's data as a `Map<K, V>`. Diwan libraries use it to
convert any object into a map without knowing its class.

It lives in package `org.aristonis.diwan.contracts.support`.

"Array" in the name means plain data, not a Java array. `Arrayable` has no `toArray()` or
`toList()` method; `toMap()` is the only form it gives.

## Implement it

Return the object's data from `toMap()`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.Arrayable;

    public final class Point implements Arrayable<String, Integer> {
        private final int x;
        private final int y;

        public Point(int x, int y) {
            this.x = x;
            this.y = y;
        }

        @Override
        public Map<String, Integer> toMap() {
            return Map.of("x", x, "y", y);
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Arrayable

    class Point(
        private val x: Int,
        private val y: Int,
    ) : Arrayable<String, Int> {

        override fun toMap(): Map<String, Int> {
            return mapOf("x" to x, "y" to y)
        }
    }
    ```

## Rules for `toMap()`

- It never returns `null`. An object with no data returns an empty map.
- Keys are never `null`. Values may be `null`.
- Callers must not modify the returned map.
- Document whether the map is a fresh copy or a read-only view of the object's state.
- A value that is itself `Arrayable` may be returned as it is. Converting it is the caller's job.

List-shaped types do not implement `Arrayable`. A `java.util.List` is already plain list data.

## Read it

Code that accepts an `Arrayable` calls `toMap()` and converts nested values itself. This helper
turns an object and every `Arrayable` value inside it into plain maps:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.Arrayable;

    static Object toPlain(Object value) {
        if (value instanceof Arrayable<?, ?> arrayable) {
            Map<Object, Object> result = new LinkedHashMap<>();
            arrayable.toMap().forEach((key, nested) -> result.put(key, toPlain(nested)));
            return result;
        }
        return value;
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Arrayable

    fun toPlain(value: Any?): Any? {
        if (value is Arrayable<*, *>) {
            val result = LinkedHashMap<Any?, Any?>()
            value.toMap().forEach { (key, nested) -> result[key] = toPlain(nested) }
            return result
        }
        return value
    }
    ```

The helper copies into a `LinkedHashMap` because values may be `null`, and `Map.copyOf` rejects
`null`.
