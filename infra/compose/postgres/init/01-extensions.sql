-- Initial database setup for ECOM
-- Idempotent. Runs on first Postgres boot via /docker-entrypoint-initdb.d/

-- Required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- Time zone
SET timezone = 'UTC';
