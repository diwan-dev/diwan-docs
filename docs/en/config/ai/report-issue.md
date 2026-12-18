# Report an issue

File a library bug at https://github.com/diwan-dev/diwan-config/issues.

## Security problems

A security problem is not filed as a public issue, a public discussion or a pull request. Report it privately, as `SECURITY.md` in the code repository says, with the same details as below. Never use `gh issue create` for it, and an agent must not either.

## Before you file

1. Check the [Sources](../guides/source.md) and [Errors](../errors.md) guides. Some behavior that looks wrong is a documented rule, such as `MapConfigSource.system()` not mapping `DB_HOST` to `db.host`, or a bad `${...}` reference failing at build.
2. Check that the key is a valid dot key and that no name is both a value and a prefix.
3. Reduce the failure to the smallest code that still fails.

## Template

```markdown
**Diwan Config version:**
**Java version or Android API level:**
**Source involved:**

**Minimal code:**

**Full error, with the cause chain ("Caused by: ..."):**

**Expected:**

**Actual:**
```

The full error matters. A top-line message alone often hides the cause underneath.

## Never include

- Secrets, tokens and API keys, and configuration values that may hold them.
- Data that identifies a person. Replace it with placeholders.
- Your whole project. A minimal example is faster to fix.

## File it with the GitHub CLI

Write the report to a file, then:

```bash
gh issue create --repo diwan-dev/diwan-config \
  --title "MapConfigSource.of does not return a value that was given" \
  --body-file issue.md
```

An agent can do the same with the `diwan-config-report-issue` skill. It gathers the version and platform, writes the file, and asks you to check it before it files anything. See [Skills](skills.md).
