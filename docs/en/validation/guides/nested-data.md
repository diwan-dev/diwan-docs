# Nested data { #nested-data }

Input is a tree of maps and lists. A rule key is a path into that tree, with dots between the
levels. The rule is called with the path of the value it checks, and errors use the same path. The
examples use the built-in `Rules.required()`; see [Presence rules](presence-rules.md). An empty rule
list names a field without checking it.

## Dotted keys { #dotted-keys }

`address.city` reaches the `city` entry of the `address` map:

=== "Java"
    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Validator validator = new ValidatorFactory().make(
            Map.of("address", Map.of("city", "Homs", "zip", "1000")),
            Map.of("address.city", List.of(Rules.required())));

    validator.validated(); // {address={city=Homs}}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val validator = ValidatorFactory().make(
        mapOf("address" to mapOf("city" to "Homs", "zip" to "1000")),
        mapOf("address.city" to listOf(Rules.required())),
    )

    validator.validated() // {address={city=Homs}}
    ```

A path always means levels. The key `a.b` reads `b` inside `a`, never a map entry whose own key is
`a.b`. A map key that contains a dot cannot be named by a path; a [wildcard](#wildcards) still
reaches it. A named segment matches text keys only, so a map with `Integer` keys is reached with `*`.

## List indexes { #list-indexes }

A number names one item of a list, counted from 0:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("tags", List.of("new", "sale")),
            Map.of("tags.1", List.of(Rules.required())));

    validator.validated(); // {tags=[sale]}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("tags" to listOf("new", "sale")),
        mapOf("tags.1" to listOf(Rules.required())),
    )

    validator.validated() // {tags=[sale]}
    ```

A list index is `0` or digits that do not start with `0`, with no sign. A segment such as `01` or
`+1` names no list item, so the field counts as missing. In a map, the same segment is an ordinary
text key.

## Wildcards { #wildcards }

A `*` that is a whole segment stands for each item of a list, or each value of a map:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("name", "Pen"), Map.of("price", 2))),
            Map.of("items.*.name", List.of(Rules.required())));

    validator.errors().fields(); // [items.1.name]
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("name" to "Pen"), mapOf("price" to 2))),
        mapOf("items.*.name" to listOf(Rules.required())),
    )

    validator.errors().fields() // [items.1.name]
    ```

- The rule is called with the concrete path, such as `items.0.name`, one path after the other.
- Two stars give every combination of both places.
- An empty list or a missing parent runs nothing, implicit rules included. Give the parent its own
  rules, such as [`present()` and `list()`](presence-rules.md#same-item).
- An item that is not a map or list counts as missing its `name`.

Errors are grouped by the path text. A map entry with the key `a.b` and the entry `b` inside `a`
both appear as `a.b`, although their rules and cast values stay apart.

A key with a dot that a `*` matches stays one key, also when a
[rule asks for a path](rules.md#paths-under-a-star) with a `*`. A map key that a `*` matches
may hold at most 255 characters by default; see
[Key length limit](validator.md#key-length-limit).

### A star and an index together { #star-and-index }

The rules of `items.*.id` and of `items.0.id` both apply to the `id` of the first item, whichever key
comes first in the rule map. Neither key replaces the other:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.id", List.of(Rules.integer()));
    rules.put("items.0.id", List.of(Rules.required()));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(Map.of("name", "Pen"), Map.of("id", "abc"))),
            rules);

    validator.errors().fields(); // [items.0.id, items.1.id]
    validator.getMessageBag().first("items.0.id");
    // The items.0.id field is required.
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "items.*.id" to listOf(Rules.integer()),
        "items.0.id" to listOf(Rules.required()),
    )

    val validator = ValidatorFactory().make(
        mapOf("items" to listOf(mapOf("name" to "Pen"), mapOf("id" to "abc"))),
        rules,
    )

    validator.errors().fields() // [items.0.id, items.1.id]
    validator.getMessageBag().first("items.0.id")
    // The items.0.id field is required.
    ```

