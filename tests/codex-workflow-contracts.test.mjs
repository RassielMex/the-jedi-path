import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, mkdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const edition = join(root, 'codex');
const names = ['the-jedi-path', 'the-force-trials', 'disturbance-in-the-force', 'transmit-to-coruscant'];
const expected = { palpatine: ['gpt-6.2-sol', 'xhigh'], yoda: ['gpt-6.2-astra', 'high'], 'obiwan-padawan': ['gpt-6-luna', 'medium'], obiwan: ['gpt-6.2-sol', 'medium'], 'obiwan-master': ['gpt-6.2-astra', 'high'], vader: ['gpt-6.3-astra', 'high'] };
const read = (path) => readFileSync(join(edition, path), 'utf8');
const agents = () => JSON.parse(execFileSync('python3', ['-c',
  'import json,pathlib,sys,tomllib; print(json.dumps({p.stem:tomllib.loads(p.read_text()) for p in pathlib.Path(sys.argv[1]).glob("*.toml")}))',
  join(edition, 'agents')], { encoding: 'utf8' }));

test('Codex agents parse as standalone TOML with the chosen identities and settings', () => {
  const parsed = agents();
  assert.deepEqual(Object.keys(parsed).sort(), Object.keys(expected).sort());
  for (const [name, [model, effort]] of Object.entries(expected)) {
    const agent = parsed[name];
    assert.equal(agent.name, name);
    assert.equal(agent.model, model);
    assert.equal(agent.model_reasoning_effort, effort);
    assert.ok(agent.description.length > 0);
    assert.ok(agent.developer_instructions.length > 0);
    for (const unsupported of ['tools', 'effort', 'omitClaudeMd', 'color', 'sandbox_mode', 'approval_policy']) {
      assert.equal(Object.hasOwn(agent, unsupported), false, `${name}: unsupported ${unsupported}`);
    }
  }
});

test('all four Codex skill identities survive adaptation without Claude runtime requirements', () => {
  for (const name of names) {
    const text = read(`skills/${name}/SKILL.md`);
    const metadata = text.split('---')[1];
    assert.match(metadata, new RegExp(`name: ["']?${name}["']?(?:\\r?\\n|$)`));
    assert.match(metadata, /description: .+/);
    assert.doesNotMatch(text, /Claude|Sonnet|Fable|omitClaudeMd|~\/\.claude|the Agent call/);
  }
});

const handoff = (text) => text.match(/```text\n(HANDOFF\n[\s\S]*?)\n```/)?.[1];
test('implementation and review producers and consumers share the HANDOFF protocol', () => {
  const parsed = agents();
  const texts = [parsed.obiwan.developer_instructions, parsed['obiwan-padawan'].developer_instructions,
    parsed['obiwan-master'].developer_instructions, parsed.vader.developer_instructions,
    read('skills/the-jedi-path/SKILL.md'), read('skills/the-force-trials/SKILL.md')];
  const block = handoff(texts[0]);
  assert.ok(block);
  assert.deepEqual(block.split('\n').slice(1).map(line => line.split(':')[0]),
    ['INTENT', 'SCOPE', 'UNTRACKED', 'RED', 'GREEN', 'CHECKS', 'RUNTIME', 'BLOCKED_CHECKS']);
  for (const text of texts.slice(1)) assert.equal(handoff(text), block);
});

