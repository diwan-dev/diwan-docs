# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد. في رأسه (frontmatter) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-console-usage` | تضيف Diwan Console، أو تكتب `main` بـ `ConsoleMain.exit`، أو تعرّف أمرًا ومدخلاته (ومنها `askWhenMissing`)، أو تشغّل الأوامر بـ `CommandKernel`، أو تضيف خطافًا بـ `aroundCommand`، أو تكتب سطور الحالة والجداول بـ `run.styled()`، أو تسأل بـ `run.ask()`، أو توقف الأمر بنظافة بـ `onStop` أو `isStopRequested` أو `awaitStop`، أو تختبر بـ `Terminal.scripted`، أو تضبط قيم `ConsoleConfigFile`، أو تشغّل `console:check`، أو تعالج فئات `DiwanConsoleException` ورموز الأخطاء `diwan.console`. |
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
