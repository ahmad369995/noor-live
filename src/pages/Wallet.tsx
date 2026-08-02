import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, TrendingUp } from "lucide-react";
import { useStore } from "../lib/store";
import { COIN_PRICE_USD, coinsToUSD, creatorEarningsUSD, fmt } from "../lib/data";
import Coin from "../components/Coin";
import WeshWithdraw from "../components/WeshWithdraw";
import BackendStatus from "../components/BackendStatus";

const PACKS = [
  { coins: 100, bonus: 0, price: 1.4 },
  { coins: 500, bonus: 25, price: 6.9 },
  { coins: 1000, bonus: 80, price: 13.9 },
  { coins: 5000, bonus: 600, price: 64 },
  { coins: 10000, bonus: 1500, price: 119 },
  { coins: 50000, bonus: 10000, price: 549 },
];

export default function Wallet() {
  const wallet = useStore((s) => s.wallet);
  const earnings = useStore((s) => s.earnings);
  const topUp = useStore((s) => s.topUp);
  const weshAccount = useStore((s) => s.weshAccount);
  const setWeshAccount = useStore((s) => s.setWeshAccount);
  const [flash, setFlash] = useState<number | null>(null);

  // تعبئة رقم حساب wesh الافتراضي أول مرة
  useEffect(() => {
    if (!weshAccount) setWeshAccount("71750873");
  }, [weshAccount, setWeshAccount]);

  function buy(i: number, coins: number, bonus: number) {
    topUp(coins + bonus);
    setFlash(i);
    setTimeout(() => setFlash(null), 1200);
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      <h1 className="mt-4 font-display text-2xl font-black">المحفظة 💰</h1>

      <BackendStatus />

      {/* balances */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-gradient-to-br from-gold/25 to-gold2/10 p-4 ring-1 ring-gold/20">
          <div className="flex items-center gap-1.5 text-xs text-white/70">
            <Coin size={14} /> رصيدك (نقاط)
          </div>
          <div className="mt-1 font-display text-3xl font-black text-gold">{wallet.toLocaleString("en-US")}</div>
          <div className="text-xs text-white/60">≈ ${coinsToUSD(wallet).toFixed(2)}</div>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-emerald-500/25 to-cyan/10 p-4 ring-1 ring-emerald-400/20">
          <div className="flex items-center gap-1.5 text-xs text-white/70">
            <TrendingUp size={14} /> أرباحك
          </div>
          <div className="mt-1 font-display text-3xl font-black text-emerald-300">
            ${creatorEarningsUSD(earnings).toFixed(2)}
          </div>
          <div className="text-xs text-white/60">من {fmt(earnings)} نقطة مستلمة</div>
        </div>
      </div>

      <WeshWithdraw />

      {/* how it works */}
      <div className="mt-5 rounded-2xl bg-white/5 p-4 text-sm ring-1 ring-white/5">
        <div className="font-bold text-white/90">كيف تعمل النقاط؟</div>
        <ul className="mt-2 space-y-1 text-muted">
          <li>• كل هدية = عدد من النقاط (قلب 5، وردة 10، خاتم 199…).</li>
          <li>• سعر النقطة الواحدة للمشتري ${COIN_PRICE_USD.toFixed(3)}.</li>
          <li>• صاحب اللايف يكسب 50% من قيمة كل هدية تصله.</li>
          <li>• تسحب أرباحك مباشرة إلى حسابك في <span className="font-bold text-[#00d68f]">wesh</span> بشكل فوري.</li>
        </ul>
      </div>

      {/* packs */}
      <h2 className="mt-6 mb-3 font-display text-lg font-black">اشحن نقاطك</h2>
      <div className="grid grid-cols-2 gap-3">
        {PACKS.map((p, i) => (
          <motion.button
            key={i}
            whileTap={{ scale: 0.96 }}
            onClick={() => buy(i, p.coins, p.bonus)}
            className="relative overflow-hidden rounded-2xl bg-panel p-4 text-right ring-1 ring-white/10"
          >
            {p.bonus > 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-rose2 px-2 py-0.5 text-[10px] font-black">
                +{p.bonus} هدية
              </span>
            )}
            <div className="flex items-center gap-1.5">
              <Coin size={22} />
              <span className="font-display text-xl font-black">{p.coins.toLocaleString("en-US")}</span>
            </div>
            <div className="mt-2 rounded-full bg-gold py-1.5 text-center text-sm font-black text-ink">
              ${p.price}
            </div>
            {flash === i && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 grid place-items-center bg-emerald-500/90"
              >
                <Check size={40} strokeWidth={3} />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
