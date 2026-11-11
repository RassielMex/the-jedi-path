---
name: transmit-to-coruscant
description: Write git commit messages following the Conventional Commits 1.0.0 spec. Use whenever creating, amending, or suggesting a commit message, or when the user asks to commit changes.
---

# Transmit to Coruscant

Every commit message must follow the [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) specification.

## Format

```
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

## Types

| Type | Use for |
|------|---------|
| `feat` | A new feature (SemVer MINOR) |
| `fix` | A bug fix (SemVer PATCH) |
| `docs` | Documentation-only changes |
| `style` | Formatting, whitespace, semicolons; no logic change |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `perf` | Performance improvement |
| `test` | Adding or correcting tests |
| `build` | Build system or dependency changes |
| `ci` | CI configuration and scripts |
| `chore` | Maintenance that doesn't touch src or tests |
| `revert` | Reverts a previous commit |

## Rules

1. **Type is required**, lowercase, followed by an optional scope in parentheses, then a colon and a single space.
2. **Scope** is a noun naming the affected area, e.g. `feat(auth): add refresh tokens`.
3. **Description**: imperative mood ("add", not "added" or "adds"), lowercase first letter, no trailing period, ideally 72 characters or fewer for the whole first line.
4. **Body** (optional): separated from the description by a blank line. Explain *what* and *why*, not *how*. Wrap at ~72 characters.
5. **Breaking changes**: append `!` after the type/scope (`feat(api)!: drop v1 endpoints`) and/or add a footer `BREAKING CHANGE: <explanation>`.
6. **Footers** (optional): `token: value` format, e.g. `Refs: #123`, `Closes: #45`, `Reviewed-by: Name`.
7. One logical change per commit. If the diff covers unrelated changes, suggest splitting it.

## Choosing the type

- Look at the staged diff (`git diff --staged`), not just file names.
- If a commit contains both a feature and a fix, prefer splitting; otherwise use the most significant type.
- Dependency bumps: `build(deps): bump <pkg> from X to Y`.

## Examples

```
feat(parser): add support for array literals
```

```
fix(cart): prevent negative quantities

Validate quantity on the client and server so a user can no longer
submit a negative value through the update form.

Closes: #218
```

```
refactor(db)!: rename users.fullname to users.full_name

BREAKING CHANGE: queries referencing users.fullname must be updated.
```

```
chore: update .gitignore
```

## Hard rule: NEVER add a co-author trailer

**Never** add `Co-authored-by:` (or `Co-Authored-By:`) trailers to commit messages. This includes any trailer attributing the commit to Claude, an AI assistant, or any other person or tool, and any "Generated with ..." signature lines. This applies to every commit, amend, squash, and rebase message, with no exceptions unless the user explicitly overrides it in the current request.

Commit messages contain only the conventional commit header, an optional body, and optional footers that the user asked for (such as `Refs:` or `BREAKING CHANGE:`).

## Workflow

1. Run `git status` and `git diff --staged` to understand the change.
2. Pick the type and scope, and write the description.
3. Add a body only if the *why* isn't obvious from the description.
4. Verify the message has no `Co-authored-by` trailer before committing.
