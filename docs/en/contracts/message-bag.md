# Message bag

`MessageBag` is a mutable, ordered bag of text messages grouped under flat string keys. A key can
be any text you choose, such as a field name, a section name or a file name. Each key holds a list
of messages in the order they were added.

Validation uses a bag to hold errors by field, but the bag is not tied to validation. Any code
that collects short messages under names can use it, for example a form check, an import report or
a list of warnings from a build step.

`MessageBag` and `MessageProvider` live in package `org.aristonis.diwan.contracts.support`.
`MessageBag` extends `Arrayable<String, List<String>>`, so `toMap()` returns every key with its
message list as an unmodifiable copy. Display formats such as JSON or HTML are not part of the
contract.

## MessageProvider

`MessageProvider` marks an object that holds a bag and hands it out. It has one method,
`getMessageBag()`, and the result is never `null`.

Libraries ask a provider for its messages without knowing how it stores them. The returned bag may
be the provider's own live bag, so changes made through it show in the provider, or it may be a
copy. The Javadoc of the implementation says which.

`MessageBag` does not extend `MessageProvider`. A bag holds messages and a provider hands one out.
A type that is both says so itself.

## The rules of a message bag

Every implementation follows these rules. The contract test kit at the end of this page checks
them.

1. **Keys are flat text.** A key is a literal string. Dots mean nothing. A `null` key, message,
   collection or map throws `NullPointerException`. An empty key is a key like any other.
2. **No empty messages, no empty lists.** A key never holds an empty list and a message is never
   empty. Adding `""` throws `DiwanContractsMessageEmptyException`, code `MESSAGE_EMPTY`, and leaves the bag
   unchanged. Because of this, `has`, `first`, `count` and `keys` always agree.
3. **Add skips duplicates.** `add` puts the message at the end of the key's list, unless the same
   text is already in that list. The test is `String.equals`, so it is case-sensitive, and it is
   per key: the same text under another key is stored. `add` returns the same bag.
4. **Merge adds like `add`.** `merge` adds each message in map order and list order, as `add`
   does, so duplicates are skipped and merging twice changes nothing. An empty message anywhere
   throws `MESSAGE_EMPTY` before anything is added. An empty list under a key creates no key.
   Later changes to the argument never reach the bag.
5. **Has and first.** `has(key)` is true when the key holds a message. `has(keys)` is true when
   every key does, and an empty collection gives true. `first()` is the first message of the
   first key, and `first(key)` is the first message of that key. Both are empty when there is
   none, and never `""`.
6. **Get reads one exact key.** `get(key)` never reads the key as a pattern. It gives an empty
   list when the key holds nothing.
7. **Matching uses only `*`.** See the section on matching below.
8. **Order is insertion order.** `keys()`, `all()`, `toMap()` and `matching()` follow the order in
   which keys were first added, then the order of messages inside a key. `forget` removes a key
   with its messages and has no effect when the key is absent. A key added again goes last.
   `count()` is the number of messages, not keys.
9. **Results are copies.** Every collection returned is unmodifiable, including the lists inside
   `matching` and `toMap`, and it does not follow later changes to the bag.
10. **`toString()` shows no message.** It may show the type name and counts, nothing else. A bag is
    mutable and not thread-safe: the caller synchronizes access or uses one bag per thread.

Keys and messages are stored as given and are not sanitized. A key may hold user text or a
newline, so escape both before you log or display them.

## Add and merge

`add(key, message)` stores one message. `merge(Map)` and `merge(MessageProvider)` add many at once.
Merging a provider reads its bag once.

