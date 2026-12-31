# الاختبار (Testing) { #testing }

تعطي `diwan-validation-testing` تأكيدات (assertions) على نتيجة المدقق. تعمل مع أي إطار اختبار: التأكيد الفاشل يرمي `AssertionError` عادية، ولا تحتاج أي مكتبة اختبار أخرى.

## إضافة الوحدة { #add }

أضفها إلى نطاق الاختبار فقط. وهي تجلب Diwan Validation معها.

=== "Gradle (Kotlin)"
    ```kotlin
    dependencies {
        testImplementation("org.aristonis:diwan-validation-testing:0.1.0")
    }
    ```
=== "Gradle (Groovy)"
    ```groovy
    dependencies {
        testImplementation 'org.aristonis:diwan-validation-testing:0.1.0'
    }
    ```
=== "Maven"
    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-validation-testing</artifactId>
      <version>0.1.0</version>
      <scope>test</scope>
    </dependency>
    ```

على مسار الوحدات (module path)، اسم الوحدة `org.aristonis.diwan.validation.testing`.

## تأكيد النتيجة { #assert }

تبدأ `ValidationAssert.assertThat(validator)` التأكيدات. أولها يشغّل القواعد، وما يليه يقرأ النتيجة نفسها. وهي تتسلسل:

=== "Java"
    ```java
    import static org.aristonis.diwan.validation.testing.ValidationAssert.assertThat;

    import java.util.LinkedHashMap;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.validation.ValidationRule;
    import org.aristonis.diwan.validation.Rules;
    import org.aristonis.diwan.validation.ValidatorFactory;

    Map<String, List<ValidationRule>> rules = new LinkedHashMap<>();
    rules.put("email", List.of(Rules.required()));
    rules.put("age", List.of(Rules.required()));

    assertThat(new ValidatorFactory().make(Map.of("name", "Ali"), rules))
            .fails()
            .hasErrorCount(2)
            .hasError("email")
            .hasFailedRule("age", "required");
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.Rules
    import org.aristonis.diwan.validation.ValidatorFactory
    import org.aristonis.diwan.validation.testing.ValidationAssert.assertThat

    val rules = mapOf(
        "email" to listOf(Rules.required()),
        "age" to listOf(Rules.required()),
    )

    assertThat(ValidatorFactory().make(mapOf("name" to "Ali"), rules))
        .fails()
        .hasErrorCount(2)
        .hasError("email")
        .hasFailedRule("age", "required")
    ```

| التأكيد | ينجح حين |
|---|---|
| `passes()` | لم تفشل أي قاعدة |
| `fails()` | فشلت قاعدة |
| `hasError(field)` | للحقل خطأ |
| `hasErrorCount(count)` | عدد الأخطاء `count` بالضبط، محسوبًا أخطاءً لا حقولًا |
| `hasFailedRule(field, ruleName)` | فشلت تلك القاعدة على الحقل، وقد تكون فشلت غيرها أيضًا |

الحقل مسار محدد، مثل `lines.0.qty`: لا تُوسَّع `*`. والاستثناء أو الخطأ الذي ترميه قاعدة يصل إلى الاختبار كالكائن نفسه.

## نص الفشل { #text }

يقول النص ما كان متوقعًا ويسرد الحقول الفاشلة مع أسماء قواعدها، أول 20 حقلًا على الأكثر. ولا يحمل أبدًا قيمة إدخال ولا رسالة قاعدة، فلا يُظهر سجل الاختبار كلمة مرور:

=== "Java"
    ```java
    try {
        assertThat(new ValidatorFactory().make(Map.of("name", "Ali"), rules)).passes();
    } catch (AssertionError failure) {
        failure.getMessage();
        // Expected the validator to pass, but these fields failed: email [required]; age [required]
    }
    ```
=== "Kotlin"
    ```kotlin
    try {
        assertThat(ValidatorFactory().make(mapOf("name" to "Ali"), rules)).passes()
    } catch (failure: AssertionError) {
        failure.message
        // Expected the validator to pass, but these fields failed: email [required]; age [required]
    }
    ```

## بجانب AssertJ { #assertj }

لدى AssertJ ‏`assertThat` أيضًا. استورد الاثنتين بالاسم لا بـ `*`، فيختار المترجم حسب نوع الوسيط. أو اكتب اسم الصنف، `ValidationAssert.assertThat(validator)`:

=== "Java"
    ```java
    import static org.aristonis.diwan.validation.testing.ValidationAssert.assertThat;
    import static org.assertj.core.api.Assertions.assertThat;
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.validation.testing.ValidationAssert.assertThat
    import org.assertj.core.api.Assertions.assertThat
    ```
