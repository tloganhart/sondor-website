// Every link to one of Sondor's own addresses is https (follow-up to prompt 183,
// Dec 4, 2026). Chrome and Edge block a download when any address in its redirect
// chain is plain http, even when the server sends it straight on to https, so one
// http link can break the Windows download.
//
// Reads every git-tracked text file, docs and comments included (lockfiles
// aside), and fails on a plain-http link to any Sondor domain or subdomain.
// Needs no build.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const INSECURE = /http:\/\/(?:[a-z0-9-]+\.)*sondor\./i;

// A file that must keep one on purpose, with the reason. None today.
//   { file: 'path/from/repo/root', reason: 'why, in one line' }
const ALLOWED = [];

// Proves the pattern still works, so a broken one cannot pass by finding nothing.
// Built from two halves, so this file never holds what it looks for.
const PLAIN = 'http:' + '//';
const caught = ['sondor.ai', 'www.sondor.ai', 'beta.sondor.ai', 'sondor.app'].every((host) => INSECURE.test(PLAIN + host));
const spared = ['https://sondor.ai', `${PLAIN}localhost:4321`].every((address) => !INSECURE.test(address));
if (!caught || !spared || ALLOWED.some((a) => !a.file || !a.reason)) {
  console.log('FAIL https check: its own pattern or allowlist is wrong');
  process.exit(1);
}

const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((file) => file && !/(^|\/)package-lock\.json$/.test(file));
let failures = 0;
let read = 0;
for (const file of files) {
  const at = join(root, file);
  if (!existsSync(at)) continue;
  const bytes = readFileSync(at);
  if (bytes.includes(0)) continue; // binary
  read += 1;
  if (ALLOWED.some((a) => a.file === file)) continue;
  bytes.toString('utf8').split('\n').forEach((line, i) => {
    if (INSECURE.test(line)) {
      failures += 1;
      console.log(`FAIL ${file}:${i + 1}: plain-http link to a Sondor address`);
    }
  });
}
if (!read) {
  console.log('FAIL https check: no files read');
  process.exit(1);
}
console.log(failures ? `\n${failures} insecure link(s)` : `https check passed (${read} files)`);
process.exit(failures ? 1 : 0);
