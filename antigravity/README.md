# The Jedi Path for Antigravity

Four skills and three custom agents for the Antigravity CLI (`agy`), keeping the
planning guardrails, test-first implementation and final review of the original
edition.

| Agent | Role | Model tier |
| --- | --- | --- |
| `yoda` | Plan review | `pro` |
| `obiwan` | Implementation | `flash` |
| `vader` | Final code and security review | `pro` |

On 2026-12-21 a `pro` subagent ran on Gemini Helium (XHigh) and a `flash` one on
Gemini Hydrogen (High). That mapping may change. Choose a Gemini model for the
main session.

Agent files cannot select a Claude model, so the reviewer is a Google model.

## Requirements

Antigravity CLI 1.6.1 (the version tested), with `agy` on `PATH`.

## Install

From the repository root:

```bash
mkdir -p ~/.gemini/config/plugins
ln -sT "$PWD/antigravity" ~/.gemini/config/plugins/the-jedi-path
agy plugin list   # must show the-jedi-path
```

`ln -sT` refuses to replace anything already there. Keep the checkout at that path.

## Limits

- `yoda` and `vader` have no edit tools and no MCP tools.
- `yoda` cannot search, so callers outside the files it reads are not checked.
- `vader` searches only through shell commands you approve.
- `vader` asks before each shell command, but a command you approve or have
  allow-listed can still write.
- An unanswered subagent approval prompt expires after about a minute; the
  `obiwan` command then fails, or `vader` is left without its diff and the
  review is BLOCKED.
- Do not run reviews with `--dangerously-skip-permissions`.

## Verify

```bash
node --test tests/*.test.mjs
agy plugin validate antigravity --strict
```
