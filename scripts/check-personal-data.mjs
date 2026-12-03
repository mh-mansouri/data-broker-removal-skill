#!/usr/bin/env node
// Looks for personal data before anything is committed or pushed. Needs Node 18+, no packages.
//
//   node scripts/check-personal-data.mjs               every file git would include
//   node scripts/check-personal-data.mjs --staged      what is about to be committed (pre-commit hook)
//   node scripts/check-personal-data.mjs --message F   a commit message (commit-msg hook)
//   node scripts/check-personal-data.mjs --history     every commit: content, author and message
//   node scripts/check-personal-data.mjs --unpushed    the same, only commits not on a remote (pre-push hook)
//
// Exit code: 0 = clean, 1 = something found, 2 = the check could not run.
// Found values are masked, so the output can be shared.
// It can't recognise every name or address. Put your own in private/blocklist.txt (gitignored).

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAX_BYTES = 5 * 1024 * 1024;
const args = process.argv.slice(2);
const mode = args[0] ?? '--all';
const findings = [];
const warnings = [];
let root = '';

function git(params, { raw = false, optional = false } = {}) {
  try {
    const out = execFileSync('git', params, {
      cwd: root || process.cwd(), maxBuffer: 1024 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    });
    return raw ? out : out.toString('utf8');
  } catch (error) {
    if (optional) return raw ? Buffer.alloc(0) : '';
    throw error;
  }
}

const fold = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const digitsOf = (s) => s.replace(/\D/g, '');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mask = (s) => { const t = s.trim(); return `${t.slice(0, 2)}*** (${t.length} characters)`; };

