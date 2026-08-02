// =====================================================================
//  خدمة LiveKit — توليد رموز الدخول (Access Tokens) للفيديو الحقيقي
//  المفتاح والسر يبقيان على الخادم فقط ولا يصلان للمتصفح أبداً.
// =====================================================================
import { AccessToken } from 'livekit-server-sdk';

const LIVEKIT_URL = process.env.LIVEKIT_URL;         // wss://your-app.livekit.cloud
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;

export function livekitConfigured() {
  return Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET);
}

// يولّد رمز دخول لغرفة معيّنة.
//  - canPublish=true  → المضيف (يبثّ الكاميرا والصوت)
//  - canPublish=false → المشاهد (يستقبل فقط)
export async function createLiveKitToken({ room, identity, name, canPublish }) {
  if (!livekitConfigured()) {
    const e = new Error('LiveKit غير مُهيّأ على الخادم (LIVEKIT_URL / API_KEY / API_SECRET)');
    e.status = 503;
    throw e;
  }

  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity,
    name: name || identity,
    ttl: '2h',
  });

  at.addGrant({
    roomJoin: true,
    room,
    canPublish: Boolean(canPublish),
    canPublishData: true,   // للسماح بإرسال بيانات (دردشة/إشارات) عبر القناة
    canSubscribe: true,
  });

  const token = await at.toJwt();
  return { token, url: LIVEKIT_URL };
}
