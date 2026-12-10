-- One approved owner write applies at most once, even when eve re-delivers the
-- approved tool call. interaction_id is "<eve session id>:<call id>"; rows
-- written before this migration have interaction_id NULL and are not affected.
CREATE UNIQUE INDEX IF NOT EXISTS owner_audit_log_interaction_id_key
  ON owner_audit_log (interaction_id)
  WHERE interaction_id IS NOT NULL;
