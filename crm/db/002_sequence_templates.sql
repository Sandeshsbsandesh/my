-- Sequence customization + marketing templates

ALTER TABLE followup_sequences
  ADD COLUMN IF NOT EXISTS template_key text,
  ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT false;

ALTER TABLE sequence_steps
  ADD COLUMN IF NOT EXISTS label text;

CREATE UNIQUE INDEX IF NOT EXISTS followup_sequences_org_template_uidx
  ON followup_sequences (organization_id, template_key)
  WHERE template_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS followup_sequences_one_default_uidx
  ON followup_sequences (organization_id)
  WHERE is_default = true;
