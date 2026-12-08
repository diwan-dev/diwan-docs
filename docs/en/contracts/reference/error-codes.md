# Error codes

This page lists every code Diwan Contracts ships. A shipped code never changes or goes away. The
codes are listed in the order they were added. For how to catch and read them, see
[Errors](../errors.md).

| Code | Kind | Context keys | Meaning | What to do |
|---|---|---|---|---|
| `diwan.core.UNKNOWN` | `INTERNAL` | `causeType` | An outside failure reached a Diwan package and the package had no code for it. `causeType` holds the class name of the cause. | Report it so it can get its own code. For local debugging, read `rootCause()` and `originalMessage()`. |
