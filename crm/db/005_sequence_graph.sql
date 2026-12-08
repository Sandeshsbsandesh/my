-- Sequence workflow graph (n8n-style nodes/edges/rules)
ALTER TABLE followup_sequences
  ADD COLUMN IF NOT EXISTS graph_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS rules_json jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN followup_sequences.graph_json IS 'Workflow graph: { nodes, edges }';
COMMENT ON COLUMN followup_sequences.rules_json IS 'Per-sequence rules overriding global settings';
