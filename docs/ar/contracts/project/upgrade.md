# دليل الترقية

تسرد هذه الصفحة التغييرات بين إصدارات Diwan Contracts مع الخطوات المطلوبة. ابدأ من [البدء](../getting-started.md).

## من 0.3 إلى 0.4

تحصل `ConfigSource` على دالة ثالثة، وتغيّرت أنواع أخطاء الإعدادات، وصار لعمق المفتاح حد في فحوص `ConfigKeys` ذات الوسيط الواحد، وتغيّرت سبع قواعد في `ConfigRepository`، وأعادت مجموعة الاختبار تسمية فحوص ونقلت أصنافها. كلها تغييرات `BREAKING`. قواعد الإعدادات في صفحة [الإعدادات](../config.md).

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

### صار `ConfigException` هو `DiwanContractsConfigException`

‏تغيّر اسم `ConfigException` إلى `DiwanContractsConfigException` في الحزمة نفسها، وصار مجرّدًا. `catch` عليه ما زال يغطي كل رموزه. غيّر اسم النوع حيث تستعمله:

=== "Java"
    ```java
    // 0.3
    catch (ConfigException e) { ... }

    // 0.4
    catch (DiwanContractsConfigException e) { ... }
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    catch (e: ConfigException) { ... }

    // 0.4
    catch (e: DiwanContractsConfigException) { ... }
    ```

‏الاستثناء المسلسَل باسم الصنف القديم `ConfigException` لا يُفك تسلسله إلى الصنف الجديد.

### لكل رمز إعدادات صنفه

‏أُزيلت دوال المصنع الساكنة في `ConfigException`. لكل رمز خطأ صنف عام نهائي خاص به في `org.aristonis.diwan.contracts.config.exception`، ومكان الرمي يستعمل `new`. الرموز والرسائل ومفاتيح السياق لم تتغيّر.

=== "Java"
    ```java
    // 0.3
    throw ConfigException.keyMissing("database.host");

    // 0.4
    throw new DiwanContractsConfigKeyMissingException("database.host");
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    throw ConfigException.keyMissing("database.host")

    // 0.4
    throw DiwanContractsConfigKeyMissingException("database.host")
    ```

‏استبدل بكل دالة مصنع بانيَ صنفها، وهو يأخذ الوسائط نفسها:

| دالة المصنع في `ConfigException` (0.3) | الصنف في 0.4 | وسائط الباني |
|---|---|---|
| `keyMissing` | `DiwanContractsConfigKeyMissingException` | `String key` |
| `valueInvalid` | `DiwanContractsConfigValueInvalidException` | `String key, Class<?> type` |
| `notAList` | `DiwanContractsConfigNotAListException` | `String key` |
| `setConflict` | `DiwanContractsConfigSetConflictException` | `String key` |
| `unsupportedType` | `DiwanContractsConfigUnsupportedTypeException` | `Class<?> type` |
| `unsupportedValue` | `DiwanContractsConfigUnsupportedValueException` | `String key, String valueTypeName` |
| `keyMalformed` | `DiwanContractsConfigKeyMalformedException` | `String key` |
| `keysClash` | `DiwanContractsConfigKeysClashException` | `String key, String otherKey` |
| `enumAmbiguous` | `DiwanContractsConfigEnumAmbiguousException` | `Class<?> type` |
| `enumUnavailable` | `DiwanContractsConfigEnumUnavailableException` | `Class<?> type` |

### فحوص `ConfigKeys` ذات الوسيط الواحد تحدّ العمق

‏`ConfigKeys.requireKey(key)` و`ConfigKeys.requirePrefix(prefix)` ترفضان الآن مفتاحًا أو بادئة بأكثر من 32 جزءًا بـ `CONFIG_KEY_TOO_DEEP`. لتطبيق حد آخر استعمل الصيغتين ذواتي الوسيطين ومرّر الحد، وهو عادةً `maxKeyDepth()`:

