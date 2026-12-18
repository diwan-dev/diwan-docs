# Message bag

‏`MessageBag` حقيبة رسائل نصية قابلة للتعديل ومرتّبة، مجمّعة تحت مفاتيح نصية مسطّحة. المفتاح أي نص تختاره، مثل اسم حقل أو اسم قسم أو اسم ملف. يحمل كل مفتاح قائمة رسائل بالترتيب الذي أُضيفت به.

‏يستعمل التحقق حقيبة ليحفظ الأخطاء حسب الحقل، لكن الحقيبة غير مربوطة بالتحقق. يستطيع أي كود يجمع رسائل قصيرة تحت أسماء أن يستعملها، مثل فحص نموذج أو تقرير استيراد أو قائمة تحذيرات من خطوة بناء.

‏`MessageBag` و`MessageProvider` في الحزمة `org.aristonis.diwan.contracts.support`. `MessageBag` يمتد من `Arrayable<String, List<String>>`، فتعيد `toMap()` كل مفتاح مع قائمة رسائله كنسخة غير قابلة للتعديل. صيغ العرض مثل JSON أو HTML ليست من العقد.

## MessageProvider { #messageprovider }

‏`MessageProvider` يعلّم كائنًا يحمل حقيبة ويسلّمها. له دالة واحدة، `getMessageBag()`، ونتيجتها لا تكون `null` أبدًا.

‏تطلب المكتبات رسائل المزوِّد دون أن تعرف كيف يخزّنها. قد تكون الحقيبة المعادة حقيبة المزوِّد الحية نفسها، فتظهر التغييرات التي تتم عبرها في المزوِّد، وقد تكون نسخة. يقول Javadoc المطبّق أيهما.

‏`MessageBag` لا يمتد من `MessageProvider`. الحقيبة تحمل الرسائل والمزوِّد يسلّم حقيبة. النوع الذي هو الاثنان معًا يقول ذلك بنفسه.

## قواعد حقيبة الرسائل { #the-rules-of-a-message-bag }

‏كل مطبّق يتبع هذه القواعد. تفحصها مجموعة اختبار العقد في آخر هذه الصفحة.

1. **المفاتيح نص مسطّح.** المفتاح نص حرفي. النقاط لا معنى لها. المفتاح أو الرسالة أو المجموعة أو الـ map التي قيمتها `null` ترمي `NullPointerException`. المفتاح الفارغ مفتاح كغيره.
2. **لا رسائل فارغة ولا قوائم فارغة.** المفتاح لا يحمل قائمة فارغة أبدًا والرسالة لا تكون فارغة. إضافة `""` ترمي `DiwanContractsMessageEmptyException` برمز `MESSAGE_EMPTY` وتترك الحقيبة دون تغيير. لهذا تتفق `has` و`first` و`count` و`keys` دائمًا.
3. **`add` تتخطى المكرَّر.** `add` تضع الرسالة في آخر قائمة المفتاح، إلا إذا كان النص نفسه موجودًا في تلك القائمة. الاختبار هو `String.equals`، فهو حساس لحالة الأحرف، وهو لكل مفتاح: النص نفسه تحت مفتاح آخر يُخزَّن. `add` تعيد الحقيبة نفسها.
4. **`merge` تضيف مثل `add`.** `merge` تضيف كل رسالة بترتيب الـ map وترتيب القائمة، كما تفعل `add`، فيُتخطى المكرَّر والدمج مرتين لا يغيّر شيئًا. رسالة فارغة في أي موضع ترمي `MESSAGE_EMPTY` قبل إضافة أي شيء. القائمة الفارغة تحت مفتاح لا تنشئ مفتاحًا. التغييرات اللاحقة على المعامل لا تصل الحقيبة أبدًا.
5. **`has` و`first`.** `has(key)` تعيد true إذا حمل المفتاح رسالة. `has(keys)` تعيد true إذا حمل كل مفتاح رسالة، والمجموعة الفارغة تعطي true. `first()` أول رسالة من أول مفتاح، و`first(key)` أول رسالة من ذلك المفتاح. كلتاهما فارغة إذا لم توجد رسالة، ولا تعيدان `""` أبدًا.
6. **`get` تقرأ مفتاحًا واحدًا بدقة.** `get(key)` لا تقرأ المفتاح كنمط أبدًا. تعطي قائمة فارغة إذا لم يحمل المفتاح شيئًا.
7. **المطابقة لا تستعمل إلا `*`.** انظر قسم المطابقة أدناه.
8. **الترتيب هو ترتيب الإدراج.** `keys()` و`all()` و`toMap()` و`matching()` تتبع الترتيب الذي أُضيفت به المفاتيح أول مرة، ثم ترتيب الرسائل داخل المفتاح. `forget` تزيل المفتاح مع رسائله ولا أثر لها إذا كان المفتاح غائبًا. المفتاح المضاف مرة أخرى يذهب إلى الآخر. `count()` عدد الرسائل، لا المفاتيح.
9. **النتائج نسخ.** كل مجموعة معادة غير قابلة للتعديل، بما فيها القوائم داخل `matching` و`toMap`، ولا تتبع التغييرات اللاحقة على الحقيبة.
10. **`toString()` لا تُظهر أي رسالة.** قد تُظهر اسم النوع والأعداد، لا غير. الحقيبة قابلة للتعديل وليست آمنة للخيوط: على المستدعي أن ينسّق الوصول أو يستعمل حقيبة لكل خيط.

