# JSON

Two small contracts let any Diwan library write JSON without knowing which JSON library your
application uses. `Jsonable` is an object that writes itself as one JSON text. `JsonEncoder` is a
writer that turns a value into JSON text. You implement an encoder once with the library you
already have, and you pass it to the Diwan code that needs JSON.

Both live in package `org.aristonis.diwan.contracts.support`, together with
`DiwanContractsJsonEncodingException`, the base of the errors an encoder raises. This page describes the contract only. The
contracts jar has no JSON writer of its own and adds no dependency.

## Jsonable

`Jsonable` has one abstract method, `toJson()`, with no parameter and no options. It also has one
default method, `toJson(JsonEncoder encoder)`, that returns `toJson()`. An encoder calls
`value.toJson(this)` for every nested value, so the encoder that the caller passed reaches each
level. A class that writes nested values itself passes the encoder on: it calls
`toJson(encoder)` on each nested `Jsonable` instead of `toJson()`.

The text of a `Jsonable` is trusted code output. An encoder places it as it is and never validates
it. Escape every string you write into it, or build the text with a JSON writer, and never glue a
raw user string into the result: a quote in the string would break the JSON or add fields. The
example below has number fields only, so it needs no escaping:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.Jsonable;

    final class Invoice implements Jsonable {

        private final int number;
        private final int total;

        Invoice(int number, int total) {
            this.number = number;
            this.total = total;
        }

        @Override
        public String toJson() {
            return "{\"number\":" + number + ",\"total\":" + total + "}";
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Jsonable

    class Invoice(private val number: Int, private val total: Int) : Jsonable {

        override fun toJson(): String = "{\"number\":$number,\"total\":$total}"
    }
    ```

A real class with string fields escapes them, or builds its text with a writer.

Every implementation follows these rules:

- The text is exactly one complete JSON value as defined by RFC 8259, in compact form: no text
  before or after it, no line end, and no insignificant white space.
- The result is never `null` and never partial. When the data cannot be written, the method
  throws a `DiwanContractsJsonEncodingException` and returns nothing.
- Repeated calls on an unchanged source that can be read again give texts that parse to equal
  values. An implementation whose source can be read only once says so in its own Javadoc.
- Stopping a cycle through nested `toJson()` calls is the implementer's job. The contract adds no
  cycle guard.
- A type that is both `Jsonable` and `Arrayable` is written from `toJson()`, not from `toMap()`.
- The text is not HTML-safe. See [Not HTML-safe](#not-html-safe).
- Pretty output is not part of the contract. A class that offers it names its own method,
  `toPrettyJson()`.

The contract sets no thread-safety rule of its own. An implementation states whether `toJson()`
may be called from several threads at once.

## JsonEncoder

`JsonEncoder` writes a value as JSON text. It has two methods and one constant:

| Member | What it does |
|---|---|
| `String encode(Object value)` | Writes the value as compact JSON text. |
| `String encodePretty(Object value)` | Writes the same value with white space for reading. The layout is not fixed, and the text parses to a value equal to the one `encode` gives. |
| `int DEFAULT_MAX_DEPTH` | The default nesting limit: 512 levels. |
| `default int maxDepth()` | The limit in force: the deepest nesting this encoder writes. It returns `DEFAULT_MAX_DEPTH` unless the implementation overrides it. |

There is no registration, no reflection and no discovery. Nothing finds an encoder on its own: the
caller passes the encoder on each call to the Diwan code that needs one.

Every implementation follows these rules:

- The only state of an instance is a per-thread depth count, removed when the outermost call
  ends. One shared instance may be called from many threads, and a call stores nothing that changes the output of a later call.
- Neither method returns `null`. A value that cannot be written ends in a `DiwanContractsJsonEncodingException`.
- The result is text, a sequence of characters. It has no byte form and no character set.

## The value model

The value model is closed. An encoder writes exactly these values:

| Java value | Written as |
|---|---|
| `null` | the literal `null` |
| `String` | a JSON string |
| `Boolean` | `true` or `false` |
| `Byte`, `Short`, `Integer`, `Long`, `BigInteger` | a JSON integer |
| `BigDecimal`, `Float`, `Double` | a JSON number |
| `Map` with `String` keys | a JSON object, in the iteration order of the map |
| `List` | a JSON array, in list order |
| `Jsonable` | the text of its `toJson()` |
| `Arrayable` | a JSON object, from its `toMap()` |

A `Float` is written as the decimal of `Float.toString(float)` and is never widened to a `Double`
first. A value of any other type ends in `DiwanContractsJsonUnsupportedTypeException`, with the
code `JSON_UNSUPPORTED_TYPE`.

Type order: the encoder checks a value in this fixed order, and the first match wins:
`Jsonable`, then `Arrayable`, then `Map`, then `List`, then `null`, `String`, `Boolean` and the
numbers. A `Jsonable` is written by calling `value.toJson(this)`. Its text is placed as it is and
is not parsed again, so the encoder does not check or reformat it. An `Arrayable` that is not
`Jsonable` is written from `toMap()`. The same order holds for a value at the top level and for a
value inside a `Map` or a `List`.

For example, a class that extends `ArrayList` and implements `Jsonable` is written from its
`toJson()`, not as a JSON array of its items, because `Jsonable` comes before `List`.

Text rules: strings and keys are text, not bytes. The control characters below U+0020, the quote
and the backslash are always escaped, in a value and in a key. A lone or reversed UTF-16
surrogate in a value or in a key is never replaced; the encoder throws `JSON_INVALID_TEXT`.

Depth: the limit in force is `maxDepth()`, which is `DEFAULT_MAX_DEPTH` (512 levels) of `Map`, `List` and `Arrayable` values unless the implementation changes it. An implementation may raise or lower the limit from its own config key, read through `ConfigSource` at construction and documented by that package. The value is at least 1, and a bad value fails construction with kind `CONFIG`. An encoder counts depth per
instance and per thread, so a nested call made from `toJson()` or `toMap()` back into the same
encoder continues the same count. The encoder restores the count in a `finally` block, so a failed
call leaves no depth behind for the next call.

## Error codes

Every failure is a `DiwanContractsJsonEncodingException`, an abstract class that extends
`DiwanContractsException`. Each code has its own public final class in
`org.aristonis.diwan.contracts.support.exception`, so the context keys and the messages are the
same in every encoder. A catch of the base covers all five. The codes are in the `diwan.contracts`
namespace and have the kind `USAGE`.

| Code | Raised when | Context key | Class and constructor |
|---|---|---|---|
| `JSON_UNSUPPORTED_TYPE` | the value has a type outside the value model | `type`: the class name | `DiwanContractsJsonUnsupportedTypeException(Class)` |
| `JSON_NOT_FINITE` | a `Float` or `Double` is NaN or infinite | none | `DiwanContractsJsonNotFiniteException()` |
| `JSON_KEY_NOT_STRING` | a map key is `null` or is not a `String` | `type`: the class name, or `null` for a null key | `DiwanContractsJsonKeyNotStringException(Class)`, `DiwanContractsJsonKeyNotStringException()` |
| `JSON_TOO_DEEP` | the value nests deeper than `maxDepth()` | `depth`: the depth where the encoder stopped, at least `limit` + 1; `limit`: the limit in force | `DiwanContractsJsonTooDeepException(int limit, int depth)` |
| `JSON_INVALID_TEXT` | a string or key holds a lone or reversed UTF-16 surrogate | none | `DiwanContractsJsonInvalidTextException()` |

These five codes are the failures the encoder finds itself. Three more cases follow fixed rules:

- An exception that your own `toJson()` or `toMap()` throws passes through unchanged. The encoder
  does not wrap it.
- A `toJson()` or `toMap()` that returns `null` ends in `JSON_UNSUPPORTED_TYPE`, with the class of
  that object as the type.
- An unexpected failure inside the JSON library of an adapter ends in the shared `UNKNOWN` code of
  Diwan. The context key `causeType` holds the class name of the library exception, and the
  library exception is kept as the cause.

A message and a context hold a class name, a depth or a fixed phrase, and never a value. The five
`JSON_*` codes never carry a cause. Classify an error by its code, not by its wording:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.JsonEncoder;
    import org.aristonis.diwan.contracts.support.DiwanContractsJsonEncodingException;

    static String tryEncode(JsonEncoder encoder, Object value) {
        try {
            return encoder.encode(value);
        } catch (DiwanContractsJsonEncodingException e) {
            String code = e.errorCode().code();       // "diwan.contracts.JSON_UNSUPPORTED_TYPE"
            Object type = e.context().get("type");    // the class name, never the value
            return "{}";
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.JsonEncoder
    import org.aristonis.diwan.contracts.support.DiwanContractsJsonEncodingException

    fun tryEncode(encoder: JsonEncoder, value: Any?): String =
        try {
            encoder.encode(value)
        } catch (e: DiwanContractsJsonEncodingException) {
            val code = e.errorCode().code()           // "diwan.contracts.JSON_UNSUPPORTED_TYPE"
            val type = e.context()["type"]            // the class name, never the value
            "{}"
        }
    ```

See the [error code reference](reference/error-codes.md) for what to do for each code.

## Write your own encoder

An adapter wraps the JSON library your application already uses, such as Jackson or Gson. It
does two things: it writes the text, and it turns each library failure into the matching
Diwan error class.

The example below uses a made-up library class, `LibraryWriter`, so that it needs no dependency.
Replace it with your library's writer. The `catch` blocks are the part that matters:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.JsonEncoder;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonNotFiniteException;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonTooDeepException;
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonUnsupportedTypeException;

    public final class LibraryEncoder implements JsonEncoder {

        private final LibraryWriter compact = LibraryWriter.compact();
        private final LibraryWriter pretty = LibraryWriter.pretty();

        @Override
        public String encode(Object value) {
            return write(compact, value);
        }

        @Override
        public String encodePretty(Object value) {
            return write(pretty, value);
        }

        private String write(LibraryWriter writer, Object value) {
            try {
                return writer.write(value);
            } catch (LibraryTypeException e) {
                // Use the type that the library reports, never e.getMessage().
                throw new DiwanContractsJsonUnsupportedTypeException(e.type());
            } catch (LibraryNumberException e) {
                throw new DiwanContractsJsonNotFiniteException();
            } catch (LibraryDepthException e) {
                throw new DiwanContractsJsonTooDeepException(maxDepth(), e.depth());
            }
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.JsonEncoder
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonNotFiniteException
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonTooDeepException
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsJsonUnsupportedTypeException

    class LibraryEncoder : JsonEncoder {

        private val compact = LibraryWriter.compact()
        private val pretty = LibraryWriter.pretty()

        override fun encode(value: Any?): String = write(compact, value)

        override fun encodePretty(value: Any?): String = write(pretty, value)

        private fun write(writer: LibraryWriter, value: Any?): String =
            try {
                writer.write(value)
            } catch (e: LibraryTypeException) {
                // Use the type that the library reports, never e.message.
                throw DiwanContractsJsonUnsupportedTypeException(e.type())
            } catch (e: LibraryNumberException) {
                throw DiwanContractsJsonNotFiniteException()
            } catch (e: LibraryDepthException) {
                throw DiwanContractsJsonTooDeepException(maxDepth(), e.depth())
            }
    }
    ```

Rules for an adapter:

- For the five `JSON_*` codes, do not copy the message of the library's exception into the Diwan
  error, and do not attach it as a cause. Do not add it as a suppressed exception, and do not write a log line that holds a
  value from it. The message may hold a value, such as a password inside a map. The constructors take
  only a class, a depth or nothing, so a value cannot reach the error by accident. A type name in
  an error is a class name, never a value.
- For a library failure that matches none of the codes above, throw the shared `UNKNOWN` code with
  the class name of the library exception in `causeType`, and pass the library exception as the
  cause. `getMessage()` holds only the code and your own text, so it is safe to log.
  `originalMessage()` returns the library's text, for local debugging only, because it may hold
  user data. Use your own subclass of the package root exception.
- Check the whole value tree before you call the library. Some libraries do not reject a lone
  surrogate, write NaN as text, or allow nesting deeper than `maxDepth()`. Your adapter must reject these
  itself, with `JSON_INVALID_TEXT`, `JSON_NOT_FINITE` and `JSON_TOO_DEEP`.
- Cover the whole value model, not only what your library does by default. Check that values are
  written in the type order above, that a nested `Jsonable` is written with `toJson(this)`, that a
  `Float` is not widened, and that the `maxDepth()` limit holds. An adapter that raises the limit overrides `maxDepth()` from its own config key, and its kit run must pass.
- Keep the instance thread-safe, so one shared instance is safe for every caller.
- Library options such as date formats or a name strategy belong to your adapter. Two adapters
  with different options may write different text for the same value, and both may be correct.

The test kit in the next section checks all of this.

## Not HTML-safe

The text from `Jsonable.toJson()` and from `JsonEncoder` is JSON, not HTML. The encoder does not
escape `<`, `>`, `&` or the quote for use in a page. A consumer that places the text in an HTML
page, inside a `<script>` element or in an attribute escapes it first.

For example, a string value `</script>` is written as it is, so it would close a `<script>`
element early. Before you put the text into a page, replace each `<` with the six characters
`\u003c`:

=== "Java"

    ```java
    static String forScriptElement(String json) {
        return json.replace("<", "\\u003c");
    }
    ```

=== "Kotlin"

    ```kotlin
    fun forScriptElement(json: String): String = json.replace("<", "\\u003c")
    ```

The text still parses to the same JSON value after this replacement. For an HTML attribute, escape
the quote and the `&` as well.

## Duplicate keys

A JSON object can end up with the same key twice. For example, a `Map` holds a key once, but a
nested `Jsonable` writes its own text, and the encoder places that text as it is. If a `Jsonable`
returns an object with the key `"a"` and the surrounding code adds another `"a"`, the final text
holds the key twice.

Duplicate keys are the application's responsibility. Diwan does not check for them, in an encoder
or in a kit. Keep the keys of one object unique when you write `toJson()` by hand, and expect
that a reader may keep only the last value of a repeated key.

## Test your own implementation

Two contract test kits check your code against every rule above. Each kit is plain Java. A broken
rule is an `AssertionError`, so any test framework can run it, and it adds no dependency. Each is
composition and not a base class to extend.

The kits are published as the artifact `org.aristonis:diwan-contracts-testing`, in the same
version as the contracts jar. Add it in test scope, as shown on
[Message bag](message-bag.md#test-your-own-bag). The runtime jar never holds the kits.

### JsonEncoderContract

`JsonEncoderContract` takes a factory that returns an encoder, for example `LibraryEncoder::new`.
The encoder may be new or shared, because an encoder holds no per-call state.

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.support.JsonEncoderContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class LibraryEncoderContractTest {

        @Test
        void followsTheEncoderContract() {
            new JsonEncoderContract(LibraryEncoder::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new JsonEncoderContract(LibraryEncoder::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.JsonEncoderContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class LibraryEncoderContractTest {

        @Test
        fun followsTheEncoderContract() {
            JsonEncoderContract { LibraryEncoder() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            JsonEncoderContract { LibraryEncoder() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

`verifyAll()` runs every check and reports all the broken rules together. `checks()` returns one
`ContractCheck` per rule, with `name()` and `run()`.

The kit has 64 checks in nine groups. Each name has the shape `encoder.<group>.<rule>`. The groups
and their counts are `values` (15), `shape` (8), `text` (5), `number` (8), `failure` (9),
`depth` (10), `safety` (5), `thread` (3) and `locale` (1).

The value, text, number and safety rules run in compact mode and in pretty mode, and at nested
places, not only at the top level. The kit also checks the type order, that a nested `Jsonable` is
written with `toJson(this)`, and that a `null` result from `toJson()` or `toMap()` ends in
`JSON_UNSUPPORTED_TYPE`. An encoder with no depth limit is reported as the named failure
`no depth limit`.

One check, `encoder.locale.numbersAndEscapesIgnoreLocale`, sets the JVM default locale for the
whole process to prove that numbers and escapes do not depend on it, and restores it afterwards.
It is part of `checks()`, but `verifyAll()` leaves it out. Run it on its own, and never in
parallel with tests that depend on the default locale.

### JsonableContract

`JsonableContract` checks one fixture. It takes a factory that returns a fresh instance and the
value that the instance's text must parse to: `null`, a `String`, a `Boolean`, a number, a `Map`
with `String` keys or a `List`, nested as needed. Numbers are compared by value, not by Java type.

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.testing.support.JsonableContract;
    import org.junit.jupiter.api.Test;

    class InvoiceJsonableTest {

        @Test
        void followsTheJsonableContract() {
            Map<String, Object> expected = new LinkedHashMap<>();
            expected.put("number", 1);
            expected.put("total", 12);
            new JsonableContract(() -> new Invoice(1, 12), expected).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.JsonableContract
    import org.junit.jupiter.api.Test

    class InvoiceJsonableTest {

        @Test
        fun followsTheJsonableContract() {
            val expected = mapOf("number" to 1, "total" to 12)
            JsonableContract({ Invoice(1, 12) }, expected).verifyAll()
        }
    }
    ```

The kit makes five checks, in this order:

| Check | What it checks |
|---|---|
| `jsonable.content.notNull` | `toJson()` does not return `null` |
| `jsonable.content.matchesExpected` | the text is one valid JSON value and equals the expected value |
| `jsonable.text.compact` | no white space sits outside the strings of the text |
| `jsonable.text.noLeadingOrTrailingText` | no leading or trailing space, tab or line end, and no line end anywhere |
| `jsonable.repeat.sameValueEachCall` | two calls on the same fixture give text that parses to the same value |

Every check reads the content first, so a stub that returns `null` or the wrong value fails every
check. The kit checks one fixture and one expected value, so run one kit for each shape of output,
such as an empty object and a filled one.

The kit reader that parses the text accepts duplicate keys and keeps the last value, as described
under duplicate keys above.

A check name never changes and never disappears once shipped, so you can filter or ignore a check
by its name. When the rules grow, matching checks are added in the same release, and the release
notes name them. A new version of a kit can therefore fail an implementation that passed the old
one.
