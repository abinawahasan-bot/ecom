#!/usr/bin/env node

const REQUIRED = [
  'DATABASE_URL',
  'REDIS_URL',
  'NEXTAUTH_SECRET',
  'NEXTAUTH_URL',
];

const OPTIONAL = [
  'MEILI_HOST',
  'MEILI_MASTER_KEY',
  'MINIO_ACCESS_KEY',
  'MINIO_SECRET_KEY',
  'MINIO_ENDPOINT',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'MIDTRANS_SERVER_KEY',
  'MIDTRANS_CLIENT_KEY',
];

let missing = false;

for (const key of REQUIRED) {
  if (!process.env[key]) {
    console.error(`❌ MISSING: ${key}`);
    missing = true;
  } else {
    console.log(`✅ ${key} = ${mask(process.env[key])}`);
  }
}

for (const key of OPTIONAL) {
  if (process.env[key]) {
    console.log(`ℹ️  ${key} = ${mask(process.env[key])}`);
  } else {
    console.log(`⬜ ${key} (optional, not set)`);
  }
}

if (missing) {
  console.error('\n❌ One or more required environment variables are missing.');
  process.exit(1);
}

console.log('\n✅ All required environment variables are set.');

function mask(val) {
  if (val.length <= 8) return val;
  return val.slice(0, 4) + '****' + val.slice(-4);
}
