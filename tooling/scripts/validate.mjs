#!/usr/bin/env node

import { execSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');

function run(cmd) {
  console.log(`\n> ${cmd}`);
  try {
    execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  console.log('🔍 Running project validation...\n');

  const checks = [
    { name: 'TypeScript', cmd: 'pnpm typecheck' },
    { name: 'Lint', cmd: 'pnpm lint' },
    { name: 'Tests', cmd: 'pnpm test' },
    { name: 'Build', cmd: 'pnpm build' },
  ];

  let allPassed = true;
  for (const { name, cmd } of checks) {
    process.stdout.write(`⏳ ${name}... `);
    const passed = run(cmd);
    if (passed) {
      console.log(`✅ ${name} passed`);
    } else {
      console.log(`❌ ${name} failed`);
      allPassed = false;
    }
  }

  if (allPassed) {
    console.log('\n✅ All validations passed!');
  } else {
    console.error('\n❌ Some validations failed.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
