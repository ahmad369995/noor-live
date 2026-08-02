import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

// يسمح باستبدال الـ pool أثناء الاختبار (pg-mem) دون التأثير على الإنتاج
export const pool = globalThis.__TEST_POOL__ || new Pool({
  connectionString: process.env.DATABASE_URL,
  // تفعيل SSL تلقائياً لمزوّدات السحابة (Neon/Supabase/RDS)
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('sslmode=require')
    ? { rejectUnauthorized: false }
    : (process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined),
});

// مساعد استعلام مختصر
export const q = (text, params) => pool.query(text, params);

// تنفيذ داخل معاملة (transaction) مع rollback تلقائي عند الخطأ
export async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
