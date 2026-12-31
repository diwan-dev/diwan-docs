# البدء

تضيف هذه الصفحة Diwan Contracts إلى مشروعك.

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-contracts:0.4.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-contracts:0.4.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts</artifactId>
      <version>0.4.0</version>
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

مجموعة الاختبار ملف مستقل هو `org.aristonis:diwan-contracts-testing`، وحزمتها الجذر `org.aristonis.diwan.contracts.testing` (فيها `ContractCheck`) وحزمة لكل مجموعة (`config` و`console` و`error` و`support` و`validation`). أضفه إلى مسار الاختبار في مشروعك:

```kotlin
testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
```

## التحقق (Validation) { #validation }

تضم الحزمة `org.aristonis.diwan.contracts.validation` الأنواع `ValidationRule` و`Failures` و`Validator` و`Factory` و`ValidationErrors` و`DiwanContractsValidationException`. يستعملها كودك حين يكتب قاعدة أو يشغّل مدقّقًا على بيانات الإدخال. وتضم الحزمة `org.aristonis.diwan.contracts.support` الواجهة `MessageBag` التي تجمع الرسائل تحت مفاتيح. انظر [التحقق (Validation)](validation.md) و[حقيبة الرسائل (Message bag)](message-bag.md).

في ملف الاختبار نفسه مجموعة لحقيبتك، `new MessageBagContract(MyBag::new).verifyAll()`، ومجموعة لمدقّق كلمات المرور المسرَّبة عندك، `new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll()`. ومجموعة لـ `Factory` خاص بك، `new ValidatorContract(MyFactory::new).verifyAll()`، ومجموعة لنواتك، `new KernelContract(factory).verifyAll()`، انظر [Console](console.md#test-your-own-kernel).

## الخطوات التالية { #next-steps }

- [Arrayable](arrayable.md): حوّل كائناتك إلى بيانات مفاتيح وقيم بسيطة.
- [الإعدادات (Config)](config.md): اقرأ قيم الإعدادات وطبّق مصدرًا.
- [التحقق (Validation)](validation.md): اكتب قاعدة واقرأ أخطاء المدقّق.
- [حقيبة الرسائل (Message bag)](message-bag.md): اجمع الرسائل تحت مفاتيح.
