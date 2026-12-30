import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const skill = readFileSync(new URL('skills/the-jedi-path/SKILL.md', root), 'utf8');
const debug = readFileSync(new URL('skills/disturbance-in-the-force/SKILL.md', root), 'utf8');
const forceTrials = readFileSync(new URL('skills/the-force-trials/SKILL.md', root), 'utf8');
const implementer = readFileSync(new URL('agents/obiwan.md', root), 'utf8');
const reviewer = readFileSync(new URL('agents/vader.md', root), 'utf8');

test('Claude defines all six roles with the planned identities and model settings', () => {
  const expected = {
    palpatine: ['opus', 'high'], yoda: ['opus', 'high'],
    'obiwan-padawan': ['haiku', 'medium'], obiwan: ['claude-sonnet-5-6', 'high'],
    'obiwan-master': ['opus', 'high'], vader: ['fable', 'xhigh'],
  };
  assert.deepEqual(readdirSync(new URL('agents/', root)).sort(), Object.keys(expected).map((n) => `${n}.md`).sort());
  for (const [name, [model, effort]] of Object.entries(expected)) {
    const text = readFileSync(new URL(`agents/${name}.md`, root), 'utf8');
    assert.match(text, new RegExp(`^name: ${name}$`, 'm'));
    assert.match(text, new RegExp(`^model: ${model}$`, 'm'));
    assert.match(text, new RegExp(`^effort: ${effort}$`, 'm'));
  }
});

test('all three implementers share the HANDOFF protocol and Palpatine is planning-only', () => {
  const blocks = ['obiwan', 'obiwan-padawan', 'obiwan-master'].map((name) => {
    const text = readFileSync(new URL(`agents/${name}.md`, root), 'utf8');
    return text.match(/```text\nHANDOFF\n[\s\S]*?```/)?.[0];
  });
  assert.ok(blocks[0]);
  assert.equal(blocks[1], blocks[0]);
  assert.equal(blocks[2], blocks[0]);
  for (const path of ['agents/palpatine.md', 'antigravity/agents/palpatine.md']) {
    const text = readFileSync(new URL(path, root), 'utf8');
    assert.match(text, /You are the planner\./i);
    assert.match(text, /do not .* begin implementation/i);
    assert.match(text, /write or revise only the supplied absolute plan file path/i);
  }
});

