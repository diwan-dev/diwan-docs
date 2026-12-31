# Report an issue

File a library bug at https://github.com/diwan-dev/diwan-validation/issues.

## Security problems

A security problem is not filed as a public issue, a public discussion or a pull request. Report it privately, as `SECURITY.md` in the code repository says, with the same details as below. Never use `gh issue create` for it, and an agent must not either.

## Before you file

1. Check the [Errors](../errors.md) page and the guides on [the validator](../guides/validator.md), [writing rules](../guides/rules.md), [type rules](../guides/type-rules.md), [presence rules](../guides/presence-rules.md), [comparison rules](../guides/comparison-rules.md), [size rules](../guides/size-rules.md), [set rules](../guides/set-rules.md), [text rules](../guides/text-rules.md), [date rules](../guides/date-rules.md), [format rules](../guides/format-rules.md), [rules that hold rules](../guides/holding-rules.md), [configuration](../guides/configuration.md), [testing](../guides/testing.md) and [nested data](../guides/nested-data.md). Some behavior that looks wrong is a documented rule, such as a missing field skipping every rule that is not implicit, `validated()` leaving out data that has no rule, or a parent with rules under it returning only its ruled children.
2. Check the rule keys: a key is a path with dots, and an empty key or an empty segment is refused by `make` and `sometimes`.
3. Reduce the failure to the smallest code that still fails: one input map and one rule class.

## Template

```markdown
**Diwan Validation version:**
**Java version or Android API level:**

**Minimal code (rule classes included):**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

The full error matters. A top-line message alone often hides the cause underneath.

## Never include

- Secrets, tokens and API keys.
- Input data that identifies a person, or any real input. Replace values with placeholders.
- Your whole project, or the whole result of `errors()`. A minimal example is faster to fix.

## File it with the GitHub CLI

Write the report to a file, then:

```bash
gh issue create --repo diwan-dev/diwan-validation \
  --title "<one line: the call and what it did>" \
  --body-file issue.md
```

An agent can do the same with the `diwan-validation-report-issue` skill. It gathers the version and platform, writes the file, and asks you to check it before it files anything. See [Skills](skills.md).