When both keys hold a type rule, `validated()` keeps the cast of the last one in
[run order](validator.md#run-order).

A number in a key names a list item or a text key. It does not name an `Integer` map key: on a map
with the key 1, `items.1.id` reads as missing, while `items.*.id` reaches the entry.

To pick the rules of each item from its data, see
[`Rules.forEach` and `Rules.onlyWhen`](holding-rules.md#for-each); to check a nested object against
one of several shapes, see [`Rules.anyOf`](holding-rules.md#any-of-object). A field for which
`onlyWhen` or `forEach` picks no rule is left out of `validated()`.

## Malformed keys { #malformed-keys }

An empty key, or a key with an empty segment such as `.a`, `a.` or `a..b`, is refused by `make` and by
`sometimes` with `DiwanValidationRuleKeyMalformedException`, code `RULE_KEY_MALFORMED`:

=== "Java"
    ```java
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException;

    try {
        new ValidatorFactory().make(Map.of(), Map.of("address..city", List.of()));
    } catch (DiwanValidationRuleKeyMalformedException e) {
        System.out.println(e.getMessage());
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.exception.DiwanValidationRuleKeyMalformedException

    try {
        ValidatorFactory().make(emptyMap(), mapOf("address..city" to emptyList()))
    } catch (e: DiwanValidationRuleKeyMalformedException) {
        println(e.message)
    }
    ```

## What validated() returns { #validated }

`validated()` returns a read-only copy of the input that holds only what your rules name:

- Data without a rule never comes back.
- A field with a rule and no rule under it comes back with its whole value. A field named with an
  empty rule list comes back as sent.
- A missing field stays out. A present `null` is kept.
- A field with a type rule holds the cast value.
- A map stays a map and a list stays a list. Kept list items stay in input order and are numbered
  again from 0. Map keys follow the order of your rules.

An empty rule list accepts any value for the field it names:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("note", Map.of("text", "hi"), "role", "admin"),
            Map.of("note", List.of()));

    validator.validated(); // {note={text=hi}}
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("note" to mapOf("text" to "hi"), "role" to "admin"),
        mapOf("note" to emptyList()),
    )

    validator.validated() // {note={text=hi}}
    ```

### A parent with rules under it { #parents }

When a parent has rules of its own and rules under it, it returns only its ruled children. It comes
back empty when none of them was sent, so you still see that the field was sent:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(Rules.required()));
    rules.put("address.city", List.of());
    rules.put("items", List.of(Rules.required()));
    rules.put("items.*.name", List.of());

    Validator validator = new ValidatorFactory().make(
            Map.of("address", Map.of("zip", "1000"), "items", List.of(Map.of("evil", 1))),
            rules);

    validator.validated(); // address is {} and items is []
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("address" to mapOf("zip" to "1000"), "items" to listOf(mapOf("evil" to 1))),
        mapOf(
            "address" to listOf(Rules.required()),
            "address.city" to emptyList(),
            "items" to listOf(Rules.required()),
            "items.*.name" to emptyList(),
        ),
    )

    validator.validated() // address is {} and items is []
    ```

A `null` parent stays `null`. A parent that is a plain value, such as text where a map was expected,
comes back as that value, or as its cast value when it has a type rule. A cast to a map or a list
[comes back empty](#text-cast-to-map). To refuse plain values, give the parent a rule that fails for
anything but a map or a list.

### A type rule on a parent { #parent-type-rule }

A type rule on a parent that has rules under it does not put its cast value in the result. The
parent holds its ruled children, read from the input. When a parent should come back as an object,
give it no rules under it and let its type rule check the inside:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public record Address(String city, String zip) {
    }

    public final class AddressType implements TypeRule<Address> {
        @Override
        public Address cast(String attribute, Object value, Failures fail) {
            if (value instanceof Map<?, ?> map
                    && map.get("city") instanceof String city
                    && map.get("zip") instanceof String zip) {
                return new Address(city, zip);
            }
            fail.fail("The " + attribute + " field must hold a city and a zip.");
            return null;
        }

        @Override
        public String ruleName() {
            return "address";
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    data class Address(val city: String, val zip: String)

    class AddressType : TypeRule<Address> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Address? {
            val map = value as? Map<*, *>
            val city = map?.get("city")
            val zip = map?.get("zip")
            if (city is String && zip is String) {
                return Address(city, zip)
            }
            fail.fail("The $attribute field must hold a city and a zip.")
            return null
        }

        override fun ruleName(): String = "address"
    }
    ```

The two sets of rules give different results for the same input:

=== "Java"
    ```java
    Map<String, Object> input = Map.of("address", Map.of("city", "Homs", "zip", "1000"));

    new ValidatorFactory()
            .make(input, Map.of("address", List.of(new AddressType())))
            .validated(); // address is Address[city=Homs, zip=1000]

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(new AddressType()));
    rules.put("address.city", List.of());
    new ValidatorFactory()
            .make(input, rules)
            .validated(); // {address={city=Homs}}
    ```
=== "Kotlin"
    ```kotlin
    val input = mapOf("address" to mapOf("city" to "Homs", "zip" to "1000"))

    ValidatorFactory()
        .make(input, mapOf("address" to listOf(AddressType())))
        .validated() // address is Address(city=Homs, zip=1000)

    ValidatorFactory()
        .make(input, mapOf("address" to listOf(AddressType()), "address.city" to emptyList()))
        .validated() // {address={city=Homs}}
    ```

### Text cast to a map { #text-cast-to-map }

When the input of a parent is text, its type rule casts it to a map and there are rules under it,
the parent comes back empty. The rules under it read the input, so nothing has checked the entries
of the cast map:

=== "Java"
    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.Failures;
    import org.aristonis.diwan.contracts.validation.TypeRule;

    public final class CityText implements TypeRule<Map<String, String>> {
        @Override
        public Map<String, String> cast(String attribute, Object value, Failures fail) {
            if (value instanceof String city) {
                return Map.of("city", city);
            }
            fail.fail("The " + attribute + " field must be text.");
            return null;
        }

        @Override
        public String ruleName() {
            return "city_text";
        }
    }

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("address", List.of(new CityText()));
    rules.put("address.city", List.of());
    new ValidatorFactory()
            .make(Map.of("address", "Homs"), rules)
            .validated(); // {address={}}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.Failures
    import org.aristonis.diwan.contracts.validation.TypeRule

    class CityText : TypeRule<Map<String, String>> {
        override fun cast(attribute: String, value: Any?, fail: Failures): Map<String, String>? {
            if (value is String) {
                return mapOf("city" to value)
            }
            fail.fail("The $attribute field must be text.")
            return null
        }

        override fun ruleName(): String = "city_text"
    }

    ValidatorFactory()
        .make(mapOf("address" to "Homs"),
            mapOf("address" to listOf(CityText()), "address.city" to emptyList()))
        .validated() // {address={}}
    ```

## Errors { #errors }

A malformed rule key raises `RULE_KEY_MALFORMED`. A map key over the
[limit](validator.md#key-length-limit) raises `INPUT_KEY_TOO_LONG`. Failed rules raise
`VALIDATION_FAILED` from `validate()` and `validated()`. See [Error codes](../reference/error-codes.md) and
[Errors](../errors.md).
