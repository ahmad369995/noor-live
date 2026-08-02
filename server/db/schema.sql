-- =====================================================================
--  نور لايف — مخطط قاعدة البيانات (PostgreSQL)
--  يغطي: المستخدمين — الأرصدة (نقاط الشراء + أرباح المضيف)
--  كتالوج الهدايا — أحداث الهدايا — دفتر المعاملات — تحويلات wesh
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- لتوليد UUID

-- -------- المستخدمون --------
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name  TEXT NOT NULL DEFAULT 'ضيف',
  handle        TEXT UNIQUE,
  phone         TEXT,
  wesh_account  TEXT,                       -- رقم حساب/هاتف wesh
  coin_balance  BIGINT NOT NULL DEFAULT 0,  -- نقاط الشراء (رصيد المشاهد)
  earnings_coins BIGINT NOT NULL DEFAULT 0, -- نقاط الأرباح القابلة للسحب (المضيف)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -------- كتالوج الهدايا --------
CREATE TABLE IF NOT EXISTS gifts (
  id     TEXT PRIMARY KEY,       -- heart, rose, ring ...
  name   TEXT NOT NULL,
  emoji  TEXT NOT NULL,
  coins  INTEGER NOT NULL,       -- قيمة الهدية بالنقاط
  tier   TEXT NOT NULL DEFAULT 'عادي'
);

-- -------- دفتر المعاملات (الليدجر) --------
-- كل عملية (شحن/إرسال هدية/استلام هدية/سحب) تُسجّل هنا
CREATE TABLE IF NOT EXISTS transactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('topup','gift_sent','gift_received','withdrawal')),
  coins       BIGINT NOT NULL,               -- موجب للإضافة، سالب للخصم
  usd_amount  NUMERIC(12,2) NOT NULL,        -- القيمة بالدولار بدقة سنتين
  status      TEXT NOT NULL DEFAULT 'مكتمل' CHECK (status IN ('مكتمل','معلق','فاشل')),
  title       TEXT NOT NULL,
  ref_id      UUID,                          -- ربط بعملية أخرى (مثل payout/gift_event)
  meta        JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id, created_at DESC);

-- -------- أحداث الهدايا (من مشاهد إلى مضيف) --------
CREATE TABLE IF NOT EXISTS gift_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  host_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gift_id     TEXT NOT NULL REFERENCES gifts(id),
  coins       INTEGER NOT NULL,
  host_earn_coins INTEGER NOT NULL,          -- النقاط التي اكتسبها المضيف (قيمة الهدية × الحصة)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gift_host ON gift_events(host_id, created_at DESC);

-- -------- تحويلات السحب إلى wesh --------
CREATE TABLE IF NOT EXISTS payouts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  coins         BIGINT NOT NULL,             -- نقاط الأرباح المسحوبة
  usd_amount    NUMERIC(12,2) NOT NULL,      -- المبلغ المحوّل بالدولار
  wesh_account  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'معلق' CHECK (status IN ('معلق','مكتمل','فاشل')),
  provider_ref  TEXT,                        -- مرجع التحويل من wesh
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_payout_user ON payouts(user_id, created_at DESC);

-- -------- حالة البث المباشر على المستخدم --------
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_live       BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url    TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS country       TEXT DEFAULT '🌍';

-- -------- البثوات المباشرة (Live Streams) --------
CREATE TABLE IF NOT EXISTS live_streams (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id     TEXT NOT NULL UNIQUE,        -- معرف الغرفة (للانضمام)
  title       TEXT NOT NULL DEFAULT 'بث مباشر',
  category    TEXT NOT NULL DEFAULT 'دردشة',
  status      TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live','ended')),
  viewers     INTEGER NOT NULL DEFAULT 0,
  total_coins BIGINT NOT NULL DEFAULT 0,   -- إجمالي نقاط الهدايا في هذا البث
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_live_status ON live_streams(status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_host   ON live_streams(host_id);

-- -------- تعبئة كتالوج الهدايا --------
INSERT INTO gifts (id, name, emoji, coins, tier) VALUES
  ('heart',   'قلب',    '❤️', 5,    'عادي'),
  ('rose',    'وردة',  '🌹', 10,   'عادي'),
  ('star',    'نجمة',  '⭐', 25,   'عادي'),
  ('kiss',    'قبلة',  '💋', 50,   'مميز'),
  ('ring',    'خاتم',  '💍', 199,  'مميز'),
  ('crown',   'تاج',    '👑', 499,  'مميز'),
  ('diamond', 'ألماسة','💎', 999,  'أسطوري'),
  ('car',     'سيارة', '🏎️', 2999, 'أسطوري'),
  ('castle',  'قصر',    '🏰', 9999, 'أسطوري')
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name, emoji = EXCLUDED.emoji,
      coins = EXCLUDED.coins, tier = EXCLUDED.tier;
