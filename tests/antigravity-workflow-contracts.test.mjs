import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const parse = (text) => {
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const meta = {};
  let key;
  for (const line of head.split('\n')) {
    const item = line.match(/^ {2}- (.+)$/);
    if (item) {
      meta[key].push(item[1]);
      continue;
    }
    const [, name, value] = line.match(/^(\w+):(?: (.*))?$/);
    key = name;
    meta[key] = value ?? [];
  }
  return { meta, body };
};

const agent = (name) => parse(read(`antigravity/agents/${name}.md`));
const claudeAgent = (name) => parse(read(`agents/${name}.md`));

const yodaAdded = 'Your only file tool reads a file by its path; you cannot search or list the repository. Say in `UNDERSTANDING` that callers outside the files you read were not checked.';
const vaderAdded = 'Your file tool reads one file by its path and cannot search or list. Use the shell only for `git diff` and, to find callers or confirm a finding, read-only `git grep` or `git ls-files`. The user approves each command; if `git diff` is refused, return BLOCKED. Never write or edit a file.';

const agents = {
  palpatine: {
    model: 'pro',
    inheritMcp: 'false',
    commandExecutionPolicy: '"off"',
    tools: ['read_file', 'write_file', 'run_command', 'send_message'],
  },
  yoda: {
    model: 'pro',
    inheritMcp: 'false',
    tools: ['read_file', 'send_message'],
  },
  obiwan: {
    model: 'pro',
    tools: ['read_file', 'edit_file', 'write_file', 'run_command', 'manage_task', 'send_message'],
  },
  'obiwan-padawan': {
    model: 'flash',
    tools: ['read_file', 'edit_file', 'write_file', 'run_command', 'manage_task', 'send_message'],
  },
  'obiwan-master': {
    model: 'pro',
    tools: ['read_file', 'edit_file', 'write_file', 'run_command', 'manage_task', 'send_message'],
  },
  vader: {
    model: 'pro',
    inheritMcp: 'false',
    commandExecutionPolicy: '"off"',
    tools: ['read_file', 'run_command', 'manage_task', 'send_message'],
  },
};

test('plugin.json names the plugin with a semver version', () => {
  const plugin = JSON.parse(read('antigravity/plugin.json'));
  assert.equal(plugin.name, 'the-jedi-path');
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
});

test('agents are exactly six roles with the planned frontmatter', () => {
  const files = readdirSync(new URL('antigravity/agents/', root)).sort();
  assert.deepEqual(files, ['obiwan-master.md', 'obiwan-padawan.md', 'obiwan.md', 'palpatine.md', 'vader.md', 'yoda.md']);
  for (const [name, expected] of Object.entries(agents)) {
    const { meta } = agent(name);
    const claude = claudeAgent(name).meta;
    const wanted = {
      name: claude.name,
      description: claude.description,
      mainAgent: 'false',
      subagent: 'true',
      ...expected,
    };
    assert.deepEqual(Object.keys(meta).sort(), Object.keys(wanted).sort(), name);
    for (const [key, value] of Object.entries(wanted)) {
      assert.deepEqual(meta[key], value, `${name} ${key}`);
    }
  }
  assert.equal(agent('obiwan-padawan').meta.model, 'flash');
  assert.equal(agent('obiwan').meta.model, 'pro');
  assert.equal(agent('obiwan-master').meta.model, 'pro');
  assert.match(agent('palpatine').body, /write or revise only the supplied absolute plan file path/i);
  for (const name of ['yoda', 'vader']) {
    const { tools } = agent(name).meta;
    assert.equal(tools.includes('edit_file') || tools.includes('write_file'), false, name);
  }
});

test('agent bodies are the Claude bodies plus the planned paragraphs', () => {
  const yoda = agent('yoda').body;
  assert.equal(yoda.includes(`${yodaAdded}\n\n`), true, 'yoda has its added paragraph');
  assert.equal(yoda.replace(`${yodaAdded}\n\n`, '') === claudeAgent('yoda').body, true, 'yoda body');
  assert.equal(yoda.trim().split('\n\n')[1] === yodaAdded, true, 'yoda paragraph position');
  for (const name of ['obiwan', 'obiwan-padawan', 'obiwan-master']) {
    assert.equal(agent(name).body === claudeAgent(name).body, true, `${name} body`);
  }

  const planner = agent('palpatine').body;
  assert.match(planner, /Use the shell only for approved, read-only repository inspection/);
  assert.match(planner, /Do not spawn agents/);

  const { body } = agent('vader');
  const paragraphs = body.trim().split('\n\n');
  const at = paragraphs.findIndex((paragraph) => paragraph.startsWith('Review only the supplied scope'));
  assert.equal(paragraphs[at + 1] === vaderAdded, true, 'vader tools paragraph position');
  assert.equal(body.replace(`${vaderAdded}\n\n`, '') === claudeAgent('vader').body, true, 'vader body');
});

const skill = (name) => read(`antigravity/skills/${name}/SKILL.md`);
const handoffBlock = (text) => text.match(/```text\nHANDOFF\n[\s\S]*?```/)?.[0];
const ownSkills = ['the-jedi-path', 'the-force-trials'];
const runningVader = [
  'Call `vader` with `invoke_subagent` by name, in workspace `inherit`, with the filled HANDOFF block as its whole prompt. Start a new `vader` for every review; never message an earlier one. Its agent file sets the model; do not override it. The session asks before each shell command `vader` runs.',
  'The review is `BLOCKED`, never approved, if `vader` cannot be run or returns no `VERDICT:` line. Do not review in the main thread.',
].join('\n\n');

