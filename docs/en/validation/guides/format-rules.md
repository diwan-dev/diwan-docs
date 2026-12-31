# Format rules { #format-rules }

These rules check the form of an email address, an identifier, a network address, a URL, a JSON text
or a time zone name. A passing value is well-formed; that says nothing about whether the address,
host or mailbox exists.

All of them pass text only: an empty text fails, and so does any other object, such as a
`java.util.UUID`, a `java.net.URI` or a number. The text is checked as it is given, with no space or
line end trimmed, and it stays text. A `null` fails unless the field has
[`nullable()`](rules.md#allows-null), and a missing field is not checked. The forms, the character
tables and the lists of schemes and time zones are part of the library, so the same text gets the
same answer on every platform; only the check you give to `activeUrl` can differ.

Every message starts with `The <attribute> field `.

| Rule | Passes with | `ruleName()` | Message |
|---|---|---|---|
| `email()` | an email address | `email` | must be a valid email address. |
| `uuid()` | a UUID | `uuid` | must be a valid UUID. |
| `ulid()` | a ULID | `ulid` | must be a valid ULID. |
| `ip()` | an IPv4 or IPv6 address | `ip` | must be a valid IP address. |
| `ipv4()` | an IPv4 address | `ipv4` | must be a valid IPv4 address. |
| `ipv6()` | an IPv6 address | `ipv6` | must be a valid IPv6 address. |
| `macAddress()` | a MAC address | `mac_address` | must be a valid MAC address. |
| `url()` | a URL of a known scheme | `url` | must be a valid URL. |
| `url(a, b)` | a URL of one of the given schemes | `url` | must be a valid URL. |
| `activeUrl(check)` | a URL whose host your check accepts | `active_url` | must be a valid URL. |
| `json()` | a well-formed JSON text | `json` | must be a valid JSON string. |
| `timezone()` | a time zone name | `timezone` | must be a valid timezone. |

## email { #email }

`email()` takes an address of at most 254 bytes in UTF-8, with letters of any script on both sides.
The default is wide. Besides everyday addresses it passes:

- a domain of one label, such as `user@localhost`;
- a quoted local part, such as `"john doe"@example.com`;
- an IP address in brackets as the whole domain, such as `user@[192.0.2.1]` or
  `user@[IPv6:2001:db8::1]`;
- a comment in parentheses that holds no `@` and is not at the end of the domain, such as
  `john(home)@example.com`;
- a space or tab that no backslash escapes, such as a space before the `@`;
- a backslash before a sign or a space outside quotes, such as `a\+b@example.com`;
- a later domain label that starts with a hyphen, such as `user@sub.-example.com`;
- a local part of more than 64 bytes.

Text in brackets that is no IP address fails. With the comments taken out, the rest must still be a
valid address, so `a@(x)@example.com` fails.

`withStrict()` refuses all of these. **Use `email().withStrict()` where you want everyday addresses
only.** Emoji and other symbols outside ASCII fail in both. The rule does no lookup and sends
nothing.

A passing address may still hold Unicode spaces and signs that look like `@` or a dot. Do not split
it by hand or show it as trusted text.

**Warning:** an accepted default address can still hold signs such as `<`, `>` and `,` inside quotes
or a comment. Use `email().withStrict()` when the address goes into a mail header or a page, and
still escape it there.

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input =
            Map.of("login", "admin@localhost", "invite", "admin@localhost", "reply", "admin@");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("login", List.of(Rules.email()));
    rules.put("invite", List.of(Rules.email().withStrict()));
    rules.put("reply", List.of(Rules.email()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [invite, reply]
    validator.getMessageBag().first("invite");
    // The invite field must be a valid email address.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("login" to "admin@localhost", "invite" to "admin@localhost", "reply" to "admin@"),
        mapOf(
            "login" to listOf(Rules.email()),
            "invite" to listOf(Rules.email().withStrict()),
            "reply" to listOf(Rules.email()),
        ),
    )
    validator.errors().fields() // [invite, reply]
    validator.getMessageBag().first("invite")
    // The invite field must be a valid email address.
    ```

## uuid and ulid { #identifiers }

A UUID is 32 hexadecimal digits in groups of 8, 4, 4, 4 and 12 with dashes, in either case. Every
version passes, the all-zero and all-`f` ones too. Braces, a `urn:uuid:` prefix and digits without
dashes fail. A ULID is 26 digits and letters without I, L, O and U, in either case, starting with `0`
to `7`.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "id", "123e4567-e89b-12d3-a456-426614174000",
            "order", "01ARZ3NDEKTSV4RRFFQ69G5FAV",
            "old", "{123e4567-e89b-12d3-a456-426614174000}");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("id", List.of(Rules.uuid()));
    rules.put("order", List.of(Rules.ulid()));
    rules.put("old", List.of(Rules.uuid()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [old]
    validator.getMessageBag().first("old");
    // The old field must be a valid UUID.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "id" to "123e4567-e89b-12d3-a456-426614174000",
            "order" to "01ARZ3NDEKTSV4RRFFQ69G5FAV",
            "old" to "{123e4567-e89b-12d3-a456-426614174000}",
        ),
        mapOf(
            "id" to listOf(Rules.uuid()),
            "order" to listOf(Rules.ulid()),
            "old" to listOf(Rules.uuid()),
        ),
    )
    validator.errors().fields() // [old]
    validator.getMessageBag().first("old")
    // The old field must be a valid UUID.
    ```

## ip, ipv4, ipv6 and macAddress { #addresses }

`ipv4()` takes four numbers from 0 to 255 with no leading zero. `ipv6()` takes a full address or one
with a single `::`, and may end in an IPv4 address. Brackets, a zone such as `%eth0` and a prefix
length fail. `ip()` passes either. Private, loopback and reserved addresses pass.

`macAddress()` takes `00:1a:2b:3c:4d:5e`, `00-1a-2b-3c-4d-5e` or `001a.2b3c.4d5e`, in either case.
Mixed separators and digits without any fail.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "server", "192.0.2.01",
            "peer", "::ffff:192.0.2.1",
            "link", "fe80::1%eth0",
            "card", "00:1a:2b:3c:4d:5e");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("server", List.of(Rules.ipv4()));
    rules.put("peer", List.of(Rules.ipv6()));
    rules.put("link", List.of(Rules.ip()));
    rules.put("card", List.of(Rules.macAddress()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [server, link]
    validator.getMessageBag().first("server");
    // The server field must be a valid IPv4 address.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "server" to "192.0.2.01",
            "peer" to "::ffff:192.0.2.1",
            "link" to "fe80::1%eth0",
            "card" to "00:1a:2b:3c:4d:5e",
        ),
        mapOf(
            "server" to listOf(Rules.ipv4()),
            "peer" to listOf(Rules.ipv6()),
            "link" to listOf(Rules.ip()),
            "card" to listOf(Rules.macAddress()),
        ),
    )
    validator.errors().fields() // [server, link]
    validator.getMessageBag().first("server")
    // The server field must be a valid IPv4 address.
    ```

## url { #url }

A URL is a scheme, `://` and a host, then an optional port from 0 to 65535, path, query and fragment.
A user name and password before the host pass, and so do a one-label host such as `localhost`, an
IPv4 address and an IPv6 address in brackets. A host with a dot may hold letters of every script, one
without a dot only ASCII ones, and neither may hold symbols. A space, and a `%` without two
hexadecimal digits, fail anywhere.

`url()` knows 312 schemes, compared without case. `javascript` is not one of them, but `data` and
`file` are. **For a web link, use `url("http", "https")`.** The schemes you give replace the known
ones and need not be among them.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "site", "https://example.com:8080/a?b=1#c",
            "file", "file://localhost/etc/passwd",
            "link", "ftp://example.com",
            "home", "example.com");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("site", List.of(Rules.url("http", "https")));
    rules.put("file", List.of(Rules.url()));
    rules.put("link", List.of(Rules.url("http", "https")));
    rules.put("home", List.of(Rules.url()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [link, home]
    validator.getMessageBag().first("link");
    // The link field must be a valid URL.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "site" to "https://example.com:8080/a?b=1#c",
            "file" to "file://localhost/etc/passwd",
            "link" to "ftp://example.com",
            "home" to "example.com",
        ),
        mapOf(
            "site" to listOf(Rules.url("http", "https")),
            "file" to listOf(Rules.url()),
            "link" to listOf(Rules.url("http", "https")),
            "home" to listOf(Rules.url()),
        ),
    )
    validator.errors().fields() // [link, home]
    validator.getMessageBag().first("link")
    // The link field must be a valid URL.
    ```

A scheme is given without `://`. An empty one, or one that is not an ASCII letter followed by ASCII
letters, digits, `+`, `-` and `.`, throws `IllegalArgumentException`.

