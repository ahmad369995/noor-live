import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus } from "lucide-react";
import { GIFTS, coinsToUSD, type Gift } from "../lib/data";
import { useStore } from "../lib/store";
import Coin from "./Coin";

export default function GiftDrawer({
  open,
  onClose,
  onSend,
}: {
  open: boolean;
  onClose: () => void;
  onSend: (g: Gift) => void;
}) {
  const wallet = useStore((s) => s.wallet);
  const topUp = useStore((s) => s.topUp);
  const [selected, setSelected] = useState<string>("ring");

  const sel = GIFTS.find((g) => g.id === selected)!;
  const canAfford = wallet >= sel.coins;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-panel/95 backdrop-blur-xl border-t border-white/10 max-w-xl mx-auto"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h3 className="font-display text-lg font-extrabold">إرسال هدية</h3>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold">
                  <Coin size={16} />
                  {wallet.toLocaleString("en-US")}
                  <button
                    onClick={() => topUp(1000)}
                    className="mr-1 grid h-5 w-5 place-items-center rounded-full bg-gold text-ink"
                    title="شحن نقاط"
                  >
                    <Plus size={13} strokeWidth={3} />
                  </button>
                </div>
                <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-white/10">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 px-4 pb-2 max-h-[42vh] overflow-y-auto no-scrollbar">
              {GIFTS.map((g) => {
                const active = g.id === selected;
                return (
                  <button
                    key={g.id}
                    onClick={() => setSelected(g.id)}
                    className={`relative flex flex-col items-center gap-1 rounded-2xl py-3 transition ${
                      active
                        ? "bg-gradient-to-b from-rose/30 to-violet/20 ring-2 ring-rose"
                        : "bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    {g.tier === "أسطوري" && (
                      <span className="absolute right-1 top-1 rounded-full bg-gold px-1.5 py-0.5 text-[8px] font-black text-ink">
                        أسطوري
                      </span>
                    )}
                    <span className="text-3xl drop-shadow">{g.emoji}</span>
                    <span className="text-[11px] font-bold text-white/90">{g.name}</span>
                    <span className="flex items-center gap-0.5 text-[11px] font-bold text-gold">
                      <Coin size={12} />
                      {g.coins}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 px-5 py-4 pb-6">
              <div className="text-xs text-muted">
                <div className="flex items-center gap-1 font-bold text-white">
                  {sel.emoji} {sel.name} · {sel.coins} نقطة
                </div>
                <div>≈ ${coinsToUSD(sel.coins).toFixed(2)}</div>
              </div>
              <button
                disabled={!canAfford}
                onClick={() => onSend(sel)}
                className={`rounded-2xl px-8 py-3 font-display font-extrabold shadow-lg transition ${
                  canAfford
                    ? "bg-gradient-to-r from-rose2 to-violet text-white active:scale-95"
                    : "bg-white/10 text-white/40"
                }`}
              >
                {canAfford ? "إرسال 🎁" : "رصيد غير كافٍ"}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
