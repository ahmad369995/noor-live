# 🚀 دليل نشر تطبيق نور لايف — من الصفر إلى الإنتاج

هذا الدليل يشرح **خطوة بخطوة** كيف تجعل التطبيق حقيقياً بالكامل ومنشوراً على الإنترنت:
- ✅ خادم يعمل 24/7
- ✅ قاعدة بيانات مركزية تحفظ الأرصدة والتحويلات
- ✅ فيديو حقيقي ينتقل بين الأجهزة (LiveKit)

كل الخدمات المذكورة لها **خطة مجانية** تكفي للبدء والتجربة.

---

## 🗺️ نظرة عامة (3 أجزاء)

| الجزء | ماذا ننشر | أين (مجاناً) | الوقت |
|------|-----------|--------------|-------|
| 1️⃣ | قاعدة البيانات + الخادم | **Render** | ~7 دقائق |
| 2️⃣ | الفيديو الحقيقي | **LiveKit Cloud** | ~5 دقائق |
| 3️⃣ | الواجهة الأمامية | **Vercel** | ~3 دقائق |

**الترتيب مهم:** ابدأ بالجزء 2 (LiveKit) لأنك ستحتاج مفاتيحه في الجزء 1.

---

## 2️⃣ أولاً: الفيديو الحقيقي (LiveKit) — 5 دقائق

1. افتح **https://cloud.livekit.io** وسجّل دخول (مجاني، عبر GitHub/Google).
2. اضغط **Create Project** وسمِّه مثلاً `noor-live`.
3. من القائمة اذهب إلى **Settings → Keys**.
4. انسخ القيم الثلاث التالية (ستحتاجها بعد قليل):

```
LIVEKIT_URL         = wss://noor-live-xxxx.livekit.cloud   (يبدأ بـ wss://)
LIVEKIT_API_KEY     = APIxxxxxxxxxxxxx
LIVEKIT_API_SECRET  = ................................
```

> 💡 احتفظ بها مؤقتاً في ملف نصّي — لا تشاركها مع أحد. السر (Secret) سرّي تماماً.

---

## 1️⃣ ثانياً: الخادم + قاعدة البيانات (Render) — 7 دقائق

### الطريقة الأسهل: Blueprint (بضغطة واحدة)

المستودع يحتوي ملف `server/render.yaml` جاهز يُنشئ **الخادم وقاعدة البيانات معاً**.

1. ارفع الكود إلى مستودع GitHub (إن لم يكن مرفوعاً):
   ```bash
   git init && git add . && git commit -m "noor live"
   git branch -M main
   git remote add origin https://github.com/USERNAME/noor-live.git
   git push -u origin main
   ```

2. افتح **https://dashboard.render.com** → **New +** → **Blueprint**.
3. اربط مستودع GitHub، سيكتشف Render ملف `render.yaml` تلقائياً.
4. اضغط **Apply** — سينشئ Render:
   - قاعدة بيانات PostgreSQL باسم `noor-live-db`
   - خادم الويب `noor-live-api` (مربوط بالقاعدة تلقائياً)

5. بعد اكتمال النشر، افتح خدمة `noor-live-api` → تبويب **Environment**، وأضف مفاتيح LiveKit من الخطوة السابقة:
   ```
   LIVEKIT_URL         = wss://noor-live-xxxx.livekit.cloud
   LIVEKIT_API_KEY     = APIxxxxxxxxxxxxx
   LIVEKIT_API_SECRET  = ................................
   ```
   ثم **Save Changes** (سيعيد الخادم تشغيله تلقائياً).

6. ✅ تأكّد أن الخادم حيّ: افتح `https://noor-live-api.onrender.com/health`
   يجب أن ترى: `{"ok":true,"db":"connected","realtime":true}`

> 📝 **قاعدة البيانات تُهيّأ تلقائياً**: عند أول إقلاع، ينشئ الخادم كل الجداول
> ويعبّئ كتالوج الهدايا بنفسه (`runMigrations`) — لا حاجة لأي أمر يدوي.

### ملاحظة عن الخطة المجانية
خادم Render المجاني "ينام" بعد 15 دقيقة خمول ويستيقظ خلال ~30 ثانية عند أول طلب.
هذا طبيعي للتجربة؛ للإنتاج الجادّ رقِّ الخطة لاحقاً.

---

## 3️⃣ ثالثاً: الواجهة الأمامية (Vercel) — 3 دقائق

