# Diwan Collections

تقدّم Diwan Collections قوائم وتسلسلات للقراءة فقط تتحوّل إلى مجموعات JDK عادية حين تحتاجها. ولا تعتمد إلا على الـ JDK وعلى diwan-contracts.

## الأنواع { #types }

تقع الأنواع العامة في خمس حزم: تضم `org.aristonis.diwan.collection` الأنواع الأساسية والاستثناء الجذر، وتضم `.exception` الأخطاء المحدّدة، وتضم `.list` الصنف الأساس للقوائم و`Partition`، وتضم `.path` أداة `Arr`، وتضم `.json` مُرمِّز JSON الصارم.

| النوع | ما هو |
|---|---|
| [`EnumerableList<T>`](guides/lists.md) | قائمة `List` للقراءة فقط، وهي `Enumerable` أيضًا، فيها دوال إنشاء (factories) ودوال بحث. |
| [`EnumerableMap<K, V>`](guides/keyed.md) | خريطة `Map` للقراءة فقط تحفظ ترتيب مصدرها، فيها عمليات مفتاحية. |
| [`Enumerable<T>`](guides/custom-lists.md#enumerable) | تسلسل للقراءة فقط يتحوّل إلى قائمة أو مجموعة (set) أو خريطة (map). |
| [`AbstractEnumerableList<T>`](guides/custom-lists.md#abstractenumerablelist) | صنف أساس لقائمة `EnumerableList` خاصة بك للقراءة فقط. |
| [`DiwanCollectionsItemNotFoundException`](reference/error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين لا يجد البحث أي عنصر. |
| [`DiwanCollectionsMultipleItemsFoundException`](reference/error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين تجد `sole` أكثر من عنصر. |
| [`DiwanCollectionsException`](reference/error-codes.md) | أصل الأخطاء التي ترميها الحزمة عن قصد. |
| [`DiwanCollectionsErrorCode`](reference/error-codes.md) | رموز أخطاء الحزمة. |
| [`SortDirection`](guides/lists.md) | اتجاه `sortedBy` و`sortKeys`: `ASC` أو `DESC`. |
| [`Partition<T>`](guides/lists.md) | نتيجة `partition`: العناصر التي نجحت والعناصر التي فشلت. |
| [`Arr`](guides/paths.md) و `EnumerableList.wrap` | دوال المسارات: يقرأ `Arr` القيم ويكتبها ويحذفها بمسار نقطي في الخرائط والقوائم المتداخلة، وينسخ شجرة كاملة أو يحميها من التغيير، و`wrap` يضع قيمة واحدة في قائمة. |

يُرجع `groupBy` قيمة من نوع [`EnumerableMap<K, V>`](guides/keyed.md)، وهي خريطة للقراءة فقط تكون فيها المجموعات قيمًا من نوع `EnumerableList`.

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
    import org.aristonis.diwan.collection.path.Arr;

    Map<String, Object> app = new HashMap<>();
    app.put("name", "Diwan");
    Map<String, Object> config = new HashMap<>();
    config.put("app", app);
    Object name = Arr.get(config, "app.name", null);       // Diwan
    Object host = Arr.get(config, "app.host", "localhost"); // localhost
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.path.Arr

    val config = mapOf("app" to mapOf("name" to "Diwan"))
    val name = Arr.get(config, "app.name", null)           // Diwan
    val host = Arr.get(config, "app.host", "localhost")    // localhost
    ```

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ثبّت الحزمة وأضف الوحدة (module).
- [القوائم](guides/lists.md): أنشئ قائمة للقراءة فقط، وحوّلها، وابحث عن عناصر فيها.
- [قوائم مخصّصة](guides/custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
- [JSON](guides/json.md): اكتب قائمة أو خريطة بصيغة JSON باستخدام `toJson()` و`toPrettyJson()`.
- [التحميل الكسول](guides/lazy.md): عرض كسول (`lazy()`) يقرأ المصدر بقدر ما تحتاجه السلسلة فقط، ويغلق مصدر `AutoCloseable` حين تنتهي السلسلة.
- [وكلاء الذكاء الاصطناعي](../../en/collections/ai/index.md): أعطِ الـ agent عندك قواعد Diwan Collections ومهاراتها.

## المصدر { #source }

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
