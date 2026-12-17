# البدء

تضيف هذه الصفحة Diwan Collections إلى مشروعك.

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-collections:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-collections:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-collections</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

تعتمد الحزمة على `diwan-contracts` فقط، ويجلبها Gradle وMaven معها. تجلبها Diwan Database معها، فلا تضيفها بنفسك إلا حين يستعملها كودك دون Diwan Database.

## الوحدات (Modules) { #modules }

على مسار الوحدات (module path) اسم الوحدة `org.aristonis.diwan.collection`. اطلبها في `module-info.java`:

```java
module com.example.app {
    requires org.aristonis.diwan.collection;
}
```

تصدّر الوحدة خمس حزم: `org.aristonis.diwan.collection` (الأنواع الأساسية والاستثناء الجذر)، و`org.aristonis.diwan.collection.exception` (الأخطاء المحدّدة)، و`org.aristonis.diwan.collection.list` (الصنف الأساس للقوائم و`Partition`)، و`org.aristonis.diwan.collection.path` (أداة `Arr`)، و`org.aristonis.diwan.collection.json` (مُرمِّز JSON الصارم). وعلى مسار الأصناف (class path) لا يلزم شيء آخر.

## المتطلبات { #requirements }

- Java 17 أو أحدث وقت التشغيل. ملف الـ JAR مبني بـ bytecode عادي لـ Java 17.
- تطبيقات سطح المكتب والخوادم على Java 17 أو أحدث، ومنها تطبيقات Spring.
- Android 9 (API 28) أو أحدث.
- يستطيع كود Kotlin استدعاء كل نوع وكل دالة.

## الخطوات التالية { #next-steps }

- [القوائم](guides/lists.md): أنشئ قائمة للقراءة فقط، وحوّلها، وابحث عن عناصر فيها.
