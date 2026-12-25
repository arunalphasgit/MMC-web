// npm run setup : creates server/.env (only if missing), installs packages, creates the Super Admin.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const root = path.join(__dirname, '..');
const envFile = path.join(root, 'server', '.env');
const run = (cmd) => execSync(cmd, { cwd: root, stdio: 'inherit' });

if (!fs.existsSync(envFile)) {
  const env = fs.readFileSync(envFile + '.example', 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`)
    .replace(/^SUPER_ADMIN_PASSWORD=.*$/m, `SUPER_ADMIN_PASSWORD="Mmc#7a${crypto.randomBytes(8).toString('hex')}"`);
  fs.writeFileSync(envFile, env);
  console.log('\nserver/.env created. Login email and password are inside that file.\n');
}

try {
  if (!fs.existsSync(path.join(root, 'server', 'node_modules', '.package-lock.json'))) run('npm --prefix server install');
  if (!fs.existsSync(path.join(root, 'client', 'node_modules', '.package-lock.json'))) run('npm --prefix client install');
  run('npm --prefix server run seed');
} catch {
  console.error('\nSetup failed. Check: internet (for install), MongoDB running, MONGO_URI in server/.env');
  process.exit(1);
}
