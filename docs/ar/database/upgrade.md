# دليل الترقية

تسرد هذه الصفحة التغييرات بين الإصدارات مع الخطوات المطلوبة. ابدأ من [البدء](getting-started.md).

## من 0.5.0 إلى 0.6.0

كسر في المصدر وفي الـ binary. أُزيلت دوال البحث التي تأخذ `boolean caseSensitive`، وأُزيلت معها
`searchPattern(String, SearchWhere.Anchor, boolean)`. استخدم بدلًا منها الدوال التي تأخذ `SearchOptions`،
وهي تأخذ العمود والقيمة نفسيهما مع وسيط `SearchOptions`. الشيفرة المترجمة على 0.5.0 ترمي `NoSuchMethodError`
وقت التشغيل إلى أن تُعاد ترجمتها.

الأعضاء السبعة والعشرون المُزالة:

- `Builder`: 12 دالة `(String, String, boolean)`: `whereContains` و`orWhereContains`
  و`whereNotContains` و`orWhereNotContains` و`whereStartsWith` و`orWhereStartsWith`
  و`whereNotStartsWith` و`orWhereNotStartsWith` و`whereEndsWith` و`orWhereEndsWith`
  و`whereNotEndsWith` و`orWhereNotEndsWith`.
- `EloquentBuilder`: الدوال الاثنتا عشرة نفسها.
- `searchPattern(String, SearchWhere.Anchor, boolean)` في قواعد الاستعلام (query grammar)
  و`SQLiteQueryGrammar` و`PostgresQueryGrammar`.

خطوات الترحيل:

1. استبدل `true` بـ `SearchOptions.caseSensitive()`.
2. استبدل `false` بـ `SearchOptions.DEFAULT`، أو احذف الوسيط، فصيغة الوسيطين تستخدم القيمة الافتراضية.
3. إذا كان الخيار متغيرًا، استخدم `SearchOptions.DEFAULT.withCaseSensitive(flag)`.
4. أعد ترجمة كل الشيفرة المبنية على 0.5.0.
5. إذا كانت قاعدة مخصصة (custom grammar) تتجاوز `searchPattern`، فانقلها إلى صيغة `SearchOptions`
   وضع عليها `@Override`.

```java
import org.aristonis.diwan.database.query.SearchOptions;

// 0.5.0
query.whereContains("email", "@example", true);
query.whereStartsWith("name", "A", false);

// 0.6.0
query.whereContains("email", "@example", SearchOptions.caseSensitive());
query.whereStartsWith("name", "A");
```

القواعد المخصصة تحتاج التغيير نفسه. كانت القاعدة تتجاوز صيغة `boolean`:

```java
// 0.5.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, boolean caseSensitive) {
    return super.searchPattern(value, anchor, caseSensitive);
}
```

وبعد التغيير تتجاوز صيغة `SearchOptions`:

```java
// 0.6.0
@Override
public String searchPattern(String value, SearchWhere.Anchor anchor, SearchOptions options) {
    return super.searchPattern(value, anchor, options);
}
```

تحذير: الصنف الذي ما زال يعلن `searchPattern(String, SearchWhere.Anchor, boolean)` بلا `@Override`
يُترجم على 0.6.0، لكن هذه الدالة لا تُستدعى أبدًا. فالـ builder يستدعي صيغة `SearchOptions`،
فيمر البحث عبر الدالة الموروثة. احذف دالة `boolean`، وأعلن صيغة `SearchOptions` مع `@Override`
ليفحصها المترجم مقابل توقيع الأساس.

## من 0.3.0 إلى 0.4.0

متوافق في المصدر. تعيد `index()` و`unique()` الآن `IndexDefinition` بدل `void`، فالشيفرة التي تتجاهل القيمة المُرجعة تُترجم كما هي. أما الشيفرة المترجمة على 0.3.0 فيجب إعادة ترجمتها، لأن توقيع الدالة تغيّر في الـ bytecode.

## من 0.2.0 إلى 0.3.0

لا حاجة لتغيير الشيفرة: الإصدار 0.3.0 يضيف واجهات فقط. تغيّر سلوك واحد قد يلاحظه اختبار:

- كل رسالة خطأ من المشغّل أو الاستعلام تنتهي الآن بخطأ Diwan، مثل
  `[DWN-CST-0001 unique violation: users_email_unique (email)]`. لا شيء يُستبدل: النص الأصلي و`sqlState()` و`vendorCode()` و`kinds()` و`databaseMessage()` كما هي. الاختبار الذي يقارن الرسالة كاملة يفشل؛ طابِق بدايتها، أو اقرأ `error().code()` بدلًا من ذلك.

## من 0.1.0 إلى 0.2.0

لا يلزم أي تغيير في الكود: الإصدار 0.2.0 يضيف واجهات فقط. تغيّر سلوك أربعة أشياء بطريقة قد يلاحظها اختبار:

- على SQLite صار `lock(LockStrength.NO_KEY_UPDATE)` و`lock(LockStrength.KEY_SHARE)` يعملان دون أن يكتبا شيئًا، كبقية قوى القفل، ولم يعودا يرميان استثناءً.
- رسالة `DriverException` تحتفظ بنصها القديم، وقد تضيف بعده `: ` مع الأنواع التي تعرّفها Diwan، واسم رمز النتيجة على SQLite. طابِق بداية الرسالة لا الرسالة كلها.
- رسالة `MigrationChecksumException` تنصح الآن بإرجاع الـ migration كما كانت، و`repairChecksums` للاسترداد فقط.
- خيار `busy_timeout`، إذا ضُبط، يسري الآن على ملفات قواعد SQLite أيضًا، فينتظر الكاتب المشغول تلك المدة بدل الثواني الثلاث الافتراضية للمشغّل.
