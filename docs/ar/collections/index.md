# Diwan Collections

تقدّم Diwan Collections قوائم وتسلسلات للقراءة فقط تتحوّل إلى مجموعات JDK عادية حين تحتاجها. ولا تعتمد إلا على الـ JDK وعلى diwan-contracts.

## الأنواع { #types }

في الإصدار 0.1.0 خمسة أنواع، كلها في الحزمة `org.aristonis.diwan.collection`:

| النوع | ما هو |
|---|---|
| [`EnumerableList<T>`](lists.md) | قائمة `List` للقراءة فقط، وهي `Enumerable` أيضًا، فيها دوال إنشاء (factories) ودوال بحث. |
| [`Enumerable<T>`](custom-lists.md#enumerable) | تسلسل للقراءة فقط يتحوّل إلى قائمة أو مجموعة (set) أو خريطة (map). |
| [`AbstractEnumerableList<T>`](custom-lists.md#abstractenumerablelist) | صنف أساس لقائمة `EnumerableList` خاصة بك للقراءة فقط. |
| [`ItemNotFoundException`](error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين لا يجد البحث أي عنصر. |
| [`MultipleItemsFoundException`](error-codes.md) | نوع `DiwanCollectionsException`، يُرمى حين تجد `sole` أكثر من عنصر. |

مثال قصير:

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.collection.EnumerableList;

    EnumerableList<String> names = EnumerableList.make("Ada", "Grace", "Alan");
    Map<Integer, List<String>> byLength = names.groupBy(String::length);
    String grace = names.sole(n -> n.startsWith("G"));
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.EnumerableList

    val names = EnumerableList.make("Ada", "Grace", "Alan")
    val byLength: Map<Int, List<String>> = names.groupBy { it.length }
    val grace = names.sole { it.startsWith("G") }
    ```

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ثبّت الحزمة وأضف الوحدة (module).
- [القوائم](lists.md): أنشئ قائمة للقراءة فقط، وحوّلها، وابحث عن عناصر فيها.
- [قوائم مخصّصة](custom-lists.md): اصنع `Enumerable` أو `EnumerableList` خاصًّا بك.
- [وكلاء الذكاء الاصطناعي](ai/index.md): أعطِ الـ agent عندك قواعد Diwan Collections ومهاراتها.

## المصدر { #source }

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
