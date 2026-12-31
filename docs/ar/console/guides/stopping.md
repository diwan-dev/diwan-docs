# الإيقاف

‏مع [`ConsoleMain.exit`](entry-point.md) يطلب Ctrl+C و`kill` من الأمر العامل أن يتوقف، ويعطيانه وقتًا لينهي عمله. ولا يُقاطَع أي خيط. ويعلم الأمر بالإيقاف حين يستعمل إحدى ثلاث دوال من `CommandRun`:

| الدالة | ما تفعله |
|---|---|
| `isStopRequested()` | تقول هل طُلب الإيقاف. |
| `awaitStop(timeout)` | تنتظر الإيقاف، مدة لا تزيد على المعطاة. |
| `onStop(cleanup)` | تنفّذ كودك حين يُطلب الإيقاف. وتُرجع `Registration` يسحب ذلك الكود. |

## ما يفعله Ctrl+C { #ctrl-c }

- ‏الأمر الذي لم يستعمل أيًا من الدوال الثلاث يُنهى فورًا، ولا تُنفَّذ خطوات الإنهاء. ولا تعتمد على كتل `finally` فيه أيضًا.
- ‏الأمر الذي استعمل إحداها يُنتظر منه أن ينتهي بنفسه. تنتظره العملية، إلى [حد الإيقاف](#limit)، ثم تنتهي على كل حال.
- ‏ما دامت خطوات الإنهاء تعمل تنتظرها العملية، إلى الحد نفسه.
- ‏ما دام سؤال ينتظر جوابه لا تنتظر العملية إلا دوال التنظيف. فالقراءة لا يمكن إيقاظها، ولا يؤخذ أي افتراضي، ولا تُنفَّذ خطوات الإنهاء.
- ‏تنتهي العملية بـ 130 بعد Ctrl+C و143 بعد `kill`، على Linux. وتظل خطافات الإغلاق (shutdown hooks) الأخرى في تطبيقك تعمل.

‏يعمل `kill` بالطريقة نفسها. أما `kill -9` فينهي العملية فورًا: لا تعمل أي دالة تنظيف ولا خطوة إنهاء.

‏لا ينتظر Ctrl+C الأمر إلا منذ أول استعمال له لإحدى الدوال الثلاث. لذلك يستدعي الأمر المستجيب للإيقاف إحداها قبل أول قطعة من عمله.

## اعمل على دفعات { #await-stop }

‏تحل `awaitStop` محل sleep. تُرجع `true` حالما يُطلب الإيقاف، و`false` حين تمضي المدة أولًا:

=== "Java"
    ```java
    import java.time.Duration;
    import org.aristonis.diwan.console.Command;
    import org.aristonis.diwan.console.CommandSpec;

    Command watch = Command.of(CommandSpec.of("queue:watch"), run -> {
        while (!run.awaitStop(Duration.ofSeconds(5))) {
            run.output().println("Checked");
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import java.time.Duration
    import org.aristonis.diwan.console.Command
    import org.aristonis.diwan.console.CommandSpec

    val watch = Command.of(CommandSpec.of("queue:watch")) { run ->
        while (!run.awaitStop(Duration.ofSeconds(5))) {
            run.output().println("Checked")
        }
        0
    }
    ```

‏المدة صفر أو أقل لا تنتظر. وتطلق `awaitStop` ‏`InterruptedException` حين يُقاطَع الخيط.

## افحص بين قطعتي عمل { #is-stop-requested }

‏`files` قائمة من قوائمك:

=== "Java"
    ```java
    Command importFiles = Command.of(CommandSpec.of("files:import"), run -> {
        for (String file : files) {
            if (run.isStopRequested()) {
                break;
            }
            run.output().println(file);
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    val importFiles = Command.of(CommandSpec.of("files:import")) { run ->
        for (file in files) {
            if (run.isStopRequested) {
                break
            }
            run.output().println(file)
        }
        0
    }
    ```

## أغلق ما ينتظره الأمر { #on-stop }

‏الأمر المتوقف على انتظار، كحلقة خادم مثلًا، لا يستطيع أن يفحص. سجّل دالة تنظيف تنهي الانتظار. و`server` كائن من كائناتك:

=== "Java"
    ```java
    Command serve = Command.of(CommandSpec.of("app:serve"), run -> {
        run.onStop(() -> server.shutdown());
        server.serve();
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    val serve = Command.of(CommandSpec.of("app:serve")) { run ->
        run.onStop { server.shutdown() }
        server.serve()
        0
    }
    ```

- ‏دالة التنظيف المسجلة أخيرًا تعمل أولًا. ويعمل كل تسجيل مرة واحدة على الأكثر.
- ‏حين يكون الإيقاف قد طُلب من قبل تعمل فورًا في الخيط المستدعي.
- ‏حين ينتهي التشغيل دون إيقاف تُسقط. حرّر ما يجب تحريره دائمًا في `finally` أو بـ `use`.
- ‏بعد Ctrl+C تعمل في خيط غير خيط الأمر.
- ‏يجوز لها أن تغلق شيئًا أو تضبط علامة أو تكتب. ويجب ألا تسأل، ولا تستدعي أمرًا، ولا تنتظر الأمر.
- ‏الاستثناء الذي تطلقه لا يوقف دوال التنظيف الأخرى. يأخذه المستقبِل المحدد بـ [`onFailure`](running.md#on-failure)، أو يُسجَّل باسم صنفه. ولا تُطبع رسالته أبدًا.

‏تبقى دالة التنظيف مسجلة إلى أن تُزال أو ينتهي التشغيل. تُرجع `onStop` كائن `Registration`، وتسحب دالته `remove()` دالة التنظيف تلك وحدها. لذلك يسجل الأمر طويل العمل دالة تنظيف لكل مهمة ويزيلها حين تنتهي المهمة. و`jobs` قائمة من قوائمك. و`Job` نوع من أنواعك: ينفّذ `AutoCloseable`، ودالته `close` لا تطلق أي checked exception:

=== "Java"
    ```java
    import org.aristonis.diwan.console.Registration;

    Command work = Command.of(CommandSpec.of("queue:work"), run -> {
        for (Job job : jobs) {
            if (run.isStopRequested()) {
                break;
            }
            try (job) {
                // A stop that came before this registration closes the job at once.
                Registration cleanup = run.onStop(job::close);
                try {
                    if (!run.isStopRequested()) {
                        job.process();
                    }
                } finally {
                    cleanup.remove();
                }
            }
        }
        return 0;
    });
    ```
=== "Kotlin"
    ```kotlin
    import org.aristonis.diwan.console.Registration

    val work = Command.of(CommandSpec.of("queue:work")) { run ->
        for (job in jobs) {
            if (run.isStopRequested) {
                break
            }
            job.use {
                // A stop that came before this registration closes the job at once.
                val cleanup: Registration = run.onStop { job.close() }
                try {
                    if (!run.isStopRequested) {
                        job.process()
                    }
                } finally {
                    cleanup.remove()
                }
            }
        }
        0
    }
    ```

- ‏تسحب `remove` دالة التنظيف تلك وحدها ولا تشغّلها أبدًا.
- ‏استدعاؤها مرتين، أو من أي خيط، آمن.
- ‏هي لا تنتظر. فدالة التنظيف التي بدأها إيقاف في خيط آخر قد تظل تعمل بعد رجوع `remove`، فلا تُعد استعمال ما تستعمله بعد. وإن أعادت `isStopRequested` القيمة `false` بعد رجوع `remove`، فدالة التنظيف لم تعمل ولن تعمل أبدًا.
- ‏دالة التنظيف المزالة بعد طلب الإيقاف وقبل أن يحين دورها لا تعمل. لا تضع عملًا مطلوبًا عند كل إيقاف في دالة تنظيف تزيلها.
- ‏قد تُغلق المهمة في هذه الحلقة من دالة التنظيف ومن الحلقة، وقد يحدث ذلك في الوقت نفسه من خيطين، فيجب أن تسمح `close` بذلك.
- ‏يظل الأمر مستجيبًا للإيقاف بعد إزالة آخر دالة تنظيف له.

## أوقف من الكود { #request-stop }

‏تطلب `requestStop` من كل تشغيل في kernel أن يتوقف، العاملة الآن وكل ما يأتي بعدها. ويجوز لأي خيط أن يستدعيها:

=== "Java"
    ```java
    kernel.requestStop();
    ```
=== "Kotlin"
    ```kotlin
    kernel.requestStop()
    ```

‏يبقى الطلب، فلا تستعمل kernel موقوفًا من جديد. وتعمل دوال التنظيف في الخيط المستدعي، ما لم يكن خيط آخر يشغّلها. ولا يُطرح أي سؤال بعد الإيقاف، ولا يأخذ أي سؤال افتراضيه. ولا يُمس kernel آخر.

## أي الأوامر تتوقف معًا { #shared }

‏الأمر المستدعى بـ `run.call` أو `run.callSilently` يشارك مستدعيه الإيقاف. والأمر الذي تصل إليه بـ `kernel.call` أو `kernel.handle` من داخل أمر له إيقافه الخاص. وتصل `requestStop` وCtrl+C و`kill` إليها كلها حين تعمل على kernel نفسه، لكن العملية لا تنتظر إلا الأمر الذي بدأه `ConsoleMain`. لذا استعمل `run.call` لأمر له دالة تنظيف.

‏القراءة التي تبلّغ [طرفية من صنعك](terminal.md#own-terminal) بأنها قُوطعت توقف التشغيل الذي سأل وحده.

## الخطافات حول الأوامر { #hooks }

‏يدخل [الخطاف حول الأوامر](running.md#around-command) في حساب الإيقاف لكل أمر يعمل حوله:

- ‏الخطاف الذي يستدعي `onStop` أو `isStopRequested` أو `awaitStop` يجعل Ctrl+C ينتظر كل أمر.
- ‏الخطاف الذي لا يستعمل إلا `try` و`finally` لا يفعل ذلك. ومع أمر لا يستجيب للإيقاف قد تنتهي العملية عندئذ قبل `finally` الخطاف، فلا يُثبَّت شيء. وما دام سؤال مفتوحًا فلا يعمل `finally` الخطاف في الحالتين.
- ‏يجب ألا تستعمل دالة التنظيف ما فتحه الخطاف، لأنها قد تعمل بعد أن يغلقه.
- ‏تبقى دالة التنظيف التي سجلها الأمر مسجلة حتى تنتهي الخطافات. أزل ما يجب ألا يعمل منها أثناء انتهائها.

## حد الإيقاف { #limit }

‏تنتظر العملية 30 ثانية على الأكثر. اضبط [`console.stop_timeout`](../reference/configuration.md) لتغييرها. و0 يعني لا انتظار. وتُرجع `stopTimeout()` الخاصة بـ kernel القيمة بنوع `Duration`.

## لا تستدعِ System.exit داخل أمر { #system-exit }

‏`System.exit` داخل أمر تنهي العملية بالحالة التي تعطيها هناك. وليست إيقافًا: لا تعمل أي دالة تنظيف ولا خطوة إنهاء. أرجِع حالة، أو استعمل `run.fail`.

‏و`System.exit` من خيط آخر في التطبيق تُعد إيقافًا. فحين يكون الأمر ممن يستجيبون للإيقاف ولا ينتهي، ينتظر الخروج إلى حد الإيقاف.

## المنصات

‏الإيقاف النظيف مختبَر على Linux، مع JDK 17 و21 و25. وليس مؤكدًا على Windows ولا macOS. وبالأخص ليس مؤكدًا أن Ctrl+C عند سؤال على Windows لا يأخذ الافتراضي أبدًا.
