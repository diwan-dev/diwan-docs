# القواعد

هذه قواعد `ai/AGENTS.md`، لكل قاعدة سببها والصفحة التي تشرحها.

## افعل دائمًا { #always }

| القاعدة | السبب | اقرأ |
|---|---|---|
| عامل كل `EnumerableList` على أنها للقراءة فقط. انسخها إلى قائمة جديدة لتغيير البيانات. | كل دالة تغيير ترمي `UnsupportedOperationException`. | [القوائم](../lists.md#read-it) |
| توقّع أن تعيد `toList` و`toSet` و`toMap` و`groupBy` نسخًا غير قابلة للتعديل. | هي نسخ جديدة لا عروض حيّة، فلا يظهر فيها تغيير لاحق على المصدر. | [القوائم](../lists.md#read-it) |
| استعمل `findFirst` و`findLast` و`lastWhere` حين يكون غياب التطابق نتيجة عادية، و`firstOrFail` أو `sole` حين يكون خطأ. | المجموعة الأولى تعيد `Optional` فارغًا، والثانية ترمي استثناء. | [القوائم](../lists.md#find-items) |
| التقط `ItemNotFoundException` و`MultipleItemsFoundException`. | كلاهما غير مفحوص (unchecked)، فلا يذكّرك المترجم بهما. وتقول `getCount()` كم عنصرًا وجدت `sole`. | [القوائم](../lists.md#errors) |
| مرّر اختبارًا أو دالة غير `null`. | تمرير `null` يرمي `NullPointerException`. | [القوائم](../lists.md#find-items) |
| في Kotlin استعمل `firstOrFail` و`sole` و`findFirst` و`lastWhere`. | `first()` و`last()` و`single()` دوال من مكتبة Kotlin القياسية: ترمي على قائمة فارغة `NoSuchElementException` لا استثناءات المكتبة. | [القوائم](../lists.md#from-kotlin) |
| صرّح بـ `RandomAccess` في صنف فرعي من `AbstractEnumerableList` فقط حين تعمل `get` في زمن ثابت. | الكود الذي يرى `RandomAccess` يقرأ القائمة بالموضع داخل الحلقات. | [قوائم مخصّصة](../custom-lists.md#abstractenumerablelist) |
| استورد من `org.aristonis.diwan.collection` فقط. | هي الحزمة الوحيدة التي تصدّرها الوحدة إلى كودك. | [البدء](../getting-started.md#modules) |

## لا تفعل أبدًا { #never }

| القاعدة | السبب | اقرأ |
|---|---|---|
| لا تستورد من `org.aristonis.diwan.collection.internal`. | ليست واجهة عامة. تصدّرها الوحدة لوحدات Diwan database فقط، وقد تتغير في أي إصدار. | [البدء](../getting-started.md#modules) |
| لا تحوّل `EnumerableList` إلى قائمة قابلة للكتابة، ولا تغلّفها لتكتب عبرها. | لا تقبل الكتابة. | [القوائم](../lists.md#read-it) |
| لا تُعِد تعريف دالة تغيير في صنف فرعي من `AbstractEnumerableList`. | هي `final`، فلا يستطيع الصنف الفرعي جعل القائمة قابلة للكتابة. | [قوائم مخصّصة](../custom-lists.md#abstractenumerablelist) |
| لا تعتمد على عودة عنصر `null` داخل `Optional`. | لا يستطيع `Optional` أن يحمل `null`، فتكون النتيجة فارغة. أما `firstOrFail` و`sole` فتعيدان العنصر `null`. | [القوائم](../lists.md#find-items) |
| لا تضع أسرارًا أو بيانات شخصية في issue أو بلاغ. | الـ issues عامة. | [الإبلاغ عن مشكلة](report-issue.md) |
