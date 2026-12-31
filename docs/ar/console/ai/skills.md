# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد. في رأسه (frontmatter) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-console-usage` | تضيف Diwan Console، أو تعرّف أمرًا بـ `Command` و`CommandSpec` و`CommandBody`، أو تعلن المدخلات بـ `Argument` أو `Option` أو `Values` أو `ValueType`، أو تشغّل الأوامر بـ `CommandKernel` (`handle`، `call`، `terminate`، `atBootstrap`، `atTerminate`، `aroundCommand`، `onFailure`)، أو تكتب بـ `run.output()` و`run.errors()`، أو تستعمل الهادئ والمفصّل (`Verbosity`)، أو تستدعي أمرًا آخر بـ `run.call`، أو تشغّل `console:check`، أو تعالج فئات `DiwanConsoleException` ورموز الأخطاء `diwan.console`. |
| `diwan-console-report-issue` | يفشل استدعاء في Diwan Console أو يسلك سلوكًا يخالف الوثائق، أو تطلب الإبلاغ عن خلل. |

‏في مهارة الاستعمال خطوات المهمة، والواجهة الحقيقية، ومثال أدنى، ورموز الأخطاء، وقائمة مزالق.

تبدأ الأسماء بـ `diwan-console-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/diwan-console-* .claude/skills/

# Claude Code, every project
cp -r ai/skills/diwan-console-* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md`.

عند ترقية Diwan Console انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