=== "Java"

    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void fill(MessageBag bag) {
        bag.add("email", "Required.");
        bag.add("email", "Required.");              // same text under the same key: skipped
        bag.add("name", "Required.");               // same text under another key: stored

        Map<String, List<String>> more =
                Collections.singletonMap("age", Collections.singletonList("Too low."));
        bag.merge(more);
        // bag.count() is now 3
    }

    static void rejectEmpty(MessageBag bag) {
        try {
            bag.add("email", "");
        } catch (org.aristonis.diwan.contracts.support.exception.DiwanContractsMessageEmptyException e) {
            // e.errorCode() is MESSAGE_EMPTY, the context key "key" holds "email"
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsMessageEmptyException

    fun fill(bag: MessageBag) {
        bag.add("email", "Required.")
        bag.add("email", "Required.")              // same text under the same key: skipped
        bag.add("name", "Required.")               // same text under another key: stored

        bag.merge(mapOf("age" to listOf("Too low.")))
        // bag.count() is now 3
    }

    fun rejectEmpty(bag: MessageBag) {
        try {
            bag.add("email", "")
        } catch (e: DiwanContractsMessageEmptyException) {
            // e.errorCode() is MESSAGE_EMPTY, the context key "key" holds "email"
        }
    }
    ```

A merge is atomic. If any message in the argument is empty, the bag is left as it was, even for
the messages that came before the empty one.

The error carries the key in its context and never in its message, so no message text reaches a
log by accident. Classify the error by its code, not by its wording.

## Has, first and get

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.List;
    import java.util.Optional;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void read(MessageBag bag) {
        boolean one = bag.has("email");                       // one key
        boolean all = bag.has(Arrays.asList("email", "name")); // every key must hold a message
        Optional<String> any = bag.first();                   // first message of the first key
        Optional<String> mail = bag.first("email");           // first message of "email"
        List<String> list = bag.get("email");                 // empty list when absent
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun read(bag: MessageBag) {
        val one = bag.has("email")                            // one key
        val all = bag.has(listOf("email", "name"))            // every key must hold a message
        val any = bag.first()                                 // first message of the first key
        val mail = bag.first("email")                         // first message of "email"
        val list = bag.get("email")                           // empty list when absent
    }
    ```

`get("a.*")` reads the key whose text is `a.*`. It never matches a pattern. Use `matching` for
that.

## Matching

`matching(pattern)` returns the keys that fit a pattern, each with its message list, in key
order. Only `*` has a special meaning. It stands for any text, including dots and the empty text.
These rules apply:

- The whole key must match, not a part of it.
- Matching is case-sensitive.
- Every character other than `*` is literal. A pattern is never turned into a regular expression.
- A key gets no special treatment when it equals the pattern text. A `*` inside a key is plain text
  and is matched like any other text. To read one exact key, use `get(key)`.
- No match gives an empty map.
- Each literal part of the pattern is searched once, left to right, with no backtracking. A
  pattern with many stars cannot make matching slow.

Take a bag with these keys:

| Key | Messages |
|---|---|
| `items.0.name` | `Required.` |
| `items.1.name` | `Too long.` |
| `items.1.price` | `Too low.` |
| `Items.2.name` | `Required.` |
| `rule(a+b)` | `Odd.` |

| Pattern | Keys returned | Why |
|---|---|---|
| `items.*.name` | `items.0.name`, `items.1.name` | `*` matches `0` and `1`. `items.1.price` does not end in `.name`. |
| `*` | all five keys | `*` alone matches every key. |
| `items.*` | `items.0.name`, `items.1.name`, `items.1.price` | `*` also matches the dots in `0.name`. |
| `Items.*` | `Items.2.name` | Case matters. |
| `items.1` | none | The whole key must match, so a shorter text finds nothing. |
| `rule(a+b)` | `rule(a+b)` | `(` and `+` are plain characters here. |
| `rule(a+*` | `rule(a+b)` | `(` and `+` are plain characters, and `*` matches `b)`. |

If a bag holds both the key `a*` and the key `ab`, the pattern `a*` returns both, because `*`
matches any text and the key `a*` is not ranked above the others. Use `get("a*")` to read only the
key `a*`. Characters such as `(` and `+` never act as regular expression syntax, so you do not need to
escape them.

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void find(MessageBag bag) {
        bag.add("items.0.name", "Required.");
        bag.add("items.1.name", "Too long.");
        bag.add("items.1.price", "Too low.");

        Map<String, List<String>> names = bag.matching("items.*.name");
        // keys: items.0.name, items.1.name

        Map<String, List<String>> everything = bag.matching("*");
        // keys: all three
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun find(bag: MessageBag) {
        bag.add("items.0.name", "Required.")
        bag.add("items.1.name", "Too long.")
        bag.add("items.1.price", "Too low.")

        val names = bag.matching("items.*.name")
        // keys: items.0.name, items.1.name

        val everything = bag.matching("*")
        // keys: all three
    }
    ```

## Order

Keys come back in the order they were first added. Messages inside a key come back in the order
they were added. `keys()`, `all()`, `toMap()` and `matching()` all follow this order.

`forget(key)` removes the key and its messages. If you add the key again, it goes to the end.

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void reorder(MessageBag bag) {
        bag.add("a", "one");
        bag.add("b", "two");
        bag.forget("a");
        bag.add("a", "three");
        // bag.keys() is [b, a]
        // bag.all() is [two, three]
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun reorder(bag: MessageBag) {
        bag.add("a", "one")
        bag.add("b", "two")
        bag.forget("a")
        bag.add("a", "three")
        // bag.keys() is [b, a]
        // bag.all() is [two, three]
    }
    ```

## Forget, count and isEmpty

`forget(key)` returns the same bag and does nothing when the key is absent. `count()` is the
number of messages over all keys, not the number of keys. `isEmpty()` is `count() == 0` and
`isNotEmpty()` is its opposite.

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void size(MessageBag bag) {
        bag.add("a", "one");
        bag.add("a", "two");
        bag.add("b", "three");
        // bag.count() is 3, bag.keys().size() is 2
        bag.forget("a").forget("missing");
        // bag.count() is 1, bag.isNotEmpty() is true
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun size(bag: MessageBag) {
        bag.add("a", "one")
        bag.add("a", "two")
        bag.add("b", "three")
        // bag.count() is 3, bag.keys().size is 2
        bag.forget("a").forget("missing")
        // bag.count() is 1, bag.isNotEmpty() is true
    }
    ```

## Test your own bag

If you write your own `MessageBag`, the contract test kit `MessageBagContract` checks it against
every rule above. It is plain Java. A broken rule is an `AssertionError`, so any test framework
can run it, and it adds no dependency. It is composition and not a base class, because a test
framework finds tests by annotation and a base class without annotations would run nothing.

The kit is published as its own artifact, `org.aristonis:diwan-contracts-testing`, in the same
version as the contracts jar. Add it in test scope. The runtime jar never holds it.

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

Give the kit a factory that returns a new, empty bag on every call, such as `MyBag::new`. It must
not return a shared instance, because each check writes to its own bag.

`verifyAll()` runs every check and reports all the broken rules together. `checks()` returns one
`ContractCheck` per rule, with `name()` and `run()`, so a test framework can report each rule on
its own.

JUnit, one test method, or one dynamic test per check:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyBagContractTest {

        @Test
        void followsTheBagContract() {
            new MessageBagContract(MyBag::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new MessageBagContract(MyBag::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyBagContractTest {

        @Test
        fun followsTheBagContract() {
            MessageBagContract { MyBag() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            MessageBagContract { MyBag() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

TestNG, one test method, or a `@Factory` that makes one test per check:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract;
    import org.testng.annotations.Test;

    public class MyBagContractTest {

        @Test
        public void followsTheBagContract() {
            new MessageBagContract(MyBag::new).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract
    import org.testng.annotations.Test

    class MyBagContractTest {

        @Test
        fun followsTheBagContract() {
            MessageBagContract { MyBag() }.verifyAll()
        }
    }
    ```

Kotest, one test per check:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract

    class MyBagContractTest : FunSpec({
        MessageBagContract { MyBag() }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

### The checks

The kit has 47 checks. Each name has the shape `bag.<group>.<rule>`. The groups are:

| Group | What it checks |
|---|---|
| `bag.add.*` | storing a message, duplicates, case, empty messages, `null` arguments |
| `bag.merge.*` | merging a map or a provider, duplicates, atomic failure, copying |
| `bag.has.*`, `bag.first.*`, `bag.get.*`, `bag.read.*` | reading, counting, forgetting, order of keys |
| `bag.matching.*` | the `*` wildcard, case, no regular expressions, no rank for an exact key |
| `bag.copy.*` | every returned collection is an unmodifiable copy |
| `bag.safety.*`, `bag.null.*` | `toString()` shows no message, `null` read arguments |

A check name never changes and never disappears once shipped, so you can filter or ignore a check
by its name. When the rules grow, matching checks are added in the same release, and the release
notes name them. A new version of the kit can therefore fail an implementation that passed the
old one.
