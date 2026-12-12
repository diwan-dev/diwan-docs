# Errors

Every Diwan package error extends `DiwanException` and carries an `ErrorCode`. The code has a stable
string `<namespace>.<NAME>` (for example `diwan.core.UNKNOWN`), a kind, and a context map.

The types live in package `org.aristonis.diwan.contracts.error`. They were added in 0.2.0.

## Catch Diwan errors

`catch (DiwanException e)` catches every Diwan package error. Read the code, the kind and the
context from it:

=== "Java"
    ```java
    import org.aristonis.diwan.contracts.error.DiwanException;

    try {
        run();
    } catch (DiwanException e) {
        String code = e.errorCode().code();
        var kind = e.errorCode().kind();
        var context = e.context();
        switch (kind) {
            case USAGE, CONFIG -> fixTheCaller(code);
            case DATA -> handleAsNormalCase(code, context);
            case TRANSIENT -> retryLater();
            case ENVIRONMENT, INTERNAL -> report(code);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    try {
        run()
    } catch (e: DiwanException) {
        val errorCode: ErrorCode = e.errorCode()
        val code = errorCode.code()
        val context = e.context()
        when (errorCode.kind()) {
            ErrorKind.USAGE, ErrorKind.CONFIG -> fixTheCaller(code)
            ErrorKind.DATA -> handleAsNormalCase(code, context)
            ErrorKind.TRANSIENT -> retryLater()
            ErrorKind.ENVIRONMENT, ErrorKind.INTERNAL -> report(code)
        }
    }
    ```

`getMessage()` is `<code>: <message>`. It never holds the cause's text or the context values.

To read the constant name, use `caseName()` on the `ErrorCode`: `e.errorCode().caseName()`.

## Kinds

`ErrorKind` has six values:

| Kind | Meaning | What the caller does |
|---|---|---|
| `USAGE` | The calling code is wrong: a missing or wrong parameter, or a call in the wrong state. | Fix the code. |
| `CONFIG` | The setup is wrong: connection settings, a missing driver, a bad config value. | Fix the config. |
| `DATA` | The data blocks the operation: not found, more than one, a unique or foreign-key violation. | Handle it as a normal case. |
| `TRANSIENT` | An outside failure that may pass on retry: a lock or concurrency conflict, a lost connection. | Retry. |
| `ENVIRONMENT` | An outside failure that a retry will not fix: disk, permissions, a driver crash. | Report it or fix the environment. |
| `INTERNAL` | A case the library did not handle. | Report it. |

## Context

The context is a map of facts about the error. Its keys are fixed per code and listed by
`contextKeys()`. Every declared key is always present, no other key is allowed, and no value is
`null`. A wrong set of keys is rejected with an `IllegalArgumentException` that names the keys only.

The map returned by `context()` is read-only. It holds ids, names and counts. It never holds row
values or user data.

## Unknown errors

`DiwanCoreErrorCode.UNKNOWN` has kind `INTERNAL` and one context key, `causeType`, the class name of
the cause. It is thrown where an outside failure came in that the package has no code for. The cause
is kept on the exception. Report an unknown error so it can get its own code. The full list of codes
is in [Error codes](reference/error-codes.md).

## Debug an unknown error

`rootCause()` returns the last cause in the chain, and `originalMessage()` returns its message.
Both are `Optional` and empty when there is no cause:

=== "Java"
    ```java
    try {
        run();
    } catch (DiwanException e) {
        e.rootCause().ifPresent(cause -> debugLog(cause.getClass().getName()));
        e.originalMessage().ifPresent(text -> debugLog(text));
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        run()
    } catch (e: DiwanException) {
        e.rootCause().ifPresent { cause -> debugLog(cause.javaClass.name) }
        e.originalMessage().ifPresent { text -> debugLog(text) }
    }
    ```

The raw text may hold row values or personal data. Use it for local debugging only. Never put it in
an API response or a shared log.

## Define codes in a Diwan package

This section is for package authors. A package has one enum
`Diwan<Package>ErrorCode implements ErrorCode`, with namespace `diwan.<package>`, and one root
exception `Diwan<Package>Exception extends DiwanException`. Exceptions below the root keep short
names, such as `ItemNotFoundException`, because the code already carries the package.

A shipped code (its name, kind and context keys) changes or is removed only on purpose, as a
BREAKING change: a minor version bump while the version is 0.x, a major bump from 1.0. A removed
code is never reused with another meaning. Pin the shipped codes with `ErrorCodePin` from
`diwan-contracts-testing`: one line per code, `<code> <KIND> <keys or ->`. A new code goes at the
end of the file. The pin stops silent drift, not a planned change: a planned change edits the enum
and its pin line in one commit, with a BREAKING entry in the change log.

The example uses a made-up package `Example`. A code enum implements `caseName()` by returning the
constant's own name: `name()` in Java, `name` in Kotlin.

=== "Java"
    ```java
    import java.util.Arrays;
    import java.util.Collections;
    import java.util.LinkedHashSet;
    import java.util.Map;
    import java.util.Set;
    import org.aristonis.diwan.contracts.error.DiwanException;
    import org.aristonis.diwan.contracts.error.ErrorCode;
    import org.aristonis.diwan.contracts.error.ErrorKind;

    public enum DiwanExampleErrorCode implements ErrorCode {
        /** An item was not found. */
        ITEM_MISSING(ErrorKind.DATA, "id");

        private final ErrorKind kind;
        private final Set<String> contextKeys;

        DiwanExampleErrorCode(ErrorKind kind, String... contextKeys) {
            this.kind = kind;
            this.contextKeys = Collections.unmodifiableSet(
                    new LinkedHashSet<>(Arrays.asList(contextKeys)));
        }

        @Override
        public String caseName() {
            return name();
        }

        @Override
        public String namespace() {
            return "diwan.example";
        }

        @Override
        public ErrorKind kind() {
            return kind;
        }

        @Override
        public Set<String> contextKeys() {
            return contextKeys;
        }
    }

    public class DiwanExampleException extends DiwanException {
        private static final long serialVersionUID = 1L;

        public DiwanExampleException(
                DiwanExampleErrorCode code, String message, Map<String, Object> context) {
            super(code, message, context);
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import java.util.Collections
    import org.aristonis.diwan.contracts.error.DiwanException
    import org.aristonis.diwan.contracts.error.ErrorCode
    import org.aristonis.diwan.contracts.error.ErrorKind

    enum class DiwanExampleErrorCode(
        private val errorKind: ErrorKind,
        vararg keys: String,
    ) : ErrorCode {
        /** An item was not found. */
        ITEM_MISSING(ErrorKind.DATA, "id");

        private val keySet: Set<String> = Collections.unmodifiableSet(linkedSetOf(*keys))

        override fun caseName() = name

        override fun namespace() = "diwan.example"

        override fun kind() = errorKind

        override fun contextKeys() = keySet
    }

    class DiwanExampleException(
        code: DiwanExampleErrorCode,
        message: String,
        context: Map<String, Any>,
    ) : DiwanException(code, message, context)
    ```

Thrown with the message `item 7 not found`, the exception message is
`diwan.example.ITEM_MISSING: item 7 not found`.
