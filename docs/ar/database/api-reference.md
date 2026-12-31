# مرجع الـ API

Javadoc (توثيق الواجهة المولَّد من تعليقات Java) لكل وحدة، الإصدار 0.8.0، على javadoc.io:

[`diwan-database`](https://javadoc.io/doc/org.aristonis/diwan-database/0.8.0) · [`diwan-database-sqlite`](https://javadoc.io/doc/org.aristonis/diwan-database-sqlite/0.8.0) · [`diwan-database-sqlite-jdbc`](https://javadoc.io/doc/org.aristonis/diwan-database-sqlite-jdbc/0.8.0) · [`diwan-database-pgsql`](https://javadoc.io/doc/org.aristonis/diwan-database-pgsql/0.8.0) · [`diwan-database-android`](https://javadoc.io/doc/org.aristonis/diwan-database-android/0.8.0) · [`diwan-database-testing`](https://javadoc.io/doc/org.aristonis/diwan-database-testing/0.8.0) · [`diwan-database-eloquent`](https://javadoc.io/doc/org.aristonis/diwan-database-eloquent/0.8.0)

ويمكنك أيضًا بناء موقع موحّد لكل الوحدات، فيه بحث عبرها، من المستودع بالأمر `./gradlew apiDocs`.

كل الوحدات (modules) تستعمل المجموعة `org.aristonis` والإصدار `0.8.0`. والحزم تحت `org.aristonis.diwan.database`.

| الوحدة (artifact) | أضفها حين | أهم الأصناف |
|---|---|---|
| `diwan-database` | دائمًا | `Connection` و`TransactionScope` و`Migrator` و`Migration` و`Schema` و`Blueprint` و`QueryFactory` و`Builder` و`QueryCursor` و`DatabaseManager` و`DatabaseConfig` و`DatabaseConfigFile` |
| `diwan-collections` | دائمًا، يجلبه `diwan-database` | `Enumerable` و`EnumerableList` و`EnumerableMap` و`AbstractEnumerableList` |
| `diwan-contracts` | دائمًا، يجلبه `diwan-database` | `Arrayable` و`Jsonable` و`JsonEncoder` و`DiwanContractsJsonEncodingException` |
| `diwan-database-sqlite` | تستعمل SQLite على Android، أو على JVM مع `diwan-database-sqlite-jdbc` | `SQLiteSchema.of(db)` و`SQLiteQuery.of(db)` |
| `diwan-database-sqlite-jdbc` | تستعمل SQLite على JVM | `SQLiteConnector` |
| `diwan-database-pgsql` | تستعمل PostgreSQL | `PostgresSchema.of(db)` و`PostgresQuery.of(db)` و`PostgresMigrationLock` |
| `diwan-database-android` | تعمل على Android | `AndroidSqliteDriver` و`AndroidConnector` |
| `diwan-database-testing` | اختباراتك تستعمل قاعدة البيانات (نطاق الاختبار) | `RefreshDatabase` و`DatabaseAssertions` |
| `diwan-database-eloquent` | تستعمل النماذج | `Model` و`ModelQuery` و`EloquentBuilder` و`ModelCollection` و`Scope` و`ModelObserver` و`Casts` و`RelationMap` |

## الحزم { #packages }

| الحزمة | المحتوى |
|---|---|
| `org.aristonis.diwan.database` | `Connection` و`ConnectionBuilder` و`TransactionScope` و`LoggedQuery` و`Row` و`Rows` |
| `org.aristonis.diwan.collection` | `Enumerable` و`EnumerableList` و`EnumerableMap` |
| `org.aristonis.diwan.collection.list` | `AbstractEnumerableList` |
| `org.aristonis.diwan.collection.exception` | `DiwanCollectionsItemNotFoundException` و`DiwanCollectionsMultipleItemsFoundException` |
| `org.aristonis.diwan.contracts.support` | `Arrayable` و`Jsonable` و`JsonEncoder` و`DiwanContractsJsonEncodingException` |
| `...database.driver` و`...database.jdbc` | واجهة الـ driver (مشغّل) ومحوّل JDBC (واجهة Java للاتصال بقواعد البيانات) |
| `...database.schema` | `Schema` و`Blueprint` و`ColumnDefinition` و`ForeignKeyDefinition` |
| `...database.migrations` | `Migration` و`Migrator` و`MigrationChecksum` و`MigrationResult` |
| `...database.query` | `QueryFactory` و`Builder` و`JoinClause` و`LengthAwarePage` و`SimplePage` و`CursorPage` و`Cursor` |
| `...database.config` | `DatabaseConfigFile`: كل مفاتيح إعدادات الحزمة وقيمها الافتراضية، بوصفه `ConfigFile` من contracts. |
| `...database.manager` | `DatabaseManager` و`DatabaseConfig` و`ConnectionConfig` و`Connector`. |
| `...database.eloquent` | `Model` و`ModelQuery` و`EloquentBuilder` و`ModelCollection` |
| `...database.exception` | `QueryException` |
| `...database.eloquent.page` | `ModelPage` |
| `...database.eloquent.scope` | `Scope` |
| `...database.eloquent.casts` | `Cast` و`Casts` و`CastMap` |
| `...database.eloquent.json` | `JsonCodec` |
| `...database.eloquent.relations` | `HasOne` و`HasMany` و`BelongsTo` و`BelongsToMany` و`HasManyThrough` و`MorphTo` و`Pivot` و`MorphMap` |

الأصناف في الحزم المسمّاة `internal` ليست جزءًا من الـ API العام.

## أنواع الإعدادات { #configuration-types }

- تقرأ `DatabaseConfig.from(ConfigFile file, ConfigSource env)` الإعدادات. يأتي `ConfigFile` و`ConfigSource` من `org.aristonis.diwan.contracts.config`. مرّر `new DatabaseConfigFile()` أو نسختك منه.
- تقرأ `DatabaseConfig.from(ConfigSource config)` القيم التي تحت `database` في مستودع إعدادات التطبيق، وهو `MapConfigRepository` من `diwan-config` مبني بملف الإعداد. انظر [مع diwan-config](configuration.md#with-diwan-config).
- `DatabaseConfigFile` هو التعريف: كل مفتاح مع قيمته الافتراضية. و`DatabaseConfig` هو النتيجة المحمَّلة التي يعمل بها الـ manager.
- ترجع `ConnectionConfig.prefix()` قيمة `Optional<String>`. وترجع `strictTransactions()` و`threadBoundTransactions()` قيمة `Optional<Boolean>`. وتكون كل منها فارغة حين لا تُضبط القيمة.
- تقرأ `ConnectionConfig.option(name, type)` خيارًا واحدًا من الاتصال وترفض القائمة أو المجموعة. وترجع `key(name)` مفتاحه الكامل. ويستعملهما الـ connector المخصص، انظر [الـ connectors المخصصة](configuration.md#custom-connectors).
- ترجع `ConnectionConfig.readConfig()` إعداد جانب القراءة، فارغًا إن لم يوجد. وفيه تستعمل `option` و`key` مجموعة `read` للإعداد الذي تعيّنه تلك المجموعة.

كل المفاتيح: [الإعدادات](configuration.md).

## أنواع النتائج { #result-types }

| النوع | الحزمة | المحتوى |
|---|---|---|
| `Row` | `org.aristonis.diwan.database` | صف نتيجة واحد للقراءة فقط: `get` و`get(column, Class)` و`getString` و`getInt` و`getLong` و`getDouble` و`getBigDecimal` و`getBoolean` و`has` و`columns` و`toMap`، و`Row.of(map)`. العمود غير الموجود يرمي `DiwanDatabaseException`، والقيمة `NULL` في SQL تُقرأ `null`. |
| `Rows` | `org.aristonis.diwan.database` | قائمة `List<Row>` للقراءة فقط وهي أيضًا `Enumerable<Row>`: `values(column)` و`keyed(keyColumn, valueColumn)` و`toMaps()`، و`Rows.of(list)`. تعيدها `get()` و`Connection.select` و`items()` في الصفحات. |
| `Enumerable<T>` | `org.aristonis.diwan.collection` | تسلسل نتائج للقراءة فقط: `stream` و`toList` و`toSet` و`toMap(key)` و`toMap(key, value)` و`groupBy(key)` (تعيد `EnumerableMap`) و`findFirst` و`count` و`isEmpty`. الدالة `iterator()` وحدها مجردة. |
| `EnumerableList<T>` | `org.aristonis.diwan.collection` | قائمة `List<T>` للقراءة فقط وهي أيضًا `Enumerable<T>`؛ كل تعديل يرمي `UnsupportedOperationException`. تصنع `EnumerableList.of(list)` نسخة للقراءة فقط. تعيدها `pluck(column)` و`Rows.values(column)` و`modelKeys()`. |
| `EnumerableMap<K, V>` | `org.aristonis.diwan.collection` | خريطة `Map` للقراءة فقط تحتفظ بترتيب مدخلاتها. تعيد `groupBy(key)` كائن `EnumerableMap<K, EnumerableList<T>>`. |
| `AbstractEnumerableList<T>` | `org.aristonis.diwan.collection.list` | الصنف الأساس للقوائم القابلة للتعداد للقراءة فقط؛ دوال التعديل فيه `final`، ويوفّر الصنف الفرعي `get(int)` و`size()` (ويعلن `RandomAccess` بنفسه حين تكون `get` ثابتة الزمن). يبني عليه `Rows` و`ModelCollection`. |
| `Arrayable<K, V>` | `org.aristonis.diwan.contracts.support` (الوحدة `org.aristonis.diwan.contracts`) | كائن يستطيع عرض نفسه خريطة: دالة واحدة هي `toMap()`. يطبّق `Row` و`Model` الواجهة `Arrayable<String, Object>`. خريطة الصف للقراءة فقط وقد تكون عرضًا (view) على الصف، وخريطة النموذج خريطة جديدة في كل استدعاء. |
| `Jsonable` | `org.aristonis.diwan.contracts.support` | كائن يكتب نفسه كـ JSON: `toJson()` و`toJson(JsonEncoder)`. يطبّقه `Model` ويضيف `toPrettyJson()`. |
| `JsonCodec` | `org.aristonis.diwan.database.eloquent.json` | كاتب JSON وقارئه في النموذج: تعيد `encoder()` الـ `JsonEncoder` الذي يكتب، وتقرأ `decode`. و`JsonCodec.standard()` هو المدمج. انظر [الـ JSON codec](models.md#json-codec). |

`Rows` و`ModelCollection` والقوائم التي تعيدها `pluck` و`values` و`modelKeys` هي `EnumerableList`. وتوفّر `findFirst(Predicate)` و`findLast()` و`lastWhere(Predicate)` و`firstOrFail()` و`sole()` و`containsWhere(Predicate)` و`doesntContainWhere(Predicate)` و`isNotEmpty()` و`search(Predicate)`. ترمي `firstOrFail` و`sole` الاستثناء `DiwanCollectionsItemNotFoundException` حين لا يوجد عنصر، وترمي `sole` الاستثناء `DiwanCollectionsMultipleItemsFoundException` حين يوجد أكثر من عنصر (كلاهما في `org.aristonis.diwan.collection.exception`). وللقوائم أيضًا `toJson()` و`toPrettyJson()`، وكلتاهما تقبل `JsonEncoder` كذلك، انظر [التسلسل](models.md#serialization).

انظر [صفوف النتيجة](query-builder.md#result-rows).

## أين يُشرح كل موضوع { #where-each-topic-is-documented }

- الاتصال والمعاملات: [الاتصالات](connections.md)
- الاستعلامات: [Query builder](query-builder.md)
- الجداول: [Schema builder](schema.md) و[التهجيرات](migrations.md)
- النماذج: [النماذج](models.md) و[العلاقات](relations.md)
- الإخفاقات: [الأخطاء](errors.md)
