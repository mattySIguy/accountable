#!/usr/bin/env node
// Claude Code Stop hook: when the agent finishes a turn, run `npm run check:quick`.
// On failure, exit 2 so the output goes back to the agent to fix.
// It blocks only once: if this stop already follows a block (stop_hook_active), let it stop,
// so it can never loop forever.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);

const result = spawnSync('npm', ['run', 'check:quick'], {
  cwd: input.cwd || process.cwd(),
  encoding: 'utf8',
  maxBuffer: 50 * 1024 * 1024,
});
if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim();
const tail = output.split('\n').slice(-60).join('\n');
process.stderr.write(
  `npm run check:quick failed. Find the root cause and fix it; don't weaken a rule without asking.\n\n${tail}\n`,
);
process.exit(2);