A passing URL can hold an encoded line end, such as `%0d%0a`. Do not put a decoded URL into a header
or a log line as it is.

## activeUrl { #active-url }

`activeUrl(check)` first asks for a URL that `url()` passes. Then your check, a `Predicate<String>`,
gets the host as it is written, without user name, password, port and a final dot. The rule does no
lookup of its own, so your check decides what active means. Add `url("http", "https")` beside it to
limit the scheme.

=== "Java"
    ```java
    import java.net.InetAddress;
    import java.net.UnknownHostException;
    import java.util.function.Predicate;

    Predicate<String> resolves = host -> {
        try {
            return InetAddress.getAllByName(host).length > 0;
        } catch (UnknownHostException e) {
            return false;
        }
    };

    Map<String, Object> input = Map.of(
            "local", "http://localhost/admin",
            "gone", "https://nothing.invalid",
            "number", "http://192.0.2.1");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("local", List.of(Rules.activeUrl(resolves)));
    rules.put("gone", List.of(Rules.activeUrl(resolves)));
    rules.put("number", List.of(Rules.activeUrl(resolves)));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [gone, number]
    validator.getMessageBag().first("gone");
    // The gone field must be a valid URL.
    ```
=== "Kotlin"
    ```kotlin
    import java.net.InetAddress
    import java.net.UnknownHostException
    import java.util.function.Predicate

    val resolves = Predicate<String> { host ->
        try {
            InetAddress.getAllByName(host).isNotEmpty()
        } catch (e: UnknownHostException) {
            false
        }
    }

    val validator = ValidatorFactory().make(
        mapOf(
            "local" to "http://localhost/admin",
            "gone" to "https://nothing.invalid",
            "number" to "http://192.0.2.1",
        ),
        mapOf(
            "local" to listOf(Rules.activeUrl(resolves)),
            "gone" to listOf(Rules.activeUrl(resolves)),
            "number" to listOf(Rules.activeUrl(resolves)),
        ),
    )
    validator.errors().fields() // [gone, number]
    validator.getMessageBag().first("gone")
    // The gone field must be a valid URL.
    ```

