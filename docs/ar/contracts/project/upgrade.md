# دليل الترقية

تسرد هذه الصفحة التغييرات بين إصدارات Diwan Contracts مع الخطوات المطلوبة. ابدأ من [البدء](../getting-started.md).

## من 0.3 إلى 0.4

تحصل `ConfigSource` على دالة ثالثة، وتغيّرت خمس قواعد في `ConfigRepository`. كلها تغييرات `BREAKING`. القواعد في صفحة [الإعدادات](../config.md).

### `ConfigSource` تحصل على snapshot

‏لـ `ConfigSource` دالة مجرّدة جديدة، `snapshot(String prefix)`، ودالة افتراضية `prefix()`. كل صنف يطبّق `ConfigSource` أو `ConfigRepository` يجب أن يضيف `snapshot`، وإلا لم يعد يُترجَم. تعيد الدالة مصدرًا للقراءة فقط على فرع واحد، مفاتيحه نسبية إلى البادئة وقيمه ثابتة عند الاستدعاء. افحص البادئة أولًا، وابنِ المفاتيح الكاملة بـ `ConfigKeys.join(prefix(), key)` والبادئات الكاملة بـ `ConfigKeys.joinPrefix(prefix(), child)`، وسمِّ المفتاح الكامل في الأخطاء، وأعِد المسار الكامل للفرع من `prefix()`. لقطة المستودع تقرأ جذرًا واحدًا.

=== "Java"
    ```java
    // 0.3
    // get and keys only

    // 0.4
    @Override
    public ConfigSource snapshot(String child) {
        String full = ConfigKeys.joinPrefix(prefix, child);
        ConfigKeys.requirePrefix(full, maxKeyDepth());
        return new MapSource(values, full);
    }

    @Override
    public String prefix() {
        return prefix;
    }
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    // get and keys only

    // 0.4
    override fun snapshot(prefix: String): ConfigSource {
        val full = ConfigKeys.joinPrefix(this.prefix, prefix)
        ConfigKeys.requirePrefix(full, maxKeyDepth())
        return MapSource(values, full)
    }

    override fun prefix(): String = prefix
    ```

