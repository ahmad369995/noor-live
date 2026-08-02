import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { STREAMERS, CATEGORIES, fmt } from "../lib/data";
import StreamCard from "../components/StreamCard";
import LiveStreamCard from "../components/LiveStreamCard";
import { useLive } from "../lib/live";
import { Flame, TrendingUp, Radio, Wifi } from "lucide-react";

export default function Home() {
  const [cat, setCat] = useState("الكل");
  const liveStreams = useLive((s) => s.streams);
  const connected = useLive((s) => s.connected);

  const list = cat === "الكل" ? STREAMERS : STREAMERS.filter((s) => s.category === cat);
  const filteredLive =
    cat === "الكل" ? liveStreams : liveStreams.filter((s) => s.category === cat);
  const totalViewers = STREAMERS.reduce((a, s) => a + s.viewers, 0);

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      {/* Hero */}
      <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-rose2/30 via-violet/20 to-cyan/10 p-5 ring-1 ring-white/10">
        <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full bg-rose/30 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs font-bold text-rose">
            <Flame size={15} /> يبث الآن {STREAMERS.length + liveStreams.length} مبدع
          </div>
          <h1 className="mt-2 font-display text-2xl font-black leading-tight">
            شاهد، أرسل هدية،
            <br />
            وكل هدية تتحوّل لأرباح 🎁
          </h1>
          <p className="mt-1 text-sm text-muted">
            {fmt(totalViewers)} مشاهد متصل · القلوب والورود والخواتم كلها نقاط، وكل نقطة لها قيمة.
          </p>
        </div>
      </div>

      {/* Categories */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold transition ${
              cat === c ? "bg-white text-ink" : "bg-white/10 text-white/80 hover:bg-white/15"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Live now (real-time) */}
      <AnimatePresence>
        {filteredLive.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 mb-2 flex items-center gap-1.5 text-sm font-bold">
              <span className="flex items-center gap-1 rounded-full bg-rose2/20 px-2 py-0.5 text-rose">
                <Radio size={14} className="live-pulse" /> بثوث مباشرة الآن
              </span>
              <span className="text-xs text-muted">({filteredLive.length})</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <AnimatePresence>
                {filteredLive.map((s) => (
                  <LiveStreamCard key={s.room_id} s={s} />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* connection hint */}
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] text-muted ring-1 ring-white/5">
        <Wifi size={13} className={connected ? "text-emerald-400" : "text-muted"} />
        {connected
          ? "متصل بالبث اللحظي — أي بث جديد يظهر هنا فوراً."
          : "جارٍ الاتصال بالبث اللحظي..."}
        <span className="ms-auto opacity-70">جرّب: افتح «ابدأ لايف» في تبويب آخر</span>
      </div>

      <div className="mt-4 mb-2 flex items-center gap-1.5 text-sm font-bold text-white/80">
        <TrendingUp size={16} className="text-cyan" /> الأكثر رواجاً
      </div>

      <div className="grid grid-cols-2 gap-3">
        {list.map((s) => (
          <StreamCard key={s.id} s={s} />
        ))}
      </div>
    </div>
  );
}
