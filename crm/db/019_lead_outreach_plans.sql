-- Saved AI / desk outreach plans per lead (flow, timings, content).

CREATE TABLE IF NOT EXISTS lead_outreach_plans (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  title           text NOT NULL,
  summary         text,
  schedule_note   text,
  send_time       text,
  timezone_hint   text,
  next_action     text,
  sequence_name   text,
  source          text,
  status          text NOT NULL DEFAULT 'saved',
  sequence_id     uuid REFERENCES followup_sequences(id) ON DELETE SET NULL,
  plan_json       jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lead_outreach_plans_org_idx
  ON lead_outreach_plans (organization_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS lead_outreach_plans_lead_idx
  ON lead_outreach_plans (organization_id, lead_id, updated_at DESC);
