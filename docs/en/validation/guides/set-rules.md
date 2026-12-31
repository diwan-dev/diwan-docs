# Set rules { #set-rules }

These rules check a value against a set of values: a set you give (`oneOf`, `notIn`, `contains`,
`doesntContain`), another field (`inArray`), the keys of a map (`inArrayKeys`) or the other items of
a list (`distinct`). Each checks the value that the [type rule](type-rules.md) of its field gives,
and that is what `validated()` returns, so put the type rule beside it.

Every message but the two of `oneOf` and `notIn` starts with `The <attribute> field `.

| Rule | Passes when | `ruleName()` | Message |
|---|---|---|---|
| `oneOf(a, b)` | the value matches one of the values | `in` | The selected <attribute> is invalid. |
| `notIn(a, b)` | no value, or item, matches | `not_in` | The selected <attribute> is invalid. |
| `contains(a, b)` | the list or map holds every value | `contains` | is missing a required value. |
| `doesntContain(a, b)` | the list or map holds none of the values | `doesnt_contain` | must not contain any of the following: a / b. |
| `inArray("other")` | the value is in the list or map `other` | `in_array` | must exist in other. |
| `inArrayKeys("a", "b")` | the map has at least one of the keys | `in_array_keys` | must contain at least one of the following keys: a / b. |
| `distinct()` | no other item has the same value | `distinct` | has a duplicate value. |

