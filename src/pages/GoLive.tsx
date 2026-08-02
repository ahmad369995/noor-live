import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Video, VideoOff, Radio, Coins, DollarSign, Users, Wifi } from "lucide-react";
import { GIFTS, randomName, creatorEarningsUSD, fmt, CATEGORIES } from "../lib/data";
import { useStore } from "../lib/store";
import { liveActions, useLive, type LiveStream } from "../lib/live";
import { lazy, Suspense } from "react";
import { livekitEnabled } from "../lib/livekit";
const LiveKitStage = lazy(() => import("../components/LiveKitStage"));
import Coin from "../components/Coin";

type Incoming = { id: string; name: string; emoji: string; giftName: string; coins: number };

export default function GoLive() {
  const [live, setLive] = useState(false);
  const [streamActive, setStreamActive] = useState(false);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [viewers, setViewers] = useState(0);
  const [feed, setFeed] = useState<Incoming[]>([]);
  const [floats, setFloats] = useState<{ id: string; emoji: string; x: number }[]>([]);
  const [title, setTitle] = useState("أهلاً بكم في بثي 💜");
  const [category, setCategory] = useState("دردشة");
  const roomIdRef = useRef<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const addEarnings = useStore((s) => s.addEarnings);
  const { userId, displayName, avatar, country } = useStore();
  const connected = useLive((s) => s.connected);
  const [realVideo, setRealVideo] = useState(false); // LiveKit مفعّل؟

  useEffect(() => {
    livekitEnabled().then(setRealVideo);
  }, []);

  async function start() {
    // مع LiveKit تُدار الكاميرا داخل LiveKitStage (بثّ حقيقي بين الأجهزة)
    if (!realVideo) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (videoRef.current) videoRef.current.srcObject = stream;
        setStreamActive(true);
      } catch {
        setStreamActive(false);
      }
    } else {
      setStreamActive(true);
    }
    setLive(true);

    // إنشاء بث لحظي يظهر لكل المشاهدين فوراً
    const roomId = "room_" + Math.random().toString(36).slice(2, 10);
    roomIdRef.current = roomId;
    const stream: LiveStream = {
      room_id: roomId,
      host_id: userId,
      title: title.trim() || "بث مباشر",
      category,
      viewers: Math.floor(Math.random() * 30 + 8),
      total_coins: 0,
      started_at: new Date().toISOString(),
      host: {
        id: userId,
        display_name: displayName,
        handle: displayName,
        avatar_url: avatar,
        country: country || "🌍",
      },
      video: `/live/stream${Math.floor(Math.random() * 6) + 1}.mp4`,
    };
    liveActions.start(stream);
  }

  function stop() {
    const s = videoRef.current?.srcObject as MediaStream | null;
    s?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
    setStreamActive(false);

    // إنهاء البث — يُزال فوراً من قائمة البثوث النشطة
    if (roomIdRef.current) {
      liveActions.end(userId, roomIdRef.current);
      roomIdRef.current = null;
    }
  }

  // تحديث عداد المشاهدين والأرباح للبث اللحظي
  useEffect(() => {
    if (!live || !roomIdRef.current) return;
    liveActions.viewers(roomIdRef.current, viewers);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewers, live]);

  // إنهاء البث تلقائياً عند مغادرة الصفحة
  useEffect(() => {
    return () => {
      if (roomIdRef.current) liveActions.end(userId, roomIdRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!live) return;
    setViewers(Math.floor(Math.random() * 40 + 12));
    const grow = setInterval(() => setViewers((v) => v + Math.floor(Math.random() * 6)), 2500);
    const gifts = setInterval(() => {
      const g = GIFTS[Math.floor(Math.random() * GIFTS.length)];
      const name = randomName();
      const item: Incoming = {
        id: Math.random().toString(36).slice(2),
        name,
        emoji: g.emoji,
        giftName: g.name,
        coins: g.coins,
      };
      setFeed((f) => [item, ...f].slice(0, 30));
      setSessionCoins((c) => c + g.coins);
      addEarnings(g.coins);
      // بثّ الهدية وتحديث إجمالي نقاط البث لحظياً للمشاهدين
      if (roomIdRef.current) liveActions.gift(roomIdRef.current, { emoji: g.emoji, name: g.name, coins: g.coins });
      const fl = { id: item.id, emoji: g.emoji, x: Math.random() * 60 + 15 };
      setFloats((p) => [...p, fl]);
      setTimeout(() => setFloats((p) => p.filter((x) => x.id !== fl.id)), 2400);
    }, 2200);
    return () => {
      clearInterval(grow);
      clearInterval(gifts);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      <h1 className="mt-4 font-display text-2xl font-black">
        ابدأ البث المباشر 🎬
      </h1>
      <p className="mt-1 text-sm text-muted">
        شغّل اللايف، والمشاهدين يرسلون لك القلوب والورود والخواتم — كل هدية نقاط تتحول لأرباح فورية.
      </p>

      {/* حالة الاتصال بالبث اللحظي */}
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-muted ring-1 ring-white/5">
        <Wifi size={13} className={connected ? "text-emerald-400" : "text-muted"} />
        {connected ? "متصل بالبث اللحظي — بثك سيظهر لكل المشاهدين فور بدئه." : "جارٍ الاتصال..."}
      </div>

      {/* حالة الفيديو الحقيقي (LiveKit) */}
      <div
        className={`mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] ring-1 ${
          realVideo
            ? "bg-emerald-500/10 text-emerald-300 ring-emerald-400/25"
            : "bg-amber-500/10 text-amber-300 ring-amber-400/20"
        }`}
      >
        <Video size={13} />
        {realVideo
          ? "الفيديو الحقيقي مُفعّل (LiveKit) — كاميرتك تُبَثّ فعلياً لأجهزة المشاهدين."
          : "وضع المعاينة — لتفعيل بثّ الكاميرا الحقيقي بين الأجهزة اضبط مفاتيح LiveKit في الخادم."}
      </div>

      {/* إعداد البث قبل البدء */}
      {!live && (
        <div className="mt-4 space-y-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/5">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-white/80">عنوان البث</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              placeholder="عن ماذا سيكون بثك؟"
              className="w-full rounded-xl bg-white/10 px-3 py-2.5 text-sm outline-none ring-1 ring-white/10 focus:ring-rose"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-white/80">التصنيف</label>
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {CATEGORIES.filter((c) => c !== "الكل").map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    category === c ? "bg-rose2 text-white" : "bg-white/10 text-white/80"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="relative mt-4 aspect-[3/4] overflow-hidden rounded-3xl bg-panel ring-1 ring-white/10">
        {realVideo && live && roomIdRef.current ? (
          <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">جارٍ تحميل الفيديو…</div>}>
            <LiveKitStage
              role="host"
              room={roomIdRef.current}
              identity={userId}
              name={displayName}
            />
          </Suspense>
        ) : (
          <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
        )}
        {!realVideo && !streamActive && (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-ink2 to-panel text-center">
            <div>
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white/10">
                {live ? <Radio className="text-rose" size={34} /> : <VideoOff size={34} className="text-muted" />}
              </div>
              <p className="mt-3 text-sm text-muted px-8">
                {live ? "الكاميرا غير متاحة — لكن اللايف التجريبي شغّال والأرباح تتدفق" : "الكاميرا مطفأة"}
              </p>
            </div>
          </div>
        )}

        {/* floating gifts */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {floats.map((f) => (
            <span key={f.id} className="float-gift absolute bottom-16 text-4xl" style={{ left: `${f.x}%` }}>
              {f.emoji}
            </span>
          ))}
        </div>

        {live && (
          <>
            <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-rose2 px-2.5 py-1 text-xs font-black live-pulse">
              ● مباشر
            </div>
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs font-bold backdrop-blur">
              <Users size={13} /> {viewers}
            </div>
            <div className="absolute left-3 top-12 flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1.5 text-sm font-black text-gold backdrop-blur ring-1 ring-gold/30">
              <Coin size={15} /> {fmt(sessionCoins)}
            </div>
          </>
        )}
      </div>

      {/* stats */}
      {live && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat icon={<Coins size={16} className="text-gold" />} label="نقاط الجلسة" value={fmt(sessionCoins)} />
          <Stat
            icon={<DollarSign size={16} className="text-emerald-400" />}
            label="أرباحك"
            value={`$${creatorEarningsUSD(sessionCoins).toFixed(2)}`}
          />
          <Stat icon={<Users size={16} className="text-cyan" />} label="مشاهدين" value={String(viewers)} />
        </div>
      )}

      <button
        onClick={live ? stop : start}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-display text-lg font-black shadow-lg transition active:scale-[.98] ${
          live ? "bg-white/10 text-white" : "bg-gradient-to-r from-rose2 to-violet text-white"
        }`}
      >
        {live ? (
          <>
            <VideoOff size={22} /> إنهاء البث
          </>
        ) : (
          <>
            <Video size={22} /> ابدأ اللايف الآن
          </>
        )}
      </button>

      {/* incoming gifts feed */}
      {live && (
        <div className="mt-5">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-white/80">
            🎁 هدايا واردة
          </h3>
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {feed.map((f) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3 rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/5"
                >
                  <span className="text-2xl">{f.emoji}</span>
                  <div className="flex-1 text-sm">
                    <span className="font-extrabold text-cyan">{f.name}</span> أرسل{" "}
                    <span className="font-bold">{f.giftName}</span>
                  </div>
                  <div className="flex items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-xs font-bold text-gold">
                    <Coin size={12} /> +{f.coins}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/5 p-3 text-center ring-1 ring-white/5">
      <div className="mx-auto mb-1 flex justify-center">{icon}</div>
      <div className="text-lg font-black leading-none">{value}</div>
      <div className="mt-1 text-[10px] text-muted">{label}</div>
    </div>
  );
}
