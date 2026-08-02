import http from 'node:http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { api } from './routes/api.js';
import { pool } from './db.js';
import { initRealtime } from './realtime.js';
import { runMigrations } from './migrate.js';

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// فحص الصحة (يستخدمه مزوّد الاستضافة للتأكد أن الخادم حي)
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected', realtime: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/', (req, res) =>
  res.json({ name: 'نور لايف API', status: 'running', docs: '/health' })
);

app.use('/api', api);

app.use((req, res) => res.status(404).json({ error: 'المسار غير موجود' }));

const PORT = process.env.PORT || 4000;
const HOST = '0.0.0.0'; // مهم للاستضافة السحابية

// خادم HTTP مشترك بين Express و WebSocket
const server = http.createServer(app);
initRealtime(server); // يفعّل /ws

async function boot() {
  try {
    // ترحيل قاعدة البيانات تلقائياً عند الإقلاع (إن توفّر DATABASE_URL)
    if (process.env.DATABASE_URL) {
      await runMigrations();
    } else {
      console.warn('⚠️  DATABASE_URL غير مضبوط — الخادم يعمل بدون قاعدة بيانات.');
    }
  } catch (e) {
    console.error('❌ فشل ترحيل قاعدة البيانات:', e.message);
  }

  server.listen(PORT, HOST, () => {
    console.log(`🚀 نور لايف backend يعمل على المنفذ ${PORT}`);
    console.log(`   الصحة: /health   |   WebSocket: /ws`);
  });
}

boot();