The host is not normalized: `https://LOCALHOST./` gives `LOCALHOST`, and letters outside ASCII are
kept, also those that look like others. Bring it to one form before you compare it with a list.

These hosts fail without a call:

- an IP address;
- a host that ends in a number, such as `127.1` or `2130706433`, since programs read it as an address;
- a host of more than 253 characters.

The check runs in the thread that validates and holds it until it returns. Give it its own time
limit, and on Android do not validate with a network check on the main thread. An `Exception`
from the check fails the rule, and neither the message nor a cause shows it; an `Error` goes to the
caller. So a lookup that throws counts as "not active", and
[`onError`](holding-rules.md#on-error) around `activeUrl` has nothing to catch. A rule shared between
threads needs a thread-safe check.

**Warning:** `activeUrl` is no protection against requests to internal hosts. As `localhost` above
shows, an internal name passes, a public name can point to an internal address, and it can change
between the check and your request. Check the address when you make the connection.

## json { #json }

`json()` asks only that the text is well-formed JSON by RFC 8259. Any value is enough, such as `{"a":
1}`, `[1, 2]`, `"a"`, `12` or `null`. It gives no parsed value, and the field stays text. An object
that names a key twice passes, and parsers differ on which value they keep. Lists and objects may be
nested 511 levels deep. A number, boolean, list or map given as a value fails. The text may hold line
ends between its parts, so do not put it into a header or a log line as it is.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("meta", "{\"a\": 1}", "draft", "{a: 1}", "count", 12);

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("meta", List.of(Rules.json()));
    rules.put("draft", List.of(Rules.json()));
    rules.put("count", List.of(Rules.json()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [draft, count]
    validator.getMessageBag().first("draft");
    // The draft field must be a valid JSON string.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("meta" to "{\"a\": 1}", "draft" to "{a: 1}", "count" to 12),
        mapOf(
            "meta" to listOf(Rules.json()),
            "draft" to listOf(Rules.json()),
            "count" to listOf(Rules.json()),
        ),
    )
    validator.errors().fields() // [draft, count]
    validator.getMessageBag().first("draft")
    // The draft field must be a valid JSON string.
    ```

## timezone { #timezone }

`timezone()` takes a name from the library's own list: 593 names from release 2026f of the IANA time
zone database, written exactly, so `europe/kyiv` fails. Old names such as `Europe/Kiev` and
`Asia/Calcutta` pass, since some browsers still send them, and so do `UTC` and `GMT`. `EST`, `HST`,
`MST` and `ROC` are left out, and an offset such as `+03:00` is no name. A later release may add
names; it takes none away.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "home", "Europe/Kyiv",
            "office", "Asia/Calcutta",
            "shift", "+03:00",
            "team", "europe/kyiv");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("home", List.of(Rules.timezone()));
    rules.put("office", List.of(Rules.timezone()));
    rules.put("shift", List.of(Rules.timezone()));
    rules.put("team", List.of(Rules.timezone()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [shift, team]
    validator.getMessageBag().first("shift");
    // The shift field must be a valid timezone.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "home" to "Europe/Kyiv",
            "office" to "Asia/Calcutta",
            "shift" to "+03:00",
            "team" to "europe/kyiv",
        ),
        mapOf(
            "home" to listOf(Rules.timezone()),
            "office" to listOf(Rules.timezone()),
            "shift" to listOf(Rules.timezone()),
            "team" to listOf(Rules.timezone()),
        ),
    )
    validator.errors().fields() // [shift, team]
    validator.getMessageBag().first("shift")
    // The shift field must be a valid timezone.
    ```

A device with older time zone data may not know a name that passes: be ready for
`java.time.zone.ZoneRulesException` from `ZoneId.of`.

## Errors { #errors }

A rule of this page works on a field, so [`after`](validator.md#after) refuses it with
[`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). A `null` check or scheme throws
`NullPointerException`, and a scheme of the wrong form throws `IllegalArgumentException`.