A `null` fails all of these unless the field has [`nullable()`](rules.md#allows-null), even when
`null` is one of the given values of `oneOf`. `distinct` is the exception: it takes `null` as a value
like any other. Empty text is checked like any text, and a missing field is not checked.

## oneOf and notIn { #one-of }

Give at least one value: a `String`, a number, a `Boolean` or `null`. A value of another class,
`NaN`, infinity or a number with more than 1000 digits or a scale beyond 1000 throws
`IllegalArgumentException`. For a number field give numbers, and add its type rule:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, Object> input = Map.of("status", "paid", "level", "2", "size", "XL");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("status", List.of(Rules.string(), Rules.oneOf("new", "paid")));
    rules.put("level", List.of(Rules.integer(), Rules.oneOf(1, 2, 3)));
    rules.put("size", List.of(Rules.string(), Rules.oneOf("S", "M")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [size]
    validator.getMessageBag().first("size");
    // The selected size is invalid.
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("status" to "paid", "level" to "2", "size" to "XL"),
        mapOf(
            "status" to listOf(Rules.string(), Rules.oneOf("new", "paid")),
            "level" to listOf(Rules.integer(), Rules.oneOf(1, 2, 3)),
            "size" to listOf(Rules.string(), Rules.oneOf("S", "M")),
        ),
    )
    validator.errors().fields() // [size]
    validator.getMessageBag().first("size")
    // The selected size is invalid.
    ```

A given value matches like this:

| Given | Matches | Does not match |
|---|---|---|
| `5` | the number 5 of any class, and the texts `"5"`, `"05"`, `"5.0"` | `true`, `"five"` |
| `"5"` | the text `"5"` and the number 5 | the text `"05"` |
| `true` | `true`, the number 1, the texts `"true"` and `"1"` | `"yes"` |

Without a type rule the rule sees the text the client sent. `oneOf(1)` accepts `"01"`, `" 1"` and
`"1.0"` and gives that text back, and `notIn("1")` lets `"01"` through while `notIn(1)` does not:

=== "Java"
    ```java
    Validator accepted = new ValidatorFactory().make(
            Map.of("quantity", "01"),
            Map.of("quantity", List.of(Rules.oneOf(1))));
    accepted.validated(); // {quantity=01}, still the text

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("first", List.of(Rules.notIn("1")));
    rules.put("second", List.of(Rules.notIn(1)));

    Validator refused = new ValidatorFactory().make(Map.of("first", "01", "second", "01"), rules);
    refused.errors().fields(); // [second]
    ```
=== "Kotlin"
    ```kotlin
    val accepted = ValidatorFactory().make(
        mapOf("quantity" to "01"),
        mapOf("quantity" to listOf(Rules.oneOf(1))),
    )
    accepted.validated() // {quantity=01}, still the text

    val refused = ValidatorFactory().make(
        mapOf("first" to "01", "second" to "01"),
        mapOf(
            "first" to listOf(Rules.notIn("1")),
            "second" to listOf(Rules.notIn(1)),
        ),
    )
    refused.errors().fields() // [second]
    ```

`oneOf` fails a list or a map. `notIn` checks the items of a list and the values of a map, one level
deep, each as its own type rule casts it.

`notIn` refuses what it cannot read, so it never passes a value by mistake: an object of another
class, `NaN`, infinity, a number over the limit, and a list or map inside a list or map. When a given
value is a number, it also refuses a text of more than 1000 characters that holds only digits, a sign
or a point. A boolean fails `notIn` when a given value reads as the same boolean, such as `1` or
`"true"` for `true`.

With no type rule, `notIn` lets an empty list pass, and a map whose values are not among the given
ones. Put `string()`, or another type rule, first when one value is expected.

## contains and doesntContain { #contains }

Both take a list or a map only; every other value fails. `contains` asks that each given value
matches at least one item, or value of a map, so an empty list fails it. `doesntContain` asks that no
item matches, so an empty list passes. Items are matched as in [`oneOf`](#one-of), one level deep,
each as its own type rule casts it, and `doesntContain` refuses an item it cannot read, as `notIn`
does. For example:

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "roles", List.of("editor", "viewer"), "flags", List.of("debug", "cache"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("roles", List.of(Rules.list(), Rules.contains("editor")));
    rules.put("flags", List.of(Rules.list(), Rules.doesntContain("debug", "trace")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [flags]
    validator.getMessageBag().first("flags");
    // The flags field must not contain any of the following: debug / trace.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("roles" to listOf("editor", "viewer"), "flags" to listOf("debug", "cache")),
        mapOf(
            "roles" to listOf(Rules.list(), Rules.contains("editor")),
            "flags" to listOf(Rules.list(), Rules.doesntContain("debug", "trace")),
        ),
    )
    validator.errors().fields() // [flags]
    validator.getMessageBag().first("flags")
    // The flags field must not contain any of the following: debug / trace.
    ```

The message of `doesntContain` shows the given values, so do not give it a secret.

## inArray { #in-array }

`inArray("colors")` asks that the value is among the items of the list `colors`, or among the values
of a map. Name the list itself, not `"colors.*"`: under a key such as `items.*.color` that name is one
element of `colors`, and a simple value there never matches.

The two sides are compared as [`same`](comparison-rules.md#same-value) compares them: the text `"5"`
is not the number 5. Both are read as their type rules cast them, so give the field and the items of
the list the same type rule. The rule fails when the other field is missing or is no list or map.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "colors", List.of("red", "green"), "favorite", "blue",
            "ids", List.of("1", "2"), "chosen", "2");

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("colors", List.of(Rules.list()));
    rules.put("favorite", List.of(Rules.string(), Rules.inArray("colors")));
    rules.put("ids.*", List.of(Rules.integer()));
    rules.put("chosen", List.of(Rules.integer(), Rules.inArray("ids")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [favorite]
    validator.getMessageBag().first("favorite");
    // The favorite field must exist in colors.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf(
            "colors" to listOf("red", "green"), "favorite" to "blue",
            "ids" to listOf("1", "2"), "chosen" to "2",
        ),
        mapOf(
            "colors" to listOf(Rules.list()),
            "favorite" to listOf(Rules.string(), Rules.inArray("colors")),
            "ids.*" to listOf(Rules.integer()),
            "chosen" to listOf(Rules.integer(), Rules.inArray("ids")),
        ),
    )
    validator.errors().fields() // [favorite]
    validator.getMessageBag().first("favorite")
    // The favorite field must exist in colors.
    ```

A `*` in the name means the current item, as in every field name. So on `items.*.color` the name
`items.*.allowed` is the list of the same item:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("color", "red", "allowed", List.of("red", "blue")),
                    Map.of("color", "green", "allowed", List.of("red")))),
            Map.of("items.*.color", List.of(Rules.string(), Rules.inArray("items.*.allowed"))));

    validator.errors().fields(); // [items.1.color]
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(
            mapOf("color" to "red", "allowed" to listOf("red", "blue")),
            mapOf("color" to "green", "allowed" to listOf("red")),
        )),
        mapOf("items.*.color" to listOf(Rules.string(), Rules.inArray("items.*.allowed"))),
    )

    validator.errors().fields() // [items.1.color]
    ```

A name with more stars than the rule key, such as `colors.*` under a key without a star, is refused.

## inArrayKeys { #in-array-keys }

`inArrayKeys("email", "phone")` asks for a map that has at least one of these keys. A list and every
other value fail. A key is the literal text: a dot in it does not mean nesting, and the `Integer`
key 1 is not `"1"`. The message shows the keys, so do not give it a secret.

=== "Java"
    ```java
    Map<String, Object> input = Map.of(
            "contact", Map.of("phone", "0999"), "backup", Map.of("fax", "0111"));

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("contact", List.of(Rules.inArrayKeys("email", "phone")));
    rules.put("backup", List.of(Rules.inArrayKeys("email", "phone")));

    Validator validator = new ValidatorFactory().make(input, rules);
    validator.errors().fields(); // [backup]
    validator.getMessageBag().first("backup");
    // The backup field must contain at least one of the following keys: email / phone.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("contact" to mapOf("phone" to "0999"), "backup" to mapOf("fax" to "0111")),
        mapOf(
            "contact" to listOf(Rules.inArrayKeys("email", "phone")),
            "backup" to listOf(Rules.inArrayKeys("email", "phone")),
        ),
    )
    validator.errors().fields() // [backup]
    validator.getMessageBag().first("backup")
    // The backup field must contain at least one of the following keys: email / phone.
    ```

To ask for all of the keys, use
[`requiredArrayKeys`](presence-rules.md#array-keys).

## distinct { #distinct }

`distinct()` goes on a rule key with a `*`, such as `items.*.id`. It compares the values at every
place the key names, across all the stars, and fails each place whose value occurs more than once.
The values are the cast ones, compared as [`same`](comparison-rules.md#same-value) compares them. So
with `integer()`, `"1"` and `"01"` are the same:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("ids", List.of("1", "01", "2")),
            Map.of("ids.*", List.of(Rules.integer(), Rules.distinct())));

    validator.errors().fields(); // [ids.0, ids.1]
    validator.getMessageBag().first("ids.0");
    // The ids.0 field has a duplicate value.
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("ids" to listOf("1", "01", "2")),
        mapOf("ids.*" to listOf(Rules.integer(), Rules.distinct())),
    )

    validator.errors().fields() // [ids.0, ids.1]
    validator.getMessageBag().first("ids.0")
    // The ids.0 field has a duplicate value.
    ```

A missing place and a place whose cast failed are left out. `null` is a value, so two `null`s are
duplicates; with `nullable()` the rule is not called for a `null`.

`distinct().withIgnoreCase()` ignores the case of texts, the same way on every platform. It applies
to a value that is a text, not to texts inside a list or map:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("tags", List.of("News", "news"));

    Validator exact = new ValidatorFactory().make(
            input, Map.of("tags.*", List.of(Rules.string(), Rules.distinct())));
    exact.fails(); // false

    Validator folded = new ValidatorFactory().make(
            input, Map.of("tags.*", List.of(Rules.string(), Rules.distinct().withIgnoreCase())));
    folded.errors().fields(); // [tags.0, tags.1]
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("tags" to listOf("News", "news"))

    val exact = ValidatorFactory().make(
        input, mapOf("tags.*" to listOf(Rules.string(), Rules.distinct())),
    )
    exact.fails() // false

    val folded = ValidatorFactory().make(
        input, mapOf("tags.*" to listOf(Rules.string(), Rules.distinct().withIgnoreCase())),
    )
    folded.errors().fields() // [tags.0, tags.1]
    ```

`distinct()` compares every place its rule key names. `distinct().withinItem()` compares only inside
the same item: only the last `*` varies, and the stars before it stay at the current item. With one
star it acts as `distinct()`. On `orders.*.discounts.*.id`, two discounts of one order may not share
an id, and discounts of two orders may:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("orders", List.of(
            Map.of("discounts", List.of(Map.of("id", 5), Map.of("id", 5))),
            Map.of("discounts", List.of(Map.of("id", 5)))));

    Validator all = new ValidatorFactory().make(
            input, Map.of("orders.*.discounts.*.id", List.of(Rules.distinct())));
    all.errors().count(); // 3

    Validator perOrder = new ValidatorFactory().make(
            input, Map.of("orders.*.discounts.*.id", List.of(Rules.distinct().withinItem())));
    perOrder.errors().fields(); // [orders.0.discounts.0.id, orders.0.discounts.1.id]
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf(
        "orders" to listOf(
            mapOf("discounts" to listOf(mapOf("id" to 5), mapOf("id" to 5))),
            mapOf("discounts" to listOf(mapOf("id" to 5))),
        ),
    )

    val all = ValidatorFactory().make(
        input, mapOf("orders.*.discounts.*.id" to listOf(Rules.distinct())),
    )
    all.errors().count() // 3

    val perOrder = ValidatorFactory().make(
        input, mapOf("orders.*.discounts.*.id" to listOf(Rules.distinct().withinItem())),
    )
    perOrder.errors().fields() // [orders.0.discounts.0.id, orders.0.discounts.1.id]
    ```

The two settings combine, as in `distinct().withIgnoreCase().withinItem()`.

`distinct()` gives a `DistinctRule`.

## Errors { #errors }

[`after`](validator.md#after) refuses `oneOf`, `notIn`, `contains`, `doesntContain`, `inArray` and
`distinct` with [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). The same code is raised
for `distinct` on a key without a star and for `inArray` with more stars than the rule key. A `null`
array or field name throws `NullPointerException`, an empty field name throws
`IllegalArgumentException`. `distinct` and `inArray` need the validator of Diwan Validation; another
`Validator` implementation that calls them gets `UnsupportedOperationException`.
