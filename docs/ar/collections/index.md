# Diwan Collections

تقدّم Diwan Collections تسلسلات للقراءة فقط تتحوّل إلى مجموعات JDK عادية حين تحتاجها. ولا تعتمد إلا على الـ JDK.

**قيد العمل:** لم تُنشر Diwan Collections بعد. تكبر هذه الصفحة مع الحزمة.

## الأنواع { #types }

في الإصدار 0.1.0 ثلاثة أنواع، كلها في الحزمة `org.aristonis.diwan.collection`:

- `Enumerable<T>`: تسلسل للقراءة فقط فيه `stream` و`toList` و`toSet` و`toMap` و`groupBy` و`count` و`isEmpty` و`findFirst`.
- `EnumerableList<T>`: قائمة `List` للقراءة فقط، وهي `Enumerable` أيضًا.
- `AbstractEnumerableList<T>`: صنف أساس لـ `EnumerableList`. يقدّم الصنف الفرعي `get(int)` و`size()`، وكل دالة تغيير نهائية (final) وترمي `UnsupportedOperationException`.

## المصدر { #source }

[github.com/diwan-dev/diwan-collections](https://github.com/diwan-dev/diwan-collections)
