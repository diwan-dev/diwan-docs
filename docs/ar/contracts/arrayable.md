# Arrayable

‏`Arrayable<K, V>` كائن يستطيع أن يحوّل نفسه إلى بيانات مفاتيح وقيم بسيطة. له دالة واحدة، `toMap()`، تعيد بيانات الكائن على شكل `Map<K, V>`. تستعمله مكتبات Diwan لتحويل أي كائن إلى map دون أن تعرف صنفه.

يقع في الحزمة `org.aristonis.diwan.contracts.support`.

كلمة "Array" في الاسم تعني بيانات بسيطة، لا مصفوفة Java. ليس في `Arrayable` دالة `toArray()` ولا `toList()`؛ الشكل الوحيد الذي يعطيه هو `toMap()`.

## طبّقه { #implement-it }

أعِد بيانات الكائن من `toMap()`:

=== "Java"

    ```java
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.Arrayable;

    public final class Point implements Arrayable<String, Integer> {
        private final int x;
        private final int y;

        public Point(int x, int y) {
            this.x = x;
            this.y = y;
        }

        @Override
        public Map<String, Integer> toMap() {
            return Map.of("x", x, "y", y);
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Arrayable

    class Point(
        private val x: Int,
        private val y: Int,
    ) : Arrayable<String, Int> {

        override fun toMap(): Map<String, Int> {
            return mapOf("x" to x, "y" to y)
        }
    }
    ```

## قواعد `toMap()` { #rules-for-tomap }

- لا تعيد `null` أبدًا. الكائن الذي لا بيانات فيه يعيد map فارغة.
- المفاتيح لا تكون `null` أبدًا. القيم قد تكون `null`.
- لا يعدّل المستدعي الـ map المُعادة.
- وثّق هل الـ map نسخة جديدة أم عرض للقراءة فقط (read-only view) من حالة الكائن.
- القيمة التي هي نفسها `Arrayable` قد تُعاد كما هي. وتحويلها مهمة المستدعي.

الأنواع التي على شكل قائمة لا تطبّق `Arrayable`. فـ `java.util.List` بيانات قائمة بسيطة أصلًا.

## اقرأه { #read-it }

الكود الذي يقبل `Arrayable` يستدعي `toMap()` ويحوّل القيم المتداخلة بنفسه. تحوّل هذه الدالة المساعدة كائنًا وكل قيمة `Arrayable` داخله إلى maps بسيطة:

=== "Java"

    ```java
    import java.util.LinkedHashMap;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.Arrayable;

    static Object toPlain(Object value) {
        if (value instanceof Arrayable<?, ?> arrayable) {
            Map<Object, Object> result = new LinkedHashMap<>();
            arrayable.toMap().forEach((key, nested) -> result.put(key, toPlain(nested)));
            return result;
        }
        return value;
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.Arrayable

    fun toPlain(value: Any?): Any? {
        if (value is Arrayable<*, *>) {
            val result = LinkedHashMap<Any?, Any?>()
            value.toMap().forEach { (key, nested) -> result[key] = toPlain(nested) }
            return result
        }
        return value
    }
    ```

تنسخ الدالة إلى `LinkedHashMap` لأن القيم قد تكون `null`، و`Map.copyOf` يرفض `null`.
