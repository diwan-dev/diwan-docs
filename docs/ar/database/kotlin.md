# Kotlin coroutines وFlow { #kotlin-coroutines-and-flow }

Diwan مكتبة Java عادية بلا اعتماد على Kotlin. تعرض هذه الصفحة مساعدات صغيرة تنسخها إلى تطبيقك لتشغيل استدعاءات Diwan من coroutines ولتحويل تغييرات الجداول إلى `Flow`. تعتمد على `kotlinx.coroutines`، وتحتاج المقتطفات أدناه إلى هذه الاستيرادات:

```kotlin
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.*
import org.aristonis.diwan.database.Connection
import org.aristonis.diwan.database.Rows
```

## خارج الـ main thread { #off-the-main-thread }

لا تنقل Diwan العمل خارج الـ thread المستدعي. مساعدان ينقلانه بـ `Dispatchers.IO`:

```kotlin
suspend fun <T> Connection.io(block: (Connection) -> T): T =
    withContext(Dispatchers.IO) { block(this@io) }

suspend fun <T> Connection.transactionIO(block: (Connection) -> T): T =
    withContext(Dispatchers.IO) { transaction { tx -> block(tx) } }
```

الـ lambdas هنا عادية وليست `suspend`. فالـ transaction (معاملة) تخص الـ thread الذي فتحها، فلا يجوز أن يتوقف شيء داخلها: بعد التوقف قد تستأنف الـ coroutine على thread آخر خارج الـ transaction. ولأن نوع الـ lambda ليس `suspend`، يرفض المترجم أي استدعاء توقف مباشر هناك. ولا تستخدم `runBlocking` داخلها أيضًا.

```kotlin
class BookingViewModel(private val db: Connection) : ViewModel() {
    fun cancel(id: Long) = viewModelScope.launch {
        db.transactionIO { tx ->
            tx.update("update bookings set status = ? where id = ?", "cancelled", id)
            tx.update("update seats set free = free + 1 where booking_id = ?", id)
        }
    }

    suspend fun load(): Rows = db.io { SQLiteQuery.of(it).table("bookings").get() }
}
```

انظر [الخيوط](connections.md#threads) لقواعد الـ transaction.

## تحويل عناصر الـ cursor { #map-a-cursor }

تعيد `map` على `QueryCursor` كائن cursor لا قائمة، فلا يمكن قراءته بعد الكتلة التي تغلقه. اجمع العناصر داخل كتلة `use`:

```kotlin
val names = SQLiteQuery.of(db).table("users").cursor().use { cursor ->
    cursor.map { it.getString("name") }.toList()
}
```

## مراقبة الجداول بـ Flow { #watch-tables-with-a-flow }

يُصدر `tableChanges` إشارة عند التحميل الأول، ثم إشارة بعد كل تغيير في الجداول المراقَبة. ويشغّل `observe` استعلامك عند كل إشارة.

```kotlin
fun Connection.tableChanges(tables: Collection<String>): Flow<Unit> = callbackFlow {
    val registration = events().onTablesChanged(tables) { trySend(Unit) }   // only signal here
    trySend(Unit)                                                          // first load
    awaitClose { registration.remove() }
}.conflate()

fun <T> Connection.observe(tables: Collection<String>, query: () -> T): Flow<T> =
    tableChanges(tables).map { query() }.flowOn(Dispatchers.IO)
```

- يسجّل المساعد المستمع أولًا ثم يرسل الإشارة الأولى، فلا يضيع commit (تثبيت) يقع بين التحميل الأول والتسجيل.
- يعمل المستمع على الـ thread الذي يُجري الـ commit، داخل استدعاء الكتابة. هو يُشير فقط ولا يستعلم أبدًا.
- يدمج `conflate()` الإشارات: عشرة commits أثناء تشغيل استعلام تعطي تشغيلًا إضافيًا واحدًا لا عشرة. وقد يُكدّس collector بطيء النتائج؛ أضف `.conflate()` بعد `flowOn` لتبقى آخر نتيجة فقط.
- إذا رمى الاستعلام استثناءً انتهى الـ Flow به. عالجه بـ `catch` كما في المثال أدناه.
- يشغّل `flowOn(Dispatchers.IO)` الاستعلام خارج الـ main thread.
- عند توقف الـ collector يزيل `awaitClose` التسجيل.

```kotlin
db.observe(listOf("bookings")) { SQLiteQuery.of(db).table("bookings").get() }
    .catch { e -> showError(e) }
    .collect { rows -> show(rows) }
```

لا يعيد الـ Flow التشغيل إلا للتغييرات التي تبلّغ عنها Diwan؛ انظر [تغييرات الجداول](connections.md#table-changes). ولا يرى:

- SQL الخام الذي تشغّله بنفسك؛
- تغييرات تجريها قاعدة البيانات بنفسها، مثل الـ triggers أو إجراءات المفاتيح الأجنبية؛
- transaction جرى لها rollback (تراجع)، فلا تبلّغ بشيء.

وفي transaction فتحها كودك على الـ driver تأتي الإشارة بعد العبارة مباشرة، لا بعد الـ commit.

## مراقبة صف واحد { #watch-one-row }

للاستجابة لصف واحد، استعمل مستمعات after-commit الخاصة بالنموذج من [الأحداث والـ observers](models.md#events-and-observers). سجّلها مرة واحدة عند بدء التطبيق ووزّع المفاتيح عبر `SharedFlow`. مستمعات صنف النموذج لا تُزال إلا كلها معًا بـ `forget()`، فالمستمع الذي يُضاف ويُزال لكل شاشة إما يتسرب وإما يمسح مستمعات غيره.

```kotlin
object BookingChanges {
    private val changes = MutableSharedFlow<Any>(
        extraBufferCapacity = 64,
        onBufferOverflow = BufferOverflow.DROP_OLDEST,
    )
    val keys: SharedFlow<Any> = changes

    fun install() {                                     // once, at start-up
        Booking.query.events().afterCommit()
            .saved { model -> model.key?.let { changes.tryEmit(it) } }
            .deleted { model -> model.key?.let { changes.tryEmit(it) } }
    }
}
```

وتصفّي الشاشة بمفتاحها هي:

```kotlin
BookingChanges.keys
    .filter { it == bookingId }
    .collect { reload() }
```

لا يتوقف `tryEmit` أبدًا، فيبقى المستمع سريعًا. وإذا تأخر collector أكثر من 64 مفتاحًا أُسقطت أقدم المفاتيح. لا يعيد الـ flow القيم السابقة (لا replay)، فالتغيير الذي يحدث والشاشة لا تجمع يضيع: أعد التحميل عند بدء الشاشة، وعامل المفتاح المُسقط على أنه "تغيّر شيء ما". نوع المفتاح هو النوع الذي يخزنه الـ model، مثل `Long`؛ قارنه بقيمة من النوع نفسه.

## على Android { #on-android }

- اجمع داخل scope يراعي دورة الحياة، مثل `repeatOnLifecycle(Lifecycle.State.STARTED)`، لكي يُزال التسجيل حين لا تكون الشاشة ظاهرة.
- لا تشغّل استعلامًا على الـ main thread أبدًا. المساعدات أعلاه تنقل العمل إلى `Dispatchers.IO` أصلًا.
- يرفض Android الـ commit من أي thread غير الذي بدأ الـ transaction؛ انظر [الـ threads](android.md#threading).
