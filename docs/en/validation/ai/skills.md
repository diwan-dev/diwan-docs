# Skills

A skill is a folder with one `SKILL.md`; a long topic sits beside it in `references/`. Its frontmatter has a `name` and a `description`. The agent reads the description and loads the skill when the task matches, so the steps do not take space in the context until they are needed.

## The skills

| Skill | Triggers when |
|---|---|
| `diwan-validation-usage` | You add Diwan Validation, use the built-in rules (`Rules.string()`, `integer()`, `numeric()`, `booleanValue()`, `array()`, `list()`, `arrayKeys()`, `nullable()`, `bail()`), require or forbid a field (`required()`, `requiredIf`, `requiredWith`, `requiredArrayKeys` and the other required rules, `present()`, `missing()`, `filled()`, `presentIf`, `missingWith` and the other presence rules, `prohibited()`, `prohibitedIf`, `prohibits` and the other prohibited rules), check `accepted()`, `acceptedIf`, `declined()`, `declinedIf`, `same`, `different` or `confirmed()` (password confirmation), check sizes and numbers (`min`, `max`, `between`, `gt`, `decimal`, `digits`, `multipleOf`), sets (`oneOf`, `notIn`, `contains`, `distinct`, `inArray`) and text formats (`alpha`, `lowercase`, `hexColor`, `base64`, `startsWith`, `regex`), check dates and times (`date()`, `dateFormat`, `before`, `after`, `dateEquals`), emails, identifiers and formats (`email()`, `uuid()`, `ulid()`, `ip()`, `macAddress()`, `url()`, `activeUrl`, `json()`, `timezone()`), write rule classes (`ValidationRule`, `TypeRule`, `FieldAwareRule`), use rules that hold rules (`Rules.onlyWhen`, `forEach`, `anyOf`, `of`, `onError` with `ErrorPolicy`), load settings with `ValidatorFactory.from` and `ValidationConfigFile`, test with `ValidationAssert` (`diwan-validation-testing`), validate input with `ValidatorFactory.make`, set the map key length limit with `withMaxKeyLength`, set the text length count with `withCodePointLength`, check nested data with dot paths and `*`, read other fields with `FieldValues`, add rules with `sometimes` or `after`, read the result with `fails`, `validate`, `validated`, `errors` or `failed`, translate messages, or handle `DiwanContractsValidationFailedException`, `DiwanValidationRuleKeyMalformedException`, `DiwanValidationInputKeyTooLongException` and the other validation errors. |
| `diwan-validation-report-issue` | A Diwan Validation call fails or behaves differently from the docs or the Javadoc, or you ask to report a bug. |

`diwan-validation-usage` has task steps, the packages, a minimal example, how to handle failures, a list of pitfalls and links to these docs for the rest. `diwan-validation-report-issue` has the security rule, steps, an example and pitfalls. `diwan-validation-usage` keeps the presence, required and prohibited rules in `references/presence-rules.md`, the accepted, declined, boolean and comparison rules in `references/comparison-rules.md`, the size, comparison and digit rules in `references/size-rules.md`, the set rules in `references/set-rules.md`, the text format rules in `references/text-rules.md`, the date rules in `references/date-rules.md`, the email, identifier and format rules in `references/format-rules.md`, writing rules in `references/own-rules.md`, the rules that hold rules in `references/holding-rules.md`, and the settings and test assertions in `references/settings-and-testing.md`. The agent reads them when a task needs them.

The names start with `diwan-validation-` so they sit beside the skills of other Diwan packages in one skills folder.

## Install

Copy the skills you need from `ai/skills/` in the code repository into the folder your agent reads skills from.

```bash
# Claude Code, one project
cp -r ai/skills/* .claude/skills/

# Claude Code, every project
cp -r ai/skills/* ~/.claude/skills/
```

Other agents that support the Agent Skills format have their own skills directory. Copy the same folders there. Keep each folder whole, with its `SKILL.md` and `references/` inside.

When you upgrade Diwan Validation, copy the skills again. They are versioned with the code.

Next: [Rules](rules.md) for the full list with reasons.
