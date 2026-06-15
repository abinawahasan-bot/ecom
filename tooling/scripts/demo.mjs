#!/usr/bin/env node

import { execSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
}

async function main() {
  console.log('🎬 MERIDIAN Demo Setup\n');

  console.log('1. Checking infrastructure...');
  try {
    execSync('docker compose ps', { cwd: resolve(ROOT, 'infra/compose'), stdio: 'pipe' });
    console.log('   ✅ Docker is running');
  } catch {
    console.log('   ⚠️  Docker not detected, starting infra...');
    run('pnpm infra:up');
  }

  console.log('\n2. Initializing database...');
  run('pnpm db:migrate');

  console.log('\n3. Seeding demo data...');
  run('pnpm db:seed');

  console.log('\n4. Starting development servers...');
  console.log('\n   🌐 Storefront: http://localhost:3000');
  console.log('   🔧 Admin:      http://localhost:3001');
  console.log('   ⚙️  API:        http://localhost:4000');
  console.log('   📬 MailHog:    http://localhost:8025\n');

  run('pnpm dev');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
