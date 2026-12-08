-- AI Sales CRM — Phase 1 foundation (multi-tenant)
-- Project: ai-sales-crm (Neon)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS organizations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  slug            text NOT NULL UNIQUE,
  branding_json   jsonb NOT NULL DEFAULT '{}'::jsonb,
  timezone        text NOT NULL DEFAULT 'Asia/Kolkata',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email           text NOT NULL,
  full_name       text NOT NULL,
  role            text NOT NULL DEFAULT 'sales',
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, email)
);

CREATE TABLE IF NOT EXISTS sales_pipelines (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  stages_json     jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_default      boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  pipeline_id     uuid REFERENCES sales_pipelines(id) ON DELETE SET NULL,
  assigned_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  organisation_name text NOT NULL,
  website         text,
  industry        text,
  category        text,
  source          text,
  stage           text NOT NULL DEFAULT 'new_lead',
  status          text NOT NULL DEFAULT 'active',
  score           integer NOT NULL DEFAULT 0,
  deal_value      numeric(14, 2),
  expected_close_date date,
  custom_fields   jsonb NOT NULL DEFAULT '{}'::jsonb,
  automation_paused boolean NOT NULL DEFAULT false,
  converted_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leads_org_status_idx ON leads (organization_id, status);
CREATE INDEX IF NOT EXISTS leads_org_stage_idx ON leads (organization_id, stage);
CREATE INDEX IF NOT EXISTS leads_assigned_idx ON leads (organization_id, assigned_user_id);

CREATE TABLE IF NOT EXISTS lead_contacts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  full_name       text NOT NULL,
  email           text,
  phone           text,
  title           text,
  is_primary      boolean NOT NULL DEFAULT false,
  birthday        date,
  consent_email   boolean NOT NULL DEFAULT false,
  consent_whatsapp boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lead_contacts_email_idx ON lead_contacts (organization_id, lower(email));

CREATE TABLE IF NOT EXISTS followup_sequences (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  description     text,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sequence_steps (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sequence_id     uuid NOT NULL REFERENCES followup_sequences(id) ON DELETE CASCADE,
  step_order      integer NOT NULL,
  delay_days      integer NOT NULL DEFAULT 0,
  action_type     text NOT NULL DEFAULT 'email',
  prompt_key      text,
  template_id     uuid,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sequence_id, step_order)
);

CREATE TABLE IF NOT EXISTS email_templates (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  subject_prompt  text,
  body_prompt     text,
  tone            text NOT NULL DEFAULT 'professional',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scheduled_jobs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  contact_id      uuid REFERENCES lead_contacts(id) ON DELETE SET NULL,
  sequence_id     uuid REFERENCES followup_sequences(id) ON DELETE SET NULL,
  step_id         uuid REFERENCES sequence_steps(id) ON DELETE SET NULL,
  job_type        text NOT NULL DEFAULT 'followup_email',
  status          text NOT NULL DEFAULT 'pending',
  scheduled_at    timestamptz NOT NULL,
  locked_at       timestamptz,
  lock_token      uuid,
  idempotency_key text NOT NULL,
  attempts        integer NOT NULL DEFAULT 0,
  last_error      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS scheduled_jobs_due_idx
  ON scheduled_jobs (status, scheduled_at)
  WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS lead_activities (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  contact_id      uuid REFERENCES lead_contacts(id) ON DELETE SET NULL,
  activity_type   text NOT NULL,
  channel         text NOT NULL DEFAULT 'email',
  summary         text,
  payload         jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by      uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS lead_activities_lead_idx ON lead_activities (lead_id, created_at DESC);

CREATE TABLE IF NOT EXISTS email_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  contact_id      uuid REFERENCES lead_contacts(id) ON DELETE SET NULL,
  job_id          uuid REFERENCES scheduled_jobs(id) ON DELETE SET NULL,
  provider        text,
  provider_message_id text,
  subject         text,
  body_text       text,
  body_html       text,
  status          text NOT NULL DEFAULT 'queued',
  sent_at         timestamptz,
  delivered_at    timestamptz,
  opened_at       timestamptz,
  bounced_at      timestamptz,
  error           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_replies (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id         uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  contact_id      uuid REFERENCES lead_contacts(id) ON DELETE SET NULL,
  email_log_id    uuid REFERENCES email_logs(id) ON DELETE SET NULL,
  intent          text,
  raw_subject     text,
  raw_body        text,
  classified_at   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_configurations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider        text NOT NULL DEFAULT 'openai',
  model           text NOT NULL DEFAULT 'gpt-4.1-mini',
  require_approval boolean NOT NULL DEFAULT true,
  auto_send       boolean NOT NULL DEFAULT false,
  tone_default    text NOT NULL DEFAULT 'professional',
  knowledge_base  text,
  settings_json   jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id)
);

CREATE TABLE IF NOT EXISTS occasion_rules (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  occasion_type   text NOT NULL,
  rule_date       date,
  channel         text NOT NULL DEFAULT 'email',
  audience_filter jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automation_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  job_id          uuid REFERENCES scheduled_jobs(id) ON DELETE SET NULL,
  level           text NOT NULL DEFAULT 'info',
  message         text NOT NULL,
  details         jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS unsubscribe_records (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email           text NOT NULL,
  reason          text,
  source          text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS unsubscribe_org_email_uidx
  ON unsubscribe_records (organization_id, lower(email));

CREATE TABLE IF NOT EXISTS import_batches (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  uploaded_by     uuid REFERENCES users(id) ON DELETE SET NULL,
  filename        text,
  source_type     text NOT NULL DEFAULT 'csv',
  row_count       integer NOT NULL DEFAULT 0,
  success_count   integer NOT NULL DEFAULT 0,
  error_count     integer NOT NULL DEFAULT 0,
  status          text NOT NULL DEFAULT 'completed',
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- Seed GoodKarma as first tenant (sample)
INSERT INTO organizations (name, slug, timezone)
VALUES ('GoodKarma', 'goodkarma', 'Asia/Kolkata')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO sales_pipelines (organization_id, name, stages_json, is_default)
SELECT o.id,
       'Default sales pipeline',
       '["new_lead","contacted","interested","demo_scheduled","proposal_sent","negotiation","won","lost"]'::jsonb,
       true
FROM organizations o
WHERE o.slug = 'goodkarma'
  AND NOT EXISTS (
    SELECT 1 FROM sales_pipelines sp WHERE sp.organization_id = o.id AND sp.is_default
  );