‏في المجموعة فحوص جديدة لها. تشغّل `ConfigSourceContract` الفحوص الثلاثة عشر `source.snapshot.*` والفحص `source.shape.snapshotKeepsParentValue`، وتضيف `ConfigRepositoryContract` الفحصين `repository.snapshot.fixedAtTheCall` و`repository.snapshot.neverHalfVisible`. المصدر الذي يعيد لقطة فارغة دائمًا يفشل فيها كلها. المثال الكامل للمصدر في صفحة [الإعدادات](../config.md#implement-a-source).

### `set` على مفتاح له أبناء تستبدل الفرع

كانت `set` على مفتاح له أبناء تفشل بـ `CONFIG_SET_CONFLICT`. الآن تستبدل الفرع كله، بما فيه القائمة. يبقى التعارض فقط تحت قيمة واحدة أو `null` مخزَّنة.

=== "Java"
    ```java
    // 0.3
    repository.set("a.b", 1);
    repository.set("a", "x"); // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("a.b", 1);
    repository.set("a", "x"); // replaces the branch; a.b is gone
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("a.b", 1)
    repository.set("a", "x") // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("a.b", 1)
    repository.set("a", "x") // replaces the branch; a.b is gone
    ```

إذا كنت تعتمد على الفشل لحماية فرع، فافحص `has(key)` قبل الكتابة.

### الكتابة تحت قائمة مخزَّنة تكتب بالفهرس

كان المفتاح تحت قائمة مخزَّنة يفشل. الآن يكتب بالفهرس: من `0` إلى `size-1` يستبدل عنصرًا، والفهرس المساوي للحجم يضيف عنصرًا. الفهرس الأكبر أو السالب أو الجزء الذي ليس فهرسًا أو الصيغة الخاطئة مثل `01` تفشل بـ `CONFIG_SET_CONFLICT` كما كانت.

=== "Java"
    ```java
    // 0.3
    repository.set("servers", List.of("a", "b"));
    repository.set("servers.1", "c"); // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("servers", List.of("a", "b"));
    repository.set("servers.1", "c"); // replaces element 1
    repository.set("servers.2", "d"); // appends
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("servers", listOf("a", "b"))
    repository.set("servers.1", "c") // fails with CONFIG_SET_CONFLICT

    // 0.4
    repository.set("servers", listOf("a", "b"))
    repository.set("servers.1", "c") // replaces element 1
    repository.set("servers.2", "d") // appends
    ```

### المفاتيح بفهارس تصنع List

العقدة المكتوبة بالمفاتيح من `0` إلى `n-1` بهذا الترتيب تُخزَّن `List`. أي ترتيب آخر يعطي map بترتيب الكتابة.

=== "Java"
    ```java
    // 0.3
    repository.set("servers.0", "a");
    repository.set("servers.1", "b");
    // toMap().get("servers") is a Map with the keys "0" and "1"

    // 0.4
    repository.set("servers.0", "a");
    repository.set("servers.1", "b");
    // toMap().get("servers") is a List: ["a", "b"]
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.set("servers.0", "a")
    repository.set("servers.1", "b")
    // toMap()["servers"] is a Map with the keys "0" and "1"

    // 0.4
    repository.set("servers.0", "a")
    repository.set("servers.1", "b")
    // toMap()["servers"] is a List: ["a", "b"]
    ```

### `toMap` تحفظ ترتيب الكتابة

كانت `toMap` ترتّب مفاتيح كل map. الآن تحفظ الترتيب الذي كُتبت به المفاتيح، و`setAll` تكتب بترتيب تكرار الـ map التي تعطيها دون فرز عددي. مرّر map مرتبة مثل `LinkedHashMap`؛ أما `HashMap` و`Map.of` فلا تعطيان ترتيبًا محددًا. تبقى `keys(prefix)` بترتيب `String` الطبيعي.

=== "Java"
    ```java
    // 0.3
    repository.setAll(Map.of("b", 1, "a", 2));
    repository.toMap(); // keys: a, b

    // 0.4
    Map<String, Object> values = new LinkedHashMap<>();
    values.put("b", 1);
    values.put("a", 2);
    repository.setAll(values);
    repository.toMap(); // keys: b, a
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.setAll(mapOf("b" to 1, "a" to 2))
    repository.toMap() // keys: a, b

    // 0.4
    repository.setAll(linkedMapOf("b" to 1, "a" to 2))
    repository.toMap() // keys: b, a
    ```

### المفتاح تحت فهرس قائمة مرفوض

‏القائمة لا تحمل map أبدًا. المفتاح تحت فهرس قائمة، مثل `redis.0.host`، ترفضه `set` و`setAll` و`prepend` و`push` بـ `CONFIG_UNSUPPORTED_VALUE`. كانت `setAll` من قبل تخزّن map بالمفتاح `0`. الآن المفتاح تحت فهرس قائمة مرفوض؛ استعمل اسمًا مثل `redis.primary.host`. `setAll` مثل استدعاء `set` لكل إدخال بترتيب الـ map، كلها أو لا شيء، فيجب أن تأتي مفاتيح الفهارس بالترتيب. لتخزين قائمة كاملة استعمل `set(key, List)`.

=== "Java"
    ```java
    // 0.3
    repository.setAll(Map.of("redis.0.host", "a"));
    // stored a map with the key "0" under "redis"

    // 0.4
    repository.setAll(Map.of("redis.primary.host", "a"));
    // redis.0.host is refused with CONFIG_UNSUPPORTED_VALUE
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    repository.setAll(mapOf("redis.0.host" to "a"))
    // stored a map with the key "0" under "redis"

    // 0.4
    repository.setAll(mapOf("redis.primary.host" to "a"))
    // redis.0.host is refused with CONFIG_UNSUPPORTED_VALUE
    ```

### إعادة تسمية فحوص الحزمة

إذا شغّلت فحوص `diwan-contracts-testing` على مستودعك، فقد تغيّرت ثلاثة فحوص مع هذه القواعد: صار `setBelowStoredListConflicts` هو `setBelowStoredListWritesByIndex`، وصار `setOnKeyWithChildrenConflicts` هو `setOnKeyWithChildrenReplacesBranch`، وصار `toMapIsSorted` هو `toMapKeepsWriteOrder`. المستودع الذي يتبع القواعد الجديدة يجتازها. وفي الحزمة أيضًا فحوص جديدة لهذه القواعد: `keyBelowListIndexRefused` و`setAllWritesInOrder` و`createdNodeShapeFollowsWriteOrder` و`keysStaySorted` و`outOfOrderIndexMapBecomesList` و`nonIndexMapNotAList`.

=== "Java"
    ```java
    // 0.3
    checks.stream().filter(c -> c.name().endsWith("toMapIsSorted"));

    // 0.4
    checks.stream().filter(c -> c.name().endsWith("toMapKeepsWriteOrder"));
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    checks.filter { it.name().endsWith("toMapIsSorted") }

    // 0.4
    checks.filter { it.name().endsWith("toMapKeepsWriteOrder") }
    ```

### استيراد صفوف مجموعة الاختبار

انتقلت صفوف `diwan-contracts-testing` من الحزمة الواحدة `org.aristonis.diwan.contracts.testing` إلى حزمة لكل مجموعة. غيّر استيراد كل صنف من المجموعة تستعمله. أما `ContractCheck` وأسماء الفحوص كلها فلم تتغيّر.

| الصنف | الحزمة الجديدة |
|---|---|
| `ContractCheck` | `org.aristonis.diwan.contracts.testing` (دون تغيير) |
| `ConfigSourceContract`, `ConfigRepositoryContract`, `ConfigFileContract` | `org.aristonis.diwan.contracts.testing.config` |
| `KernelContract`, `KernelFixture`, `KitCommand` | `org.aristonis.diwan.contracts.testing.console` |
| `ErrorCodePin` | `org.aristonis.diwan.contracts.testing.error` |
| `MessageBagContract`, `JsonEncoderContract`, `JsonableContract` | `org.aristonis.diwan.contracts.testing.support` |
| `ValidatorContract`, `UncompromisedVerifierContract`, `VerifierSource` | `org.aristonis.diwan.contracts.testing.validation` |

=== "Java"
    ```java
    // 0.3
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract;

    // 0.4
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract;
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    import org.aristonis.diwan.contracts.testing.ConfigSourceContract

    // 0.4
    import org.aristonis.diwan.contracts.testing.config.ConfigSourceContract
    ```

### قواعد النوع { #type-rules }

‏`TypeRule<T>` جديدة. قاعدة من هذا النوع تحوّل الإدخال إلى النوع الذي تفحصه بقية قواعد قائمتها، بـ `cast(attribute, value, fail)`. تنفيذ `Validator` يشغّل الآن قاعدة النوع في القائمة أولًا عند كل مسار. التحويل الفاشل يتخطى بقية قواعد تلك القائمة عند ذلك المسار، وتستقبل بقية القواعد القيمة المحوَّلة. تعيد `validate()` و`validated()` القيمة المحوَّلة لمثل هذا المسار، فالتنفيذ الذي كان يعيد قيمة الإدخال هناك يجب أن يتغيّر. القائمة التي فيها قاعدتا نوع تُرفض بالرمز الجديد `VALIDATION_TYPE_RULE_DUPLICATE` والصنف `DiwanContractsValidationTypeRuleDuplicateException`، ترميه `make` و`sometimes`. في مجموعة الاختبار المجموعة الجديدة `validator.type`، فشغّلها من جديد. القواعد في صفحة [التحقق](../validation.md#type-rules).

=== "Java"
    ```java
    // 0.3
    // every rule gets the input value; validated() holds the input value
    rules.put("age", Arrays.<ValidationRule>asList(new IsNumeric()));

    // 0.4
    // the type rule runs first; the other rules and validated() get the cast value
    rules.put("age", Arrays.<ValidationRule>asList(new ToInteger()));
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    // every rule gets the input value; validated() holds the input value
    rules["age"] = listOf(IsNumeric())

    // 0.4
    // the type rule runs first; the other rules and validated() get the cast value
    rules["age"] = listOf(ToInteger())
    ```
