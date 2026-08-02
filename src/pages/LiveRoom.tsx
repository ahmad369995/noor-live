import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Eye, Heart, Gift as GiftIcon, Send, Volume2, VolumeX } from "lucide-react";
import { STREAMERS, GIFTS, fmt, randomName, creatorEarningsUSD, type Gift, type Streamer } from "../lib/data";
import { useStore } from "../lib/store";
import { useLive } from "../lib/live";
import { lazy, Suspense } from "react";
import { livekitEnabled } from "../lib/livekit";
const LiveKitStage = lazy(() => import("../components/LiveKitStage"));
import GiftDrawer from "../components/GiftDrawer";
import Coin from "../components/Coin";

type FloatItem = { id: string; emoji: string; x: number };
type ChatMsg = { id: string; name: string; text: string; gift?: Gift; you?: boolean };

const CHATS = [
  "أهلاً يا حلوين 👋",
  "صوتك جميل ❤️",
  "استمر إبداع 🔥",
  "من السعودية 🇸🇦",
  "أول مرة أدخل لايفك",
  "متابعك من زمان",
  "الله يوفقك 🙏",
  "منورين 🌟",
];

export default function LiveRoom() {
  const { id } = useParams();
  const liveStreams = useLive((s) => s.streams);

  // يدعم البثوات الحقيقية (room_id) والبثوات التجريبية (s1..s6)
  const liveMatch = liveStreams.find((s) => s.room_id === id);
  const streamer: Streamer =
    STREAMERS.find((s) => s.id === id) ??
    (liveMatch
      ? {
          id: liveMatch.room_id,
          name: liveMatch.host.display_name,
          handle: liveMatch.host.handle,
          avatar: liveMatch.host.avatar_url || "/avatars/a1.jpg",
          video: liveMatch.video || "/live/stream1.mp4",
          category: liveMatch.category,
          viewers: liveMatch.viewers,
          totalCoins: liveMatch.total_coins,
          country: liveMatch.host.country,
          tags: [liveMatch.category],
        }
      : STREAMERS[0]);

  const sendGift = useStore((s) => s.sendGift);
  const addEarnings = useStore((s) => s.addEarnings);
  const displayName = useStore((s) => s.displayName);
  const userId = useStore((s) => s.userId);

  // فيديو حقيقي فقط للبثوث الحيّة (room_...) عند تفعيل LiveKit
  const isRealRoom = Boolean(liveMatch);
  const [realVideo, setRealVideo] = useState(false);
  useEffect(() => {
    if (isRealRoom) livekitEnabled().then(setRealVideo);
  }, [isRealRoom]);

  const [drawer, setDrawer] = useState(false);
  const [floats, setFloats] = useState<FloatItem[]>([]);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [sessionCoins, setSessionCoins] = useState(0);
  const [viewers, setViewers] = useState(streamer.viewers);
  const [muted, setMuted] = useState(true);
  const [banner, setBanner] = useState<{ name: string; gift: Gift } | null>(null);
  const [hearts, setHearts] = useState<FloatItem[]>([]);

  const chatRef = useRef<HTMLDivElement>(null);

  const pushChat = useCallback((m: ChatMsg) => {
    setChat((c) => [...c.slice(-40), m]);
  }, []);

  // simulated live chat + viewers + occasional gifts from others
  useEffect(() => {
    const t1 = setInterval(() => {
      pushChat({
        id: Math.random().toString(36).slice(2),
        name: randomName(),
        text: CHATS[Math.floor(Math.random() * CHATS.length)],
      });
    }, 2600);

    const t2 = setInterval(() => {
      setViewers((v) => Math.max(500, v + Math.floor(Math.random() * 40 - 15)));
    }, 3000);

    const t3 = setInterval(() => {
      const g = GIFTS[Math.floor(Math.random() * 5)]; // small gifts from crowd
      const name = randomName();
      floatEmoji(g.emoji, 3);
      pushChat({ id: Math.random().toString(36).slice(2), name, text: `أرسل ${g.name}`, gift: g });
      addEarnings(g.coins);
      setSessionCoins((c) => c + g.coins);
    }, 5200);

    return () => {
      clearInterval(t1);
      clearInterval(t2);
      clearInterval(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
  }, [chat]);

  function floatEmoji(emoji: string, count = 1) {
    const items: FloatItem[] = Array.from({ length: count }).map(() => ({
      id: Math.random().toString(36).slice(2),
      emoji,
      x: Math.random() * 60 + 10,
    }));
    setFloats((f) => [...f, ...items]);
    items.forEach((it) =>
      setTimeout(() => setFloats((f) => f.filter((x) => x.id !== it.id)), 2500)
    );
  }

  function handleSend(g: Gift) {
    const ok = sendGift(g.id, streamer.id, streamer.name);
    if (!ok) return;
    setDrawer(false);
    floatEmoji(g.emoji, g.tier === "أسطوري" ? 12 : g.tier === "مميز" ? 6 : 3);
    addEarnings(g.coins);
    setSessionCoins((c) => c + g.coins);
    pushChat({
      id: Math.random().toString(36).slice(2),
      name: displayName,
      text: `أرسلت ${g.name}`,
      gift: g,
      you: true,
    });
    setBanner({ name: displayName, gift: g });
    setTimeout(() => setBanner(null), 3200);
  }

  function tapHeart() {
    const it = { id: Math.random().toString(36).slice(2), emoji: "❤️", x: Math.random() * 30 + 60 };
    setHearts((h) => [...h, it]);
    setTimeout(() => setHearts((h) => h.filter((x) => x.id !== it.id)), 2400);
  }

  function sendMsg() {
    if (!input.trim()) return;
    pushChat({ id: Math.random().toString(36).slice(2), name: displayName, text: input.trim(), you: true });
    setInput("");
  }

  return (
    <div className="fixed inset-0 z-20 mx-auto max-w-xl bg-black">
      {/* video — فيديو حقيقي (LiveKit) للبثوث الحيّة، وإلا فيديو تجريبي */}
      {realVideo && liveMatch ? (
        <div className="absolute inset-0">
          <Suspense fallback={<div className="grid h-full place-items-center text-sm text-white/70">جارٍ الاتصال بالبث…</div>}>
            <LiveKitStage
              role="viewer"
              room={liveMatch.room_id}
              identity={userId + "_v"}
              name={displayName}
            />
          </Suspense>
        </div>
      ) : (
        <video
          key={streamer.id}
          src={streamer.video}
          autoPlay
          loop
          playsInline
          muted={muted}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />

      {/* floating gifts */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floats.map((f) => (
          <span
            key={f.id}
            className="float-gift absolute bottom-28 text-4xl drop-shadow-lg"
            style={{ left: `${f.x}%` }}
          >
            {f.emoji}
          </span>
        ))}
        {hearts.map((h) => (
          <span
            key={h.id}
            className="float-gift absolute bottom-24 text-3xl"
            style={{ left: `${h.x}%` }}
          >
            ❤️
          </span>
        ))}
      </div>

      {/* top */}
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <Link to="/" className="grid h-9 w-9 place-items-center rounded-full bg-black/40 backdrop-blur">
          <ArrowRight size={20} />
        </Link>
        <div className="flex items-center gap-2 rounded-full bg-black/40 p-1 pl-3 backdrop-blur">
          <img src={streamer.avatar} className="h-8 w-8 rounded-full object-cover" />
          <div className="leading-tight">
            <div className="text-sm font-extrabold">{streamer.name} {streamer.country}</div>
            <div className="text-[10px] text-white/70">@{streamer.handle}</div>
          </div>
        </div>
        <button className="rounded-full bg-rose2 px-3 py-1.5 text-xs font-black">متابعة +</button>
        <div className="ms-auto flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1.5 text-xs font-bold backdrop-blur">
          <Eye size={13} /> {fmt(viewers)}
        </div>
        <button
          onClick={() => setMuted((m) => !m)}
          className="grid h-9 w-9 place-items-center rounded-full bg-black/40 backdrop-blur"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* earnings ticker */}
      <div className="absolute right-3 top-20 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1.5 text-xs font-black text-gold backdrop-blur ring-1 ring-gold/30">
          <Coin size={14} /> {fmt(streamer.totalCoins + sessionCoins)}
        </div>
        <div className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300 backdrop-blur ring-1 ring-emerald-400/30">
          أرباح: ${creatorEarningsUSD(streamer.totalCoins + sessionCoins).toFixed(0)}
        </div>
      </div>

      {/* big gift banner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -60 }}
            className="absolute left-3 top-36 flex items-center gap-3 rounded-2xl bg-gradient-to-l from-rose2/90 to-violet/90 px-4 py-2.5 shadow-2xl backdrop-blur"
          >
            <span className="text-4xl pop-in">{banner.gift.emoji}</span>
            <div className="leading-tight">
              <div className="text-sm font-black">{banner.name}</div>
              <div className="text-xs">أرسل {banner.gift.name} ×{banner.gift.coins}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* chat */}
      <div
        ref={chatRef}
        className="no-scrollbar absolute bottom-24 left-0 right-0 max-h-[38vh] space-y-1.5 overflow-y-auto px-3 pb-2"
      >
        {chat.map((m) => (
          <div key={m.id} className="flex">
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-sm backdrop-blur ${
                m.gift
                  ? "bg-gradient-to-l from-gold/30 to-transparent"
                  : m.you
                  ? "bg-rose2/40"
                  : "bg-black/40"
              }`}
            >
              <span className={`font-extrabold ${m.you ? "text-rose" : "text-cyan"}`}>{m.name}</span>{" "}
              <span className="text-white/90">
                {m.gift && <span className="text-lg align-middle">{m.gift.emoji} </span>}
                {m.text}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* bottom bar */}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3 pb-5">
        <div className="flex flex-1 items-center gap-2 rounded-full bg-black/40 px-4 py-2.5 backdrop-blur ring-1 ring-white/10">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMsg()}
            placeholder="اكتب رسالة..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-white/50"
          />
          <button onClick={sendMsg} className="text-cyan">
            <Send size={18} />
          </button>
        </div>
        <button
          onClick={tapHeart}
          className="grid h-12 w-12 place-items-center rounded-full bg-white/10 backdrop-blur active:scale-90"
        >
          <Heart size={22} className="text-rose" fill="currentColor" />
        </button>
        <button
          onClick={() => setDrawer(true)}
          className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-gold to-gold2 text-ink shadow-lg active:scale-90"
        >
          <GiftIcon size={24} />
        </button>
      </div>

      <GiftDrawer open={drawer} onClose={() => setDrawer(false)} onSend={handleSend} />
    </div>
  );
}
