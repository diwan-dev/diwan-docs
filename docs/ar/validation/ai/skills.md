# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد، وقد يوضع موضوع طويل بجانبه في `references/`. في رأسه (frontmatter) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-validation-usage` | تضيف Diwan Validation، أو تتحقق من طلب أو نموذج أو خريطة بـ `ValidatorFactory.make`، أو تختار قواعد من `Rules`، أو تكتب أصناف `ValidationRule` أو `TypeRule` أو `FieldAwareRule`، أو تستعمل `Rules.onlyWhen` أو `forEach` أو `anyOf` أو `of` أو `onError`، أو تحمّل الإعدادات بـ `ValidatorFactory.from` و`ValidationConfigFile`، أو تختبر بـ `ValidationAssert`، أو تتحقق من حقول متداخلة بـ `*`، أو تقرأ `validated()` أو `errors()`، أو تعالج `DiwanContractsValidationFailedException` وأخطاء التحقق الأخرى. |
| `diwan-validation-report-issue` | يفشل استدعاء في Diwan Validation أو يسلك سلوكًا يخالف الوثائق أو Javadoc، أو تطلب الإبلاغ عن خلل. |

‏في `diwan-validation-usage` خطوات المهمة، وجدول الحزم، ومثال أدنى، والتعامل مع الفشل، وقائمة مزالق، وروابط إلى هذه الوثائق للباقي. ومجلد `references/` فيها يساعد على اختيار القاعدة، ملف لكل عائلة قواعد، يقرؤه الـ agent حين تحتاجه المهمة.

تبدأ الأسماء بـ `diwan-validation-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/diwan-validation-* .claude/skills/

# Claude Code, every project
cp -r ai/skills/diwan-validation-* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md` و`references/`.

عند ترقية Diwan Validation انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
