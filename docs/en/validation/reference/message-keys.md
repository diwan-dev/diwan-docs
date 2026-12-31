# Message keys

Every failure of a built-in rule has a message key, read with `ValidationError.messageKey()`, and
parameters, read with `parameters()`. Your application writes the text from them; see
[Write your own message text](../errors.md#own-text).

A key and a parameter name do not change or disappear within a major version. New keys and new
parameters can come in any version, so always keep `message()` as the fallback for a key you have no
text for.

Keys without your own prefix belong to Diwan. Start your own keys with the name of your application,
as in `shop.max_length`.

## Values { #values }

- Every parameter value is a text. A list is one text with its items joined by `" / "`, and an empty
  or null item is an empty text.
- You may split `others` and `keys` at `" / "` as long as no name holds that text. `values` is for
  display only.
- `other` is the name as you wrote it, stars included, such as `items.*.type`.
- A number has the same text as in the sentence. It can be in exponent form, such as `1E+30`, so read
  it with `BigDecimal`.
- A parameter holds only what the English sentence shows. So `in`, `not_in`, `contains`,
  `date_format`, `regex` and `array_keys` give none.
- One key covers one name and several names: `present_with` is the key whether you name one field or
  three.
- A bound of a date rule is the `java.time` value as its `toString()` writes it. See [Date rules](#date).

## Before you show parameters { #privacy }

Parameters hold your settings word for word, such as the compared values of `required_if` and the
list of `doesnt_contain`. A rule built from input, for example inside `forEach`, carries that input.
Check the parameters before you send them to a browser.

## Type rules { #type }

| Key | Reported when | Parameters |
|---|---|---|
| `string` | `string()`: the value is not a text. | none |
| `boolean` | `booleanValue()`: the value is not `true`, `false` or an exact form of one. | none |
| `array` | `array()`: the value is neither a map nor a list. | none |
| `list` | `list()`: the value is not a list. | none |
| `date` | `date()`: the value is not a date. | none |
| `date_format` | `dateFormat(...)`: the formatter does not read the value. | none |
| `integer.type` | `integer()`: the value is not a whole number. | none |
| `integer.range` | `integer()`: the number is outside the supported range. | none |
| `numeric.type` | `numeric()`: the value is not a number. | none |
| `numeric.range` | `numeric()`: the number is outside the supported range. | none |
| `array_keys.type` | `arrayKeys(...)`: the value is not a map. | none |
| `array_keys.unknown` | `arrayKeys(...)`: the map has a key that is not allowed. | none |

## Presence rules { #presence }

| Key | Reported when | Parameters |
|---|---|---|
| `present` | `present()`: the field is missing. | none |
| `missing` | `missing()`: the field is there. | none |
| `filled` | `filled()`: the field is there with an empty value. | none |
| `required` | `required()`: the field is missing or empty. | none |
| `prohibited` | `prohibited()`: the field has a value. | none |

## Presence rules that read a value { #presence-value }

| Key | Reported when | Parameters |
|---|---|---|
| `present_if` | `presentIf(...)`: `other` matches one of the values and the field is missing. | `other`, `values` |
| `present_unless` | `presentUnless(...)`: `other` matches none of the values and the field is missing. | `other`, `values` |
| `missing_if` | `missingIf(...)`: `other` matches one of the values and the field is there. | `other`, `values` |
| `missing_unless` | `missingUnless(...)`: `other` matches none of the values and the field is there. | `other`, `values` |
| `required_if` | `requiredIf(...)`: `other` matches one of the values and the field is missing or empty. | `other`, `values` |
| `required_unless` | `requiredUnless(...)`: `other` matches none of the values and the field is missing or empty. | `other`, `values` |
| `prohibited_if` | `prohibitedIf(...)`: `other` matches one of the values and the field has a value. | `other`, `values` |
| `prohibited_unless` | `prohibitedUnless(...)`: `other` matches none of the values and the field has a value. | `other`, `values` |

## Presence rules that read other fields { #presence-fields }

| Key | Reported when | Parameters |
|---|---|---|
| `present_with` | `presentWith(...)`: a named field is present and the field is missing. | `others` |
| `present_with_all` | `presentWithAll(...)`: every named field is present and the field is missing. | `others` |
| `missing_with` | `missingWith(...)`: a named field is present and the field is there. | `others` |
| `missing_with_all` | `missingWithAll(...)`: every named field is present and the field is there. | `others` |
| `required_with` | `requiredWith(...)`: a named field has a value and the field is missing or empty. | `others` |
| `required_with_all` | `requiredWithAll(...)`: every named field has a value and the field is missing or empty. | `others` |
| `required_without` | `requiredWithout(...)`: a named field has no value and the field is missing or empty. | `others` |
| `required_without_all` | `requiredWithoutAll(...)`: no named field has a value and the field is missing or empty. | `others` |
| `prohibits` | `prohibits(...)`: the field has a value and a named field has one too. | `others` |

## Presence rules on an accepted or declined field { #presence-accepted }

| Key | Reported when | Parameters |
|---|---|---|
| `required_if_accepted` | `requiredIfAccepted(other)`: `other` is accepted and the field is missing or empty. | `other` |
| `required_if_declined` | `requiredIfDeclined(other)`: `other` is declined and the field is missing or empty. | `other` |
| `prohibited_if_accepted` | `prohibitedIfAccepted(other)`: `other` is accepted and the field has a value. | `other` |
| `prohibited_if_declined` | `prohibitedIfDeclined(other)`: `other` is declined and the field has a value. | `other` |

## Map key rules { #map-keys }

| Key | Reported when | Parameters |
|---|---|---|
| `required_array_keys` | `requiredArrayKeys(...)`: the value is not a map that holds every key. | `keys` |
| `in_array_keys` | `inArrayKeys(...)`: the value is not a map that holds at least one of the keys. | `keys` |

## Comparison rules { #comparison }

| Key | Reported when | Parameters |
|---|---|---|
| `accepted` | `accepted()`: the value is not accepted. | none |
| `declined` | `declined()`: the value is not declined. | none |
| `confirmed` | `confirmed()`: the confirmation field is missing or has another value. | none |
| `accepted_if` | `acceptedIf(...)`: `other` matches one of the values and the value is not accepted. | `other`, `values` |
| `declined_if` | `declinedIf(...)`: `other` matches one of the values and the value is not declined. | `other`, `values` |
| `same` | `same(other)`: `other` is missing or has another value. | `other` |
| `different` | `different(...)`: a named field has the same value. | `others` |

## Size rules { #size }

The size is the number itself, the number of characters of a text, or the number of entries of a list or map.

| Key | Reported when | Parameters |
|---|---|---|
| `size.number` | `size(...)`: a number is not exactly `size`. | `size` |
| `size.text` | `size(...)`: the length of a text is not exactly `size`. | `size` |
| `size.items` | `size(...)`: the number of entries of a list or map is not exactly `size`. | `size` |
| `size.unsized` | `size(...)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `min.number` | `min(...)`: a number is less than `min`. | `min` |
| `min.text` | `min(...)`: the length of a text is less than `min`. | `min` |
| `min.items` | `min(...)`: the number of entries of a list or map is less than `min`. | `min` |
| `min.unsized` | `min(...)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `max.number` | `max(...)`: a number is greater than `max`. | `max` |
| `max.text` | `max(...)`: the length of a text is greater than `max`. | `max` |
| `max.items` | `max(...)`: the number of entries of a list or map is greater than `max`. | `max` |
| `max.unsized` | `max(...)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `between.number` | `between(...)`: a number is not from `min` to `max`. | `min`, `max` |
| `between.text` | `between(...)`: the length of a text is not from `min` to `max`. | `min`, `max` |
| `between.items` | `between(...)`: the number of entries of a list or map is not from `min` to `max`. | `min`, `max` |
| `between.unsized` | `between(...)`: the value has no size, or is a number that is too large to measure or not finite. | none |

## Comparisons with a bound or a field { #bounds }

| Key | Reported when | Parameters |
|---|---|---|
| `gt.number` | `gt(bound)`: a number is not greater than the bound. | `value` |
| `gt.text` | `gt(bound)`: the length of a text is not greater than the bound. | `value` |
| `gt.items` | `gt(bound)`: the number of entries of a list or map is not greater than the bound. | `value` |
| `gt.field` | `gt(other)`: the size is not greater than the size of `other`, or the two cannot be compared. | `other` |
| `gt.unsized` | `gt(bound)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `gte.number` | `gte(bound)`: a number is not greater than or equal to the bound. | `value` |
| `gte.text` | `gte(bound)`: the length of a text is not greater than or equal to the bound. | `value` |
| `gte.items` | `gte(bound)`: the number of entries of a list or map is not greater than or equal to the bound. | `value` |
| `gte.field` | `gte(other)`: the size is not greater than or equal to the size of `other`, or the two cannot be compared. | `other` |
| `gte.unsized` | `gte(bound)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `lt.number` | `lt(bound)`: a number is not less than the bound. | `value` |
| `lt.text` | `lt(bound)`: the length of a text is not less than the bound. | `value` |
| `lt.items` | `lt(bound)`: the number of entries of a list or map is not less than the bound. | `value` |
| `lt.field` | `lt(other)`: the size is not less than the size of `other`, or the two cannot be compared. | `other` |
| `lt.unsized` | `lt(bound)`: the value has no size, or is a number that is too large to measure or not finite. | none |
| `lte.number` | `lte(bound)`: a number is not less than or equal to the bound. | `value` |
| `lte.text` | `lte(bound)`: the length of a text is not less than or equal to the bound. | `value` |
| `lte.items` | `lte(bound)`: the number of entries of a list or map is not less than or equal to the bound. | `value` |
| `lte.field` | `lte(other)`: the size is not less than or equal to the size of `other`, or the two cannot be compared. | `other` |
| `lte.unsized` | `lte(bound)`: the value has no size, or is a number that is too large to measure or not finite. | none |

## Digit and number rules { #digits }

| Key | Reported when | Parameters |
|---|---|---|
| `digits` | `digits(n)`: the value is not exactly that many digits. | `digits` |
| `digits_between` | `digitsBetween(...)`: the value is not digits of a length in the range. | `min`, `max` |
| `max_digits` | `maxDigits(n)`: the value is not digits, or has more of them. | `max` |
| `min_digits` | `minDigits(n)`: the value is not digits, or has fewer of them. | `min` |
| `decimal` | `decimal(...)`: the value has another number of decimal places. With `decimal(n)`, `min` and `max` are equal. | `min`, `max` |
| `multiple_of` | `multipleOf(n)`: the value is not a multiple of `value`. | `value` |

## Set rules { #set }

| Key | Reported when | Parameters |
|---|---|---|
| `in` | `oneOf(...)`: the value is none of the given ones. | none |
| `not_in` | `notIn(...)`: the value, or an item of it, is one of the given ones. | none |
| `contains` | `contains(...)`: the list or map does not hold every value, or the value is not a list or map. | none |
| `distinct` | `distinct()`: another item has the same value. | none |
| `in_array` | `inArray(other)`: the value is not in the list or map `other`. | `other` |
| `doesnt_contain` | `doesntContain(...)`: the list or map holds one of the values, or the value is not a list or map. | `values` |

## Text rules { #text }

Each rule also fails for a value it cannot read as a text; see [Text rules](../guides/text-rules.md).

| Key | Reported when | Parameters |
|---|---|---|
| `alpha` | `alpha()`: the value is not only letters. | none |
| `alpha_dash` | `alphaDash()`: the value holds more than letters, numbers, `-` and `_`. | none |
| `alpha_num` | `alphaNum()`: the value holds more than letters and numbers. | none |
| `ascii` | `ascii()`: the value holds another character than plain ASCII. | none |
| `lowercase` | `lowercase()`: the value is not lowercase. | none |
| `uppercase` | `uppercase()`: the value is not uppercase. | none |
| `hex_color` | `hexColor()`: the value is not a hexadecimal color. | none |
| `base64` | `base64()`: the value is not Base64. | none |
| `regex` | `regex(pattern)`: the pattern does not match the whole value. | none |
| `not_regex` | `notRegex(pattern)`: the pattern finds a match in the value. | none |
| `starts_with` | `startsWith(...)`: the text starts with none of the values. | `values` |
| `doesnt_start_with` | `doesntStartWith(...)`: the text starts with one of the values. | `values` |
| `ends_with` | `endsWith(...)`: the text ends with none of the values. | `values` |
| `doesnt_end_with` | `doesntEndWith(...)`: the text ends with one of the values. | `values` |

## Date rules { #date }

The last part of the key names the kind of the bound, and the parameter has the same name. So
`before(LocalTime.of(10, 0))` gives the key `before.time` with `time` = `10:00`. Against another
field the key ends with `field`, and the parameter is `other`.

| Kind | The bound you gave | Parameter, for example |
|---|---|---|
| `date` | `LocalDate` | `2026-01-31` |
| `date_time` | `LocalDateTime`, `Instant`, `OffsetDateTime` or `ZonedDateTime` | `2026-01-31T10:00`; with a zone or offset also `Z`, `+03:00` or `+03:00[Asia/Riyadh]` at the end |
| `time` | `LocalTime` | `10:00` |
| `month` | `YearMonth` | `2026-01` |
| `year` | `Year` | `2026` |

An `Instant` always writes its seconds. The other types write them only when they are not zero.

| Key | Reported when | Parameters |
|---|---|---|
| `before.date`, `before.date_time`, `before.time`, `before.month`, `before.year` | `before(bound)`: the value is not before the bound you gave. | the kind |
| `before.field` | `before(other)`: the value is not before the one of `other`, or the two cannot be compared. | `other` |
| `before_or_equal.date`, `before_or_equal.date_time`, `before_or_equal.time`, `before_or_equal.month`, `before_or_equal.year` | `beforeOrEqual(bound)`: the value is not before or equal to the bound you gave. | the kind |
| `before_or_equal.field` | `beforeOrEqual(other)`: the value is not before or equal to the one of `other`, or the two cannot be compared. | `other` |
| `after.date`, `after.date_time`, `after.time`, `after.month`, `after.year` | `after(bound)`: the value is not after the bound you gave. | the kind |
| `after.field` | `after(other)`: the value is not after the one of `other`, or the two cannot be compared. | `other` |
| `after_or_equal.date`, `after_or_equal.date_time`, `after_or_equal.time`, `after_or_equal.month`, `after_or_equal.year` | `afterOrEqual(bound)`: the value is not after or equal to the bound you gave. | the kind |
| `after_or_equal.field` | `afterOrEqual(other)`: the value is not after or equal to the one of `other`, or the two cannot be compared. | `other` |
| `date_equals.date`, `date_equals.date_time`, `date_equals.time`, `date_equals.month`, `date_equals.year` | `dateEquals(bound)`: the value is not equal to the bound you gave. | the kind |
| `date_equals.field` | `dateEquals(other)`: the value is not equal to the one of `other`, or the two cannot be compared. | `other` |

## Format rules { #format }

| Key | Reported when | Parameters |
|---|---|---|
| `uuid` | `uuid()`: the value is not a UUID. | none |
| `ulid` | `ulid()`: the value is not a ULID. | none |
| `ip` | `ip()`: the value is not an IP address. | none |
| `ipv4` | `ipv4()`: the value is not an IPv4 address. | none |
| `ipv6` | `ipv6()`: the value is not an IPv6 address. | none |
| `mac_address` | `macAddress()`: the value is not a MAC address. | none |
| `json` | `json()`: the value is not a JSON text. | none |
| `timezone` | `timezone()`: the value is not a time zone name. | none |
| `url` | `url()`: the value is not a URL of an allowed scheme. | none |
| `active_url` | `activeUrl(check)`: the value is not a URL whose host your check accepts. | none |
| `email` | `email()`: the value is not an email address. | none |

## Rules that hold rules { #holding }

A failure that the inner rule of `onError` reports itself keeps the key of that rule.

| Key | Reported when | Parameters |
|---|---|---|
| `any_of` | `anyOf(...)`: no entry passes. | none |
| `on_error` | `onError(...)` with `ErrorPolicy.fail`: the check could not run. In an `after` rule, `field()` is empty. | none |
