# الإبلاغ عن مشكلة

بلّغ عن خلل في المكتبة على https://github.com/diwan-dev/diwan-config/issues.

## المشكلات الأمنية { #security-problems }

المشكلة الأمنية لا تُقدَّم كـ issue عامة ولا كنقاش عام ولا كـ pull request. بلّغ عنها بسرية، كما يقول `SECURITY.md` في مستودع الكود، بالتفاصيل نفسها أدناه. لا تستعمل `gh issue create` لها أبدًا، ولا يجوز للـ agent ذلك.

## قبل أن تبلّغ { #before-you-file }

1. راجع صفحتي [المصادر](../guides/source.md) و[الأخطاء](../errors.md). بعض السلوك الذي يبدو خاطئًا قاعدة موثّقة، مثل أن `MapConfigSource.environment()` لا تربط `DB_HOST` بـ `db.host`، أو أن مرجع `${...}` المعيب يفشل عند البناء.
2. تأكد أن المفتاح مفتاح صالح بنقاط.
3. اختصر الفشل إلى أصغر كود يفشل.

## القالب { #template }

```markdown
**Diwan Config version:**
**Java version or Android API level:**
**Source involved:**

**Minimal code:**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

## لا تضمّن أبدًا { #never-include }

- الأسرار والـ tokens ومفاتيح الـ API، وقيم الإعدادات التي قد تحملها.
- بيانات تعرّف بشخص. استبدل بها قيمًا بديلة.
- مشروعك كله. المثال الأدنى أسرع إصلاحًا.

## قدّمه بـ GitHub CLI { #file-it-with-the-github-cli }

اكتب البلاغ في ملف، واعرضه على من طلبه، وبعد موافقته:

```bash
gh issue create --repo diwan-dev/diwan-config \
  --title "A short title of the problem" \
  --body-file issue.md
```

يستطيع الـ agent فعل الشيء نفسه بمهارة `diwan-config-report-issue`. يكتب الملف ويطلب منك مراجعته قبل أن يقدّم أي شيء. انظر [المهارات](skills.md).
