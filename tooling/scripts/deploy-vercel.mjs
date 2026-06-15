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
  const args = process.argv.slice(2);
  const app = args[0] ?? 'web';

  console.log(`🚀 Deploying @ecom/${app} to Vercel...\n`);

  const apps = {
    web: 'apps/web',
    admin: 'apps/admin',
    storefront: 'apps/storefront',
  };

  const dir = apps[app];
  if (!dir) {
    console.error(`Unknown app: ${app}. Available: ${Object.keys(apps).join(', ')}`);
    process.exit(1);
  }

  run(`npx vercel ${dir} --prod ${args.slice(1).join(' ')}`);
  console.log(`\n✅ @ecom/${app} deployed successfully!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
