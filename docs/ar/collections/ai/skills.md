# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد. في رأسه (frontmatter، وهو كتلة YAML في أول الملف) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-collections-usage` | تضيف Diwan Collections، أو تنشئ `EnumerableList` للقراءة فقط، أو تبحث عن عنصر أو عدة عناصر، أو تعالج `ItemNotFoundException` أو `MultipleItemsFoundException`، أو تقرأ أو تكتب خرائط وقوائم متداخلة بمسار النقاط (`Arr` get و`getAs` و`has` و`set` و`forget` و`dot` و`undot` و`dataGet` و`dataSet` و`EnumerableList.wrap`)، أو تكتب `Enumerable` مخصّصًا، أو تستدعي المكتبة من Kotlin. |
| `diwan-collections-report-issue` | يفشل استدعاء في Diwan Collections أو يسلك سلوكًا يخالف الوثائق، أو تطلب الإبلاغ عن خلل. |

لكل مهارة الأجزاء نفسها: خطوات المهمة، والواجهة الحقيقية، ومثال أدنى، وقائمة مزالق.

تبدأ الأسماء بـ `diwan-collections-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md`.

عند ترقية Diwan Collections انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