=== "Java"
    ```java
    // 0.3
    ConfigKeys.requireKey(key);
    ConfigKeys.requirePrefix(prefix);

    // 0.4, with the limit of this source
    ConfigKeys.requireKey(key, maxKeyDepth());
    ConfigKeys.requirePrefix(prefix, maxKeyDepth());
    ```
=== "Kotlin"
    ```kotlin
    // 0.3
    ConfigKeys.requireKey(key)
    ConfigKeys.requirePrefix(prefix)

    // 0.4, with the limit of this source
    ConfigKeys.requireKey(key, maxKeyDepth())
    ConfigKeys.requirePrefix(prefix, maxKeyDepth())
    ```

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
القيمة `null` أو `List` أو `Map` المكتوبة بالفهرس تفشل بـ `CONFIG_UNSUPPORTED_VALUE`.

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

### `setAll` تكتب إدخالًا بعد إدخال

‏`setAll` صارت مثل استدعاء `set` لكل إدخال بترتيب الـ map، كلها أو لا شيء. المفاتيح التي تتخطّى فهرسًا في قائمة تفشل، ومفاتيح الفهارس خارج الترتيب تصنع map لا قائمة:

=== "Java"
    ```java
    // 0.4, on a repository with no key under "w"
    Map<String, Object> ordered = new LinkedHashMap<>();
    ordered.put("w.0", "a");
    ordered.put("w.2", "c");
    repository.setAll(ordered); // fails with CONFIG_SET_CONFLICT, nothing is stored

    Map<String, Object> reversed = new LinkedHashMap<>();
    reversed.put("w.1", "b");
    reversed.put("w.0", "a");
    repository.setAll(reversed); // "w" is a map with the keys "1" and "0"
    ```
=== "Kotlin"
    ```kotlin
    // 0.4, on a repository with no key under "w"
    repository.setAll(linkedMapOf("w.0" to "a", "w.2" to "c")) // fails with CONFIG_SET_CONFLICT, nothing is stored

    repository.setAll(linkedMapOf("w.1" to "b", "w.0" to "a")) // "w" is a map with the keys "1" and "0"
    ```

‏`setAll` ليست طريقة أرخص لبناء قائمة، وكل كتابة بالفهرس تنسخ القائمة. لتخزين قائمة كاملة استدعِ `set(key, List)`.

### `prepend` و`push` تخزّنان map الفهارس قائمةً

‏`prepend` و`push` تقبلان map مفاتيحها من `0` إلى `n-1` بالضبط، بأي ترتيب، على أنها قائمة، وتخزّنان النتيجة `List`. المستودع الذي كان يُبقي map هناك يجب أن يخزّن الآن `List`.

=== "Java"
    ```java
    // 0.4, "w" is a map with the keys "1" and "0"
    repository.push("w", "c");
    // 0.3: toMap().get("w") could be a List or a Map
    // 0.4: toMap().get("w") is a List: ["a", "b", "c"]
    ```
=== "Kotlin"
    ```kotlin
    // 0.4, "w" is a map with the keys "1" and "0"
    repository.push("w", "c")
    // 0.3: toMap()["w"] could be a List or a Map
    // 0.4: toMap()["w"] is a List: ["a", "b", "c"]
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

### إعادة تسمية فحوص الحزمة

إذا شغّلت فحوص `diwan-contracts-testing` على مستودعك، فقد تغيّرت ثلاثة فحوص مع هذه القواعد: صار `setBelowStoredListConflicts` هو `setBelowStoredListWritesByIndex`، وصار `setOnKeyWithChildrenConflicts` هو `setOnKeyWithChildrenReplacesBranch`، وصار `toMapIsSorted` هو `toMapKeepsWriteOrder`. المستودع الذي يتبع القواعد الجديدة يجتازها. وفي الحزمة أيضًا فحوص جديدة لهذه القواعد: `keyBelowListIndexRefused` و`setAllWritesInOrder` و`createdNodeShapeFollowsWriteOrder` و`keysStaySorted` و`outOfOrderIndexMapBecomesList` و`nonIndexMapNotAList`.
الفحص `branchReadsLikeList` يتوقّع الآن `List` في `toMap()`.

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
