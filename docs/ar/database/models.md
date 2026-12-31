# النماذج

النموذج (model) هو صنف واحد لكل جدول، بأسماء دوال مألوفة وواضحة. يحتفظ بخصائصه، ويعرف أيّها تغيّر،
ويكتب المتغيّر فقط. كل استعلام يمرّ عبر [query builder](query-builder.md) (منشئ الاستعلامات)، فتحصل على
الـ SQL نفسه الذي تحصل عليه من `table(...)`.

تعيش النماذج في `diwan-database-eloquent`:

=== "Gradle (Kotlin)"
    ```kotlin
    implementation("org.aristonis:diwan-database-eloquent:0.8.0")
    ```
=== "Gradle (Groovy)"
    ```groovy
    implementation 'org.aristonis:diwan-database-eloquent:0.8.0'
    ```
=== "Maven"
    ```xml
    <dependency>
        <groupId>org.aristonis</groupId>
        <artifactId>diwan-database-eloquent</artifactId>
        <version>0.8.0</version>
    </dependency>
    ```

## تعريف نموذج { #define-a-model }

يحتاج النموذج إلى مدخل `static` واحد. لا يستعمل reflection (الانعكاس في Java) ولا annotations ولا build plugin، ولذلك يعمل الصنف نفسه على Android.

=== "Java"
    ```java
    public final class User extends Model {
        public static final ModelQuery<User> query = ModelQuery.of(User.class, User::new);

        @Override
        protected List<String> fillable() {
            return List.of("name", "email");   // nothing is mass assignable until listed
        }
    }

    ModelQuery<User> users = User.query.on(manager.query());
    ```
=== "Kotlin"
    ```kotlin
    class User : Model() {
        override fun fillable(): List<String> {
            return listOf("name", "email")   // nothing is mass assignable until listed
        }

        companion object {
            val query: ModelQuery<User> = ModelQuery.of(User::class.java, ::User)
        }
    }

    val users: ModelQuery<User> = User.query.on(manager.query())
    ```

