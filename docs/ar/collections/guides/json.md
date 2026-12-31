# JSON

تكتب `EnumerableList` و`EnumerableMap` نفسيهما نص JSON بالدالتين `toJson()` و`toPrettyJson()`. يأتي النص من كاتب مدمج اسمه `StrictJsonEncoder`، يقبل مجموعة مغلقة من أنواع القيم ويفشل بخطأ عند أي نوع آخر. لا يخمّن أبدًا صيغة لنوع لا يعرفه، ولا يحلّل (parse) أي نص.

يطبّق نوعا المجموعة العقد `Jsonable`، فيجوز أن يوجد أحدهما داخل قائمة أو خريطة أو قيمة `Jsonable` أخرى ويكتب نصه هناك. و`StrictJsonEncoder` موجود في الحزمة `org.aristonis.diwan.collection.json` ويطبّق العقد `JsonEncoder`، فيستعمله أي كود دون مجموعة.

## اكتب قائمة أو خريطة { #write-a-list-or-a-map }

تعيد `toJson()` نصًّا مضغوطًا بلا فراغات. وتعيد `toPrettyJson()` القيمة نفسها مُزاحةً.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableList<Object> list = EnumerableList.make("a", 1, true, null);
    String compact = list.toJson();         // ["a",1,true,null]
    String pretty = list.toPrettyJson();
    // [
    //   "a",
    //   1,
    //   true,
    //   null
    // ]

    EnumerableMap<String, Integer> map = EnumerableList.make("x", "y").flip();
    String object = map.toJson();           // {"x":0,"y":1}
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val list = EnumerableList.make<Any?>("a", 1, true, null)
    val compact = list.toJson()         // ["a",1,true,null]
    val pretty = list.toPrettyJson()
    // [
    //   "a",
    //   1,
    //   true,
    //   null
    // ]

    val map = EnumerableList.make("x", "y").flip()
    val obj = map.toJson()              // {"x":0,"y":1}
    ```

تُقرأ العناصر مرة واحدة بالترتيب. والنص لا يغيّر المجموعة.

## اختر المشفّر { #choose-the-encoder }

لكل كتابة صيغة ثانية تأخذ `JsonEncoder`. استعملها لتكتب بمشفّرك أنت، أو لتكتب بالمشفّر المدمج عبر الاستدعاء نفسه.

| العضو | النتيجة |
|---|---|
| `toJson()` | نص مضغوط من `StrictJsonEncoder`. |
| `toPrettyJson()` | نص مُزاح من `StrictJsonEncoder`. |
| `toJson(encoder)` | تستدعي `encoder.encode` وتعيد نصّه. |
| `toPrettyJson(encoder)` | تستدعي `encoder.encodePretty` وتعيد نصّه. |

يستلم المشفّر عرضًا للقراءة فقط للعناصر، لا المجموعة نفسها. وتمرير `null` مشفّرًا يرمي `NullPointerException` بالرسالة `encoder`، قبل قراءة أي عنصر.

=== "Java"

    ```java
    import org.aristonis.diwan.collection.json.StrictJsonEncoder;
    import org.aristonis.diwan.contracts.support.JsonEncoder;

    JsonEncoder encoder = new StrictJsonEncoder();
    EnumerableList<Integer> numbers = EnumerableList.make(1, 2, 3);

    String compact = numbers.toJson(encoder);       // [1,2,3]
    String pretty = numbers.toPrettyJson(encoder);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.json.StrictJsonEncoder

    val encoder = StrictJsonEncoder()
    val numbers = EnumerableList.make(1, 2, 3)

    val compact = numbers.toJson(encoder)       // [1,2,3]
    val pretty = numbers.toPrettyJson(encoder)
    ```

## استعمل الكاتب مباشرة { #use-the-writer-directly }

يكتب `StrictJsonEncoder` أي قيمة من النموذج أدناه، لا المجموعات وحدها. وليس له حقول، فيمكن إنشاء نسخة واحدة ومشاركتها.

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.json.StrictJsonEncoder;

    StrictJsonEncoder encoder = new StrictJsonEncoder();
    Map<String, Object> user = new LinkedHashMap<>();
    user.put("name", "Ada");
    user.put("tags", Arrays.asList("a", "b"));

    String compact = encoder.encode(user);        // {"name":"Ada","tags":["a","b"]}
    String pretty = encoder.encodePretty(user);
    int limit = encoder.maxDepth();               // 512
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.json.StrictJsonEncoder

    val encoder = StrictJsonEncoder()
    val user = linkedMapOf("name" to "Ada", "tags" to listOf("a", "b"))

    val compact = encoder.encode(user)        // {"name":"Ada","tags":["a","b"]}
    val pretty = encoder.encodePretty(user)
    val limit = encoder.maxDepth()            // 512
    ```

