# البدء

تأخذك هذه الصفحة من مشروع فارغ إلى جدول مُهجَّر (migrated) واستعلام ونموذج، على SQLite.

## التثبيت { #install }

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-database:0.8.0")
        implementation("org.aristonis:diwan-database-sqlite-jdbc:0.8.0")
        implementation("org.aristonis:diwan-database-eloquent:0.8.0")   // only if you use models
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-database:0.8.0'
        implementation 'org.aristonis:diwan-database-sqlite-jdbc:0.8.0'
        implementation 'org.aristonis:diwan-database-eloquent:0.8.0'   // only if you use models
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-database</artifactId>
      <version>0.8.0</version>
    </dependency>
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-database-sqlite-jdbc</artifactId>
      <version>0.8.0</version>
    </dependency>
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-database-eloquent</artifactId>
      <version>0.8.0</version>
    </dependency>
    ```

يجلب `diwan-database-sqlite-jdbc` مشغّل xerial `org.xerial:sqlite-jdbc` بالإصدار 3.54.1.0 اعتماديةً لوقت التشغيل (runtime dependency). اختُبرت Diwan مع هذا الإصدار. يجوز لتطبيقك تثبيت إصدار آخر من `sqlite-jdbc`؛ محرك SQLite الأقدم يوقف الميزات التي تحتاج إلى إصدار أحدث، وتُبلغ Diwan عن الميزة والإصدار الذي تحتاجه.

يصل `diwan-collections` و`diwan-contracts` عبر `diwan-database`، فلا تضف أسطر اعتماديات (dependency) أخرى.

مع PostgreSQL استعمل `diwan-database-pgsql` و`org.postgresql:postgresql` بدل `diwan-database-sqlite-jdbc`. على Java 24 أو أحدث استعمل مشغّل PostgreSQL JDBC بالإصدار 42.7.6 أو أحدث. المشغّل الأقدم لا يستطيع إجهاض الاتصال هناك، فيُتراجع (`rollback`) عن اتصال الجلسة المُسقطة ثم يُعاد إلى المجمّع، ويُبلَّغ عن الفشل. وعلى Android انظر [Android](android.md).

## افتح اتصالًا { #open-a-connection }

يحمل `DatabaseConfigFile` كل مفتاح إعداد وقيمة افتراضية. تعطيه القيم تحت أسماء بيئة مثل `DB_DATABASE`، ويبني `DatabaseManager` الاتصال عند أول استعمال. والانتقال إلى PostgreSQL لاحقًا تغيير في الإعداد (`DB_CONNECTION=pgsql` مع `DB_HOST` و`DB_DATABASE` و`DB_USERNAME` و`DB_PASSWORD`) بعد تسجيل `PostgresConnector`، والكود أدناه يبقى كما هو.

يقرأ المثال قيمه من `MapSource`، وهو صنف المصدر الصغير في [مصدرك الخاص](configuration.md#your-own-source). ويسرد [مرجع الإعدادات](configuration.md) كل أسماء البيئة.

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.config.ConfigSource;
    import org.aristonis.diwan.database.config.DatabaseConfigFile;
    import org.aristonis.diwan.database.manager.DatabaseConfig;
    import org.aristonis.diwan.database.manager.DatabaseManager;

    ConfigSource env = new MapSource(Map.of(
            "DB_CONNECTION", "sqlite",
            "DB_DATABASE", "app.db"));

    DatabaseManager manager = DatabaseManager.builder()
            .config(DatabaseConfig.from(new DatabaseConfigFile(), env))
            .connector(new SQLiteConnector())
            .build();

    QueryFactory db = manager.query();      // the default connection
    Schema schema = manager.schema();
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.config.ConfigSource
    import org.aristonis.diwan.database.config.DatabaseConfigFile
    import org.aristonis.diwan.database.manager.DatabaseConfig
    import org.aristonis.diwan.database.manager.DatabaseManager

    val env: ConfigSource = MapSource(mapOf(
        "DB_CONNECTION" to "sqlite",
        "DB_DATABASE" to "app.db"))

    val manager = DatabaseManager.builder()
        .config(DatabaseConfig.from(DatabaseConfigFile(), env))
        .connector(SQLiteConnector())
        .build()

    val db = manager.query()      // the default connection
    val schema = manager.schema()
    ```

شغّل SQL الخام عبر الاتصال، والقيم تُربط (bound) ولا تُلصق في نص SQL أبدًا:

=== "Java"

    ```java
    Connection conn = manager.connection();
    conn.statement("create table notes (id integer primary key, body text not null)");
    conn.insert("insert into notes (body) values (?)", "hello");
    Rows rows = conn.select("select id, body from notes");
    ```

=== "Kotlin"

    ```kotlin
    val conn = manager.connection()
    conn.statement("create table notes (id integer primary key, body text not null)")
    conn.insert("insert into notes (body) values (?)", "hello")
    val rows = conn.select("select id, body from notes")
    ```

