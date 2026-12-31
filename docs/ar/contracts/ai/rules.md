# القواعد

هذه قواعد `ai/AGENTS.md`، لكل قاعدة سببها والصفحة التي تشرحها.

## افعل دائمًا { #always }

| القاعدة | السبب | اقرأ |
|---|---|---|
| أنهِ العملية من كود المدخل، لا من النواة (kernel) أبدًا. | تعيد النواة حالة، ويخرج بها كود المدخل بعد `terminate`. | [Console](../console.md) |
| أعِد map غير `null` من `toMap()`. | لا يفحص المستدعون `null`. الكائن الذي لا بيانات فيه يعيد map فارغة. | [Arrayable](../arrayable.md) |
| أبقِ كل مفتاح غير `null`. القيم قد تكون `null`. | الـ map التي فيها مفتاح `null` تكسر الكود الذي يرتّب المفاتيح أو يحوّلها. أما القيمة فقد تغيب. | [Arrayable](../arrayable.md) |
| وثّق هل الـ map المعادة نسخة جديدة أم عرض للقراءة فقط (read-only view). | يحتاج المستدعي أن يعرف هل تتغير الـ map حين يتغير الكائن. | [Arrayable](../arrayable.md) |
| أعِد قيمة `Arrayable` المتداخلة كما هي. | تحويلها عمل المستدعي، فهو يقرر إلى أي عمق يصل. | [Arrayable](../arrayable.md) |
| استعمل `LinkedHashMap` حين قد تكون قيمة `null`. | `Map.of` و`Map.copyOf` ترفضان القيم `null`. | [Arrayable](../arrayable.md) |
| التقط `DiwanException` لخطأ Diwan، لا `RuntimeException`. | `DiwanException` أساس كل أخطاء Diwan، فيعالجها التقاط واحد دون إخفاء إخفاقات أخرى. | [Errors](../errors.md) |
| استدعِ `ConfigKeys.requireKey` أو `ConfigKeys.requirePrefix` أولًا داخل `get` و`keys` و`snapshot` في `ConfigSource`، على المفتاح أو البادئة الكاملة من `ConfigKeys.join` أو `joinPrefix`. | فيصير المفتاح الخاطئ خطأً واحدًا في كل مكان، ويذكر الخطأ المفتاح الكامل. | [Config](../config.md) |
| خذ `snapshot(prefix)` حيث تُستعمل قيمها. | القيم مثبتة عند الاستدعاء، فلا يظهر فيها تغيير لاحق. | [Config](../config.md) |
| أعطِ اللقطة المسار الكامل لفرعها في `prefix()`، ومصدرًا فارغًا لبادئة مفقودة أو لها قيمة فقط أو قيمتها `null` مخزنة. | فتعطي كل المصادر بادئة واحدة وشكلًا فارغًا واحدًا. | [Config](../config.md) |
| اقرأ الإعدادات عبر الدوال المسماة. من Kotlin استدعِ `getInt`، لا `get(key, Int::class.java)`. | الدوال المسماة تعطي قراءة مطبوعة واحدة بشكل خطأ واحد. | [Config](../config.md) |
| تجاوز `getStringList` في مصدر قابل للتغيّر. | فيقرأ استدعاء واحد لقطة واحدة. | [Config](../config.md) |
| أبقِ دالة `values()` لكل enum تقرؤه بـ `getEnum` حين يقلّص R8 التطبيق. | دونها تفشل `getEnum` برمز `CONFIG_ENUM_UNAVAILABLE`. | [Config](../config.md) |
| صنّف إخفاق الإعدادات بـ `errorCode()` و`kind()`، لا برسالته. | الرمز والنوع ثابتان، أما نص الرسالة فقد يتغير. | [Config](../config.md) |
| اقرأ العدد العشري الدقيق (المال، النسب) بـ `getString` وحوّله بنفسك. | `getDouble` تقريبية. | [Config](../config.md) |
| عامل `null` المخزَّنة كقيمة فارغة، مثل المفتاح الغائب. | للمصدر طريقة واحدة ليقول إن القيمة غائبة. | [Config](../config.md) |
| شغّل `ConfigSourceContract.verifyAll()` على كل `ConfigSource` تكتبه، و`ConfigRepositoryContract.verifyAll()` على كل `ConfigRepository`، و`ConfigFileContract.verifyAll()` على كل `ConfigFile`. خذها من `org.aristonis:diwan-contracts-testing`. | عدة الاختبار تفحص السلوك الذي يجب أن تشترك فيه كل المصادر والمستودعات وملفات الإعدادات. | [Config](../config.md) |
| شغّل `MessageBagContract.verifyAll()` على كل `MessageBag` تكتبه. أسماء فحوصها `bag.*`. | عدة الاختبار تفحص السلوك الذي يجب أن تشترك فيه كل حقيبة. | [حقيبة الرسائل (Message bag)](../message-bag.md) |
| ابنِ كل تطبيق لـ `ValidationErrors` غير قابل للتعديل. | يتشارك المستدعون النتيجة ويجب ألا يروها تتغير. | [التحقق (Validation)](../validation.md) |
| شغّل `UncompromisedVerifierContract.verifyAll()` على كل `UncompromisedVerifier` تكتبه. أسماء فحوصها `verifier.*`. | عدة الاختبار تفحص السلوك الذي يجب أن تشترك فيه كل أداة تحقق، دون شبكة. | [التحقق (Validation)](../validation.md) |
| شغّل `ValidatorContract.verifyAll()` على كل `Factory` تكتبه. أسماء فحوصها `validator.*`. | عدة الاختبار تفحص السلوك الذي يجب أن تشترك فيه كل `Factory`. | [التحقق (Validation)](../validation.md) |
| شغّل `KernelContract.verifyAll()` على كل `ConsoleKernel` تكتبه. تُسمّى فحوصها `kernel.*`. | تفحص مجموعة الاختبار السلوك الذي يجب أن تشترك فيه كل نواة (kernel). | [Console](../console.md#test-your-own-kernel) |
| أعطِ `ruleName()` النص نفسه في كل مرة، مطابقًا لـ `[a-z][a-z0-9_]*`. | تبحث `FieldErrors.rule(name)` عن الخطأ بهذا الاسم، والنص مثل `<field>.<ruleName>` يُقسَّم عند آخر نقطة، فنقطة أو نقطتان رأسيتان في الاسم تكسران البحث. | [التحقق (Validation)](../validation.md) |
| امنح `TypeRule` دالة `cast` واحدة تستدعي `fail` للفشل وتعيد `null` دون `fail` لقيمة فارغة صحيحة؛ واحدة لكل قائمة قواعد. | يجري المدقّق التحويل قبل القواعد الأخرى غير الضمنية ويمرّر إليها القيمة المحوَّلة، فاثنان في قائمة غامضان ويُرفضان بـ `VALIDATION_TYPE_RULE_DUPLICATE`. | [التحقق (Validation)](../validation.md) |
| لا تحفظ أي حالة في `FieldAwareRule`: اقرأ الحقول الأخرى من `FieldValues` الخاص بالاستدعاء. | العرض وسيط في الاستدعاء، فيمكن لكائن قاعدة واحد أن يخدم عدة مدقّقين وخيوط. | [التحقق (Validation)](../validation.md#rules-that-read-other-fields) |
| مرّر `implicit()` و`allowsNull()` و`stopsOnFailure()` و`validateMissing` في القاعدة التي تلف قاعدة أخرى. | يستدعي المدقّق القاعدة التي تُعطى له، فالغلاف الذي يُسقط أحدها يُفقده؛ ودون `validateMissing` يصل الحقل الغائب إلى القاعدة الملفوفة على أنه `null`. | [التحقق (Validation)](../validation.md#handle-a-throwing-rule) |
| اقرأ حقول الإدخال الأخرى عبر `FieldAwareRule`: `get` لقيم الإدخال و`getCast` للقيم المحوَّلة. والغلاف حولها يطبّقها أيضًا ويمرّر العرض. | `get` لا يحوّل أبدًا، و`getCast` و`hasCast` قد يحوّلان ويرميان، و`has` يميّز `null` الموجود من الحقل الغائب. | [التحقق (Validation)](../validation.md#rules-that-read-other-fields) |
| رمِّز مسارات الحقول ومفاتيح الحقيبة قبل أن تسجّلها. | لا تُنقّى، وقد تحوي نصًّا من المستخدم. | [التحقق (Validation)](../validation.md) |
| أغلِق على الفشل في `UncompromisedVerifier`: ارمِ `new DiwanContractsValidationVerifierUnavailableException()` حين لا تصلك إجابة. | إعادة `true` تقبل قيمة لم تُفحص قط. | [التحقق (Validation)](../validation.md) |

## لا تفعل أبدًا { #never }

| القاعدة | السبب | اقرأ |
|---|---|---|
| لا تعدّل map حصلت عليها من `toMap()`. | قد تكون عرضًا للقراءة فقط لحالة الكائن، أو الـ map الخاصة بالكائن نفسه. | [Arrayable](../arrayable.md) |
| لا تُعِد `null` من `toMap()`. | العقد ينص على أن النتيجة لا تكون `null` أبدًا. | [Arrayable](../arrayable.md) |
| لا تطبّق `Arrayable` على نوع على شكل list. | الـ `java.util.List` بيانات قائمة بسيطة أصلًا. | [Arrayable](../arrayable.md) |
| لا تستدعِ `toArray()` أو `toList()` على `Arrayable` ولا تتوقعهما. | العقد فيه `toMap()` فقط. كلمة "Array" في الاسم تعني بيانات بسيطة، لا مصفوفة Java. | [Arrayable](../arrayable.md) |
| لا تضع قيم صفوف أو بيانات مستخدم في سياق الخطأ. | يقرأ السياقَ السجلاتُ والمستدعون، فلا يجوز أن يحوي بيانات شخصية. | [Errors](../errors.md) |
| لا تضع قيمة إعداد في رسالة الخطأ أو سياقه أو سببه. | قد تكون قيمة الإعداد سرًّا. | [Config](../config.md) |
| لا تضع قيمة افتراضية ثانية لإعداد في كود الحزمة المستهلِكة. | القيمة الافتراضية في `ConfigFile` وحده. | [Config](../config.md) |
| لا تستدعِ `env.require()` في `ConfigFile`. | `ConfigFile` الصحيح لا يرمي مع env فارغ؛ والمفتاح المطلوب يفشل في `from()` في الحزمة المستهلِكة. | [Config](../config.md) |
| لا تقرأ `env` مباشرة في الحزمة المستهلِكة بعد أن تستعمل نسخة `ConfigFile`. | النسخة المفحوصة هي العرض الوحيد لإعدادات الحزمة. | [Config](../config.md) |
| لا تقسّم قيمة قائمة على الفواصل. | كل ابن مفهرس عنصر واحد، فـ `a,b` عنصر واحد. | [Config](../config.md) |
| لا تعتمد على بقاء شكل مرفوض اليوم مرفوضًا. | الأشكال المقبولة في القراءة المطبوعة قد تتسع ولا تضيق. | [Config](../config.md) |
| لا تغيّر رمز خطأ منشورًا ولا تزله إلا عن قصد، بوصفه تغييرًا `BREAKING`. ولا تعد استعمال رمز أُزيل. | يعتمد المستدعون على ثبات الرمز. أضف رمزًا جديدًا بدلًا منه. | [Errors](../errors.md) |
| لا تُعِد `originalMessage()` ولا تسجّلها. | قد تحوي قيم صفوف أو بيانات شخصية. استعملها للتنقيح المحلي فقط. | [Errors](../errors.md) |
| لا تضع قيمة الإدخال في رسالة فشل القاعدة. | تُستعمل الرسالة كما هي وتصل إلى السجلات والشاشات. | [التحقق (Validation)](../validation.md) |
| لا ترمِ استثناءً لقيمة من نوع خاطئ في قاعدة. | النوع الخاطئ فشل في القاعدة. أبلغ عنه عبر `fail`. | [التحقق (Validation)](../validation.md) |
| لا تستدعِ `sometimes` أو `after` أو `stopOnFirstFailure` بعد أول استدعاء لنتيجة. | يرمي `VALIDATION_ALREADY_RUN`. | [التحقق (Validation)](../validation.md) |
| لا تستدعِ دالة نتيجة من داخل قاعدة. | يرمي `VALIDATION_RUN_IN_PROGRESS`. | [التحقق (Validation)](../validation.md) |
| لا تسجّل `errors()` ولا تسلسلها، ولا تُلغِ تسلسل بيانات غير موثوقة إلى `DiwanContractsValidationFailedException`. | تعيد `input()` القيمة الخام دائمًا، والأخطاء فارغة بعد إلغاء التسلسل. | [التحقق (Validation)](../validation.md) |
| لا تعتمد على `errors()` في `DiwanContractsValidationFailedException` بعد إلغاء تسلسلها (deserialization). | الأخطاء مؤقتة، فالقائمة فارغة بعد إلغاء التسلسل. | [التحقق (Validation)](../validation.md) |
| لا تحتفظ بـ `FieldValues` بعد استدعائها، ولا تستدعِ قاعدة `FieldAwareRule` دون العرض. | العرض صالح لاستدعاء واحد فقط، والاستدعاءات دونه ترمي `UnsupportedOperationException`. | [التحقق (Validation)](../validation.md) |

انظر أيضًا [البدء](../getting-started.md) لاسم الوحدة (module) والمتطلبات.