الواجهة منشورة الآن بوضع تجريبي. لربطها بالخادم الحقيقي:

1. في مشروع Vercel → **Settings → Environment Variables**، أضف:
   ```
   VITE_API_URL = https://noor-live-api.onrender.com
   ```
   (رابط خادمك من Render — **بدون** شرطة مائلة في آخره)

2. أعد النشر (**Deployments → ⋯ → Redeploy**) حتى يُطبَّق المتغيّر.

3. ✅ افتح التطبيق → صفحة **المحفظة**، ستجد الشارة تحوّلت إلى:
   **«متصل بخادم النقاط والأرباح الحقيقي»** ✅

---

## ✅ كيف تتأكد أن كل شيء يعمل حقيقياً؟

| الاختبار | النتيجة المتوقعة |
|---------|------------------|
| افتح `/health` على خادم Render | `{"ok":true,"db":"connected"}` |
| صفحة المحفظة | شارة خضراء «متصل بالخادم الحقيقي» |
| صفحة «ابدأ لايف» | شارة «الفيديو الحقيقي مُفعّل (LiveKit)» |
| ابدأ بثاً من هاتف، افتح الرابط من جهاز آخر | ترى **صورتك الحقيقية** تنتقل بين الجهازين 🎥 |
| أرسل هدية | الرصيد ينقص، أرباح المضيف تزيد، ويُسجَّل في القاعدة |
| اسحب إلى wesh | تُسجَّل العملية بحالتها في قاعدة البيانات |

---

## 🔀 بدائل الاستضافة

### Railway (بدل Render)
المستودع يحتوي `server/railway.json` و`server/Dockerfile`:
1. **railway.app** → New Project → Deploy from GitHub → اختر `server` كجذر.
2. أضف قاعدة بيانات: **New → Database → PostgreSQL** (يُضبط `DATABASE_URL` تلقائياً).
3. أضف متغيّرات LiveKit في **Variables**.

### قاعدة بيانات مجانية منفصلة (Neon / Supabase)
إن أردت قاعدة بيانات مستقلة:
1. **neon.tech** → أنشئ مشروعاً → انسخ `Connection String`.
2. ضعه في `DATABASE_URL` (تأكّد أنه يحوي `?sslmode=require`).

---

## 🔐 قائمة متغيّرات البيئة (مرجع)

### الخادم (`server/.env`)
```env
DATABASE_URL=postgres://...            # يضبطه Render تلقائياً
PORT=4000
CORS_ORIGIN=https://your-app.vercel.app   # أو * للتجربة
LIVEKIT_URL=wss://xxxx.livekit.cloud
LIVEKIT_API_KEY=APIxxxx
LIVEKIT_API_SECRET=xxxx
# (اختياري) للسحب الحقيقي عبر wesh:
WESH_API_URL=https://api.wesh.example.com/v1
WESH_API_KEY=sk_live_xxxx
```

### الواجهة (Vercel Environment Variables)
```env
VITE_API_URL=https://noor-live-api.onrender.com
```

---

## 🧪 التشغيل محلياً قبل النشر (اختياري)

```bash
# 1) الخادم
cd server
cp .env.example .env          # ثم عدّل القيم
npm install
npm start                     # يُهيّئ القاعدة ويعمل على :4000

# 2) الواجهة (نافذة أخرى)
cd ..
echo "VITE_API_URL=http://localhost:4000" > .env
npm install
npm run dev
```

---

## ❓ حل المشكلات

| المشكلة | الحل |
|--------|------|
| `/health` يرجع `ok:false` | تأكّد أن `DATABASE_URL` مضبوط وأن القاعدة تعمل |
| الواجهة لا تتصل بالخادم | تحقّق من `VITE_API_URL` وأنه **بدون** `/` أخيرة، وأعد النشر |
| خطأ CORS في المتصفح | اضبط `CORS_ORIGIN` على رابط Vercel أو `*` مؤقتاً |
| الفيديو لا يظهر بين الأجهزة | تأكّد من مفاتيح LiveKit الثلاثة وأن `/api/livekit/status` يرجع `enabled:true` |
| Render "نائم" وبطيء أول مرة | طبيعي في الخطة المجانية (يستيقظ خلال ~30 ثانية) |

---

تفاصيل تقنية أعمق (المخطط، الـ APIs، منطق الأرباح) موجودة في **`server/README.md`**.
