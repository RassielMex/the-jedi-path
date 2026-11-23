import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const skill = readFileSync(new URL('skills/the-jedi-path/SKILL.md', root), 'utf8');
const debug = readFileSync(new URL('skills/disturbance-in-the-force/SKILL.md', root), 'utf8');
const forceTrials = readFileSync(new URL('skills/the-force-trials/SKILL.md', root), 'utf8');
const implementer = readFileSync(new URL('agents/obiwan.md', root), 'utf8');
const reviewer = readFileSync(new URL('agents/vader.md', root), 'utf8');

test('skill provides planning guardrails without prescribing a workflow', () => {
  assert.match(skill, /supplements Claude's normal planning process/i);
  assert.match(skill, /does not prescribe a planning workflow or implementation plan/i);
  assert.doesNotMatch(skill, /Present a concise plan using this structure/i);
});

test('guardrails require a RED then GREEN sequence for changed behavior', () => {
  assert.match(skill, /## TDD/);
  assert.match(skill, /\*\*RED:\*\*/);
  assert.match(skill, /\*\*GREEN:\*\*/);
  assert.match(skill, /expected failure/i);
});

test('guardrails require browser verification or an explicit reason', () => {
  assert.match(skill, /## Browser verification/);
  assert.match(skill, /State why browser verification is not applicable/i);
  assert.match(skill, /execution prerequisites/i);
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

test('grogu is a read-only, zero-context plan reviewer', () => {
  const grogu = readFileSync(new URL('agents/grogu.md', root), 'utf8');
  assert.match(grogu, /^name: grogu$/m);
  assert.match(grogu, /^tools: Read, Glob, Grep$/m);
  assert.match(grogu, /^model: sonnet$/m);
  assert.match(grogu, /^effort: high$/m);
  assert.match(grogu, /^omitClaudeMd: true$/m);
  assert.match(grogu, /UNDERSTANDING:/);
  assert.match(grogu, /VERDICT: READY \| GAPS/);
});

test('plans get a bounded grogu review before they are presented', () => {
  assert.match(skill, /## Plan review/);
  assert.match(skill, /invoke `grogu` with only the plan file's absolute path/i);
  assert.match(skill, /Skip this for a small fix with a proven cause and an obvious change, unless it touches authentication, authorization, data access, destructive operations or a trust boundary/i);
  assert.match(skill, /If `grogu` is unavailable, say so and present the plan unreviewed/i);
  assert.match(skill, /A misunderstanding cannot be contested/i);
  assert.match(skill, /After two rounds, stop and present the plan with the unresolved findings/i);
});

test('tests assert on small values so failing assertions stay cheap', () => {
  for (const text of [implementer, skill, debug]) {
    assert.match(text, /never pass DOM nodes or other large objects to equality assertions/i);
  }
  assert.match(reviewer, /equality assertions on DOM nodes or other large objects as MAJOR/);
});

test('reviewer is mandatory and read only', () => {
  assert.match(skill, /Final implementation review/i);
  assert.match(skill, /Before declaring the implementation complete, invoke `vader`/i);
  assert.match(reviewer, /Required final implementation reviewer/i);
  assert.match(reviewer, /model: fable/i);
  assert.match(reviewer, /effort: high/i);
  assert.match(reviewer, /Do not spawn agents, edit files, start servers, run tests, builds, package installation or network requests/i);
  assert.match(reviewer, /VERDICT: APPROVED \| REJECTED \| BLOCKED/);
});

test('obiwan implements supplied plans with Sonnet high and hands off to vader', () => {
  assert.match(implementer, /name: obiwan/i);
  assert.match(implementer, /model: sonnet/i);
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
  assert.match(forceTrials, /Resolve and re-review blocker or major findings/i);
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
  for (const field of ['SCOPE:', 'UNTRACKED:', 'RED:', 'GREEN:', 'CHECKS:', 'BROWSER:', 'BLOCKED_CHECKS:']) {
    assert.ok(block.includes(field), `HANDOFF has ${field}`);
  }
  assert.equal(handoffBlock(skill), block);
  assert.equal(handoffBlock(forceTrials), block);
  assert.equal(handoffBlock(reviewer), block);
});

test('main thread runs vader and bounds the review loop', () => {
  assert.match(implementer, /You cannot invoke `vader`/i);
  for (const text of [skill, forceTrials]) {
    assert.match(text, /do not paste the diff/i);
    assert.match(text, /On `BLOCKED`, supply the missing evidence/);
    assert.match(text, /After two `REJECTED` or `BLOCKED` review rounds, stop and ask the user/);
  }
  assert.match(skill, /send the findings back to `obiwan`/i);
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
  assert.match(reviewer, /Sessions and browser boundaries:/);
  assert.match(reviewer, /Sensitive data:/);
  assert.match(reviewer, /Configuration and dependencies:/);
  assert.match(reviewer, /Security regression coverage:/);
  assert.match(reviewer, /do not speculate or request secrets/i);
});

test('debug skill reproduces and proves causes before planning a fix', () => {
  assert.match(debug, /Do not change production code or keep test changes/i);
  assert.match(debug, /A throwaway reproduction test is allowed/i);
  assert.match(debug, /Reproduce before diagnosing/i);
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
