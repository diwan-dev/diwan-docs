# الأوامر المدمجة

‏يأتي kernel بأربعة أوامر. وهي موجودة في `commandNames` ويمكن استدعاؤها كأوامرك.

| الأمر | ما يفعله |
|---|---|
| `list` | يعرض قائمة الأوامر. وهو الأمر الافتراضي. |
| `help` | يبيّن طريقة استعمال أمر. |
| `version` | يعرض اسم التطبيق وإصداره. |
| `console:check` | يفحص الأوامر بحثًا عن مشكلات. |

‏الشاشات في هذه الصفحة من تطبيق اسمه `shop`، إصداره 2.4.0، وله أمران: `users:prune`، واسمه البديل `prune`، و`cache:clear`. والشاشات نتائج، فالتشغيل [الهادئ](output.md#quiet-and-verbose) يسقطها.

## list { #list }

‏يعرض `list` أولًا الأوامر التي ليس فيها نقطتان رأسيتان، ثم كتلة لكل كلمة قبل النقطتين. الأمر المخفي لا يُعرض، لكنه يعمل. والأسماء الأخرى للأمر توضع بين قوسين معقوفين:

```text
shop 2.4.0

Commands:
  help           Shows how to use a command
  list           Lists the commands
  version        Shows the name and version of the application
 cache
  cache:clear    Empty the cache
 console
  console:check  Checks the commands for problems
 users
  users:prune    [prune] Delete old users
```

‏مع اسم كتلة يعرض `list users` تلك الكتلة وحدها:

```text
shop 2.4.0

Commands:
 users
  users:prune  [prune] Delete old users
```

‏والاسم الذي ليست له كتلة يفشل برسالة خاصة به:

```text
diwan.console.UNKNOWN_COMMAND: no command group with that name
```

## help { #help }

‏يبيّن `help users:prune` طريقة استعمال أمر واحد، من `CommandSpec` الخاصة به. والقسم الذي لا شيء فيه يُترك. ودون اسم أمر يعرض `help` القائمة:

```text
Description:
  Delete old users

Usage:
  users:prune [options] [--] [<days>]

Arguments:
  days  Days without a sign-in [default: 30]

Options:
  -d, --dry-run  Only count the users

Aliases:
  prune

Examples:
  users:prune 60 --dry-run

Help:
  Deletes the users that did not sign in for the given number of days.
```

‏تُعرض القيمة الافتراضية حين يمكن كتابة نصها وقراءته قيمةً مساوية. وإلا تُترك. ويُعرض الاختيار بكلمته.

## version { #version }

‏يعرض `version` سطرًا واحدًا:

```text
shop 2.4.0
```

## كلمات الشرطة { #dash-words }

| الكلمة | مثل |
|---|---|
| `--help`، `-h` | `help` |
| `--version`، `-V` | `version` |

‏هي أسماء للأمرين، فـ `shop --help` يعرض القائمة و`shop --version` يعرض الإصدار. وبعد اسم أمر تكون أعلامًا (flags): يعرض `users:prune --help` مساعدة `users:prune`، ويعرض `users:prune --version` إصدار التطبيق. ولا يعمل الأمر. وحين تُكتب الاثنتان تغلب المساعدة. وبعد `--` تكون كلمات عادية.

‏وأي كلمة أخرى تبدأ بشرطة وتقف حيث ينبغي أن يكون اسم الأمر، كما في `-v users:prune`، تعطي تلميحًا:

```text
diwan.console.UNKNOWN_COMMAND: unknown command; flags stand after the command name
```

## console:check { #console-check }

‏يفحص `console:check` كل أمر دون تشغيل أي منها، ومنها الأوامر المدمجة الأربعة. `ERROR` هو اسم يطالب به أمران، أو مثال لا يعمل. و`NOTE` هو أمر أو مدخل بلا وصف، أو أسماء لا تختلف إلا في حالة الأحرف. تكون الحالة 1 حين يوجد خطأ، وإلا 0. وقد يبلّغ إصدار لاحق عن أنواع جديدة من النتائج. وهي تبدأ ملاحظاتٍ، فلا تحوّل الترقية حالة 0 إلى 1.

‏هذا الخرج من التطبيق نفسه بعد إضافة ثلاثة أوامر أخرى: `cache:warm`، وفي مثاله خيار لا يصرّح به، و`users:purge`، الذي يأخذ أيضًا الاسم البديل `prune`، و`Cache:Clear`:

```text
ERROR  name "prune" is claimed by 2 commands:
         users:prune (alias)  Delete old users
         users:purge (alias)  Remove every user
ERROR  cache:warm: example "cache:warm --all" does not work: unknown option at position 1; to give it as an argument, write -- after the options, then the word
NOTE   cache:warm: no description
NOTE   cache:warm: input force has no description
NOTE   names Cache:Clear and cache:clear differ only in letter case
2 errors, 3 notes in 5 commands.
```

‏يعدّ السطر الأخير أوامر تطبيقك وحدها. أما الأوامر المدمجة فتُفحص مع ذلك. وحين لا يوجد ما يبلّغ عنه يطبع سطرًا واحدًا:

```text
No problems in 2 commands.
```

‏يقرأ الفحص كل مثال أعطي بـ `CommandSpec.example`. يقسم المثال عند المسافات، ويتوقع أن تكون الكلمة الأولى اسمًا للأمر، ويقرأ باقي الكلمات كالكلمات المكتوبة، فيشغّل ذلك دوال أنواع القيم الخاصة بك. لذلك اكتب كل مثال سطرًا يعمل، بقيم حقيقية لا بعناصر نائبة مثل `<days>`. والمثال الذي فيه علامة اقتباس يُتخطى، لأن علامات الاقتباس من شأن الـ shell. ويجوز أن يترك المثال [وسيطًا مطلوبًا له سؤال](questions.md#missing-argument).

## أوقف الأوامر المدمجة { #without-built-ins }

‏تزيل `withoutBuiltIns()` الأوامر الأربعة وكلمات الشرطة وعلمي المساعدة والإصدار. وتبقى كلمات الهادئ والمفصّل، وكذلك `-n` و`--no-interaction`. ويحتاج kernel حينها إلى `defaultCommand`:

=== "Java"

    ```java
    CommandKernel kernel = CommandKernel.builder("shop", "2.4.0")
            .add(clear)
            .withoutBuiltIns()
            .defaultCommand("cache:clear")
            .build();
    ```

=== "Kotlin"

    ```kotlin
    val kernel = CommandKernel.builder("shop", "2.4.0")
        .add(clear)
        .withoutBuiltIns()
        .defaultCommand("cache:clear")
        .build()
    ```
