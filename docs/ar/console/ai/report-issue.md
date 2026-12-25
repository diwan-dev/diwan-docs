# الإبلاغ عن مشكلة

بلّغ عن خلل في المكتبة على https://github.com/diwan-dev/diwan-console/issues.

## المشكلات الأمنية { #security-problems }

المشكلة الأمنية لا تُقدَّم كـ issue عامة ولا كنقاش عام ولا كـ pull request. بلّغ عنها بسرية، كما يقول `SECURITY.md` في مستودع الكود، بالتفاصيل نفسها أدناه. لا تستعمل `gh issue create` لها أبدًا، ولا يجوز للـ agent ذلك.

## قبل أن تبلّغ { #before-you-file }

1. راجع صفحات [الأوامر](../guides/commands.md) و[المدخلات](../guides/input.md) و[الأخطاء](../errors.md). بعض السلوك الذي يبدو خاطئًا قاعدة موثّقة، مثل أن `--limit -5` مدخل خاطئ.
2. اختصر الفشل إلى أصغر كود يفشل.

## القالب { #template }

```markdown
**Diwan Console version:**
**Java version or Android API level:**

**Minimal code (the command definition):**

**Words given to the command:**

**Full error, with the cause chain if there is one:**

**Expected:**

**Actual:**
```

## لا تضمّن أبدًا { #never-include }

- الأسرار وكلمات المرور والـ tokens ومفاتيح الـ API، ولو داخل الكلمات المعطاة للأمر.
- بيانات تعرّف بشخص. استبدل بها قيمًا بديلة.
- مشروعك كله. المثال الأدنى أسرع إصلاحًا.

## قدّمه بـ GitHub CLI { #file-it-with-the-github-cli }

اكتب البلاغ في ملف، واعرضه على من طلبه، وبعد موافقته:

```bash
gh issue create --repo diwan-dev/diwan-console \
  --title "A short title of the problem" \
  --body-file issue.md
```

يستطيع الـ agent فعل الشيء نفسه بمهارة `diwan-console-report-issue`. يكتب الملف ويطلب منك مراجعته قبل أن يقدّم أي شيء. انظر [المهارات](skills.md).
