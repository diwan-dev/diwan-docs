# خيارات التصميم

تسرد هذه الصفحة سلوكيات ينبغي أن يعرفها القارئ مسبقًا. كل منها قرار مقصود، وليس ميزة ناقصة.

## اللغة وأشكال القيم المُرجَعة { #language-and-return-shapes }

| الموضوع | كيف تعمل Diwan |
|---|---|
| غير موجود | `find` و`first` و`selectOne` و`scalar` تعيد `Optional`؛ و`findOrFail` ترمي استثناءً |
| التواريخ | `java.time` وأنماط `DateTimeFormatter` (`yyyy-MM-dd`) |
| الصفوف | `Rows` للقراءة فقط من `Row`، بترتيب الـ select |
| سرد الأعمدة | `getColumns` تعيد كائنات `ColumnInfo` مكتوبة النوع |
| القراءة الكسولة | `getAttribute("posts")` لا تحمّل علاقة أبدًا؛ استعمل `related` أو `relatedMany` |
| إيجاد العلاقة | دالة مكتوبة النوع مع مدخل في `RelationMap`، فلا يكسرها R8 (أدوات تصغير الكود وتشويشه في Android) |
| أسماء morph والـ global scope | تمرّر الاسم بنفسك |

## الاتصالات والاستعلامات { #connections-and-queries }

| الموضوع | كيف تعمل Diwan |
|---|---|
| المعاملات | استدعاءات الجذر داخل `transaction(...)` الخاصة به تنضم إليها (ربط الخيط مفعّل افتراضيًا). ومع `threadBoundTransactions(false)` أو داخل نطاق `beginTransaction()` أو داخل معاملة بدأت على اتصال `session(...)` يرفضها الوضع الصارم (strict)؛ استعمل `tx` الذي أُعطيته |
| قيم الـ bindings في الأخطاء | مخفية افتراضيًا؛ فعّل `showBindingsInErrors` |
| `upsert` بقائمة تحديث فارغة | تترك الصف المتعارض كما هو |
| أوضاع القفل | `LockStrength` و`LockWait` المكتوبان فقط، بلا نص قفل خام |
| `paginate` على استعلام `distinct` | يعدّ الصفوف المميّزة |
| `cursor()` | تعيد `QueryCursor` تغلقه أنت؛ والذي لا يُغلق يحتفظ باتصاله |
| رموز الـ cursor (مؤشر يقرأ الصفوف واحدًا واحدًا) والصفحات | غير موقّعة؛ المزوَّر منها لا يحقن SQL لكنه قد يطلب صفوفًا أخرى مسموحة |
| `chunk` على جدول يكبر | تقسيم بالـ offset (إزاحة)، فاستعمل `chunkById` |
| جملة فاشلة في معاملة PostgreSQL | يرفض Diwan بنفسه الجملة التالية أو الـ commit أو تحرير الـ savepoint، برسالة تطلب التراجع |
| `whereRaw('? is null', ...)` على PostgreSQL | العلامة `?` وحدها تحتاج إلى cast، مثل `?::text is null`، لأن الخادم لا يعرف نوعها |
| `NaN` أو Infinity في numeric على PostgreSQL | يفشل بخطأ يسمّي العمود؛ أما أعمدة `float` و`double` فتعيد NaN |

## النماذج { #models }

| الموضوع | كيف تعمل Diwan |
|---|---|
| البيانات المخزَّنة التالفة | `InvalidCastException` تسمّي النموذج والمفتاح والـ cast (تحويل نوع قيمة الـ attribute عند القراءة والكتابة) |
| فحص التغيّر | JSON بالبنية، والأعداد العشرية ضمن 4 ULP، واللحظات كـ instants |
| `delete()` على نموذج غير موجود في القاعدة | تعيد `false` |
| `increment` على نموذج غير موجود في القاعدة | مرفوضة |
| `saveOrFail` | تحفظ في transaction (معاملة) خاصة وترمي حين لا يكون لنموذج غير تلقائي المفتاح ما يُدرَج |
| الكتابة عبر علاقة من أب بلا مفتاح | `DiwanDatabaseException` قبل أي SQL |
| التحميل المسبق والمفاتيح الفارغة | تُهمَل المفاتيح الفارغة |
| `with` على العلاقة نفسها مرتين | تنفّذ القيدين معًا |
| `limit` في قيد التحميل المسبق | مرفوض، لأنه سيقطع صفوف كل الآباء معًا |
| listeners (مستمعو الأحداث) | `false` وحدها توقف |
| `withoutEvents` | تكتم الـ thread (خيط تنفيذ) المستدعي فقط، وتبقى hooks النموذج نفسه تعمل |
| الـ global scopes | لكل صنف الـ scopes المسجَّلة على `ModelQuery` الخاص به |
| `forceDelete()` على builder | تتخطى scope الحذف الناعم فقط |
| morph map | إلزامية ما لم تستدع `requireMorphMap(false)` |
| `oldestOfMany` بين المتعادلين | تعيد المفتاح الأدنى |
| `is` بين نموذجين بلا مفتاح | `false`: هذا النموذج لا يطابق إلا نفسه |
| `unique()` على قائمة نماذج | تُبقي النسخة الأولى من كل صف، ولا تحذف نموذجًا بلا مفتاح |
| `unique` و`diff` و`intersection` على قائمة نماذج | تقارن المفتاح والجدول والاتصال، لا المفتاح وحده |

