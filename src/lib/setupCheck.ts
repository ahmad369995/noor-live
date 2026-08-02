// =====================================================================
//  فحص حالة الإعداد — يخبر المستخدم أين وصل وماذا تبقّى
// =====================================================================
import { API_URL, API_ENABLED } from "./api";

export type StepState = "done" | "todo" | "checking";

export type SetupStatus = {
  serverConnected: boolean; // هل الواجهة موصولة بخادم؟
  serverHealthy: boolean; // هل الخادم حيّ ويرد؟
  dbConnected: boolean; // هل قاعدة البيانات موصولة؟
  livekitEnabled: boolean; // هل مفاتيح LiveKit مضبوطة؟
  apiUrl: string;
};

export async function checkSetup(): Promise<SetupStatus> {
  const status: SetupStatus = {
    serverConnected: API_ENABLED,
    serverHealthy: false,
    dbConnected: false,
    livekitEnabled: false,
    apiUrl: API_URL,
  };

  if (!API_ENABLED) return status;

  // فحص صحة الخادم + قاعدة البيانات
  try {
    const r = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    status.serverHealthy = Boolean(d?.ok);
    status.dbConnected = d?.db === "connected";
  } catch {
    status.serverHealthy = false;
  }

  // فحص تفعيل LiveKit
  try {
    const r = await fetch(`${API_URL}/livekit/status`, { signal: AbortSignal.timeout(8000) });
    const d = await r.json();
    status.livekitEnabled = Boolean(d?.enabled);
  } catch {
    status.livekitEnabled = false;
  }

  return status;
}
