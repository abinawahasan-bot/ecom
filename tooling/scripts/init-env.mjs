#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');

const envFiles = [
  { src: '.env.example', dest: '.env' },
  { src: 'apps/api/.env.example', dest: 'apps/api/.env' },
  { src: 'infra/compose/.env.example', dest: 'infra/compose/.env' },
];

for (const { src, dest } of envFiles) {
  const srcPath = resolve(ROOT, src);
  const destPath = resolve(ROOT, dest);

  if (existsSync(destPath)) {
    console.log(`✅ ${dest} already exists`);
    continue;
  }

  if (!existsSync(srcPath)) {
    console.warn(`⚠️  ${src} not found, skipping`);
    continue;
  }

  copyFileSync(srcPath, destPath);
  console.log(`✅ Created ${dest} from ${src}`);
}

console.log('\n✅ Environment files initialized.');
