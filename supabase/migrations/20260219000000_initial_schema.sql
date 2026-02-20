-- ============================================================================
-- CONSOLIDATED SCHEMA
-- Single source of truth. All prior migrations compressed into this file.
-- Auth: Clerk (user IDs are TEXT, no FK to auth.users)
-- RLS: JWT sub claim via (auth.jwt()->>'sub')
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- TABLES
-- ============================================================================

-- trackers created without last_digest_id first (circular ref with digests)
CREATE TABLE trackers (
  id                        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id             TEXT,                            -- NULL for curated system-owned trackers
  title                     TEXT        NOT NULL,
  description               TEXT,
  template_type             TEXT        NOT NULL DEFAULT 'daily_digest',
  settings                  JSONB       NOT NULL DEFAULT '{}',
  is_active                 BOOLEAN     NOT NULL DEFAULT true,
  -- Curated tracker fields
  is_curated                BOOLEAN     NOT NULL DEFAULT false,
  generation_cadence        TEXT        CHECK (generation_cadence IN ('daily', 'weekly')),
  is_featured               BOOLEAN     NOT NULL DEFAULT false,
  template_category         TEXT,
  template_outcome          TEXT,
  title_source              TEXT        CHECK (title_source IN ('ai_generated', 'user_edited', 'curated')) DEFAULT 'ai_generated',
  -- Status tracking (denormalised from latest digest for fast reads)
  last_digest_id            UUID,                            -- FK added below after digests
  last_digest_generated_at  TIMESTAMPTZ,
  unread_development_count  INT         NOT NULL DEFAULT 0,
  last_digest_source_count  INT,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE digests (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tracker_id  UUID        NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  run_date    DATE        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  content     JSONB,
  sources     JSONB,
  token_usage INT,
  email_sent_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_digests_tracker_date UNIQUE (tracker_id, run_date)
);

-- Now safe to add the FK (digests table exists)
ALTER TABLE trackers
  ADD CONSTRAINT trackers_last_digest_id_fkey
  FOREIGN KEY (last_digest_id) REFERENCES digests(id);

CREATE TABLE shares (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  digest_id      UUID        NOT NULL REFERENCES digests(id) ON DELETE CASCADE,
  share_token    TEXT        NOT NULL UNIQUE,
  development_id TEXT,                  -- NULL = full digest share
  created_by     TEXT,                  -- Clerk user ID
  expires_at     TIMESTAMPTZ,
  revoked_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE profiles (
  id                        UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   TEXT        NOT NULL UNIQUE,     -- Clerk user ID
  subscription_tier         TEXT        NOT NULL DEFAULT 'free'
                            CHECK (subscription_tier IN ('free', 'starter', 'pro', 'business')),
  -- Email delivery
  email_delivery_enabled    BOOLEAN     NOT NULL DEFAULT false,
  last_daily_email_sent_date DATE,
  email_send_time           TIME        DEFAULT '07:00:00',
  -- Stripe
  stripe_customer_id        TEXT,
  stripe_subscription_id    TEXT,
  -- Flex credits
  flex_credits_remaining    INT         NOT NULL DEFAULT 40,
  flex_credits_monthly_allowance INT    NOT NULL DEFAULT 0,
  credits_reserved          INT         NOT NULL DEFAULT 0,
  credits_reset_date        DATE,
  -- Automation slots
  daily_slots               INT         NOT NULL DEFAULT 0,
  weekly_slots              INT         NOT NULL DEFAULT 0,
  -- History
  history_retention_days    INT         NOT NULL DEFAULT 30,
  -- Personalization
  industry                  TEXT,
  role                      TEXT,
  company_size              TEXT,
  -- Onboarding
  primary_market            TEXT,
  has_completed_onboarding  BOOLEAN     NOT NULL DEFAULT false,
  first_brief_used          BOOLEAN     NOT NULL DEFAULT false,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_tracker_subscriptions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT        NOT NULL,
  tracker_id  UUID        NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_tracker_subscription UNIQUE (user_id, tracker_id)
);

CREATE TABLE user_tracker_clones (
  id                             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                        TEXT        NOT NULL,
  cloned_from_curated_tracker_id UUID        NOT NULL REFERENCES trackers(id),
  user_tracker_id                UUID        NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  created_at                     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE credit_transactions (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          TEXT        NOT NULL,
  amount           INT         NOT NULL,    -- positive = credit, negative = debit
  action_type      TEXT        NOT NULL,
  metadata         JSONB,
  related_id       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE credit_reservations (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT        NOT NULL,
  amount      INT         NOT NULL,
  action_type TEXT        NOT NULL,
  metadata    JSONB,
  related_id  TEXT,
  status      TEXT        NOT NULL DEFAULT 'reserved'
              CHECK (status IN ('reserved', 'confirmed', 'released', 'expired')),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '5 minutes'),
  confirmed_at TIMESTAMPTZ,
  released_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE automation_slots (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT        NOT NULL,
  tracker_id  UUID        NOT NULL REFERENCES trackers(id) ON DELETE CASCADE,
  slot_type   TEXT        NOT NULL CHECK (slot_type IN ('daily', 'weekly')),
  is_active   BOOLEAN     NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_automation_slot UNIQUE (tracker_id, slot_type)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_trackers_owner          ON trackers(owner_user_id) WHERE owner_user_id IS NOT NULL;
CREATE INDEX idx_trackers_active         ON trackers(is_active) WHERE is_active = true;
CREATE INDEX idx_trackers_curated        ON trackers(is_curated, is_featured) WHERE is_curated = true;
CREATE INDEX idx_trackers_category       ON trackers(template_category) WHERE is_curated = true;

CREATE INDEX idx_digests_tracker_date    ON digests(tracker_id, run_date DESC);
CREATE INDEX idx_digests_status          ON digests(status) WHERE status != 'completed';
CREATE INDEX idx_digests_unsent          ON digests(tracker_id) WHERE email_sent_at IS NULL AND status = 'completed';

CREATE INDEX idx_shares_token            ON shares(share_token) WHERE revoked_at IS NULL;
CREATE INDEX idx_shares_expiry           ON shares(expires_at) WHERE expires_at IS NOT NULL AND revoked_at IS NULL;

CREATE INDEX idx_profiles_user_id        ON profiles(user_id);
CREATE INDEX idx_profiles_tier           ON profiles(subscription_tier);
CREATE INDEX idx_profiles_onboarding     ON profiles(user_id) WHERE has_completed_onboarding = false;

CREATE INDEX idx_subscriptions_user      ON user_tracker_subscriptions(user_id);
CREATE INDEX idx_subscriptions_tracker   ON user_tracker_subscriptions(tracker_id);

CREATE INDEX idx_clones_user             ON user_tracker_clones(user_id);
CREATE INDEX idx_clones_curated          ON user_tracker_clones(cloned_from_curated_tracker_id);

CREATE INDEX idx_credit_tx_user          ON credit_transactions(user_id);
CREATE INDEX idx_credit_tx_created       ON credit_transactions(created_at DESC);

CREATE INDEX idx_reservations_user       ON credit_reservations(user_id, status);
CREATE INDEX idx_reservations_expires    ON credit_reservations(expires_at) WHERE status = 'reserved';

CREATE INDEX idx_slots_user              ON automation_slots(user_id);
CREATE INDEX idx_slots_tracker           ON automation_slots(tracker_id);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_trackers_updated_at
  BEFORE UPDATE ON trackers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_digests_updated_at
  BEFORE UPDATE ON digests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_slots_updated_at
  BEFORE UPDATE ON automation_slots FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Denormalise digest status onto tracker for fast status-card reads
CREATE OR REPLACE FUNCTION sync_tracker_status_on_digest_complete()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    UPDATE trackers SET
      last_digest_id           = NEW.id,
      last_digest_generated_at = NEW.updated_at,
      unread_development_count = COALESCE((NEW.content->>'developmentCount')::int, 0),
      last_digest_source_count = COALESCE((NEW.content->>'sourceCount')::int, 0),
      updated_at               = now()
    WHERE id = NEW.tracker_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sync_tracker_status_on_digest
  AFTER UPDATE ON digests
  FOR EACH ROW EXECUTE FUNCTION sync_tracker_status_on_digest_complete();

-- ============================================================================
-- ROW-LEVEL SECURITY
-- ============================================================================

ALTER TABLE trackers                ENABLE ROW LEVEL SECURITY;
ALTER TABLE digests                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE shares                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles                ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tracker_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tracker_clones     ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_reservations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_slots        ENABLE ROW LEVEL SECURITY;

-- trackers
CREATE POLICY "Users can view their own trackers"      ON trackers FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = owner_user_id);
CREATE POLICY "Users can create trackers"              ON trackers FOR INSERT TO authenticated WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);
CREATE POLICY "Users can update their own trackers"    ON trackers FOR UPDATE TO authenticated USING ((auth.jwt()->>'sub') = owner_user_id) WITH CHECK ((auth.jwt()->>'sub') = owner_user_id);
CREATE POLICY "Users can delete their own trackers"    ON trackers FOR DELETE TO authenticated USING ((auth.jwt()->>'sub') = owner_user_id);
CREATE POLICY "Anyone can view curated trackers"       ON trackers FOR SELECT TO authenticated, anon USING (is_curated = true AND owner_user_id IS NULL);
CREATE POLICY "Service role full access to trackers"   ON trackers FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- digests
CREATE POLICY "Users can view digests for their trackers" ON digests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM trackers WHERE trackers.id = digests.tracker_id AND trackers.owner_user_id = (auth.jwt()->>'sub')));
CREATE POLICY "Anyone can view digests for curated trackers" ON digests FOR SELECT TO authenticated, anon
  USING (tracker_id IN (SELECT id FROM trackers WHERE is_curated = true AND owner_user_id IS NULL));
CREATE POLICY "Authenticated users can create shares"  ON shares FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM digests JOIN trackers ON trackers.id = digests.tracker_id WHERE digests.id = shares.digest_id AND trackers.owner_user_id = (auth.jwt()->>'sub')));
CREATE POLICY "Service role full access to digests"    ON digests FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- shares
CREATE POLICY "Anyone can view active shares"          ON shares FOR SELECT USING (revoked_at IS NULL);
CREATE POLICY "Service role full access to shares"     ON shares FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- profiles
CREATE POLICY "Users can read their own profile"       ON profiles FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can create their own profile"     ON profiles FOR INSERT TO authenticated WITH CHECK ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can update their own profile"     ON profiles FOR UPDATE TO authenticated USING ((auth.jwt()->>'sub') = user_id) WITH CHECK ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Service role full access to profiles"   ON profiles FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- user_tracker_subscriptions
CREATE POLICY "Users can view their own subscriptions" ON user_tracker_subscriptions FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can create subscriptions"         ON user_tracker_subscriptions FOR INSERT TO authenticated WITH CHECK ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can remove their own subscriptions" ON user_tracker_subscriptions FOR DELETE TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Service role full access to subscriptions" ON user_tracker_subscriptions FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- credit_transactions
CREATE POLICY "Users can view their own credit transactions" ON credit_transactions FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Service role full access to credit transactions" ON credit_transactions FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- credit_reservations
CREATE POLICY "Users can view their own credit reservations" ON credit_reservations FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Service role full access to credit reservations" ON credit_reservations FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- automation_slots
CREATE POLICY "Users can view their own slots"         ON automation_slots FOR SELECT TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can create slots"                 ON automation_slots FOR INSERT TO authenticated WITH CHECK ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can update their own slots"       ON automation_slots FOR UPDATE TO authenticated USING ((auth.jwt()->>'sub') = user_id) WITH CHECK ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Users can delete their own slots"       ON automation_slots FOR DELETE TO authenticated USING ((auth.jwt()->>'sub') = user_id);
CREATE POLICY "Service role full access to slots"      ON automation_slots FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

COMMIT;
