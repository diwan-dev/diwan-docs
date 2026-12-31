# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد. في رأسه (frontmatter) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-config-usage` | تضيف Diwan Config، أو تبني `MapConfigSource` (`of` أو `environment` أو `properties` أو `propertiesFromClasspath` أو `interpolated`) أو `LayeredConfigSource` أو `MapConfigRepository`، أو تقرأ قيمًا منوّعة، أو تستعمل مراجع `${NAME}`، أو تضبط حد عمق المفاتيح بـ `ConfigConfigFile`، أو تعالج أصناف `DiwanConfigException` ورموز الأخطاء `diwan.config`. |
| `diwan-config-report-issue` | يفشل استدعاء في Diwan Config أو يسلك سلوكًا يخالف الوثائق، أو تطلب الإبلاغ عن خلل. |

‏في مهارة الاستعمال خطوات المهمة، والواجهة الحقيقية، ومثال أدنى، وأصناف الأخطاء، وقائمة مزالق.

تبدأ الأسماء بـ `diwan-config-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/diwan-config-* .claude/skills/

# Claude Code, every project
cp -r ai/skills/diwan-config-* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md`.

عند ترقية Diwan Config انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
