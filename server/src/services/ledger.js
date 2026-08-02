// =====================================================================
//  منطق الأعمال الأساسي: شحن / إرسال هدية / سحب
//  كل عملية تتم داخل transaction لضمان تطابق الأرصدة مع الدفتر.
// =====================================================================
import { withTx, q } from '../db.js';
import {
  coinsToUSD, earningsCoinsToUSD, hostEarnCoins,
  MIN_WITHDRAW_COINS,
} from '../config.js';
import { sendToWesh } from './wesh.js';

// -------- شحن نقاط --------
export async function topUp(userId, coins) {
  if (!Number.isInteger(coins) || coins <= 0) throw httpErr(400, 'عدد نقاط غير صالح');
  return withTx(async (c) => {
    const u = await lockUser(c, userId);
    const newBal = Number(u.coin_balance) + coins;
    await c.query('UPDATE users SET coin_balance=$1 WHERE id=$2', [newBal, userId]);
    await c.query(
      `INSERT INTO transactions (user_id, type, coins, usd_amount, status, title)
       VALUES ($1,'topup',$2,$3,'مكتمل',$4)`,
      [userId, coins, coinsToUSD(coins), `شحن ${coins} نقطة`]
    );
    return { coin_balance: newBal };
  });
}

// -------- إرسال هدية --------
// يخصم من المرسل ويضيف أرباح المضيف (50%)، ويسجل الحدث والمعاملتين.
export async function sendGift(senderId, hostId, giftId) {
  if (senderId === hostId) throw httpErr(400, 'لا يمكن إرسال هدية لنفسك');
  return withTx(async (c) => {
    const gift = (await c.query('SELECT * FROM gifts WHERE id=$1', [giftId])).rows[0];
    if (!gift) throw httpErr(404, 'الهدية غير موجودة');

    // قفل الصفوف بترتيب ثابت لتجنب deadlock
    const [a, b] = [senderId, hostId].sort();
    const users = (await c.query('SELECT * FROM users WHERE id IN ($1,$2) FOR UPDATE', [a, b])).rows;
    const sender = users.find((u) => u.id === senderId);
    const host = users.find((u) => u.id === hostId);
    if (!sender) throw httpErr(404, 'المرسل غير موجود');
    if (!host) throw httpErr(404, 'المضيف غير موجود');

    if (Number(sender.coin_balance) < gift.coins) throw httpErr(402, 'رصيد النقاط غير كافٍ');

    const earn = hostEarnCoins(gift.coins);
    const newSenderBal = Number(sender.coin_balance) - gift.coins;
    const newHostEarn = Number(host.earnings_coins) + earn;

    await c.query('UPDATE users SET coin_balance=$1 WHERE id=$2', [newSenderBal, senderId]);
    await c.query('UPDATE users SET earnings_coins=$1 WHERE id=$2', [newHostEarn, hostId]);

    const ev = (await c.query(
      `INSERT INTO gift_events (sender_id, host_id, gift_id, coins, host_earn_coins)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [senderId, hostId, giftId, gift.coins, earn]
    )).rows[0];

    // معاملة خصم للمرسل
    await c.query(
      `INSERT INTO transactions (user_id, type, coins, usd_amount, status, title, ref_id, meta)
       VALUES ($1,'gift_sent',$2,$3,'مكتمل',$4,$5,$6)`,
      [senderId, -gift.coins, coinsToUSD(gift.coins), `أرسلت ${gift.name} ${gift.emoji}`, ev.id,
       JSON.stringify({ giftId, hostId })]
    );
    // معاملة استلام للمضيف
    await c.query(
      `INSERT INTO transactions (user_id, type, coins, usd_amount, status, title, ref_id, meta)
       VALUES ($1,'gift_received',$2,$3,'مكتمل',$4,$5,$6)`,
      [hostId, earn, earningsCoinsToUSD(earn), `استلمت ${gift.name} ${gift.emoji}`, ev.id,
       JSON.stringify({ giftId, senderId })]
    );

    return {
      giftEventId: ev.id,
      gift: { id: gift.id, name: gift.name, emoji: gift.emoji, coins: gift.coins },
      sender_balance: newSenderBal,
      host_earn_coins_added: earn,
      host_earnings_coins: newHostEarn,
      host_earnings_usd: earningsCoinsToUSD(newHostEarn),
    };
  });
}

// -------- سحب إلى wesh --------
export async function withdraw(userId, coins) {
  return withTx(async (c) => {
    const u = await lockUser(c, userId);
    if (!u.wesh_account) throw httpErr(400, 'لم يتم ربط حساب wesh بعد');

    // إذا لم يُحدد مبلغ → سحب كل الأرباح
    const amount = Number.isInteger(coins) && coins > 0 ? coins : Number(u.earnings_coins);
    if (amount > Number(u.earnings_coins)) throw httpErr(400, 'المبلغ يتجاوز الأرباح المتاحة');
    if (amount < MIN_WITHDRAW_COINS)
      throw httpErr(400, `الحد الأدنى للسحب ${MIN_WITHDRAW_COINS} نقطة`);

    const usd = earningsCoinsToUSD(amount);
    const newEarn = Number(u.earnings_coins) - amount;

    // خصم الأرباح فوراً (حجز) ثم إنشاء التحويل معلقاً
    await c.query('UPDATE users SET earnings_coins=$1 WHERE id=$2', [newEarn, userId]);
    const payout = (await c.query(
      `INSERT INTO payouts (user_id, coins, usd_amount, wesh_account, status)
       VALUES ($1,$2,$3,$4,'معلق') RETURNING *`,
      [userId, amount, usd, u.wesh_account]
    )).rows[0];

    await c.query(
      `INSERT INTO transactions (user_id, type, coins, usd_amount, status, title, ref_id, meta)
       VALUES ($1,'withdrawal',$2,$3,'معلق',$4,$5,$6)`,
      [userId, -amount, usd, `سحب إلى wesh ${u.wesh_account}`, payout.id,
       JSON.stringify({ wesh_account: u.wesh_account })]
    );

    return { payout, wesh_account: u.wesh_account, usd, amount };
  }).then(async (res) => {
    // مناداة مزوّد wesh خارج المعاملة (طلب شبكي)
    const r = await sendToWesh({
      account: res.wesh_account,
      usdAmount: res.usd,
      reference: res.payout.id,
    });

    const status = r.ok ? r.status : 'فاشل';
    await q(
      `UPDATE payouts SET status=$1, provider_ref=$2,
         completed_at = CASE WHEN $1='مكتمل' THEN now() ELSE NULL END
       WHERE id=$3`,
      [status, r.providerRef || null, res.payout.id]
    );
    await q('UPDATE transactions SET status=$1 WHERE ref_id=$2 AND type=$3',
      [status, res.payout.id, 'withdrawal']);

    // إذا فشل التحويل → إرجاع الأرباح
    if (!r.ok) {
      await q('UPDATE users SET earnings_coins = earnings_coins + $1 WHERE id=$2',
        [res.amount, res.payout.user_id]);
    }

    return {
      id: res.payout.id,
      coins: res.amount,
      usd_amount: res.usd,
      wesh_account: res.wesh_account,
      status,
      provider_ref: r.providerRef || null,
      error: r.ok ? undefined : r.error,
    };
  });
}

// -------- مساعدات --------
async function lockUser(c, userId) {
  const u = (await c.query('SELECT * FROM users WHERE id=$1 FOR UPDATE', [userId])).rows[0];
  if (!u) throw httpErr(404, 'المستخدم غير موجود');
  return u;
}

export function httpErr(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}
