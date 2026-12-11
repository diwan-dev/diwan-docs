# البدء

تضيف هذه الصفحة Diwan Contracts إلى مشروعك.

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-contracts:0.2.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-contracts:0.2.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts</artifactId>
      <version>0.2.0</version>
    </dependency>
    ```

ليس للحزمة أي اعتماد وقت التشغيل. تضيفها بنفسك فقط حين يطبّق كودك عقدًا أو يقرؤه؛ أما مكتبة Diwan التي تستعملها فتجلبها معها.

## الوحدات (Modules) { #modules }

على مسار الوحدات (module path) اسم الوحدة `org.aristonis.diwan.contracts`. اطلبها في ملف `module-info.java` عندك:

```java
module com.example.app {
    requires org.aristonis.diwan.contracts;
}
```

وعلى مسار الأصناف (class path) لا يلزم شيء آخر.

## المتطلبات { #requirements }

- ‏Java 17 أو أحدث وقت التشغيل. ملف JAR مبني ببايت كود Java 17 عادي.
- تطبيقات سطح المكتب والخوادم على Java 17 أو أحدث، ومنها تطبيقات Spring.
- ‏Android 9 (API 28) أو أحدث.
- يستطيع كود Kotlin أن يطبّق كل عقد ويستدعيه.

## الإعدادات (Config) { #config }

تضم الحزمة `org.aristonis.diwan.contracts.config` الواجهتين `ConfigSource` و`ConfigRepository` والصنف `ConfigValues`. يستعمل كودك الواجهتين الأوليين حين يقرأ الإعدادات أو يطبّق مصدرًا، ويستعين مؤلف المستودع بـ`ConfigValues`. انظر [الإعدادات (Config)](config.md).

مجموعة الاختبار ملف مستقل هو `org.aristonis:diwan-contracts-testing`، وحزمتها `org.aristonis.diwan.contracts.testing`. أضفه إلى مسار الاختبار في مشروعك:

```kotlin
testImplementation("org.aristonis:diwan-contracts-testing:<version>")
```

## الخطوات التالية { #next-steps }

- [Arrayable](arrayable.md): حوّل كائناتك إلى بيانات مفاتيح وقيم بسيطة.
- [الإعدادات (Config)](config.md): اقرأ قيم الإعدادات وطبّق مصدرًا.