## ما يمكن كتابته { #what-can-be-written }

تُفحص القيمة على هذه القائمة بالترتيب، فالقيمة التي هي `Jsonable` و`Map` معًا تكتب نصها هي.

| قيمة Java | JSON |
|---|---|
| `null` | `null` |
| `Jsonable` | النص الذي تعيده `toJson(encoder)` فيها، يوضع كما هو. |
| `Arrayable` | كائن يُبنى من `toMap()` فيها. |
| `Map` بمفاتيح `String` | كائن، بترتيب مكرِّر (iterator) الخريطة نفسها. |
| `List` (ومنها `EnumerableList`) | مصفوفة، بترتيب القائمة. |
| `String` | نص بين علامتي اقتباس. |
| `Boolean` | `true` أو `false`. |
| `Byte` و`Short` و`Integer` و`Long` و`BigInteger` و`BigDecimal` | رقم. |
| `Float` و`Double` | رقم؛ و`NaN` واللانهاية يفشلان. |

كل ما عدا ذلك يفشل بالرمز `JSON_UNSUPPORTED_TYPE`: التعدادات (enums) والمجموعات (sets) والمصفوفات والمحارف والتواريخ وكل صنف آخر. ومفتاح خريطة يساوي `null` أو ليس `String` يفشل بالرمز `JSON_KEY_NOT_STRING`. ويذكر الخطأ اسم الصنف، لا القيمة أبدًا. حوّل مثل هذه القيمة إلى أحد الأنواع أعلاه قبل كتابتها.

تحافظ `LinkedHashMap` على ترتيبها. والخريطة ذات المفتاحين `"0"` و`"1"` تبقى كائنًا، ولا تصير مصفوفة أبدًا.

## الأرقام { #numbers }

يُكتب العدد الصحيح و`BigDecimal` بنص `toString()` الخاص بهما، فيبقى `BigDecimal` ذو الأس الكبير قصيرًا، مثل `1E+3`. ويُكتب `Float` بـ`Float.toString` ولا يُوسَّع إلى `double` أبدًا، فالقيمة `1.1f` تصير `1.1` لا `1.100000023841858`. والأرقام العشرية في `Float` و`Double` تتبع `Float.toString` و`Double.toString` في JDK، فقد تختلف بين إصدارات JDK.

لا يمكن كتابة `NaN` واللانهاية في JSON، ويفشلان بالرمز `JSON_NOT_FINITE`.

## النصوص { #strings }

يهرّب الكاتب علامة الاقتباس والشرطة المائلة العكسية وكل محرف أقل من U+0020:

- `\b` و`\t` و`\n` و`\f` و`\r` تستعمل الصيغة القصيرة.
- كل محرف تحكم آخر يُكتب `\u00xx` بأرقام سداسية عشرية صغيرة، مثل `\u0001`.

وكل ما سوى ذلك يُكتب خامًا: الشرطة المائلة `/` والنص غير ASCII والفاصلان U+2028 وU+2029. والنص الذي فيه بديل (surrogate) منفرد أو معكوس يفشل بالرمز `JSON_INVALID_TEXT`؛ ولا يُستبدل شيء.

!!! warning
    النص بيانات، وليس آمنًا لـHTML. لأن `/` وU+2028 وU+2029 والنص غير ASCII تُكتب خامة، فإن نص JSON الموضوع داخل صفحة HTML أو كتلة `<script>` قد يخرج منها. هرّب النص بنفسك قبل أن تضعه في HTML.

## التنسيق المُزاح { #pretty-layout }

