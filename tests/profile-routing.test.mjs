import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

for (const prefix of ['', 'codex/', 'antigravity/']) {
  test(`${prefix || 'Claude'} routes each package and its fixes to the selected profile`, () => {
    const skill = read(prefix + 'skills/the-jedi-path/SKILL.md');
    const handoff = skill.split('## Implementation handoff')[1];
    if (prefix === 'codex/') assert.match(skill, /selected role is absent from the selector/);
    assert.match(skill, /invokes `palpatine` to draft or revise/);
    assert.match(handoff, /first matching rule[\s\S]*1\. Use `obiwan-master`[\s\S]*2\. Use `obiwan-padawan`[\s\S]*3\. Use `obiwan`/);
    assert.match(handoff, /`obiwan-master`.*high-risk/);
    assert.match(handoff, /`obiwan-padawan`.*mechanical/);
    assert.match(handoff, /`obiwan`.*default/);
    assert.match(handoff, /each package its own selected profile/);
    assert.match(handoff, /On `REJECTED`, send each finding to the owning implementer/);
    assert.doesNotMatch(handoff, /back to `obiwan`/);
  });
}

test('manual scenarios exercise mixed profiles and consolidated review', () => {
  for (const prefix of ['', 'codex/']) {
    const cases = JSON.parse(read(prefix + 'evals/evals.json')).evals;
    const mixed = cases.find(item => item.id === 'mixed-profiles');
    assert.ok(mixed);
    const overlap = cases.find(item => item.id === 'mechanical-authorization');
    assert.match(overlap?.expected_output ?? '', /select `obiwan-master`/i);
    for (const name of ['obiwan-padawan', 'obiwan', 'obiwan-master', 'vader']) {
      assert.ok(mixed.expected_output.includes('`' + name + '`'), name);
    }
  }
});

test('Claude README upgrade preserves existing files and links and allows repeat installs', t => {
  const dest = mkdtempSync(join(tmpdir(), 'claude upgrade '));
  t.after(() => rmSync(dest, { recursive: true, force: true }));
  const agents = join(dest, 'agents');
  mkdirSync(agents);
  const file = join(agents, 'palpatine.md');
  const link = join(agents, 'obiwan-master.md');
  writeFileSync(file, 'custom');
  symlinkSync('missing.md', link);
  const script = read('README.md').split('```bash\n')[1].split('```')[0];
  const run = () => spawnSync('bash', ['-c', script], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, CLAUDE_CONFIG_DIR: dest },
  });
  assert.notEqual(run().status, 0);
  assert.equal(readFileSync(file, 'utf8'), 'custom');
  assert.equal(readlinkSync(link), 'missing.md');
  rmSync(file);
  rmSync(link);
  assert.equal(run().status, 0);
  assert.equal(run().status, 0);
  assert.equal(readFileSync(link, 'utf8') === read('agents/obiwan-master.md'), true);
});
