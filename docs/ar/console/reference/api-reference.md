# مرجع الـ API

‏توثيق Javadoc لـ `diwan-console`، الإصدار 0.1.0، على javadoc.io:
[`diwan-console`](https://javadoc.io/doc/org.aristonis/diwan-console/0.1.0).

‏المجموعة `org.aristonis`، والوحدة `org.aristonis.diwan.console`.

| الحزمة | المحتويات |
|---|---|
| `org.aristonis.diwan.console` | `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `DiwanConsoleException`, `DiwanConsoleErrorCode` |
| `org.aristonis.diwan.console.input` | `Input`, `Argument`, `Option`, `ValueType` مع `ValueType.Reader`, `Values` |
| `org.aristonis.diwan.console.exception` | `DiwanConsoleWrongInputException`, `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, `WrongInputReason`, `BadDefinitionReason` |

‏الأصناف في الحزم المسماة `internal` ليست جزءًا من الـ API العام.

## أين يوثَّق كل موضوع { #where-each-topic-is-documented }

- الأوامر: [الأوامر](../guides/commands.md)
- الوسائط والخيارات وأنواع القيم: [المدخلات](../guides/input.md)
- الإخفاقات: [الأخطاء](../errors.md) و[رموز الأخطاء](error-codes.md)
