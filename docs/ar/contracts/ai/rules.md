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

## لا تفعل أبدًا { #never }

| القاعدة | السبب | اقرأ |
|---|---|---|
| لا تعدّل map حصلت عليها من `toMap()`. | قد تكون عرضًا للقراءة فقط لحالة الكائن، أو الـ map الخاصة بالكائن نفسه. | [Arrayable](../arrayable.md) |
| لا تُعِد `null` من `toMap()`. | العقد ينص على أن النتيجة لا تكون `null` أبدًا. | [Arrayable](../arrayable.md) |
| لا تطبّق `Arrayable` على نوع على شكل list. | الـ `java.util.List` بيانات قائمة بسيطة أصلًا. | [Arrayable](../arrayable.md) |
| لا تستدعِ `toArray()` أو `toList()` على `Arrayable` ولا تتوقعهما. | العقد فيه `toMap()` فقط. كلمة "Array" في الاسم تعني بيانات بسيطة، لا مصفوفة Java. | [Arrayable](../arrayable.md) |

انظر أيضًا [البدء](../getting-started.md) لاسم الوحدة (module) والمتطلبات.
