# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md`. في رأسه (frontmatter، وهو كتلة YAML في أول الملف) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-contracts-usage` | تضيف Diwan Contracts، أو تطبّق أحد أنواعها أو تستدعيه أو تختبره: `Arrayable`، أو الإعدادات (`ConfigSource` و`ConfigRepository` و`ConfigFile`)، أو التحقق (`ValidationRule` و`Validator` و`Factory`)، أو `MessageBag`، أو JSON (`Jsonable` و`JsonEncoder`)، أو `ConsoleKernel`، أو الأخطاء (`DiwanException` ورموز أخطاء حزمة و`ErrorCodePin`). |
| `diwan-contracts-report-issue` | يسلك نوع في Diwan Contracts سلوكًا يخالف الوثائق، أو تطلب الإبلاغ عن خلل. |

في كل مهارة خطوات المهمة ومثال وقائمة مزالق.

مهارة `diwan-contracts-usage` مقسّمة. يحوي `SKILL.md` الخطوات و`Arrayable` وجدول الاستيراد وجدول رموز الأخطاء الكامل والمزالق العامة. ولا يفتح الـ agent ملف موضوع إلا حين تحتاجه المهمة:

| الملف في `references/` | الموضوع |
|---|---|
| `config.md` | `ConfigSource` و`ConfigRepository` و`ConfigFile` وعدد اختبار الإعدادات. |
| `validation.md` | القواعد والمدقّقات والأخطاء وأدوات التحقق (verifiers) وعدد اختبارها. |
| `message-bag.md` | `MessageBag` وعدة اختبارها. |
| `json.md` | `Jsonable` و`JsonEncoder` ورموز `JSON_*` وعدد اختبار JSON. |
| `console.md` | `ConsoleKernel` و`KernelContract`. |
| `errors.md` | `DiwanException` وأنواع الأخطاء ورموز أخطاء الحزمة و`ErrorCodePin`. |

تبدأ الأسماء بـ `diwan-contracts-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md` و`references/`.

عند ترقية Diwan Contracts انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