test('Codex agent bodies and descriptions match the Claude prompts', () => {
  const parsed = agents();
  for (const name of ['palpatine', 'obiwan', 'obiwan-padawan', 'obiwan-master', 'vader']) {
    const [, head, body] = readFileSync(join(root, 'agents', `${name}.md`), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    assert.equal(parsed[name].developer_instructions.trim() === body.trim(), true, `${name} body`);
    assert.equal(parsed[name].description === head.match(/^description: (.*)$/m)[1], true, `${name} description`);
  }
  const plan = read('skills/the-jedi-path/SKILL.md');
  assert.equal(plan.includes('`vader` reviews the code, not plan compliance. Before invoking it, check that the diff covers every planned slice, and send anything missing back to the owning implementer.'), true);
  assert.equal(plan.includes('approved plan path'), false);
});

test('review contracts retain fresh Yoda input and two-review stopping conditions', () => {
  const parsed = agents();
  const plan = read('skills/the-jedi-path/SKILL.md');
  assert.match(plan, /fork_turns: "none"/);
  assert.match(plan, /only the absolute plan path as task input/);
  assert.match(parsed.yoda.developer_instructions, /no chat history/);
  assert.match(parsed.yoda.developer_instructions, /Mandatory Codex and project instructions still apply/);
  assert.match(plan, /Invoke a fresh `yoda` only when the plan changes in substance beyond what the findings asked for/);
  assert.match(plan, /Run at most two reviews per plan, including after edits the user asks for/);
  const reviewRule = (text) => text.split('\n').find((line) => line.startsWith('Compare `UNDERSTANDING`'));
  assert.ok(reviewRule(plan), 'Codex edition has the plan-review rule');
  assert.equal(reviewRule(plan), reviewRule(readFileSync(join(root, 'skills/the-jedi-path/SKILL.md'), 'utf8')), 'plan-review rule matches the Claude edition');
  for (const text of [plan, read('skills/the-force-trials/SKILL.md')]) {
    assert.match(text, /After the second review, make no further changes; unless `vader` approved with no findings/);
    assert.match(text, /any change after a review, including a fix for a minor finding, goes back to `vader`/);
    assert.match(text, /On `BLOCKED`, fix what `vader` names/);
  }
});

test('Codex delegation retries unavailable named agent types with a fresh generic agent', () => {
  const plan = read('skills/the-jedi-path/SKILL.md');
  const trials = read('skills/the-force-trials/SKILL.md');
  for (const [text, roles] of [[plan, ['palpatine', 'yoda', 'obiwan', 'vader']], [trials, ['vader']]]) {
    assert.match(text, /native custom-agent selector/);
    assert.match(text, /only generic delegation/);
    assert.match(text, /named type is unavailable/);
    assert.match(text, /even when the role is listed/);
    assert.match(text, /retry once/);
    assert.match(text, /default agent/);
    assert.match(text, /fork_turns: "none"/);
    assert.match(text, /matching TOML/);
    assert.match(text, /developer_instructions/);
    assert.match(text, /reasoning_effort/);
    assert.match(text, /same task input/);
    for (const role of roles) assert.match(text, new RegExp(`\\b${role}\\b`));
    assert.match(text, /Do not retry unrelated errors/);
    assert.match(text, /agent_type: "default"/);
    assert.match(text, /report the (required agent as unavailable|review as blocked)/);
  }
});

test('Codex evaluation cases have distinct IDs and the original scenario coverage', () => {
  for (const file of ['evals.json', 'the-force-trials-evals.json']) {
    const original = JSON.parse(readFileSync(join(root, 'evals', file), 'utf8'));
    const adapted = JSON.parse(read(`evals/${file}`));
    assert.deepEqual(adapted.evals.map(e => e.id), original.evals.map(e => e.id));
    assert.equal(new Set(adapted.evals.map(e => e.id)).size, adapted.evals.length);
    assert.doesNotMatch(JSON.stringify(adapted), /Claude|Fable|Sonnet/);
  }
});

test('Codex runtime verification contracts and eval IDs hold without tomllib', () => {
  const palpatine = read('agents/palpatine.toml');
  assert.match(palpatine, /applicable runtime checks/);
  assert.match(palpatine, /why runtime verification does not apply/);
  assert.doesNotMatch(palpatine, /applicable browser checks|why browser verification does not apply/);

  const texts = [
    read('agents/obiwan.toml'),
    read('agents/vader.toml'),
    read('skills/the-jedi-path/SKILL.md'),
    read('skills/the-force-trials/SKILL.md'),
  ];
  const block = handoff(texts[0]);
  assert.ok(block, 'obiwan.toml defines the HANDOFF block');
  assert.match(block, /^RUNTIME:/m);
  assert.doesNotMatch(block, /^BROWSER:/m);
  for (const text of texts.slice(1)) {
    assert.equal(handoff(text) === block, true);
  }

  const plan = read('skills/the-jedi-path/SKILL.md');
  assert.match(plan, /## Runtime verification/);
  assert.match(plan, /CHECKS and RUNTIME/);
  assert.doesNotMatch(plan, /## Browser verification|\bBROWSER:|CHECKS and BROWSER/);

  assert.equal(
    read('skills/disturbance-in-the-force/SKILL.md') === readFileSync(join(root, 'skills/disturbance-in-the-force/SKILL.md'), 'utf8'),
    true,
    'disturbance-in-the-force matches skills/disturbance-in-the-force/SKILL.md',
  );

  for (const raw of [readFileSync(join(root, 'evals/evals.json'), 'utf8'), read('evals/evals.json')]) {
    const ids = JSON.parse(raw).evals.map(e => e.id);
    assert.ok(ids.includes('runtime-visible-change'));
    assert.ok(ids.includes('non-web-surface-change'));
    assert.equal(ids.includes('browser-visible-change'), false);
  }
});

function installFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'jedi codex install '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const skills = join(dir, 'skills');
  const agentsDir = join(dir, 'agents');
  const run = (...extra) => spawnSync('python3', [join(edition, 'install.py'), '--skills-dir', skills,
    '--agents-dir', agentsDir, ...extra], { encoding: 'utf8' });
  return { dir, skills, agentsDir, run };
}

test('global installer creates all ten links and can be repeated safely', (t) => {
  const f = installFixture(t);
  const first = f.run();
  assert.equal(first.status, 0, first.stderr);
  for (const name of names) {
    assert.ok(lstatSync(join(f.skills, name)).isSymbolicLink());
    assert.equal(readlinkSync(join(f.skills, name)), join(edition, 'skills', name));
  }
  for (const name of Object.keys(expected)) {
    assert.equal(readlinkSync(join(f.agentsDir, `${name}.toml`)), join(edition, 'agents', `${name}.toml`));
  }
  assert.equal(f.run().status, 0);
});

test('installer preflight preserves conflicting files and creates no other destinations', (t) => {
  const f = installFixture(t);
  mkdirSync(f.agentsDir);
  const collision = join(f.agentsDir, 'vader.toml');
  writeFileSync(collision, 'user configuration');
  const result = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Conflict \(preserved\):/);
  assert.equal(readFileSync(collision, 'utf8'), 'user configuration');
  assert.equal(existsSync(f.skills), false);
  assert.equal(existsSync(join(f.agentsDir, 'yoda.toml')), false);
});

test('installer creates no links when either new profile conflicts', (t) => {
  for (const name of ['obiwan-padawan', 'obiwan-master']) {
    const f = installFixture(t);
    mkdirSync(f.agentsDir);
    const collision = join(f.agentsDir, `${name}.toml`);
    writeFileSync(collision, 'user configuration');
    const result = f.run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Conflict \(preserved\):/);
    assert.equal(existsSync(f.skills), false);
    assert.equal(existsSync(join(f.agentsDir, 'obiwan.toml')), false);
  }
});

test('installer treats dangling links as conflicts rather than overwriting them', (t) => {
  const f = installFixture(t);
  mkdirSync(f.skills);
  const collision = join(f.skills, names[0]);
  symlinkSync(join(f.dir, 'missing'), collision);
  const result = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Conflict \(preserved\):/);
  assert.equal(readlinkSync(collision), join(f.dir, 'missing'));
  assert.equal(existsSync(f.agentsDir), false);
});

test('installer dry run does not create destination directories', (t) => {
  const f = installFixture(t);
  const result = f.run('--dry-run');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(f.skills), false);
  assert.equal(existsSync(f.agentsDir), false);
});
