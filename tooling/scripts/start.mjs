#!/usr/bin/env node

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] ?? 'dev';

  const envPath = resolve(ROOT, '.env');
  if (!existsSync(envPath)) {
    console.warn('⚠️  .env file not found. Run `pnpm env:init` first.');
  }

  switch (mode) {
    case 'dev':
      console.log('🚀 Starting in development mode...');
      run('pnpm dev');
      break;
    case 'prod':
      console.log('🏗️  Building for production...');
      run('pnpm build');
      console.log('🚀 Starting production server...');
      run('pnpm start');
      break;
    default:
      console.error(`Unknown mode: ${mode}`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
