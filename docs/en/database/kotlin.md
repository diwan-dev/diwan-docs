# Kotlin coroutines and Flow

Diwan is plain Java and has no Kotlin dependency. This page shows small helpers you copy into your own app to run Diwan calls from coroutines and to turn table changes into a `Flow`. They use `kotlinx.coroutines`; the snippets below need these imports:

```kotlin
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.*
import org.aristonis.diwan.database.Connection
import org.aristonis.diwan.database.Rows
```

## Off the main thread

Diwan does not move work off the calling thread. Two helpers do it with `Dispatchers.IO`:

```kotlin
suspend fun <T> Connection.io(block: (Connection) -> T): T =
    withContext(Dispatchers.IO) { block(this@io) }

suspend fun <T> Connection.transactionIO(block: (Connection) -> T): T =
    withContext(Dispatchers.IO) { transaction { tx -> block(tx) } }
```

The lambdas are plain, not `suspend`. A transaction belongs to the thread that opened it, so nothing inside it may suspend: after a suspension the coroutine can resume on another thread, outside the transaction. Because the lambda type is not `suspend`, the compiler refuses a direct suspension call there. Do not use `runBlocking` inside either.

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

See [Threads](connections.md#threads) for the rules a transaction follows.

## Map a cursor

`map` on a `QueryCursor` returns a cursor, not a list, so it cannot be read after the block that closes it. Collect inside the `use` block:

```kotlin
val names = SQLiteQuery.of(db).table("users").cursor().use { cursor ->
    cursor.map { it.getString("name") }.toList()
}
```

## Watch tables with a Flow

`tableChanges` emits once for the first load and again after each change to the watched tables. `observe` runs your query on each emission.

```kotlin
fun Connection.tableChanges(tables: Collection<String>): Flow<Unit> = callbackFlow {
    val registration = events().onTablesChanged(tables) { trySend(Unit) }   // only signal here
    trySend(Unit)                                                          // first load
    awaitClose { registration.remove() }
}.conflate()

fun <T> Connection.observe(tables: Collection<String>, query: () -> T): Flow<T> =
    tableChanges(tables).map { query() }.flowOn(Dispatchers.IO)
```

- The helper registers first and then sends the first signal, so a commit between the first load and the registration cannot be missed.
- The listener runs on the committing thread, inside the write call. It only signals and never queries.
- `conflate()` merges signals: ten commits while a query runs give one more run, not ten. A slow collector can still queue results; add `.conflate()` after `flowOn` to keep only the latest.
- If the query throws, the Flow ends with that exception. Handle it with `catch`, as below.
- `flowOn(Dispatchers.IO)` runs the query off the main thread.
- When the collector stops, `awaitClose` removes the registration.

```kotlin
db.observe(listOf("bookings")) { SQLiteQuery.of(db).table("bookings").get() }
    .catch { e -> showError(e) }
    .collect { rows -> show(rows) }
```

The Flow re-runs only for changes Diwan reports; see [Table changes](connections.md#table-changes). It does not see:

- raw SQL you run yourself;
- changes the database makes on its own, such as triggers or foreign-key actions;
- a rolled-back transaction, which reports nothing.

In a transaction your code opened on the driver, the signal comes right after the statement, not after the commit.

## Watch one row

To react to one row, use the model after-commit listeners from [Events and observers](models.md#events-and-observers). Register them once at start-up and fan the keys out through a `SharedFlow`. A model class's listeners are removed only all together with `forget()`, so a listener added and removed per screen would either leak or wipe the others.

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

A screen filters by its own key:

```kotlin
BookingChanges.keys
    .filter { it == bookingId }
    .collect { reload() }
```

`tryEmit` never suspends, so the listener stays quick. When a collector falls more than 64 keys behind, the oldest keys are dropped. The flow has no replay, so a change made while a screen is not collecting is lost: reload when the screen starts, and treat a dropped key as "something changed". The key has the type the model stores, for example `Long`; compare it with a value of the same type.

## On Android

- Collect in a lifecycle-aware scope, for example `repeatOnLifecycle(Lifecycle.State.STARTED)`, so the registration is removed when the screen is not visible.
- Never run a query on the main thread. The helpers above already move the work to `Dispatchers.IO`.
- Android refuses a commit from any thread other than the one that began the transaction; see [Threading](android.md#threading).