test('skill provides planning guardrails without prescribing a workflow', () => {
  assert.match(skill, /supplements Claude's normal planning process/i);
  assert.match(skill, /does not prescribe a planning workflow or implementation plan/i);
  assert.doesNotMatch(skill, /Present a concise plan using this structure/i);
  assert.match(skill, /including changes to skill or agent prompt files and plans written in plan mode/);
});

test('guardrails require a RED then GREEN sequence for changed behavior', () => {
  assert.match(skill, /## TDD/);
  assert.match(skill, /\*\*RED:\*\*/);
  assert.match(skill, /\*\*GREEN:\*\*/);
  assert.match(skill, /expected failure/i);
});

test('guardrails require runtime verification or an explicit reason', () => {
  assert.match(skill, /## Runtime verification/);
  assert.match(skill, /web UI in a browser, mobile app on a simulator or device, desktop or TUI app, CLI command, or live API\/service/i);
  assert.match(skill, /State why runtime verification is not applicable/i);
  assert.match(skill, /execution prerequisites/i);
  assert.doesNotMatch(skill, /## Browser verification/);
});

test('guardrails retain security and evidence concerns', () => {
  assert.match(skill, /security decisions relevant to the change/i);
  assert.match(skill, /Authentication, authorization, data access, destructive operations and trust-boundary changes require explicit security and acceptance decisions/);
  assert.match(skill, /root-cause evidence before proposing a fix/i);
});

test('plans identify obiwan as the implementation agent', () => {
  assert.match(skill, /`obiwan`/i);
  assert.match(skill, /implement/i);
});

test('yoda is a read-only, zero-context plan reviewer', () => {
  const yoda = readFileSync(new URL('agents/yoda.md', root), 'utf8');
  assert.match(yoda, /^name: yoda$/m);
  assert.match(yoda, /^tools: Read, Glob, Grep$/m);
  assert.match(yoda, /^model: opus$/m);
  assert.match(yoda, /^effort: high$/m);
  assert.match(yoda, /^omitClaudeMd: true$/m);
  assert.match(yoda, /UNDERSTANDING:/);
  assert.match(yoda, /VERDICT: READY \| GAPS/);
  assert.doesNotMatch(yoda, /no more than five findings/i);
  assert.doesNotMatch(yoda, /non-trivial/i);
});

test('plans get a bounded yoda review before they are presented', () => {
  assert.match(skill, /## Plan review/);
  assert.match(skill, /invoke `yoda` with only the plan file's absolute path/i);
  assert.match(skill, /Skip this only for a bug fix with a proven cause and an obvious change, unless it touches authentication, authorization, data access, destructive operations or a trust boundary/i);
  assert.match(skill, /New behavior, refactors and changes to skill or agent prompt files are not bug fixes: review them/);
  assert.match(skill, /If `yoda` is unavailable, say so and present the plan unreviewed/i);
  assert.match(skill, /A misunderstanding cannot be contested/i);
  assert.match(skill, /Invoke a fresh `yoda` only when the plan changes in substance beyond what the findings asked for: new or different files, behavior, interfaces, tests or verification/);
  assert.match(skill, /Fixes that apply a finding as stated, clarifications of a misunderstanding, and wording or naming edits need no new review; list them for the user as changes made after the review/);
  assert.match(skill, /Run at most two reviews per plan, including after edits the user asks for/);
  assert.match(skill, /Tell the user the verdict, any rejected findings, the changes made after the last review, and anything left unresolved/);
  assert.doesNotMatch(skill, /A change the user asks for starts a new count/);
});

test('independent packages run in parallel obiwan instances with one vader review', () => {
  const yoda = readFileSync(new URL('agents/yoda.md', root), 'utf8');
  assert.match(skill, /## Parallel implementation/);
  assert.match(skill, /work packages that share no files/i);
  assert.match(skill, /Run any package installs the plan needs before launching packages/);
  assert.match(skill, /Each instance's prompt names its package, its slices and the files it owns; the Agent call's description carries the package name/);
  assert.match(skill, /at most three at once/i);
  assert.match(skill, /run the full test suite, applicable broader checks and any runtime verification/);
  assert.match(skill, /Send a failure to the owning implementer and re-run before invoking `vader`/);
  assert.match(skill, /other fields listed per package, with the main thread's full-suite and runtime results added to CHECKS and RUNTIME/);
  assert.match(implementer, /leave the full suite, repository-wide formatters, package installs and runtime verification to the main thread/);
  assert.match(skill, /Invoke `vader` with the merged block/);
  assert.match(skill, /send anything missing back to the owning implementer\./);
  assert.match(skill, /send each finding to the owning implementer, then re-run the full suite, re-merge and invoke `vader` again/);
  assert.match(implementer, /When your prompt assigns you a work package, other Obiwan profiles may be working in the same tree/);
  assert.match(implementer, /Edit only the files your package owns/);
  assert.match(implementer, /Run only your package's targeted tests/);
  assert.match(implementer, /Never run `git stash`, `git checkout`, `git switch`, `git restore`, `git reset` or `git clean`/);
  assert.match(yoda, /packages that run at the same time share no file and do not depend on each other, and that any package that does is sequenced after the one it needs/);
});

test('tests assert on small values so failing assertions stay cheap', () => {
  for (const text of [implementer, skill, debug]) {
    assert.match(text, /never pass UI trees or nodes \(such as DOM nodes or component trees\), full payloads, or other large objects to equality assertions/i);
  }
  assert.match(reviewer, /equality assertions on UI trees or nodes \(such as DOM nodes or component trees\), full payloads, or other large objects as MAJOR/);
});

test('reviewer is mandatory and read only', () => {
  assert.match(skill, /Final implementation review/i);
  assert.match(skill, /Before declaring the implementation complete, invoke `vader`/i);
  assert.match(reviewer, /Required final code reviewer/i);
  assert.match(reviewer, /model: fable/i);
  assert.match(reviewer, /^effort: xhigh$/m);
  assert.match(reviewer, /Do not spawn agents, edit files, start servers, run tests, builds, package installation or network requests/i);
  assert.match(reviewer, /VERDICT: APPROVED \| REJECTED \| BLOCKED/);
  assert.match(reviewer, /List every blocker and major finding, then any minor findings, most severe first/);
  assert.doesNotMatch(reviewer, /no more than five findings/i);
});

test('vader reviews code, not plan compliance', () => {
  assert.match(reviewer, /## Code checks/);
  assert.match(reviewer, /\*\*Correctness:\*\*/);
  assert.match(reviewer, /\*\*Missing guards:\*\*/);
  assert.match(reviewer, /\*\*Test coverage:\*\*/);
  assert.match(reviewer, /\*\*Flaky tests:\*\*/);
  assert.match(reviewer, /Do not judge whether a plan was followed or finished/);
  assert.match(reviewer, /Return `BLOCKED` only when/);
  assert.match(reviewer, /the scoped diff is empty/);
  assert.match(reviewer, /accept it if the reason holds/);
  assert.match(reviewer, /a failing check, a flaky test, changed behavior with no test/);
  assert.doesNotMatch(reviewer, /approved plan/);
  assert.doesNotMatch(reviewer, /inline test list/);
  assert.doesNotMatch(reviewer, /plan path/);
  assert.match(skill, /check that the diff covers every planned slice/);
});

test('obiwan implements supplied plans with Sonnet 5.6 high and hands off to vader', () => {
  assert.match(implementer, /name: obiwan/i);
  assert.match(implementer, /^model: claude-sonnet-5-6$/m);
  assert.match(implementer, /effort: high/i);
  assert.match(implementer, /RED/i);
  assert.match(implementer, /GREEN/i);
  assert.match(implementer, /`vader`/i);
  assert.match(implementer, /unrelated/i);
});

test('the-force-trials independently requires final review for unplanned implementation', () => {
  assert.match(forceTrials, /name: "the-force-trials"/i);
  assert.match(forceTrials, /without a prior implementation plan/i);
  assert.match(forceTrials, /Before declaring the implementation complete, invoke `vader`/i);
  assert.match(forceTrials, /Resolve blocker and major findings, then invoke `vader` again/);
});

test('the-force-trials skips review for non-behavioral edits', () => {
  assert.match(forceTrials, /Skip the review when the change touches only human-facing documentation/i);
  assert.match(forceTrials, /say that the review was skipped and why/i);
  assert.match(forceTrials, /Skill and agent prompt files are behavior, not documentation/);
  assert.doesNotMatch(forceTrials, /even for small changes/i);
});

const handoffBlock = (text) => text.match(/```text\nHANDOFF\n[\s\S]*?```/)?.[0];

test('obiwan, both skills and vader share one HANDOFF block', () => {
  const block = handoffBlock(implementer);
  assert.ok(block, 'obiwan defines the HANDOFF block');
  for (const field of ['INTENT:', 'SCOPE:', 'UNTRACKED:', 'RED:', 'GREEN:', 'CHECKS:', 'RUNTIME:', 'BLOCKED_CHECKS:']) {
    assert.ok(block.includes(field), `HANDOFF has ${field}`);
  }
  assert.ok(!block.includes('BROWSER:'), 'HANDOFF does not define BROWSER:');
  assert.equal(handoffBlock(skill), block);
  assert.equal(handoffBlock(forceTrials), block);
  assert.equal(handoffBlock(reviewer), block);
});

test('main thread runs vader and bounds the review loop', () => {
  assert.match(implementer, /You cannot invoke `vader`/i);
  for (const text of [skill, forceTrials]) {
    assert.match(text, /do not paste the diff/i);
    assert.match(text, /On `BLOCKED`, fix what `vader` names \(a missing HANDOFF field, or a diff it cannot read or finds empty\) and invoke `vader` again/);
    assert.match(text, /Report completion only for the diff `vader` last approved: any change after a review, including a fix for a minor finding, goes back to `vader`/);
    assert.match(text, /After the second review, make no further changes; unless `vader` approved with no findings, report the verdict and any findings and ask the user how to proceed/);
    assert.match(text, /A change the user directs starts a new count of two reviews/);
  }
  assert.match(skill, /send the findings back to the owning implementer/i);
});

test('reviewer falls back when the repository has no commits', () => {
  assert.match(reviewer, /git diff HEAD -- <task paths>/);
  assert.match(reviewer, /If `HEAD` does not exist/);
  assert.match(reviewer, /git diff --cached -- <task paths>` and `git diff -- <task paths>/);
});

test('reviewer performs concrete, scope-limited security checks', () => {
  assert.match(reviewer, /## Security checks/);
  assert.match(reviewer, /concrete, evidenced risk/i);
  assert.match(reviewer, /Access control:/);
  assert.match(reviewer, /Untrusted input:/);
  assert.match(reviewer, /command, or template injection/);
  assert.match(reviewer, /deep links, URL schemes or IPC messages/);
  assert.match(reviewer, /Sessions and client boundaries:/);
  assert.match(reviewer, /keychain\/keystore/);
  assert.match(reviewer, /Sensitive data:/);
  assert.match(reviewer, /Configuration and dependencies:/);
  assert.match(reviewer, /entitlement, or OS\/app permission/);
  assert.match(reviewer, /Security regression coverage:/);
  assert.match(reviewer, /do not speculate or request secrets/i);
});

test('debug skill reproduces and proves causes before planning a fix', () => {
  assert.match(debug, /Do not change production code or keep test changes/i);
  assert.match(debug, /A throwaway reproduction test is allowed/i);
  assert.match(debug, /Reproduce before diagnosing/i);
  assert.match(debug, /local command, function call, or service request/);
  assert.match(debug, /target runtime or UI \(such as a browser, mobile simulator\/device, desktop or TUI app, or CLI\)/);
  assert.match(debug, /entry point \(page, screen, command, or endpoint\)/);
  assert.doesNotMatch(debug, /For browser reproduction, identify the start page/);
  assert.match(debug, /one hypothesis at a time/i);
  assert.match(debug, /A plausible reading of code is not root-cause evidence/i);
  assert.match(debug, /Do not propose a fix on a hunch/i);
});

test('debug skill keeps evidence in conversation without creating a handoff artifact', () => {
  assert.match(debug, /in the active conversation/i);
  assert.match(debug, /Do not create a Markdown debug record or other artifact unless the user asks/i);
  assert.match(debug, /do not create a separate handoff artifact/i);
  assert.match(debug, /this skill diagnoses only/i);
});
