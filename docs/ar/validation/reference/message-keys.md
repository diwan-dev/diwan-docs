# مفاتيح الرسائل { #message-keys }

لكل فشل من قاعدة جاهزة مفتاح رسالة، يُقرأ بـ `ValidationError.messageKey()`، ومعاملاته تُقرأ بـ `parameters()`. يكتب تطبيقك النص بهما؛ راجع [اكتب نص رسائلك](../errors.md#own-text).
لا يتغير المفتاح ولا اسم المعامل ولا يختفيان ضمن الإصدار الرئيسي (major) الواحد. وقد تأتي مفاتيح ومعاملات جديدة في أي إصدار، فأبقِ `message()` دائمًا بديلًا لمفتاح ليس لديك نص له.

المفاتيح التي لا تبدأ ببادئتك الخاصة ملك لـ Diwan. ابدأ مفاتيحك باسم تطبيقك، مثل `shop.max_length`.

## القيم { #values }

- كل قيمة معامل نص. والقائمة نص واحد عناصره مفصولة بـ `" / "`، والقيمة الفارغة أو null داخلها نص فارغ.
- يمكنك تقسيم `others` و`keys` عند `" / "` ما دام لا يوجد اسم يحوي هذا النص. أما `values` فللعرض فقط.
- `other` هو الاسم كما كتبته، مع نجومه، مثل `items.*.type`.
- العدد له النص نفسه الذي في الجملة، وقد يكون بصيغة الأس، مثل `1E+30`، فاقرأه بـ `BigDecimal`.
- لا يحمل المعامل إلا ما تعرضه الجملة الإنجليزية. لذلك لا تعطي `in` و`not_in` و`contains` و`date_format` و`regex` و`array_keys` أي معامل.
- المفتاح الواحد يشمل اسمًا واحدًا وعدة أسماء. مثلًا `present_with` هو المفتاح سواء سمّيت حقلًا واحدًا أو ثلاثة.
- حد قاعدة التاريخ هو قيمة `java.time` كما تكتبها `toString()`. راجع [قواعد التاريخ](#date).

## قبل عرض المعاملات { #privacy }

تحمل المعاملات إعداداتك حرفيًا، مثل القيم المقارَنة في `required_if` وقائمة `doesnt_contain`. والقاعدة المبنية من الإدخال، داخل `forEach` مثلًا، تحمل ذلك الإدخال. افحص المعاملات قبل أن ترسلها إلى متصفح.

## قواعد النوع { #type }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `string` | `string()`: القيمة ليست نصًا. | لا شيء |
| `boolean` | `booleanValue()`: القيمة ليست `true` ولا `false` ولا صيغة مطابقة لإحداهما. | لا شيء |
| `array` | `array()`: القيمة ليست map ولا قائمة. | لا شيء |
| `list` | `list()`: القيمة ليست قائمة. | لا شيء |
| `date` | `date()`: القيمة ليست تاريخًا. | لا شيء |
| `date_format` | `dateFormat(...)`: الـ formatter لا يقرأ القيمة. | لا شيء |
| `integer.type` | `integer()`: القيمة ليست عددًا صحيحًا. | لا شيء |
| `integer.range` | `integer()`: العدد خارج المدى المدعوم. | لا شيء |
| `numeric.type` | `numeric()`: القيمة ليست عددًا. | لا شيء |
| `numeric.range` | `numeric()`: العدد خارج المدى المدعوم. | لا شيء |
| `array_keys.type` | `arrayKeys(...)`: القيمة ليست map. | لا شيء |
| `array_keys.unknown` | `arrayKeys(...)`: في الـ map مفتاح غير مسموح. | لا شيء |

## قواعد الوجود { #presence }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `present` | `present()`: الحقل مفقود. | لا شيء |
| `missing` | `missing()`: الحقل موجود. | لا شيء |
| `filled` | `filled()`: الحقل موجود وقيمته فارغة. | لا شيء |
| `required` | `required()`: الحقل مفقود أو فارغ. | لا شيء |
| `prohibited` | `prohibited()`: للحقل قيمة. | لا شيء |

## قواعد الوجود التي تقرأ قيمة { #presence-value }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `present_if` | `presentIf(...)`: يطابق `other` إحدى القيم والحقل مفقود. | `other`, `values` |
| `present_unless` | `presentUnless(...)`: لا يطابق `other` أيًا من القيم والحقل مفقود. | `other`, `values` |
| `missing_if` | `missingIf(...)`: يطابق `other` إحدى القيم والحقل موجود. | `other`, `values` |
| `missing_unless` | `missingUnless(...)`: لا يطابق `other` أيًا من القيم والحقل موجود. | `other`, `values` |
| `required_if` | `requiredIf(...)`: يطابق `other` إحدى القيم والحقل مفقود أو فارغ. | `other`, `values` |
| `required_unless` | `requiredUnless(...)`: لا يطابق `other` أيًا من القيم والحقل مفقود أو فارغ. | `other`, `values` |
| `prohibited_if` | `prohibitedIf(...)`: يطابق `other` إحدى القيم وللحقل قيمة. | `other`, `values` |
| `prohibited_unless` | `prohibitedUnless(...)`: لا يطابق `other` أيًا من القيم وللحقل قيمة. | `other`, `values` |

## قواعد الوجود التي تقرأ حقولًا أخرى { #presence-fields }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `present_with` | `presentWith(...)`: أحد الحقول المسماة موجود والحقل مفقود. | `others` |
| `present_with_all` | `presentWithAll(...)`: كل الحقول المسماة موجودة والحقل مفقود. | `others` |
| `missing_with` | `missingWith(...)`: أحد الحقول المسماة موجود والحقل موجود. | `others` |
| `missing_with_all` | `missingWithAll(...)`: كل الحقول المسماة موجودة والحقل موجود. | `others` |
| `required_with` | `requiredWith(...)`: لأحد الحقول المسماة قيمة والحقل مفقود أو فارغ. | `others` |
| `required_with_all` | `requiredWithAll(...)`: لكل الحقول المسماة قيمة والحقل مفقود أو فارغ. | `others` |
| `required_without` | `requiredWithout(...)`: أحد الحقول المسماة بلا قيمة والحقل مفقود أو فارغ. | `others` |
| `required_without_all` | `requiredWithoutAll(...)`: لا قيمة لأي حقل مسمى والحقل مفقود أو فارغ. | `others` |
| `prohibits` | `prohibits(...)`: للحقل قيمة ولأحد الحقول المسماة قيمة أيضًا. | `others` |

## قواعد الوجود على حقل مقبول أو مرفوض { #presence-accepted }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `required_if_accepted` | `requiredIfAccepted(other)`: ‏`other` مقبول والحقل مفقود أو فارغ. | `other` |
| `required_if_declined` | `requiredIfDeclined(other)`: ‏`other` مرفوض والحقل مفقود أو فارغ. | `other` |
| `prohibited_if_accepted` | `prohibitedIfAccepted(other)`: ‏`other` مقبول وللحقل قيمة. | `other` |
| `prohibited_if_declined` | `prohibitedIfDeclined(other)`: ‏`other` مرفوض وللحقل قيمة. | `other` |

## قواعد مفاتيح الـ map { #map-keys }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `required_array_keys` | `requiredArrayKeys(...)`: القيمة ليست map تحمل كل المفاتيح. | `keys` |
| `in_array_keys` | `inArrayKeys(...)`: القيمة ليست map تحمل مفتاحًا واحدًا على الأقل من المفاتيح. | `keys` |

## قواعد المقارنة { #comparison }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `accepted` | `accepted()`: القيمة ليست مقبولة. | لا شيء |
| `declined` | `declined()`: القيمة ليست مرفوضة. | لا شيء |
| `confirmed` | `confirmed()`: حقل التأكيد مفقود أو قيمته مختلفة. | لا شيء |
| `accepted_if` | `acceptedIf(...)`: يطابق `other` إحدى القيم والقيمة ليست مقبولة. | `other`, `values` |
| `declined_if` | `declinedIf(...)`: يطابق `other` إحدى القيم والقيمة ليست مرفوضة. | `other`, `values` |
| `same` | `same(other)`: ‏`other` مفقود أو قيمته مختلفة. | `other` |
| `different` | `different(...)`: لأحد الحقول المسماة القيمة نفسها. | `others` |

## قواعد الحجم { #size }

الحجم هو العدد نفسه، أو عدد محارف النص، أو عدد عناصر القائمة أو الـ map.

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `size.number` | `size(...)`: العدد لا يساوي `size`. | `size` |
| `size.text` | `size(...)`: طول النص لا يساوي `size`. | `size` |
| `size.items` | `size(...)`: عدد عناصر القائمة أو الـ map لا يساوي `size`. | `size` |
| `size.unsized` | `size(...)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `min.number` | `min(...)`: العدد أقل من `min`. | `min` |
| `min.text` | `min(...)`: طول النص أقل من `min`. | `min` |
| `min.items` | `min(...)`: عدد عناصر القائمة أو الـ map أقل من `min`. | `min` |
| `min.unsized` | `min(...)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `max.number` | `max(...)`: العدد أكبر من `max`. | `max` |
| `max.text` | `max(...)`: طول النص أكبر من `max`. | `max` |
| `max.items` | `max(...)`: عدد عناصر القائمة أو الـ map أكبر من `max`. | `max` |
| `max.unsized` | `max(...)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `between.number` | `between(...)`: العدد ليس من `min` إلى `max`. | `min`, `max` |
| `between.text` | `between(...)`: طول النص ليس من `min` إلى `max`. | `min`, `max` |
| `between.items` | `between(...)`: عدد عناصر القائمة أو الـ map ليس من `min` إلى `max`. | `min`, `max` |
| `between.unsized` | `between(...)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |

## المقارنة بحد أو بحقل { #bounds }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `gt.number` | `gt(bound)`: العدد ليس أكبر من الحد. | `value` |
| `gt.text` | `gt(bound)`: طول النص ليس أكبر من الحد. | `value` |
| `gt.items` | `gt(bound)`: عدد عناصر القائمة أو الـ map ليس أكبر من الحد. | `value` |
| `gt.field` | `gt(other)`: الحجم ليس أكبر من حجم `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `gt.unsized` | `gt(bound)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `gte.number` | `gte(bound)`: العدد ليس أكبر من أو يساوي الحد. | `value` |
| `gte.text` | `gte(bound)`: طول النص ليس أكبر من أو يساوي الحد. | `value` |
| `gte.items` | `gte(bound)`: عدد عناصر القائمة أو الـ map ليس أكبر من أو يساوي الحد. | `value` |
| `gte.field` | `gte(other)`: الحجم ليس أكبر من أو يساوي حجم `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `gte.unsized` | `gte(bound)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `lt.number` | `lt(bound)`: العدد ليس أقل من الحد. | `value` |
| `lt.text` | `lt(bound)`: طول النص ليس أقل من الحد. | `value` |
| `lt.items` | `lt(bound)`: عدد عناصر القائمة أو الـ map ليس أقل من الحد. | `value` |
| `lt.field` | `lt(other)`: الحجم ليس أقل من حجم `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `lt.unsized` | `lt(bound)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |
| `lte.number` | `lte(bound)`: العدد ليس أقل من أو يساوي الحد. | `value` |
| `lte.text` | `lte(bound)`: طول النص ليس أقل من أو يساوي الحد. | `value` |
| `lte.items` | `lte(bound)`: عدد عناصر القائمة أو الـ map ليس أقل من أو يساوي الحد. | `value` |
| `lte.field` | `lte(other)`: الحجم ليس أقل من أو يساوي حجم `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `lte.unsized` | `lte(bound)`: ليس للقيمة حجم، أو هي عدد أكبر من أن يُقاس أو غير منتهٍ. | لا شيء |

## قواعد الأرقام والأعداد { #digits }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `digits` | `digits(n)`: القيمة ليست بهذا العدد من الأرقام بالضبط. | `digits` |
| `digits_between` | `digitsBetween(...)`: القيمة ليست أرقامًا بطول داخل المدى. | `min`, `max` |
| `max_digits` | `maxDigits(n)`: القيمة ليست أرقامًا، أو أرقامها أكثر. | `max` |
| `min_digits` | `minDigits(n)`: القيمة ليست أرقامًا، أو أرقامها أقل. | `min` |
| `decimal` | `decimal(...)`: للقيمة عدد آخر من الخانات العشرية. ومع `decimal(n)` يتساوى `min` و`max`. | `min`, `max` |
| `multiple_of` | `multipleOf(n)`: القيمة ليست من مضاعفات `value`. | `value` |

## قواعد المجموعات { #set }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `in` | `oneOf(...)`: القيمة ليست أيًا من القيم المعطاة. | لا شيء |
| `not_in` | `notIn(...)`: القيمة أو أحد عناصرها من القيم المعطاة. | لا شيء |
| `contains` | `contains(...)`: القائمة أو الـ map لا تحمل كل القيم، أو القيمة ليست قائمة ولا map. | لا شيء |
| `distinct` | `distinct()`: لعنصر آخر القيمة نفسها. | لا شيء |
| `in_array` | `inArray(other)`: القيمة ليست في القائمة أو الـ map `other`. | `other` |
| `doesnt_contain` | `doesntContain(...)`: القائمة أو الـ map تحمل إحدى القيم، أو القيمة ليست قائمة ولا map. | `values` |

## قواعد النص { #text }

وتفشل كل قاعدة أيضًا مع قيمة لا تستطيع قراءتها نصًا؛ راجع [قواعد النص](../guides/text-rules.md).

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `alpha` | `alpha()`: القيمة ليست أحرفًا فقط. | لا شيء |
| `alpha_dash` | `alphaDash()`: في القيمة غير الأحرف والأرقام و`-` و`_`. | لا شيء |
| `alpha_num` | `alphaNum()`: في القيمة غير الأحرف والأرقام. | لا شيء |
| `ascii` | `ascii()`: في القيمة محرف ليس من ASCII العادي. | لا شيء |
| `lowercase` | `lowercase()`: القيمة ليست بأحرف صغيرة. | لا شيء |
| `uppercase` | `uppercase()`: القيمة ليست بأحرف كبيرة. | لا شيء |
| `hex_color` | `hexColor()`: القيمة ليست لونًا ست عشريًا. | لا شيء |
| `base64` | `base64()`: القيمة ليست Base64. | لا شيء |
| `regex` | `regex(pattern)`: النمط لا يطابق القيمة كاملة. | لا شيء |
| `not_regex` | `notRegex(pattern)`: النمط يجد تطابقًا في القيمة. | لا شيء |
| `starts_with` | `startsWith(...)`: النص لا يبدأ بأي من القيم. | `values` |
| `doesnt_start_with` | `doesntStartWith(...)`: النص يبدأ بإحدى القيم. | `values` |
| `ends_with` | `endsWith(...)`: النص لا ينتهي بأي من القيم. | `values` |
| `doesnt_end_with` | `doesntEndWith(...)`: النص ينتهي بإحدى القيم. | `values` |

## قواعد التاريخ { #date }

الجزء الأخير من المفتاح يسمّي نوع الحد، والمعامل يحمل الاسم نفسه. فـ `before(LocalTime.of(10, 0))` يعطي المفتاح `before.time` ومعه `time` = `10:00`. وعند المقارنة بحقل آخر ينتهي المفتاح بـ `field` ويكون المعامل `other`.

| النوع | الحد الذي أعطيته | مثال على المعامل |
|---|---|---|
| `date` | `LocalDate` | `2026-01-31` |
| `date_time` | `LocalDateTime` أو `Instant` أو `OffsetDateTime` أو `ZonedDateTime` | `2026-01-31T10:00`، ومع منطقة أو إزاحة ينتهي أيضًا بـ `Z` أو `+03:00` أو `+03:00[Asia/Riyadh]` |
| `time` | `LocalTime` | `10:00` |
| `month` | `YearMonth` | `2026-01` |
| `year` | `Year` | `2026` |

يكتب `Instant` ثوانيه دائمًا. أما الأنواع الأخرى فلا تكتبها إلا إذا لم تكن صفرًا.

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `before.date`, `before.date_time`, `before.time`, `before.month`, `before.year` | `before(bound)`: القيمة ليست قبل الحد الذي أعطيته. | النوع |
| `before.field` | `before(other)`: القيمة ليست قبل قيمة `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `before_or_equal.date`, `before_or_equal.date_time`, `before_or_equal.time`, `before_or_equal.month`, `before_or_equal.year` | `beforeOrEqual(bound)`: القيمة ليست قبل أو يساوي الحد الذي أعطيته. | النوع |
| `before_or_equal.field` | `beforeOrEqual(other)`: القيمة ليست قبل أو يساوي قيمة `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `after.date`, `after.date_time`, `after.time`, `after.month`, `after.year` | `after(bound)`: القيمة ليست بعد الحد الذي أعطيته. | النوع |
| `after.field` | `after(other)`: القيمة ليست بعد قيمة `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `after_or_equal.date`, `after_or_equal.date_time`, `after_or_equal.time`, `after_or_equal.month`, `after_or_equal.year` | `afterOrEqual(bound)`: القيمة ليست بعد أو يساوي الحد الذي أعطيته. | النوع |
| `after_or_equal.field` | `afterOrEqual(other)`: القيمة ليست بعد أو يساوي قيمة `other`، أو لا يمكن مقارنة الاثنين. | `other` |
| `date_equals.date`, `date_equals.date_time`, `date_equals.time`, `date_equals.month`, `date_equals.year` | `dateEquals(bound)`: القيمة لا تساوي الحد الذي أعطيته. | النوع |
| `date_equals.field` | `dateEquals(other)`: القيمة لا تساوي قيمة `other`، أو لا يمكن مقارنة الاثنين. | `other` |

## قواعد الصيغ { #format }

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `uuid` | `uuid()`: القيمة ليست UUID. | لا شيء |
| `ulid` | `ulid()`: القيمة ليست ULID. | لا شيء |
| `ip` | `ip()`: القيمة ليست عنوان IP. | لا شيء |
| `ipv4` | `ipv4()`: القيمة ليست عنوان IPv4. | لا شيء |
| `ipv6` | `ipv6()`: القيمة ليست عنوان IPv6. | لا شيء |
| `mac_address` | `macAddress()`: القيمة ليست عنوان MAC. | لا شيء |
| `json` | `json()`: القيمة ليست نص JSON. | لا شيء |
| `timezone` | `timezone()`: القيمة ليست اسم منطقة زمنية. | لا شيء |
| `url` | `url()`: القيمة ليست URL بـ scheme مسموح. | لا شيء |
| `active_url` | `activeUrl(check)`: القيمة ليست URL يقبل فحصك الـ host فيه. | لا شيء |
| `email` | `email()`: القيمة ليست عنوان بريد إلكتروني. | لا شيء |

## القواعد التي تحمل قواعد { #holding }

الفشل الذي تبلّغ عنه القاعدة الداخلية في `onError` بنفسها يحتفظ بمفتاح تلك القاعدة.

| المفتاح | متى يُبلَّغ | المعاملات |
|---|---|---|
| `any_of` | `anyOf(...)`: لا ينجح أي خيار (entry). | لا شيء |
| `on_error` | `onError(...)` مع `ErrorPolicy.fail`: تعذر تشغيل الفحص. وفي قاعدة `after` تكون `field()` فارغة. | لا شيء |
