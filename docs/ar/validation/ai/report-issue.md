# الإبلاغ عن مشكلة

بلّغ عن خلل في المكتبة على https://github.com/diwan-dev/diwan-validation/issues.

## المشكلات الأمنية { #security-problems }

المشكلة الأمنية لا تُقدَّم كـ issue عامة ولا كنقاش عام ولا كـ pull request. بلّغ عنها بسرية، كما يقول `SECURITY.md` في مستودع الكود، بالتفاصيل نفسها أدناه. لا تستعمل `gh issue create` لها أبدًا، ولا يجوز للـ agent ذلك.

## قبل أن تبلّغ { #before-you-file }

1. راجع صفحة [الأخطاء](../errors.md) وأدلة [المُدقّق](../guides/validator.md) و[كتابة القواعد](../guides/rules.md) و[قواعد النوع](../guides/type-rules.md) و[الحضور](../guides/presence-rules.md) و[المقارنة](../guides/comparison-rules.md) و[الحجم](../guides/size-rules.md) و[المجموعات](../guides/set-rules.md) و[النص](../guides/text-rules.md) و[التواريخ](../guides/date-rules.md) و[الصيغ](../guides/format-rules.md) و[القواعد التي تحمل قواعد](../guides/holding-rules.md) و[الإعدادات](../guides/configuration.md) و[الاختبار](../guides/testing.md) و[البيانات المتداخلة](../guides/nested-data.md). بعض السلوك الذي يبدو خاطئًا قاعدة موثّقة، مثل أن الحقل الغائب يتخطى كل قاعدة ليست implicit، وأن `validated()` تترك البيانات التي لا قاعدة لها، وأن الحقل الأب الذي تحته قواعد يعيد أبناءه المذكورين في القواعد فقط.
2. تأكد من مفاتيح القواعد: المفتاح مسار بنقاط، وترفض `make` و`sometimes` المفتاح الفارغ أو المقطع الفارغ.
3. اختصر الفشل إلى أصغر كود يفشل: خريطة إدخال واحدة وصنف قاعدة واحد.

## القالب { #template }

```markdown
**Diwan Validation version:**
**Java version or Android API level:**

**Minimal code (rule classes included):**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

الخطأ الكامل مهم. رسالة السطر الأول وحدها كثيرًا ما تخفي السبب تحتها.

## لا تضمّن أبدًا { #never-include }

- الأسرار والـ tokens ومفاتيح الـ API.
- بيانات إدخال تعرّف بشخص، أو أي إدخال حقيقي. استبدل بها قيمًا بديلة.
- مشروعك كله، أو نتيجة `errors()` كاملة. المثال الأدنى أسرع إصلاحًا.

## قدّمه بـ GitHub CLI { #file-it-with-the-github-cli }

اكتب البلاغ في ملف، واعرضه على من طلبه، وبعد موافقته:

```bash
gh issue create --repo diwan-dev/diwan-validation \
  --title "<one line: the call and what it did>" \
  --body-file issue.md
```

يستطيع الـ agent فعل الشيء نفسه بمهارة `diwan-validation-report-issue`. يجمع الإصدار والمنصة، ويكتب الملف، ويطلب منك مراجعته قبل أن يقدّم أي شيء. انظر [المهارات](skills.md).
