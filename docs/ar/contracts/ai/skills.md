# المهارات

المهارة (skill) مجلد فيه ملف `SKILL.md` واحد. في رأسه (frontmatter، وهو كتلة YAML في أول الملف) حقلا `name` و`description`. يقرأ الـ agent الوصف ويحمّل المهارة حين تطابق المهمة، فلا تشغل خطواتها مساحة من السياق قبل الحاجة.

## المهارات { #the-skills }

| المهارة | تُفعَّل عندما |
|---|---|
| `diwan-contracts-usage` | تضيف Diwan Contracts، أو تطبّق `Arrayable` في صنف، أو تقرأ `Arrayable` وتحوّل القيم المتداخلة، أو تقرأ الإعدادات عبر `ConfigSource` أو `ConfigRepository` بقراءات مطبوعة (`getInt` و`getEnum` و`getDuration` و`getStringList`)، أو تطبّق مصدر إعدادات أو مستودعًا، أو تشغّل عدة اختبار الإعدادات (`ConfigSourceContract` و`ConfigRepositoryContract` من `diwan-contracts-testing`)، أو تكتب `ConfigFile` (قسم «Write a ConfigFile»)، أو تفحص مفاتيحه بـ `ConfigValues.copyTree`، أو تختبره بـ `ConfigFileContract`، أو تلتقط `DiwanException`، أو تقرأ رموز الأخطاء، أو تعرّف رموز الأخطاء لحزمة، أو تثبّت رموز الأخطاء المنشورة لحزمة بـ `ErrorCodePin`، أو تكتب قاعدة تحقق (قسم «Write a rule»)، أو تقرأ حقول الإدخال الأخرى من قاعدة بـ `FieldAwareRule` و`InputValues`، أو تشغّل `Validator` من `Factory` (`Factory.make(data, rules)`)، أو تتعامل مع قاعدة ترمي استثناءً، أو تضيف قاعدة `after` وتقرأ `ValidationErrors` (قسم «Validate and read errors»)، أو تختبر `Factory` خاصتك بعدة `ValidatorContract`، أو تطبّق `UncompromisedVerifier` أو تختبره (`UncompromisedVerifierContract`)، أو تكتب كائن إدخال بـ `ValidatesWhenResolved`، أو تستعمل `MessageBag` وعدة `MessageBagContract` (قسم «Message bag»)، أو تطبّق `Jsonable` أو تستدعي `toJson()`، أو تكتب محوّل `JsonEncoder`، أو تلتقط `DiwanContractsJsonEncodingException`، أو تختبر بـ `JsonEncoderContract` أو `JsonableContract`، أو تقرأ رمز خطأ `JSON_*` (قسم «JSON»)، أو تطبّق `ConsoleKernel`، أو تشغّل أمرًا بالاسم بـ `call` أو `handle`، أو تكتب مدخل سطر الأوامر الذي ينتهي بـ `terminate`، أو تسرد أسماء الأوامر، أو تختبر `ConsoleKernel` بعدة `KernelContract` (قسم «Console»). |
| `diwan-contracts-report-issue` | يسلك نوع في Diwan Contracts سلوكًا يخالف الوثائق، أو تطلب الإبلاغ عن خلل. |

لكل مهارة الأجزاء نفسها: خطوات المهمة، والواجهة الحقيقية، ومثال أدنى، وقائمة مزالق.

تبدأ الأسماء بـ `diwan-contracts-` لتجاور مهارات حزم Diwan الأخرى في مجلد مهارات واحد.

## التثبيت { #install }

انسخ المهارات التي تحتاجها من `ai/skills/` في مستودع الكود إلى المجلد الذي يقرأ منه الـ agent مهاراته.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

الوكلاء الآخرون الذين يدعمون صيغة Agent Skills لهم مجلد مهارات خاص بهم. انسخ المجلدات نفسها هناك. أبقِ كل مجلد كاملًا وفيه `SKILL.md`.

عند ترقية Diwan Contracts انسخ المهارات من جديد، فإصدارها مرتبط بالكود.

التالي: [القواعد](rules.md) للقائمة الكاملة مع الأسباب.
