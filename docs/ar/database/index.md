# Diwan Database

Diwan Database هي طبقة قواعد بيانات لـ Java: باني استعلامات وباني مخطط و`migration` ونماذج. أسماء دوالها تُقرأ كالإنجليزية العادية: `where` و`orderBy` و`firstOrCreate` و`migrate`. وتستعمل أدوات Java نفسها: `Optional` و`java.time` وtry-with-resources (بنية Java لإغلاق المورد تلقائيًا) والاستثناءات غير المفحوصة (unchecked exceptions).

أنت تكتب SQL واستدعاءات الـ query builder (باني الاستعلامات) والـ `migration` (تهجير قاعدة البيانات) والـ models (النماذج). والمكتبة ترسلها إلى SQLite أو PostgreSQL، على الخادم أو سطح المكتب أو Android.

## نظرة أولى { #a-first-look }

يطلب كودك من `DatabaseManager` ما يحتاجه. الـ driver قيمة في الإعداد، فالانتقال من SQLite إلى PostgreSQL يغيّر الإعداد لا الكود.

=== "Java"
    ```java
    QueryFactory db = manager.query();      // from the connection's configuration, no driver class in your code
    db.table("users").insert(Map.of("email", "ada@example.com"));
    Rows rows = db.table("users").orderByDesc("id").limit(10).get();
    ```
=== "Kotlin"
    ```kotlin
    val db = manager.query()      // from the connection's configuration, no driver class in your code
    db.table("users").insert(mapOf("email" to "ada@example.com"))
    val rows = db.table("users").orderByDesc("id").limit(10).get()
    ```

تبني صفحة [البدء](getting-started.md) الـ manager.

## الوحدات { #modules }

| الوحدة | الإحداثيات | ماذا تعطيك |
|---|---|---|
| Core | `org.aristonis:diwan-database:0.8.0` | `Connection` والمعاملات (transactions) و`DatabaseManager` وباني الاستعلامات وباني المخطط (schema builder) والـ `migration`. اعتماداه الوحيدان وقت التشغيل هما `diwan-collections` و`diwan-contracts`. |
| SQLite | `org.aristonis:diwan-database-sqlite:0.8.0` | قواعد (grammar) SQLite وقواعد المخطط والمحرك. تُستعمل مع `diwan-database-sqlite-jdbc` على JVM، أو مع `diwan-database-android` على Android. |
| SQLite على JVM | `org.aristonis:diwan-database-sqlite-jdbc:0.8.0` | الـ `SQLiteConnector` لتطبيقات JVM. يجلب مشغّل SQLite JDBC (`org.xerial:sqlite-jdbc`). |
| PostgreSQL | `org.aristonis:diwan-database-pgsql:0.8.0` | قواعد PostgreSQL وقفل للـ `migration`. تضيف مشغّل PostgreSQL JDBC (واجهة Java للاتصال بقواعد البيانات) بنفسك. |
| Eloquent (طبقة النماذج والعلاقات) | `org.aristonis:diwan-database-eloquent:0.8.0` | النماذج والعلاقات والتحميل المسبق (eager loading) والـ casts والـ scopes والحذف الناعم (soft deletes) وأحداث النموذج. |
| Android | `org.aristonis:diwan-database-android:0.8.0` | مشغّل (driver) فوق `SQLiteDatabase` الخاصة بـ Android. |
| Testing | `org.aristonis:diwan-database-testing:0.8.0` | أدوات للاختبار، مثل `RefreshDatabase`. |

## المنصات وقواعد البيانات { #platforms-and-databases }

- Java 17 أو أحدث. ملف JAR هو bytecode عادي لـ Java 17 ومُختبَر على JDK 17 و21 و25.
- Android 9 (API 28) أو أحدث، عبر وحدة Android. انظر [Android](android.md).
- Spring وغيرها من الحاويات، عبر connection provider (مزوّد اتصالات JDBC) يُبلّغ عن معاملة الحاوية. عندها تعمل Diwan داخلها بـ savepoint (نقطة حفظ داخل المعاملة) ولا تُنهي المعاملة أبدًا.
- قواعد البيانات: SQLite وPostgreSQL. MySQL وSQL Server غير مدعومتين.


## وكلاء الذكاء الاصطناعي { #ai-agents }

تشحن Diwan ملف قواعد ومهارات (skills) في مجلد `ai/` داخل مستودع الكود، ليكتب وكلاء البرمجة كود Diwan صحيحًا. ابدأ بـ[نظرة عامة على وكلاء الذكاء الاصطناعي](ai/index.md)، ثم اقرأ [ملف قواعد الـ agent](ai/agent.md) و[المهارات](ai/skills.md).

## الأمان { #security }

بلّغ عن الثغرات بسرية عبر [الإبلاغ الخاص عن الثغرات في GitHub](https://github.com/diwan-dev/diwan-database/security/advisories/new). لا تفتح أبدًا issue عامة بخصوصها.

## إلى أين تذهب بعد ذلك { #where-to-go-next }

| تريد أن | اقرأ |
|---|---|
| تثبّت المكتبة وتشغّل أول استعلام | [البدء](getting-started.md) |
| تفتح اتصالات وتشغّل معاملات وتراقب الاستعلامات وتضبط pool (مجمّع الاتصالات) | [الاتصالات والمعاملات](connections.md) |
| تقرأ الصفوف وتكتبها بـ `where` و`join` و`paginate` | [Query builder](query-builder.md) |
| تنشئ الجداول وتعدّلها | [Schema](schema.md) |
| تدير إصدارات المخطط | [Migrations](migrations.md) |
| تعمل بأصناف بدل الصفوف | [Models](models.md) و[Relations](relations.md) |
| تشغّل على هاتف | [Android](android.md) |
| تعرف السلوكيات المتوقعة مسبقًا | [خيارات التصميم](differences.md) |
| تلتقط الأخطاء وتفهمها | [الأخطاء](errors.md) |
| تبحث عن صنف أو دالة | [مرجع API](api-reference.md) |
| تنتقل بين الإصدارات | [الترقية](upgrade.md) |
| تساعد وكيل برمجة بالذكاء الاصطناعي على كتابة كود Diwan | [نظرة عامة على وكلاء الذكاء الاصطناعي](ai/index.md) |
| تفهم مصطلحًا | [المسرد](glossary.md) |
