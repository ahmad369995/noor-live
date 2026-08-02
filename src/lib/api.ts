// =====================================================================
//  عميل الـ API — يربط الواجهة بالخلفية الحقيقية.
//  إن لم يكن الخادم متاحاً (VITE_API_URL غير مضبوط أو غير متصل)،
//  يعمل التطبيق بوضع "تجريبي محلي" حتى لا تتعطل الواجهة.
// =====================================================================

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";
export const API_ENABLED = !!API_URL;

export type UserDTO = {
  id: string;
  display_name: string;
  handle: string | null;
  wesh_account: string | null;
  coin_balance: number;
  earnings_coins: number;
  coin_balance_usd: number;
  earnings_usd: number;
};

export type TxDTO = {
  id: string;
  type: "topup" | "gift_sent" | "gift_received" | "withdrawal";
  coins: number;
  usd_amount: string; // NUMERIC يعود كنص
  status: "مكتمل" | "معلق" | "فاشل";
  title: string;
  created_at: string;
};

export type PayoutDTO = {
  id: string;
  coins: number;
  usd_amount: string;
  wesh_account: string;
  status: "معلق" | "مكتمل" | "فاشل";
  provider_ref: string | null;
  created_at: string;
  completed_at: string | null;
};

async function req<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error || `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  enabled: API_ENABLED,
  createUser: (body: { display_name?: string; handle?: string; wesh_account?: string }) =>
    req<UserDTO>("/users", { method: "POST", body: JSON.stringify(body) }),
  getUser: (id: string) => req<UserDTO>(`/users/${id}`),
  updateUser: (id: string, body: { wesh_account?: string; display_name?: string }) =>
    req<UserDTO>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  topup: (id: string, coins: number) =>
    req<{ coin_balance: number }>(`/users/${id}/topup`, {
      method: "POST",
      body: JSON.stringify({ coins }),
    }),
  sendGift: (id: string, host_id: string, gift_id: string) =>
    req<any>(`/users/${id}/gift`, {
      method: "POST",
      body: JSON.stringify({ host_id, gift_id }),
    }),
  withdraw: (id: string, coins?: number) =>
    req<PayoutDTO>(`/users/${id}/withdraw`, {
      method: "POST",
      body: JSON.stringify(coins != null ? { coins } : {}),
    }),
  transactions: (id: string) => req<TxDTO[]>(`/users/${id}/transactions`),
  payouts: (id: string) => req<PayoutDTO[]>(`/users/${id}/payouts`),
  earnings: (id: string) =>
    req<{
      earnings_coins: number;
      earnings_usd: number;
      lifetime_gift_coins: number;
      gifts_received: number;
      wesh_account: string | null;
    }>(`/users/${id}/earnings`),
};
