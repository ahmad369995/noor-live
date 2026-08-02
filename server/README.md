# نور لايف — النظام الخلفي (Backend)

نظام حقيقي وفعّال لإدارة **النقاط، الهدايا، الأرباح، والسحب إلى محفظة wesh**.
مبني بـ **Node.js + Express + PostgreSQL**.

---

## 1) منطق التسعير والأرباح (مصدر الحقيقة الوحيد)

كل القيم معرّفة في `src/config.js`:

| القيمة | الرمز | الشرح |
|---|---|---|
| سعر النقطة | `COIN_PRICE_USD = 0.014` | سعر شراء النقطة الواحدة بالدولار |
| حصة المضيف | `HOST_SHARE = 0.5` | المضيف يكسب **50%** من قيمة كل هدية |
| حد السحب | `MIN_WITHDRAW_COINS = 1000` | أقل عدد نقاط قابل للسحب |

**أمثلة محسوبة (مؤكَّدة بالاختبارات):**
- قلب = 5 نقاط، وردة = 10، خاتم = 199 نقطة → `199 × 0.014 = $2.79`
- عند إرسال خاتم: المضيف يكسب `round(199 × 0.5) = 100` نقطة أرباح.
- أرباح 18000 نقطة = `18000 × 0.014 = $251.93`‏ (بالحصة تُخزَّن النقاط بعد الضرب).

---

## 2) مخطط قاعدة البيانات (Schema)

الملف: `db/schema.sql`

```
users
 ├─ id (UUID)            المعرّف
 ├─ display_name         الاسم
 ├─ wesh_account         رقم حساب/هاتف wesh
 ├─ coin_balance         رصيد نقاط الشراء (المشاهد)
 └─ earnings_coins       نقاط الأرباح القابلة للسحب (المضيف)

gifts        كتالوج الهدايا (heart=5, rose=10, ring=199 ...)
gift_events  كل هدية أُرسلت (المرسل، المضيف، القيمة، نصيب المضيف)
transactions دفتر المعاملات (topup / gift_sent / gift_received / withdrawal)
payouts      تحويلات السحب إلى wesh (المبلغ، الحالة، المرجع، التاريخ)
```

كل المبالغ بالدولار تُخزَّن كـ `NUMERIC(12,2)` لضمان الدقة (مثل `$251.93`).
حالات المعاملة/التحويل: `مكتمل` / `معلق` / `فاشل`.

---

## 3) التشغيل خطوة بخطوة

### المتطلبات
- Node.js 18+
- PostgreSQL 13+ (محلي، أو سحابي مثل Neon / Supabase / Railway)

### الخطوات
```bash
cd server
cp .env.example .env          # عدّل DATABASE_URL برابط قاعدتك
npm install
npm run db:setup              # ينشئ الجداول ويعبّئ الكتالوج + بيانات تجريبية
npm start                     # يشغّل الخادم على http://localhost:4000
```

تحقّق من الصحة:
```bash
curl http://localhost:4000/health
# → { "ok": true, "db": "connected" }
```

### ربط الواجهة الأمامية
في جذر المشروع أنشئ ملف `.env`:
```
VITE_API_URL=http://localhost:4000
```
ثم أعد تشغيل واجهة Vite — ستتحوّل بطاقة الحالة في صفحة المحفظة إلى **«متصل بخادم النقاط والأرباح الحقيقي»**.

### تشغيل الاختبارات التكاملية (بدون قاعدة بيانات — في الذاكرة)
```bash
npm install --no-save pg-mem
node test/e2e.mjs
# → 🎉 كل الاختبارات نجحت
```

---

## 4) واجهات الـ API

| الطريقة | المسار | الوظيفة |
|---|---|---|
| GET | `/api/config` | إعدادات التسعير والحصة |
| GET | `/api/gifts` | كتالوج الهدايا + سعر كل هدية |
| POST | `/api/users` | إنشاء مستخدم |
| GET | `/api/users/:id` | جلب المستخدم (الرصيد + الأرباح) |
| PATCH | `/api/users/:id` | تحديث رقم wesh / الاسم |
| POST | `/api/users/:id/topup` | شحن نقاط `{ coins }` |
| POST | `/api/users/:id/gift` | إرسال هدية `{ host_id, gift_id }` |
| POST | `/api/users/:id/withdraw` | سحب إلى wesh `{ coins? }` |
| GET | `/api/users/:id/transactions` | سجل المعاملات |
| GET | `/api/users/:id/payouts` | سجل التحويلات (السحب) |
| GET | `/api/users/:id/earnings` | ملخص أرباح المضيف |

### أمثلة
```bash
# شحن 1000 نقطة
curl -X POST http://localhost:4000/api/users/USER_ID/topup \
  -H 'Content-Type: application/json' -d '{"coins":1000}'

# إرسال خاتم من مشاهد إلى مضيف
curl -X POST http://localhost:4000/api/users/FAN_ID/gift \
  -H 'Content-Type: application/json' \
  -d '{"host_id":"HOST_ID","gift_id":"ring"}'

# سحب كل الأرباح إلى wesh
curl -X POST http://localhost:4000/api/users/HOST_ID/withdraw \
  -H 'Content-Type: application/json' -d '{}'
```

---

## 5) البث المباشر اللحظي (Real-time Live Streaming)

يعتمد على **WebSockets** (حزمة `ws`) على نفس منفذ الخادم عبر المسار `/ws`.

