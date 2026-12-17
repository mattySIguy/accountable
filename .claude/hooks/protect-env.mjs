#!/usr/bin/env node
// Claude Code PreToolUse hook: block any edit to .env (or .env.local etc.; .env.example is fine).
// Covers the file tools (Edit, Write, MultiEdit, NotebookEdit) and Bash commands that write to it.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const tool = input.tool_name ?? '';
const args = input.tool_input ?? {};

const isEnv = (path) => {
  const name = basename(String(path ?? ''));
  return name === '.env' || (name.startsWith('.env.') && name !== '.env.example');
};

// A Bash command that names a .env file (not .env.example) and writes, moves or deletes.
const envFile = /(^|[\s'"=/<>])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'";|&)])/;
const writes = /(>|\btee\b|\bsed\b[^|;&]*\s-i|\bcp\b|\bmv\b|\brm\b|\btruncate\b|\bdd\b|\bln\b|\bperl\b[^|;&]*\s-i)/;

const blocked =
  ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)
    ? isEnv(args.file_path ?? args.notebook_path)
    : tool === 'Bash' && envFile.test(args.command ?? '') && writes.test(args.command ?? '');

if (blocked) {
  process.stderr.write(
    '.env holds Matt\'s local secrets and is protected. Do not edit it; ask Matt to change it himself.\n',
  );
  process.exit(2);
}
process.exit(0);
