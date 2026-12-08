# Diwan Collections

Diwan Collections gives read-only sequences that turn into plain JDK collections when you need
them. It depends on the JDK only.

**In progress:** Diwan Collections is not published yet. This page grows with the package.

## Types

Version 0.1.0 has three types, all in package `org.aristonis.diwan.collection`:

- `Enumerable<T>`: a read-only sequence with `stream`, `toList`, `toSet`, `toMap`, `groupBy`,
  `count`, `isEmpty` and `findFirst`.
- `EnumerableList<T>`: a read-only `List` that is also an `Enumerable`.
- `AbstractEnumerableList<T>`: a base class for `EnumerableList`. A subclass supplies `get(int)`
  and `size()`, and every change method is final and throws `UnsupportedOperationException`.

## Source

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
