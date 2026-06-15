# =============================================================================
# ABINAWA — Envconsul Configuration
# Pulls secrets from Vault and makes them available as environment variables
# Used by: systemd service, Docker containers, CI/CD
# =============================================================================

# Vault connection
vault {
  address = "https://vault.abinawa.internal:8200"
  token   = "{{ vault_token }}"

  # Use AppRole for non-interactive auth
  # role_id    = "{{ role_id }}"
  # secret_id  = "{{ secret_id }}"
}

# Secret prefixes to retrieve
secret {
  path = "secret/data/abinawa/production"
}

secret {
  path = "secret/data/abinawa/database"
}

secret {
  path = "secret/data/abinawa/api-keys"
}

secret {
  path = "secret/data/abinawa/redis"
}

# Environment variable mapping
# By default, all keys under the secret path become env vars
# Example: NEXT_PUBLIC_SITE_URL becomes $NEXT_PUBLIC_SITE_URL

# Prefix all variables with ABINAWA_ (optional)
# prefix = "ABINAWA_"

# Kill parent process if vault becomes unreachable
kill_signal = "SIGTERM"

# Exit code after killing
kill_exit_code = 1

# Reload if secrets change
reload_signal = "SIGHUP"

# Logging
log_level = "warn"
