import { Router } from 'express';
import { q } from '../db.js';
import { topUp, sendGift, withdraw, httpErr } from '../services/ledger.js';
import { startLive, endLive, listLive, addGiftToStream } from '../services/streams.js';
import { createLiveKitToken, livekitConfigured } from '../services/livekit.js';
import {
  COIN_PRICE_USD, HOST_SHARE, MIN_WITHDRAW_COINS,
  coinsToUSD, earningsCoinsToUSD,
} from '../config.js';

export const api = Router();

const wrap = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((e) => {
    res.status(e.status || 500).json({ error: e.message || 'خطأ داخلي' });
  });

// -------- إعدادات التسعير (تقرأها الواجهة) --------
api.get('/config', (req, res) => {
  res.json({
    coin_price_usd: COIN_PRICE_USD,
    host_share: HOST_SHARE,
    min_withdraw_coins: MIN_WITHDRAW_COINS,
  });
});

// -------- كتالوج الهدايا --------
api.get('/gifts', wrap(async (req, res) => {
  const rows = (await q('SELECT * FROM gifts ORDER BY coins ASC')).rows;
  res.json(rows.map((g) => ({ ...g, usd: coinsToUSD(g.coins) })));
}));

// -------- إنشاء مستخدم --------
api.post('/users', wrap(async (req, res) => {
  const { display_name = 'ضيف', handle, wesh_account } = req.body || {};
  const row = (await q(
    `INSERT INTO users (display_name, handle, wesh_account)
     VALUES ($1,$2,$3) RETURNING *`,
    [display_name, handle || null, wesh_account || null]
  )).rows[0];
  res.status(201).json(publicUser(row));
}));

// -------- جلب مستخدم (رصيد + أرباح) --------
api.get('/users/:id', wrap(async (req, res) => {
  const row = (await q('SELECT * FROM users WHERE id=$1', [req.params.id])).rows[0];
  if (!row) throw httpErr(404, 'المستخدم غير موجود');
  res.json(publicUser(row));
}));

// -------- تحديث رقم حساب wesh / الاسم --------
api.patch('/users/:id', wrap(async (req, res) => {
  const { wesh_account, display_name } = req.body || {};
  const row = (await q(
    `UPDATE users SET
       wesh_account = COALESCE($2, wesh_account),
       display_name = COALESCE($3, display_name)
     WHERE id=$1 RETURNING *`,
    [req.params.id, wesh_account ?? null, display_name ?? null]
  )).rows[0];
  if (!row) throw httpErr(404, 'المستخدم غير موجود');
  res.json(publicUser(row));
}));

// -------- شحن نقاط --------
api.post('/users/:id/topup', wrap(async (req, res) => {
  const coins = parseInt(req.body?.coins, 10);
  const r = await topUp(req.params.id, coins);
  res.json(r);
}));

// -------- إرسال هدية --------
// body: { host_id, gift_id, room_id? }
api.post('/users/:id/gift', wrap(async (req, res) => {
  const { host_id, gift_id, room_id } = req.body || {};
  if (!host_id || !gift_id) throw httpErr(400, 'host_id و gift_id مطلوبان');
  const r = await sendGift(req.params.id, host_id, gift_id);
  // بثّ الهدية لحظياً لكل مشاهدي الغرفة + تحديث أرباح البث
  if (room_id) {
    await addGiftToStream(room_id, r.gift.coins, {
      emoji: r.gift.emoji, name: r.gift.name, coins: r.gift.coins,
    });
  }
  res.json(r);
}));

// ============ البث المباشر (Live Streaming) ============

// قائمة البثوات النشطة الآن
api.get('/live', wrap(async (req, res) => {
  res.json(await listLive());
}));

// بدء بث — body: { title?, category? }
api.post('/users/:id/live/start', wrap(async (req, res) => {
  const { title, category } = req.body || {};
  const stream = await startLive(req.params.id, { title, category });
  res.status(201).json(stream);
}));

// إنهاء بث — body: { room_id? }
api.post('/users/:id/live/end', wrap(async (req, res) => {
  const r = await endLive(req.params.id, req.body?.room_id);
  res.json(r);
}));

// ============ رموز فيديو LiveKit (فيديو حقيقي بين الأجهزة) ============

// هل خدمة الفيديو الحقيقي مفعّلة على الخادم؟
api.get('/livekit/status', wrap(async (req, res) => {
  res.json({ enabled: livekitConfigured() });
}));

// توليد رمز دخول لغرفة فيديو
// body: { room, identity, name?, role: 'host' | 'viewer' }
api.post('/livekit/token', wrap(async (req, res) => {
  const { room, identity, name, role } = req.body || {};
  if (!room || !identity) throw httpErr(400, 'room و identity مطلوبان');
  const result = await createLiveKitToken({
    room,
    identity,
    name,
    canPublish: role === 'host',
  });
  res.json(result);
}));

// -------- سحب إلى wesh --------
// body: { coins?  }  — بدون coins = سحب كل الأرباح
api.post('/users/:id/withdraw', wrap(async (req, res) => {
  const coins = req.body?.coins != null ? parseInt(req.body.coins, 10) : null;
  const r = await withdraw(req.params.id, coins);
  res.json(r);
}));

// -------- سجل المعاملات --------
api.get('/users/:id/transactions', wrap(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const rows = (await q(
    `SELECT id, type, coins, usd_amount, status, title, created_at
     FROM transactions WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2`,
    [req.params.id, limit]
  )).rows;
  res.json(rows);
}));

// -------- سجل التحويلات (السحب) --------
api.get('/users/:id/payouts', wrap(async (req, res) => {
  const rows = (await q(
    `SELECT id, coins, usd_amount, wesh_account, status, provider_ref, created_at, completed_at
     FROM payouts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100`,
    [req.params.id]
  )).rows;
  res.json(rows);
}));

// -------- ملخص أرباح المضيف --------
api.get('/users/:id/earnings', wrap(async (req, res) => {
  const u = (await q('SELECT earnings_coins, wesh_account FROM users WHERE id=$1', [req.params.id])).rows[0];
  if (!u) throw httpErr(404, 'المستخدم غير موجود');
  const totals = (await q(
    `SELECT COALESCE(SUM(coins),0) AS lifetime_coins, COUNT(*) AS gifts_count
     FROM gift_events WHERE host_id=$1`, [req.params.id]
  )).rows[0];
  res.json({
    earnings_coins: Number(u.earnings_coins),
    earnings_usd: earningsCoinsToUSD(Number(u.earnings_coins)),
    lifetime_gift_coins: Number(totals.lifetime_coins),
    gifts_received: Number(totals.gifts_count),
    wesh_account: u.wesh_account,
  });
}));

function publicUser(row) {
  return {
    id: row.id,
    display_name: row.display_name,
    handle: row.handle,
    wesh_account: row.wesh_account,
    coin_balance: Number(row.coin_balance),
    earnings_coins: Number(row.earnings_coins),
    coin_balance_usd: coinsToUSD(Number(row.coin_balance)),
    earnings_usd: earningsCoinsToUSD(Number(row.earnings_coins)),
    created_at: row.created_at,
  };
}