test('obiwan, vader and the skills share one HANDOFF block', () => {
  const block = handoffBlock(read('skills/the-jedi-path/SKILL.md'));
  assert.ok(block, 'the Claude skill defines the HANDOFF block');
  for (const name of ownSkills) assert.equal(handoffBlock(skill(name)) === block, true, name);
  for (const name of ['obiwan', 'vader']) assert.equal(handoffBlock(agent(name).body) === block, true, name);
});

test('skills keep the UNDERSTANDING comparison and the review bound', () => {
  const compare = (text) => text.split('\n').find((line) => line.startsWith('Compare `UNDERSTANDING`'));
  const line = compare(read('skills/the-jedi-path/SKILL.md'));
  assert.ok(line, 'the Claude skill has the line');
  assert.equal(compare(skill('the-jedi-path')) === line, true);
  for (const name of ownSkills) {
    assert.equal(skill(name).includes('After the second review, make no further changes; unless `vader` approved with no findings, report the verdict and any findings and ask the user how to proceed.'), true, name);
    assert.equal(skill(name).includes('On `BLOCKED`, fix what `vader` names'), true, name);
  }
});

test('the-jedi-path skill requires runtime verification instead of browser-only checks', () => {
  const text = skill('the-jedi-path');
  assert.match(text, /## Runtime verification/);
  assert.match(text, /CHECKS and RUNTIME/);
  assert.doesNotMatch(text, /## Browser verification|\bBROWSER:|CHECKS and BROWSER/);
});

test('skills say how to run vader', () => {
  for (const name of ownSkills) assert.equal(skill(name).includes(runningVader), true, name);
  const files = [
    ...Object.keys(agents).map((name) => `antigravity/agents/${name}.md`),
    ...ownSkills.map((name) => `antigravity/skills/${name}/SKILL.md`),
  ];
  for (const file of files) {
    const found = read(file).match(/unplanned: no plan|approved plan path/)?.[0] ?? '';
    assert.equal(found, '', file);
  }
  assert.equal(skill('the-jedi-path').includes('`vader` reviews the code, not plan compliance. Before invoking it, check that the diff covers every planned slice, and send anything missing back to the owning implementer.'), true);
});

test('agents and own skills carry no Claude-only wording', () => {
  const files = [
    ...Object.keys(agents).map((name) => `antigravity/agents/${name}.md`),
    ...ownSkills.map((name) => `antigravity/skills/${name}/SKILL.md`),
  ];
  for (const file of files) {
    const found = read(file).match(/Claude|Sonnet|Fable|omitClaudeMd|the Agent call|dangerously/)?.[0] ?? '';
    assert.equal(found, '', file);
  }
});

test('shared skills are real copies of the root skills', () => {
  for (const name of ['disturbance-in-the-force', 'transmit-to-coruscant']) {
    // The runtime loader skips symlinked skill directories, so these must be copies.
    // No trailing slash: lstat on "path/" follows a symlink and would hide it.
    const entry = new URL(`antigravity/skills/${name}`, root);
    assert.equal(lstatSync(entry).isSymbolicLink(), false, `${name} is not a symlink`);
    assert.equal(lstatSync(entry).isDirectory(), true, `${name} is a real directory`);
    assert.equal(readdirSync(entry).join(','), 'SKILL.md', name);
    const same = readFileSync(new URL(`antigravity/skills/${name}/SKILL.md`, root)).equals(readFileSync(new URL(`skills/${name}/SKILL.md`, root)));
    assert.equal(same, true, `${name} matches skills/${name}/SKILL.md`);
  }
});

const hasAgy = spawnSync('agy', ['--version']).status === 0;

test('agy accepts the plugin', { skip: !hasAgy && 'agy is not available' }, (t) => {
  // A temporary HOME keeps the validator away from the user's ~/.gemini.
  const home = mkdtempSync(join(tmpdir(), 'agy-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const result = spawnSync('agy', ['plugin', 'validate', fileURLToPath(new URL('antigravity', root)), '--strict'], {
    encoding: 'utf8',
    env: { ...process.env, HOME: home },
  });
  const output = `${result.stdout}${result.stderr}`;
  assert.equal(result.status, 0, output);
  assert.match(output, /skills 4 · agents 6/);
});

test('agy loads all four skills', { skip: !hasAgy && 'agy is not available' }, (t) => {
  const home = mkdtempSync(join(tmpdir(), 'agy-home-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const plugins = join(home, '.gemini', 'config', 'plugins');
  mkdirSync(plugins, { recursive: true });
  symlinkSync(fileURLToPath(new URL('antigravity', root)), join(plugins, 'the-jedi-path'));
  const result = spawnSync('agy', ['plugin', 'list', '--json'], { encoding: 'utf8', env: { ...process.env, HOME: home } });
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const plugin = JSON.parse(result.stdout).find((p) => p.name === 'the-jedi-path');
  const skills = [...(plugin?.skills ?? [])].sort().join(',');
  assert.equal(skills, 'disturbance-in-the-force,the-force-trials,the-jedi-path,transmit-to-coruscant', result.stdout);
});