تربط `on(...)` المدخل بـ query factory (مصنع الاستعلامات)، وعادةً `manager.query()`، فلا يذكر النموذج أي صنف driver. داخل المعاملة ينضم النموذج المربوط بالاتصال الجذر إلى المعاملة في الخيط نفسه؛ انظر [النماذج داخل المعاملة](#models-inside-a-transaction). وعند إيقاف المعاملات المرتبطة بالخيط، اربط النموذج عبر `User.query.on(db.on(tx))` حتى تعمل كل العبارات على المعاملة. والنموذج المرتبط الذي يعرّف صنفه `connectionName()` يُبحث عن اسمه في محلّل أبيه؛ انظر [النموذج يبقى على اتصاله](connections.md#a-model-stays-on-its-connection).

## ضبط النموذج { #configure-a-model }

تجاوز (override) هذه الدوال لتغيير القيم الافتراضية:

| الدالة | القيمة الافتراضية |
|---|---|
| `table()` | الجمع بصيغة snake-case لاسم الصنف (`BlogPost` تعطي `blog_posts`) |
| `primaryKey()` و`keyType()` و`incrementing()` | `id` و`int` و`true` |
| `connectionName()` | الاتصال الافتراضي |
| `timestamps()` و`createdAtColumn()` و`updatedAtColumn()` | مفعّلة، `created_at`، `updated_at` |
| `timestampFormat()` و`dateFormat()` | نص بصيغة `yyyy-MM-dd HH:mm:ss` في [المنطقة الزمنية](#time-zone) للنموذج (UTC افتراضيًا)؛ و`TimestampFormat.INSTANT` لأعمدة instant (لحظة زمنية محددة) |
| `uniqueIdKind()` | `UniqueIdKind.NONE`؛ و`UUID` (الإصدار 7) أو `ULID` يولّد المفتاح عند الإدراج |
| `perPage()` | حجم الصفحة في `paginate()` بلا وسيط |
| `softDeletes()` و`deletedAtColumn()` | معطّل، `deleted_at` |
| `compositeKey()` | فارغة؛ قائمة غير فارغة تجعل المفتاح مركّبًا، انظر [المفاتيح المركبة](#composite-keys) |
| `attributeEncrypter()` | لا encrypter (فيفشل cast من نوع `encrypted` على قيمة غير null) |
| `attributeHasher()` | لا hasher (فيفشل cast من نوع `hashed` على قيمة غير null) |

يأتي الجمع من مجموعة قصيرة من القواعد الإنجليزية. تجاوز `table()` حين يخطئ التخمين.

## الإسناد الجماعي { #mass-assignment }

تضبط `fill` المفاتيح الموجودة في `fillable()` فقط وتتجاهل الباقي. مع الحماية الافتراضية (`guarded()` تساوي `*` و`fillable()` فارغة)
ترمي `fill` الاستثناء `MassAssignmentException`. أمّا `forceFill` و`Model.unguarded(...)` فتتجاوزان الحماية.

=== "Java"
    ```java
    User user = users.make(request);   // fills; "is_admin" in request is dropped
    user.save();
    ```
=== "Kotlin"
    ```kotlin
    val user = users.make(request)   // fills; "is_admin" in request is dropped
    user.save()
    ```

في النموذج الذي يحمي أي مفتاح، لا يضبط الإسناد الجماعي `rowid` و`oid`، بأي حالة أحرف، إلا إذا سمّتهما `fillable()`، لأن SQLite يعدّهما المفتاح الأساسي. والجدول الذي فيه عمود حقيقي بأحد هذين الاسمين يجب أن يدرجه. أما النموذج الذي `guarded()` فيه فارغة فيقبلهما كما يقبل المفتاح الأساسي.

## الخصائص والـ accessors والـ casts { #attributes-accessors-and-casts }

=== "Java"
    ```java
    found.setAttribute("name", "Ada L.");
    found.isDirty("name");      // true
    found.getDirty();           // {name=Ada L.}
    found.save();               // writes name and updated_at only
    found.save();               // clean: runs nothing
    ```
=== "Kotlin"
    ```kotlin
    found.setAttribute("name", "Ada L.")
    found.isDirty("name")      // true
    found.dirty                // {name=Ada L.}
    found.save()               // writes name and updated_at only
    found.save()               // clean: runs nothing
    ```

صرّح بالـ casts (تحويل نوع القيمة المخزَّنة) في `casts()` بالصيغة النصية أو بالدوال الجاهزة في `Casts`:

=== "Java"
    ```java
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("price", "decimal:2")                      // BigDecimal, scale 2
                .put("is_admin", "bool")                        // Boolean
                .put("options", "json")                         // Map or List
                .put("tags", "collection")                      // List
                .put("settings", "object")                      // Map
                .put("secret", "encrypted")                     // String, encrypted
                .put("payload", "encrypted:json")               // Map or List, encrypted
                .put("password", "hashed")                      // String, hashed
                .put("token", "binary:uuid")                    // UUID, 16 bytes
                .put("born_on", "date")                         // LocalDate
                .put("paid_at", Casts.datetime("dd/MM/yyyy"))   // Instant
                .put("status", Casts.enumOf(Status.class))      // the enum constant
                .build();
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("price", "decimal:2")                      // BigDecimal, scale 2
            .put("is_admin", "bool")                        // Boolean
            .put("options", "json")                         // Map or List
            .put("tags", "collection")                      // List
            .put("settings", "object")                      // Map
            .put("secret", "encrypted")                     // String, encrypted
            .put("payload", "encrypted:json")               // Map or List, encrypted
            .put("password", "hashed")                      // String, hashed
            .put("token", "binary:uuid")                    // UUID, 16 bytes
            .put("born_on", "date")                         // LocalDate
            .put("paid_at", Casts.datetime("dd/MM/yyyy"))   // Instant
            .put("status", Casts.enumOf(Status::class.java)) // the enum constant
            .build()
    }
    ```

قراءة الـ attribute تمرّ عبر الـ cast الخاص به، أما خريطة الـ attributes فتحفظ الشكل المخزَّن:

=== "Java"
    ```java
    Order order = orders.findOrFail(1);
    BigDecimal price = (BigDecimal) order.getAttribute("price");
    order.getAttributes().get("price");   // the stored form, "12.50"
    ```
=== "Kotlin"
    ```kotlin
    val order = orders.findOrFail(1)
    val price = order.getAttribute("price") as BigDecimal
    order.attributes["price"]   // the stored form, "12.50"
    ```

البيانات المخزَّنة التالفة، مثل JSON مكسور أو `"abc"` تحت `int`، ترمي `InvalidCastException`. ولا تُقرأ القيمة التالفة أبدًا على أنها `null` أو `0`.
يقارن فحص التغيّر (dirty check) بالمعنى: JSON بالبنية، واللحظات كـ instants، والتواريخ كتواريخ. قراءة قيمة cast (تحويل نوع قيمة الـ attribute عند القراءة والكتابة) لا تجعل النموذج dirty أبدًا،
لكن تعديل map أعادها cast من نوع `json` يفعل ذلك. ولكتابة cast خاص بك نفّذ `Cast<T>` (الدالتان `get` و`set`).

يقرأ cast من نوع `collection` مصفوفة JSON على أنها `List`، ويقرأ cast من نوع `object` كائن JSON على أنه `Map` يحتفظ بترتيب المفاتيح المخزَّن.
القيمة المخزَّنة من الشكل الآخر ترمي `InvalidCastException`، وكذلك كتابة قيمة من نوع خاطئ، ولا تحتوي أي من الرسالتين على القيمة.
العمود null والنص الفارغ والنص JSON `null` تُقرأ كلها `null`، وكتابة `null` تخزّن SQL NULL.
يمكن تعديل النتيجتين في مكانهما كما في نتيجة `json`، وتُرمَّز الكتابة كما يفعل `json`.
للعناصر المنمَّطة أو map منمَّط أو DTO، نفّذ `Cast<T>` بنفسك كما ورد أعلاه.

تخزّن casts من نوع `json` و`array` و`json:unicode` و`collection` و`object` قيمتها كنص JSON، وكذلك صيغها `encrypted:` قبل التشفير:

- الأحرف غير ASCII والرموز التعبيرية تُخزَّن كما هي، كنص UTF-8. ويتصرف `json:unicode` مثل `json` تمامًا.
- يمكن أن تحمل القيمة `Model` أو أي `Jsonable` آخر. يُخزَّن النموذج كنسخة من `toMap()` الخاصة به في تلك اللحظة ويُقرأ بعدها على أنه `Map`، لا على أنه نموذج. تترك النسخة السمات المخفية، لكنها تحمل السمات `encrypted` كنص بعد فك التشفير، وكذلك القيم المضافة بـ `appends()` والعلاقات المحمّلة. أخفِ ما لا يجوز تخزينه، أو استعمل cast من نوع `encrypted:json`. ونص `Jsonable` الخاص بك يُخزَّن بلا فحص، فإذا أعادت `toJson()` نصًّا تالفًا نتج صف لا يمكن قراءته.
- القيمة التي لا يمكن كتابتها ترمي `InvalidCastException` برمز `diwan.database.CAST_FAILED`، مع اسم الـ attribute في `key` واسم الـ cast في `cast`. وسببها (cause) هو `DiwanContractsJsonEncodingException` الذي يبيّن السبب.

يخزّن cast من نوع `encrypted` قيمته نصًّا ينتجه encrypter (المشفِّر). صيغ الـ cast هي
`encrypted` (قيمة `String`) و`encrypted:array` و`encrypted:json` (قيمة `Map` أو `List`)
و`encrypted:collection` (قيمة `List`) و`encrypted:object` (قيمة `Map`)؛ و`Casts.encrypted()` و
`Casts.encrypted(Cast)` هما الصيغتان المنمَّطتان. لا تقوم Diwan بأي تشفير. أنت تقدّم
`AttributeEncrypter` بتجاوز `attributeEncrypter()` في النموذج، وهو يحمل شيفرة التشفير ومفاتيحك أنت:

=== "Java"
    ```java
    public final class MyEncrypter implements AttributeEncrypter {
        @Override
        public String encrypt(String plain) { return yourOwnCipher.seal(plain); }

        @Override
        public String decrypt(String cipher) { return yourOwnCipher.open(cipher); }
    }

    // in the model
    private static final AttributeEncrypter ENCRYPTER = new MyEncrypter();

    @Override
    protected AttributeEncrypter attributeEncrypter() { return ENCRYPTER; }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncrypter : AttributeEncrypter {
        override fun encrypt(plain: String): String = yourOwnCipher.seal(plain)

        override fun decrypt(cipher: String): String = yourOwnCipher.open(cipher)
    }

    private val ENCRYPTER = MyEncrypter()  // one shared instance

    // in the model
    override fun attributeEncrypter(): AttributeEncrypter = ENCRYPTER
    ```

تذكّر هذه الحدود:

- يجب أن يكون العمود من نوع نصي، لا `jsonb`.
- لا يمكن استعمال عمود مشفَّر في جملة `where`، لأن قاعدة البيانات لا تحتفظ إلا بمخرجات الـ encrypter.
- القيمة null تخزّن SQL NULL وتُقرأ `null` دون استدعاء الـ encrypter.
- الاستثناء الصادر من `encrypt` أو `decrypt`، أو قيمة غير null بلا encrypter، يصلك على هيئة `InvalidCastException` سببها (cause) هو الاستثناء الأصلي.
- إن أعادت `hasPreviousKeys()` القيمة `true`، فإن الـ attribute المشفَّر الذي تغيّر نصّه المخزَّن يكون dirty حتى لو بقيت القيمة بعد فك التشفير نفسها، فيعيد الحفظ التالي تشفيره بالمفتاح الحالي. وقيمة JSON المشفَّرة التي قرأتها فقط تصبح dirty أيضًا.
- تعيد `toMap()` و`toJson()` القيمة بعد فك التشفير. أضف الـ attributes المشفَّرة إلى `hidden()` ما لم تقصد إظهارها.
- لا يشفّر إلا `setAttribute` و`fill`. الكتابة المباشرة للـ attributes وعمليات الإدراج أو التحديث عبر الـ query builder تخزّن ما تمرّره كما هو.
- تستدعي Diwan الدالة `attributeEncrypter()` في كل قراءة وكتابة وفحص dirty، فأعد نسخة واحدة مشتركة آمنة مع الخيوط. استخدم تشفيرًا موثَّقًا (authenticated) مع nonce جديد لكل قيمة، وحمّل المفاتيح من البيئة أو من مخزن مفاتيح، ولا تضع النص الصريح أو المفاتيح في رسائل الاستثناءات.

يخزّن cast من نوع `hashed` تجزئة أحادية الاتجاه لقيمة `String` في عمود نصي. صيغة الـ cast هي
`hashed`؛ و`Casts.hashed()` هي الصيغة المنمَّطة. لا تقوم Diwan بأي تجزئة. أنت تقدّم
`AttributeHasher` بتجاوز `attributeHasher()` في النموذج، وهو يغلّف مكتبة التجزئة الخاصة بك. استعمل
تجزئة كلمات مرور سليمة، bcrypt أو argon2، وأعد نسخة واحدة مشتركة آمنة مع الخيوط:

=== "Java"
    ```java
    public final class MyHasher implements AttributeHasher {
        @Override
        public String hash(String plain) { return yourOwnHash.make(plain); }

        @Override
        public boolean isHashed(String value) { return yourOwnHash.isHash(value); }

        @Override
        public boolean isCurrent(String hashed) { return yourOwnHash.isUpToDate(hashed); }  // override to refuse hashes below your minimum cost
    }

    // in the model
    private static final AttributeHasher HASHER = new MyHasher();

    @Override
    protected AttributeHasher attributeHasher() { return HASHER; }
    ```
=== "Kotlin"
    ```kotlin
    class MyHasher : AttributeHasher {
        override fun hash(plain: String): String = yourOwnHash.make(plain)

        override fun isHashed(value: String): Boolean = yourOwnHash.isHash(value)

        override fun isCurrent(hashed: String): Boolean = yourOwnHash.isUpToDate(hashed)  // override to refuse hashes below your minimum cost
    }

    private val HASHER = MyHasher()  // one shared instance

    // in the model
    override fun attributeHasher(): AttributeHasher = HASHER
    ```

تذكّر هذه الحدود:

- الـ cast للكتابة فقط. القراءة تعيد التجزئة المخزَّنة، والتحقق من كلمة المرور مهمة الـ hasher الخاص بك.
- يقبل الـ cast قيمة `String` فقط. أي قيمة أخرى تصلك على هيئة `InvalidCastException`.
- القيمة التي يقبلها `isHashed` هي تجزئة أصلًا. تبقى كما هي إن أعادت `isCurrent` القيمة `true`، وتُرفض في غير ذلك. لذا فالطلب الذي يرسل قيمة على شكل تجزئة يتخطّى الـ hasher وقواعد كلمة المرور لديك. تحقّق من المدخلات غير الموثوقة كنص صريح أولًا، أو أبقِ الـ attribute خارج `fillable()` واضبطه بنفسك. اجعل `isHashed` تطابق الصيغة والطول كاملين، وتجاوز `isCurrent` لترفض التجزئات الأضعف من الحد الأدنى للكلفة لديك.
- التحقق والمقارنة ثابتة الزمن وحدود المدخلات (يقرأ bcrypt أول 72 بايت فقط) من مهام مكتبة التجزئة لديك. حدّد طول المدخلات قبل ضبطها.
- القيمة null تبقى SQL NULL ولا يُستدعى الـ hasher.
- الاستثناء الصادر من الـ hasher، أو قيمة غير null بلا hasher، يصلك على هيئة `InvalidCastException` سببها (cause) هو الاستثناء الأصلي.
- ضبط القيمة الصريحة نفسها مرة أخرى يجعل الـ attribute dirty حين يختلف ناتج الـ hasher، كما في التجزئة ذات الـ salt.
- تعيد `toMap()` و`toJson()` التجزئة. أضف الـ attributes المجزَّأة إلى `hidden()`.
- استعمل عمودًا نصيًّا واسعًا بما يكفي للتجزئة.
- لا تجزّئ إلا `setAttribute` و`fill`. الكتابة المباشرة للـ attributes وعمليات الإدراج أو التحديث عبر الـ query builder تخزّن ما تمرّره كما هو.

يخزّن cast من نوع `binary` قيمة UUID أو ULID على هيئة 16 بايت. صيغتا الـ cast هما `binary:uuid` و
`binary:ulid`؛ و`Casts.binaryUuid()` و`Casts.binaryUlid()` هما الصيغتان المنمَّطتان. استعمل عمود
`binary()` لا `uuid()`:

=== "Java"
    ```java
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("token", "binary:uuid")    // java.util.UUID
                .put("ref", "binary:ulid")      // String, 26 lower-case characters
                .build();
    }

    // a where clause on a binary column takes the bytes
    Optional<Device> found = devices.query().where("token", BinaryIds.uuidBytes(uuid)).first();
    ```
=== "Kotlin"
    ```kotlin
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("token", "binary:uuid")    // java.util.UUID
            .put("ref", "binary:ulid")      // String, 26 lower-case characters
            .build()
    }

    // a where clause on a binary column takes the bytes
    val found = devices.query().where("token", BinaryIds.uuidBytes(uuid)).first()
    ```

تذكّر هذه الحدود:

- يقرأ `binary:uuid` ويكتب `java.util.UUID`، والكتابة تقبل `UUID` فقط.
- يقرأ `binary:ulid` قيمة `String` من 26 حرفًا صغيرًا، ويكتب ULID صارمًا من 26 حرفًا بأي حالة أحرف: الأرقام 0-9 والأحرف A-Z من دون I وL وO وU، وأول حرف بين 0 و7. أي نص آخر يصلك على هيئة `InvalidCastException`.
- أي نوع قيمة آخر يصلك على هيئة `InvalidCastException`.
- جملة `where` على عمود كهذا تقارن البايتات. مرّر `BinaryIds.uuidBytes(uuid)` أو `BinaryIds.ulidBytes(text)`؛ فلا يطابق `UUID` أو النص.
- تعيد `toMap()` و`toJson()` الصيغة النصية.
- القيمة null تبقى SQL NULL.
- القيمة المخزَّنة التي ليست 16 بايت بالضبط تصلك على هيئة `InvalidCastException`.
- مفتاح النموذج ذي المفتاح الثنائي لا يُولَّد بايتات. هذا غير مدعوم.

صيغ التواريخ هي أنماط `DateTimeFormatter` في Java. اكتب `yyyy-MM-dd` لا `Y-m-d`: تُترجَم هذه الصيغة في Java
لكنها تعني شيئًا آخر.

يخزّن `Casts.instant()` قيمة `Instant` مهما كان `timestampFormat()` في النموذج. استعمله لأعمدة `Blueprint.instant`. والأعمدة `created_at` و`updated_at` و`deleted_at` تكتبها مباشرةً عمليات soft delete والتحديث الجماعي و`touch`، وبصيغة النموذج دائمًا. لذلك إذا كانت هذه الأعمدة من نوع `instant` فالنموذج يحتاج `TimestampFormat.INSTANT`. أما نموذج بصيغة TEXT يضع cast الـ instant على أحدها فيفشل عند أول استعمال، والرسالة تسمّي العمود.

=== "Java"
    ```java
    @Override
    protected TimestampFormat timestampFormat() { return TimestampFormat.INSTANT; }

    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create().put("sent_at", Casts.instant()).build();   // any other instant column
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun timestampFormat(): TimestampFormat = TimestampFormat.INSTANT

    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create().put("sent_at", Casts.instant()).build()   // any other instant column
    }
    ```

الـ accessors والـ mutators (دوال القراءة والكتابة المخصّصة للخاصية) تُسجَّل في `accessors()` ولا تُكتشف بالاسم:

=== "Java"
    ```java
    @Override
    protected Map<String, Attribute<?>> accessors() {
        Map<String, Attribute<?>> map = new LinkedHashMap<>();
        map.put("display_name", Attribute.get((model, value, attrs) -> attrs.get("first") + " " + attrs.get("last")));
        map.put("email", Attribute.set((model, value, attrs) -> value.toString().toLowerCase(Locale.ROOT)));
        return map;
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun accessors(): Map<String, Attribute<*>> {
        val map = LinkedHashMap<String, Attribute<*>>()
        map["display_name"] = Attribute.get<Any> { model, value, attrs -> "${attrs["first"]} ${attrs["last"]}" }
        map["email"] = Attribute.set<Any> { model, value, attrs -> value.toString().lowercase(Locale.ROOT) }
        return map
    }
    ```

تُقرأ `casts()` و`accessors()` مرة واحدة لكل صنف، فلا يجوز أن تعتمدا على حالة النسخة.

### decimal صارم { #strict-decimals }

يقرأ `decimal:2` ويكتب أي رقم بخانتين عشريتين ويقرّب الخانات الزائدة half up. وحين يجب أن تحتفظ القيمة بدقتها كاملة، صرّح بالعمود بنفس أرقام الـ migration الخاصة به، فيفحص الـ cast ما يتّسع له العمود:

=== "Java"
    ```java
    // migration: table.decimal("total", 6, 2)   -- 6 digits in all, 2 after the point
    @Override
    protected Map<String, Cast<?>> casts() {
        return CastMap.create()
                .put("total", Casts.decimal(6, 2))                          // decimal:6,2
                .put("tax", Casts.decimal(6, 2, RoundingMode.HALF_EVEN))    // decimal:6,2,HALF_EVEN
                .build();
    }
    ```
=== "Kotlin"
    ```kotlin
    // migration: table.decimal("total", 6, 2)   -- 6 digits in all, 2 after the point
    override fun casts(): Map<String, Cast<*>> {
        return CastMap.create()
            .put("total", Casts.decimal(6, 2))                          // decimal:6,2
            .put("tax", Casts.decimal(6, 2, RoundingMode.HALF_EVEN))    // decimal:6,2,HALF_EVEN
            .build()
    }
    ```

وتعمل نصوص المواصفة (spec) أيضًا: `decimal:6,2` و`decimal:6,2,HALF_EVEN` (اسم الوضع بأي حالة أحرف). الرقم الأول هو إجمالي الخانات والثاني عدد الخانات بعد الفاصلة. يجب أن يحقق كلاهما `0 <= scale <= precision`؛ والـ precision من 1 إلى 1000 والـ scale لا يزيد على 30. والتصريح الخاطئ يرمي `DiwanDatabaseException`.

عند تعيين قيمة:

- الخانات العشرية الأكثر من الـ scale مرفوضة افتراضيًا. أما الوضع (mode) فيقرر ما يحدث لها بدل ذلك: `Casts.decimal(6, 2)` ترفض `10.125`، و`Casts.decimal(6, 2, HALF_UP)` تخزّن `10.13`.
- الخانات الصحيحة الأكثر من `precision - scale` مرفوضة دائمًا مهما كان الوضع. مع `decimal:6,2` تُرفض `10000.00`، وكذلك `9999.999` تحت `HALF_UP`، لأن التقريب يحملها إلى `10000.00`.
- القيمة المرفوضة ترمي `InvalidCastException`. تسمّي الرسالة النموذج والـ attribute والقاعدة التي كُسرت، ولا تحتوي القيمة أبدًا.

القراءة تعيد `BigDecimal` بالـ scale المصرّح به، فتعود `12.5` على هيئة `12.50`.

| الوضع (Mode) | القاعدة | مثال، `decimal:6,2,MODE` | المخزَّن |
|---|---|---|---|
| `UNNECESSARY` (الافتراضي) | يرفض أي خانة عشرية زائدة. | تبقى `10.12` كما هي `10.12`؛ و`10.125` ترمي | `10.12` |
| `HALF_UP` | يقرّب إلى الأقرب، والتعادل بعيدًا عن الصفر. | `10.125` | `10.13` |
| `HALF_EVEN` | يقرّب إلى الأقرب، والتعادل إلى الخانة الزوجية (تقريب المصرفيين). | `10.125` | `10.12` |
| `DOWN` | يقطع نحو الصفر. | `10.129` | `10.12` |
| `UP` | يقرّب بعيدًا عن الصفر. | `10.121` | `10.13` |
| `FLOOR` | يقرّب نحو سالب اللانهاية. | `-10.121` | `-10.13` |
| `CEILING` | يقرّب نحو موجب اللانهاية. | `-10.129` | `-10.12` |

### قاعدة الـ 15 رقمًا على SQLite { #the-15-digit-rule-on-sqlite }

تحتفظ SQLite بعمود decimal كعدد double، يتسع لنحو 15 رقمًا معنويًا. لذلك يرفض الـ cast الصارم على SQLite أي قيمة فيها أكثر من 15 رقمًا معنويًا. ويسمّي `InvalidCastException` العمود ولا يذكر القيمة أبدًا. أما PostgreSQL فتخزّن decimal دقيقًا ولم تتغيّر.

هذا تغيير في السلوك لمن يرقّي: قيمة كانت تُقبل سابقًا وفيها أكثر من 15 رقمًا ترمي الآن. وللاحتفاظ بقيم أطول دقيقة على SQLite استعمل عمود نص مع `Casts.decimalText(precision, scale)`، وهو يحتفظ بقواعد الدقة والمنازل الصارمة لكنه يتخطى حد الخمسة عشر رقمًا:

=== "Java"
    ```java
    // migration: table.string("rate")   -- text column, exact digits
    .put("rate", Casts.decimalText(30, 15))
    ```
=== "Kotlin"
    ```kotlin
    // migration: table.string("rate")   -- text column, exact digits
    .put("rate", Casts.decimalText(30, 15))
    ```

`Casts.decimal(scale)` (`decimal:2`) لم تتغيّر: لا حدّ لها على الـ precision وتقرّب half up. استعمل الصيغة الصارمة ليتّسع العمود دائمًا للقيمة المخزّنة.

## الحفظ والإنشاء والبحث { #save-create-and-find }

=== "Java"
    ```java
    User ada = users.create(Map.of("name", "Ada", "email", "ada@example.com"));  // id, timestamps set
    User found = users.findOrFail(ada.getKey());
    Optional<User> maybe = users.find(42);
    Optional<User> first = users.query().where("email", "ada@example.com").first();

    found.update(Map.of("name", "Ada Lovelace"));
    found.increment("logins");
    found.delete();            // false when the model is not in the database
    ```
=== "Kotlin"
    ```kotlin
    val ada = users.create(mapOf("name" to "Ada", "email" to "ada@example.com"))  // id, timestamps set
    val found = users.findOrFail(ada.key)
    val maybe: Optional<User> = users.find(42)
    val first: Optional<User> = users.query().where("email", "ada@example.com").first()

    found.update(mapOf("name" to "Ada Lovelace"))
    found.increment("logins")
    found.delete()            // false when the model is not in the database
    ```

تحفظ `saveOrFail()` وتنفّذ touches الخاصة بها داخل transaction واحدة. وترمي `DiwanDatabaseException` حين يكون لنموذج مفتاحه غير تلقائي
الزيادة لا شيء ليُدرَج. أمّا `save()` العادية فتعيد `true` هناك.

داخل hook يعمل ضمن `saveOrFail()`، كل نموذج تبنيه أو تنشئه أو تقرؤه عبر علاقة للنموذج المحفوظ، وكذلك
pivot، ونسخة `fresh()` أو `replicate()`، يستخدم المعاملة ما دامت مفتوحة، ثم اتصال النموذج المحفوظ بعدها.
وإذا تراجعت المعاملة فإن هذه النماذج ترفض كل استعلام بالرمز `CALLBACK_CONNECTION_ENDED` لأنها قد تحمل قيمًا لم
تُخزَّن: حمّلها من جديد، أو استدعِ `replicate()` لصف جديد. والنموذج الذي حفظه الـ hook صفًا جديدًا لم يعد له
معرّف (id) أيضًا، لذلك تفشل الكتابة عبر علاقة عليه بالرمز `MODEL_KEY_MISSING`. أمّا النموذج
الذي ربطته بالمعاملة بنفسك، عبر `on(...)` أو `setConnection(...)`، فلا يمكن استخدامه بعدها.

البحث عن صف أو إنشاؤه:

=== "Java"
    ```java
    User sam = users.firstOrCreate(Map.of("email", "sam@example.com"), Map.of("name", "Sam"));
    users.updateOrCreate(Map.of("email", "sam@example.com"), Map.of("name", "Samuel"));
    users.firstOrNew(Map.of("email", "new@example.com"), Map.of("name", "New"));   // not saved
    ```
=== "Kotlin"
    ```kotlin
    val sam = users.firstOrCreate(mapOf("email" to "sam@example.com"), mapOf("name" to "Sam"))
    users.updateOrCreate(mapOf("email" to "sam@example.com"), mapOf("name" to "Samuel"))
    users.firstOrNew(mapOf("email" to "new@example.com"), mapOf("name" to "New"))   // not saved
    ```

تكتب `upsert` و`insertOrIgnore` صفوفًا كثيرة بعبارة واحدة. لا تُطلقان أحداث النموذج ولا تطبّقان الـ casts،
لكنهما تملآن المعرّفات الفريدة والـ timestamps:

=== "Java"
    ```java
    users.query().upsert(rows, List.of("email"));          // needs a unique index on email
    users.query().upsert(rows, List.of("email"), List.of("name"));
    users.query().insertOrIgnore(rows);
    ```
=== "Kotlin"
    ```kotlin
    users.query().upsert(rows, listOf("email"))          // needs a unique index on email
    users.query().upsert(rows, listOf("email"), listOf("name"))
    users.query().insertOrIgnore(rows)
    ```

تحتاج `upsert` إلى SQLite 3.24 أو أحدث، أي Android API 30 أو أحدث. انظر [Android](android.md).

تملأ `fillAndInsert` و`fillAndInsertOrIgnore` و`fillAndInsertGetId` كل صف كما تفعل `fill`، ثم تدرجه. تُستدعى على `EloquentBuilder` الذي تعيده `query()`، لا على `ModelQuery`:

=== "Java"
    ```java
    Member.query.on(db).query().fillAndInsert(rows);
    int added = Member.query.on(db).query().fillAndInsertOrIgnore(rows);
    Object id = Member.query.on(db).query().fillAndInsertGetId(row);
    ```
=== "Kotlin"
    ```kotlin
    Member.query.on(db).query().fillAndInsert(rows)
    val added = Member.query.on(db).query().fillAndInsertOrIgnore(rows)
    val id = Member.query.on(db).query().fillAndInsertGetId(row)
    ```

الملء هنا يتجاوز حماية `fillable`، فلا تمرّر بيانات الطلب إلى هذه الدوال دون فحص. تُطبَّق الـ casts، وتُضبط المعرّفات الفريدة والـ timestamps، وتبقى قيمة `created_at` أو `updated_at` الموجودة في الصف كما هي. تعمل `beforeWrite()` على كل صف، لكن لا يُطلق أي حدث نموذج. وصيغ القوائم تكتب كل الصفوف بعبارة واحدة، فيجب أن تحمل الصفوف كلها الأعمدة نفسها، وأن تبقى الدفعة الكبيرة تحت حد الربط (999 على SQLite قبل 3.32).

لبناء نماذج للاختبارات وتعبئة البيانات راجع [المصانع](factories.md): يبني `Factory` النماذج أو ينشئها أو يدرجها من تعريف تكتبه أنت.

## مقارنة النماذج { #comparing-models }

`a.is(b)` تسأل هل النموذجان صف واحد: المفتاح والجدول والاتصال نفسه. و`equals` تسأل هل هما الكائن
نفسه.

=== "Java"
    ```java
    User first = users.findOrFail(1);
    User again = users.findOrFail(1);
    first.is(again);          // true: the same row
    first.equals(again);      // false: two objects

    ModelCollection<User> all = users.all();
    all.contains(again);      // true: the same row
    all.filter(user -> user.getKey() != null).contains("1");   // true: a key
    ```
=== "Kotlin"
    ```kotlin
    val first = users.findOrFail(1)
    val again = users.findOrFail(1)
    first.`is`(again)          // true: the same row
    first.equals(again)        // false: two objects

    val all: ModelCollection<User> = users.all()
    all.contains(again)        // true: the same row
    (all.filter { it.key != null } as List<Any>).contains("1")   // true: a key
    ```

في Kotlin يكون نوع معامل `contains` في قائمة النماذج هو صنف النموذج، فللسؤال بالمفتاح تعامل مع القائمة
على أنها `List<Any>` كما في المثال.

كيف تقرر `is`:

- النموذج هو نفسه دائمًا، محفوظًا كان أو لا. ولا يتطابق نموذجان بلا مفتاح. ويتطابق نموذجان غير محفوظين ضُبط لهما المفتاح نفسه يدويًا.
- لا تُحسب بقية الخصائص. الأعداد الصحيحة تُقارن بقيمتها، فتتطابق `1` و`1L`. أما `1` و`"1"` فمختلفتان، وكذلك قيمتا `BigDecimal` `1.0` و`1.00`. ومفاتيح `byte[]` لا تتطابق أبدًا.
- الاتصال هو الذي يستخدمه النموذج فعلًا (انظر [النموذج يبقى على اتصاله](connections.md#a-model-stays-on-its-connection)). اتصالان أُعطيا الاسم نفسه يُعدّان اتصالًا واحدًا، فأعطهما اسمين مختلفين. وتقارن `is` وعمليات المجموعات في قائمة النماذج اسم الاتصال وحده، فالصفوف المتساوية لمستأجرَين (محلّلَين) بأسماء اتصال متساوية تُعدّ الصف نفسه: أعطهما أسماء مختلفة. والنموذج الذي تحتفظ به يُبقي محلّله حيًّا أيضًا. و`is` لا تنفذ SQL ولا تفتح اتصالًا.

`equals` و`hashCode` تقارنان الكائنات عن قصد: النموذج بلا مفتاح قبل إدراجه، فلو حُسب الـ hash من المفتاح
لتغير والنموذج داخل `HashSet`. لذلك تعدّ `HashSet` و`HashMap` و`toSet()` و`stream().distinct()`
و`List.equals` تحميلين لصف واحد عنصرين. وللبحث عن النماذج بالمفتاح استخدم
`users.toMap(User::getKey)` على قائمة نماذج.

في `ModelCollection`:

- `unique()` و`duplicates()` و`diff` و`intersection` و`mode()` و`contains` و`indexOf` و`lastIndexOf` تقارن الصفوف بقاعدة `is`. تُبقي `unique()` النسخة الأولى وترتيب القائمة، ولا تحذف نموذجًا بلا مفتاح.
- تقبل `contains` و`indexOf` و`lastIndexOf` مفتاحًا أيضًا، ويُطابَق كما تطابقه `find`: ‏`1` و`1L` و`"1"` مفتاح واحد.
- تأخذ `diff` و`intersection` نماذج لا مفاتيح. للمفاتيح استخدم `reject(user -> ids.contains(user.getKey()))`.
- تعيد `filter` و`reject` و`sortedBy` و`take` و`skip` ودوال `where` و`concat` و`partition` و`chunk` ومجموعات `groupBy` و`subList` قائمة نماذج أيضًا. ويبقى النوع المعلن `EnumerableList`. و`concat` مع `null` تعطي قائمة عادية.
- تعيد `map` و`flatMap` و`pluck` قوائم عادية تقارن بـ `equals`.
- تعمل `fresh` و`load` و`loadMissing` و`loadMorph` ودوال التجميع مثل `loadCount` مرة لكل اتصال، فيأخذ كل نموذج صفوف قاعدة بياناته في قائمة فيها نماذج من قاعدتي بيانات. والـ callback الممرَّر إليها يعمل مرة لكل اتصال أيضًا. وتُجمَّع القائمة حسب قاعدة البيانات: محلّل كل نموذج واسم اتصاله، أو الاتصال المربوط به. فالأسماء المتساوية لمحلّلين تُنفَّذ منفصلة، ومحلّلان للـ manager نفسه يُعدّان واحدًا. وعلى قائمة فيها صنفان من النماذج ترمي الاثنتان `DiwanDatabaseException` بالرمز `MODEL_CLASS_MISMATCH` قبل أي استعلام.

## المفاتيح المركبة { #composite-keys }

استعمل مفتاحًا مركّبًا حين يُعرَّف الجدول بعمودين أو أكثر معًا، مثل صف سعر مفتاحه المنتج والمستوى. تجاوز `compositeKey()` وأعد الأعمدة:

=== "Java"
    ```java
    public class ProductLevelPrice extends Model {
        public static final ModelQuery<ProductLevelPrice> query =
            ModelQuery.of(ProductLevelPrice.class, ProductLevelPrice::new);

        @Override
        protected List<String> compositeKey() { return List.of("product_id", "level_id"); }
    }

    ProductLevelPrice price = prices.find(CompositeKey.of(7, 3));
    price.getKey();            // CompositeKey.of(7, 3)
    price.getKeyNames();       // ["product_id", "level_id"]
    price.isCompositeKey();    // true
    ```
=== "Kotlin"
    ```kotlin
    class ProductLevelPrice : Model() {
        companion object {
            val query: ModelQuery<ProductLevelPrice> =
                ModelQuery.of(ProductLevelPrice::class.java, ::ProductLevelPrice)
        }

        override fun compositeKey(): List<String> = listOf("product_id", "level_id")
    }

    val price = prices.find(CompositeKey.of(7, 3))
    price.key                  // CompositeKey.of(7, 3)
    price.keyNames             // ["product_id", "level_id"]
    price.isCompositeKey       // true
    ```

تحتاج القائمة إلى اسمي عمودين مختلفين على الأقل وغير فارغين، وإلا رمى النموذج `DiwanDatabaseException` عند أول استعمال. صرّح بـ `compositeKey()` وحدها: النموذج الذي يتجاوز أيضًا `primaryKey()` إلى غير `id` يرمي `DiwanDatabaseException`. تعيد `getKeyNames()` أعمدة مفتاح أي نموذج (قائمة فارغة إن لم يكن له مفتاح)، وتخبر `isCompositeKey()` هل يمتد المفتاح على عدة أعمدة.

### قيمة المفتاح { #the-key-value }

تعيد `getKey()` كائن `CompositeKey`. ابنِ واحدًا بـ `CompositeKey.of(7, 3)`؛ وتتبع القيم ترتيب `compositeKey()`. يتساوى مفتاحان حين يحملان قيمًا متساوية بالترتيب نفسه، فيصلح `CompositeKey` داخل `Set` أو مفتاحًا في `Map`. وتقرأ `size()` و`get(int)` و`values()` أجزاءه.

### القراءة { #read }

تأخذ `find` و`findOrFail` و`findMany` و`whereKey` و`whereKeyNot` و`destroy` كائن `CompositeKey`، أو مجموعة منها، حيث يأخذ نموذج المفتاح المفرد معرّفًا. وقيمة عادية أو مفتاح بحجم خاطئ أو `null` يرمي `DiwanDatabaseException`.

=== "Java"
    ```java
    prices.find(CompositeKey.of(7, 3));
    prices.findMany(List.of(CompositeKey.of(7, 3), CompositeKey.of(8, 3)));
    prices.query().whereKeyNot(CompositeKey.of(7, 3)).get();
    prices.destroy(CompositeKey.of(7, 3));
    ```
=== "Kotlin"
    ```kotlin
    prices.find(CompositeKey.of(7, 3))
    prices.findMany(listOf(CompositeKey.of(7, 3), CompositeKey.of(8, 3)))
    prices.query().whereKeyNot(CompositeKey.of(7, 3)).get()
    prices.destroy(CompositeKey.of(7, 3))
    ```

تقسّم `findMany` و`destroy` و`fresh` على مجموعة قائمة مفاتيح كبيرة إلى عدة استعلامات تبقى تحت حد الربط. أما `whereKey` و`whereKeyNot` فترسلان استعلامًا واحدًا، فقائمة تحتاج ربطًا أكثر من الحد ترمي `DiwanDatabaseException` وتذكر الحد؛ استعمل `findMany` أو `destroy` لمثل هذه القائمة.

### الكتابة { #write }

يدرج `save()` نموذجًا جديدًا بلا مفتاح مولَّد، فيجب أن تحمل كل أعمدة المفتاح قيمة. عمود مفتاح null يرمي `DiwanDatabaseException` ويذكر اسم العمود لا قيمته. أما التحديث و`delete()` والحذف الناعم و`refresh()` و`fresh()` و`increment` و`touch` فتطابق كل عمود مفتاح بالقيمة التي كانت له عند تحميل النموذج. لذلك يحدّث عمود المفتاح المتغيّر الصف الذي حمّلته، لا صفًّا غير موجود بعد. وتعيد `delete()` القيمة `false` لنموذج غير مخزَّن.

### المصانع { #factories }

يبني المصنع نموذجًا مركّبًا من صف يحمل كل أعمدة المفتاح. تعيد `make()` النموذج غير محفوظ، وتخزّنه `create()`، وبعدها تعيد `getKey()` كائن `CompositeKey`.

=== "Java"
    ```java
    Factory<ProductLevelPrice> factory = Factory.of(ProductLevelPrice.query.on(db),
        () -> Map.of("product_id", 7, "level_id", 3, "price", 1200));

    ProductLevelPrice draft = factory.make();    // not stored
    ProductLevelPrice price = factory.create();  // stored
    price.getKey();                              // CompositeKey.of(7, 3)
    ```
=== "Kotlin"
    ```kotlin
    val factory = Factory.of(ProductLevelPrice.query.on(db)) {
        mapOf<String, Any>("product_id" to 7, "level_id" to 3, "price" to 1200)
    }

    val draft = factory.make()      // not stored
    val price = factory.create()    // stored
    price.key                       // CompositeKey.of(7, 3)
    ```

صف ينقصه عمود مفتاح يفشل عند الحفظ برسالة `Cannot insert model`. وتعيد `raw()` الصف كما هو ولا تبني نموذجًا.

### التصفح بالصفحات { #paging }

تقسّم `chunkById` و`lazyById` على نموذج مركّب الصفحات بكل أعمدة المفتاح بالترتيب. وتفعل `cursorPaginate` الشيء نفسه حين لا يحمل الاستعلام ترتيبًا، فترتّب بكل أعمدة المفتاح المؤهَّلة. وعلى الباني الأساسي تقبل `chunkById` و`chunkByIdDesc` و`eachById` و`lazyById` و`lazyByIdDesc` أيضًا `List<String>` من الأعمدة:

=== "Java"
    ```java
    prices.query().chunkById(100, batch -> { /* ... */ return true; });

    db.table("product_level_prices").chunkById(100, rows -> { /* ... */ return true; },
        Arrays.asList("product_id", "level_id"));
    ```
=== "Kotlin"
    ```kotlin
    prices.query().chunkById(100) { batch -> /* ... */ true }

    db.table("product_level_prices").chunkById(100, { rows -> /* ... */ true },
        listOf("product_id", "level_id"))
    ```

تحتاج القائمة إلى اسم واحد على الأقل، بلا اسم null أو فارغ أو مكرر، وإلا رمت الدالة `DiwanDatabaseException`. والصفحة الثانية من الاستعلام أعلاه هي:

```sql
select * from "product_level_prices" where "product_id" >= ? and ("product_id" > ? or ("product_id" = ? and ("level_id" > ?))) order by "product_id" asc, "level_id" asc limit 100
```

تربط الصفحة 2n قيمة على الأكثر لعدد n من أعمدة المفتاح. والصفحة داخل مجموعة كبيرة من العمود الأول تمسح بقية تلك المجموعة. وإذا حمل آخر صف في صفحة جزء مفتاح null توقف التشغيل بخطأ يذكر الجدول والعمود.

يجب أن تكون أعمدة المفتاح الممرَّرة إلى صيغ القائمة فريدة لكل صف مجتمعةً، فاجعل المفتاح الأساسي آخر القائمة. ويحتاج `cursorPaginate` المركّب إلى أعمدة مفتاح NOT NULL.

### التجميعات { #aggregates }

تعمل `loadCount` و`loadSum` و`loadMax` و`loadAggregate` على نموذج مركّب وعلى مجموعة منها. ويجب أن تسمّي العلاقة أعمدة صريحة. تُقرأ المفاتيح على دفعات، باستعلام لكل دفعة، ويُتخطّى النموذج الذي فيه جزء مفتاح null.

=== "Java"
    ```java
    price.loadCount("items");
    collection.loadSum("items", "quantity");
    ```
=== "Kotlin"
    ```kotlin
    price.loadCount("items")
    collection.loadSum("items", "quantity")
    ```

### غير المتاح { #not-available }

لا يعمل المفتاح المركّب مع:

- العلاقات التي تستعمل المفتاح المركّب مفتاحًا محليًا أو للمالك أو للأب، إلا `hasOne` و`hasMany` و`belongsTo` المعرّفة بقوائم مفاتيح، فهي تعمل؛ انظر [المفاتيح المركبة](relations.md#composite-keys)؛
- سمة من نوع نموذج أو مصنع في مصنع، و`for` و`has` في المصنع؛
- `ModelKeys` و`foreignIdFor`؛
- `getForeignKey()`.

ترمي `getKeyName()` استثناء `DiwanDatabaseException` على نموذج مركّب؛ استعمل `getKeyNames()`. والعلاقات التي تسمّي أعمدة صريحة ليست مفاتيح تبقى تعمل.

### مثال { #example }

نموذج `ProductLevelPrice` أعلاه، على SQLite أو PostgreSQL:

```sql
-- find(CompositeKey.of(7, 3)), bindings [7, 3]
select * from "product_level_prices" where "product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ? limit 1

-- findMany of two keys, bindings [7, 3, 8, 3]
select * from "product_level_prices" where (("product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ?) or ("product_level_prices"."product_id" = ? and "product_level_prices"."level_id" = ?))

-- save() after changing level_id, bindings [price, time, 7, original level]
update "product_level_prices" set "price" = ?, "updated_at" = ? where "product_id" = ? and "level_id" = ?
```

## اختصارات الاستعلام { #query-shortcuts }

تصفّي `whereBelongsTo` أبناء أب عبر علاقة `belongsTo` التي يعلنها الابن. من دون اسم تستعمل اسم صنف الأب بصيغة camel case، فيكون `user` للصنف `User`. مع R8 أو أي إعادة تسمية أخرى، مرّر اسم العلاقة:

=== "Java"
    ```java
    ModelQuery<Post> posts = Post.query.on(db);
    posts.query().whereBelongsTo(ada).get();                          // relation "user"
    posts.query().whereBelongsTo(ada, "author").get();
    posts.query().whereBelongsTo(List.of(ada, sam), "author").get();  // one in clause
    posts.query().where("pinned", true).orWhereBelongsTo(ada, "author").get();
    ```
=== "Kotlin"
    ```kotlin
    val posts = Post.query.on(db)
    posts.query().whereBelongsTo(ada).get()                          // relation "user"
    posts.query().whereBelongsTo(ada, "author").get()
    posts.query().whereBelongsTo(listOf(ada, sam), "author").get()  // one in clause
    posts.query().where("pinned", true).orWhereBelongsTo(ada, "author").get()
    ```

ترفض هاتان الدالتان مجموعة فارغة، وأبًا من صنف خاطئ، وأبًا بلا قيمة مفتاح.

### القيم المسحوبة تُقرأ عبر الـ casts { #plucked-values-read-through-casts }

تعيد `pluck(column)` و`pluck(column, key)` و`value(column)` القيم كما يقرؤها `get()`: عبر accessor النموذج، وإلا عبر الـ cast الخاص به (بما فيه ما أُضيف بـ `withCasts`)، ويُبحث عنهما باسم العمود في النتيجة (الاسم المستعار في `col as alias`، وإلا الجزء بعد آخر نقطة). تعيد `pluck(column, key)` خريطة من عمود المفتاح إلى العمود؛ ويُقرأ المفتاح بالطريقة نفسها، فيعطي enum cast على المفتاح مفاتيح enum، والمفتاح المكرر يحتفظ بآخر قيمة.

=== "Java"
    ```java
    Map<Object, Object> ids = Member.query.on(db).query().pluck("id", "code");   // code -> id
    List<Object> statuses = Member.query.on(db).query().pluck("status");        // Status values, given an enum cast on status
    ```
=== "Kotlin"
    ```kotlin
    val ids = Member.query.on(db).query().pluck("id", "code")   // code -> id
    val statuses = Member.query.on(db).query().pluck("status")  // Status values, given an enum cast on status
    ```

إذا كان لاسم العمود في النتيجة accessor أو cast يُبنى موديل واحد لكل صف، فيعمل hook اسمه `retrieved` لكل صف. ولا يحمل هذا النموذج إلا العمود المسحوب (وعمود المفتاح)، فالـ accessor الذي يقرأ خصائص أخرى يجدها غائبة. وإن لم يكن له أيٌّ منهما تعود القيم الخام ولا يُبنى موديل. للحصول على قيم الـ driver الخام استخدم `toBase().pluck(...)` أو `toBase().value(...)`.

## النطاقات (Scopes) { #scopes }

يضيف global scope (نطاق عام) قيدًا إلى كل استعلام للنموذج، بما فيه eager loads و`whereHas`. سجّله مرة واحدة عند بدء التشغيل، باسم:

=== "Java"
    ```java
    posts.addGlobalScope("tenant", q -> q.where("tenant_id", 7));

    posts.query().withoutGlobalScope("tenant").get();   // one query without it
    posts.query().withoutGlobalScopes().get();
    ```
=== "Kotlin"
    ```kotlin
    posts.addGlobalScope("tenant", Consumer<EloquentBuilder<*>> { q -> q.where("tenant_id", 7) })

    posts.query().withoutGlobalScope("tenant").get()   // one query without it
    posts.query().withoutGlobalScopes().get()
    ```

يجوز للـ scope أن يضيف شروط استعلام فقط. ويجب أن يكون بلا حالة وألّا ينفّذ استعلامًا بنفسه. الصنف الذي ينفّذ `Scope` يُسجَّل عبر
`addGlobalScope(Scope)`، أمّا الـ lambda (دالة مجهولة مختصرة) فتحتاج اسمًا. والـ local scope خطوة قابلة لإعادة الاستعمال تطبّقها على استعلام واحد:

=== "Java"
    ```java
    posts.query().scope(q -> q.where("published", true)).get();
    ```
=== "Kotlin"
    ```kotlin
    posts.query().scope { q -> q.where("published", true) }.get()
    ```

## الحذف الناعم (Soft deletes) { #soft-deletes }

فعّله بجعل `softDeletes()` تعيد `true`. بعدها:

| تريد | استعمل |
|---|---|
| حذفًا ناعمًا | `delete()` تضبط `deleted_at` (و`updated_at`) |
| إزالة الصف نهائيًا | `forceDelete()` |
| الاستعادة | `restore()` |
| الفحص | `trashed()` |
| قراءة الصفوف المحذوفة مع غيرها أو وحدها | `query().withTrashed()` و`query().onlyTrashed()` |
| إيجاد صف محذوف أو إنشاءه | `restoreOrCreate(attributes)` و`createOrRestore(attributes)` على الاستعلام |

الفهرس الفريد (unique index) يشمل الصفوف المحذوفة أيضًا، فيفشل `create` العادي الذي يعيد مفتاحًا يحمله صف محذوف.
أمّا `restoreOrCreate` فتجد الصف المحذوف وتستعيده. و`forceDelete()` على الاستعلام تتخطى scope الحذف الناعم فقط، فيبقى tenant (مستأجر) scope مطبّقًا.

## النماذج داخل المعاملة (models inside a transaction) { #models-inside-a-transaction }

ينضم النموذج المرتبط بالاتصال الجذر إلى معاملة فتحها الخيط نفسه عبر `db.transaction(...)`. ولا يحتاج النموذج إلى `tx` لذلك. نطاق `beginTransaction()` لا يربط الخيط، لذا مرّر النطاق.

=== "Java"
    ```java
    db.transaction(tx -> {
        User ada = users.create(Map.of("name", "Ada", "email", "ada@example.com"));
        ada.increment("logins");
        ada.touch();
        throw new IllegalStateException("payment declined");   // the create and both updates roll back
    });
    ```
=== "Kotlin"
    ```kotlin
    db.transaction {
        val ada = users.create(mapOf("name" to "Ada", "email" to "ada@example.com"))
        ada.increment("logins")
        ada.touch()
        throw IllegalStateException("payment declined")   // the create and both updates roll back
    }
    ```

تتراجع هذه الكتابات مع المعاملة: `save` و`update` و`delete` والحذف الناعم و`restore` و`forceDelete` و`increment` و`decrement` و`touch`، وكتابات العلاقات `create` و`save` و`attach` و`detach` و`sync` و`toggle` و`updateExistingPivot`.

- `saveOrFail()` داخل المعاملة هو savepoint. عند فشله تتراجع هذه العملية وحدها.
- تعمل الـ listeners الخاصة بـ `afterCommit` والـ observers مرة واحدة، بعد commit (تثبيت المعاملة) للمعاملة الخارجية. لا تعمل أبدًا إذا تراجعت المعاملة (rollback)، وsavepoint المتراجع يُسقط الـ listeners المسجَّلة داخله فقط.
- الخيوط الأخرى لا تنضم إلى المعاملة. وللحدود انظر [الخيوط](connections.md#threads).
- مع إيقاف المعاملات المرتبطة بالخيط (`threadBoundTransactions(false)`)، اربط كل نموذج بالمعاملة عبر `User.query.on(db.on(tx))`.

### بعد التراجع (after a rollback) { #after-a-rollback }

حين تتراجع المعاملة أو savepoint، يستعيد كل نموذج كُتب فيها، فورًا، ما كان عليه قبل أول كتابة له في ذلك المستوى: `exists()` و`wasRecentlyCreated()` والمعرّف (id) والخصائص والقيم الأصلية (originals) والتغييرات غير المحفوظة والاتصال. يشمل ذلك `save` و`saveOrFail` والحفظ عبر العلاقات و`touch` و`increment` و`decrement` و`delete` و`forceDelete` والحذف الناعم و`restore`. لذلك تكتب `save()` التالية الصف الصحيح:

=== "Java"
    ```java
    User ada = users.newModel();
    ada.setAttribute("email", "ada@example.com");
    try {
        db.transaction(tx -> {
            ada.save();
            throw new IllegalStateException("payment declined");
        });
    } catch (IllegalStateException e) {
        ada.exists();   // false: the insert was rolled back
        ada.getKey();   // null
    }
    ada.save();         // inserts the row
    ```
=== "Kotlin"
    ```kotlin
    val ada = users.newModel()
    ada.setAttribute("email", "ada@example.com")
    try {
        db.transaction {
            ada.save()
            throw IllegalStateException("payment declined")
        }
    } catch (e: IllegalStateException) {
        ada.exists()   // false: the insert was rolled back
        ada.key        // null
    }
    ada.save()         // inserts the row
    ```

القيمة التي تضعها بعد تلك الكتابة ولا تحفظها تُهمَل. ومع `transaction(callback, attempts)` يُدرَج النموذج المبني خارج الـ callback من جديد في المحاولة التالية.

الحدود:

- لا يُرى تراجعٌ يجريه مالك خارجي للمعاملة (Spring، أو اتصال JDBC خام).
- لا تُستعاد هذه: نموذج قرأته أو أعدت تحميله فقط، ونسخة صُنعت بـ `withoutRelations()`، ومفتاح أجنبي ضبطته بـ `associate()`.
- عند إعادة المحاولة تبقى القيمة التي وُضعت قبل الحفظ داخل الـ callback. لذلك فإن `set(get() + 10)` على نموذج مبني خارج الـ callback تضيف 20. حمّل النموذج داخل الـ callback.
- الكتابة التي تتم مباشرة على اتصال `session(...)` ومعاملته الخاصة مفتوحة لا تُتتبَّع. احفظ عبر الاتصال الذي يعطيك إياه الـ callback.
- الـ commit مجهول النتيجة يُعدّ تراجعًا، كما في `saveOrFail()`؛ وقد يكون الصف موجودًا.
- الـ scope من `beginTransaction()` الذي لا تغلقه أبدًا لا يجري Diwan له تراجعًا، فلا تُستعاد نماذجه. استعمل try-with-resources.
- غلاف `Connection` الذي تكتبه بنفسك يجب أن يمرّر كل الدوال. و`by` في Kotlin لا تمرّر دوال Java الافتراضية (default methods)، فلا تُستعاد النماذج المحفوظة عبره.

## الأحداث والـ observers { #events-and-observers }

سجّل الـ listeners (المستمعين) مرة واحدة عند بدء التشغيل على `ModelQuery` الخاص بالنموذج:

=== "Java"
    ```java
    posts.events()
            .saving(post -> {                       // return false to stop the save
                if (post.getString("slug") == null) {
                    post.setAttribute("slug", slugOf(post.getString("title")));
                }
                return true;
            })
            .created(post -> auditLog.record("post created", post.getKey()));

    posts.events().observe(new PostObserver());     // a ModelObserver<Post>
    ```
=== "Kotlin"
    ```kotlin
    posts.events()
        .saving { post ->                       // return false to stop the save
            if (post.getString("slug") == null) {
                post.setAttribute("slug", slugOf(post.getString("title")))
            }
            true
        }
        .created { post -> auditLog.record("post created", post.key) }

    posts.events().observe(PostObserver())     // a ModelObserver<Post>
    ```

الأحداث هي `retrieved` و`saving` و`saved` و`creating` و`created` و`updating` و`updated` و`deleting` و`deleted` و`softDeleted`
و`restoring` و`restored` و`forceDeleting` و`forceDeleted` و`replicating`. الستة التي تعمل قبل الكتابة تستطيع إيقافها بإرجاع `false`.
`false` وحدها توقف؛ أمّا `true` فتترك الـ listener (مستمع للأحداث) التالي يعمل.

تؤجّل `events().afterCommit()` و`ModelObserver.afterCommit()` الـ listener حتى يتم commit (تثبيت المعاملة) للمعاملة الخارجية. والـ rollback (تراجع) يُسقطه. وحيث لا يستطيع اتصال النموذج انتظار الـ commit (انظر [afterCommit و afterRollback](connections.md#aftercommit-and-afterrollback)) ترمي الكتابة على نموذج له مثل هذه المستمعات `diwan.database.AFTER_COMMIT_UNAVAILABLE` قبل كتابة أي صف، وتذكر الرسالة السبب. اربط النموذج بالاتصال الذي يملك المعاملة، مثل `posts.on(tx)`.
لتخطي الأحداث استعمل `Model.withoutEvents(() -> ...)` (على هذا thread (خيط تنفيذ) فقط) أو `saveQuietly()` و`deleteQuietly()`. الـ listener الذي يحفظ
نموذجه نفسه يجب أن يستعمل `saveQuietly()` وإلا استدعى نفسه من جديد. وكتابات الـ builder مثل `query().update(...)` لا تحمّل نموذجًا ولا تُطلق حدثًا.

الـ [row change hook](connections.md#row-changes) (خطّاف الصفوف) ليس حدث نموذج: فهو يسمع أيضًا `saveQuietly()` و`deleteQuietly()` وكتابات الـ builder. وحين يفشل يفشل الحفظ ولا يُكتب شيء. وعلى جدول يراقبه لا يمكن حفظ نموذج تغيّر مفتاحه.

## المنطقة الزمنية { #time-zone }

يسلّم النموذج التواريخ والأوقات إلى كودك كـ `Instant`. والمنطقة الزمنية تحدد أي لحظة يمثلها وقت الجدار المخزَّن (نص `yyyy-MM-dd HH:mm:ss` أو `LocalDateTime` أو عمود `timestamp` بلا منطقة)، وكيف تُكتب اللحظة عائدةً. والقيمة التي تحمل إزاحة هي لحظة أصلًا فلا تتأثر.

يجد النموذج منطقته بهذا الترتيب:

1. دالة النموذج `timeZone()`؛
2. خيار `timezone` في الاتصال (انظر [الإعدادات](configuration.md))؛
3. UTC.

النموذج الذي حُمّل أو حُفظ يحتفظ بالمنطقة التي قُرئ أو كُتب بها، فتبقى `toMap()` و`toJson()` و`getInstant` تعمل بعد إغلاق مدير قاعدة البيانات أو إعادة ضبط المحلّل الافتراضي. وتنسخ `replicate()` و`withoutRelations()` المنطقة، ويعيدها التراجع (rollback)، وتُسقطها `setConnection`، وتأخذها `refresh()` من جديد. وخطاف `timeZone()` يغلب دائمًا. ويكتب تواريخه بتلك المنطقة أيضًا، فحمّل النموذج من جديد بعد تبديل المحلّل.

النموذج بلا اتصال يستعمل UTC. اضبط الخيار على الاتصال، ثم تجاوز الدالة فقط لجدول يحتفظ بمنطقة أخرى. يقرأ `DatabaseConfigFile` هذا الخيار من `DB_TIMEZONE`:

```properties
DB_TIMEZONE=Asia/Dubai
```

=== "Java"
    ```java
    public class ImportedBooking extends Model {
        @Override
        protected ZoneId timeZone() { return ZoneOffset.UTC; }   // this table stores UTC
    }

    ZoneId zone = booking.getTimeZone();   // Asia/Dubai on a Booking with no override
    ```
=== "Kotlin"
    ```kotlin
    class ImportedBooking : Model() {
        override fun timeZone(): ZoneId = ZoneOffset.UTC   // this table stores UTC
    }

    val zone: ZoneId = booking.getTimeZone()   // Asia/Dubai on a Booking with no override
    ```

مع `Asia/Dubai` يُقرأ المخزَّن `2026-12-09 14:30:00` على أنه `2026-12-09T10:30:00Z`، وحفظ تلك اللحظة يكتب `2026-12-09 14:30:00` عائدًا.

تنطبق المنطقة على الطوابع (`created_at` و`updated_at`) و`deleted_at` في الحذف الناعم وعلى casts `datetime` و`datetime:<format>` (تخزّن أوقات الجدار في المنطقة) وcast `date` (التاريخ في المنطقة) و`getInstant` وفحوص التغيّر (dirty checks) والتحميل المسبق بمفاتيح التاريخ والوقت. ولا تنطبق على:

- `toMap()` و`toJson()`، وهما يبقيان ISO-8601 UTC مع `Z`، بما فيها مخرجات `datetime:<format>`؛
- الـ query builder العادي (`toBase()`) واللحظات التي تربطها الـ drivers؛
- النماذج التي تستعمل `TimestampFormat.INSTANT`.

لعرض لحظة مسلسلة في المنطقة حوّلها في كودك:

=== "Java"
    ```java
    ZonedDateTime local = Instant.parse((String) booking.toMap().get("created_at"))
            .atZone(booking.getTimeZone());
    ```
=== "Kotlin"
    ```kotlin
    val local = Instant.parse(booking.toMap()["created_at"] as String)
        .atZone(booking.getTimeZone())
    ```

### جمل where { #time-zone-where }

اللحظة التي تربطها في `where` على استعلام النموذج، مقابل عمود تاريخ في النموذج، تُحوَّل إلى الصيغة المخزَّنة للعمود في منطقة النموذج. وهذا يصح على كل driver. أعمدة التاريخ في النموذج هي الطوابع (`created_at` و`updated_at`) و`deleted_at` والأعمدة التي لها cast من `datetime` أو `timestamp` أو `date` أو `instant`.

=== "Java"
    ```java
    Instant from = Instant.parse("2026-12-09T00:00:00Z");
    Instant to = Instant.parse("2026-12-10T00:00:00Z");

    List<Booking> recent = Booking.query.on(manager.query())
            .where("created_at", ">=", from)
            .get();

    List<Booking> day = Booking.query.on(manager.query())
            .whereBetween("created_at", from, to)
            .get();
    ```
=== "Kotlin"
    ```kotlin
    val from = Instant.parse("2026-12-09T00:00:00Z")
    val to = Instant.parse("2026-12-10T00:00:00Z")

    val recent = Booking.query.on(manager.query())
        .where("created_at", ">=", from)
        .get()

    val day = Booking.query.on(manager.query())
        .whereBetween("created_at", from, to)
        .get()
    ```

مع `Asia/Dubai` يقارن الاستعلام الأول مع `2026-12-09 04:00:00`.

أنواع القيم المقبولة:

- `Instant` و`OffsetDateTime` و`ZonedDateTime`.
- `LocalDateTime`، ويُقرأ في منطقة النموذج كما يفعل `save()`. الوقت داخل فجوة التوقيت الصيفي يُدفع إلى الأمام. والوقت داخل التداخل يأخذ الإزاحة الأسبق.
- `LocalDate` على عمود datetime هو بداية ذلك اليوم في المنطقة.
- `Long` أو `Integer` على cast من `timestamp` هو ثوانٍ منذ epoch.
- `String` يُرسل كما كُتب، فيبقى `fromDateTime(...)` يعمل لكنه اختياري.
- أي رقم آخر على عمود تاريخ نصي يرمي `DATE_VALUE_NOT_STORABLE`.

يشمل التحويل `where` و`orWhere` و`whereNot` و`orWhereNot` و`where(Map)` وعائلة `whereIn` وعائلة `whereBetween` و`whereRowValues` و`whereDate` و`whereTime` و`whereDay` و`whereMonth` و`whereYear`. ويشمل أيضًا `firstWhere` و`firstOrCreate` وبقية دوال البحث، والـ scopes، و`whereHas` و`whereRelation` (وهذان يستعملان منطقة النموذج المرتبط).

#### الدقة { #time-zone-where-precision }

قد تكون الصيغة المخزَّنة أخشن من القيمة. النمط الافتراضي يخزّن ثواني كاملة، فلا يمكن تخزين `10:00:00.700` بدقة. القيمة الدقيقة تحتفظ بمعاملها. وإلا:

| المعامل | يصبح |
|---|---|
| `>=`, `>` | `>` المخزَّن |
| `<`, `<=` | `<=` المخزَّن |
| `between` | `>` الحد الأدنى و`<=` الحد الأعلى |
| `=`, `<>`, `in`, `not in` | يرمي `DATE_VALUE_NOT_STORABLE` |

مثال: صف مخزَّن `10:00:00` والقيمة `10:00:00.700`: يصبح `created_at >= value` هو `created_at > '10:00:00'`، فلا يُرجَع الصف، وهذا صحيح لأنه أسبق من القيمة. ويصبح `created_at <= value` هو `created_at <= '10:00:00'` فيُرجِعه.

دوال البحث مع الإنشاء (`firstOrCreate` و`updateOrCreate` و`firstOrNew` و`createOrFirst`) تبحث عن القيمة كما ستُخزَّن، فتجد الصف الذي تنشئه.

تحتاج النطاقات إلى نمط تاريخ يُرتَّب كنص. يحوي الحقول من السنة نزولًا إلى الكسر، ويجوز فيه نصوص حرفية بين علامات اقتباس والفواصل `-` و`:` و`.` والمسافة و`/`. مع أي نمط آخر يرمي النطاق، ويبقى التساوي يعمل.

يحسن أن تعرف:

- `LocalDate` على عمود datetime تعني منتصف الليل في منطقة النموذج، فيطابق `=` منتصف الليل فقط. استعمل `whereDate` ليوم كامل.
- على عمود بصيغة `INSTANT` يُرسَل الرقم كما كُتب (ميكروثواني منذ الحقبة)، ولا يُحوَّل.
- على cast من نوع `timestamp` يكون `Long` أو `Integer` ثواني منذ الحقبة. القيمة بالمللي ثانية تقع في مستقبل بعيد.
- `String` تُرسَل كما كُتبت وتُقارَن كنص. مرّر الصيغة المخزَّنة (`fromDateTime`) أو قيمة `java.time`.
- `firstOrCreate` و`updateOrCreate` و`firstOrNew` و`createOrFirst` تطابق أي صف في نفس وحدة التخزين (ثانية كاملة مع النمط الافتراضي).
- `whereRowValues`: القيمة الأدق من الصيغة المخزَّنة ترمي مع أي معامل، ولا تُعاد كتابتها.

#### ما يبقى كما كُتب { #time-zone-where-unchanged }

هذه لا تُحوَّل:

- closures المتداخلة `where(q -> ...)`؛
- `toBase()` و`whereRaw`؛
- `rawUpdate` على علاقة، لأنه يستعمل الاستعلام الأساسي؛
- عمود من جدول آخر (مضموم)؛
- اسم عمود بحالة أحرف مختلفة، أو مع مسار JSON.

يُحوَّل اسم العمود إذا كان اسم الخاصية المجرد أو مسبوقًا باسم جدول النموذج نفسه (أو الاسم المستعار في استعلام له اسم مستعار). أما المؤهِّلات الأخرى فتبقى كما كُتبت.

!!! note "تداخل التوقيت الصيفي"
    عند رجوع الساعات لا تُرتَّب الساعة المتكررة في نص الجدار. قد يفوّت النطاق الذي يعبرها صفوفًا أو يكررها. لمثل هذا الجدول فضّل UTC أو إزاحة ثابتة أو صيغة `INSTANT`.

على PostgreSQL `timestamptz` (صيغة `INSTANT`) تأخذ `whereDate` التاريخ في منطقة جلسة الخادم.

نمط cast من `datetime:<format>` يشكّل المخرجات فقط. التخزين و`where` يستعملان `dateFormat` للنموذج.

دالة النموذج `timeZone()` تغيّر طريقة قراءة هذا النموذج وكتابته فقط؛ فهي لا تغيّر منطقة الجلسة، فتبقى القيم الافتراضية في قاعدة البيانات مثل `CURRENT_TIMESTAMP` على ذلك الاتصال بمنطقة الاتصال.

#### الكتابات الجماعية { #time-zone-where-bulk }

`update(Map)` والأعمدة الإضافية في `increment` و`decrement` وصفوف `upsert` تحوّل اللحظات على أعمدة التاريخ في النموذج كما يفعل `save()`، مقطوعةً إلى الصيغة المخزَّنة. القيم التي يملؤها Diwan بنفسه (`updated_at` و`deleted_at`) لا تتغير. و`setAttribute` على `created_at` أو `updated_at` بلا cast صار يخزّن الصيغة المخزَّنة أيضًا.

### تغيير المنطقة { #time-zone-change }

!!! warning "تغيير المنطقة لا يغيّر الصفوف المخزَّنة"
    الصفوف المكتوبة قبل التغيير تُقرأ بالمنطقة الجديدة، فيتزحزح كل منها بفرق ما بين المنطقتين. غيّر المنطقة فقط مع ترحيل (migration) يعيد كتابة تلك الأعمدة.

ترحيل PostgreSQL ينقل عمود `timestamp` من UTC إلى وقت دبي يجري التحويل في SQL:

=== "Java"
    ```java
    @Override
    public void up(Schema schema) {
        schema.connection().update(
            "update bookings set created_at = (created_at at time zone 'UTC') at time zone 'Asia/Dubai'");
    }
    ```
=== "Kotlin"
    ```kotlin
    override fun up(schema: Schema) {
        schema.connection().update(
            "update bookings set created_at = (created_at at time zone 'UTC') at time zone 'Asia/Dubai'")
    }
    ```

SQLite ليس فيها دوال مناطق، فاقرأ الصفوف واكتبها عائدةً:

=== "Java"
    ```java
    ZoneId zone = ZoneId.of("Asia/Dubai");
    DateTimeFormatter text = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    for (Row row : query.table("bookings").select("id", "created_at").get()) {
        Instant moment = LocalDateTime.parse(row.getString("created_at"), text)
                .toInstant(ZoneOffset.UTC);
        connection.update("update bookings set created_at = ? where id = ?",
                text.format(moment.atZone(zone)), row.getLong("id"));
    }
    ```
=== "Kotlin"
    ```kotlin
    val zone = ZoneId.of("Asia/Dubai")
    val text = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
    for (row in query.table("bookings").select("id", "created_at").get()) {
        val moment = LocalDateTime.parse(row.getString("created_at"), text)
            .toInstant(ZoneOffset.UTC)
        connection.update("update bookings set created_at = ? where id = ?",
            text.format(moment.atZone(zone)), row.getLong("id"))
    }
    ```

### التوقيت الصيفي { #time-zone-dst }

أي منطقة تعمل. في الساعة التي تتكرر عند رجوع الساعات يمثل وقت جدار واحد لحظتين ويُقرأ على أنه الأسبق. ووقت جدار داخل الساعة التي تقفزها الساعات يُدفع إلى الأمام. وللجدول الجديد فضّل UTC أو إزاحة ثابتة، أو خزّن اللحظات بـ `TimestampFormat.INSTANT` وأعمدة `timestampTz` (انظر [أنواع الأعمدة](schema.md#column-types)).

في المطابقة التامة (`where` و`whereIn`)، يكتب تنسيق تاريخ بلا إزاحة (offset) لحظتَي الساعة المتكررة بالنص نفسه. فتنجح المطابقة مع الأولى، وتُرفض مع الثانية بـ `DATE_VALUE_NOT_STORABLE` مع ذكر أن الوقت المحلي يتكرر مرتين. أما التنسيق الذي يحمل إزاحة، مثل `yyyy-MM-dd HH:mm:ssxxx`، فيطابق كلًّا منهما. ولا يصلح هذا التنسيق للمدى (range).

### القيم الافتراضية في SQLite { #time-zone-sqlite-defaults }

على SQLite القيمة الافتراضية `CURRENT_TIMESTAMP` هي دائمًا UTC. وعلى اتصال بمنطقة أخرى دع النموذج يملأ الطوابع بدل `useCurrent()`.

## التسلسل (Serialization) { #serialization }

تطبّق `toMap()` و`toJson()` و`toPrettyJson()` كلًّا من `visible()` ثم `hidden()` ثم `appends()`. وتخرج اللحظات
بصيغة ISO-8601 UTC بالميكروثانية، مهما كانت [المنطقة الزمنية](#time-zone) للنموذج. تأتي العلاقات المحمَّلة بعد السمات، وتنتهي الحلقة (cycle).
و`Model` هو `Jsonable` (`org.aristonis.diwan.contracts.support`)، فله أيضًا `toJson(JsonEncoder)`، التي تكتب `toMap()` بالـ encoder الذي تمرّره.

=== "Java"
    ```java
    @Override
    protected List<String> hidden() { return List.of("password"); }

    String json = user.toJson();              // compact
    String pretty = user.toPrettyJson();      // indented, relations included
    ```
=== "Kotlin"
    ```kotlin
    override fun hidden(): List<String> = listOf("password")

    val json = user.toJson()              // compact
    val pretty = user.toPrettyJson()      // indented, relations included
    ```

تستعمل `toJson()` و`toPrettyJson()` [الـ JSON codec](#json-codec) الخاص بالنموذج. والـ codec المدمج وقوائم النتائج يستعملون الكاتب نفسه، فمعه
تساوي `user.toJson()` عنصر ذلك المستخدم في `users.toJson()`. ولـ `ModelCollection` وقوائم النتائج الأخرى أيضًا `toJson()`
و`toPrettyJson()`. وهي تترك السمات المخفية خارج النص. وفي الصيغة المنسّقة (pretty) للقائمة يكون كل نموذج سطرًا واحدًا مضغوطًا، وعلاقاته داخل ذلك السطر.
وللحصول على نص منسّق بالكامل لنموذج واحد استدعِ `toPrettyJson()` الخاصة به.

=== "Java"
    ```java
    ModelCollection<User> all = users.all();
    String json = all.toJson();             // each item is the text of that model
    String pretty = all.toPrettyJson();     // one compact line per model
    ```
=== "Kotlin"
    ```kotlin
    val all = users.all()
    val json = all.toJson()             // each item is the text of that model
    val pretty = all.toPrettyJson()     // one compact line per model
    ```

ما يفعله الكاتب المدمج بالقيمة:

- تُكتب الأحرف غير ASCII والرموز التعبيرية كما هي. وكذلك `/` و`<` و`>` و`&` وU+2028 وU+2029: فالنص ليس آمنًا لـ HTML، لذا اعمل له escape قبل وضعه في صفحة HTML أو كتلة script.
- القيمة التي لا يستطيع كتابتها، مثل عدد `NaN` أو لانهائي، أو `byte[]`، أو نص فيه surrogate منفرد، ترمي `DiwanContractsJsonEncodingException` (`org.aristonis.diwan.contracts.support`) برمز `diwan.contracts.JSON_*`. ولا تذكر الرسالة اسم النموذج. انظر [أخطاء كتابة JSON](errors.md#json-write-errors).
- map أو list تحتوي نفسها، وكذلك التداخل الذي يتجاوز 512 مستوى، ترمي `DiwanContractsJsonTooDeepException` من `toMap()` ومن `toJson()` كلتيهما.

أما الصفوف والقيم التي تعيدها `pluck` فتُكتب كما أعادها مشغّل قاعدة البيانات، فتفشل `toJson()` عليها إذا كان في عمود تاريخ أو وقت أو UUID أو `byte[]`. حوّل هذا العمود إلى نص أولاً، أو اقرأ نماذج: `toMap()` في النموذج تعطي اللحظات نصًا.

### الـ JSON codec { #json-codec }

الـ `JsonCodec` هو كاتب JSON وقارئه في النموذج. تعيد `encoder()` الـ `JsonEncoder` من diwan-contracts الذي يكتب، وتقرأ `decode`.
يستعمله النموذج في `toJson()` و`toPrettyJson()` وcasts الـ JSON وفحص التغيّر (dirty check). والمدمج منه، `JsonCodec.standard()`، صارم وفق RFC 8259
ويرفض قراءة رقم حرفي (number literal) أطول من 10,000 محرف، بالرمز `JSON_DECODE_FAILED`.
ولا يضيف أي اعتماد JSON. لاستعمال Jackson أو Gson نفّذ `JsonCodec` وأعده من `jsonCodec()`:

=== "Java"
    ```java
    public final class MyEncoder implements JsonEncoder {
        @Override
        public String encode(Object value) { return yourJson.compact(value); }

        @Override
        public String encodePretty(Object value) { return yourJson.pretty(value); }
    }

    public final class MyCodec implements JsonCodec {
        private static final JsonEncoder ENCODER = new MyEncoder();

        @Override
        public JsonEncoder encoder() { return ENCODER; }

        @Override
        public Object decode(String text) { return yourJson.read(text); }
    }

    // in the model
    private static final JsonCodec CODEC = new MyCodec();

    @Override
    protected JsonCodec jsonCodec() { return CODEC; }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncoder : JsonEncoder {
        override fun encode(value: Any?): String = yourJson.compact(value)

        override fun encodePretty(value: Any?): String = yourJson.pretty(value)
    }

    class MyCodec : JsonCodec {
        private val encoder = MyEncoder()

        override fun encoder(): JsonEncoder = encoder

        override fun decode(text: String): Any? = yourJson.read(text)
    }

    private val CODEC = MyCodec()  // one shared instance

    // in the model
    override fun jsonCodec(): JsonCodec = CODEC
    ```

يتبع الـ encoder الخاص بك كل قواعد `JsonEncoder`: يكتب `Jsonable` و`Arrayable`، ويلتزم بحد العمق، ولا يعيد `null` أبدًا، ويفشل
بأخطاء JSON الخاصة بـ contracts. وترمي `decode` الاستثناء `JsonException`. ومكتبة JSON وحدها لا تفعل كل ذلك، لذا افحص الـ encoder بـ
`JsonEncoderContract` من `org.aristonis:diwan-contracts-testing`، بإصدار diwan-contracts نفسه، مضافةً في نطاق الاختبار:

=== "Java"
    ```java
    class MyEncoderContractTest {

        @Test
        void followsTheEncoderContract() {
            new JsonEncoderContract(MyEncoder::new).verifyAll();
        }
    }
    ```
=== "Kotlin"
    ```kotlin
    class MyEncoderContractTest {

        @Test
        fun followsTheEncoderContract() {
            JsonEncoderContract { MyEncoder() }.verifyAll()
        }
    }
    ```

قائمة النتائج لا تستعمل codec النموذج: `users.all().toJson()` تستعمل الكاتب المدمج. مرّر الـ encoder الخاص بك لتكتب القائمة به:

=== "Java"
    ```java
    String json = users.all().toJson(new MyEncoder());
    ```
=== "Kotlin"
    ```kotlin
    val json = users.all().toJson(MyEncoder())
    ```

## الـ chunks والقراءة الكسولة والـ cursors والصفحات { #chunks-lazy-reads-cursors-and-pages }

=== "Java"
    ```java
    users.query().orderBy("id").chunk(500, batch -> { batch.forEach(this::sync); return true; });
    users.query().chunkById(500, batch -> { /* rows may change here */ return true; });

    for (User u : users.query().orderBy("id").lazy(1000)) { /* one page at a time */ }

    try (QueryCursor<User> cursor = users.query().orderBy("id").cursor()) {
        for (User u : cursor) { /* streams one row at a time */ }
    }

    ModelPage<User> page = users.query().orderBy("name").paginate(20, 2);
    page.items();   // ModelCollection<User>
    page.total();
    ```
=== "Kotlin"
    ```kotlin
    users.query().orderBy("id").chunk(500) { batch -> batch.forEach { sync(it) }; true }
    users.query().chunkById(500) { batch -> /* rows may change here */ true }

    for (u in users.query().orderBy("id").lazy(1000)) { /* one page at a time */ }

    users.query().orderBy("id").cursor().use { cursor ->
        for (u in cursor) { /* streams one row at a time */ }
    }

    val page = users.query().orderBy("name").paginate(20, 2)
    page.items()   // ModelCollection<User>
    page.total()
    ```

تقسّم `chunk` الصفوف بالإزاحة (offset)، فاستعمل `chunkById` حين تتغيّر الصفوف أثناء الحلقة. أغلق `cursor()` دائمًا: المفتوح يحتفظ باتصاله.
يرفض الـ cursor (مؤشر يقرأ الصفوف واحدًا واحدًا) الـ eager loads؛ أمّا `lazy()` فتحمّلها لكل صفحة. و`simplePaginate` و`cursorPaginate` تعملان كما في query builder (باني الاستعلامات). وكذلك `whereRowValues` و`orWhereRowValues`؛ انظر [قيم الصف](query-builder.md#row-values). وعلى نموذج بمفتاح مركّب تقسّم الصفحات بكل أعمدة المفتاح؛ انظر [التصفح بالصفحات](#paging).

## الحدود { #limits }

- النماذج ليست آمنة للاستعمال من عدة threads. شارك `ModelQuery`، وأعطِ كل thread نسخه الخاصة.
- من دون cast من نوع `bool`، قيمة `Boolean` تُضبط على عمود SQLite تُقرأ `1` وتبقى dirty مقابل `true`.
- لا تقوم Diwan بأي تشفير. العمود المشفَّر يجب أن يكون نصيًّا، ولا يُستعمل في جملة `where`، وفشل الـ encrypter يظهر على هيئة `InvalidCastException`.
- لا تقوم Diwan بأي تجزئة. العمود المجزَّأ يجب أن يكون نصيًّا، وcast من نوع `hashed` يقبل `String` فقط، وفشل الـ hasher يظهر على هيئة `InvalidCastException`.
- عمود `binary:uuid` أو `binary:ulid` يجب أن يكون `binary()`، وجملة `where` عليه تأخذ البايتات من `BinaryIds`، والقيمة المخزَّنة التي ليست 16 بايت تظهر على هيئة `InvalidCastException`.
- تنتمي الـ listeners والـ scopes إلى الصنف المسجَّل عبر `ModelQuery.of`؛ والصنف الفرعي المسجَّل منفصلًا له قائمته الخاصة.
- لا يعمل المفتاح المركّب مع العلاقات المبنية عليه، إلا `hasOne` و`hasMany` و`belongsTo` المعرّفة بقوائم مفاتيح، فهي تعمل؛ انظر [المفاتيح المركبة](relations.md#composite-keys). ولا يعمل مع `ModelKeys` و`foreignIdFor` و`getForeignKey()`، ولا مع `for` و`has` في المصنع، ولا مع سمة مصنع من نوع نموذج.

انظر [العلاقات](relations.md) و[الأخطاء](errors.md).

## مرجع الدوال { #method-reference }

الدوال العامة التي لا تغطيها الأقسام السابقة، بصف واحد لكل اسم دالة (الـ overloads في صف واحد).

| الدالة | على | ماذا تفعل | مثال |
|---|---|---|---|
| `getInteger` `getLong` `getDouble` `getBigDecimal` `getBoolean` `getInstant` | `Model` | قراءات مُنمَّطة لخاصية: من أي عدد صحيح أو نص رقمي (`getInteger` و`getLong`)، أو رقم (`getDouble`)، أو عشري دقيق (`getBigDecimal`)، أو boolean (`getBoolean`: غير صفر أو `1`/`true`)، أو لحظة زمنية (`getInstant`). | `post.getInteger("views")` |
| `hasAttribute` | `Model` | تعيد هل يحمل النموذج خاصية، حتى لو كانت قيمتها null. | `post.hasAttribute("title")` |
| `hasCast` `getCasts` `mergeCasts` `withCasts` | `Model`, `EloquentBuilder` | الـ casts: `hasCast` تخبر هل للخاصية cast، و`getCasts` تعيد الـ casts المحسومة، و`mergeCasts` تضيف casts لنسخة واحدة، و`withCasts` (على الاستعلام) تطبق casts على كل نموذج يقرؤه. | `post.mergeCasts(Map.of("meta", "json"))` |
| `getOriginal` `getRawOriginal` `originalIsEquivalent` | `Model` | `getOriginal` تعيد القيمة الأصلية لخاصية عبر الـ accessor أو الـ cast، و`getRawOriginal` كما خُزّنت بلا cast، و`originalIsEquivalent` تخبر هل القيمة الحالية تساوي الأصلية. | `post.getRawOriginal("title")` |
| `isClean` `wasChanged` `getChanges` `getPrevious` | `Model` | تتبّع التغييرات: `isClean` (لا تختلف أي خاصية عن أصلها)، و`wasChanged` و`getChanges` (ما غيّره آخر حفظ)، و`getPrevious` (القيم التي استبدلها). | `post.wasChanged("title")` |
| `syncOriginal` `syncOriginalAttribute` `syncOriginalAttributes` `syncChanges` `discardChanges` `setRawAttributes` | `Model` | تعيد ضبط خط الأساس للتغييرات: تجعل القيم الحالية هي الأصلية (كلها أو واحدة أو عدة)، وتسجّل تغييرات آخر حفظ (`syncChanges`)، وتعيد كل خاصية إلى أصلها (`discardChanges`)، أو تستبدل كل الخصائص خامًا (`setRawAttributes`). | `post.discardChanges()` |
| `preventSilentlyDiscardingAttributes` | `Model` | تحدد، لكل النماذج في العملية، هل ترمي `fill` استثناءً للمفاتيح التي كانت ستُسقطها بصمت. | `Model.preventSilentlyDiscardingAttributes(true)` |
| `getFillable` `getGuarded` `isFillable` `isGuarded` `isUnguarded` `totallyGuarded` | `Model` | إعدادات الإسناد الجماعي: مفاتيح fillable وguarded، وهل يمكن إسناد مفتاح، وهل الحماية معطّلة في هذا الـ thread، وهل يمنع النموذج الإسناد الجماعي كليًا. | `post.isFillable("title")` |
| `getHidden` `getVisible` `setHidden` `setVisible` `makeHidden` `makeVisible` `getAppends` `setAppends` `append` `withoutAppends` | `Model` | قوائم التسلسل: تقرأ أو تستبدل الخصائص المخفية والظاهرة والمضافة (المحسوبة)، وتضيف إليها (`makeHidden` و`append`)، أو تُظهر المخفية (`makeVisible`)، أو تزيل كل المضافة (`withoutAppends`). | `post.makeHidden("secret")` |
| `getTable` `getKeyName` `getKeyType` `getIncrementing` `getQualifiedKeyName` `qualifyColumn` `getForeignKey` `getPerPage` `getUniqueIdKind` | `Model` | إعدادات النموذج كما يحسمها: الجدول، واسم المفتاح الأساسي ونوعه، وهل تولّد قاعدة البيانات المفتاح، والمفتاح مسبوقًا باسم الجدول (`users.id`)، وعمود مسبوق باسم الجدول، واسم المفتاح الأجنبي الذي تستخدمه الجداول الأخرى لهذا النموذج، وحجم الصفحة الافتراضي، ونوع المعرّف الفريد. | `post.getQualifiedKeyName()` |
| `getConnection` `getConnectionName` `setConnection` `getQueryFactory` `newBaseQuery` | `Model` | الوصول للاتصال: اتصال النموذج واسمه، وربط النموذج بـ query factory (`setConnection`)، والـ factory الذي يستخدمه، وbuilder أساسي جديد على جدول النموذج. | `post.newBaseQuery().where("id", 1)` |
| `timeZone` `getTimeZone` | `Model` | منطقة أوقات الجدار المخزَّنة في النموذج: تجاوز `timeZone()` لضبطها؛ و`getTimeZone()` تعيدها (الدالة، وإلا `timezone` الاتصال، وإلا UTC). | `booking.getTimeZone()` |
| `Casts.instant` | `Casts` | cast يخزّن `Instant` مهما كانت صيغة طوابع النموذج، لأعمدة `Blueprint.instant`. وأعمدة الطوابع تحتاج أيضًا `TimestampFormat.INSTANT`. | `.put("sent_at", Casts.instant())` |
| `Casts.encrypted` | `Casts` | الـ cast من نوع `encrypted`: الدالة `encrypted()` تخزّن نصًّا بصيغة ما ينتجه الـ encrypter، و`encrypted(Cast)` تغلّف cast آخر (`Casts.json()` أو `Casts.jsonUnicode()` أو `Casts.collection()` أو `Casts.object()`). يحتاج النموذج إلى `attributeEncrypter()`. | `.put("secret", Casts.encrypted())` |
| `Casts.hashed` | `Casts` | الـ cast من نوع `hashed`: يخزّن `String` بصيغة تجزئة الـ hasher ويقبل `String` فقط. يحتاج النموذج إلى `attributeHasher()`. | `.put("password", Casts.hashed())` |
| `Casts.binaryUuid` `Casts.binaryUlid` `BinaryIds` | `Casts` | الـ casts من نوع `binary:uuid` و`binary:ulid`: تخزّن `UUID` أو `String` لـ ULID على هيئة 16 بايت في عمود `binary()`. تعطي `BinaryIds.uuidBytes` و`BinaryIds.ulidBytes` البايتات لجملة `where`. | `.put("token", Casts.binaryUuid())` |
| `attributeEncrypter` `getAttributeEncrypter` | `Model` | الـ encrypter الذي تستعمله casts النموذج من نوع `encrypted`: تجاوز `attributeEncrypter()` لتعيد `AttributeEncrypter` الخاص بك، و`getAttributeEncrypter()` تقرأه. لا يوجد افتراضيًا. | `post.getAttributeEncrypter()` |
| `attributeHasher` `getAttributeHasher` | `Model` | الـ hasher الذي تستعمله casts النموذج من نوع `hashed`: تجاوز `attributeHasher()` لتعيد `AttributeHasher` الخاص بك، و`getAttributeHasher()` تقرأه. لا يوجد افتراضيًا. | `user.getAttributeHasher()` |
| `Casts.decimal` | `Casts` | الدالة `decimal(scale)` هي الـ cast المقرِّب `decimal:N`. أما `decimal(precision, scale[, mode])` فهي الـ cast الصارم: precision وscale كما في `Blueprint.decimal`، والخانات العشرية الزائدة مرفوضة ما لم يُعطَ وضع تقريب. | `.put("total", Casts.decimal(6, 2))` |
| `getJsonCodec` `getDateFormat` `getTimestampFormat` `setClock` | `Model` | إعدادات الوقت وJSON: الـ codec خلف casts الـ JSON وصيغة JSON، ونمط الطوابع النصية، وطريقة كتابة الطوابع، والساعة التي يقرأ منها النموذج الطوابع. | `post.setClock(clock)` |
| `getCreatedAtColumn` `getUpdatedAtColumn` `getDeletedAtColumn` `getQualifiedDeletedAtColumn` `usesTimestamps` | `Model` | أعمدة الطوابع: أسماء أعمدة created-at وupdated-at وdeleted-at (الأخير أيضًا مسبوقًا بالجدول)، وهل يكتب النموذج الطوابع الآن. | `post.usesTimestamps()` |
| `freshTimestamp` `freshTimestampValue` `fromDateTime` `updateTimestamps` | `Model` | دوال مساعدة للطوابع: اللحظة الحالية من ساعة النموذج بالصيغة التي يخزّنها، وتحويل لحظة إلى هذه الصيغة، وضبط `updated_at` (و`created_at` للنموذج الجديد) ما لم يكونا معدّلين. | `post.updateTimestamps()` |
| `withoutTimestamps` `withoutTouchingOn` `touch` `touchQuietly` `touchOwners` | `Model` | التحديث بالـ touch: `touch` تحدّث الطوابع وتحفظ، و`touchQuietly` تفعل ذلك بإسكات المستمعين، و`touchOwners` تضبط `updated_at` على العلاقات المذكورة في `touches()`، و`withoutTimestamps` و`withoutTouchingOn` تشغّلان callback بإيقاف الطوابع أو touch المالكين في هذا الـ thread. | `post.touch()` |
| `decrement` | `Model`, `EloquentBuilder` | تطرح مقدارًا (1 افتراضيًا) من عمود في صف هذا النموذج، مثل `increment` للإضافة؛ وتعيد عدد الصفوف المتأثرة. | `post.decrement("stock")` |
| `is` `isNot` | `Model` | تخبرك هل النموذج الآخر هو الصف نفسه (المفتاح والجدول والاتصال المستخدم نفسه) أو لا. النموذج هو نفسه دائمًا، ولا يتطابق نموذجان بلا مفتاح. انظر [مقارنة النماذج](#comparing-models). | `a.is(b)` |
| `fresh` | `Model`, `ModelCollection` | تعيد نسخة جديدة محمَّلة من قاعدة البيانات بالمفتاح كما قُرئ آخر مرة. وتعيد المجموعة القائمة الحديثة، مقروءة باستعلام واحد لكل اتصال، وترفض قائمة فيها صنفان من النماذج (`MODEL_CLASS_MISMATCH`). | `post.fresh()` |
| `newInstance` `withoutRelations` `replicate` `replicateQuietly` | `Model` | نسخ: `newInstance` تنشئ نسخة فارغة بنفس الاتصال والساعة، و`withoutRelations` تنسخ النموذج بلا علاقات محمّلة، و`replicate` تنشئ نسخة غير محفوظة بلا المفتاح والطوابع، و`replicateQuietly` تنسخ مع إسكات المستمعين المسجّلين. | `post.replicate()` |
| `forceDeleteQuietly` `restoreQuietly` `updateQuietly` | `Model` | حذف نهائي أو استرجاع أو تحديث لنموذج مع إسكات المستمعين المسجّلين. | `post.updateQuietly(Map.of("title", "x"))` |
| `isForceDeleting` `isSoftDeletable` `wasRecentlyCreated` | `Model` | فحوص حالة: هل يجري `forceDelete()` الآن، وهل يستخدم النموذج الحذف الناعم، وهل أدرج آخر حفظ الصف. | `post.wasRecentlyCreated()` |
| `getMorphClass` | `Model` | تعيد الاسم المخزَّن في عمود نوع morph لهذا النموذج. | `post.getMorphClass()` |
| `relation` `getRelation` `getRelationValue` `getRelations` `relationLoaded` `setRelation` `setRelations` `unsetRelation` | `Model` | حالة العلاقات: بناء علاقة بالاسم (`relation`)، وقراءة علاقة محمّلة دون تحميل (`getRelation`)، وقراءتها أو تحميلها كسولًا (`getRelationValue`)، وقراءة كل العلاقات المحمّلة، وفحص هل علاقة محمّلة، وضبط العلاقات المحمّلة أو استبدالها أو نسيانها. | `post.relationLoaded("user")` |
| `loadAggregate` `loadAvg` `loadMax` `loadMin` `loadSum` `loadMorph` `loadMorphCount` | `Model`, `ModelCollection` | تحمّل تجميعات لعمود مرتبط على النموذج (`loadSum` و`loadAvg` و`loadMax` و`loadMin` و`loadAggregate`)، وتحمّل علاقات أو أعدادًا على المالك الذي حمّلته علاقة morph-to، بحسب صنف المالك (`loadMorph` و`loadMorphCount`). وهي موجودة أيضًا على `ModelCollection`. | `post.loadSum("comments", "votes")` |
| `count` | `EloquentBuilder` | تعدّ الصفوف المطابقة (وصيغ التجميع `sum` و`avg` و`min` و`max` تعمل بالطريقة نفسها). | `Post.query.on(db).query().where("published", true).count()` |
| `all` | `ModelQuery` | تعيد كل نماذج الجدول. | `Post.query.on(db).all()` |
| `destroy` `forceDestroy` | `ModelQuery` | تحمّل النماذج بالمفاتيح المعطاة وتحذف كلًا منها فتعمل hooks كل نموذج (و`forceDestroy` تشمل المحذوفة ناعمًا وتحذفها نهائيًا). | `Post.query.on(db).destroy(1, 2)` |
| `forceCreate` | `EloquentBuilder`, `ModelQuery` | تملأ نموذجًا جديدًا من map متجاهلةً الحماية، وتحفظه. | `Post.query.on(db).forceCreate(attrs)` |
| `createOrFirst` | `EloquentBuilder` | تنشئ نموذجًا؛ وإن رفضه فهرس unique تعيد النموذج الموجود المطابق. | `Post.query.on(db).query().createOrFirst(attrs)` |
| `findMany` `findOr` `findOrNew` `firstOr` `firstOrFail` `firstWhere` `sole` | `EloquentBuilder` (و`findMany` موجودة أيضًا على `ModelQuery`) | دوال بحث إضافية: `findMany` (عدة مفاتيح، ولا استعلام للقائمة الفارغة)، و`findOr`/`firstOr` (نتيجة callback إن لم يوجد)، و`findOrNew` (نموذج جديد غير محفوظ)، و`firstOrFail`، و`firstWhere` (عمود يساوي قيمة)، و`sole` (النتيجة الوحيدة، بقراءة صفين على الأكثر). | `Post.query.on(db).query().firstWhere("slug", s)` |
| `each` `lazyById` | `EloquentBuilder` | قراءة بالجملة: `each` تمرّر كل نموذج إلى predicate (حتى يعيد false)؛ و`lazyById` تعيد النماذج كتسلسل كسول يُقرأ على دفعات بالمفتاح الأساسي. | انظر «الـ chunks والقراءة الكسولة والـ cursors والصفحات» |
| `hydrate` | `EloquentBuilder`, `ModelQuery` | تبني نماذج من صفوف خام دون تنفيذ استعلام. | `Post.query.on(db).hydrate(rows)` |
| `getModel` `getModelClass` `newModel` | `EloquentBuilder`, `ModelQuery` | النموذج الذي يُبنى عليه الاستعلام: نسخة منه (`getModel`)، أو صنفه (`getModelClass`)، أو نموذج جديد فارغ مرتبط باتصال المدخل وساعته (`newModel`). | `Post.query.on(db).newModel()` |
| `using` `withClock` | `ModelQuery` | تعيدان مدخلًا تجد نماذجه الـ factory باسم الاتصال في resolver (`using`)، أو تقرأ الطوابع من ساعة معطاة (`withClock`). | `Post.query.on(db).withClock(clock)` |
| `preventsLazyLoading` | `ModelQuery` | تعيد هل التحميل الكسول ممنوع، كما ضبطته `preventLazyLoading(boolean)`. | `ModelQuery.preventsLazyLoading()` |
| `addGlobalScopes` `clearGlobalScopes` `getGlobalScope` `getGlobalScopes` `hasGlobalScope` `removeGlobalScope` `withGlobalScope` `withoutGlobalScopesExcept` `removedScopes` `scopes` | `ModelQuery`, `EloquentBuilder` | سجل الـ scopes: إضافة عدة global scopes دفعة واحدة، ومسحها أو جلبها أو سردها أو فحصها أو إزالتها بالاسم، وإضافة واحد إلى استعلام واحد، وإسقاط كل scope ما عدا المسمّاة، وسرد الأسماء المُزالة، وتطبيق عدة local scopes بالترتيب (`scopes`). | `Post.query.on(db).query().withoutGlobalScopesExcept("tenant")` |
| `withoutTrashed` | `EloquentBuilder` | تستبعد الصفوف المحذوفة ناعمًا، حتى بعد `withTrashed()`. | `Post.query.on(db).query().withoutTrashed()` |
| `withOnly` `without` `getEagerLoads` | `EloquentBuilder` | التحميل المسبق: `withOnly` تستبدل كل تحميل مسبق، و`without` تزيل التحميلات بالمسار الدقيق (`without("posts")` تُبقي `posts.comments`)، و`getEagerLoads` تعيد المجموعة الحالية. | `Post.query.on(db).query().withOnly("user")` |
| `toBase` `getBindings` `toSql` `lock` `lockForUpdate` `sharedLock` | `EloquentBuilder` | الوصول لطبقة SQL: نسخة من الـ builder المغلَّف مع تطبيق الـ global scopes (`toBase`)، وقيم select المربوطة والـ SQL (`getBindings` و`toSql`)، وأقفال الصفوف (`lock` و`lockForUpdate` و`sharedLock`). | `Post.query.on(db).query().lockForUpdate()` |
| `forPage` `skip` `take` `reorder` `inRandomOrder` `oldest` `orderByDesc` `orderByRaw` `pluck` `value` `selectRaw` `leftJoin` | `EloquentBuilder` | دوال الـ query builder التي يمرّرها `EloquentBuilder` بنفس المعنى: الصفحات (`forPage` و`skip` و`take`)، والترتيب (`reorder` و`inRandomOrder` و`oldest` و`orderByDesc` و`orderByRaw`)، و`selectRaw` و`leftJoin`. أما `pluck` (وتقبل أيضًا `pluck(column, key)` وتعيد خريطة) و`value` فتقرآن عبر الـ casts والـ accessors، انظر [القيم المسحوبة تُقرأ عبر الـ casts](#plucked-values-read-through-casts). | انظر [Query builder](query-builder.md) |
| `whereBelongsTo` `orWhereBelongsTo` | `EloquentBuilder` | تصفّي الأبناء بحسب أب عبر علاقة `belongsTo`: افتراضيًا باسم صنف الأب بصيغة camel case، أو باسم العلاقة إن أُعطي ثانيًا. وتعطي المجموعة جملة `in` واحدة. وصيغة `or` تربط بـ OR. | `Post.query.on(db).query().whereBelongsTo(ada, "author")` |
| `fillAndInsert` `fillAndInsertOrIgnore` `fillAndInsertGetId` | `EloquentBuilder` | تملأ كل صف كما تفعل `fill` دون حماية `fillable`، ثم تدرج الصفوف بعبارة واحدة (`fillAndInsertGetId` تدرج صفًا واحدًا وتعيد مفتاحه). | `Member.query.on(db).query().fillAndInsert(rows)` |
| `whereKey` `whereKeyNot` | `EloquentBuilder` | تقيّد المفتاح الأساسي مسبوقًا بالجدول: `users.id = ?`، أو `in` لمجموعة (و`whereKeyNot` تستبعد). | `Post.query.on(db).query().whereKey(ids)` |
| `whereGroup` `orWhereGroup` | `EloquentBuilder` | تضيف مجموعة شروط بين أقواس تُبنى على `EloquentBuilder` لنفس النموذج (`orWhereGroup` تربطها بـ OR). | `q.whereGroup(g -> g.where("a", 1).orWhere("b", 2))` |
| `whereInstantBetween` | `EloquentBuilder` | تضيف شرطًا للحظات في مدى نصف مفتوح. | `q.whereInstantBetween("created_at", from, to)` |
| `whereBetween` `whereNotBetween` `orWhereBetween` `whereColumn` `orWhereColumn` `whereDate` `whereDay` `whereMonth` `whereYear` `whereTime` `whereExists` `whereNotExists` `whereIn` `whereNotIn` `orWhereIn` `orWhereNotIn` `whereLike` `whereNotLike` `orWhereLike` `whereNot` `orWhereNot` `whereNull` `orWhereNull` `whereNotNull` `orWhereNotNull` `whereRaw` `orWhereRaw` | `EloquentBuilder` | عائلة `where` من الـ query builder، متاحة أيضًا على `EloquentBuilder` بنفس المعنى (صيغ `or...` تربط بـ OR). | انظر [Query builder](query-builder.md) |
| `whereDoesntHave` `orWhereDoesntHave` `orDoesntHave` `orHas` `orWhereHas` `orWhereRelation` | `EloquentBuilder` | شروط وجود العلاقة مع `OR` والنفي: لا نموذج مرتبط يطابق قيدًا (`whereDoesntHave`)، وصيغ `or`، وشرط or على عمود نموذج مرتبط (`orWhereRelation`). | `Post.query.on(db).query().whereDoesntHave("comments")` |
| `whereDoesntHaveMorph` `doesntHaveMorph` `orDoesntHaveMorph` `orHasMorph` `orWhereDoesntHaveMorph` `orWhereHasMorph` `whereMorphRelation` `whereMorphDoesntHaveRelation` `orWhereMorphRelation` `orWhereMorphDoesntHaveRelation` `whereNotMorphedTo` `orWhereMorphedTo` `orWhereNotMorphedTo` | `EloquentBuilder` | استعلامات وجود morph-to: مالك من أحد الأنواع المعطاة (أو بلا مالك)، بقيد أو بمقارنة عمود، وهل تشير morph-to إلى هدف. صيغ `or` تربط بـ OR. | `q.orHasMorph("imageable", Post.class)` |
| `contains` `modelKeys` `size` | `ModelCollection` | أساسيات المجموعة: هل تحوي القائمة نموذجًا (الصف نفسه، كما في `is`) أو مفتاحًا (يُطابَق كما تفعل `find`)، والمفاتيح الأساسية بترتيب القائمة، وعدد النماذج. انظر [مقارنة النماذج](#comparing-models). | `posts.modelKeys()` |
| `toMap` `groupBy` `toSet` `findFirst` `stream` | `ModelCollection` | الـ `ModelCollection` هي `EnumerableList`: قائمة `List` للقراءة فقط وهي أيضًا `Enumerable`، فتوفّر `toMap` و`groupBy` و`toSet` و`findFirst` و`stream`. وترفض كل تعديل حتى لو لم يغيّر شيئًا، وتعيد `modelKeys()` كائن `EnumerableList<Object>`. دالتا `lazy` و`cursor` في النموذج تتبعان قواعد منشئ الاستعلام نفسها، انظر [صفوف النتيجة](query-builder.md#result-rows). | `posts.toMap(Model::getKey)` |
| `hasMorePages` | `ModelPage`, `SimpleModelPage` | تعيد هل تليها صفحة. | `page.hasMorePages()` |
| `currentPage` `lastPage` | `ModelPage`, `SimpleModelPage` | أرقام الصفحات في كائن الصفحة: الصفحة الحالية بدءًا من 1، والصفحة الأخيرة. | `page.lastPage()` |
| `nextCursor` `previousCursor` | `CursorModelPage` | تعيدان cursor الصفحة التالية أو السابقة. | `page.nextCursor()` |
| `compositeKey` | `Model` | أعمدة المفتاح المركّب، اثنان أو أكثر؛ فارغة افتراضيًا. تجاوزها لجعل المفتاح مركّبًا. | `protected List<String> compositeKey() { return List.of("product_id", "level_id"); }` |
| `getKeyNames` `isCompositeKey` | `Model` | أسماء أعمدة المفتاح (فارغة بلا مفتاح) وهل يمتد المفتاح على عدة أعمدة. | `price.getKeyNames()` |
| `CompositeKey.of` | `CompositeKey` | تبني مفتاحًا من قيمه بترتيب الأعمدة؛ وتقرأ `size` و`get` و`values` أجزاءه، والقيم المتساوية تعطي مفاتيح متساوية. | `CompositeKey.of(7, 3)` |
