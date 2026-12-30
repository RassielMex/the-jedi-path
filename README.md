# The Jedi Path

A planning guardrail skill for test-first software changes.

For Codex, use the separate [Codex edition](codex/README.md), including global
installation instructions and native TOML agent definitions.

For Antigravity, use the separate [Antigravity edition](antigravity/README.md).

It supplements Claude's normal planning process by keeping test-first development, runtime verification, and final review in context. It does not prescribe the plan's structure. Every implementation requires a final review by `vader` before the work can be declared complete.

`the-force-trials` provides the same final-review handoff for implementation work completed without a prior plan. It does not add planning requirements retroactively. Independent work packages that share no files can run in up to three parallel instances across the Obiwan profiles, followed by one `vader` review.

## Claude Code agents

Recommended main session: Sonnet with high effort. The main thread selects one implementer per work package, with high-risk work taking priority over mechanical edits.

| Agent | Role | Model | Effort |
| --- | --- | --- | --- |
| `palpatine` | Draft and revise plans only | Opus | high |
| `yoda` | Independent plan review | Opus | high |
| `obiwan-padawan` | Bounded mechanical edits | Haiku | medium |
| `obiwan` | Default implementation | Sonnet 5.6 | high |
| `obiwan-master` | Complex or high-risk changes | Opus | high |
| `vader` | Final review | Fable | xhigh |

## Principles

- **Planning guardrails.** Preserve Claude's normal planning process rather than imposing a template or approval workflow.
- **Test-first behavior changes.** Each plan names the test, expected RED evidence, minimal implementation and GREEN verification.
- **Runtime verification.** Every user-facing or runtime-observable change (web browser, mobile simulator/device, desktop/TUI app, CLI, or live service) gets concrete runtime checks; plans state why runtime checking is N/A when automated tests fully cover the change.
- **Required review.** `vader` reviews the changed code for bugs, missing guards, flaky tests and security issues before completion is reported.
- **Truthful prerequisites.** State missing data, manual login, permissions and blocked checks without guessing.

These are workflow instructions, not a sandbox or a substitute for project-specific validation.

## Install

Run this Bash block from the repository root. It keeps existing links to this checkout and reports conflicts without overwriting them.

```bash
(
  set -e
  DEST="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
  mkdir -p "$DEST/agents" "$DEST/skills"
  paths=(agents/{palpatine,yoda,obiwan-padawan,obiwan,obiwan-master,vader}.md
         skills/{the-jedi-path,the-force-trials,disturbance-in-the-force,transmit-to-coruscant})
  for path in "${paths[@]}"; do
    if [[ -L "$DEST/$path" && "$DEST/$path" -ef "$PWD/$path" ]]; then
      continue
    fi
    if [[ -e "$DEST/$path" || -L "$DEST/$path" ]]; then
      echo "Conflict preserved: $DEST/$path" >&2
      exit 1
    fi
    ln -sn "$PWD/$path" "$DEST/$path"
  done
)
```

To upgrade, rerun this block and restart Claude Code. If you encounter a conflict, inspect the reported file or link before moving it aside.

`the-force-trials` requires final review for unplanned implementation work. It skips edits that touch only human-facing docs, comments, or formatting.

`disturbance-in-the-force` guides evidence-first bug diagnosis and summarizes evidence in the conversation; it does not create diagnostic artifacts or implement fixes.

`transmit-to-coruscant` writes Conventional Commits messages without co-author trailers.

`yoda` is a read-only, zero-context plan reviewer on Opus at high effort, a lite form of the Elephant-Goldfish Model. `the-jedi-path` gives it only the plan file path before presenting a plan, for at most two rounds. Only a bug fix with a proven cause and an obvious change may skip it. It uses `omitClaudeMd`, which needs Claude Code 2.1.271 or later.

`vader` is a Fable, xhigh-effort code reviewer required before implementation completion. It does not check the change against the plan; the main thread does that first. The main thread invokes it with the shared HANDOFF block returned by the selected implementer. Only the main thread invokes `vader`. Any change after a `vader` review goes back to `vader`; after the second review the workflow makes no further changes and, unless `vader` approved with no findings, asks the user.

Restart Claude Code after creating a new skill or agent directory.

## Verify this repository

```bash
node --test tests/*.test.mjs
claude plugin validate agents
```

## Runtime prerequisites

Keep project-specific commands in the target project's `CLAUDE.md`: targeted tests, full tests, typecheck, lint, build, and runtime or device checks (such as dev servers, browser providers, simulators/devices, or CLI entry points). The skill never assumes Node, npm, a `main` branch, or a specific runtime or browser integration.