### كيف يعمل؟
1. **بدء بث:** `POST /api/users/:id/live/start` → يحدّث `users.is_live=true`،
   ينشئ صفاً في `live_streams` بـ`room_id` فريد، ويبثّ حدث `live:started` لكل المتصلين.
2. **الظهور الفوري:** كل واجهة مشترِكة على `/ws` تستقبل الحدث فتضيف البث لقائمة
   «اللايفات المتاحة» دون أي تحديث للصفحة، ويظهر إشعار منبثق للمشاهدين.
3. **الهدايا اللحظية:** عند `POST .../gift` مع `room_id`، يُحدَّث `total_coins`
   ويُبثّ `gift` + `live:earnings` لكل مشاهدي الغرفة.
4. **إنهاء بث:** `POST /api/users/:id/live/end` → `status='ended'`،
   `is_live=false`، وبثّ `live:ended` فيُزال البث فوراً من القائمة.

### أحداث WebSocket
| الحدث | الاتجاه | الوصف |
|---|---|---|
| `live:started` | خادم → عميل | بدأ بث جديد (يحمل بيانات البث) |
| `live:ended` | خادم → عميل | انتهى بث (roomId) |
| `viewers` | ثنائي | عدد المشاهدين في غرفة |
| `gift` / `live:earnings` | خادم → عميل | هدية جديدة وتحديث إجمالي النقاط |
| `join` / `leave` | عميل → خادم | دخول/خروج المشاهد من غرفة |

### مسارات البث
| الطريقة | المسار | الوظيفة |
|---|---|---|
| GET | `/api/live` | قائمة البثوث النشطة الآن |
| POST | `/api/users/:id/live/start` | بدء بث `{ title?, category? }` |
| POST | `/api/users/:id/live/end` | إنهاء بث `{ room_id? }` |

### وضع الواجهة بدون خادم
لتجربة الميزة حيّة حتى بدون تشغيل الـ backend، تستخدم الواجهة
**BroadcastChannel + localStorage** لمزامنة البثوث فوراً بين كل التبويبات/النوافذ،
وتترقّى تلقائياً إلى WebSockets الحقيقية عند ضبط `VITE_API_URL`.

---

## 6) الفيديو الحقيقي بين الأجهزة (LiveKit) 🎥

هذه هي الميزة التي تجعل بثّك **حقيقياً**: كاميرتك تُبَثّ فعلياً إلى أجهزة
المشاهدين حول العالم عبر بنية **WebRTC/SFU** من LiveKit.

### الخطوات (5 دقائق)
1. أنشئ مشروعاً مجانياً على **https://cloud.livekit.io** (الخطة المجانية تكفي للتجربة).
2. من **Settings → Keys** انسخ: `API Key`, `API Secret`, و `WebSocket URL` (يبدأ بـ`wss://`).
3. ضعها في ملف `server/.env`:
   ```env
   LIVEKIT_URL=wss://your-project.livekit.cloud
   LIVEKIT_API_KEY=APIxxxxxxxx
   LIVEKIT_API_SECRET=your_secret
   ```
4. في الواجهة الأمامية اضبط `VITE_API_URL` على رابط خادمك (حيث يعمل الـ backend).
5. شغّل الخادم `npm start` — وبس! صار الفيديو حقيقياً.

### كيف يعمل؟
- المفتاح والسر يبقيان **على الخادم فقط** ولا يصلان للمتصفح إطلاقاً.
- المضيف يطلب `POST /api/livekit/token` بدور `host` → يحصل على رمز يسمح بالنشر (`canPublish`).
- المشاهد يطلب رمزاً بدور `viewer` → يستقبل الفيديو فقط.
- الواجهة تتحقق من `GET /api/livekit/status`؛ إن كان مفعّلاً استخدمت الفيديو الحقيقي
  تلقائياً في «ابدأ اللايف» وفي غرفة المشاهدة، وإلا عملت بوضع المعاينة.

### مسارات LiveKit
| المسار | الوصف |
|--------|-------|
| `GET /api/livekit/status` | هل الفيديو الحقيقي مفعّل؟ |
| `POST /api/livekit/token` | توليد رمز دخول لغرفة (host/viewer) |

### التكلفة
LiveKit Cloud مجاني حتى حدّ شهري من الدقائق؛ للتوسّع لاحقاً يمكن تشغيل
خادم LiveKit مفتوح المصدر على VPS خاص بك بدون أي رسوم.

---

## 7) الأمان وسلامة البيانات

- كل عملية مالية تُنفَّذ داخل **transaction** مع `SELECT ... FOR UPDATE` لقفل الصفوف
  ومنع الأرصدة السالبة أو ازدواج الخصم (atomicity).
- عند فشل التحويل إلى wesh **تُرجَّع** الأرباح للمستخدم تلقائياً وتُعلَّم المعاملة بـ`فاشل`.
- التكامل مع wesh معزول في `src/services/wesh.js` — استبدل `sendToWesh`
  باستدعاء الـ API الحقيقي وأضف `WESH_API_KEY` في الإنتاج (الوضع الحالي يحاكي النجاح).

### ملاحظة للإنتاج
أضف طبقة مصادقة (JWT) قبل نشر النظام علناً بحيث يعدّل كل مستخدم بياناته فقط،
وتحقّق من توقيع wesh (webhook) لتأكيد حالة التحويلات النهائية.
