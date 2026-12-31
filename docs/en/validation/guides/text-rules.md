# Text rules { #text-rules }

These rules check the form of a text: its letters, its case, its format, how it starts or ends, or a
pattern. Each checks the value that the [type rule](type-rules.md) of its field gives, and that is
what `validated()` returns, so put the type rule beside it.

Every message starts with `The <attribute> field `.

| Rule | Passes with | Empty text | `ruleName()` | Message |
|---|---|---|---|---|
| `alpha()` | letters and their marks | fails | `alpha` | must only contain letters. |
| `alphaNum()` | letters, marks and numbers | fails | `alpha_num` | must only contain letters and numbers. |
| `alphaDash()` | letters, marks, numbers, `-` and `_` | fails | `alpha_dash` | must only contain letters, numbers, dashes, and underscores. |
| `ascii()` | tab, line feed, carriage return and the characters from space to `~` | passes | `ascii` | must only contain single-byte alphanumeric characters and symbols. |
| `lowercase()` | a text that lowercasing would not change | passes | `lowercase` | must be lowercase. |
| `uppercase()` | a text that uppercasing would not change | passes | `uppercase` | must be uppercase. |
| `hexColor()` | `#` and 3, 4, 6 or 8 hexadecimal digits | fails | `hex_color` | must be a valid hexadecimal color. |
| `base64()` | canonical Base64 | fails | `base64` | must be a valid Base64 string. |
| `startsWith(a, b)` | a text that starts with one of them | fails | `starts_with` | must start with one of the following: a / b. |
| `doesntStartWith(a, b)` | a text that starts with none | passes | `doesnt_start_with` | must not start with one of the following: a / b. |
| `endsWith(a, b)` | a text that ends with one of them | fails | `ends_with` | must end with one of the following: a / b. |
| `doesntEndWith(a, b)` | a text that ends with none | passes | `doesnt_end_with` | must not end with one of the following: a / b. |
| `regex(pattern)` | a value that the pattern matches as a whole | depends on the pattern | `regex` | format is invalid. |
| `notRegex(pattern)` | a value in which the pattern finds nothing | depends on the pattern | `not_regex` | format is invalid. |

Empty text is checked like any text. A `null` fails unless the field has
[`nullable()`](rules.md#allows-null), and a missing field is not checked.

## Text and numbers { #numbers }

`alpha`, `ascii`, `lowercase`, `uppercase`, `hexColor` and `base64` take text only. `alphaNum`,
`alphaDash`, `regex`, `notRegex` and the four `startsWith` rules also take a Java number, read in
its plain written form, such as `1000` and never `1E+3`. A boolean, `NaN`, infinity, a number with
more than 1000 digits and every other value fail.

They see the cast value. After `integer()`, the input `"012"` is the number 12:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("code", "012"),
            Map.of("code", List.of(Rules.integer(), Rules.startsWith("12"))));

    validator.validated(); // {code=12}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "012"),
        mapOf("code" to listOf(Rules.integer(), Rules.startsWith("12"))),
    )

    validator.validated() // {code=12}
    ```

## Letters and numbers { #letters }

Letters and numbers of every script count. The tables are those of Unicode 18.0 and are part of the
library, so the answer is the same on every platform. Spaces and punctuation are not letters.
`withAsciiOnly()` narrows the rule to `a` to `z` and `A` to `Z`, with `0` to `9` for `alphaNum` and
`alphaDash`, and `-` and `_` for `alphaDash`. The three rules give an `AlphaRule`.

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("name", "José", "user", "ada_99", "code", "abc-1");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("name", List.of(Rules.string(), Rules.alpha()));
    rules.put("user", List.of(Rules.string(), Rules.alphaDash().withAsciiOnly()));
    rules.put("code", List.of(Rules.string(), Rules.alphaNum()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [code]
    validator.getMessageBag().first("code");
    // The code field must only contain letters and numbers.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("name" to "José", "user" to "ada_99", "code" to "abc-1"),
        mapOf(
            "name" to listOf(Rules.string(), Rules.alpha()),
            "user" to listOf(Rules.string(), Rules.alphaDash().withAsciiOnly()),
            "code" to listOf(Rules.string(), Rules.alphaNum()),
        ),
    )
    validator.errors().fields() // [code]
    validator.getMessageBag().first("code")
    // The code field must only contain letters and numbers.
    ```

## Case { #case }

