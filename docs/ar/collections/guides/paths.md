# دوال المسارات

`Arr` صنف نهائي (final) من الدوال الساكنة تقرأ البيانات المتداخلة وتكتبها وتحذفها وتسطّحها وتفرد تسطيحها بمسار منقّط مثل `app.db.host`. البيانات هي `java.util.Map` و`java.util.List` العاديتان: لا يوجد نوع جديد تُلفّ فيه. القراءة تعيد القيم المخزّنة، والكتابة تعيد نسخًا جديدة للقراءة فقط. ويمكنه أيضًا [نسخ الشجرة كلها أو حمايتها](#copy-and-guard-a-whole-tree).

توجد في الحزمة `org.aristonis.diwan.collection.path`.

كل الأمثلة أدناه تقرأ هذه الشجرة:

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.path.Arr;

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
    import org.aristonis.diwan.collection.path.Arr

    val config = mapOf(
        "app" to mapOf("name" to "Diwan", "port" to 8080, "debug" to null),
        "tags" to listOf("a", "b"),
    )
    ```

## كيف يُقرأ المسار { #how-a-path-is-read }

مسار `String` يُقسَّم دائمًا عند كل نقطة، فالمسار `"app.db.host"` فيه المقاطع `app` و`db` و`host`. والمفتاح الذي فيه نقطة يُوصَل إليه [بصيغة قائمة المقاطع](#keys-that-contain-dots). ثم تُعبَر المقاطع واحدًا واحدًا:

- تُقرأ `Map` بالمفتاح الذي يساوي المقطع تمامًا.
- تُقرأ `List` بفهرس مكتوب بأرقام فقط: بلا إشارة وبلا صفر في أوله، إلا `0` نفسه. ويجب أن يكون الفهرس أقل من حجم القائمة.
- أي شيء غير ذلك ليس عقدة. الكائن ذو دوال الجلب (getters) والمصفوفة و`Set` لا تُعبَر أبدًا، والمسار الذي يصل إلى أحدها مفقود.

المسار الفارغ أو الذي فيه مقطع فارغ (`""` و`"."` و`"a."` و`".a"` و`"a..b"`) يرمي `DiwanCollectionsException` بالرمز `PATH_MALFORMED`. وتحوي الرسالة اسم العضو وموضع المقطع الفارغ، ولا تحوي نص المسار أبدًا.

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

تعيد `get` النوع `Object` في Java والنوع `Any?` في Kotlin.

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

تقرأ الرسالة `diwan.collections.PATH_VALUE_TYPE_MISMATCH: getAs value is java.lang.String,
expected java.lang.Integer`. وفيها اسم العضو وأسماء الأصناف فقط، ولا تحوي المسار ولا القيمة أبدًا. انظر [رموز الأخطاء](../reference/error-codes.md).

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

تنشئ `set` العقد المفقودة خرائط جديدة. وتُخزَّن القيمة كما هي وقد تكون `null`. و`Map` التي تمرّرها تبقى `Map` و`List` تبقى `List`. أما `forget` على مسار مفقود فلا تغيّر شيئًا ولا ترمي شيئًا.

### كتابة لا تستطيع المتابعة { #a-write-that-cannot-continue }

الكتابة التي يجب أن تمرّ عبر قيمة مفردة أو `null` مخزّنة (ومنها `0` و`""` و`false`) ترمي `DiwanCollectionsException` بالرمز `PATH_SET_CONFLICT`، ويبقى المدخل دون تغيير. أما الكتابة عند المقطع الأخير فتستبدل ما هو مخزّن هناك:

=== "Java"

    ```java
    Arr.set(config, "app.name", "Other");      // replaces the String at the last segment
    Arr.set(config, "app.name.first", "D");    // PATH_SET_CONFLICT: app.name is a String
    Arr.set(config, "app.debug.level", 1);     // PATH_SET_CONFLICT: app.debug is null
    ```

=== "Kotlin"

    ```kotlin
    Arr.set(config, "app.name", "Other")      // replaces the String at the last segment
    Arr.set(config, "app.name.first", "D")    // PATH_SET_CONFLICT: app.name is a String
    Arr.set(config, "app.debug.level", 1)     // PATH_SET_CONFLICT: app.debug is null
    ```

تحوي الرسالة اسم العضو وموضع المقطع واسم صنف القيمة التي صودفت، ولا تحوي نص المسار ولا القيمة أبدًا.

### المسار وحده يُنسخ { #only-the-path-is-copied }

تنسخ النتيجة العقد التي على المسار فقط. وكل فرع آخر هو الكائن نفسه الموجود في المدخل. أنت تسلّم المدخل، لذلك:

- لا تغيّر المدخل بعد الاستدعاء.
- لا تحتفظ بمرجع يغيّره.

### قائمة أم خريطة { #list-or-map }

العقدة التي تمرّرها تحتفظ بنوعها: `Map` تبقى `Map` و`List` تبقى `List`. وفي القائمة، الفهرس المساوي للحجم يضيف في النهاية، و`forget` تحذف العنصر وتزيح الباقي. والفهرس الأكبر، أو المقطع الذي ليس فهرسًا، يرمي `PATH_SET_CONFLICT`:

=== "Java"

    ```java
    Map<String, Object> appended = Arr.set(config, "tags.2", "c"); // tags: [a, b, c]
    Map<String, Object> removed = Arr.forget(config, "tags.0");    // tags: [b]
    Arr.set(config, "tags.5", "z");     // PATH_SET_CONFLICT: index past the end
    Arr.set(config, "tags.first", "z"); // PATH_SET_CONFLICT: not an index
    ```

=== "Kotlin"

    ```kotlin
    val appended = Arr.set(config, "tags.2", "c") // tags: [a, b, c]
    val removed = Arr.forget(config, "tags.0")    // tags: [b]
    Arr.set(config, "tags.5", "z")                // PATH_SET_CONFLICT: index past the end
    Arr.set(config, "tags.first", "z")            // PATH_SET_CONFLICT: not an index
    ```

العقدة التي تنشئها `Arr` بنفسها، مثل ما في `undot`، قائمة فقط حين تكون مفاتيحها الفهارس من `0` إلى `n-1` بالترتيب، و`n` واحد على الأقل، وخريطة فيما عدا ذلك. وجذر `set` و`forget` و`undot` خريطة دائمًا.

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

تسطّح `dot` الخريطة أو القائمة المتداخلة التي فيها مدخلات، ويأخذ عنصر القائمة فهرسه مقطعًا في المفتاح. والخريطة أو القائمة المتداخلة الفارغة وكل قيمة أخرى ورقة (leaf) وتُخزَّن بوصفها الكائن نفسه. ويُسطَّح التداخل العميق دون حد للعمق. وترمي `dot` الرمز `PATH_KEY_NOT_SEGMENT` للمفتاح `null` أو غير `String` أو الفارغ أو الذي فيه نقطة، لأن المفتاح المسطّح لا يمكن قراءته ثانية، والرمز `PATH_CYCLE` للخريطة أو القائمة التي تحوي نفسها.

تقسّم `undot` كل مفتاح عند كل نقطة. وتُطبَّق المدخلات بالترتيب. والعقدة التي تبنيها قائمة فقط حين تكون مفاتيحها `0` إلى `n-1` بالترتيب، فالمفتاحان `a.0` و`a.1` يعطيان قائمة، والمفتاحان `a.0` و`a.2` يعطيان خريطة. والجذر خريطة دائمًا، حتى حين يكون مفتاحاه `0` و`1`. والمفتاح الذي يكتب عبر قيمة مفردة يرمي `PATH_SET_CONFLICT`. ونتيجتا الدالتين قيمتا `EnumerableMap` جديدتان للقراءة فقط.

## مسارات النجمة { #wildcard-paths }

تقبل `dataGet` و`dataSet` و`dataFill` و`dataForget` أي عقدة جذرًا، خريطة أو قائمة، أو `null`. وتضيف مقطع النجمة `*`. والجذر `null` يجعل `dataSet` تبدأ خريطة، والجذر المفرد يرمي خطأ.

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

الجذر الخريطة يعطي `EnumerableMap` والجذر القائمة يعطي `EnumerableList`، بقاعدة القائمة أو الخريطة أعلاه. والنتيجة للقراءة فقط، والمدخل لا يتغير، وكل فرع لم يُلمس هو الكائن نفسه الموجود في المدخل. والجذر `null` يبدأ خريطة. والجذر المفرد، أو نجمة تصادف قيمة مفردة، يرمي `PATH_SET_CONFLICT`.

### املأ حيث يغيب فقط { #fill-only-where-missing }

تكتب `dataFill` قيمة فقط حيث يغيب المقطع الأخير، وتُبقي كل قيمة موجودة. و`null` المخزّنة و`0` والنص الفارغ و`false` والقائمة الفارغة والخريطة الفارغة كلها تُعدّ موجودة، فلا يُستبدل شيء منها. ومع `*` تذهب القيمة إلى العناصر التي ينقصها المفتاح فقط:

=== "Java"

    ```java
    Map<String, Object> first = new LinkedHashMap<>();
    first.put("name", "Ada");
    first.put("status", "active");
    first.put("secret", "x");
    Map<String, Object> second = new LinkedHashMap<>();
    second.put("name", "Grace");
    second.put("secret", "y");
    List<Object> rows = Arrays.asList(first, second);

    Object filled = Arr.dataFill(rows, "*.status", "new");
    // [{name=Ada, status=active, secret=x}, {name=Grace, secret=y, status=new}]
    ```

=== "Kotlin"

    ```kotlin
    val rows = listOf(
        mapOf("name" to "Ada", "status" to "active", "secret" to "x"),
        mapOf("name" to "Grace", "secret" to "y"),
    )
    val filled = Arr.dataFill(rows, "*.status", "new")
    // [{name=Ada, status=active, secret=x}, {name=Grace, secret=y, status=new}]
    ```

قواعد `dataFill`:

- النجمة `*` مقطعًا أخيرًا لا تكتب شيئًا.
- الأب المفقود يُنشأ خريطة فارغة. وهذا يُعدّ كتابة، حتى حين لا يُكتب المقطع الأخير بعدها.
- القيمة المفردة أو `null` المخزّنة في طريق المسار ترمي `PATH_SET_CONFLICT`، ولا يتغير شيء. هنا `app.name` تحمل النص `Diwan`، فالملء تحتها يفشل:

=== "Java"

    ```java
    Arr.dataFill(config, "app.name.first", "D"); // throws PATH_SET_CONFLICT
    ```

=== "Kotlin"

    ```kotlin
    Arr.dataFill(config, "app.name.first", "D") // throws PATH_SET_CONFLICT
    ```

- نسخة القيمة الواحدة نفسها تقع في كل عنصر ينقصه المفتاح، فمرّر قيمة غير قابلة للتغيير حين يجب ألا تتشاركها العناصر.
- حين لا ينقص شيء لا يُكتب شيء: النتيجة هي الجذر نفسه للعقدة التي نسختها المكتبة، ونسخة للقراءة فقط لـ`Map` أو `List` عاديتين، و`null` للجذر `null`.

النتيجة للقراءة فقط والمدخل لا يتغير، كما في `dataSet`.

### احذف بـ`*` { #remove-with }

تحذف `dataForget` القيمة عند المقطع الأخير. و`null` المخزّنة تُحذف كأي قيمة أخرى. ومع `*` وبعدها مقاطع أخرى، يُطبَّق باقي المسار على كل عنصر:

=== "Java"

    ```java
    Object cleaned = Arr.dataForget(rows, "*.secret");
    // [{name=Ada, status=active}, {name=Grace}]
    // rows is unchanged: [{name=Ada, status=active, secret=x}, {name=Grace, secret=y}]
    ```

=== "Kotlin"

    ```kotlin
    val cleaned = Arr.dataForget(rows, "*.secret")
    // [{name=Ada, status=active}, {name=Grace}]
    // rows is unchanged: [{name=Ada, status=active, secret=x}, {name=Grace, secret=y}]
    ```

حذف عنصر من قائمة يُنزل العناصر التالية موضعًا واحدًا، فتبقى القائمة قائمة بلا ثقب:

=== "Java"

    ```java
    Map<String, Object> lists = new LinkedHashMap<>();
    lists.put("tags", Arrays.asList("a", "b", "c"));

    Object removed = Arr.dataForget(lists, "tags.0"); // {tags=[b, c]}
    Arr.dataGet(removed, "tags.1", null);             // c, it was at index 2
    ```

=== "Kotlin"

    ```kotlin
    val lists = mapOf("tags" to listOf("a", "b", "c"))
    val removed = Arr.dataForget(lists, "tags.0") // {tags=[b, c]}
    Arr.dataGet(removed, "tags.1", null)          // c, it was at index 2
    ```

لا ترمي `dataForget` أبدًا بسبب البنية. لا يُحذف شيء ولا يُرفع خطأ في هذه الحالات: جذر `null` أو مفرد، وقيمة مفردة أو `null` مخزّنة في وسط المسار، ومفتاح مفقود، وفهرس قائمة بعد النهاية أو ليس فهرسًا قانونيًا، ونجمة `*` مقطعًا أخيرًا. والعنصر الذي ليس خريطة ولا قائمة، أو الذي لا يجد فيه باقي المسار شيئًا، يبقى كما هو. وفي هذه الحالة تكون النتيجة هي الجذر نفسه للعقدة التي نسختها المكتبة، ونسخة للقراءة فقط لـ`Map` أو `List` عاديتين، و`null` للجذر `null`، والقيمة المفردة نفسها للجذر المفرد.

### مفاتيح فيها نقاط { #keys-that-contain-dots }

نص المسار يُقسَّم دائمًا عند كل نقطة. ولتسمية مفتاح فيه نقطة، مرّر المقاطع في `List<String>`. يُستعمل كل مقطع كما هو، في `dataGet` و`dataSet` و`dataFill` و`dataForget`:

=== "Java"

    ```java
    Map<String, Object> root = new LinkedHashMap<>();
    root.put("a.b", "dotted");
    Object value = Arr.dataGet(root, List.of("a.b"), null); // dotted
    Object written = Arr.dataSet(root, List.of("a.b"), "new");
    // {a.b=new}
    ```

=== "Kotlin"

    ```kotlin
    val root = mapOf("a.b" to "dotted")
    val value = Arr.dataGet(root, listOf("a.b"), null) // dotted
    val written = Arr.dataSet(root, listOf("a.b"), "new")
    // {a.b=new}
    ```

تأخذ `dataFill` و`dataForget` قائمة المقاطع بالطريقة نفسها. هنا المفتاح المسطّح `a.b` والمفتاح المتداخل `a` ثم `b` يعيشان جنبًا إلى جنب، وقائمة المقاطع تسمّي المفتاح المسطّح فقط:

=== "Java"

    ```java
    Map<String, Object> flat = new LinkedHashMap<>();
    flat.put("a.b", "dotted");
    flat.put("a", Map.of("b", "nested"));

    Object gone = Arr.dataForget(flat, List.of("a.b"));    // {a={b=nested}}
    Object kept = Arr.dataFill(flat, List.of("a.b"), "new"); // {a.b=dotted, a={b=nested}}
    ```

=== "Kotlin"

    ```kotlin
    val flat = mapOf("a.b" to "dotted", "a" to mapOf("b" to "nested"))
    val gone = Arr.dataForget(flat, listOf("a.b"))      // {a={b=nested}}
    val kept = Arr.dataFill(flat, listOf("a.b"), "new") // {a.b=dotted, a={b=nested}}
    ```

الملء لا يغيّر شيئًا لأن `a.b` موجود أصلًا، فـ`kept` نسخة للقراءة فقط مساوية لـ`flat`.

قائمة المقاطع الفارغة ترمي `DiwanCollectionsException` بالرمز `EMPTY_PATH`. وتقرأ الرسالة `diwan.collections.EMPTY_PATH: dataGet segments must not be empty`. والمقطع `null` يرمي `NullPointerException`.

في Kotlin مرّر مسارًا محدَّد النوع. فالاستدعاء `Arr.dataGet(root, null, null)` لا يُترجَم، لأن `null` يناسب الصيغتين `String` و`List<String>` معًا.

### لا مفتاح اسمه `*` { #no-key-named }

المقطع المساوي لـ`*` هو النجمة دائمًا. ولا طريقة لتسمية مفتاح حرفي `*`.

## انسخ الشجرة كلها واحمِها { #copy-and-guard-a-whole-tree }

`deepCopy` و`deepUnmodifiable` تعملان على كل خريطة وقائمة في الشجرة. وكلتاهما تأخذ `Map` أو `List` جذرًا.

النسخة التي للقراءة فقط من `EnumerableMap.of` تنسخ مستوى واحدًا فقط، فتبقى الخريطة المتداخلة مشتركة مع المصدر:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Object> db = new LinkedHashMap<>();
    db.put("host", "local");
    Map<String, Object> source = new LinkedHashMap<>();
    source.put("db", db);

    Map<String, Object> view = EnumerableMap.of(source);
    db.put("host", "remote");
    Arr.get(view, "db.host", null); // remote: the nested map is shared
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val db = mutableMapOf("host" to "local")
    val source = mapOf("db" to db)

    val view = EnumerableMap.of(source)
    db["host"] = "remote"
    Arr.get(view, "db.host", null) // remote: the nested map is shared
    ```

`deepCopy` تنسخ فقط. كل خريطة تصبح `LinkedHashMap` جديدة وكل قائمة `ArrayList` جديدة، فيمكن تغيير النتيجة في كل مستوى:

=== "Java"

    ```java
    Map<String, Object> copy = Arr.deepCopy(source);
    db.put("host", "other");
    Arr.get(copy, "db.host", null);   // remote: the copy has its own maps

    Map<String, Object> copiedDb = (Map<String, Object>) copy.get("db");
    copiedDb.put("host", "test");     // the copy can be changed
    Arr.get(source, "db.host", null); // other
    ```

=== "Kotlin"

    ```kotlin
    val copy = Arr.deepCopy(source)
    db["host"] = "other"
    Arr.get(copy, "db.host", null)   // remote: the copy has its own maps

    val copiedDb = copy["db"] as MutableMap<String, Any?>
    copiedDb["host"] = "test"        // the copy can be changed
    Arr.get(source, "db.host", null) // other
    ```

`deepUnmodifiable` تحمي فقط. تضع غلافًا للقراءة فقط على الجذر، وعلى كل خريطة أو قائمة متداخلة حين تقرؤها. وهي لا تنسخ شيئًا، فيظهر فيها أي تغيير لاحق على المصدر:

=== "Java"

    ```java
    EnumerableMap<String, Object> guarded = Arr.deepUnmodifiable(source);
    Map<String, Object> guardedDb = (Map<String, Object>) guarded.get("db");
    guardedDb.put("host", "x");        // throws UnsupportedOperationException

    db.put("host", "later");
    Arr.get(guarded, "db.host", null); // later: a source change shows through
    ```

=== "Kotlin"

    ```kotlin
    val guarded = Arr.deepUnmodifiable(source)
    val guardedDb = guarded["db"] as MutableMap<String, Any?>
    guardedDb["host"] = "x"          // throws UnsupportedOperationException

    db["host"] = "later"
    Arr.get(guarded, "db.host", null) // later: a source change shows through
    ```

لشجرة للقراءة فقط لا تصلها التغييرات اللاحقة، مرّر النسخة إلى `deepUnmodifiable`:

=== "Java"

    ```java
    EnumerableMap<String, Object> safe = Arr.deepUnmodifiable(Arr.deepCopy(source));
    db.put("host", "newest");
    Arr.get(safe, "db.host", null); // later
    ```

=== "Kotlin"

    ```kotlin
    val safe = Arr.deepUnmodifiable(Arr.deepCopy(source))
    db["host"] = "newest"
    Arr.get(safe, "db.host", null) // later
    ```

لتعديل البيانات أولًا: غيّر النسخة، ثم احمِها، ثم اقرأ من الشجرة المحمية. ولا تغيّر `x` بعد ذلك، لأن `y` تقرأ منها:

=== "Java"

    ```java
    Map<String, Object> x = Arr.deepCopy(source);
    ((Map<String, Object>) x.get("db")).put("port", 5432); // change the copy

    EnumerableMap<String, Object> y = Arr.deepUnmodifiable(x); // then guard it
    Arr.get(y, "db.port", null);      // 5432, read from the guarded tree
    Arr.has(source, "db.port");       // false
    ```

=== "Kotlin"

    ```kotlin
    val x = Arr.deepCopy(source)
    (x["db"] as MutableMap<String, Any?>)["port"] = 5432 // change the copy

    val y = Arr.deepUnmodifiable(x) // then guard it
    Arr.get(y, "db.port", null)     // 5432, read from the guarded tree
    Arr.has(source, "db.port")      // false
    ```

الحدود:

- لا يُنسخ ولا يُحمى إلا `Map` و`List`. أما `Set` والمصفوفة وكل كائن آخر فيبقى الكائن نفسه، ويمكن تغييره. والمفاتيح أيضًا هي الكائنات نفسها.
- في النسخة تصبح الخريطة المرتّبة `LinkedHashMap` عادية. تحتفظ بترتيب المصدر، ويذهب المفتاح الجديد إلى الآخر.
- الخريطة أو القائمة التي يُوصَل إليها مرتين تكون خريطة أو قائمة واحدة في النسخة، والشجرة التي تحتوي نفسها تعطي نسخة تحتوي نفسها.
- قراءتان لقيمة متداخلة واحدة من شجرة محمية متساويتان، لكنهما قد لا تكونان الكائن نفسه.
- `hashCode` و`equals` و`toString` لشجرة تحتوي نفسها قد تسبب فيضان المكدس (stack overflow).
- في الشجرة المحمية تكتب `toPrettyJson()` كل خريطة أو قائمة متداخلة في سطر واحد.

## ما لا يُقدَّم { #what-is-not-offered }

- لا وصول إلى الكائنات. المسار يعبر الخرائط والقوائم فقط، ولا يعبر دوال الجلب أو حقول كائن أبدًا.
- لا قيمة بديلة من نوع `Supplier`. القيمة البديلة قيمة عادية ولا تُستدعى أبدًا.
- لا نوع بيانات جديد تحتاج إلى التحويل إليه. الدوال تأخذ `Map` و`List` العاديتين اللتين عندك.

## الأخطاء { #errors }

| الرمز | متى |
|---|---|
| `PATH_VALUE_TYPE_MISMATCH` | تجد `getAs` قيمة ليست نسخة من الصنف المطلوب. |
| `EMPTY_PATH` | تأخذ `dataGet` أو `dataSet` أو `dataFill` أو `dataForget` قائمة مقاطع فارغة. |
| `PATH_MALFORMED` | مسار `String` فارغ أو فيه مقطع فارغ. |
| `PATH_SET_CONFLICT` | كتابة أو ملء يصادف قيمة لا تستطيع الكتابة فيها، أو فهرس قائمة بعد النهاية. |
| `PATH_KEY_NOT_SEGMENT` | تصادف `dot` أو `undot` مفتاحًا `null` أو غير `String` أو فارغًا أو فيه نقطة. |
| `PATH_CYCLE` | تصادف `dot` خريطة أو قائمة تحوي نفسها. |

لا يحمل أي خطأ إلا اسم العضو وموضعًا أو عمقًا وأسماء أصناف، ولا مفتاحًا ولا نص المسار ولا قيمة أبدًا. والوسيط `null` يرمي `NullPointerException` باسم المعامل. كل الرموز موصوفة في [رموز الأخطاء](../reference/error-codes.md).

## أمان الخيوط { #thread-safety }

كل عضو دالة ساكنة لا تحتفظ بحالة. ونتيجة الكتابة أو `dot` أو `undot` لا تتغير بعد بنائها، فيمكنك مشاركتها بين الخيوط متى نُشرت نشرًا آمنًا. والفرع المشترك مع المدخل آمن للخيوط بقدر أمان المدخل. ونتيجة `deepCopy` قابلة للتغيير، فاحمِ تغييراتك عليها بنفسك. ونتيجة `deepUnmodifiable` تقرأ من مصدرها، فأمانها للخيوط بقدر أمان المصدر فقط.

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
| `dataFill(root, path, value)` | نسخة فيها القيمة مكتوبة حيث يغيب المقطع الأخير فقط، مع `*`. `Object` |
| `dataFill(root, segments, value)` | الشيء نفسه، بالمقاطع كما هي. `Object` |
| `dataForget(root, path)` | نسخة بلا المدخل، مع `*`. `Object` |
| `dataForget(root, segments)` | الشيء نفسه، بالمقاطع كما هي. `Object` |
| `deepCopy(root)` | نسخة قابلة للتغيير من كل خريطة وقائمة. `Map<K, Object>` / `List<Object>` |
| `deepUnmodifiable(root)` | غلاف للقراءة فقط على الشجرة، بلا نسخ. `EnumerableMap<K, Object>` / `EnumerableList<Object>` |
