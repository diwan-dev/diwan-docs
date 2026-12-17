# Diwan Collections

تقدّم Diwan Collections قوائم وتسلسلات للقراءة فقط تتحوّل إلى مجموعات JDK عادية حين تحتاجها. ولا تعتمد إلا على الـ JDK وعلى diwan-contracts.

## الأنواع { #types }

الأنواع العامة، كلها في الحزمة `org.aristonis.diwan.collection`:

| النوع | ما هو |
|---|---|
| [`EnumerableList<T>`](lists.md) | قائمة `List` للقراءة فقط، وهي `Enumerable` أيضًا، فيها دوال إنشاء (factories) ودوال بحث. |
| [`EnumerableMap<K, V>`](keyed.md) | خريطة `Map` للقراءة فقط تحفظ ترتيب مصدرها، فيها عمليات مفتاحية. |
| [`Enumerable<T>`](custom-lists.md#enumerable) | تسلسل للقراءة فقط يتحوّل إلى قائمة أو مجموعة (set) أو خريطة (map). |
| [`AbstractEnumerableList<T>`](custom-lists.md#abstractenumerablelist) | صنف أساس لقائمة `EnumerableList` خاصة بك للقراءة فقط. |
| [`ItemNotFoundException`](error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين لا يجد البحث أي عنصر. |
| [`MultipleItemsFoundException`](error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين تجد `sole` أكثر من عنصر. |
| [`DiwanCollectionsException`](error-codes.md) | أصل الأخطاء التي ترميها الحزمة عن قصد. |
| [`DiwanCollectionsErrorCode`](error-codes.md) | رموز أخطاء الحزمة. |
| [`SortDirection`](lists.md) | اتجاه `sortBy` و`sortKeys`: `ASC` أو `DESC`. |
| [`Partition<T>`](lists.md) | نتيجة `partition`: العناصر التي نجحت والعناصر التي فشلت. |
| [`Arr`](paths.md) و `EnumerableList.wrap` | دوال المسارات: يقرأ `Arr` القيم ويكتبها ويحذفها بمسار نقطي في الخرائط والقوائم المتداخلة، و`wrap` يضع قيمة واحدة في قائمة. |

يُرجع `groupBy` قيمة من نوع [`EnumerableMap<K, V>`](keyed.md)، وهي خريطة للقراءة فقط تكون فيها المجموعات قيمًا من نوع `EnumerableList`.

مثال قصير:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.EnumerableMap;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    EnumerableMap<Integer, EnumerableList<String>> byLength = names.groupBy(String::length);
    String grace = names.sole(n -> n.startsWith("G"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val byLength: Map<Int, List<String>> = names.groupBy { it.length }
    val grace = names.sole { it.startsWith("G") }
    ```

بحث عن مسار باستخدام `Arr`:

=== "Java"

    ```java
    import java.util.HashMap;
    import java.util.Map;
    import org.aristonis.diwan.collection.Arr;

    Map<String, Object> app = new HashMap<>();
    app.put("name", "Diwan");
    Map<String, Object> config = new HashMap<>();
    config.put("app", app);
    Object name = Arr.get(config, "app.name", null);       // Diwan
    Object host = Arr.get(config, "app.host", "localhost"); // localhost
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.Arr

    val config = mapOf("app" to mapOf("name" to "Diwan"))
    val name = Arr.get(config, "app.name", null)           // Diwan
    val host = Arr.get(config, "app.host", "localhost")    // localhost
    ```

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ثبّت الحزمة وأضف الوحدة (module).
- [القوائم](lists.md): أنشئ قائمة للقراءة فقط، وحوّلها، وابحث عن عناصر فيها.
- [قوائم مخصّصة](custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
- [JSON](json.md): اكتب قائمة أو خريطة بصيغة JSON باستخدام `toJson()` و`toPrettyJson()`.
- [وكلاء الذكاء الاصطناعي](ai/index.md): أعطِ الـ agent عندك قواعد Diwan Collections ومهاراتها.

## المصدر { #source }

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
