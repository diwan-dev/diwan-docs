# Rules that hold rules { #holding-rules }

Some rules check nothing on their own. They decide which other rules run, or run them for you:

| Rule | What it does | Rule name |
|---|---|---|
| `Rules.onlyWhen(condition, rules...)` | applies the rules only where a condition holds | the failing inner rule |
| `Rules.forEach(callback)` | asks your code for the rules of each path | the failing returned rule |
| `Rules.anyOf(entries...)` | passes when one of several sets of rules passes | `any_of` |
| `Rules.onError(rule, policy)` | decides what a thrown exception becomes | the inner rule, or `on_error` |

## onlyWhen { #only-when }

`Rules.onlyWhen(condition, first, more...)` puts its rules in the list only where the condition
holds. The condition is asked once for each path of the list, and a `*` in a path it reads is the
item of the current field. Here only the lines of a company need a tax number:

=== "Java"
    ```java
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.contracts.validation.Validator;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("lines.*.type", List.of(Rules.required()));
    rules.put("lines.*.tax_number", List.of(Rules.onlyWhen(
            fields -> "company".equals(fields.get("lines.*.type")),
            Rules.required(), Rules.string())));

    Validator missing = new ValidatorFactory().make(
            Map.of("lines", List.of(
                    Map.of("type", "person", "tax_number", "x"),
                    Map.of("type", "company"))),
            rules);
    missing.errors().fields(); // [lines.1.tax_number]

    Validator sent = new ValidatorFactory().make(
            Map.of("lines", List.of(
                    Map.of("type", "company", "tax_number", "AB12"),
                    Map.of("type", "person", "tax_number", "x"))),
            rules);
    sent.validated(); // {lines=[{type=company, tax_number=AB12}, {type=person}]}
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory

    val rules = mapOf(
        "lines.*.type" to listOf(Rules.required()),
        "lines.*.tax_number" to listOf(
            Rules.onlyWhen(
                { fields -> fields.get("lines.*.type") == "company" },
                Rules.required(), Rules.string(),
            ),
        ),
    )

    val missing = ValidatorFactory().make(
        mapOf("lines" to listOf(mapOf("type" to "person", "tax_number" to "x"), mapOf("type" to "company"))),
        rules,
    )
    missing.errors().fields() // [lines.1.tax_number]

    val sent = ValidatorFactory().make(
        mapOf(
            "lines" to listOf(
                mapOf("type" to "company", "tax_number" to "AB12"),
                mapOf("type" to "person", "tax_number" to "x"),
            ),
        ),
        rules,
    )
    sent.validated() // {lines=[{type=company, tax_number=AB12}, {type=person}]}
    ```

- The condition reads **input values only**, with `get` and `has`. `getCast` and `hasCast` throw
  `UnsupportedOperationException`, because the rules being picked may hold the type rule that a cast
  needs.
- A field for which no rule is picked is **left out of `validated()`**: the `tax_number` of the
  person is not there. Put a rule beside `onlyWhen`, such as `Rules.nullable()`, to get the field back
  in every case.
- There is no "otherwise" list. Write a second `onlyWhen` with the opposite condition.
- A rule list still holds at most one type rule at each path. Two `onlyWhen` with opposite
  conditions may each hold one; if both end up in the same list, the run ends with
  `VALIDATION_TYPE_RULE_DUPLICATE`.

