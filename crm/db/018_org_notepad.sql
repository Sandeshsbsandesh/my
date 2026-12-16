-- Workspace scratch pad + sticky notes (Desk → Notepad)

CREATE TABLE IF NOT EXISTS org_notepad_notes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  kind            text NOT NULL DEFAULT 'sticky',
  title           text,
  body            text NOT NULL DEFAULT '',
  color           text NOT NULL DEFAULT 'yellow',
  is_sticky       boolean NOT NULL DEFAULT true,
  is_active       boolean NOT NULL DEFAULT true,
  sort_order      integer NOT NULL DEFAULT 0,
  created_by      uuid REFERENCES app_users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_notepad_notes_kind_chk CHECK (kind IN ('scratch', 'sticky'))
);

CREATE INDEX IF NOT EXISTS org_notepad_notes_org_idx
  ON org_notepad_notes (organization_id, kind, is_active, sort_order, updated_at desc);

-- One shared scratch page per workspace
CREATE UNIQUE INDEX IF NOT EXISTS org_notepad_scratch_uidx
  ON org_notepad_notes (organization_id)
  WHERE kind = 'scratch';

CREATE TABLE IF NOT EXISTS org_notepad_settings (
  organization_id uuid PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  sticky_enabled  boolean NOT NULL DEFAULT true,
  updated_at      timestamptz NOT NULL DEFAULT now()
);
