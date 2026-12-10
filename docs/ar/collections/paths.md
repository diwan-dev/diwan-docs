# دوال المسارات

`Arr` صنف نهائي (final) من الدوال الساكنة تقرأ البيانات المتداخلة وتكتبها وتحذفها وتسطّحها وتفرد تسطيحها بمسار منقّط مثل `app.db.host`. البيانات هي `java.util.Map` و`java.util.List` العاديتان: لا يوجد نوع جديد تُلفّ فيه. القراءة تعيد القيم المخزّنة، والكتابة تعيد نسخًا جديدة للقراءة فقط.

توجد في الحزمة `org.aristonis.diwan.collection`.

كل الأمثلة أدناه تقرأ هذه الشجرة:

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.Arr;

    Map<String, Object> app = new LinkedHashMap<>();
    app.put("name", "Diwan");
    app.put("port", 8080);
    app.put("debug", null);
    Map<String, Object> config = new LinkedHashMap<>();
    config.put("app", app);
    config.put("tags", Arrays.asList("a", "b"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.Arr

    val config = mapOf(
        "app" to mapOf("name" to "Diwan", "port" to 8080, "debug" to null),
        "tags" to listOf("a", "b"),
    )
    ```

## كيف يُقرأ المسار { #how-a-path-is-read }

يُقسَّم المسار عند كل نقطة، وتُحفظ المقاطع الفارغة: المسار `"a..b"` فيه المقطع `a` ومقطع فارغ ثم `b`، والمسار `"a."` فيه `a` ومقطع فارغ. ثم تُعبَر المقاطع واحدًا واحدًا:

- تُقرأ `Map` بالمفتاح الذي يساوي المقطع تمامًا.
- تُقرأ `List` بفهرس مكتوب بأرقام فقط: بلا إشارة وبلا صفر في أوله، إلا `0` نفسه. ويجب أن يكون الفهرس أقل من حجم القائمة.
- أي شيء غير ذلك ليس عقدة. الكائن ذو دوال الجلب (getters) والمصفوفة و`Set` لا تُعبَر أبدًا، والمسار الذي يصل إلى أحدها مفقود.

لا تُكتشف الدورة (cycle) في البيانات. العضو الذي يصادف واحدة يعيد الاستدعاء على نفسه حتى يرمي `StackOverflowError`.

## اقرأ قيمة { #read-a-value }

`get` تعيد القيمة عند المسار، أو القيمة البديلة (fallback) حين يكون المسار مفقودًا:

=== "Java"

    ```java
    Object name = Arr.get(config, "app.name", null);            // Diwan
    Object missing = Arr.get(config, "app.host", "localhost");  // localhost
    Object debug = Arr.get(config, "app.debug", "x");           // null (stored null)
    ```

=== "Kotlin"

    ```kotlin
    val name = Arr.get(config, "app.name", null)           // Diwan
    val missing = Arr.get(config, "app.host", "localhost") // localhost
    val debug = Arr.get(config, "app.debug", "x")          // null (stored null)
    ```

تعيد `get` النوع `Object` في Java والنوع `Any?` في Kotlin. وقبل أن تقسّم المسار، تجرّب `get` المسار كله مفتاحًا واحدًا في الجذر، فيُعثر على المفتاح الذي يحوي نقاطًا.

القيمة المخزّنة `null` قيمة وليست مسارًا مفقودًا: `debug` أعلاه هي `null`، ولا تُستعمل القيمة البديلة `"x"`. والقيمة البديلة قيمة عادية فقط. فـ`Supplier` أو دالة لامدا (lambda) في Kotlin تُعطى بديلةً تعود كما هي ولا تُستدعى أبدًا.

### اقرأ قيمة بنوعها { #read-a-typed-value }

`getAs` تعيد القيمة بالصنف الذي تطلبه، داخل `Optional`:

=== "Java"

    ```java
    import java.util.Optional;

    Optional<Integer> port = Arr.getAs(config, "app.port", Integer.class); // Optional[8080]
    Optional<Integer> none = Arr.getAs(config, "app.host", Integer.class); // Optional.empty
    ```

=== "Kotlin"

    ```kotlin
    val port = Arr.getAs(config, "app.port", Int::class.javaObjectType) // Optional[8080]
    val same = Arr.getAs(config, "app.port", Int::class.java)          // Optional[8080]
    ```

المسار المفقود والقيمة المخزّنة `null` يعطيان `Optional` فارغة. والقيمة التي هي نسخة من الصنف، ومنها نسخ الأصناف الفرعية، تعود كما هي دون تحويل، فالعدد `Integer` ليس `Long`. والصنف البدائي مثل `int.class` يُغلَّف أولًا، فيعمل `Int::class.java` في Kotlin أيضًا.

أي قيمة أخرى ترمي `DiwanCollectionsException` بالرمز `PATH_VALUE_TYPE_MISMATCH`:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;

    try {
        Arr.getAs(config, "app.name", Integer.class);
    } catch (DiwanCollectionsException e) {
        e.errorCode().caseName(); // PATH_VALUE_TYPE_MISMATCH
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException

    val wrongType = try { // PATH_VALUE_TYPE_MISMATCH
        Arr.getAs(config, "app.name", Int::class.javaObjectType)
    } catch (e: DiwanCollectionsException) {
        e.errorCode().caseName()
    }
    ```

تقرأ الرسالة `diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value at path app.name is
java.lang.String, expected java.lang.Integer`. وفيها المسار وأسماء الأصناف فقط، ولا تحوي القيمة أبدًا. انظر [رموز الأخطاء](error-codes.md).

## تحقق من وجود مسار { #check-that-a-path-exists }

`has` تخبر هل المسار موجود. والقيمة المخزّنة `null` تُعدّ موجودة. ولها صيغة لمسار واحد وصيغة لـ`Iterable` من المسارات، وتعيد `true` فقط حين يوجد كل مسار فيها:

=== "Java"

    ```java
    boolean port = Arr.has(config, "app.port");                               // true
    boolean debug = Arr.has(config, "app.debug");                             // true
    boolean host = Arr.has(config, "app.host");                               // false
    boolean all = Arr.has(config, Arrays.asList("app.name", "tags.0"));       // true
    boolean oneMissing = Arr.has(config, Arrays.asList("app.name", "x"));     // false
    ```

=== "Kotlin"

    ```kotlin
    Arr.has(config, "app.port")                          // true
    Arr.has(config, "app.debug")                         // true
    Arr.has(config, "app.host")                          // false
    Arr.has(config, listOf("app.name", "tags.0"))        // true
    Arr.has(config, listOf("app.name", "x"))             // false
    ```

`Iterable` فارغة تعطي `false`. والعنصر `null` يرمي `NullPointerException` أيًّا كان موضعه، لأن كل عنصر يُفحص قبل قراءة أي مسار.

## اكتب واحذف { #write-and-remove }

`set` تكتب قيمة عند مسار، و`forget` تحذف المدخل عند مسار. وكلتاهما تعيد `EnumerableMap` جديدة للقراءة فقط، ولا يتغير المدخل أبدًا:

=== "Java"

    ```java
    Map<String, Object> updated = Arr.set(config, "app.port", 9090);
    Map<String, Object> deep = Arr.set(config, "db.host", "local");
    Map<String, Object> gone = Arr.forget(config, "app.debug");

    Arr.get(updated, "app.port", null); // 9090
    deep.get("db");                     // {host=local}
    Arr.has(gone, "app.debug");         // false
    Arr.get(config, "app.port", null);  // 8080, the input is unchanged
    ```

=== "Kotlin"

    ```kotlin
    val updated = Arr.set(config, "app.port", 9090)
    val deep = Arr.set(config, "db.host", "local")
    val gone = Arr.forget(config, "app.debug")

    Arr.get(updated, "app.port", null) // 9090
    deep["db"]                         // {host=local}
    Arr.has(gone, "app.debug")         // false
    Arr.get(config, "app.port", null)  // 8080, the input is unchanged
    ```

لا تجرّب `set` المسار كله مفتاحًا واحدًا، فالمسار ذو النقاط يُعبَر دائمًا. وتنشئ العقد المفقودة، وتستبدل بخريطة جديدة، دون خطأ، كل `null` أو قيمة مفردة أو عقدة مفقودة على المسار. وتُخزَّن القيمة كما هي وقد تكون `null`. أما `forget` فتجرّب المسار كله مفتاحًا واحدًا أولًا، والمسار المفقود لا يغيّر شيئًا ولا يرمي شيئًا.

### المسار وحده يُنسخ { #only-the-path-is-copied }

تنسخ النتيجة العقد التي على المسار فقط. وكل فرع آخر هو الكائن نفسه الموجود في المدخل. أنت تسلّم المدخل، لذلك:

- لا تغيّر المدخل بعد الاستدعاء.
- لا تحتفظ بمرجع يغيّره.

### قائمة أم خريطة { #list-or-map }

العقدة التي تكتبها قائمة حين تكون مفاتيحها هي الفهارس من `0` إلى `n-1` بالترتيب، و`n` واحد على الأقل، وخريطة فيما عدا ذلك. أما الجذر فخريطة دائمًا. وهذا يحدّد ما تعطيه الإضافة في النهاية والفجوة والحذف:

=== "Java"

    ```java
    Map<String, Object> appended = Arr.set(config, "tags.2", "c");  // tags: [a, b, c]
    Map<String, Object> gap = Arr.set(config, "tags.5", "z");       // tags: {0=a, 1=b, 5=z}
    Map<String, Object> middle = Arr.forget(config, "tags.0");      // tags: {1=b}
    ```

=== "Kotlin"

    ```kotlin
    val appended = Arr.set(config, "tags.2", "c") // tags: [a, b, c]
    val gap = Arr.set(config, "tags.5", "z")      // tags: {0=a, 1=b, 5=z}
    val middle = Arr.forget(config, "tags.0")     // tags: {1=b}
    ```

الكتابة عند الفهرس المساوي للحجم تضيف في النهاية وتبقي القائمة قائمة. والكتابة بعد الحجم تترك فجوة، فتصير العقدة خريطة. وحذف العنصر الوحيد من قائمة يترك قائمة فارغة، وحذف أي عنصر آخر يترك خريطة مفاتيحها الفهارس الباقية، دون إعادة ترقيم.

## سطّح وافرد { #flatten-and-expand }

`dot` تسطّح خريطة متداخلة إلى مستوى واحد من المفاتيح المنقّطة، و`undot` تفرد خريطة مفاتيح منقّطة إلى خرائط وقوائم متداخلة:

=== "Java"

    ```java
    Map<String, Object> flat = Arr.dot(config);
    // {app.name=Diwan, app.port=8080, app.debug=null, tags.0=a, tags.1=b}

    Map<String, Object> keys = new LinkedHashMap<>();
    keys.put("a.b", 1);
    keys.put("a.c", 2);
    keys.put("l.0", "x");
    keys.put("l.1", "y");
    Map<String, Object> nested = Arr.undot(keys); // {a={b=1, c=2}, l=[x, y]}
    ```

=== "Kotlin"

    ```kotlin
    val flat = Arr.dot(config)
    // {app.name=Diwan, app.port=8080, app.debug=null, tags.0=a, tags.1=b}

    val nested = Arr.undot(mapOf("a.b" to 1, "a.c" to 2, "l.0" to "x", "l.1" to "y"))
    // {a={b=1, c=2}, l=[x, y]}
    ```

تسطّح `dot` الخريطة أو القائمة المتداخلة التي فيها مدخلات، ويأخذ عنصر القائمة فهرسه مقطعًا في المفتاح. والخريطة أو القائمة المتداخلة الفارغة وكل قيمة أخرى ورقة (leaf) وتُخزَّن بوصفها الكائن نفسه. وحين يعطي مدخلان المفتاح المسطّح نفسه، تحل القيمة اللاحقة محل السابقة وتأخذ موضعها.

تقسّم `undot` كل مفتاح عند كل نقطة، بلا استثناء لمفتاح فيه نقطة حرفية. وتُطبَّق المدخلات بالترتيب، ويحل المفتاح اللاحق محل ما بناه سابقه. والجذر خريطة دائمًا، حتى حين يكون مفتاحاه `0` و`1`. ونتيجتا الدالتين قيمتا `EnumerableMap` جديدتان للقراءة فقط.

## مسارات النجمة { #wildcard-paths }

تقبل `dataGet` و`dataSet` أي عقدة جذرًا، خريطة أو قائمة، أو `null`. وتضيفان مقطع النجمة `*`، ولا تجرّبان المسار كله مفتاحًا واحدًا أبدًا.

### اقرأ بـ`*` { #read-with }

المقطع `*` يقرأ كل عنصر في الخريطة، أي قيمها، أو في القائمة، بترتيب التكرار. والنتيجة `EnumerableList` جديدة للقراءة فقط، فيها `null` للعنصر الذي بقية مساره مفقودة:

=== "Java"

    ```java
    Map<String, Object> ada = new LinkedHashMap<>();
    ada.put("name", "Ada");
    ada.put("age", 36);
    Map<String, Object> grace = new LinkedHashMap<>();
    grace.put("name", "Grace");
    List<Object> users = Arrays.asList(ada, grace);

    Object names = Arr.dataGet(users, "*.name", null); // [Ada, Grace]
    Object ages = Arr.dataGet(users, "*.age", null);   // [36, null]
    ```

=== "Kotlin"

    ```kotlin
    val users = listOf(mapOf("name" to "Ada", "age" to 36), mapOf("name" to "Grace"))
    val names = Arr.dataGet(users, "*.name", null) // [Ada, Grace]
    val ages = Arr.dataGet(users, "*.age", null)   // [36, null]
    ```

النجمة الثانية تطوي القوائم: تُضم القوائم الخاصة بالعناصر معًا وكل نتيجة أخرى تُهمَل. والنجمة على شيء ليس خريطة ولا قائمة تعطي القيمة البديلة. والجذر `null` أو المفرد أو أي جذر ليس عقدة مفقود، والقيمة المخزّنة `null` تعود `null`.

### اكتب بـ`*` { #write-with }

المقطع `*` في `dataSet` يستبدل كل عنصر في الخريطة أو القائمة: بالقيمة حين يكون المقطع الأخير، وإلا بكتابة بقية المسار. وتبقى المفاتيح:

=== "Java"

    ```java
    Object set = Arr.dataSet(users, "*.active", true);
    // [{name=Ada, age=36, active=true}, {name=Grace, active=true}]
    // users is unchanged: [{name=Ada, age=36}, {name=Grace}]
    ```

=== "Kotlin"

    ```kotlin
    val set = Arr.dataSet(users, "*.active", true)
    // [{name=Ada, age=36, active=true}, {name=Grace, active=true}]
    // users is unchanged: [{name=Ada, age=36}, {name=Grace}]
    ```

الجذر الخريطة يعطي `EnumerableMap` والجذر القائمة يعطي `EnumerableList`، بقاعدة القائمة أو الخريطة أعلاه. والنتيجة للقراءة فقط، والمدخل لا يتغير، وكل فرع لم يُلمس هو الكائن نفسه الموجود في المدخل. والنجمة على شيء ليس خريطة ولا قائمة تستبدله بخريطة فارغة ولا تكتب شيئًا. والجذر `null` أو المفرد يصير خريطة فارغة.

### مفاتيح فيها نقاط { #keys-that-contain-dots }

نص المسار يُقسَّم دائمًا عند كل نقطة. ولتسمية مفتاح فيه نقطة، مرّر المقاطع في `List<String>`. يُستعمل كل مقطع كما هو:

=== "Java"

    ```java
    Map<String, Object> root = new LinkedHashMap<>();
    root.put("a.b", "dotted");
    Object value = Arr.dataGet(root, Arrays.asList("a.b"), null); // dotted
    ```

=== "Kotlin"

    ```kotlin
    val root = mapOf("a.b" to "dotted")
    val value = Arr.dataGet(root, listOf("a.b"), null) // dotted
    ```

قائمة المقاطع الفارغة ترمي `DiwanCollectionsException` بالرمز `EMPTY_PATH`. وتقرأ الرسالة `diwan.collections.EMPTY_PATH: dataGet segments must not be empty`. والمقطع `null` يرمي `NullPointerException`.

في Kotlin مرّر مسارًا محدَّد النوع. فالاستدعاء `Arr.dataGet(root, null, null)` لا يُترجَم، لأن `null` يناسب الصيغتين `String` و`List<String>` معًا.

### لا مفتاح اسمه `*` { #no-key-named }

المقطع المساوي لـ`*` هو النجمة دائمًا. ولا طريقة لتسمية مفتاح حرفي `*`.

## ما لا يُقدَّم { #what-is-not-offered }

- لا وصول إلى الكائنات. المسار يعبر الخرائط والقوائم فقط، ولا يعبر دوال الجلب أو حقول كائن أبدًا.
- لا قيمة بديلة من نوع `Supplier`. القيمة البديلة قيمة عادية ولا تُستدعى أبدًا.
- لا نوع غلاف. الدوال تعمل على `Map` و`List` العاديتين اللتين عندك.

## الأخطاء { #errors }

| الرمز | متى |
|---|---|
| `PATH_VALUE_TYPE_MISMATCH` | تجد `getAs` قيمة ليست نسخة من الصنف المطلوب. |
| `EMPTY_PATH` | تأخذ `dataGet` أو `dataSet` قائمة مقاطع فارغة. |

الوسيط `null` يرمي `NullPointerException` باسم المعامل. والرمزان موصوفان في [رموز الأخطاء](error-codes.md).

## أمان الخيوط { #thread-safety }

كل عضو دالة ساكنة لا تحتفظ بحالة. والنتيجة التي صنعتها المكتبة لا تتغير بعد بنائها، فيمكنك مشاركتها بين الخيوط متى نُشرت نشرًا آمنًا. والفرع المشترك مع المدخل آمن للخيوط بقدر أمان المدخل.

## الأعضاء { #members }

| العضو | النتيجة |
|---|---|
| `get(root, path, fallback)` | القيمة عند المسار، أو `null` حين تكون مخزّنة `null`، أو القيمة البديلة. `Object` |
| `getAs(root, path, type)` | القيمة بالصنف المطلوب. `Optional<T>` |
| `has(root, path)` | هل المسار موجود. `boolean` |
| `has(root, paths)` | هل كل مسار موجود. `boolean` |
| `set(root, path, value)` | نسخة فيها القيمة المكتوبة. `EnumerableMap<String, Object>` |
| `forget(root, path)` | نسخة بلا المدخل. `EnumerableMap<String, Object>` |
| `dot(root)` | مستوى واحد من المفاتيح المنقّطة. `EnumerableMap<String, Object>` |
| `undot(root)` | خرائط وقوائم متداخلة من المفاتيح المنقّطة. `EnumerableMap<String, Object>` |
| `dataGet(root, path, fallback)` | القيمة عند المسار، مع `*`. `Object` |
| `dataGet(root, segments, fallback)` | الشيء نفسه، بالمقاطع كما هي. `Object` |
| `dataSet(root, path, value)` | نسخة فيها القيمة المكتوبة، مع `*`. `Object` |
| `dataSet(root, segments, value)` | الشيء نفسه، بالمقاطع كما هي. `Object` |
