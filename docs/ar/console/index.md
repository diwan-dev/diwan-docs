# Diwan Console

‏Diwan Console هي مكتبة الأوامر في عائلة Diwan. للأمر اسم ومدخلات محددة النوع وجسم، وهو مبني على عقود الأوامر (console) في Diwan Contracts. وهي موجهة للتطبيقات والمكتبات التي تقدّم أوامر.

‏ويشغّل kernel الأوامر بأسمائها، من سطر الأوامر أو من الكود. ويأتي بالأوامر `list` و`help` و`version` و`console:check`. وسطر واحد في `main` يشغّله في الطرفية، حيث يستطيع الأمر أن يكتب الألوان ويسأل ويتوقف بنظافة عند Ctrl+C.

## الأوامر والمدخلات والـ kernel { #commands-and-inputs }

| النوع | ما هو |
|---|---|
| `CommandSpec` | بيانات الأمر: اسمه ونصوصه ومدخلاته. |
| `Command` | `CommandSpec` مع الكود الذي يُنفَّذ. |
| `CommandBody` | الكود الذي يُنفَّذ. يُرجع حالة الخروج. |
| `CommandRun` | تشغيل واحد: قيم المدخلات، والكلمات المكتوبة، والكاتبان، وسطور الحالة، والأسئلة، والإيقاف، واستدعاء الأوامر الأخرى، و`fail`. |
| `Argument` و`Option` | المدخلات. لكل منها نوع قيمة تصنعه `Values`. |
| `CommandKernel` | يحمل الأوامر ويشغّل أمرًا منها باسمه. |
| `AroundStep` | خطاف يعمل حول كل أمر. |
| `ConsoleMain` | مدخل تطبيق سطر الأوامر. |
| `Terminal` | المكان الذي يقرأ فيه الإنسان ويكتب. |

‏المدخلات كائنات تحتفظ بها وتمررها لقراءة قيمها، فيعرف المترجم نوع كل قيمة:

=== "Java"

    ```java
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;
    import org.aristonis.diwan.console.input.Argument;
    import org.aristonis.diwan.console.input.Values;

    Argument<String> name = Argument.required("name", Values.text());

    Command greet = Command.of(
            CommandSpec.of("greet").description("Greet one person").input(name),
            run -> run.get(name).isEmpty() ? 1 : 0);
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec
    import org.aristonis.diwan.console.input.Argument
    import org.aristonis.diwan.console.input.Values

    val name = Argument.required("name", Values.text())

    val greet = Command.of(
        CommandSpec.of("greet").description("Greet one person").input(name)
    ) { run -> if (run.get(name).isEmpty()) 1 else 0 }
    ```

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-console:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-console:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-console</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

‏الاعتماد الوحيد هو Diwan Contracts (`org.aristonis:diwan-contracts`). على module path اسم الوحدة `org.aristonis.diwan.console`، وهي تصدّر خمس حزم: `org.aristonis.diwan.console` و`org.aristonis.diwan.console.input` و`org.aristonis.diwan.console.exception` و`org.aristonis.diwan.console.terminal` و`org.aristonis.diwan.console.config`.

## المتطلبات { #requirements }

- Java 17 أو أحدث وقت التشغيل.
- Android 9 (API 28) أو أحدث. ليس في Android سطر أوامر، فلا ينطبق هناك إلا الاستدعاء من الكود.
- تستطيع Kotlin استعمال الأنواع والدوال نفسها.

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): عرّف أمرك الأول وشغّله.
- [الأوامر](guides/commands.md): الأسماء والنصوص والجسم وحالة الخروج.
- [المدخلات](guides/input.md): الوسائط (arguments) والخيارات (options) وأنواع القيم وكيف تُقرأ الكلمات المكتوبة.
- [نقطة الدخول](guides/entry-point.md): سطر واحد في `main`.
- [تشغيل الأوامر](guides/running.md): kernel وحالات الخروج وخطوات البدء والإنهاء والخطافات حول كل أمر.
- [المخرجات والاستدعاءات](guides/output.md): الكاتبان، والهادئ والمفصّل، والاستدعاء بين الأوامر.
- [الطرفية](guides/terminal.md): الألوان وسطور الحالة والجداول وطرفية من صنعك.
- [الأسئلة](guides/questions.md): اسأل من يشغّل الأمر.
- [الإيقاف](guides/stopping.md): Ctrl+C و`kill`.
- [الأوامر المدمجة](guides/built-in-commands.md): `list` و`help` و`version` و`console:check`.
- [الأخطاء](errors.md): كيف يصل إليك الفشل.
- [رموز الأخطاء](reference/error-codes.md): جدول الرموز المنشورة.
- [مفاتيح الإعدادات](reference/configuration.md): الإعدادات الثلاثة.
