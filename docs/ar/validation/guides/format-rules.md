# قواعد الصيغ { #format-rules }

تفحص هذه القواعد شكل عنوان بريد إلكتروني أو معرّف أو عنوان شبكة أو URL أو نص JSON أو اسم منطقة زمنية. والقيمة التي تنجح سليمة الصيغة؛ ولا يدل هذا على أن العنوان أو المضيف (host) أو صندوق البريد موجود.

كلها تقبل النص فقط: يفشل النص الفارغ، ويفشل أي كائن آخر، مثل `java.util.UUID` أو `java.net.URI` أو عدد. ويُفحص النص كما أُعطي، دون قص مسافة أو نهاية سطر، ويبقى نصًا. وتفشل `null` ما لم يكن للحقل [`nullable()`](rules.md#allows-null)، ولا يُفحص الحقل المفقود. والصيغ وجداول الحروف وقائمتا المخططات (schemes) والمناطق الزمنية جزء من المكتبة، فيحصل النص نفسه على الجواب نفسه على كل منصة؛ ولا يختلف إلا الفحص الذي تعطيه لـ `activeUrl`.

تبدأ كل رسالة بـ `The <attribute> field `.

| القاعدة | تنجح مع | `ruleName()` | الرسالة |
|---|---|---|---|
| `email()` | عنوان بريد إلكتروني | `email` | must be a valid email address. |
| `uuid()` | UUID | `uuid` | must be a valid UUID. |
| `ulid()` | ULID | `ulid` | must be a valid ULID. |
| `ip()` | عنوان IPv4 أو IPv6 | `ip` | must be a valid IP address. |
| `ipv4()` | عنوان IPv4 | `ipv4` | must be a valid IPv4 address. |
| `ipv6()` | عنوان IPv6 | `ipv6` | must be a valid IPv6 address. |
| `macAddress()` | عنوان MAC | `mac_address` | must be a valid MAC address. |
| `url()` | URL بمخطط معروف | `url` | must be a valid URL. |
| `url(a, b)` | URL بأحد المخططات المعطاة | `url` | must be a valid URL. |
| `activeUrl(check)` | URL يقبل فحصك مضيفه | `active_url` | must be a valid URL. |
| `json()` | نص JSON سليم الصيغة | `json` | must be a valid JSON string. |
| `timezone()` | اسم منطقة زمنية | `timezone` | must be a valid timezone. |

## email { #email }

تقبل `email()` عنوانًا لا يتجاوز 254 بايت بترميز UTF-8، مع حروف أي كتابة في الطرفين. والوضع الافتراضي واسع. فإلى جانب العناوين المعتادة يمرّر:

- نطاقًا من مقطع واحد، مثل `user@localhost`؛
- جزءًا محليًا بين علامتي اقتباس، مثل `"john doe"@example.com`؛
- عنوان IP بين قوسين معقوفين يكون هو النطاق كله، مثل `user@[192.0.2.1]` أو `user@[IPv6:2001:db8::1]`؛
- تعليقًا بين قوسين هلاليين لا يحوي `@` ولا يقع في نهاية النطاق، مثل `john(home)@example.com`؛
- مسافة أو tab لا تسبقها شرطة مائلة عكسية، مثل مسافة قبل `@`؛
- شرطة مائلة عكسية قبل علامة أو مسافة خارج علامتي الاقتباس، مثل `a\+b@example.com`؛
- مقطع نطاق بعد الأول يبدأ بشرطة، مثل `user@sub.-example.com`؛
- جزءًا محليًا أطول من 64 بايت.

ويفشل النص الذي بين قوسين معقوفين إن لم يكن عنوان IP. وبعد حذف التعليقات يجب أن يبقى الباقي عنوانًا صحيحًا، فيفشل `a@(x)@example.com`.

وترفض `withStrict()` كل ذلك. **استعمل `email().withStrict()` حين تريد العناوين المعتادة فقط.** ويفشل الإيموجي وسائر الرموز خارج ASCII في الوضعين. ولا تقوم القاعدة بأي استعلام ولا ترسل شيئًا.

وقد يحوي العنوان الناجح مسافات Unicode وعلامات تشبه `@` أو النقطة. فلا تقسمه يدويًا ولا تعرضه نصًا موثوقًا.

**تحذير:** قد يظل العنوان المقبول في الوضع الافتراضي يحوي علامات مثل `<` و`>` و`,` داخل علامتي اقتباس أو داخل تعليق. استعمل `email().withStrict()` حين يذهب العنوان إلى ترويسة بريد أو إلى صفحة، واعمل له escape هناك مع ذلك.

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

## uuid و ulid { #identifiers }

الـ UUID هو 32 رقمًا ست عشريًا في مجموعات من 8 و4 و4 و4 و12 بينها شرطات، بحروف كبيرة أو صغيرة. ويمر كل إصدار، ومنه الذي كله أصفار والذي كله `f`. وتفشل الأقواس `{}` والبادئة `urn:uuid:` والأرقام بلا شرطات. والـ ULID هو 26 رقمًا وحرفًا دون I وL وO وU، بحروف كبيرة أو صغيرة، ويبدأ بين `0` و`7`.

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

## ip و ipv4 و ipv6 و macAddress { #addresses }

تقبل `ipv4()` أربعة أعداد من 0 إلى 255 دون صفر في أولها. وتقبل `ipv6()` عنوانًا كاملًا أو فيه `::` واحدة، وقد ينتهي بعنوان IPv4. وتفشل الأقواس المعقوفة، والمنطقة (zone) مثل `%eth0`، وطول البادئة (prefix). وتمرّر `ip()` أيًا منهما. وتمر العناوين الخاصة وعناوين loopback والمحجوزة.

وتقبل `macAddress()` الصيغ `00:1a:2b:3c:4d:5e` أو `00-1a-2b-3c-4d-5e` أو `001a.2b3c.4d5e`، بحروف كبيرة أو صغيرة. وتفشل الفواصل المختلطة والأرقام بلا فواصل.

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

الـ URL هو مخطط ثم `://` ثم مضيف، ثم اختياريًا منفذ من 0 إلى 65535 ومسار واستعلام (query) وجزء (fragment). ويمر اسم مستخدم وكلمة سر قبل المضيف، وكذلك مضيف من مقطع واحد مثل `localhost`، وعنوان IPv4، وعنوان IPv6 بين قوسين معقوفين. ويجوز للمضيف الذي فيه نقطة أن يحوي حروف أي كتابة، أما الذي لا نقطة فيه فحروف ASCII فقط، ولا يحوي أي منهما رموزًا. وتفشل المسافة، و`%` التي لا يليها رقمان ست عشريان، في أي موضع.

تعرف `url()` 312 مخططًا، وتقارنها دون مراعاة حالة الأحرف. وليس `javascript` منها، لكن `data` و`file` منها. **لرابط ويب استعمل `url("http", "https")`.** والمخططات التي تعطيها تحلّ محل المعروفة ولا يلزم أن تكون منها.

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

يُعطى المخطط دون `://`. والمخطط الفارغ، أو الذي ليس حرف ASCII تليه حروف ASCII وأرقام و`+` و`-` و`.`، يرمي `IllegalArgumentException`.

قد يحوي الـ URL الناجح نهاية سطر مرمّزة، مثل `%0d%0a`. فلا تضع URL بعد فك ترميزه في ترويسة (header) أو سطر سجل كما هو.

## activeUrl { #active-url }

تطلب `activeUrl(check)` أولًا URL تمرّره `url()`. ثم يأخذ فحصك، وهو `Predicate<String>`، المضيف كما كُتب، دون اسم المستخدم وكلمة السر والمنفذ والنقطة الأخيرة. ولا تقوم القاعدة بأي استعلام من عندها، ففحصك هو الذي يقرر معنى "نشط". وأضف `url("http", "https")` بجانبها لتحصر المخطط.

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

لا يُوحَّد شكل المضيف: يعطي `https://LOCALHOST./` المضيف `LOCALHOST`، وتبقى الحروف خارج ASCII، ومنها التي تشبه غيرها. فاجعله على شكل واحد قبل أن تقارنه بقائمة.

هذه المضيفات تفشل دون استدعاء الفحص:

- عنوان IP؛
- مضيف ينتهي بعدد، مثل `127.1` أو `2130706433`، لأن البرامج تقرؤه عنوانًا؛
- مضيف أطول من 253 حرفًا.

يعمل الفحص في الخيط الذي يتحقق ويشغله حتى يعود. فأعطه مهلة خاصة، ولا تتحقق على Android بفحص شبكي على الخيط الرئيسي. وأي `Exception` من الفحص تُفشل القاعدة، ولا تظهر في الرسالة ولا في سبب (cause)؛ أما `Error` فتصل إلى المستدعي. فالاستعلام الذي يرمي استثناءً يُعدّ "غير نشط"، ولا تجد [`onError`](holding-rules.md#on-error) حول `activeUrl` ما تلتقطه. والقاعدة المشتركة بين الخيوط تحتاج إلى فحص آمن للخيوط.

**تحذير:** `activeUrl` لا تحمي من الطلبات إلى المضيفات الداخلية. فكما يظهر مع `localhost` أعلاه يمر الاسم الداخلي، وقد يشير اسم عام إلى عنوان داخلي، وقد يتغير بين الفحص وطلبك. افحص العنوان حين تنشئ الاتصال.

## json { #json }

تطلب `json()` فقط أن يكون النص JSON سليم الصيغة وفق RFC 8259. وتكفي أي قيمة، مثل `{"a": 1}` أو `[1, 2]` أو `"a"` أو `12` أو `null`. ولا تعطي قيمة محلَّلة، ويبقى الحقل نصًا. ويمر الكائن الذي يكرر مفتاحًا، وتختلف المحللات في القيمة التي تحتفظ بها. ويجوز تداخل القوائم والكائنات حتى 511 مستوى. ويفشل العدد أو القيمة المنطقية أو القائمة أو الـ map المعطاة قيمةً. وقد يحوي النص نهايات أسطر بين أجزائه، فلا تضعه في ترويسة أو سطر سجل كما هو.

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

تقبل `timezone()` اسمًا من قائمة المكتبة: 593 اسمًا من الإصدار 2026f لقاعدة IANA للمناطق الزمنية، مكتوبًا بدقة، فيفشل `europe/kyiv`. وتمر الأسماء القديمة مثل `Europe/Kiev` و`Asia/Calcutta`، لأن بعض المتصفحات ما زالت ترسلها، وكذلك `UTC` و`GMT`. وتُستثنى `EST` و`HST` و`MST` و`ROC`، والإزاحة مثل `+03:00` ليست اسمًا. وقد يضيف إصدار لاحق أسماء، ولا يحذف أي اسم.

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

قد لا يعرف جهاز ببيانات مناطق زمنية أقدم اسمًا ينجح: استعدّ لـ `java.time.zone.ZoneRulesException` من `ZoneId.of`.

## الأخطاء { #errors }

قواعد هذه الصفحة تعمل على حقل، لذلك ترفضها [`after`](validator.md#after) بالرمز [`VALIDATION_RULE_MISPLACED`](../reference/error-codes.md). والفحص أو المخطط `null` يرمي `NullPointerException`، والمخطط الخاطئ الصيغة يرمي `IllegalArgumentException`.
