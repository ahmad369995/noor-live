import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Gift as GiftIcon } from "lucide-react";
import { useStore } from "../lib/store";
import { creatorEarningsUSD, coinsToUSD, fmt } from "../lib/data";
import Coin from "../components/Coin";

export default function Profile() {
  const { displayName, setName, wallet, earnings, history } = useStore();
  const [editing, setEditing] = useState(false);
  const [name, setLocal] = useState(displayName);

  const spent = history.reduce((a, h) => a + h.coins, 0);

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      {/* header */}
      <div className="mt-5 flex items-center gap-4">
        <div className="grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-rose2 to-violet font-display text-3xl font-black">
          {displayName.charAt(0)}
        </div>
        <div className="flex-1">
          {editing ? (
            <div className="flex items-center gap-2">
              <input
                value={name}
                onChange={(e) => setLocal(e.target.value)}
                className="w-full rounded-lg bg-white/10 px-3 py-1.5 text-lg font-bold outline-none"
              />
              <button
                onClick={() => {
                  setName(name);
                  setEditing(false);
                }}
                className="rounded-lg bg-gold px-3 py-1.5 text-sm font-black text-ink"
              >
                حفظ
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-black">{displayName}</h1>
              <button onClick={() => setEditing(true)} className="text-muted">
                <Pencil size={16} />
              </button>
            </div>
          )}
          <p className="text-sm text-muted">عضو في نور لايف ✨</p>
        </div>
      </div>

      {/* stats */}
      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/5">
          <div className="flex justify-center"><Coin size={18} /></div>
          <div className="mt-1 text-lg font-black">{fmt(wallet)}</div>
          <div className="text-[10px] text-muted">رصيدك</div>
        </div>
        <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/5">
          <div className="text-lg">💸</div>
          <div className="text-lg font-black">${coinsToUSD(spent).toFixed(0)}</div>
          <div className="text-[10px] text-muted">أنفقت</div>
        </div>
        <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/5">
          <div className="text-lg">🤑</div>
          <div className="text-lg font-black text-emerald-300">${creatorEarningsUSD(earnings).toFixed(0)}</div>
          <div className="text-[10px] text-muted">أرباحك</div>
        </div>
      </div>

      <Link
        to="/wallet"
        className="mt-3 block w-full rounded-2xl bg-gradient-to-r from-gold to-gold2 py-3 text-center font-black text-ink"
      >
        شحن نقاط جديدة +
      </Link>

      {/* history */}
      <h2 className="mt-6 mb-3 flex items-center gap-1.5 font-display text-lg font-black">
        <GiftIcon size={18} className="text-rose" /> هداياك المرسلة
      </h2>
      {history.length === 0 ? (
        <div className="rounded-2xl bg-white/5 p-8 text-center text-sm text-muted ring-1 ring-white/5">
          لم ترسل أي هدية بعد — ادخل أي لايف وابدأ الكرم 🎁
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h.id} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/5">
              <span className="text-2xl">{h.emoji}</span>
              <div className="flex-1 text-sm">
                <span className="font-bold">{h.name}</span> إلى{" "}
                <span className="font-bold text-cyan">{h.streamerName}</span>
                <div className="text-[11px] text-muted">
                  {new Date(h.at).toLocaleString("ar", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-xs font-bold text-gold">
                <Coin size={12} /> {h.coins}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
