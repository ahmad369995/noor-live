// اختبار تكاملي شامل للنظام باستخدام قاعدة بيانات في الذاكرة (pg-mem)
import { newDb } from 'pg-mem';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mem = newDb();

// دوال يحتاجها المخطط
mem.public.registerFunction({
  name: 'gen_random_uuid',
  returns: 'uuid',
  impure: true, // مهم: يمنع pg-mem من تخزين ناتج ثابت
  implementation: () => crypto.randomUUID(),
});
mem.registerExtension('pgcrypto', () => {});

const pg = mem.adapters.createPg();
const pool = new pg.Pool();
globalThis.__TEST_POOL__ = pool;

// تطبيق المخطط (مع تبسيط بعض الأنواع غير المدعومة في pg-mem)
let schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
schema = schema
  .replace(/CREATE EXTENSION[^;]*;/g, '')
  .replace(/TIMESTAMPTZ/g, 'timestamp')
  .replace(/JSONB/g, 'jsonb');
await pool.query(schema);

const { topUp, sendGift, withdraw } = await import('../src/services/ledger.js');
const { coinsToUSD, earningsCoinsToUSD } = await import('../src/config.js');

const ok = (c, m) => console.log(`${c ? '✅' : '❌'} ${m}`);
let pass = true;
const assert = (c, m) => { if (!c) pass = false; ok(c, m); };

// مستخدمون
const host = (await pool.query(
  `INSERT INTO users (display_name, handle, wesh_account, earnings_coins) VALUES ('لمى','host','71750873',0) RETURNING *`
)).rows[0];
const fan = (await pool.query(
  `INSERT INTO users (display_name, handle, coin_balance) VALUES ('معجب','fan',0) RETURNING *`
)).rows[0];

// 1) شحن نقاط
await topUp(fan.id, 1000);
let f = (await pool.query('SELECT coin_balance FROM users WHERE id=$1', [fan.id])).rows[0];
assert(Number(f.coin_balance) === 1000, `شحن 1000 نقطة → الرصيد = ${f.coin_balance}`);

// 2) إرسال خاتم (199 نقطة) → المضيف يكسب 50% = ~100 نقطة (تقريب 99.5→100)
const gift = await sendGift(fan.id, host.id, 'ring');
assert(gift.sender_balance === 801, `بعد إرسال خاتم: رصيد المرسل = ${gift.sender_balance} (متوقع 801)`);
assert(gift.host_earn_coins_added === 100, `أرباح المضيف من الخاتم = ${gift.host_earn_coins_added} نقطة (50% من 199)`);
assert(gift.host_earnings_usd === earningsCoinsToUSD(100), `قيمة الأرباح بالدولار = $${gift.host_earnings_usd}`);

// 3) رصيد غير كافٍ (قصر = 9999)
let caught = false;
try { await sendGift(fan.id, host.id, 'castle'); } catch (e) { caught = e.status === 402; }
assert(caught, 'منع إرسال هدية عند عدم كفاية الرصيد (402)');

// 4) بناء أرباح كافية للسحب ثم السحب إلى wesh
await topUp(fan.id, 10000); // رصيد المرسل الآن يكفي للقصر (9999)
await sendGift(fan.id, host.id, 'castle'); // +5000 نقطة أرباح للمضيف (50% من 9999 ≈ 5000)
let h = (await pool.query('SELECT earnings_coins FROM users WHERE id=$1', [host.id])).rows[0];
const earnBefore = Number(h.earnings_coins);
assert(earnBefore === 100 + 5000, `أرباح المضيف الكلية = ${earnBefore} نقطة`);

const payout = await withdraw(host.id, null); // سحب الكل
assert(payout.status === 'مكتمل', `حالة السحب = ${payout.status}`);
assert(payout.usd_amount === earningsCoinsToUSD(earnBefore), `مبلغ التحويل = $${payout.usd_amount}`);
assert(payout.wesh_account === '71750873', `التحويل إلى حساب wesh = ${payout.wesh_account}`);

h = (await pool.query('SELECT earnings_coins FROM users WHERE id=$1', [host.id])).rows[0];
assert(Number(h.earnings_coins) === 0, 'أرباح المضيف صارت 0 بعد السحب الكامل');

// 5) سجل التحويلات + المعاملات
const payouts = (await pool.query('SELECT * FROM payouts WHERE user_id=$1', [host.id])).rows;
assert(payouts.length === 1 && payouts[0].status === 'مكتمل', 'سجل التحويلات يحتوي عملية مكتملة');

const txs = (await pool.query('SELECT type, status FROM transactions WHERE user_id=$1', [host.id])).rows;
const received = txs.filter((t) => t.type === 'gift_received').length;
const withdrawals = txs.filter((t) => t.type === 'withdrawal').length;
assert(received === 2 && withdrawals === 1, `دفتر المضيف: ${received} استلام هدية + ${withdrawals} سحب`);

// 6) التحقق من دقة التسعير
assert(coinsToUSD(199) === 2.79, `تسعير: 199 نقطة = $${coinsToUSD(199)} (0.014×199)`);
assert(earningsCoinsToUSD(18000) === 252, `مثال أرباح: 18000 نقطة = $${earningsCoinsToUSD(18000)}`);

// 7) البث المباشر (Live Streaming) — بدء/قائمة/إنهاء
// نُبطل الـ realtime (WebSocket) في بيئة الاختبار
const streamsMod = await import('../src/services/streams.js');
// إعادة تعريف emit عبر mock بسيط غير ضروري — الدوال تستدعي emit التي تتحقق من wss=null

const s1 = await streamsMod.startLive(host.id, { title: 'أول بث', category: 'دردشة' });
assert(s1.room_id && s1.status === 'live', `بدء بث: room_id=${s1.room_id}`);

let hLive = (await pool.query('SELECT is_live FROM users WHERE id=$1', [host.id])).rows[0];
assert(hLive.is_live === true, 'حالة المستخدم is_live=true بعد البدء');

let liveList = await streamsMod.listLive();
assert(liveList.length === 1 && liveList[0].room_id === s1.room_id, `قائمة البثوث النشطة تحتوي البث (${liveList.length})`);

// إضافة هدية للبث تحدّث الإجمالي
await streamsMod.addGiftToStream(s1.room_id, 199, { emoji: '💍', name: 'خاتم', coins: 199 });
liveList = await streamsMod.listLive();
assert(liveList[0].total_coins === 199, `إجمالي نقاط البث تحدّث = ${liveList[0].total_coins}`);

// إنهاء البث يزيله من القائمة ويحدّث is_live
const ended = await streamsMod.endLive(host.id, s1.room_id);
assert(ended.ended === true, 'إنهاء البث');
hLive = (await pool.query('SELECT is_live FROM users WHERE id=$1', [host.id])).rows[0];
assert(hLive.is_live === false, 'حالة المستخدم is_live=false بعد الإنهاء');
liveList = await streamsMod.listLive();
assert(liveList.length === 0, 'قائمة البثوث فارغة بعد الإنهاء');

console.log('\n' + (pass ? '🎉 كل الاختبارات نجحت' : '⚠️ بعض الاختبارات فشلت'));
await pool.end();
process.exit(pass ? 0 : 1);