function readList(file) {
  const full = path.join(root, file);
  if (!existsSync(full)) return null;
  return readFileSync(full, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)
    .map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

function luhn(number) {
  let sum = 0;
  [...number].reverse().forEach((c, i) => {
    let d = Number(c);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  });
  return sum % 10 === 0;
}

function swedishId(text) {
  const d = digitsOf(text).slice(-10);
  const month = Number(d.slice(2, 4));
  const day = Number(d.slice(4, 6));
  const dayOk = (day >= 1 && day <= 31) || (day >= 61 && day <= 91);
  return month >= 1 && month <= 12 && dayOk && luhn(d);
}

const allowedEmail = (e) =>
  /@(?:[a-z0-9-]+\.)*example(?:\.(?:com|org|net))?$/i.test(e) || /\.(?:test|invalid)$/i.test(e) ||
  /@users\.noreply\.github\.com$/i.test(e) || /^noreply@(?:anthropic|github)\.com$/i.test(e) || /^git@github\.com$/i.test(e);

const PATTERNS = [
  ['email address', /[\p{L}0-9._%+-]+@[\p{L}0-9-]+(?:\.[\p{L}0-9-]+)+/giu, (m) => !allowedEmail(m)],
  ['phone number', /(?<![\w.+])\+\d[\d\s().-]{7,18}\d(?!\w)/g, (m) => digitsOf(m).length >= 8 && digitsOf(m).length <= 15],
  ['phone number', /(?<![\w.-])(?:1[-. ])?(?:\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?![\w-])/g, (m) => !/555[-. ]01\d\d$/.test(m)],
  ['phone number', /(?<![\w./-])0\d{1,4}[- ]\d{2,4}(?:[ -]?\d{2,4}){1,3}(?![\w-])/g, (m) => digitsOf(m).length >= 9 && digitsOf(m).length <= 11],
  ['phone number', /(?<![\w./-])0[17]\d{8,9}(?!\w)/g, () => true],
  ['Swedish personal number', /(?<!\d)(?:19|20)?\d{6}[-+]?\d{4}(?!\d)/g, swedishId],
  ['US social security number', /(?<![\w-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\w-])/g, () => true],
  ['UK national insurance number', /\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g, () => true],
  ['payment card', /(?<![\d-])(?:\d{4}[ -]){3}\d{4}(?![\d-])/g, (m) => luhn(digitsOf(m))],
  ['home folder with a username', /(?:[a-z]:[\\/]+|\/(?:[a-z]\/)?)(?:users|home)[\\/]+(?![<%$[{*]|you\b|your|name\b|user\b|username\b|runner\b|public\b)[\p{L}0-9._-]+/giu, () => true],
  ['secret key', /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bsk-[A-Za-z0-9_-]{20,}|\bAKIA[0-9A-Z]{16}\b/g, () => true],
];

const FORBIDDEN = /^private\/|(?:^|\/)\.playwright-mcp\/|(?:^|\/)\.env(?:\.|$)|\.local\.md$|(?:^|\/)settings\.local\.json$/i;
const GENERIC = new Set(['user', 'admin', 'administrator', 'root', 'runner', 'home', 'localhost', 'ubuntu', 'vscode', 'node', 'codespace', 'desktop', 'laptop']);

let allowedText = [];   // scripts/personal-data-allow.txt, tracked: public on purpose
let allowedBinary = [];
let allowedCommitEmails = [];
const terms = [];

function addTerm(value, source) {
  const folded = fold(value);
  if (folded.length < 3) { warnings.push(`${source}: skipped an entry that is too short to check`); return; }
  const variants = new Set([folded]);
  const words = folded.split(' ');
  if (words.length === 2 && words.every((w) => /^[\p{L}'-]+$/u.test(w))) {
    variants.add(`${words[1]} ${words[0]}`);
    variants.add(`${words[1]}, ${words[0]}`);
  }
  const body = [...variants].map((v) => escapeRe(v).replace(/ /g, '[\\s_.+-]*')).join('|');
  const digits = digitsOf(value);
  terms.push({
    source,
    regex: new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, 'u'),
    tail: digits.length >= 7 && !/\p{L}/u.test(value) ? digits.slice(-8) : '',
  });
}

function setup() {
  root = git(['rev-parse', '--show-toplevel']).trim();
  for (const line of readList('scripts/personal-data-allow.txt') ?? []) {
    if (line.startsWith('binary:')) allowedBinary.push(line.slice(7).trim());
    else allowedText.push(line);
  }
  allowedCommitEmails = (readList('private/allowed-commit-emails.txt') ?? []).map((e) => e.toLowerCase());
  const own = readList('private/blocklist.txt');
  if (own === null) warnings.push('private/blocklist.txt is missing: only the general checks ran');
  else if (own.length === 0) warnings.push('private/blocklist.txt has no entries yet: your own details were not checked');
  (own ?? []).forEach((v) => addTerm(v, 'private/blocklist.txt'));
  const local = [os.userInfo().username, os.hostname(),
    ...git(['config', '--get-all', 'user.name'], { optional: true }).split(/\r?\n/),
    ...git(['config', '--get-all', 'user.email'], { optional: true }).split(/\r?\n/)];
  for (const v of new Set(local.map((s) => s.trim()))) {
    if (v.length >= 4 && !GENERIC.has(v.toLowerCase()) && !allowedEmail(v)) addTerm(v, 'this computer');
  }
}

const add = (where, kind, sample) => findings.push({ where, kind, sample: sample ? mask(sample) : '' });

function checkLine(line, where) {
  let text = line;
  for (const a of allowedText) text = text.replace(new RegExp(escapeRe(a), 'gi'), ' ');
  for (const [kind, regex, isReal] of PATTERNS) {
    for (const m of text.matchAll(regex)) if (isReal(m[0])) add(where, kind, m[0]);
  }
  const folded = fold(text);
  const runs = [...text.matchAll(/\d[\d\s().\-/]{5,}\d/g)].map((m) => digitsOf(m[0]));
  for (const t of terms) {
    const hit = folded.match(t.regex);
    if (hit) add(where, `listed in ${t.source}`, hit[0]);
    else if (t.tail && runs.some((r) => r.includes(t.tail))) add(where, `listed in ${t.source}`, t.tail);
  }
}

function checkPath(file) {
  if (FORBIDDEN.test(file)) add(file, 'file that must never be committed');
  checkLine(file, `${file} (file name)`);
}

function checkBuffer(buffer, file) {
  if (allowedBinary.includes(file)) return;
  if (buffer.length > MAX_BYTES) { add(file, 'too large to check'); return; }
  if (buffer.includes(0)) { add(file, 'binary file, check it by hand (photos can hold hidden data)'); return; }
  buffer.toString('utf8').split(/\r?\n/).forEach((line, i) => checkLine(line, `${file}:${i + 1}`));
}

function checkAuthor(name, email, where) {
  if (!allowedEmail(email) && !allowedCommitEmails.includes(email.toLowerCase())) {
    add(where, 'commit email that is not a GitHub noreply address', email);
  }
  const folded = fold(name);
  for (const t of terms) {
    if (t.source !== 'this computer' && t.regex.test(folded)) add(where, 'commit name listed in private/blocklist.txt', name);
  }
}

function checkCurrentAuthor() {
  for (const v of ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT']) {
    const m = git(['var', v]).match(/^(.*) <(.*)> /);
    if (!m) throw new Error(`could not read ${v}`);
    checkAuthor(m[1], m[2], v === 'GIT_AUTHOR_IDENT' ? 'next commit (author)' : 'next commit (committer)');
  }
}

const list = (params) => git(params).split('\0').filter(Boolean);

function checkAll() {
  const files = [...new Set(list(['ls-files', '-z', '--cached', '--others', '--exclude-standard']))];
  let count = 0;
  for (const file of files) {
    const full = path.join(root, file);
    let stat;
    try { stat = lstatSync(full); } catch { continue; } // deleted on disk
    count += 1;
    checkPath(file);
    if (stat.isSymbolicLink()) checkLine(readlinkSync(full), `${file} (link)`);
    else if (stat.isFile()) checkBuffer(readFileSync(full), file);
    else add(file, 'not a normal file, could not check');
  }
  checkCurrentAuthor();
  return `${count} files`;
}

function checkStaged() {
  const files = list(['diff', '--cached', '--name-only', '-z', '--no-renames', '--diff-filter=ACMT']);
  for (const file of files) {
    checkPath(file);
    checkBuffer(git(['show', `:${file}`], { raw: true }), file);
  }
  checkCurrentAuthor();
  return `${files.length} staged files`;
}

function checkMessage(file) {
  if (!file) throw new Error('--message needs a file');
  const lines = readFileSync(path.resolve(file), 'utf8').split(/\r?\n/);
  const end = lines.findIndex((l) => /^# -+ >8 -+/.test(l));
  (end < 0 ? lines : lines.slice(0, end)).forEach((l, i) => { if (!l.startsWith('#')) checkLine(l, `commit message:${i + 1}`); });
  return 'commit message';
}

function checkHistory(unpushedOnly) {
  const range = unpushedOnly ? ['--all', '--not', '--remotes'] : ['--all'];
  const commits = git(['rev-list', ...range]).split('\n').filter(Boolean);
  for (const commit of commits) {
    const id = commit.slice(0, 8);
    const [an, ae, cn, ce, body] = git(['show', '-s', '--no-show-signature', '--format=%an%x00%ae%x00%cn%x00%ce%x00%B', commit]).split('\0');
    checkAuthor(an, ae, `${id} (author)`);
    checkAuthor(cn, ce, `${id} (committer)`);
    body.split(/\r?\n/).forEach((l) => checkLine(l, `${id} (message)`));
    const changed = list(['diff-tree', '--root', '-m', '-r', '-z', '--no-commit-id', '--name-only', '--no-renames', '--diff-filter=ACMT', commit]);
    for (const file of new Set(changed)) {
      const before = findings.length;
      checkPath(file);
      checkBuffer(git(['show', `${commit}:${file}`], { raw: true }), file);
      for (const f of findings.slice(before)) f.where = `${id} ${f.where}`;
    }
  }
  return `${commits.length} commits`;
}

try {
  setup();
  const modes = {
    '--all': checkAll,
    '--staged': checkStaged,
    '--message': () => checkMessage(args[1]),
    '--history': () => checkHistory(false),
    '--unpushed': () => checkHistory(true),
  };
  if (!modes[mode]) throw new Error(`unknown option ${mode}`);
  const scope = modes[mode]();
  warnings.forEach((w) => console.log(`WARNING  ${w}`));
  for (const f of findings) console.log(`FOUND    ${f.where}  ${f.kind}${f.sample ? `  ${f.sample}` : ''}`);
  console.log(findings.length
    ? `\nPersonal-data check FAILED: ${findings.length} finding(s) in ${scope}. Nothing may be committed or pushed until they are fixed.`
    : `Personal-data check passed: ${scope}.`);
  process.exitCode = findings.length ? 1 : 0;
} catch (error) {
  console.error(`Personal-data check could not run: ${error.message.split('\n')[0]}`);
  process.exitCode = 2;
}