!!! warning "The condition sees values as they were sent"
    A type rule on another field does not change what `get` returns. With `booleanValue()` on
    `company`, `Boolean.TRUE.equals(fields.get("company"))` misses `"true"`, `"1"` and 1. For a plain
    value, prefer [`requiredIf`](presence-rules.md). A misspelled path reads as `null`, so test both
    sides of a condition.

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("company", List.of(Rules.booleanValue()));
    rules.put("tax_number", List.of(Rules.onlyWhen(
            fields -> Boolean.TRUE.equals(fields.get("company")), Rules.required())));

    Validator missed = new ValidatorFactory().make(Map.of("company", "1"), rules);
    missed.fails(); // false: the condition saw the text "1"

    rules.put("tax_number", List.of(Rules.requiredIf("company", true)));
    Validator asked = new ValidatorFactory().make(Map.of("company", "1"), rules);
    asked.fails(); // true
    ```
=== "Kotlin"
    ```kotlin
    val company = listOf(Rules.booleanValue())
    val onTrue = Rules.onlyWhen({ fields -> fields.get("company") == true }, Rules.required())

    val missed = ValidatorFactory().make(
        mapOf("company" to "1"),
        mapOf("company" to company, "tax_number" to listOf(onTrue)),
    )
    missed.fails() // false: the condition saw the text "1"

    val asked = ValidatorFactory().make(
        mapOf("company" to "1"),
        mapOf("company" to company, "tax_number" to listOf(Rules.requiredIf("company", true))),
    )
    asked.fails() // true
    ```

## forEach { #for-each }

`Rules.forEach(callback)` asks your code for the rules of each path. The callback gets the input value
(`null` when the field is missing or null) and the field values, and returns a list of rules. Here the
limit of an amount depends on the type of its item:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("items.*.type", List.of(Rules.required()));
    rules.put("items.*.amount", List.of(Rules.forEach((value, fields) ->
            "refund".equals(fields.get("items.*.type"))
                    ? List.of(Rules.integer(), Rules.max(100))
                    : List.of(Rules.required(), Rules.integer()))));

    Validator validator = new ValidatorFactory().make(
            Map.of("items", List.of(
                    Map.of("type", "refund", "amount", "500"),
                    Map.of("type", "sale", "amount", "500"))),
            rules);
    validator.errors().fields(); // [items.0.amount]
    validator.errors().field("items.0.amount").rules(); // [max]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "items.*.type" to listOf(Rules.required()),
        "items.*.amount" to listOf(
            Rules.forEach { _, fields ->
                if (fields.get("items.*.type") == "refund") {
                    listOf(Rules.integer(), Rules.max(100))
                } else {
                    listOf(Rules.required(), Rules.integer())
                }
            },
        ),
    )

    val validator = ValidatorFactory().make(
        mapOf(
            "items" to listOf(
                mapOf("type" to "refund", "amount" to "500"),
                mapOf("type" to "sale", "amount" to "500"),
            ),
        ),
        rules,
    )
    validator.errors().fields() // [items.0.amount]
    validator.errors().field("items.0.amount").rules() // [max]
    ```

- The callback is called once for each path, **also for a missing field**, because the list may hold
  `Rules.required()`.
- An empty list means no rule for that path. A `null` list is an error: it throws
  `NullPointerException`.
- As with `onlyWhen`, the callback reads input values only, and a field that gets no rule is left out
  of `validated()`.
