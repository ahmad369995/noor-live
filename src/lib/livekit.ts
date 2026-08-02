// =====================================================================
//  عميل LiveKit — الفيديو الحقيقي بين الأجهزة
//  يطلب رمز الدخول من الخادم (الذي يملك السر) ثم يتصل بغرفة LiveKit.
// =====================================================================
import { API_URL, API_ENABLED } from "./api";

export type LiveKitCreds = { token: string; url: string };

// هل خدمة الفيديو الحقيقي مفعّلة؟ (تتطلب خادماً + مفاتيح LiveKit)
let cachedStatus: boolean | null = null;

export async function livekitEnabled(): Promise<boolean> {
  if (!API_ENABLED) return false;
  if (cachedStatus !== null) return cachedStatus;
  try {
    const r = await fetch(`${API_URL}/livekit/status`);
    const d = await r.json();
    cachedStatus = Boolean(d?.enabled);
  } catch {
    cachedStatus = false;
  }
  return cachedStatus;
}

// يطلب رمز دخول لغرفة — role: 'host' يبثّ، 'viewer' يشاهد فقط
export async function getLiveKitToken(opts: {
  room: string;
  identity: string;
  name?: string;
  role: "host" | "viewer";
}): Promise<LiveKitCreds> {
  const r = await fetch(`${API_URL}/livekit/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e?.error || "تعذّر الحصول على رمز الدخول");
  }
  return r.json();
}
