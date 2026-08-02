import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Wallet2, ArrowLeftRight, Clock, Pencil, ShieldCheck } from "lucide-react";
import { useStore } from "../lib/store";
import { creatorEarningsUSD, fmt } from "../lib/data";
import Coin from "./Coin";

// wesh brand mark
function WeshLogo({ size = 22 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-lg font-black text-white"
      style={{
        width: size + 8,
        height: size + 8,
        fontSize: size * 0.62,
        background: "linear-gradient(135deg,#00d68f,#009e6b)",
        boxShadow: "0 2px 8px rgba(0,214,143,.35)",
      }}
    >
      W
    </span>
  );
}

export default function WeshWithdraw() {
  const earnings = useStore((s) => s.earnings);
  const weshAccount = useStore((s) => s.weshAccount);
  const setWeshAccount = useStore((s) => s.setWeshAccount);
  const withdraw = useStore((s) => s.withdraw);
  const completePayout = useStore((s) => s.completePayout);
  const payouts = useStore((s) => s.payouts);

  const [acc, setAcc] = useState(weshAccount);
  const [editingAcc, setEditingAcc] = useState(!weshAccount);
  const [amount, setAmount] = useState<number>(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setAcc(weshAccount);
  }, [weshAccount]);

  const validAcc = /^\d{6,12}$/.test(acc.trim());

  function saveAcc() {
    if (!validAcc) return;
    setWeshAccount(acc.trim());
    setEditingAcc(false);
  }

  function doWithdraw() {
    if (!weshAccount) return;
    const amt = amount > 0 ? amount : earnings;
    const p = withdraw(amt);
    if (!p) return;
    setDone(true);
    setAmount(0);
    // محاكاة تأكيد التحويل من wesh
    setTimeout(() => completePayout(p.id), 2600);
    setTimeout(() => setDone(false), 3200);
  }

  return (
    <div className="mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#00d68f]/15 to-[#009e6b]/5 ring-1 ring-[#00d68f]/25">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <WeshLogo />
        <div>
          <div className="font-display font-black leading-tight">سحب الأرباح إلى wesh</div>
          <div className="text-[11px] text-muted">تحويل فوري إلى محفظتك في wesh</div>
        </div>
        <span className="ms-auto flex items-center gap-1 rounded-full bg-[#00d68f]/20 px-2 py-1 text-[10px] font-bold text-[#00d68f]">
          <ShieldCheck size={12} /> مؤمّن
        </span>
      </div>

      <div className="p-4">
        {/* wesh account */}
        <label className="mb-1.5 block text-xs font-bold text-white/80">رقم حسابك في wesh</label>
        {editingAcc ? (
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10 focus-within:ring-[#00d68f]">
              <WeshLogo size={16} />
              <input
                dir="ltr"
                inputMode="numeric"
                value={acc}
                onChange={(e) => setAcc(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="71750873"
                className="w-full bg-transparent text-left font-bold tracking-wider outline-none placeholder:text-white/40"
              />
            </div>
            <button
              onClick={saveAcc}
              disabled={!validAcc}
              className="rounded-xl bg-[#00d68f] px-4 py-2.5 text-sm font-black text-ink disabled:opacity-40"
            >
              حفظ
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-[#00d68f]/30">
            <WeshLogo size={16} />
            <span dir="ltr" className="flex-1 text-left font-black tracking-wider">
              {weshAccount}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#00d68f]/20 px-2 py-0.5 text-[10px] font-bold text-[#00d68f]">
              <Check size={11} strokeWidth={3} /> محفوظ
            </span>
            <button onClick={() => setEditingAcc(true)} className="text-muted hover:text-white">
              <Pencil size={14} />
            </button>
          </div>
        )}
        {editingAcc && acc && !validAcc && (
          <p className="mt-1 text-[11px] text-rose">أدخل رقم حساب wesh صحيح (أرقام فقط).</p>
        )}

        {/* available */}
        <div className="mt-4 flex items-center justify-between rounded-xl bg-black/20 px-4 py-3">
          <div className="text-xs text-muted">المتاح للسحب</div>
          <div className="text-left">
            <div className="flex items-center justify-end gap-1 font-display text-xl font-black text-emerald-300">
              ${creatorEarningsUSD(earnings).toFixed(2)}
            </div>
            <div className="flex items-center justify-end gap-1 text-[11px] text-white/60">
              <Coin size={11} /> {fmt(earnings)} نقطة
            </div>
          </div>
        </div>

        {/* amount chips */}
        {earnings > 0 && weshAccount && (
          <div className="mt-3 flex flex-wrap gap-2">
            {[0.25, 0.5, 1].map((r) => {
              const c = Math.floor(earnings * r);
              return (
                <button
                  key={r}
                  onClick={() => setAmount(c)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    amount === c
                      ? "bg-[#00d68f] text-ink"
                      : "bg-white/10 text-white/80 hover:bg-white/15"
                  }`}
                >
                  {r === 1 ? "الكل" : `${r * 100}%`} · {fmt(c)}
                </button>
              );
            })}
          </div>
        )}

        {/* withdraw button */}
        <button
          onClick={doWithdraw}
          disabled={!weshAccount || earnings <= 0}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#00d68f] to-[#009e6b] py-3.5 font-display text-base font-black text-ink shadow-lg transition active:scale-[.98] disabled:opacity-40"
        >
          <ArrowLeftRight size={20} />
          {earnings <= 0
            ? "لا توجد أرباح للسحب بعد"
            : !weshAccount
            ? "احفظ رقم wesh أولاً"
            : `سحب ${amount > 0 ? "$" + creatorEarningsUSD(amount).toFixed(2) : "كل الأرباح"} إلى wesh`}
        </button>

        <AnimatePresence>
          {done && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 flex items-center gap-2 rounded-xl bg-[#00d68f]/20 px-4 py-3 text-sm font-bold text-[#00d68f]"
            >
              <Check size={18} strokeWidth={3} />
              تم إرسال التحويل إلى حساب wesh {weshAccount} ✅
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* payout history */}
      {payouts.length > 0 && (
        <div className="border-t border-white/10 px-4 py-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-white/70">
            <Wallet2 size={14} /> سجل التحويلات إلى wesh
          </div>
          <div className="space-y-2">
            {payouts.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
                <WeshLogo size={14} />
                <div className="flex-1">
                  <div className="text-sm font-bold">${p.usd.toFixed(2)}</div>
                  <div dir="ltr" className="text-right text-[11px] text-muted">
                    → {p.weshAccount} ·{" "}
                    {new Date(p.at).toLocaleString("ar", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "numeric",
                      month: "short",
                    })}
                  </div>
                </div>
                <span
                  className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                    p.status === "مكتمل"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {p.status === "مكتمل" ? <Check size={11} strokeWidth={3} /> : <Clock size={11} />}
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