- `Rules.distinct()` in the list compares all places of the rule key. Use
  [`distinct().withinItem()`](set-rules.md#distinct) to compare inside one item.
- To give rules to the keys of a map item, write a rule key for each of them, such as
  `items.*.price`, and read the item with `fields.get("items.*.type")`.

## anyOf { #any-of }

`Rules.anyOf(first, more...)` takes several entries and passes when **one** of them passes. Entries
are tried in order and the first that passes wins.

### One value { #any-of-value }

Each entry is a list of rules for the value. Here an `id` is a number or a UUID:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> rules = Map.of("id", List.of(
            Rules.required(),
            Rules.anyOf(
                    List.of(Rules.integer()),
                    List.of(Rules.string(), Rules.uuid()))));

    Validator number = new ValidatorFactory().make(Map.of("id", "42"), rules);
    number.validated(); // {id=42}, a Long

    Validator neither = new ValidatorFactory().make(Map.of("id", "x"), rules);
    neither.errors().field("id").rules(); // [any_of]
    ```
=== "Kotlin"
    ```kotlin
    val rules = mapOf(
        "id" to listOf(
            Rules.required(),
            Rules.anyOf(
                listOf(Rules.integer()),
                listOf(Rules.string(), Rules.uuid()),
            ),
        ),
    )

    val number = ValidatorFactory().make(mapOf("id" to "42"), rules)
    number.validated() // {id=42}, a Long

    val neither = ValidatorFactory().make(mapOf("id" to "x"), rules)
    neither.errors().field("id").rules() // [any_of]
    ```

### A nested object { #any-of-object }

Each entry can also be a map of rule lists. It then checks the value as an object of its own: the names
in it are relative to that object, and a value that is not a map fails the entry. Entry maps should be
**ordered**, such as a `LinkedHashMap`, because their rules run in the order of the map:

=== "Java"
    ```java
    Map<String, List<ValidationRule>> byEmail = new LinkedHashMap<>();
    byEmail.put("type", List.of(Rules.required(), Rules.oneOf("email")));
    byEmail.put("email", List.of(Rules.required(), Rules.email()));

    Map<String, List<ValidationRule>> byPhone = new LinkedHashMap<>();
    byPhone.put("type", List.of(Rules.required(), Rules.oneOf("phone")));
    byPhone.put("phone", List.of(Rules.required(), Rules.string()));

    Validator validator = new ValidatorFactory().make(
            Map.of("contact", Map.of("type", "email", "email", "ali@example.com", "is_admin", true)),
            Map.of("contact", List.of(Rules.required(), Rules.anyOf(byEmail, byPhone))));
    validator.validated(); // {contact={type=email, email=ali@example.com}}
    ```
=== "Kotlin"
    ```kotlin
    val byEmail = mapOf(
        "type" to listOf(Rules.required(), Rules.oneOf("email")),
        "email" to listOf(Rules.required(), Rules.email()),
    )
    val byPhone = mapOf(
        "type" to listOf(Rules.required(), Rules.oneOf("phone")),
        "phone" to listOf(Rules.required(), Rules.string()),
    )

    val validator = ValidatorFactory().make(
        mapOf("contact" to mapOf("type" to "email", "email" to "ali@example.com", "is_admin" to true)),
        mapOf("contact" to listOf(Rules.required(), Rules.anyOf(byEmail, byPhone))),
    )
    validator.validated() // {contact={type=email, email=ali@example.com}}
    ```

### What validated() returns { #any-of-validated }

`validated()` holds the value as the **winning entry** cast it:

- In the list form, the cast of the type rule of that entry: the `Long` 42 above.
- In the list form, a winning entry without a type rule gives the input value.
- In the map form, what `validated()` of that object would give: only the keys that have rules. The
  `is_admin` above is not there.

When an entry holds a type rule, or the map form is used, `anyOf` is the type rule of its list. A list
still holds one type rule, so do not put another one beside it. Without a
type rule in any entry, `anyOf` may stand beside one. The other rules of the list check the
**cast** value, and a failed `anyOf` skips them:

=== "Java"
    ```java
    Validator validator = new ValidatorFactory().make(
            Map.of("code", "11"),
            Map.of("code", List.of(
                    Rules.anyOf(List.of(Rules.integer()), List.of(Rules.string())),
                    Rules.max(10))));
    validator.errors().field("code").rules(); // [max]: 11 is compared as a number
    ```
=== "Kotlin"
    ```kotlin
    val validator = ValidatorFactory().make(
        mapOf("code" to "11"),
        mapOf(
            "code" to listOf(
                Rules.anyOf(listOf(Rules.integer()), listOf(Rules.string())),
                Rules.max(10),
            ),
        ),
    )
    validator.errors().field("code").rules() // [max]: 11 is compared as a number
    ```

### Inside an entry { #any-of-entry }

- The failures inside entries are not reported. One failure under `any_of` says the field is not valid,
  with the message "The id field is invalid." for the field `id`.
- `anyOf` is not implicit: a missing field is skipped. A `null` is checked, unless the list allows
  null. Blank text is checked like any other.
- An entry stops at its first failure.
- `Rules.nullable()` in an entry lets that entry pass a `null`, but the rules **beside** `anyOf` still
  get that `null`. For "null or an integer", put `nullable()` beside `anyOf`.
- An entry needs a rule that checks the value itself. One that holds only `nullable()`, `bail()`,
  `present()`, `filled()`, `required()`, or conditional rules such as `requiredIf` and `acceptedIf`
  is refused with `IllegalArgumentException`, because it would accept every value. In a map entry the
  presence rules count, since they check the keys of the map.
- In the list form, the rules of an entry can read the other fields of the input. In the map form they
  see nothing outside the object.
- `distinct()` compares places of a rule key, so it stands **beside** `anyOf`, not inside an entry.
  In a list entry it throws `IllegalArgumentException`. A map entry may hold it under a key with a
  `*`.
- Two `anyOf` fields that ask for each other's cast value end the run with `CAST_CYCLE`.

## onError { #on-error }

`Rules.onError(rule, policy)` decides what happens when a rule throws, such as a rule of yours that
calls another service. It takes a `ValidationRule`, or a `TypeRule` and then stays a type rule. The
`ErrorPolicy` is one of two:

| Policy | After the last attempt |
|---|---|
| `ErrorPolicy.rethrow()` | the last exception is thrown, the same object |
| `ErrorPolicy.fail(listener)` | the listener gets the exception once, and the field fails |

`withMaxAttempts(n)` sets the total number of calls; the default is 1, and `n` is at least 1. This
check fails on its first call and passes on the second:

=== "Java"
    ```java
    import java.util.concurrent.atomic.AtomicInteger;
    import org.aristonis.diwan.validation.rule.ErrorPolicy;

    AtomicInteger calls = new AtomicInteger();
    ValidationRule inStock = Rules.of("in_stock", (attribute, value, fail) -> {
        if (calls.incrementAndGet() == 1) {
            throw new IllegalStateException("The stock service is down");
        }
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("product", "A-1"),
            Map.of("product", List.of(
                    Rules.onError(inStock, ErrorPolicy.rethrow().withMaxAttempts(3)))));
    validator.fails(); // false
    calls.get(); // 2
    ```
=== "Kotlin"
    ```kotlin
    import java.util.concurrent.atomic.AtomicInteger
    import org.aristonis.diwan.validation.rule.ErrorPolicy

    val calls = AtomicInteger()
    val inStock = Rules.of("in_stock") { _, _, _ ->
        if (calls.incrementAndGet() == 1) {
            throw IllegalStateException("The stock service is down")
        }
    }

    val validator = ValidatorFactory().make(
        mapOf("product" to "A-1"),
        mapOf("product" to listOf(Rules.onError(inStock, ErrorPolicy.rethrow().withMaxAttempts(3)))),
    )
    validator.fails() // false
    calls.get() // 2
    ```

The listener gets the path of the field and the exception. It is called once for each field whose
last attempt threw; the path is empty for an `after` rule. An attempt that was retried with success
is not reported, so a shaky service stays unseen until all attempts fail. The path may hold a key of
the input: treat it as input when you log it. Inside a map of `anyOf` the path starts at that map.

With `fail`, the field gets one failure under `on_error` with a fixed text. The listener is where the
real error goes, so log it there; the text shown to the user never holds it:

=== "Java"
    ```java
    import java.util.ArrayList;

    List<String> problems = new ArrayList<>();
    ValidationRule inStock = Rules.of("in_stock", (attribute, value, fail) -> {
        throw new IllegalStateException("The stock service is down");
    });

    Validator validator = new ValidatorFactory().make(
            Map.of("product", "A-1"),
            Map.of("product", List.of(Rules.onError(inStock, ErrorPolicy.fail(
                (attribute, e) -> problems.add(attribute + ": " + e.getMessage()))))));
    validator.errors().field("product").rules(); // [on_error]
    validator.errors().field("product").first().get().message(); // The product field could not be checked.
    problems; // [product: The stock service is down]
    ```
=== "Kotlin"
    ```kotlin
    val problems = mutableListOf<String>()
    val inStock = Rules.of("in_stock") { _, _, _ ->
        throw IllegalStateException("The stock service is down")
    }

    val validator = ValidatorFactory().make(
        mapOf("product" to "A-1"),
        mapOf(
        "product" to listOf(
            Rules.onError(inStock, ErrorPolicy.fail { attribute, e -> problems.add("$attribute: ${e.message}") }),
        ),
    ),
    )
    validator.errors().field("product").rules() // [on_error]
    validator.errors().field("product").first().get().message() // The product field could not be checked.
    problems // [product: The stock service is down]
    ```

- A retried check must be **safe to repeat**, and there is **no wait** between attempts. A check that
  needs a pause or a time limit does that itself.
- Put `onError` around the check that can throw, not around an `anyOf` that holds it: each attempt runs
  everything inside again, and attempts that stand inside each other multiply.
- Only the attempt that returns is recorded. Its failures are reported under the name of your rule.
- Every other `Exception` is handled, checked ones too.
- Some throws pass at once, with no retry and no listener: an `Error`; an interrupt, also when the
  check caught it, set the flag of the thread again and threw something else; every error of Diwan
  Validation; a usage error of another Diwan library; and a throw from reading the cast value of
  another field.
- A listener that throws ends the run.
- In an [`after`](validator.md#after) rule there is no field, so the message is
  "A check could not run."

## Where these rules may stand { #where }

| Written | Result |
|---|---|
| `forEach`, `onlyWhen` or `anyOf` given to `after` | refused with `VALIDATION_RULE_MISPLACED` |
| `onError(rule)` given to `after` | allowed when `rule` is |
| `onError(forEach(...))` or `onError(onlyWhen(...))` | `IllegalArgumentException`; put `onError` inside |
| `forEach` or `onlyWhen` directly in an `anyOf` list entry | `IllegalArgumentException`; put `anyOf` inside them, or use a map entry |
| `forEach` or `onlyWhen` holding `anyOf`, `onError` or each other | allowed |

Only the validator can run these four rules. A rule of yours that calls their `validate` gets
`UnsupportedOperationException`, so put them in the rule list directly; see
[what a rule must not do](rules.md#must-not).

Rules that nest without data, such as pickers that pick pickers, or list entries and `onError` inside
each other, may go 32 levels deep. More ends the run with
[`RULES_NESTED_TOO_DEEP`](../reference/error-codes.md).

Rules that nest themselves, as for a tree of comments or blocks, pick **one** map by the type field
in `forEach`. Do not give `anyOf` all the maps: every entry walks the whole subtree again, so the work
multiplies at each level.

=== "Java"
    ```java
    static ValidationRule block() {
        return Rules.forEach((value, fields) -> {
            Map<String, List<ValidationRule>> shape = new LinkedHashMap<>();
            if (value instanceof Map<?, ?> map && "group".equals(map.get("type"))) {
                shape.put("type", List.of(Rules.required()));
                shape.put("children", List.of(Rules.required(), Rules.list()));
                shape.put("children.*", List.of(block()));
            } else {
                shape.put("type", List.of(Rules.required(), Rules.oneOf("text")));
                shape.put("body", List.of(Rules.required(), Rules.string()));
            }
            return List.of(Rules.required(), Rules.anyOf(shape));
        });
    }

    Validator validator = new ValidatorFactory().make(
            Map.of("block", Map.of("type", "group", "children", List.of(Map.of("type", "text")))),
            Map.of("block", List.of(block())));
    validator.errors().field("block").rules(); // [any_of]: the child has no body
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.contracts.validation.ValidationRule

    fun block(): ValidationRule = Rules.forEach { value, _ ->
        val shape: Map<String, List<ValidationRule>> =
            if ((value as? Map<*, *>)?.get("type") == "group") {
                mapOf(
                    "type" to listOf(Rules.required()),
                    "children" to listOf(Rules.required(), Rules.list()),
                    "children.*" to listOf(block()),
                )
            } else {
                mapOf(
                    "type" to listOf(Rules.required(), Rules.oneOf("text")),
                    "body" to listOf(Rules.required(), Rules.string()),
                )
            }
        listOf(Rules.required(), Rules.anyOf(shape))
    }

    val validator = ValidatorFactory().make(
        mapOf("block" to mapOf("type" to "group", "children" to listOf(mapOf("type" to "text")))),
        mapOf("block" to listOf(block())),
    )
    validator.errors().field("block").rules() // [any_of]: the child has no body
    ```

When the input decides the depth, limit the depth of the data before you validate it. Data that nests
deeper than the maps of `anyOf` may follow ends the run: more than 32 levels of maps, or too many
fields checked again and again by maps that stand inside other maps (100,000, and 16 more for each
field checked the first time). Put the deciding key, such as `type`, first in each map, so a map that
does not fit fails before its other fields are checked. The error is
[`INPUT_NESTED_TOO_DEEP`](../reference/error-codes.md), an exception and not a validation failure.
