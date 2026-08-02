// =====================================================================
//  مزوّد السحب wesh — طبقة تجريد
//  في الإنتاج: استبدل محتوى sendToWesh باستدعاء API الحقيقي لـ wesh.
// =====================================================================

const WESH_API_URL = process.env.WESH_API_URL;
const WESH_API_KEY = process.env.WESH_API_KEY;

// يرسل طلب تحويل إلى wesh ويعيد مرجع العملية وحالتها.
// الوضع التجريبي (بدون مفتاح): يحاكي نجاح التحويل.
export async function sendToWesh({ account, usdAmount, reference }) {
  const liveMode = WESH_API_KEY && !WESH_API_KEY.includes('replace_me') && WESH_API_URL;

  if (!liveMode) {
    // محاكاة: تأكيد فوري
    return {
      ok: true,
      providerRef: 'WESH-SIM-' + reference.slice(0, 8).toUpperCase(),
      status: 'مكتمل',
    };
  }

  // الوضع الحقيقي
  try {
    const res = await fetch(`${WESH_API_URL}/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${WESH_API_KEY}`,
      },
      body: JSON.stringify({
        destination_account: account,
        amount: usdAmount,
        currency: 'USD',
        reference,
      }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data?.message || 'wesh transfer failed' };
    return {
      ok: true,
      providerRef: data.id || data.reference,
      status: data.status === 'completed' ? 'مكتمل' : 'معلق',
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
