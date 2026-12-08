# Diwan Contracts

‏Diwan Contracts مجموعة من واجهات Java المشتركة. تطبّق مكتبات Diwan هذه الواجهات وتقبلها مدخلًا، فتستطيع مكتبة أن تحوّل كائنات مكتبة أخرى أو تقرأها دون أن تعرف أصنافها. وليس لها أي اعتماد وقت التشغيل.

**قيد العمل:** لم تُنشر Diwan Contracts بعد. تكبر هذه الصفحة مع الحزمة.

## العقود { #contracts }

في الإصدار 0.1.0 عقد واحد:

| العقد | الحزمة | ما هو |
|---|---|---|
| [`Arrayable<K, V>`](arrayable.md) | `org.aristonis.diwan.contracts.support` | كائن يحوّل نفسه إلى `Map` من بيانات مفاتيح وقيم بسيطة. |

يُضاف العقد حين تحتاجه مكتبة من مكتبات Diwan، فتبقى الحزمة صغيرة.

## الخطوات التالية { #next-steps }

- [البدء](getting-started.md): ثبّت الحزمة وأضف الوحدة (module).
- [Arrayable](arrayable.md): طبّق العقد واقرأ الكائنات التي تطبّقه.
- [وكلاء الذكاء الاصطناعي](ai/index.md): قواعد ومهارات حتى يكتب وكيل البرمجة كود Diwan Contracts صحيحًا.

## المصدر { #source }

[github.com/diwan-dev/diwan-contracts](https://github.com/diwan-dev/diwan-contracts)
