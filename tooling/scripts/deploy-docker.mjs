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
  console.log('🐳 Building and deploying with Docker...\n');

  const composeFiles = [
    '-f infra/compose/docker-compose.yml',
    '-f infra/compose/docker-compose.app.yml',
  ];

  const args = process.argv.slice(2);
  const command = args[0] ?? 'up';

  switch (command) {
    case 'up':
      run(`docker compose ${composeFiles.join(' ')} up -d --build ${args.slice(1).join(' ')}`);
      console.log('\n✅ Stack deployed. Use `pnpm stack:down` to stop.');
      break;
    case 'down':
      run(`docker compose ${composeFiles.join(' ')} down ${args.slice(1).join(' ')}`);
      console.log('\n✅ Stack stopped.');
      break;
    case 'logs':
      run(`docker compose ${composeFiles.join(' ')} logs -f ${args.slice(1).join(' ')}`);
      break;
    case 'restart':
      run(`docker compose ${composeFiles.join(' ')} restart ${args.slice(1).join(' ')}`);
      console.log('\n✅ Stack restarted.');
      break;
    default:
      console.error(`Unknown command: ${command}. Available: up, down, logs, restart`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