‏المفاتيح والرسائل تُخزَّن كما أُعطيت ولا تُنظَّف. قد يحوي المفتاح نص مستخدم أو سطرًا جديدًا، فاهرب (escape) الاثنين قبل تسجيلهما أو عرضهما.

## الإضافة والدمج { #add-and-merge }

‏`add(key, message)` تخزّن رسالة واحدة. `merge(Map)` و`merge(MessageProvider)` تضيفان كثيرًا دفعة واحدة. دمج مزوِّد يقرأ حقيبته مرة واحدة.

=== "Java"

    ```java
    import java.util.Collections;
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void fill(MessageBag bag) {
        bag.add("email", "Required.");
        bag.add("email", "Required.");              // same text under the same key: skipped
        bag.add("name", "Required.");               // same text under another key: stored

        Map<String, List<String>> more =
                Collections.singletonMap("age", Collections.singletonList("Too low."));
        bag.merge(more);
        // bag.count() is now 3
    }

    static void rejectEmpty(MessageBag bag) {
        try {
            bag.add("email", "");
        } catch (org.aristonis.diwan.contracts.support.exception.DiwanContractsMessageEmptyException e) {
            // e.errorCode() is MESSAGE_EMPTY, the context key "key" holds "email"
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag
    import org.aristonis.diwan.contracts.support.exception.DiwanContractsMessageEmptyException

    fun fill(bag: MessageBag) {
        bag.add("email", "Required.")
        bag.add("email", "Required.")              // same text under the same key: skipped
        bag.add("name", "Required.")               // same text under another key: stored

        bag.merge(mapOf("age" to listOf("Too low.")))
        // bag.count() is now 3
    }

    fun rejectEmpty(bag: MessageBag) {
        try {
            bag.add("email", "")
        } catch (e: DiwanContractsMessageEmptyException) {
            // e.errorCode() is MESSAGE_EMPTY, the context key "key" holds "email"
        }
    }
    ```

‏الدمج ذرّي (atomic). إذا كانت أي رسالة في المعامل فارغة، تبقى الحقيبة كما كانت، حتى للرسائل التي سبقت الفارغة.

‏يحمل الخطأ المفتاح في سياقه ولا يحمله في رسالته، فلا يصل نص رسالة إلى سجل بالخطأ. صنّف الخطأ برمزه، لا بصياغته.

## has و first و get { #has-first-and-get }

