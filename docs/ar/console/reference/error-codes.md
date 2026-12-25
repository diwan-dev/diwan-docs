# رموز الأخطاء

‏تسرد هذه الصفحة كل رمز تشحنه Diwan Console. الرمز المنشور لا يتغير ولا يُزال إلا عن قصد، وبوصفه تغييرًا `BREAKING`؛ والرمز المُزال لا يُعاد استعماله. الرموز مرتبة بحسب ترتيب إضافتها. لمعرفة كيف تلتقطها وتقرأها، راجع [الأخطاء](../errors.md). الأصناف في `org.aristonis.diwan.console.exception`.

| الرمز | النوع | مفاتيح السياق | المعنى | ما يجب فعله |
|---|---|---|---|---|
| `diwan.console.WRONG_INPUT` | `USAGE` | `command`, `inputs`, `reason`, `position`, `causeType` | يُطلق في صورة `DiwanConsoleWrongInputException`. الكلمات المعطاة لأمر لا تناسب مدخلاته. يحمل `command` اسم الأمر، و`inputs` قائمة بأسماء مدخلات مصرّح بها قد تكون فارغة، و`reason` قيمة من `WrongInputReason`، و`position` موضع الكلمة بين الكلمات التي بعد اسم الأمر، بدءًا من 1، أو 0 حين يكون مدخل مفقودًا، و`causeType` اسم صنف فشل نوع القيمة، أو النص الفارغ. | أعط الكلمات التي يطلبها السبب. وإذا كان `causeType` غير فارغ فافحص نوع القيمة. |
| `diwan.console.BAD_DEFINITION` | `USAGE` | `name`, `reason` | يُطلق في صورة `DiwanConsoleBadDefinitionException`. أمر أو مدخل أو kernel معرّف تعريفًا خاطئًا. يحمل `name` الاسم المخطئ، أو `choice` لاختيار ثوابته غير صالحة، أو النص الفارغ حين لا يوجد اسم مخطئ، ويحمل `reason` قيمة من `BadDefinitionReason`. | أصلح التعريف في الكود. |
| `diwan.console.COMMAND_FAILED` | `DATA` | `command` | يُطلق في صورة `DiwanConsoleCommandFailedException`. أوقف الأمر نفسه بـ `run.fail`. يحمل `command` اسم الأمر، والرسالة هي النص الذي أعطاه الأمر. | تعامل معه كحالة عادية. |
| `diwan.console.UNKNOWN_COMMAND` | `USAGE` | `command`, `reason` | يُطلق في صورة `DiwanConsoleUnknownCommandException`. لا يملك الاسمَ المطلوب أي أمر، أو طُلبت من `list` كتلة لا أمر فيها. يحمل `command` الاسم المطلوب، أو النص الفارغ حين ليس له شكل اسم أمر أو كان كلمةً أعطيت لـ `help` أو `list`، ويحمل `reason` قيمة من `UnknownCommandReason`. | تأكد من الاسم؛ `list` يعرض الأوامر. |
| `diwan.console.CONTESTED_COMMAND` | `USAGE` | `command`, `claimants` | يُطلق في صورة `DiwanConsoleContestedCommandException`. أمران مختلفان يطالبان بالاسم المطلوب، فلا يعمل أي منهما تحته. يحمل `command` ذلك الاسم، أو النص الفارغ حين كان كلمةً أعطيت لـ `help`. ويسرد `claimants` الأسماء الأساسية للأوامر التي تطالب به، وهو فارغ حين يكون `command` فارغًا. تُقرأ الرسالة هكذا: `more than one command claims the name db:seed: db:seed, data:load; run console:check for details`، أو `more than one command claims that name` حين لا يُكتب الاسم؛ ودون الأوامر المدمجة لا تذكر `console:check`. | غيّر اسم أحد الأمرين. `console:check` يعرض الاثنين. |
| `diwan.console.CALL_TOO_DEEP` | `USAGE` | `command`, `limit` | يُطلق في صورة `DiwanConsoleCallTooDeepException`. استدعاء أمر متداخل أعمق من الحد. يحمل `command` اسم الأمر المرفوض، و`limit` عدد المستويات المسموح، وهو 16. | اقطع سلسلة الاستدعاءات، وأغلبها أمر يستدعي نفسه. |
| `diwan.console.REENTRANT_BOOTSTRAP` | `USAGE` | لا شيء | يُطلق في صورة `DiwanConsoleReentrantBootstrapException`. خطوة بدء تستدعي kernel الذي ينفّذها. | أزل الاستدعاء من خطوة البدء. |

## أسباب المدخل الخاطئ { #reasons-of-wrong-input }

‏تقرأ `inputs()` و`reason()` و`position()` و`causeType()` و`command()` سياق `DiwanConsoleWrongInputException`. حين تُفقد عدة وسائط مطلوبة يسمّيها `inputs` كلها. وقد تُضاف أسباب أخرى، فيحتاج `switch` على `WrongInputReason` إلى فرع default.