## فحص المخطط { #schema-inspection }

| الموضوع | كيف تعمل Diwan |
|---|---|
| الأعمدة المخفية للجدول الافتراضي (virtual table) | لا تُسرد في `getColumns` |
| `hasIndex` | لا نوع طريقة للفهرس: SQLite لا تملك واحدًا. وبدلًا منه يرشّح enum اسمه `IndexType` (`PRIMARY` و`UNIQUE`) |

## تعديل المخطط { #schema-changes }

| الموضوع | كيف تعمل Diwan |
|---|---|
| `foreignIdFor` | تأخذ `ForeignKeySource`، و`ModelKeys.of(User.class)` تبني واحدًا من نموذج |
| أنواع مفاتيح النماذج | `ModelKeys` ترفض أي مفتاح ليس عددًا صحيحًا ولا UUID ولا ULID برمي `DiwanDatabaseException`؛ ويمكن لمصدر المفتاح أن يحدد ما يحتاجه |
| `comment()` على الجدول | تكتبه PostgreSQL. وتتخطاه SQLite وAndroid بلا خطأ. وMySQL غير مدعومة |
| `temporary()` | تعمل `schema.table` على جدول مؤقت في SQLite للإضافات البسيطة؛ ويُرفض التغيير الذي يحتاج إعادة بناء الجدول برمي `DiwanDatabaseException` |
| `createDatabase(name)` على PostgreSQL | لا توجد جملة encoding. تأخذ قاعدة البيانات الجديدة الترميز الافتراضي للخادم، أو ترميز القالب حين تنسخه |
| `createDatabase(name)` على SQLite | تفشل إذا كان الملف موجودًا، ولا تستبدله أبدًا |
| `dropDatabaseIfExists(name)` على SQLite | تعيد `false` حين لا يوجد ملف، وتحذف أيضًا ملفات `-wal` و`-shm` و`-journal` |

## ميزات إضافية { #additional-features }

- الفهارس الجزئية: `where` و`whereNull` و`whereNotNull` على الفهرس.
- ترتيب الفهرس والـ collation: `asc` و`desc` و`collate` على الفهرس.
- `DiwanError.table()`، أي الجدول الذي يخصّه الفشل.
- `QueryFactory.restartIdentities(tables)` و`RefreshDatabase.rollback(...).restartingIdentities()`، وهما يعيدان عدّادات الهوية (identity) والـ `serial` في PostgreSQL إلى بدايتها، فترى اختبارات وضع rollback الأرقام نفسها في كل تشغيل.
- `createDatabase(name, template)` و`createDatabase(name, template, CopyStrategy)`، وهما تنسخان قاعدة بيانات. يحدد `CopyStrategy` (`StandardCopyStrategy.FILE_COPY` أو `PostgresCopyStrategy.WAL_LOG`) طريقة النسخ في PostgreSQL 15 وما بعده.
- `dropDatabaseIfExists(name, force)`، وتنهي الجلسات المتصلة بقاعدة البيانات أولًا في PostgreSQL 13 وما بعده.
- `RefreshDatabase.template(...)`، وهو وضع اختبار يحصل فيه كل اختبار على نسخة خاصة به من قالب طُبِّقت عليه الـ migrations، فيجوز له التثبيت الفعلي والعمل بالتوازي.

## غير مدعوم { #not-supported }

- أصناف أحداث مخصّصة، وأسماء أحداث نصية، وlisteners بالنمط العام (wildcard).
- `ObservedBy`؛ سجّل observer (مراقب لأحداث النموذج) بـ `observe`.
- MySQL وSQL Server وقواعد البيانات الأخرى. المدعوم: SQLite وPostgreSQL وAndroid.

انظر أيضًا [النماذج](models.md) و[العلاقات](relations.md) و[Query builder](query-builder.md).