=== "Java"

    ```java
    import java.util.Arrays;
    import java.util.List;
    import java.util.Optional;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void read(MessageBag bag) {
        boolean one = bag.has("email");                       // one key
        boolean all = bag.has(Arrays.asList("email", "name")); // every key must hold a message
        Optional<String> any = bag.first();                   // first message of the first key
        Optional<String> mail = bag.first("email");           // first message of "email"
        List<String> list = bag.get("email");                 // empty list when absent
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun read(bag: MessageBag) {
        val one = bag.has("email")                            // one key
        val all = bag.has(listOf("email", "name"))            // every key must hold a message
        val any = bag.first()                                 // first message of the first key
        val mail = bag.first("email")                         // first message of "email"
        val list = bag.get("email")                           // empty list when absent
    }
    ```

‏`get("a.*")` تقرأ المفتاح الذي نصه `a.*`. لا تطابق نمطًا أبدًا. استعمل `matching` لذلك.

## المطابقة { #matching }

‏`matching(pattern)` تعيد المفاتيح التي توافق النمط، كلًا مع قائمة رسائله، بترتيب المفاتيح. لا معنى خاصًا إلا لـ `*`. هي تمثّل أي نص، بما فيه النقاط والنص الفارغ. تسري هذه القواعد:

- يجب أن يطابق المفتاح كله، لا جزءًا منه.
- المطابقة حساسة لحالة الأحرف.
- كل حرف غير `*` حرفي. لا يتحول النمط إلى تعبير نمطي (regular expression) أبدًا.
- لا معاملة خاصة لمفتاح يساوي نص النمط. الـ `*` داخل المفتاح نص عادي ويُطابَق كأي نص آخر. لقراءة مفتاح واحد بدقة استعمل `get(key)`.
- عدم وجود مطابقة يعطي map فارغة.
- يُبحث عن كل جزء حرفي في النمط مرة واحدة، من اليسار إلى اليمين، دون رجوع (backtracking). النمط الذي فيه نجوم كثيرة لا يبطّئ المطابقة.

‏خذ حقيبة بهذه المفاتيح:

| المفتاح | الرسائل |
|---|---|
| `items.0.name` | `Required.` |
| `items.1.name` | `Too long.` |
| `items.1.price` | `Too low.` |
| `Items.2.name` | `Required.` |
| `rule(a+b)` | `Odd.` |

| النمط | المفاتيح المعادة | السبب |
|---|---|---|
| `items.*.name` | `items.0.name`, `items.1.name` | `*` تطابق `0` و`1`. المفتاح `items.1.price` لا ينتهي بـ `.name`. |
| `*` | المفاتيح الخمسة كلها | `*` وحدها تطابق كل مفتاح. |
| `items.*` | `items.0.name`, `items.1.name`, `items.1.price` | `*` تطابق النقاط في `0.name` أيضًا. |
| `Items.*` | `Items.2.name` | حالة الأحرف مهمة. |
| `items.1` | لا شيء | يجب أن يطابق المفتاح كله، فالنص الأقصر لا يجد شيئًا. |
| `rule(a+b)` | `rule(a+b)` | `(` و`+` حرفان عاديان هنا. |
| `rule(a+*` | `rule(a+b)` | `(` و`+` حرفان عاديان، و`*` تطابق `b)`. |

‏إذا حملت الحقيبة المفتاحين `a*` و`ab` معًا، يعيد النمط `a*` المفتاحين معًا، لأن `*` تطابق أي نص ولا يُرفَع المفتاح `a*` فوق غيره. استعمل `get("a*")` لقراءة المفتاح `a*` وحده. الأحرف مثل `(` و`+` لا تعمل أبدًا كصيغة تعبير نمطي، فلا حاجة إلى الهروب منها.

