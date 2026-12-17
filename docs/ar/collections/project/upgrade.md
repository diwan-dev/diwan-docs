# دليل الترقية

تسرد هذه الصفحة التغييرات التي يلزم تحديثها عند الانتقال من 0.1.0 إلى الإصدار التالي.

## من 0.1.0 إلى الإصدار التالي

### نقل ثلاثة أنواع إلى حزمة أخرى وإعادة تسمية اثنين منها (تغيير يكسر التوافق)

نُقلت ثلاثة أنواع صدرت في 0.1.0 إلى حزمة جديدة، وأخذ الاستثناءان أيضًا البادئة `DiwanCollections`. السلوك لم يتغير. غيّر سطر الاستيراد، وغيّر اسم الصنف حيث يذكر كودك الاستثناء (مثلًا في `catch`).

| النوع | قبل | بعد |
|---|---|---|
| `AbstractEnumerableList` | `org.aristonis.diwan.collection.AbstractEnumerableList` | `org.aristonis.diwan.collection.list.AbstractEnumerableList` |
| `ItemNotFoundException` | `org.aristonis.diwan.collection.ItemNotFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException` |
| `MultipleItemsFoundException` | `org.aristonis.diwan.collection.MultipleItemsFoundException` | `org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException` |

استبدل سطر الاستيراد القديم بالسطر الجديد. أسطر الاستيراد الجديدة هي:

=== "Java"

    ```java
    import org.aristonis.diwan.collection.list.AbstractEnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException;
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.collection.list.AbstractEnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsItemNotFoundException
    import org.aristonis.diwan.collection.exception.DiwanCollectionsMultipleItemsFoundException
    ```

لا تغييرات أخرى في الاستيراد للأنواع التي صدرت في 0.1.0.
