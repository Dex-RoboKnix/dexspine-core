// Tests for scripts/public-push-check.mjs (issue #71, phase 1).
// Every fixture is built by joining pieces, so this file never trips the check itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { check, CLASSES } from '../scripts/public-push-check.mjs';

const J = (...p) => p.join('');
const FIX = {
  'private-key': J('-----BEGIN ', 'RSA PRIVATE', ' KEY-----'),
  'api-token': J('ghp', '_', 'a'.repeat(36)),
  'payment-card': J('4111 ', '1111 ', '1111 ', '1111'),
  'bank-account': J('GB82 ', 'WEST ', '1234 ', '5698 ', '7654 ', '32'),
  'personal-email': J('jo.bloggs', '@', 'gmail', '.com'),
  'machine-name': J('DESKTOP', '-', 'AB12CD3'),
  'private-address': ['192', '168', '1', '20'].join('.'),
  'hardware': J('RTX', ' ', '4090'),
  'private-word': J('blue', 'heron', 'lane'),
};

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ppc-'));
  const g = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  g('init', '-q');
  g('config', 'user.name', 'Test');
  g('config', 'user.email', 'test@users.noreply.github.com');
  g('config', 'commit.gpgsign', 'false');
  const write = (f, s) => fs.writeFileSync(path.join(dir, f), s);
  const commit = msg => { g('add', '-A'); g('commit', '-q', '-m', msg); return g('rev-parse', '--short=7', 'HEAD').trim(); };
  return { dir, g, write, commit };
}

test('a clean repo passes', () => {
  const r = repo();
  r.write('a.md', 'nothing to see\n');
  r.commit('one');
  const out = check(r.dir);
  assert.equal(out.code, 0);
  assert.equal(out.open.length, 0);
});

test('each class is caught in the working tree, and no matched text is printed', () => {
  const r = repo();
  r.write('.privacy-patterns', FIX['private-word'] + '\n');
  r.write('.gitignore', '.privacy-patterns\n');
  const body = Object.entries(FIX).map(([, v]) => v).join('\n') + '\n';
  r.write('doc.md', body);
  r.write('.env', 'X=1\n');
  r.commit('all');
  const out = check(r.dir);
  assert.equal(out.code, 1);
  for (const cls of Object.keys(FIX)) assert.ok(out.open.some(k => k.startsWith(cls + '  doc.md:')), `missing ${cls}`);
  assert.ok(out.open.includes('secret-file  .env'));
  const printed = out.lines.join('\n');
  for (const v of Object.values(FIX)) assert.ok(!printed.includes(v), 'matched text leaked');
  assert.ok(!printed.includes('X=1'));
});

test('a tracked .privacy-patterns is itself a secret-file hit', () => {
  const r = repo();
  r.write('.privacy-patterns', 'word\n');
  r.commit('oops');
  assert.ok(check(r.dir).open.includes('secret-file  .privacy-patterns'));
});

test('history is scanned: a removed line is still caught', () => {
  const r = repo();
  r.write('a.md', FIX['api-token'] + '\n');
  const sha = r.commit('add');
  r.write('a.md', 'gone\n');
  r.commit('remove');
  const out = check(r.dir);
  assert.equal(out.code, 1);
  assert.ok(out.open.includes(`api-token  history ${sha} a.md`));
  assert.ok(!out.open.some(k => k.startsWith('api-token  a.md:')));
});

test('a non-noreply commit address is caught', () => {
  const r = repo();
  r.g('config', 'user.email', J('someone', '@', 'example', '.org'));
  r.write('a.md', 'x\n');
  const sha = r.commit('one');
  assert.ok(check(r.dir).open.includes(`commit-address  commit ${sha}`));
});

test('a cleared hit passes, and a stale clearance is reported', () => {
  const r = repo();
  r.write('a.md', FIX['private-address'] + '\n');
  const sha = r.commit('one');
  r.write('.public-push-clear', [
    `private-address a.md:1 J151`,
    `private-address history ${sha} a.md J151`,
    `hardware b.md:9 J152`,
  ].join('\n') + '\n');
  r.commit('clear');
  const out = check(r.dir);
  assert.equal(out.code, 0);
  assert.equal(out.cleared, 2);
  assert.deepEqual(out.stale, ['hardware  b.md:9']);
  assert.ok(out.lines.includes('stale-clearance  hardware  b.md:9'));
});

test('not the root of a git repo exits 2', () => {
  const r = repo();
  fs.mkdirSync(path.join(r.dir, 'sub'));
  assert.equal(check(path.join(r.dir, 'sub')).code, 2);
  assert.equal(check(fs.mkdtempSync(path.join(os.tmpdir(), 'ppc-none-'))).code, 2);
});

test('the class list names every class the spec lists', () => {
  assert.deepEqual([...CLASSES].sort(), [...Object.keys(FIX), 'secret-file', 'commit-address'].sort());
});

test('the standard rule doc and the script list the same classes', () => {
  const doc = fs.readFileSync(new URL('../docs/public-push-check.md', import.meta.url), 'utf8');
  const block = /<!-- classes:start -->([\s\S]*?)<!-- classes:end -->/.exec(doc)[1];
  const inDoc = [...block.matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]).sort();
  assert.deepEqual(inDoc, [...CLASSES].sort());
});
