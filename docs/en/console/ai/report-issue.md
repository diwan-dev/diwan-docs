# Report an issue

File a library bug at https://github.com/diwan-dev/diwan-console/issues.

## Security problems

A security problem is not filed as a public issue, a public discussion or a pull request. Report it privately, as `SECURITY.md` in the code repository says, with the same details as below. Never use `gh issue create` for it, and an agent must not either.

## Before you file

1. Check the [Commands](../guides/commands.md), [Input](../guides/input.md) and [Errors](../errors.md) pages. Some behavior that looks wrong is a documented rule, such as `--limit -5` being wrong input.
2. Reduce the failure to the smallest code that still fails.

## Template

```markdown
**Diwan Console version:**
**Java version or Android API level:**

**Minimal code (the command definition):**

**Words given to the command:**

**Full error, with the cause chain if there is one:**

**Expected:**

**Actual:**
```

## Never include

- Secrets, passwords, tokens and API keys, also inside the words given to a command.
- Data that identifies a person. Replace it with placeholders.
- Your whole project. A minimal example is faster to fix.

## File it with the GitHub CLI

Write the report to a file, show it to the person who asked, and after they agree:

```bash
gh issue create --repo diwan-dev/diwan-console \
  --title "A short title of the problem" \
  --body-file issue.md
```

An agent can do the same with the `diwan-console-report-issue` skill. It writes the file and asks you to check it before it files anything. See [Skills](skills.md).
