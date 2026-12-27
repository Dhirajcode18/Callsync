-- Migration 003: Complete Admin Settings Suite & Smart Lead Routing / Deduplication
-- Preserves strict org_id multi-tenancy and PostgreSQL RLS

-- 1. Extend users for Teleforce Admin user profiles (unique username + VPA capability)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS vpa_supported BOOLEAN DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_org_username
  ON users(org_id, username) WHERE username IS NOT NULL;

-- 2. Extend user_groups for hold music label, queue audio, and sticky agent metadata
ALTER TABLE user_groups
  ADD COLUMN IF NOT EXISTS hold_music_name TEXT DEFAULT 'Calm Ambient Synth',
  ADD COLUMN IF NOT EXISTS queue_sound_enabled BOOLEAN DEFAULT TRUE;

-- 3. Extend did_numbers with assigned_at timestamp
ALTER TABLE did_numbers
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ DEFAULT NOW();

-- 4. Extend lead_stages for pipeline status type, assigned user groups, and tags
ALTER TABLE lead_stages
  ADD COLUMN IF NOT EXISTS status_type TEXT DEFAULT 'open' CHECK (status_type IN ('open', 'won', 'lost')),
  ADD COLUMN IF NOT EXISTS assigned_group_ids UUID[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- 5. Extend products with structured feature bullets & loyalty points
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS features TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS loyalty_points INT DEFAULT 0;

-- 6. Extend voice_greetings with upload timestamp & audio file metadata
ALTER TABLE voice_greetings
  ADD COLUMN IF NOT EXISTS file_name TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- 7. Extend import_logs with structured error details
ALTER TABLE import_logs
  ADD COLUMN IF NOT EXISTS error_details JSONB DEFAULT '[]'::jsonb;

-- 8. Lead Sources Registry (Channel ROI & Custom Follow-up Rules)
CREATE TABLE IF NOT EXISTS lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel_type TEXT NOT NULL DEFAULT 'organic',
  roi_target NUMERIC(12,2) DEFAULT 0.00,
  followup_rule TEXT DEFAULT 'Auto-assign & send WhatsApp welcome within 2 mins',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Department Business Hours (Sales vs Support, Mon-Sun + Out-of-Hours Action)
CREATE TABLE IF NOT EXISTS department_business_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  department TEXT NOT NULL CHECK (department IN ('sales', 'support')),
  hours_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  out_of_hours_action TEXT NOT NULL DEFAULT 'voicemail' CHECK (out_of_hours_action IN ('voicemail', 'ivr', 'sms_auto_reply')),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, department)
);

-- 10. Organization Holidays Calendar
CREATE TABLE IF NOT EXISTS org_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  holiday_date DATE NOT NULL,
  name TEXT NOT NULL,
  routing_message TEXT DEFAULT 'Our offices are closed today for a public holiday.',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. AI Chat Bot & Voice Bot Settings
CREATE TABLE IF NOT EXISTS ai_bot_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  bot_type TEXT NOT NULL CHECK (bot_type IN ('chat_bot', 'voice_bot')),
  name TEXT NOT NULL,
  persona TEXT NOT NULL,
  welcome_prompt TEXT NOT NULL,
  handoff_threshold NUMERIC(3,2) DEFAULT 0.70,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, bot_type)
);

-- Enable RLS
ALTER TABLE lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE department_business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_bot_configs ENABLE ROW LEVEL SECURITY;

-- Strict org_id isolation policies
DROP POLICY IF EXISTS lead_sources_org_isolation ON lead_sources;
CREATE POLICY lead_sources_org_isolation ON lead_sources
  FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());

DROP POLICY IF EXISTS dept_hours_org_isolation ON department_business_hours;
CREATE POLICY dept_hours_org_isolation ON department_business_hours
  FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());

DROP POLICY IF EXISTS org_holidays_org_isolation ON org_holidays;
CREATE POLICY org_holidays_org_isolation ON org_holidays
  FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());

DROP POLICY IF EXISTS ai_bot_configs_org_isolation ON ai_bot_configs;
CREATE POLICY ai_bot_configs_org_isolation ON ai_bot_configs
  FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());

CREATE INDEX IF NOT EXISTS idx_lead_sources_org ON lead_sources(org_id);
CREATE INDEX IF NOT EXISTS idx_org_holidays_org_date ON org_holidays(org_id, holiday_date);
