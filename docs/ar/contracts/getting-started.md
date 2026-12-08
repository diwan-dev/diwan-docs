# البدء

تضيف هذه الصفحة Diwan Contracts إلى مشروعك.

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-contracts:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-contracts:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

**لم تُنشر بعد:** إلى أن يصل الإصدار 0.1.0 إلى Maven Central، شغّل `./gradlew publishToMavenLocal` في مستودع [diwan-contracts](https://github.com/diwan-dev/diwan-contracts)، وأضف `mavenLocal()` إلى مستودعاتك، واعتمد على `0.1.0-SNAPSHOT`.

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

## الخطوات التالية { #next-steps }

- [Arrayable](arrayable.md): حوّل كائناتك إلى بيانات مفاتيح وقيم بسيطة.
