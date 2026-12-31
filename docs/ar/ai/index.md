# استعمل Diwan مع وكلاء الذكاء الاصطناعي (AI agents)

تأتي كل حزمة من حزم Diwan بملفات يقرؤها وكلاء البرمجة مثل Claude Code وCodex وCursor، فيكتب الوكيل كود Diwan صحيحًا في مشروعك. تشرح هذه الصفحة كيف تضيفها إلى مشروعك، لحزمة واحدة أو لعدة حزم.

## ما تأتي به كل حزمة { #what-each-package-ships }

لكل حزمة مجلد `ai/` في مستودع كودها، بجانب المصدر، فتطابق الملفات الإصدار الذي تستعمله. لا شيء فيه يعمل وقت البناء، ولا يلزم وقت التشغيل.

| الملف | ما هو |
|---|---|
| `ai/AGENTS.md` | ملف القواعد: ما الحزمة، ونقاط الدخول إليها، وقواعد "افعل دائمًا" و"لا تفعل أبدًا"، وأين التوثيق. |
| `ai/skills/<name>/SKILL.md` | مهارة واحدة لكل مهمة، بصيغة Agent Skills. يحمّل الوكيل المهارة حين يطابق وصفها المهمة. |
| `ai/README.md` | ما المجلد وكيف تحمّله. |

| الحزمة | المستودع | المهارات | التفاصيل |
|---|---|---|---|
| Database | [diwan-database](https://github.com/diwan-dev/diwan-database) | `diwan-usage`، `diwan-change-events`، `diwan-query-builder`، `diwan-migrations`، `diwan-models-relations`، `diwan-android`، `diwan-report-issue` | [وكلاء الذكاء الاصطناعي](../database/ai/index.md) |
| Collections | [diwan-collections](https://github.com/diwan-dev/diwan-collections) | `diwan-collections-usage`، `diwan-collections-report-issue` | [وكلاء الذكاء الاصطناعي](../../en/collections/ai/index.md) |
| Contracts | [diwan-contracts](https://github.com/diwan-dev/diwan-contracts) | `diwan-contracts-usage`، `diwan-contracts-report-issue` | [وكلاء الذكاء الاصطناعي](../contracts/ai/index.md) |
| Config | [diwan-config](https://github.com/diwan-dev/diwan-config) | `diwan-config-usage`، `diwan-config-report-issue` | [وكلاء الذكاء الاصطناعي](../config/ai/index.md) |
| Console | [diwan-console](https://github.com/diwan-dev/diwan-console) | `diwan-console-usage`، `diwan-console-report-issue` | [وكلاء الذكاء الاصطناعي](../console/ai/index.md) |
| Validation | [diwan-validation](https://github.com/diwan-dev/diwan-validation) | `diwan-validation-usage`، `diwan-validation-report-issue` | [وكلاء الذكاء الاصطناعي](../validation/ai/index.md) |

لا يتكرر اسم مهارة بين الحزم، فتستطيع مهارات كل الحزم أن تجتمع في مجلد مهارات واحد.

## جهّز مشروعك { #set-up-your-project }

1. خذ مجلد `ai/` لكل حزمة Diwan يستعملها كودك، من وسم (tag) الإصدار الذي تعتمد عليه.
2. أضف قواعد كل حزمة إلى ملف القواعد الذي يقرؤه وكيلك: `AGENTS.md` لأغلب الوكلاء، و`CLAUDE.md` لـ Claude Code. اجعل لكل حزمة عنوانها الخاص.
3. انسخ المهارات إلى المجلد الذي يقرأ منه وكيلك المهارات.
4. اطلب العمل بكلمات عادية. يحمّل الوكيل المهارة حين تطابق المهمة.

قد تجلب حزمة من Diwan حزمة أخرى معها اعتمادًا. أضف قواعد تلك الحزمة ومهاراتها أيضًا حين يستعمل كودك أنواعها مباشرة.

## احفظ الملفات في مستودعك { #keep-the-files-in-your-repository }

أبسط إعداد يحفظ نسخة واحدة من مجلد `ai/` لكل حزمة في مستودعك، في مجلد لكل حزمة:

```text
your-project/
├── AGENTS.md                 # or CLAUDE.md
├── docs/ai/diwan-database/   # copy of diwan-database's ai/
├── docs/ai/diwan-contracts/  # copy of diwan-contracts's ai/
└── .claude/skills/           # skills copied from each package
```

اجلب مجلد الحزمة عند الوسم الذي تستعمله، ثم انسخ مهاراتها:

```bash
git clone --depth 1 --branch v0.8.0 https://github.com/diwan-dev/diwan-database /tmp/diwan-database
mkdir -p docs/ai .claude/skills
cp -r /tmp/diwan-database/ai docs/ai/diwan-database
cp -r docs/ai/diwan-database/skills/* .claude/skills/
```

ثم أشر إلى ملفات القواعد من ملفك. يقرأ Claude Code ملفًا آخر حين يحتوي `CLAUDE.md` على سطر يبدأ بـ `@`:

```markdown
## Diwan

@docs/ai/diwan-database/AGENTS.md
@docs/ai/diwan-contracts/AGENTS.md
```

الوكيل الذي لا يتبع هذه الإشارات يحتاج القواعد ملصوقة. الصق نص كل `AGENTS.md` تحت عنوانه الخاص. صفحة "ملف قواعد الـ agent" لكل حزمة تعرض الكتلة.

## أين توضع المهارات { #where-skills-go }

| الوكيل | مجلد المهارات |
|---|---|
| ‏Claude Code، لمشروع واحد | `.claude/skills/` في المشروع |
| ‏Claude Code، لكل المشاريع | `~/.claude/skills/` |
| وكيل آخر يدعم صيغة Agent Skills | مجلد المهارات الخاص به |

أبقِ كل مجلد مهارة كاملًا، وفيه `SKILL.md`. الوكيل الذي لا يدعم المهارات يأخذ ملف القواعد على الأقل؛ وجّهه إلى صفحات التوثيق لخطوات المهمة.

## عند الترقية { #when-you-upgrade }

القواعد والمهارات مرقّمة بإصدار الكود. حين تنقل حزمة إلى إصدار جديد، اجلب مجلد `ai/` الخاص بها من جديد عند الوسم الجديد، واستبدل نسختك ومهاراتها. النسخة القديمة قد تعلّم الوكيل API تغيّر.

## حين تختلف مهارة عن التوثيق { #when-a-skill-and-the-docs-disagree }

الأدلة في هذا الموقع هي المرجع. اتبع الدليل، وأرسل ملاحظة من صفحة وكلاء الذكاء الاصطناعي للحزمة حتى تُصلح المهارة.

## الملاحظات والمشكلات { #feedback-and-issues }

| الموضوع | أين |
|---|---|
| قاعدة أو مهارة لحزمة، أو خطأ فيها | مشكلات (issues) مستودع تلك الحزمة. في صفحة "الإبلاغ عن مشكلة" لكل حزمة القالب. |
| هذا الموقع | مشكلات [diwan-docs](https://github.com/diwan-dev/diwan-docs) |
| مشكلة أمنية | بشكل خاص، كما يقول ملف `SECURITY.md` في الحزمة. ليس مشكلة عامة أبدًا. |

لا تضع الأسرار وكلمات المرور والبيانات الشخصية في أي بلاغ. استعمل قيمًا بديلة.
