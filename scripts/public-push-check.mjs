#!/usr/bin/env node
// Public-push check (DexSpine standard rule, issue #71). Run before any public push:
//   node scripts/public-push-check.mjs [repo]
// Scans tracked files, every line added in any commit reachable from any ref, and commit addresses.
// Prints "<class>  <place>" only, never the matched text.
// Exit 0: clean, or every hit cleared. Exit 1: an uncleared hit. Exit 2: not the root of a git repo.
// Clearances: .public-push-clear (committed), one line per hit: "<class> <place> <journal ref>".
// Private words: .privacy-patterns (never committed), one word or phrase per line.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CLASSES = [
  'secret-file', 'private-key', 'api-token', 'payment-card', 'bank-account', 'personal-email',
  'machine-name', 'private-address', 'hardware', 'private-word', 'commit-address',
];

const SECRET_FILE = /(^|\/)(\.env(\..*)?|\.privacy-patterns|id_rsa|id_ed25519|id_ecdsa|credentials(\.[a-z]+)?|[^/]*\.(pem|key|p12|pfx|crt|cer))$/i;
const NOREPLY = /@users\.noreply\.github\.com$|^noreply@github\.com$|^noreply@anthropic\.com$/i;

const luhn = digits => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
};
const ibanOk = raw => {
  const s = raw.replace(/\s/g, '').toUpperCase();
  if (s.length < 15 || s.length > 34) return false;
  const moved = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of moved) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
};

// Each rule: [class, test(line) -> boolean]
const RULES = [
  ['private-key', l => /-{5}BEGIN [A-Z ]*PRIVATE KEY-{5}/.test(l)],
  ['api-token', l => /sk-ant-[A-Za-z0-9_-]{20,}|\bsk-(proj-)?[A-Za-z0-9]{32,}|\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{35}|\b(AKIA|ASIA)[0-9A-Z]{16}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}/.test(l)],
  ['payment-card', l => (l.match(/\b\d{4}(?:[ -]\d{4}){2}[ -]\d{1,7}\b/g) || []).some(m => { const d = m.replace(/\D/g, ''); return d.length >= 13 && d.length <= 19 && luhn(d); })],
  ['bank-account', l => (l.match(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g) || []).some(ibanOk)],
  ['personal-email', l => /[A-Za-z0-9._%+-]+@(gmail|googlemail|me|icloud|mac|hotmail|outlook|live|msn|yahoo|aol|proton|protonmail|gmx)\.[a-z.]{2,6}\b/i.test(l)],
  ['machine-name', l => /\b(DESKTOP|LAPTOP|WIN)-[A-Z0-9]{6,8}\b|\b[A-Za-z0-9-]+s-(MacBook|iMac|Mac-mini)(-[A-Za-z0-9]+)?(\.local)?\b/.test(l)],
  ['private-address', l => /\b(10\.(?:\d{1,3}\.){2}\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/.test(l)],
  ['hardware', l => /\b(i[3579]-\d{4,5}[A-Z]{0,2}|Ryzen [3579] \d{4}[A-Z0-9]{0,3}|(RTX|GTX) ?\d{3,4}( ?Ti)?|Radeon RX ?\d{3,4}( ?XT)?|Apple M[1-9]( Pro| Max| Ultra)?)\b/.test(l)],
];

export function scanText(text, privateWords = []) {
  const found = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const [cls, test] of RULES) if (test(line)) found.push([cls, i + 1]);
    const low = line.toLowerCase();
    if (privateWords.some(w => low.includes(w))) found.push(['private-word', i + 1]);
  });
  return found;
}

const isBinary = buf => buf.subarray(0, 8000).includes(0);

export function check(repo) {
  const root = path.resolve(repo);
  const git = (...a) => execFileSync('git', ['-C', root, '-c', 'core.quotepath=off', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
  let top = '';
  try { top = git('rev-parse', '--show-toplevel').trim(); } catch { /* not a repo */ }
  if (!top || path.resolve(top).toLowerCase() !== root.toLowerCase()) return { code: 2, lines: [`not the root of a git repo: ${root}`] };

  const pp = path.join(root, '.privacy-patterns');
  const privateWords = fs.existsSync(pp)
    ? fs.readFileSync(pp, 'utf8').split(/\r?\n/).map(s => s.trim().toLowerCase()).filter(s => s && !s.startsWith('#'))
    : [];

  const hits = new Map(); // key "<class>  <place>" -> {cls, place}
  const add = (cls, place) => hits.set(`${cls}  ${place}`, { cls, place });

  // 1. Tracked files in the working tree.
  for (const f of git('ls-files').split('\n').filter(Boolean)) {
    if (SECRET_FILE.test(f)) { add('secret-file', f); continue; }
    const abs = path.join(root, f);
    if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) continue;
    const buf = fs.readFileSync(abs);
    if (isBinary(buf)) continue;
    for (const [cls, n] of scanText(buf.toString('utf8'), privateWords)) add(cls, `${f}:${n}`);
  }

  // 2. History: every line added in any commit reachable from any ref.
  let log = '';
  try { log = git('log', '--all', '-p', '--no-color', '--no-ext-diff', '--format=@@commit %h', '--unified=0'); } catch { /* no commits yet */ }
  let sha = '', file = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('@@commit ')) { sha = line.slice(9).trim().slice(0, 7); continue; }
    if (line.startsWith('+++ ')) { file = line.startsWith('+++ b/') ? line.slice(6) : ''; if (file && SECRET_FILE.test(file)) add('secret-file', `history ${sha} ${file}`); continue; }
    if (line.startsWith('+') && file) {
      for (const [cls] of scanText(line.slice(1), privateWords)) add(cls, `history ${sha} ${file}`);
    }
  }

  // 3. Commit addresses.
  let meta = '';
  try { meta = git('log', '--all', '--format=%h %ae%n%h %ce'); } catch { /* no commits yet */ }
  for (const row of meta.split('\n').filter(Boolean)) {
    const [h, email] = row.split(' ');
    if (email && !NOREPLY.test(email)) add('commit-address', `commit ${h.slice(0, 7)}`);
  }

  // Clearances.
  const cf = path.join(root, '.public-push-clear');
  const clear = new Map();
  if (fs.existsSync(cf)) {
    for (const raw of fs.readFileSync(cf, 'utf8').split(/\r?\n/)) {
      const t = raw.trim();
      if (!t || t.startsWith('#')) continue;
      const parts = t.split(/\s+/);
      if (parts.length < 3) continue;
      const cls = parts[0], ref = parts[parts.length - 1], place = parts.slice(1, -1).join(' ');
      clear.set(`${cls}  ${place}`, ref);
    }
  }

  const open = [...hits.keys()].filter(k => !clear.has(k)).sort();
  const cleared = [...hits.keys()].filter(k => clear.has(k)).length;
  const stale = [...clear.keys()].filter(k => !hits.has(k)).sort();
  const lines = [...open, ...stale.map(k => `stale-clearance  ${k}`)];
  lines.push(`${open.length} open hit(s), ${cleared} cleared, ${stale.length} stale clearance(s).${open.length ? ' Do not push.' : ''}`);
  return { code: open.length ? 1 : 0, lines, open, cleared, stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = check(process.argv[2] || process.cwd());
  console.log(r.lines.join('\n'));
  process.exit(r.code);
}
