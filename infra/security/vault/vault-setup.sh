#!/bin/bash
# =============================================================================
# ABINAWA — Vault Initialization & Secret Management
# =============================================================================

set -euo pipefail

export VAULT_ADDR="${VAULT_ADDR:-https://vault.abinawa.internal:8200}"
export VAULT_SKIP_VERIFY="${VAULT_SKIP_VERIFY:-true}"

VAULT_UNSEAL_DIR="/etc/vault/unseal"
VAULT_POLICIES_DIR="/etc/vault/policies"

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'
log() { echo -e "${CYAN}[VAULT]${NC} $1"; }
ok()  { echo -e "${GREEN}  ✓${NC} $1"; }
fail(){ echo -e "${RED}  ✗${NC} $1"; }

# ── Initialize Vault ──────────────────────────────────────────────
init_vault() {
    log "Initializing Vault..."
    
    if [ -f "${VAULT_UNSEAL_DIR}/root-token" ]; then
        ok "Vault already initialized"
        return 0
    fi
    
    mkdir -p "$VAULT_UNSEAL_DIR"
    chmod 700 "$VAULT_UNSEAL_DIR"
    
    # Initialize
    vault operator init \
        -key-shares=5 \
        -key-threshold=3 \
        -format=json > "${VAULT_UNSEAL_DIR}/init.json"
    
    # Extract keys
    cat "${VAULT_UNSEAL_DIR}/init.json" | jq -r '.unseal_keys_b64[]' > "${VAULT_UNSEAL_DIR}/unseal-keys"
    cat "${VAULT_UNSEAL_DIR}/init.json" | jq -r '.root_token' > "${VAULT_UNSEAL_DIR}/root-token"
    
    chmod 400 "${VAULT_UNSEAL_DIR}"/*
    
    ok "Vault initialized — 5 unseal keys, 3 required"
    fail "STORE UNSEAL KEYS AND ROOT TOKEN IN A SECURE LOCATION!"
    warn "Keys saved to: ${VAULT_UNSEAL_DIR}/ (remove after distribution!)"
}

# ── Unseal Vault ──────────────────────────────────────────────────
unseal_vault() {
    log "Unsealing Vault..."
    
    local keys=()
    while IFS= read -r key; do
        keys+=("$key")
    done < "${VAULT_UNSEAL_DIR}/unseal-keys"
    
    # Use first 3 keys to unseal
    for i in 0 1 2; do
        vault operator unseal "${keys[$i]}" >/dev/null 2>&1
        ok "Unseal key $((i+1)) applied"
    done
    
    vault status | grep -q "Sealed.*false" && ok "Vault unsealed" || fail "Vault still sealed"
}

# ── Configure Vault Policies ──────────────────────────────────────
configure_policies() {
    log "Configuring policies..."
    
    # Root token login
    vault login "$(cat "${VAULT_UNSEAL_DIR}/root-token")"
    
    # App policy (read-only for application secrets)
    cat > /tmp/app-policy.hcl << 'POLICY'
path "secret/data/abinawa/*" {
  capabilities = ["read", "list"]
}

path "secret/metadata/abinawa/*" {
  capabilities = ["list"]
}

path "transit/encrypt/abinawa/*" {
  capabilities = ["create", "update"]
}

path "transit/decrypt/abinawa/*" {
  capabilities = ["create", "update"]
}

path "sys/health" {
  capabilities = ["read", "sudo"]
}
POLICY
    vault policy write abinawa-app /tmp/app-policy.hcl
    ok "App policy created"
    
    # Admin policy (full access)
    cat > /tmp/admin-policy.hcl << 'POLICY'
path "*" {
  capabilities = ["create", "read", "update", "delete", "list", "sudo"]
}

path "sys/*" {
  capabilities = ["create", "read", "update", "delete", "list", "sudo"]
}
POLICY
    vault policy write abinawa-admin /tmp/admin-policy.hcl
    ok "Admin policy created"
    
    # CI/CD policy (limited deploy access)
    cat > /tmp/cicd-policy.hcl << 'POLICY'
path "secret/data/abinawa/deploy" {
  capabilities = ["read"]
}

path "secret/data/abinawa/env/*" {
  capabilities = ["read", "list"]
}
POLICY
    vault policy write abinawa-cicd /tmp/cicd-policy.hcl
    ok "CI/CD policy created"
}

# ── Store Application Secrets ─────────────────────────────────────
store_secrets() {
    log "Storing application secrets..."
    
    vault login "$(cat "${VAULT_UNSEAL_DIR}/root-token")"
    
    # Enable KV v2 secrets engine
    vault secrets enable -path=secret kv-v2 2>/dev/null || true
    
    # Store production secrets
    vault kv put secret/abinawa/production \
        NEXT_PUBLIC_SITE_URL="https://www.abinawa-store.com" \
        NEXT_PUBLIC_API_URL="https://www.abinawa-store.com/api" \
        JWT_SECRET="$(openssl rand -hex 32)" \
        SESSION_SECRET="$(openssl rand -hex 32)" \
        COOKIE_SECRET="$(openssl rand -hex 32)" \
        NEXTAUTH_SECRET="$(openssl rand -hex 32)"
    
    # Store database credentials
    vault kv put secret/abinawa/database \
        DATABASE_URL="postgresql://abinawa:$(openssl rand -hex 16)@db.abinawa.internal:5432/abinawa?sslmode=require"
    
    # Store API keys (placeholder — fill real values)
    vault kv put secret/abinawa/api-keys \
        STRIPE_SECRET_KEY="sk_live_..." \
        STRIPE_PUBLISHABLE_KEY="pk_live_..." \
        STRIPE_WEBHOOK_SECRET="whsec_..." \
        MEILISEARCH_API_KEY="..." \
        S3_ACCESS_KEY_ID="..." \
        S3_SECRET_ACCESS_KEY="..."
    
    # Store Redis password
    vault kv put secret/abinawa/redis \
        REDIS_PASSWORD="$(openssl rand -hex 24)"
    
    ok "Application secrets stored in Vault"
}

# ── Enable Transit (encryption as a service) ──────────────────────
enable_transit() {
    log "Enabling Transit secrets engine..."
    vault login "$(cat "${VAULT_UNSEAL_DIR}/root-token")"
    vault secrets enable transit 2>/dev/null || true
    vault write -f transit/keys/abinawa-pii
    ok "Transit engine enabled with PII encryption key"
}

# ── Generate AppRole for CI/CD ────────────────────────────────────
setup_approle() {
    log "Setting up AppRole for CI/CD..."
    vault login "$(cat "${VAULT_UNSEAL_DIR}/root-token")"
    vault auth enable approle 2>/dev/null || true
    
    vault write auth/approle/role/abinawa-cicd \
        token_policies="abinawa-cicd" \
        token_ttl=1h \
        token_max_ttl=4h \
        secret_id_num_uses=0
    
    local role_id
    role_id=$(vault read -field=role_id auth/approle/role/abinawa-cicd/role-id)
    local secret_id
    secret_id=$(vault write -f -field=secret_id auth/approle/role/abinawa-cicd/secret-id)
    
    vault kv put secret/abinawa/cicd \
        role_id="$role_id" \
        secret_id="$secret_id"
    
    ok "CI/CD AppRole configured"
    warn "RoleID: $role_id — stored in Vault at secret/abinawa/cicd"
}

# ── Main ──────────────────────────────────────────────────────────
main() {
    local command="${1:-all}"
    
    case "$command" in
        init)       init_vault && unseal_vault ;;
        unseal)     unseal_vault ;;
        policies)   configure_policies ;;
        secrets)    store_secrets ;;
        transit)    enable_transit ;;
        approle)    setup_approle ;;
        all)
            init_vault
            unseal_vault
            configure_policies
            store_secrets
            enable_transit
            setup_approle
            ;;
        *)
            echo "Usage: $0 {init|unseal|policies|secrets|transit|approle|all}"
            exit 1
            ;;
    esac
}

main "$@"
