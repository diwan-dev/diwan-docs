# القواعد

هذه قواعد `ai/AGENTS.md`، لكل قاعدة سببها والصفحة التي تشرحها.

## افعل دائمًا { #always }

| القاعدة | السبب | اقرأ |
|---|---|---|
| أعِد map غير `null` من `toMap()`. | لا يفحص المستدعون `null`. الكائن الذي لا بيانات فيه يعيد map فارغة. | [Arrayable](../arrayable.md) |
| أبقِ كل مفتاح غير `null`. القيم قد تكون `null`. | الـ map التي فيها مفتاح `null` تكسر الكود الذي يرتّب المفاتيح أو يحوّلها. أما القيمة فقد تغيب. | [Arrayable](../arrayable.md) |
| وثّق هل الـ map المعادة نسخة جديدة أم عرض للقراءة فقط (read-only view). | يحتاج المستدعي أن يعرف هل تتغير الـ map حين يتغير الكائن. | [Arrayable](../arrayable.md) |
| أعِد قيمة `Arrayable` المتداخلة كما هي. | تحويلها عمل المستدعي، فهو يقرر إلى أي عمق يصل. | [Arrayable](../arrayable.md) |
| استعمل `LinkedHashMap` حين قد تكون قيمة `null`. | `Map.of` و`Map.copyOf` ترفضان القيم `null`. | [Arrayable](../arrayable.md) |
| التقط `DiwanException` لخطأ Diwan، لا `RuntimeException`. | `DiwanException` أساس كل أخطاء Diwan، فيعالجها التقاط واحد دون إخفاء إخفاقات أخرى. | [Errors](../errors.md) |
| استدعِ `ConfigKeys.requireKey` أو `ConfigKeys.requirePrefix` أولًا داخل `get` و`keys` في `ConfigSource`. | فيصير المفتاح الخاطئ خطأً واحدًا في كل مكان. | [Config](../config.md) |
| اقرأ الإعدادات عبر الدوال المسماة. من Kotlin استدعِ `getInt`، لا `get(key, Int::class.java)`. | الدوال المسماة تعطي قراءة مطبوعة واحدة بشكل خطأ واحد. | [Config](../config.md) |
| تجاوز `getStringList` في مصدر قابل للتغيّر. | فيقرأ استدعاء واحد لقطة واحدة. | [Config](../config.md) |
| صنّف إخفاق الإعدادات بـ `errorCode()` و`kind()`، لا برسالته. | الرمز والنوع ثابتان، أما نص الرسالة فقد يتغير. | [Config](../config.md) |
| اقرأ العدد العشري الدقيق (المال، النسب) بـ `getString` وحوّله بنفسك. | `getDouble` تقريبية. | [Config](../config.md) |
| عامل `null` المخزَّنة كقيمة فارغة، مثل المفتاح الغائب. | للمصدر طريقة واحدة ليقول إن القيمة غائبة. | [Config](../config.md) |
| شغّل `ConfigSourceContract.verifyAll()` على كل `ConfigSource` تكتبه، و`ConfigRepositoryContract.verifyAll()` على كل `ConfigRepository`. خذهما من `org.aristonis:diwan-contracts-testing`. | عدة الاختبار تفحص السلوك الذي يجب أن تشترك فيه كل المصادر والمستودعات. | [Config](../config.md) |

## لا تفعل أبدًا { #never }

| القاعدة | السبب | اقرأ |
|---|---|---|
| لا تعدّل map حصلت عليها من `toMap()`. | قد تكون عرضًا للقراءة فقط لحالة الكائن، أو الـ map الخاصة بالكائن نفسه. | [Arrayable](../arrayable.md) |
| لا تُعِد `null` من `toMap()`. | العقد ينص على أن النتيجة لا تكون `null` أبدًا. | [Arrayable](../arrayable.md) |
| لا تطبّق `Arrayable` على نوع على شكل list. | الـ `java.util.List` بيانات قائمة بسيطة أصلًا. | [Arrayable](../arrayable.md) |
| لا تستدعِ `toArray()` أو `toList()` على `Arrayable` ولا تتوقعهما. | العقد فيه `toMap()` فقط. كلمة "Array" في الاسم تعني بيانات بسيطة، لا مصفوفة Java. | [Arrayable](../arrayable.md) |
| لا تضع قيم صفوف أو بيانات مستخدم في سياق الخطأ. | يقرأ السياقَ السجلاتُ والمستدعون، فلا يجوز أن يحوي بيانات شخصية. | [Errors](../errors.md) |
| لا تضع قيمة إعداد في رسالة الخطأ أو سياقه أو سببه. | قد تكون قيمة الإعداد سرًّا. | [Config](../config.md) |
| لا تقسّم قيمة قائمة على الفواصل. | كل ابن مفهرس عنصر واحد، فـ `a,b` عنصر واحد. | [Config](../config.md) |
| لا تعتمد على بقاء شكل مرفوض اليوم مرفوضًا. | الأشكال المقبولة في القراءة المطبوعة قد تتسع ولا تضيق. | [Config](../config.md) |
| لا تغيّر رمز خطأ منشورًا ولا تعد استعماله. | يعتمد المستدعون على ثبات الرمز. أضف رمزًا جديدًا بدلًا منه. | [Errors](../errors.md) |
| لا تُعِد `originalMessage()` ولا تسجّلها. | قد تحوي قيم صفوف أو بيانات شخصية. استعملها للتنقيح المحلي فقط. | [Errors](../errors.md) |

انظر أيضًا [البدء](../getting-started.md) لاسم الوحدة (module) والمتطلبات.
