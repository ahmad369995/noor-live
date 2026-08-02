// =====================================================================
//  ترحيل قاعدة البيانات (Migration) — يُشغّل تلقائياً عند إقلاع الخادم
//  آمن للتكرار: كل الجمل تستخدم IF NOT EXISTS / ON CONFLICT.
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { q } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runMigrations() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await q(schema);

  // مستخدم مضيف تجريبي (اختياري — يظهر رقم wesh المحفوظ)
  await q(`
    INSERT INTO users (display_name, handle, wesh_account, coin_balance, earnings_coins)
    VALUES ('لمى', 'lama_live', '71750873', 500, 12000)
    ON CONFLICT (handle) DO NOTHING;
  `);

  console.log('✅ قاعدة البيانات جاهزة (migrations applied).');
}
