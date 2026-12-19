# الأخطاء

كل خطأ ترميه حزمة collections عن قصد هو `DiwanCollectionsException`، وهو بدوره `DiwanException`. لكل رمز خطأ صنف استثناء خاص به، فتلتقط الصنف الذي يسمّي الحالة. والتقط `DiwanCollectionsException` لأي خطأ في collections، أو `DiwanException` لأي خطأ في Diwan. و`DiwanCollectionsException` مجرد (abstract) ولا يُرمى بنفسه أبدًا. ويأتي الرمز والنوع والسياق من الأساس المشترك: `errorCode()` تعيد الرمز، و`errorCode().code()` نصه الكامل، و`context()` القيم التي يعلنها الرمز.

## أين توجد { #where-they-live }

| النوع | الحزمة | يحمل |
|---|---|---|
| `DiwanCollectionsException` | `org.aristonis.diwan.collection` | أساس كل أخطاء collections. |
| `DiwanCollectionsErrorCode` | `org.aristonis.diwan.collection` | الرموز، وكلها تبدأ بـ `diwan.collections.`. |
| `DiwanCollectionsItemNotFoundException` و`DiwanCollectionsRangeTooLargeException` وصنف لكل رمز آخر | `org.aristonis.diwan.collection.exception` | لكل رمز صنفه الخاص هنا. وصفحة [رموز الأخطاء](reference/error-codes.md) تذكر صنف كل رمز. |

كل صنف استثناء يمتد من `DiwanCollectionsException`، فيشملها كلها `catch` على النوع الأساس. التقط الصنف المحدد أولًا حين تعالج حالة واحدة على حدة.

## التقط خطأ { #catch-an-error }

التقط صنف الحالة التي تعالجها، والنوع الأساس لما سواها:

=== "Java"
    ```java
    import org.aristonis.diwan.collection.DiwanCollectionsException;
    import org.aristonis.diwan.collection.EnumerableList;
    import org.aristonis.diwan.collection.exception.DiwanCollectionsRangeTooLargeException;

    try {
        EnumerableList.range(0, Integer.MAX_VALUE);
    } catch (DiwanCollectionsRangeTooLargeException e) {
        // handle this one case
    }

    try {
        EnumerableList.make(1, 2, 3).sole();
    } catch (DiwanCollectionsException e) {
        Object count = e.context().get("count"); // 3, for logs
    }
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.collection.DiwanCollectionsException
    import org.aristonis.diwan.collection.EnumerableList
    import org.aristonis.diwan.collection.exception.DiwanCollectionsRangeTooLargeException

    try {
        EnumerableList.range(0, Int.MAX_VALUE)
    } catch (e: DiwanCollectionsRangeTooLargeException) {
        // handle this one case
    }

    try {
        EnumerableList.make(1, 2, 3).sole()
    } catch (e: DiwanCollectionsException) {
        val count = e.context()["count"]  // 3
    }
    ```

## اقرأ رمزًا { #read-a-code }

يلتقط العملاء الأصناف. و`errorCode()` و`context()` للسجلات: `errorCode().code()` تعيد نص الرمز الكامل، مثل `diwan.collections.MULTIPLE_ITEMS_FOUND`، و`context()` القيم التي يعلنها الرمز. لكل رمز نوع، `data` أو `usage` أو `environment` (بيئة: فشل من خارج الحزمة لا تصلحه إعادة المحاولة، مثل مصدر يفشل في الإغلاق)، ويعلن مفاتيح السياق التي يملؤها. قيم السياق أعداد أو أسماء، ولا تكون أبدًا عنصرًا من القائمة. وقائمة الرموز كاملة، مع العملية التي ترمي كل رمز، في صفحة [رموز الأخطاء](reference/error-codes.md).

## أخطاء تبقى من أنواع JDK { #errors-that-stay-jdk-types }

بعض حالات الفشل تبقى بالنوع القياسي لأنها من عقد `java.util.List` أو من فحوص الوسائط البسيطة. وهي مذكورة في صفحة [رموز الأخطاء](reference/error-codes.md#errors-that-stay-jdk-types).
