---
name: "the-jedi-path"
description: "Planning guardrails for software changes. Use whenever you plan a bug fix, feature, refactor, or other code change, including changes to skill or agent prompt files and plans written in plan mode, to keep test-driven development, plan review, applicable runtime verification, and final code review in context. This skill supplements Codex's normal planning process; it does not prescribe a planning workflow or implementation plan."
---

# The Jedi Path

Use this skill as a checklist while Codex follows its normal planning process. Do not replace that process with a fixed template or require a separate approval phase. These guardrails apply to the implementation work that follows the plan.

## Codex agent invocation

Use the named Codex custom agents `palpatine`, `yoda`, `obiwan-padawan`, `obiwan`, `obiwan-master`, and `vader`. Their TOML files live in `${CODEX_HOME:-~/.codex}/agents/`. Apply each file's `developer_instructions`, `model`, and `model_reasoning_effort`; do not silently inherit a different model or effort. These invocation instructions are for the main thread; delegated agents follow their own role boundaries.

Prefer the client's native custom-agent selector. If a native spawn fails because the named type is unavailable (`agent type is currently not available`), retry once with the default agent even when the role is listed. Do not retry unrelated errors. If the client exposes only generic delegation or the selected role is absent from the selector, use the default agent directly.

For either generic route, read the matching TOML and spawn with `agent_type: "default"`, `fork_turns: "none"`, explicit `model` and `reasoning_effort` from `model_reasoning_effort`, or the client's equivalents. Supply the full `developer_instructions` separately from the same task input. If only one message field exists, label the two parts. If delegation fails or cannot preserve these settings and fresh context, report the required agent as unavailable; do not impersonate it in the main thread.

Start Yoda in a fresh thread without the parent conversation. Use `fork_turns: "none"` when that parameter exists, or the client's equivalent fresh-context option. Supply only the absolute plan path as task input. Mandatory Codex and project instructions still apply; fresh review does not exclude them. If the client cannot omit chat history, report Yoda as unavailable rather than claiming an independent review.

## Plan drafting

The main thread invokes `palpatine` to draft or revise the implementation plan. Supply the user's goal, settled decisions and constraints, relevant repository context, and an absolute output plan path. Palpatine writes that plan and returns open decisions or missing evidence to the main thread. The main thread handles user questions through the host's normal planning process, then sends settled answers back to Palpatine.

Palpatine does not implement changes or spawn agents. The main thread owns the Yoda review below and sends required plan revisions to Palpatine within that same bounded review loop. Delegating plan writing does not authorize implementation or add an approval phase.

## Keep these concerns in the plan

- For an unknown bug cause, establish reproduction and root-cause evidence before proposing a fix.
- Identify scope, affected users, failure behavior, compatibility, acceptance criteria, and security decisions relevant to the change.
- Do not ask for credentials, tokens, or one-time codes.

Authentication, authorization, data access, destructive operations and trust-boundary changes require explicit security and acceptance decisions.

## TDD

For each changed behavior, plan a test-first slice:

1. **RED:** name the test and its expected failure.
2. **GREEN:** identify the smallest production change that makes it pass.
3. **REFACTOR / verify:** run the targeted test and applicable broader checks.

If a behavior is demonstrably untestable, record why and specify alternative evidence. A regression test must demonstrate the same underlying fault. In tests, assert on booleans, strings or other small values; never pass UI trees or nodes (such as DOM nodes or component trees), full payloads, or other large objects to equality assertions, because a failing assertion formats its actual value and that can exhaust memory.

## Runtime verification

For user-facing or runtime-observable behavior (such as a web UI in a browser, mobile app on a simulator or device, desktop or TUI app, CLI command, or live API/service), include concrete runtime checks: entry point (page, screen, command, or endpoint), role or environment state, safe test data and permitted mutations, steps, expected observable outcome, and why the check complements automated tests. State why runtime verification is not applicable when automated tests fully cover the change (for example, an internal library or pure refactor with no live surface).

The user performs interactive login, 2FA, magic links, captchas, device pairing, and OS or account permission prompts. Treat access, test data, device or simulator availability, and permission requirements as execution prerequisites, not unresolved product decisions.

