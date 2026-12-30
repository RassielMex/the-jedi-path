# The Jedi Path for Codex

Four reusable skills and six Codex custom agents. This edition preserves the
planning, test-first implementation, debugging, commit-message and final-review
contracts of the original edition.

| Agent | Role | Model | Reasoning effort |
| --- | --- | --- | --- |
| `palpatine` | Draft and revise implementation plans | `gpt-6.2-sol` | `xhigh` |
| `yoda` | Independent plan review | `gpt-6.2-astra` | `high` |
| `obiwan-padawan` | Bounded mechanical edits | `gpt-6-luna` | `medium` |
| `obiwan` | Default implementation | `gpt-6.2-sol` | `medium` |
| `obiwan-master` | Complex or high-risk changes | `gpt-6.2-astra` | `high` |
| `vader` | Final code and security review | `gpt-6.3-astra` | `high` |

Recommended main session: `gpt-6.2-sol`. Select one profile per package. High risk takes priority over mechanical scope.

## Install across projects

From the repository root, with Python 3.11 or newer:

```bash
python3 codex/install.py --dry-run
python3 codex/install.py
```

The installer links `codex/skills/*` into `~/.agents/skills/` and the six
`codex/agents/*.toml` files into `~/.codex/agents/`. If `CODEX_HOME` is set, its
`agents/` directory is used instead. It checks all ten destinations before
writing, preserves conflicting files and dangling links, and accepts existing
links to this checkout. It never edits global `config.toml` or `AGENTS.md`.

Keep this checkout at its installed path: the links follow edits here. Run the
installer again after moving the checkout; it will report old links as conflicts
so you can review and remove only the obsolete links. Custom locations are
available with `--skills-dir` and `--agents-dir`.

Start a fresh Codex session after installation. Use a Codex release that supports
standalone custom agent TOML files, and ensure the selected models are available
in the client and account where you run them. The edition was developed against
Codex CLI 0.177.4; static tests alone do not establish runtime discovery.

## Use the skills

- `$the-jedi-path`: planning guardrails for software changes, including skill and
  agent prompt changes. Palpatine drafts and revises the plan, Yoda reviews it,
  Obiwan implements approved work, and the main thread sends verification
  evidence to Vader.
- `$the-force-trials`: final Vader review for implemented work without a prior
  plan. Human-facing documentation, comments and formatting alone can skip it.
- `$disturbance-in-the-force`: evidence-first diagnosis without implementing a fix
  or creating diagnostic artifacts by default.
- `$transmit-to-coruscant`: Conventional Commits messages without co-author
  trailers. Creating a message does not authorize committing or pushing.

For example: “Use $the-jedi-path to plan a validation change.” The skills remain
available for normal automatic selection as well as explicit invocation.

Keep project-specific test, lint, typecheck, build, and runtime verification
commands (such as dev servers, browser providers, simulators/devices, or CLI entry
points) in the target project's `AGENTS.md`. The skills do not assume a language,
package manager, branch name, or specific runtime or browser provider.

## Delegation and review boundaries

Prefer named custom agents. Some clients list a role but reject its launch with
`agent type is currently not available`. In that case, retry once with a fresh
default agent using the same TOML instructions, model, effort and task. Clients
with only generic delegation use that route directly. Report missing delegation
or models to the user.

The main thread gives Palpatine the task, settled decisions, relevant repository
context and an output plan path. Palpatine can write that plan file and inspect
the repository, but cannot implement changes or spawn agents. It returns open
questions to the main thread, which handles user decisions, Yoda review and
implementation approval through the normal planning process. Plan revisions
remain within the existing two-review limit.

Yoda receives only the absolute plan file path as task input in a fresh thread,
without chat history. Mandatory Codex and project instructions still apply. A
client unable to omit the parent conversation must report Yoda as unavailable.
The review never claims to exclude project instructions.

Yoda and Vader are instructed to avoid edits. They inherit the parent session's
permissions; these files do not create a separate read-only sandbox. Vader reviews
the supplied scope, reads the code around it and its callers, and does not run
tests or network requests. The main thread handles tests, runtime verification
(across web, mobile simulator/device, desktop, CLI, or live service surfaces),
and the shared HANDOFF block. Existing review limits and stopping conditions are
retained.

For independent implementation packages, use at most three Obiwan instances
within the client's available capacity. Packages that share files or depend on
each other run in sequence. The main thread performs integration verification.

## Verify

```bash
node --test tests/*.test.mjs
python3 codex/install.py --dry-run
```

The Node checks use Python's standard-library TOML parser, so Python 3.11 or newer
is required. They cover TOML identities and settings, skill metadata, the shared
HANDOFF protocol, evaluation coverage, and installer idempotence and conflicts.
The original Claude edition's tests remain separate and unchanged.

The scenarios in `codex/evals/` are manual behavioral evaluations. In a fresh
Codex session, verify all four skills and six custom agents are discovered,
exercise Palpatine's plan-only boundary and Yoda without chat history, and
confirm each configured model and effort.
Report unavailable runtime checks explicitly. A parse check is not a behavioral
evaluation.

See the official [skill discovery guide](https://learn.chatgpt.com/docs/build-skills)
and [custom agent guide](https://learn.chatgpt.com/docs/agent-configuration/subagents).
