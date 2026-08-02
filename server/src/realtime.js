// =====================================================================
//  الطبقة اللحظية (Real-time) عبر WebSockets
//  تبثّ الأحداث لكل المشاهدين المتصلين: بدء بث، إنهاء بث، تحديث مشاهدين، هدية.
// =====================================================================
import { WebSocketServer } from 'ws';

let wss = null;
// خريطة: roomId -> Set<socket> للمشاهدين داخل غرفة معينة
const rooms = new Map();

export function initRealtime(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.rooms = new Set();
    ws.isAlive = true;

    ws.on('pong', () => { ws.isAlive = true; });

    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }

      // انضمام المشاهد لغرفة معينة (اختياري — لعدّ المشاهدين لكل غرفة)
      if (msg.type === 'join' && msg.roomId) {
        joinRoom(ws, msg.roomId);
      } else if (msg.type === 'leave' && msg.roomId) {
        leaveRoom(ws, msg.roomId);
      } else if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    });

    ws.on('close', () => {
      for (const r of ws.rooms) leaveRoom(ws, r);
    });

    // ترحيب
    ws.send(JSON.stringify({ type: 'connected', ts: Date.now() }));
  });

  // نبض للحفاظ على الاتصالات حيّة وتنظيف الميتة
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);
  wss.on('close', () => clearInterval(interval));

  console.log('🔌 خادم WebSocket جاهز على المسار /ws');
  return wss;
}

function joinRoom(ws, roomId) {
  if (!rooms.has(roomId)) rooms.set(roomId, new Set());
  rooms.get(roomId).add(ws);
  ws.rooms.add(roomId);
  broadcast({ type: 'viewers', roomId, count: rooms.get(roomId).size });
}

function leaveRoom(ws, roomId) {
  const set = rooms.get(roomId);
  if (set) {
    set.delete(ws);
    broadcast({ type: 'viewers', roomId, count: set.size });
    if (set.size === 0) rooms.delete(roomId);
  }
  ws.rooms.delete(roomId);
}

export function roomViewerCount(roomId) {
  return rooms.get(roomId)?.size ?? 0;
}

// بثّ رسالة لكل المتصلين
export function broadcast(payload) {
  if (!wss) return;
  const data = JSON.stringify(payload);
  wss.clients.forEach((ws) => {
    if (ws.readyState === ws.OPEN) ws.send(data);
  });
}

// أحداث جاهزة
export const emit = {
  liveStarted: (stream) => broadcast({ type: 'live:started', stream }),
  liveEnded: (roomId, hostId) => broadcast({ type: 'live:ended', roomId, hostId }),
  giftSent: (roomId, gift) => broadcast({ type: 'gift', roomId, gift }),
  earningsUpdate: (roomId, totalCoins) =>
    broadcast({ type: 'live:earnings', roomId, totalCoins }),
};
