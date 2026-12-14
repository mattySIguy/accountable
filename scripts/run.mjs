// Calls uv the same way on Mac, Linux and Windows.
import { spawn } from 'node:child_process';

const what = process.argv[2];
const port = process.env.API_PORT || '8000';
const args = {
  api: ['run', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', port],
  seed: ['run', 'python', '-m', 'backend.seed'],
}[what];
if (!args) {
  console.error(`Unknown command: ${what}`);
  process.exit(1);
}
const child = spawn('uv', args, { stdio: 'inherit', shell: process.platform === 'win32' });
child.on('exit', (code) => process.exit(code ?? 1));
