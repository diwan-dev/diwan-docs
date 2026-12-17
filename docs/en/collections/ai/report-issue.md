# Report an issue

File a library bug at https://github.com/diwan-dev/diwan-collections/issues.

## Security problems

A security problem is not filed as a public issue, a public discussion or a pull request. Report it privately, as `SECURITY.md` in the code repository says, with the same details as below. Never use `gh issue create` for it, and an agent must not either.

## Before you file

1. Check the [Lists](../guides/lists.md) guide. Some behavior that looks wrong is a documented rule, such as a read-only list that throws `UnsupportedOperationException`, or `sole` that throws when more than one item matches.
2. In Kotlin, check that the call reaches the library and not a standard library function such as `first()`.
3. Reduce the failure to the smallest code that still fails.

## Template

```markdown
**Diwan Collections version:**
**Java version or Android API level:**
**Java or Kotlin:**

**Minimal code:**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

The full error matters. A top-line message alone often hides the cause underneath.

## Never include

- Secrets, tokens and API keys.
- Data that identifies a person. Replace it with placeholders.
- Your whole project. A minimal example is faster to fix.

## File it with the GitHub CLI

Write the report to a file, then:

```bash
gh issue create --repo diwan-dev/diwan-collections \
  --title "sole(predicate) returns the wrong count in the exception" \
  --body-file issue.md
```

An agent can do the same with the `diwan-collections-report-issue` skill. It gathers the version and platform, writes the file, and asks you to check it before it files anything. See [Skills](skills.md).