=== "Java"

    ```java
    import java.util.List;
    import java.util.Map;
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void find(MessageBag bag) {
        bag.add("items.0.name", "Required.");
        bag.add("items.1.name", "Too long.");
        bag.add("items.1.price", "Too low.");

        Map<String, List<String>> names = bag.matching("items.*.name");
        // keys: items.0.name, items.1.name

        Map<String, List<String>> everything = bag.matching("*");
        // keys: all three
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun find(bag: MessageBag) {
        bag.add("items.0.name", "Required.")
        bag.add("items.1.name", "Too long.")
        bag.add("items.1.price", "Too low.")

        val names = bag.matching("items.*.name")
        // keys: items.0.name, items.1.name

        val everything = bag.matching("*")
        // keys: all three
    }
    ```

## الترتيب { #order }

‏تعود المفاتيح بالترتيب الذي أُضيفت به أول مرة. وتعود الرسائل داخل المفتاح بالترتيب الذي أُضيفت به. `keys()` و`all()` و`toMap()` و`matching()` كلها تتبع هذا الترتيب.

‏`forget(key)` تزيل المفتاح ورسائله. إذا أضفت المفتاح مرة أخرى يذهب إلى الآخر.

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void reorder(MessageBag bag) {
        bag.add("a", "one");
        bag.add("b", "two");
        bag.forget("a");
        bag.add("a", "three");
        // bag.keys() is [b, a]
        // bag.all() is [two, three]
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun reorder(bag: MessageBag) {
        bag.add("a", "one")
        bag.add("b", "two")
        bag.forget("a")
        bag.add("a", "three")
        // bag.keys() is [b, a]
        // bag.all() is [two, three]
    }
    ```

## forget و count و isEmpty { #forget-count-and-isempty }

‏`forget(key)` تعيد الحقيبة نفسها ولا تفعل شيئًا إذا كان المفتاح غائبًا. `count()` عدد الرسائل في كل المفاتيح، لا عدد المفاتيح. `isEmpty()` هي `count() == 0` و`isNotEmpty()` عكسها.

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.support.MessageBag;

    static void size(MessageBag bag) {
        bag.add("a", "one");
        bag.add("a", "two");
        bag.add("b", "three");
        // bag.count() is 3, bag.keys().size() is 2
        bag.forget("a").forget("missing");
        // bag.count() is 1, bag.isNotEmpty() is true
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.support.MessageBag

    fun size(bag: MessageBag) {
        bag.add("a", "one")
        bag.add("a", "two")
        bag.add("b", "three")
        // bag.count() is 3, bag.keys().size is 2
        bag.forget("a").forget("missing")
        // bag.count() is 1, bag.isNotEmpty() is true
    }
    ```

## اختبر حقيبتك { #test-your-own-bag }

‏إذا كتبت `MessageBag` خاصة بك، تفحصها مجموعة اختبار العقد `MessageBagContract` مقابل كل قاعدة أعلاه. هي Java عادية. القاعدة المكسورة `AssertionError`، فيستطيع أي إطار اختبار تشغيلها، ولا تضيف أي اعتماد. هي تركيب (composition) لا صنف أساس، لأن إطار الاختبار يجد الاختبارات بالتعليق التوضيحي (annotation)، وصنف الأساس دون تعليقات لا يشغّل شيئًا.

‏تُنشر المجموعة كملف مستقل هو `org.aristonis:diwan-contracts-testing`، بإصدار jar العقود نفسه. أضفها في نطاق الاختبار. لا يحملها jar وقت التشغيل أبدًا.

=== "Gradle (Kotlin)"

    ```kotlin
    testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
    ```

=== "Gradle (Groovy)"

    ```groovy
    testImplementation 'org.aristonis:diwan-contracts-testing:0.4.0'
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts-testing</artifactId>
      <version>0.4.0</version>
      <scope>test</scope>
    </dependency>
    ```

‏أعطِ المجموعة مصنعًا يعيد حقيبة جديدة فارغة في كل استدعاء، مثل `MyBag::new`. يجب ألا يعيد نسخة مشتركة، لأن كل فحص يكتب في حقيبته الخاصة.

‏`verifyAll()` تشغّل كل فحص وتبلّغ بكل القواعد المكسورة معًا. `checks()` تعيد `ContractCheck` واحدًا لكل قاعدة، فيه `name()` و`run()`، فيستطيع إطار الاختبار أن يبلّغ عن كل قاعدة على حدة.

‏JUnit، دالة اختبار واحدة، أو اختبار ديناميكي لكل فحص:

=== "Java"

    ```java
    import java.util.stream.Stream;
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract;
    import org.junit.jupiter.api.DynamicTest;
    import org.junit.jupiter.api.Test;
    import org.junit.jupiter.api.TestFactory;

    class MyBagContractTest {

        @Test
        void followsTheBagContract() {
            new MessageBagContract(MyBag::new).verifyAll();
        }

        @TestFactory
        Stream<DynamicTest> checks() {
            return new MessageBagContract(MyBag::new).checks().stream()
                    .map(check -> DynamicTest.dynamicTest(check.name(), check::run));
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract
    import org.junit.jupiter.api.DynamicTest
    import org.junit.jupiter.api.Test
    import org.junit.jupiter.api.TestFactory

    class MyBagContractTest {

        @Test
        fun followsTheBagContract() {
            MessageBagContract { MyBag() }.verifyAll()
        }

        @TestFactory
        fun checks(): List<DynamicTest> =
            MessageBagContract { MyBag() }.checks()
                .map { check -> DynamicTest.dynamicTest(check.name()) { check.run() } }
    }
    ```

‏TestNG، دالة اختبار واحدة، أو `@Factory` يصنع اختبارًا لكل فحص:

=== "Java"

    ```java
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract;
    import org.testng.annotations.Test;

    public class MyBagContractTest {

        @Test
        public void followsTheBagContract() {
            new MessageBagContract(MyBag::new).verifyAll();
        }
    }
    ```

=== "Kotlin"

    ```kotlin
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract
    import org.testng.annotations.Test

    class MyBagContractTest {

        @Test
        fun followsTheBagContract() {
            MessageBagContract { MyBag() }.verifyAll()
        }
    }
    ```

‏Kotest، اختبار لكل فحص:

=== "Java"

    ```java
    // Kotest is a Kotlin framework. In a Java project use JUnit or TestNG above.
    ```

=== "Kotlin"

    ```kotlin
    import io.kotest.core.spec.style.FunSpec
    import org.aristonis.diwan.contracts.testing.support.MessageBagContract

    class MyBagContractTest : FunSpec({
        MessageBagContract { MyBag() }.checks().forEach { check ->
            test(check.name()) { check.run() }
        }
    })
    ```

### الفحوص { #the-checks }

‏في المجموعة 47 فحصًا. لكل اسم الشكل `bag.<group>.<rule>`. المجموعات:

| المجموعة | ما تفحصه |
|---|---|
| `bag.add.*` | تخزين رسالة، المكرَّر، حالة الأحرف، الرسائل الفارغة، معاملات `null` |
| `bag.merge.*` | دمج map أو مزوِّد، المكرَّر، الفشل الذرّي، النسخ |
| `bag.has.*`, `bag.first.*`, `bag.get.*`, `bag.read.*` | القراءة، العدّ، النسيان، ترتيب المفاتيح |
| `bag.matching.*` | المطابقة بـ `*`، حالة الأحرف، لا تعبيرات نمطية، لا رتبة لمفتاح مطابق تمامًا |
| `bag.copy.*` | كل مجموعة معادة نسخة غير قابلة للتعديل |
| `bag.safety.*`, `bag.null.*` | `toString()` لا تُظهر رسالة، معاملات القراءة `null` |

‏اسم الفحص لا يتغيّر ولا يختفي بعد شحنه، فتستطيع ترشيح فحص أو تجاهله باسمه. حين تكبر القواعد تُضاف فحوص مطابقة في الإصدار نفسه، وتسمّيها ملاحظات الإصدار. لذلك قد يُفشل إصدار جديد من المجموعة مطبّقًا نجح مع القديم.
