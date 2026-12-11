# Diwan Contracts

‏Diwan Contracts مجموعة من واجهات Java المشتركة. تطبّق مكتبات Diwan هذه الواجهات وتقبلها مدخلًا، فتستطيع مكتبة أن تحوّل كائنات مكتبة أخرى أو تقرأها دون أن تعرف أصنافها. وليس لها أي اعتماد وقت التشغيل.

## العقود { #contracts }

تضم الحزمة الواجهات المشتركة وأساس رموز الأخطاء المشترك:

| العقد | الحزمة | ما هو |
|---|---|---|
| [`Arrayable<K, V>`](arrayable.md) | `org.aristonis.diwan.contracts.support` | كائن يحوّل نفسه إلى `Map` من بيانات مفاتيح وقيم بسيطة. |
| [أساس الأخطاء](errors.md): `DiwanException` و`ErrorCode` و`ErrorKind` و`DiwanCoreErrorCode` | `org.aristonis.diwan.contracts.error` | أساس كل خطأ في حزم Diwan: رمز ثابت ونوع وmap للسياق. |
| [Config](config.md): `ConfigSource` و`ConfigRepository` و`ConfigValues` | `org.aristonis.diwan.contracts.config` | مصدر للقراءة فقط لقيم الإعدادات بمفتاح مفصول بنقاط، ومستودع قابل للكتابة فوقه. |

يُضاف العقد حين تحتاجه مكتبة من مكتبات Diwan، فتبقى الحزمة صغيرة.

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ثبّت الحزمة وأضف الوحدة (module).
- [Arrayable](arrayable.md): طبّق العقد واقرأ الكائنات التي تطبّقه.
- [الأخطاء](errors.md): التقط أخطاء Diwan وعرّف رموز الأخطاء لحزمة.
- [الإعدادات (Config)](config.md): اقرأ قيم الإعدادات وطبّق مصدر إعدادات.
- [رموز الأخطاء](reference/error-codes.md): كل رمز تشحنه Diwan Contracts.
- [وكلاء الذكاء الاصطناعي](ai/index.md): قواعد ومهارات حتى يكتب وكيل البرمجة كود Diwan Contracts صحيحًا.

## المصدر { #source }

[github.com/diwan-dev/diwan-contracts](https://github.com/diwan-dev/diwan-contracts)