| السبب | ما حدث | ما يجب فعله |
|---|---|---|
| `UNKNOWN_OPTION` | كلمة لها شكل خيار لا يصرّح به الأمر. | تأكد من اسم الخيار. لإعطاء كلمة تبدأ بشرطة بوصفها وسيطًا اكتب `--` قبلها. |
| `TOO_MANY_ARGUMENTS` | وسائط أكثر مما يأخذه الأمر. | أزل الكلمات الزائدة. |
| `MISSING` | وسيط مطلوب لم يُعط. | أعطه. |
| `REPEATED` | خيار أو علَم يأخذ قيمة واحدة أُعطي أكثر من مرة. | اكتبه مرة واحدة. |
| `VALUE_NOT_EXPECTED` | قيمة ملتصقة بعلَم. | اكتب العلَم وحده. |
| `VALUE_MISSING` | خيار يحتاج إلى قيمة وليست معه. | أضف القيمة. |
| `VALUE_NEEDS_EQUALS` | قيمة تبدأ بشرطة وليست ملتصقة بخيارها. | اكتب `--name=VALUE`. |
| `JOINED_SHORT_OPTIONS` | خيارات قصيرة، أو خيار قصير وقيمته، ملتصقة في كلمة واحدة. | أعط كلًّا منها في كلمة مستقلة. |
| `BAD_VALUE` | نوع قيمة المدخل لا يقبل القيمة. وتذكر الرسالة المتوقع. | أعط قيمة من ذلك النوع. |
| `LOST_CHARACTER` | كلمة تحوي حرف الاستبدال U+FFFD. | افحص ترميز الأحرف لدى من يرسل الكلمات. |

## أسباب التعريف الخاطئ { #reasons-of-a-bad-definition }

‏تقرأ `name()` و`reason()` سياق `DiwanConsoleBadDefinitionException`. وقد تُضاف أسباب أخرى، فيحتاج `switch` على `BadDefinitionReason` إلى فرع default.

| السبب | ما حدث |
|---|---|
| `BAD_NAME` | اسم ليس له الشكل المسموح. |
| `BAD_SHORT_NAME` | الاسم القصير لخيار ليس له الشكل المسموح. |
| `DUPLICATE_INPUT` | مدخلان في أمر واحد لهما الاسم نفسه. |
| `DUPLICATE_SHORT_NAME` | خياران في أمر واحد لهما الاسم القصير نفسه. |
| `DUPLICATE_ALIAS` | اسم بديل يكرر اسمًا للأمر. |
| `LIST_NOT_LAST` | وسيط يأتي بعد وسيط قائمة. |
| `REQUIRED_AFTER_OPTIONAL` | وسيط مطلوب يأتي بعد وسيط يمكن تركه. |
| `NULL_DEFAULT` | قيمة افتراضية تساوي `null`. |
| `BAD_CHOICE` | ثوابت الاختيار لا تعطي مجموعة كلمات صالحة. |
| `RESERVED_NAME` | خيار يستعمل اسمًا محفوظًا للمكتبة، أو اسم أمر أو اسم بديل يبدأ بـ `console:`. |
| `RESERVED_SHORT_NAME` | الاسم القصير لخيار محفوظ للمكتبة. |
| `UNKNOWN_INPUT` | `run.get` تطلب مدخلًا لا يصرّح به الأمر. |
| `UNKNOWN_DEFAULT_COMMAND` | الأمر الافتراضي لـ kernel ليس اسمًا لأي أمر. |
| `MISSING_DEFAULT_COMMAND` | kernel دون الأوامر المدمجة لم يُعط أمرًا افتراضيًا. و`name` فارغ. |
| `DEFAULT_NOT_OFFERED` | القيمة الافتراضية لمدخل اختيار ليست أحد الثوابت المعروضة. |

## أسباب الأمر المجهول { #reasons-of-an-unknown-command }

‏تقرأ `command()` و`reason()` سياق `DiwanConsoleUnknownCommandException`. وقد تُضاف أسباب أخرى، فيحتاج `switch` على `UnknownCommandReason` إلى فرع default.

| السبب | ما حدث | الرسالة بعد الرمز |
|---|---|---|
| `NO_SUCH_COMMAND` | لا يملك الاسمَ أي أمر. | `unknown command users:purge`، أو `unknown command` حين لا يُكتب الاسم. |
| `FLAG_BEFORE_COMMAND` | كلمة تبدأ بشرطة تقف حيث ينبغي أن يكون اسم الأمر. | `unknown command; flags stand after the command name` |
| `NO_SUCH_GROUP` | ليس في القائمة مجموعة أوامر بهذا الاسم. | `no command group with that name` |

## رموز من حزم Diwan الأخرى { #codes-from-other-diwan-packages }

| الرمز | النوع | مفاتيح السياق | المعنى |
|---|---|---|---|
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | أطلق أمر أو خطوة بدء استثناءً لا يحمل رمز Diwan، وتمرره إليك `call` أو `run.call` أو `bootstrap` أو `commandNames`، أو يأخذه مستقبِل `onFailure` عند فشل خطوة بدء. يحمل `causeType` اسم صنفه، والاستثناء هو السبب (cause). |

## استثناءات Java الأصلية { #native-java-exceptions }

| الاستثناء | متى يُطلق |
|---|---|
| `NullPointerException` | وسيط لدالة مصنع أو لدالة يساوي null. أما القيمة الافتراضية null فتكون `BAD_DEFINITION`. |
| `IllegalArgumentException` | `Values.decimal(maxLength)` بحد أقل من 1، أو `Values.of` بتسمية فارغة أو من مسافات، أو `CommandKernel.builder` باسم أو إصدار فارغ. |
| `UnsupportedOperationException` | تغيير قائمة سلّمتها Diwan، مثل `aliases()` أو `tokens()` أو `commandNames()`. |
