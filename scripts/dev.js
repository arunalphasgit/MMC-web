// npm run dev : starts server and client together. Ctrl+C stops both.
const path = require('path');
const { spawn } = require('child_process');

const root = path.join(__dirname, '..');
for (const name of ['server', 'client']) {
  spawn(`npm --prefix ${name} run dev`, { cwd: root, stdio: 'inherit', shell: true });
}
