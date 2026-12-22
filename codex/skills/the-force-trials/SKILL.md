---
name: "the-force-trials"
description: "Independent final-review guardrail for implemented software changes that were made without a prior implementation plan. Use after a bug fix, feature, refactor, configuration change, or other code change is complete—even small ones—when the-jedi-path was not used. Skip it for edits to human-facing docs, comments, or formatting only. Before reporting completion, require the vader agent to review the scoped diff and verification evidence."
---

# The Force Trials

Use this skill after implementation work completed without a prior implementation plan. It is independent of `the-jedi-path`: do not reconstruct a plan or impose planning steps retroactively.

## Codex reviewer invocation

Invoke the named Codex custom agent `vader`, using its TOML definition in `${CODEX_HOME:-~/.codex}/agents/`. Apply its `developer_instructions`, `model`, and `model_reasoning_effort`. If the client exposes only generic delegation, read that file and start a fresh subagent with those instructions and explicit model and effort; map effort to the client's supported parameter. Do not silently inherit different settings. If delegation or the configured model is unavailable, report the review as blocked and leave completion unapproved; do not impersonate Vader in the main thread.

## Final implementation review

Skip the review when the change touches only human-facing documentation (such as a README or changelog), code comments, or formatting, and changes no behavior or configuration. Skill and agent prompt files are behavior, not documentation. When you skip, say that the review was skipped and why.

Before declaring the implementation complete, invoke `vader` with this block. Do not paste the diff: `vader` reads it with git.

```text
HANDOFF
INTENT: <what the change does, and any behavior it deliberately changes or removes>
SCOPE: <task paths>
UNTRACKED: <task-owned untracked files, or none>
RED: <test command and observed failure, or n/a: reason>
GREEN: <test command and passing result, or n/a: reason>
CHECKS: <other checks run and their results>
BROWSER: <result, or n/a: reason>
BLOCKED_CHECKS: <blocked check and blocker, or none>
```

Keep unrelated pre-existing changes outside the reviewer scope. Resolve blocker and major findings, then invoke `vader` again. On `BLOCKED`, fix what `vader` names (a missing HANDOFF field, or a diff it cannot read or finds empty) and invoke `vader` again. Report completion only for the diff `vader` last approved: any change after a review, including a fix for a minor finding, goes back to `vader`. After the second review, make no further changes; unless `vader` approved with no findings, report the verdict and any findings and ask the user how to proceed. A change the user directs starts a new count of two reviews. Report blocked checks truthfully; do not claim verification that did not occur.