## Plan review

Before presenting a plan, invoke `yoda` with only the plan file's absolute path. If the plan is not in a file yet, write it to a temporary file first. Do not add a summary or rationale: a gap the plan does not cover must stay visible. If `yoda` is unavailable, say so and present the plan unreviewed.

Skip this only for a bug fix with a proven cause and an obvious change, unless it touches authentication, authorization, data access, destructive operations or a trust boundary. New behavior, refactors and changes to skill or agent prompt files are not bug fixes: review them.

Compare `UNDERSTANDING` with the intended plan. A misunderstanding cannot be contested: rewrite the unclear part. For each finding, fix the plan, reject it with evidence from the code, or ask the user when it is a product decision. Invoke a fresh `yoda` only when the plan changes in substance beyond what the findings asked for: new or different files, behavior, interfaces, tests or verification. Fixes that apply a finding as stated, clarifications of a misunderstanding, and wording or naming edits need no new review; list them for the user as changes made after the review. Run at most two reviews per plan, including after edits the user asks for. Tell the user the verdict, any rejected findings, the changes made after the last review, and anything left unresolved.

## Implementation handoff

The main thread records one implementation profile per approved plan or independent package. Apply the first matching rule:

1. Use `obiwan-master` for high-risk changes (including authorization or trust boundaries), complex refactors or tightly coupled changes across components.
2. Use `obiwan-padawan` for bounded, mechanical edits with a known approach and focused checks.
3. Use `obiwan` as the default for routine features, bug fixes and other work.

Name the selected agent in the implementation handoff. If unavailable, report the missing profile without silently substituting another. All profiles follow the planned RED → GREEN slices, scoped verification, runtime checks and the same HANDOFF format. Keep the same owner for corrections. Do not start implementation during planning.

## Parallel implementation

When slices are independent, group them into work packages that share no files, including tests, fixtures, lockfiles and generated files. List each package's slices and owned files in the plan. Run any package installs the plan needs before launching packages. Give each package its own selected profile and launch independent packages together, at most three at once and within the client's available agent capacity. Each instance's prompt names its package, its slices and the files it owns; the Codex agent task name identifies the package. A package that shares a file with another, or needs another's result, runs after it.

When all packages return, run the full test suite, applicable broader checks and any runtime verification. Send a failure to the owning implementer and re-run before invoking `vader`. Merge the HANDOFF blocks into one: SCOPE and UNTRACKED as unions, other fields listed per package, with the main thread's full-suite and runtime results added to CHECKS and RUNTIME. Invoke `vader` with the merged block. On `REJECTED`, send each finding to the owning implementer, then re-run the full suite, re-merge and invoke `vader` again.

## Final implementation review

Before declaring the implementation complete, invoke `vader` from the main thread. Only the main thread can do this. Pass the HANDOFF block returned by the implementer. Do not paste the diff: `vader` reads it with git. `vader` reviews the code, not plan compliance. Before invoking it, check that the diff covers every planned slice, and send anything missing back to the owning implementer.

```text
HANDOFF
INTENT: <what the change does, and any behavior it deliberately changes or removes>
SCOPE: <task paths>
UNTRACKED: <task-owned untracked files, or none>
RED: <test command and observed failure, or n/a: reason>
GREEN: <test command and passing result, or n/a: reason>
CHECKS: <other checks run and their results>
RUNTIME: <live UI, device, CLI, or service check result, or n/a: reason>
BLOCKED_CHECKS: <blocked check and blocker, or none>
```

On `REJECTED`, send the findings back to the owning implementer, then invoke `vader` again with the updated HANDOFF block. On `BLOCKED`, fix what `vader` names (a missing HANDOFF field, or a diff it cannot read or finds empty) and invoke `vader` again. Report completion only for the diff `vader` last approved: any change after a review, including a fix for a minor finding, goes back to `vader`. After the second review, make no further changes; unless `vader` approved with no findings, report the verdict and any findings and ask the user how to proceed. A change the user directs starts a new count of two reviews.

If a required check is blocked by login, data, permissions, or unavailable runtime/device prerequisites, report that truthfully rather than claiming verification.
