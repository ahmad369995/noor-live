// =====================================================================
//  منطق البث المباشر: بدء / إنهاء / قائمة البثوات النشطة
// =====================================================================
import { q, withTx } from '../db.js';
import { httpErr } from './ledger.js';
import { emit } from '../realtime.js';
import { coinsToUSD } from '../config.js';

// توليد معرف غرفة قصير وفريد
function makeRoomId() {
  return 'room_' + Math.random().toString(36).slice(2, 10);
}

// -------- بدء بث --------
export async function startLive(hostId, { title, category } = {}) {
  return withTx(async (c) => {
    const host = (await c.query('SELECT * FROM users WHERE id=$1 FOR UPDATE', [hostId])).rows[0];
    if (!host) throw httpErr(404, 'المضيف غير موجود');

    // إنهاء أي بث سابق مفتوح لنفس المضيف (منع التكرار)
    await c.query(
      `UPDATE live_streams SET status='ended', ended_at=now()
       WHERE host_id=$1 AND status='live'`, [hostId]
    );

    const roomId = makeRoomId();
    const stream = (await c.query(
      `INSERT INTO live_streams (host_id, room_id, title, category, status)
       VALUES ($1,$2,$3,$4,'live') RETURNING *`,
      [hostId, roomId, title || 'بث مباشر', category || 'دردشة']
    )).rows[0];

    await c.query('UPDATE users SET is_live=true WHERE id=$1', [hostId]);

    const full = shapeStream(stream, host);
    // إشعار لحظي لكل المشاهدين
    emit.liveStarted(full);
    return full;
  });
}

// -------- إنهاء بث --------
export async function endLive(hostId, roomId) {
  return withTx(async (c) => {
    const stream = (await c.query(
      `UPDATE live_streams SET status='ended', ended_at=now()
       WHERE host_id=$1 AND ($2::text IS NULL OR room_id=$2) AND status='live'
       RETURNING *`,
      [hostId, roomId || null]
    )).rows[0];

    // هل ما زال للمضيف بث آخر مفتوح؟
    const stillLive = (await c.query(
      `SELECT 1 FROM live_streams WHERE host_id=$1 AND status='live' LIMIT 1`, [hostId]
    )).rows.length > 0;
    if (!stillLive) await c.query('UPDATE users SET is_live=false WHERE id=$1', [hostId]);

    if (stream) emit.liveEnded(stream.room_id, hostId);
    return { ended: !!stream, room_id: stream?.room_id || roomId };
  });
}

// -------- قائمة البثوات النشطة --------
export async function listLive() {
  const rows = (await q(
    `SELECT s.*, u.display_name, u.handle, u.avatar_url, u.country
     FROM live_streams s JOIN users u ON u.id = s.host_id
     WHERE s.status='live' ORDER BY s.viewers DESC, s.started_at DESC`
  )).rows;
  return rows.map((r) => shapeStream(r, r));
}

// -------- تحديث عدّاد المشاهدين (يُنادى من الـ realtime أو دورياً) --------
export async function setViewers(roomId, count) {
  await q('UPDATE live_streams SET viewers=$2 WHERE room_id=$1 AND status=\'live\'', [roomId, count]);
}

// -------- إضافة نقاط هدية لبثّ نشط + إشعار لحظي --------
export async function addGiftToStream(roomId, coins, giftMeta) {
  const row = (await q(
    `UPDATE live_streams SET total_coins = total_coins + $2
     WHERE room_id=$1 AND status='live' RETURNING total_coins`,
    [roomId, coins]
  )).rows[0];
  if (row) {
    emit.giftSent(roomId, giftMeta);
    emit.earningsUpdate(roomId, Number(row.total_coins));
  }
  return row ? Number(row.total_coins) : null;
}

function shapeStream(s, host) {
  return {
    id: s.id,
    room_id: s.room_id,
    host_id: s.host_id,
    title: s.title,
    category: s.category,
    status: s.status,
    viewers: Number(s.viewers || 0),
    total_coins: Number(s.total_coins || 0),
    total_usd: coinsToUSD(Number(s.total_coins || 0)),
    started_at: s.started_at,
    host: {
      id: s.host_id,
      display_name: host.display_name,
      handle: host.handle,
      avatar_url: host.avatar_url,
      country: host.country || '🌍',
    },
  };
}