`lowercase()` and `uppercase()` ask only whether changing the case would change the text, with no
language setting. A text without letters passes. The German `ß` is not uppercase.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("country", "SY", "slug", "My-Post", "street", "STRAßE");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("country", List.of(Rules.string(), Rules.uppercase()));
    rules.put("slug", List.of(Rules.string(), Rules.lowercase()));
    rules.put("street", List.of(Rules.string(), Rules.uppercase()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [slug, street]
    validator.getMessageBag().first("slug");
    // The slug field must be lowercase.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("country" to "SY", "slug" to "My-Post", "street" to "STRAßE"),
        mapOf(
            "country" to listOf(Rules.string(), Rules.uppercase()),
            "slug" to listOf(Rules.string(), Rules.lowercase()),
            "street" to listOf(Rules.string(), Rules.uppercase()),
        ),
    )
    validator.errors().fields() // [slug, street]
    validator.getMessageBag().first("slug")
    // The slug field must be lowercase.
    ```

## ascii, hexColor and base64 { #formats }

`hexColor()` takes nothing after the digits, not even a line break. `base64()` checks the canonical
form, with the `+` and `/` alphabet and its `=` padding, and no space or line break. It does not
decode the text.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("note", "café", "color", "FF8800", "token", "aGk");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("note", List.of(Rules.string(), Rules.ascii()));
    rules.put("color", List.of(Rules.string(), Rules.hexColor()));
    rules.put("token", List.of(Rules.string(), Rules.base64()));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [note, color, token]
    validator.getMessageBag().first("color");
    // The color field must be a valid hexadecimal color.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("note" to "café", "color" to "FF8800", "token" to "aGk"),
        mapOf(
            "note" to listOf(Rules.string(), Rules.ascii()),
            "color" to listOf(Rules.string(), Rules.hexColor()),
            "token" to listOf(Rules.string(), Rules.base64()),
        ),
    )
    validator.errors().fields() // [note, color, token]
    validator.getMessageBag().first("color")
    // The color field must be a valid hexadecimal color.
    ```

## startsWith and its siblings { #starts-with }

`startsWith`, `doesntStartWith`, `endsWith` and `doesntEndWith` take one or more literal texts. The
match is case-sensitive. An empty text throws `IllegalArgumentException`. The message shows the
texts, so do not give them a secret.

=== "Java"
    ```java
    Map<String, Object> input = Map.of("phone", "+963999", "file", "setup.exe");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("phone", List.of(Rules.string(), Rules.startsWith("+963", "+961")));
    rules.put("file", List.of(Rules.string(), Rules.doesntEndWith(".exe", ".bat")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [file]
    validator.getMessageBag().first("file");
    // The file field must not end with one of the following: .exe / .bat.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("phone" to "+963999", "file" to "setup.exe"),
        mapOf(
            "phone" to listOf(Rules.string(), Rules.startsWith("+963", "+961")),
            "file" to listOf(Rules.string(), Rules.doesntEndWith(".exe", ".bat")),
        ),
    )
    validator.errors().fields() // [file]
    validator.getMessageBag().first("file")
    // The file field must not end with one of the following: .exe / .bat.
    ```

## regex and notRegex { #regex }

Both take a `java.util.regex.Pattern`, and use its flags. `regex` asks that the pattern matches the
whole value, so you need no `^` and `$`. `notRegex` searches the value, and fails when the pattern
matches any part of it. So the two are not opposites: `"ab1"` fails `regex` with `[a-z]+`, and fails
`notRegex` with the same pattern too.

=== "Java"
    ```java
    import java.util.regex.Pattern;

    Map<String, Object> input = Map.of("sku", "AB-12", "code", "ab1", "title", "ab1");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("sku", List.of(Rules.string(), Rules.regex(Pattern.compile("[A-Z]{2}-[0-9]+"))));
    rules.put("code", List.of(Rules.string(), Rules.regex(Pattern.compile("[a-z]+"))));
    rules.put("title", List.of(Rules.string(), Rules.notRegex(Pattern.compile("[0-9]"))));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [code, title]
    validator.getMessageBag().first("code");
    // The code field format is invalid.
    ```
=== "Kotlin"
    ```kotlin
    import java.util.regex.Pattern

    val validator = ValidatorFactory().make(
        mapOf("sku" to "AB-12", "code" to "ab1", "title" to "ab1"),
        mapOf(
            "sku" to listOf(Rules.string(), Rules.regex(Pattern.compile("[A-Z]{2}-[0-9]+"))),
            "code" to listOf(Rules.string(), Rules.regex(Pattern.compile("[a-z]+"))),
            "title" to listOf(Rules.string(), Rules.notRegex(Pattern.compile("[0-9]"))),
        ),
    )
    validator.errors().fields() // [code, title]
    validator.getMessageBag().first("code")
    // The code field format is invalid.
    ```

**Warning:** Android reads some patterns in another way than the JDK. There `\d`, `\w`, `\s` and
`Pattern.CASE_INSENSITIVE` also cover other scripts. Write `[0-9]` when you mean the ASCII digits,
and list the letters or spaces you mean in the same way. `\b` beside a letter that is not ASCII, such
as `é`, also differs between Java versions, so the same pattern can answer differently on Java 17 and
Java 21.

A very long text can exhaust the stack while the pattern is matched. The rule then fails the field,
`notRegex` included. The length at which this happens differs between platforms and threads, so a
long text that passes on one can fail on another, earlier on Android for example. A pattern that is
slow because of backtracking is not stopped. Limit the length of input from a client, for example
with [`bail()`](rules.md#stops-on-failure) and [`max`](size-rules.md#size) before the pattern.

## Errors { #errors }

A rule of this page works on a field, so [`after`](validator.md#after) refuses it with
[`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). A `null` pattern, text or array throws
`NullPointerException`, and an empty text given to a `startsWith` rule throws
`IllegalArgumentException`.
