# مرجع الـ API

‏توثيق Javadoc لـ `diwan-console`، الإصدار 0.1.0، على javadoc.io:
[`diwan-console`](https://javadoc.io/doc/org.aristonis/diwan-console/0.1.0).

‏المجموعة `org.aristonis`، والوحدة `org.aristonis.diwan.console`.

| الحزمة | المحتويات |
|---|---|
| `org.aristonis.diwan.console` | `ConsoleMain`, `CommandKernel`, `CommandKernel.Builder`, `Command`, `CommandSpec`, `CommandBody`, `CommandRun`, `Registration`, `Prompt`, `StyledOutput`, `Verbosity`, `StartStep`, `EndStep`, `AroundStep`, `DiwanConsoleException`, `DiwanConsoleErrorCode` |
| `org.aristonis.diwan.console.input` | `Input`, `Argument`, `Option`, `ValueType` مع `ValueType.Reader`, `Values` |
| `org.aristonis.diwan.console.terminal` | `Terminal`, `Reply`, `ScriptedTerminal` |
| `org.aristonis.diwan.console.config` | `ConsoleConfigFile` |
| `org.aristonis.diwan.console.exception` | `DiwanConsoleWrongInputException`, `DiwanConsoleBadDefinitionException`, `DiwanConsoleCommandFailedException`, `DiwanConsoleUnknownCommandException`, `DiwanConsoleContestedCommandException`, `DiwanConsoleCallTooDeepException`, `DiwanConsoleReentrantBootstrapException`, `WrongInputReason`, `BadDefinitionReason`, `UnknownCommandReason`, `DiwanConsoleNoAnswerException`, `DiwanConsoleConfigException`, `DiwanConsoleHookMisuseException`, `NoAnswerReason` |

‏الأصناف في الحزم المسماة `internal` ليست جزءًا من الـ API العام.

## أين يوثَّق كل موضوع { #where-each-topic-is-documented }

- الأوامر: [الأوامر](../guides/commands.md)
- الوسائط والخيارات وأنواع القيم: [المدخلات](../guides/input.md)
- تشغيل الأوامر وkernel وبانيه وخطوات البدء والإنهاء والخطافات حول كل أمر: [تشغيل الأوامر](../guides/running.md)
- الكاتبان والمستويات والاستدعاءات: [المخرجات والاستدعاءات](../guides/output.md)
- `ConsoleMain`: [نقطة الدخول](../guides/entry-point.md)
- الألوان والجداول والطرفيات: [الطرفية](../guides/terminal.md)
- الأسئلة واختبارها: [الأسئلة](../guides/questions.md)
- Ctrl+C و`requestStop`: [الإيقاف](../guides/stopping.md)
- الإعدادات: [مفاتيح الإعدادات](configuration.md)
- `list` و`help` و`version` و`console:check`: [الأوامر المدمجة](../guides/built-in-commands.md)
- الإخفاقات: [الأخطاء](../errors.md) و[رموز الأخطاء](error-codes.md)