تُزيح `toPrettyJson()` بمسافتين لكل مستوى، وتضع مسافة واحدة بعد كل نقطتين رأسيتين، وتبدأ كل عنصر في سطر خاص، ولا تضيف سطرًا جديدًا في النهاية. والكائن الفارغ يبقى `{}` والمصفوفة الفارغة تبقى `[]`.

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableMap;

    Map<String, Object> source = new LinkedHashMap<>();
    source.put("id", 7);
    source.put("tags", Arrays.asList("a", "b"));
    source.put("empty", new LinkedHashMap<String, Object>());

    String pretty = EnumerableMap.of(source).toPrettyJson();
    // {
    //   "id": 7,
    //   "tags": [
    //     "a",
    //     "b"
    //   ],
    //   "empty": {}
    // }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableMap

    val source = linkedMapOf(
        "id" to 7,
        "tags" to listOf("a", "b"),
        "empty" to linkedMapOf<String, Any?>(),
    )

    val pretty = EnumerableMap.of(source).toPrettyJson()
    // {
    //   "id": 7,
    //   "tags": [
    //     "a",
    //     "b"
    //   ],
    //   "empty": {}
    // }
    ```

يُزيح الكاتب القيم التي يمشي عليها بنفسه فقط: الخرائط والقوائم وقيم `Arrayable`. أما `Jsonable` المتداخلة، ومنها `EnumerableList` أو `EnumerableMap` المتداخلة، فتوضع بنصها المضغوط. ولا يُحلَّل ذلك النص ولا تُعاد إزاحته ولا يُفحص، أيًّا كان المشفّر الذي كتبه، فـ`Jsonable` مخصّصة تعيد JSON غير صالح تضع JSON غير صالح في الناتج.

## الأخطاء { #errors }

يرمي الكاتب أصناف استثناءات JSON من `diwan-contracts`، صنفًا لكل رمز، وكلها ترث `DiwanContractsJsonEncodingException`. ورموزها هي رموز `JSON_*` في العقود؛ انظر [رموز الأخطاء](../reference/error-codes.md#json-writer-errors) لمعرفة صنف كل رمز.

| الرمز | متى |
|---|---|
| `JSON_UNSUPPORTED_TYPE` | قيمة، أو نص `Jsonable` أو خريطة `Arrayable` تساوي `null`، خارج نموذج القيم. مفتاح السياق `type` يحمل اسم الصنف. |
| `JSON_KEY_NOT_STRING` | مفتاح خريطة يساوي `null` أو ليس `String`. مفتاح السياق `type` يحمل اسم الصنف. |
| `JSON_NOT_FINITE` | `Float` أو `Double` قيمته `NaN` أو لانهائية. |
| `JSON_INVALID_TEXT` | نص أو مفتاح فيه بديل (surrogate) منفرد أو معكوس. |
| `JSON_TOO_DEEP` | التداخل يتجاوز حد العمق. مفتاحا السياق `depth` و`limit` يحملان الرقمين. |

وأي استثناء ترميه `toJson` أو `toMap` من كودك يمرّ دون تغيير.

## حد العمق { #depth-limit }

قيمة `maxDepth()` في `StrictJsonEncoder` هي 512. كل خريطة وقائمة وقيمة `Arrayable` متداخلة مستوى واحد؛ ونص `Jsonable` المتداخلة لا يُحسب. والعدّ يُحفظ لكل خيط (thread) ويشترك فيه كل نسخ المشفّر، فالاستدعاء الذي يمرّ بمشفّر آخر يتابع العدّ نفسه. لذلك تفشل المجموعة التي تحوي نفسها بالرمز `JSON_TOO_DEEP` بدل أن تنهار المكدسة (stack overflow).

## أمان الخيوط { #thread-safety }

ليس لـ`StrictJsonEncoder` حقول، فنسخة واحدة آمنة للمشاركة بين الخيوط. وكتابة المجموعة آمنة بقدر أمان مصدرها: قائمة أو خريطة لا يغيّرها أي خيط يمكن كتابتها من عدة خيوط.

## قائمة مسلَّمة تغيّرت { #a-changed-adopted-list }

القائمة المصنوعة بـ`adopt` تقرأ من القائمة التي سلّمتها. فإن تغيّر ذلك المصدر أثناء قراءة `toJson` له، رمت الكتابة `ConcurrentModificationException`. المكرِّر وحلقة for-each في القائمة المسلَّمة فقط يفشلان سريعًا (fail-fast)، والكاتب يقرأ العناصر بالمكرِّر؛ أما `get(index)` و`size()` فلا تفحصان التغيير أبدًا. لا تغيّر قائمة سلّمتها، كما يقول [أنشئ قائمة](lists.md#create-a-list).
