---
name: "disturbance-in-the-force"
description: "Evidence-first debugging for bugs, regressions, flaky failures, errors, or works-on-my-machine reports whose root cause is not proven. Reproduce and isolate the fault before proposing a fix, then summarize the evidence in the conversation. This skill diagnoses; use the-jedi-path separately when planning implementation."
---

# Disturbance in the Force

Use this skill when a reported bug has no proven cause. Establish evidence before proposing a fix. Do not change production code or keep test changes in this skill. A throwaway reproduction test is allowed; remove it, or report it as uncommitted, before concluding. It is diagnostic guidance, not a planning workflow.

## 1. Capture the symptom

Record only facts:

- actual behavior, including exact error text;
- expected behavior;
- affected environment, version or commit, role, data and browser where relevant;
- last known good version and frequency, if known.

Read project instructions, related code, recent changes and existing tests before asking questions. Ask only for missing reproduction steps, safe test data, relevant redacted logs or environment details. Never request credentials, tokens or one-time codes.

## 2. Reproduce before diagnosing

Find the smallest safe reproduction. Prefer, in order:

1. an existing failing test or CI result;
2. a focused unit or integration test;
3. a local request with the reported input;
4. a browser walkthrough for a user-visible bug;
5. documented environment differences such as a production build, locale, feature flag or data shape.

A reproduction is accepted only when it shows the reported symptom, not a merely similar failure. In a reproduction test, assert on booleans, strings or other small values; never pass DOM nodes or other large objects to equality assertions, because a failing assertion formats its actual value and that can exhaust memory. For intermittent bugs, state the observed failure count and total attempts. Keep the symptom, reproduction, evidence, hypotheses, and conclusion in the active conversation. Do not create a Markdown debug record or other artifact unless the user asks for one.

For browser reproduction, identify the start page, role, required data and each allowed mutation. The user performs login, 2FA, magic links and captchas. Stop and report a blocked reproduction when those prerequisites are unavailable.

## 3. Prove the root cause

Test one hypothesis at a time. Each hypothesis needs a prediction that could disprove it and a focused experiment. A plausible reading of code is not root-cause evidence.

Confirm the cause only when the experiment demonstrates the mechanism: forcing the suspected condition makes the fault appear, and removing it makes the fault disappear. Do not plan retries, sleeps, swallowed errors, longer timeouts or skipped tests as fixes unless the evidence proves that mechanism is the root cause.

If you cannot reproduce the symptom or confirm a cause, stop. Report the attempts, differences ruled out and the smallest evidence needed to continue. Do not propose a fix on a hunch.

## 4. Conclude the diagnosis

When the root cause is confirmed, summarize the mechanism, affected paths, and supporting experiment in the conversation. If implementation planning is requested, use the planning guidance already applicable to that work; do not create a separate handoff artifact.

For an unconfirmed cause, summarize the attempts, ruled-out differences, and smallest evidence needed to continue. Do not propose an implementation plan on a hunch.

## Report

Report the symptom, reproduction result, and confirmed root cause with evidence, or the remaining uncertainty. Never claim the bug is fixed: this skill diagnoses only.
