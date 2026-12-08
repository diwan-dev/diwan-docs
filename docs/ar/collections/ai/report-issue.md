# الإبلاغ عن مشكلة

بلّغ عن خلل في المكتبة على https://github.com/diwan-dev/diwan-collections/issues.

## المشكلات الأمنية { #security-problems }

المشكلة الأمنية لا تُقدَّم كـ issue عامة ولا كنقاش عام ولا كـ pull request. بلّغ عنها بسرية، كما يقول `SECURITY.md` في مستودع الكود، بالتفاصيل نفسها أدناه. لا تستعمل `gh issue create` لها أبدًا، ولا يجوز للـ agent ذلك.

## قبل أن تبلّغ { #before-you-file }

1. راجع دليل [القوائم](../lists.md). بعض السلوك الذي يبدو خاطئًا قاعدة موثّقة، مثل قائمة للقراءة فقط ترمي `UnsupportedOperationException`، أو `sole` التي ترمي حين يطابق أكثر من عنصر.
2. في Kotlin تأكد أن الاستدعاء يصل إلى المكتبة لا إلى دالة من المكتبة القياسية مثل `first()`.
3. اختصر الفشل إلى أصغر كود يفشل.

## القالب { #template }

```markdown
**Diwan Collections version:**
**Java version or Android API level:**
**Java or Kotlin:**

**Minimal code:**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

الخطأ الكامل مهم. الرسالة العليا وحدها كثيرًا ما تخفي السبب تحتها. وسلسلة الأسباب (cause chain) هي أسطر `Caused by:` في أثر المكدس.

## لا تضمّن أبدًا { #never-include }

- الأسرار والـ tokens ومفاتيح الـ API.
- بيانات تعرّف بشخص. استبدل بها قيمًا بديلة.
- مشروعك كله. المثال الأدنى أسرع إصلاحًا.

## قدّمه بـ GitHub CLI { #file-it-with-the-github-cli }

اكتب البلاغ في ملف ثم:

```bash
gh issue create --repo diwan-dev/diwan-collections \
  --title "sole(predicate) returns the wrong count in the exception" \
  --body-file issue.md
```

يستطيع الـ agent فعل الشيء نفسه بمهارة `diwan-collections-report-issue`. يجمع الإصدار والمنصة، ويكتب الملف، ويطلب منك مراجعته قبل أن يقدّم أي شيء. انظر [المهارات](skills.md).