تعود الصفوف قائمة `Rows` للقراءة فقط من قيم `Row`، بأعمدة بترتيب الـ select. اقرأ العمود بدالة جلب مُنمَّطة مثل `row.getLong("id")` أو `row.getString("body")`؛ انظر [صفوف النتيجة](query-builder.md#result-rows). وبقية هذه الصفحة تستعمل `manager` و`db` من أعلاه. مفاتيح الإعداد وتعدد الاتصالات المُسمّاة والـ pool في [الاتصالات والمعاملات](connections.md).

### بدون manager { #without-a-manager }

في سكربت أو اختبار يمكنك بناء `Connection` فوق أي `javax.sql.DataSource` وأخذ الـ factories من وحدة الـ grammar:

=== "Java"

    ```java
    Connection conn = Connection.builder()
            .name("main")
            .dataSource(new DriverManagerDataSource("jdbc:sqlite:app.db", null, null))
            .build();
    QueryFactory db = SQLiteQuery.of(conn);        // PostgresQuery.of(conn) on PostgreSQL
    Schema schema = SQLiteSchema.of(conn);
    ```

=== "Kotlin"

    ```kotlin
    val conn = Connection.builder()
        .name("main")
        .dataSource(DriverManagerDataSource("jdbc:sqlite:app.db", null, null))
        .build()
    val db = SQLiteQuery.of(conn)        // PostgresQuery.of(conn) on PostgreSQL
    val schema = SQLiteSchema.of(conn)
    ```

## اكتب migration { #write-a-migration }

الـ `migration` صنف له اسم ودالتا `up` و`down`:

=== "Java"

    ```java
    import org.aristonis.diwan.database.migrations.Migration;
    import org.aristonis.diwan.database.schema.Schema;

    final class CreateUsersTable extends Migration {
        @Override
        public String name() {
            return "2026_11_01_000000_create_users_table";
        }

        @Override
        public void up(Schema schema) {
            schema.create("users", table -> {
                table.id();
                table.string("name");
                table.string("email").unique();
                table.timestamps();
            });
        }

        @Override
        public void down(Schema schema) {
            schema.drop("users");
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.database.migrations.Migration
    import org.aristonis.diwan.database.schema.Schema

    class CreateUsersTable : Migration() {
        override fun name() = "2026_11_01_000000_create_users_table"

        override fun up(schema: Schema) {
            schema.create("users") { table ->
                table.id()
                table.string("name")
                table.string("email").unique()
                table.timestamps()
            }
        }

        override fun down(schema: Schema) {
            schema.drop("users")
        }
    }
    ```

شغّله بواسطة `Migrator`:

=== "Java"

    ```java
    Migrator migrator = Migrator.of(manager, manager.getDefaultConnection())
            .add(new CreateUsersTable())
            .build();

    migrator.run();        // creates the migrations table, runs what is pending
    migrator.rollback();   // undoes the last batch
    ```

=== "Kotlin"

    ```kotlin
    val migrator = Migrator.of(manager, manager.getDefaultConnection())
        .add(CreateUsersTable())
        .build()

    migrator.run()        // creates the migrations table, runs what is pending
    migrator.rollback()   // undoes the last batch
    ```

يسجّل الـ migrator كل تشغيل في جدول `migrations`، فاستدعاء `run()` مرة ثانية لا يفعل شيئًا. انظر [Migrations](migrations.md).

## شغّل استعلامًا { #run-a-query }

=== "Java"

    ```java
    Object id = db.table("users").insertGetId(Map.of(
            "name", "Ada", "email", "ada@example.com"));

    Rows found = db.table("users")
            .where("email", "like", "%@example.com")
            .orderByDesc("id")
            .limit(10)
            .get();

    long total = db.table("users").count();
    db.table("users").where("id", id).update(Map.of("name", "Ada L."));
    ```

=== "Kotlin"

    ```kotlin
    val id = db.table("users").insertGetId(mapOf(
        "name" to "Ada", "email" to "ada@example.com"))

    val found = db.table("users")
        .where("email", "like", "%@example.com")
        .orderByDesc("id")
        .limit(10)
        .get()

    val total = db.table("users").count()
    db.table("users").where("id", id).update(mapOf("name" to "Ada L."))
    ```

المزيد في [Query builder](query-builder.md).

## عرّف نموذجًا { #define-a-model }

النموذج (model) صنف لكل جدول. لا يحتاج annotations ولا reflection (الانعكاس في Java).

=== "Java"

    ```java
    import org.aristonis.diwan.database.eloquent.Model;
    import org.aristonis.diwan.database.eloquent.ModelQuery;

    public final class User extends Model {
        public static final ModelQuery<User> query = ModelQuery.of(User.class, User::new);

        @Override
        protected List<String> fillable() {
            return List.of("name", "email");
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.database.eloquent.Model
    import org.aristonis.diwan.database.eloquent.ModelQuery

    class User : Model() {
        override fun fillable(): List<String> = listOf("name", "email")

        companion object {
            val query: ModelQuery<User> = ModelQuery.of(User::class.java, ::User)
        }
    }
    ```

اسم الجدول `users`، أي صيغة الجمع بحروف snake-case لاسم الصنف. اربط نقطة الدخول بـ query factory مرة واحدة ثم استعملها:

=== "Java"

    ```java
    ModelQuery<User> users = User.query.on(db);

    User ada = users.create(Map.of("name", "Ada", "email", "ada@example.com"));
    User again = users.findOrFail(ada.getKey());

    again.setAttribute("name", "Ada L.");
    again.save();          // writes name and updated_at only
    ```

=== "Kotlin"

    ```kotlin
    val users = User.query.on(db)

    val ada = users.create(mapOf("name" to "Ada", "email" to "ada@example.com"))
    val again = users.findOrFail(ada.key)

    again.setAttribute("name", "Ada L.")
    again.save()          // writes name and updated_at only
    ```

لا شيء قابل للإسناد الجماعي (mass assignment) حتى تدرجه في `fillable()`. وبالإعدادات الافتراضية ترمي `fill` الاستثناء `MassAssignmentException`. انظر [Models](models.md) و[Relations](relations.md).

## بعد ذلك { #next }

- [الاتصالات والمعاملات](connections.md) للـ pool (مجمّع الاتصالات) والمعاملات والتسجيل.
- [الأخطاء](errors.md) لمعرفة معنى كل فشل.
