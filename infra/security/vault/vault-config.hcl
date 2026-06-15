# =============================================================================
# ABINAWA — HashiCorp Vault Configuration
# =============================================================================

# Storage backend (Raft integrated storage for HA)
storage "raft" {
  path = "/vault/data"
  node_id = "node1"

  # High availability
  retry_join {
    leader_api_addr = "https://vault-1.abinawa.internal:8200"
  }
  retry_join {
    leader_api_addr = "https://vault-2.abinawa.internal:8200"
  }
  retry_join {
    leader_api_addr = "https://vault-3.abinawa.internal:8200"
  }
}

# Network listener
listener "tcp" {
  address       = "0.0.0.0:8200"
  cluster_address = "0.0.0.0:8201"
  tls_disable   = false
  tls_cert_file = "/vault/tls/vault.crt"
  tls_key_file  = "/vault/tls/vault.key"
}

# High availability
ha_mode = true

# Seal configuration (auto-unseal via AWS KMS or Azure Key Vault)
# seal "awskms" {
#   region     = "us-east-1"
#   kms_key_id = "alias/abinawa-vault-unseal"
# }

# Telemetry
telemetry {
  prometheus_retention_time = "30s"
  disable_hostname = true
}

# API
api_addr     = "https://vault.abinawa.internal:8200"
cluster_addr = "https://vault.abinawa.internal:8201"

# Logging
log_level = "warn"
log_format = "json"

# UI
ui = true

# Maximum request size
max_request_size = 10485760

# Plugin directory
plugin_directory = "/vault/plugins"
