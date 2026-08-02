// ينشئ الجداول ويعبّئ الكتالوج وبيانات تجريبية
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, q } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  console.log('⚡ تطبيق المخطط...');
  await q(schema);

  // مستخدمون تجريبيون (مضيف + مشاهد)
  const demo = await q(`
    INSERT INTO users (display_name, handle, wesh_account, coin_balance, earnings_coins)
    VALUES
      ('لمى', 'lama_live', '71750873', 500, 12000),
      ('زائر', 'guest_demo', '71750873', 2000, 0)
    ON CONFLICT (handle) DO NOTHING
    RETURNING id, handle;
  `);
  console.log('✅ تم إنشاء الجداول والبيانات التجريبية.');
  if (demo.rows.length) console.log('   مستخدمون:', demo.rows);
  await pool.end();
}

main().catch((e) => { console.error('❌ فشل الإعداد:', e); process.exit(1); });
