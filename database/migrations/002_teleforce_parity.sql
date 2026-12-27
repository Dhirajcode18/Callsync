-- ============================================================================
-- RevOS / BusinessOX — 002 Teleforce 100% Feature Parity Migration
-- ============================================================================

-- 1. Extend users with soft-delete & hybrid/VPA telephony flags
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS hybrid_vpn_mobile BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS vpa_auto_answer BOOLEAN DEFAULT FALSE;

-- 2. Extend user_groups with queue audio, hold announcement & feedback IVR settings
ALTER TABLE user_groups
  ADD COLUMN IF NOT EXISTS wrap_around_sec INT DEFAULT 15,
  ADD COLUMN IF NOT EXISTS max_queue_length INT DEFAULT 25,
  ADD COLUMN IF NOT EXISTS queue_number_sound BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS call_waiting_sound BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS estimated_hold_time_announce BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS feedback_ivr_enabled BOOLEAN DEFAULT FALSE;

-- 3. 4-Level Product Hierarchy: Categories, Manufacturers, Brands + Quotation Templates
CREATE TABLE IF NOT EXISTS product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS manufacturers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_email TEXT,
  country TEXT DEFAULT 'India',
  website TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  loyalty_score INT DEFAULT 85,
  lead_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotation_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  header_text TEXT NOT NULL,
  footer_text TEXT NOT NULL,
  accent_color TEXT DEFAULT '#4F46E5',
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Voice Messages & Greetings Library
CREATE TABLE IF NOT EXISTS voice_greetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('welcome', 'hold_music', 'queue_prompt', 'feedback_ivr', 'voicemail')),
  audio_url TEXT,
  duration_sec INT DEFAULT 15,
  script_text TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Messaging Registries: SMS Sender IDs, Verified SMTP Accounts, Unsubscribed Emails
CREATE TABLE IF NOT EXISTS sms_sender_ids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  route TEXT DEFAULT 'Transactional',
  approval_status TEXT DEFAULT 'approved' CHECK (approval_status IN ('approved', 'pending', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS smtp_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  host TEXT NOT NULL,
  port INT DEFAULT 587,
  verified BOOLEAN DEFAULT TRUE,
  dkim_status TEXT DEFAULT 'valid',
  spf_status TEXT DEFAULT 'valid',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS unsubscribed_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  reason TEXT DEFAULT 'User opted out',
  unsubscribed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, email)
);

-- 6. Other Settings Master Lists (7 Dropdown Collections)
CREATE TABLE IF NOT EXISTS org_master_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  list_type TEXT NOT NULL CHECK (
    list_type IN (
      'tags',
      'call_dispositions',
      'break_hold_reasons',
      'issue_types',
      'customer_statuses',
      'task_types',
      'quotation_statuses'
    )
  ),
  label TEXT NOT NULL,
  color TEXT DEFAULT '#4F46E5',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Google Meet Analytics Logs
CREATE TABLE IF NOT EXISTS google_meet_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  agent_id UUID REFERENCES users(id) ON DELETE SET NULL,
  meeting_title TEXT NOT NULL,
  meet_url TEXT NOT NULL,
  duration_min INT DEFAULT 30,
  attendance_status TEXT DEFAULT 'completed' CHECK (attendance_status IN ('scheduled', 'completed', 'no_show')),
  scheduled_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES & ROW-LEVEL SECURITY (RLS)
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_product_categories_org ON product_categories(org_id);
CREATE INDEX IF NOT EXISTS idx_manufacturers_org ON manufacturers(org_id);
CREATE INDEX IF NOT EXISTS idx_brands_org ON brands(org_id);
CREATE INDEX IF NOT EXISTS idx_quotation_templates_org ON quotation_templates(org_id);
CREATE INDEX IF NOT EXISTS idx_voice_greetings_org ON voice_greetings(org_id);
CREATE INDEX IF NOT EXISTS idx_sms_sender_ids_org ON sms_sender_ids(org_id);
CREATE INDEX IF NOT EXISTS idx_smtp_accounts_org ON smtp_accounts(org_id);
CREATE INDEX IF NOT EXISTS idx_unsubscribed_emails_org ON unsubscribed_emails(org_id);
CREATE INDEX IF NOT EXISTS idx_org_master_lists_org ON org_master_lists(org_id, list_type);
CREATE INDEX IF NOT EXISTS idx_google_meet_logs_org ON google_meet_logs(org_id);

ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_greetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_sender_ids ENABLE ROW LEVEL SECURITY;
ALTER TABLE smtp_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE unsubscribed_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_master_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE google_meet_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY product_categories_org_isolation ON product_categories FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY manufacturers_org_isolation ON manufacturers FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY brands_org_isolation ON brands FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY quotation_templates_org_isolation ON quotation_templates FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY voice_greetings_org_isolation ON voice_greetings FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY sms_sender_ids_org_isolation ON sms_sender_ids FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY smtp_accounts_org_isolation ON smtp_accounts FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY unsubscribed_emails_org_isolation ON unsubscribed_emails FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY org_master_lists_org_isolation ON org_master_lists FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
CREATE POLICY google_meet_logs_org_isolation ON google_meet_logs FOR ALL USING (org_id = public.get_my_org_id()) WITH CHECK (org_id = public.get_my_org_id());
