import { useState } from "react";
import { motion } from "framer-motion";
import {
  Download,
  Check,
  Share,
  PlusSquare,
  MoreVertical,
  Smartphone,
  Wifi,
  Zap,
  Bell,
} from "lucide-react";
import { usePWA } from "../lib/usePWA";

export default function Install() {
  const { canInstall, installed, isIOS, standalone, promptInstall } = usePWA();
  const [msg, setMsg] = useState<string | null>(null);

  async function onInstall() {
    const r = await promptInstall();
    if (r === "accepted") setMsg("🎉 يتم الآن تثبيت نور لايف على جهازك...");
    else if (r === "dismissed") setMsg("أُلغي التثبيت — يمكنك المحاولة مرة أخرى في أي وقت.");
    else setMsg(null);
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      {/* hero */}
      <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-rose2/30 via-violet/20 to-cyan/10 p-6 text-center ring-1 ring-white/10">
        <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full bg-rose/30 blur-3xl" />
        <div className="relative">
          <motion.img
            src="/icons/icon-512.png"
            initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", damping: 12 }}
            className="mx-auto h-24 w-24 rounded-[22px] shadow-2xl ring-1 ring-white/20"
          />
          <h1 className="mt-4 font-display text-2xl font-black">حمّل تطبيق نور لايف</h1>
          <p className="mt-1 text-sm text-muted">
            ثبّت التطبيق على شاشتك الرئيسية بأيقونة خاصة، وافتحه بلمسة واحدة كأي تطبيق عادي — بدون متجر.
          </p>
        </div>
      </div>

      {/* status / main button */}
      {standalone || installed ? (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 py-4 font-bold text-emerald-300 ring-1 ring-emerald-400/30">
          <Check size={20} strokeWidth={3} /> التطبيق مثبّت ويعمل الآن ✅
        </div>
      ) : isIOS ? (
        <IOSSteps />
      ) : canInstall ? (
        <button
          onClick={onInstall}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose2 to-violet py-4 font-display text-lg font-black shadow-lg transition active:scale-[.98]"
        >
          <Download size={22} /> تثبيت التطبيق الآن
        </button>
      ) : (
        <AndroidManualSteps />
      )}

      {msg && (
        <div className="mt-3 rounded-xl bg-white/10 px-4 py-3 text-center text-sm font-bold">{msg}</div>
      )}

      {/* benefits */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Benefit icon={<Smartphone className="text-rose" />} title="أيقونة على الشاشة" desc="افتحه مباشرة كتطبيق" />
        <Benefit icon={<Zap className="text-gold" />} title="تشغيل أسرع" desc="يفتح بملء الشاشة" />
        <Benefit icon={<Wifi className="text-cyan" />} title="يعمل دون اتصال" desc="الواجهة محفوظة محلياً" />
        <Benefit icon={<Bell className="text-violet" />} title="تجربة كاملة" desc="بدون شريط المتصفح" />
      </div>

      {/* how to (always visible reference) */}
      <div className="mt-6 rounded-2xl bg-white/5 p-4 ring-1 ring-white/5">
        <h3 className="mb-3 font-display font-black">طريقة التحميل حسب جهازك</h3>
        <PlatformGuide />
      </div>
    </div>
  );
}

function Benefit({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/5">
      <div className="mb-2">{icon}</div>
      <div className="font-bold">{title}</div>
      <div className="text-xs text-muted">{desc}</div>
    </div>
  );
}

function IOSSteps() {
  return (
    <div className="mt-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="mb-1 flex items-center gap-2 font-black">
        <Share size={18} className="text-cyan" /> على iPhone / iPad (Safari)
      </div>
      <ol className="space-y-2 text-sm text-white/85">
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">1</span>
          اضغط زر <b>المشاركة</b> <Share size={14} className="inline" /> في شريط Safari بالأسفل.
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">2</span>
          اختر <b>«إضافة إلى الشاشة الرئيسية»</b> <PlusSquare size={14} className="inline" />.
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">3</span>
          اضغط <b>«إضافة»</b> — وتظهر أيقونة نور لايف على شاشتك 🎉
        </li>
      </ol>
    </div>
  );
}

function AndroidManualSteps() {
  return (
    <div className="mt-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
      <div className="mb-1 flex items-center gap-2 font-black">
        <MoreVertical size={18} className="text-cyan" /> على Android (Chrome)
      </div>
      <ol className="space-y-2 text-sm text-white/85">
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">1</span>
          افتح قائمة المتصفح <MoreVertical size={14} className="inline" /> (النقاط الثلاث بالأعلى).
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">2</span>
          اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.
        </li>
        <li className="flex gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-rose2 text-xs font-black">3</span>
          أكّد التثبيت — وتنزل الأيقونة على جهازك 🎉
        </li>
      </ol>
    </div>
  );
}

function PlatformGuide() {
  const [tab, setTab] = useState<"android" | "ios">("android");
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button
          onClick={() => setTab("android")}
          className={`flex-1 rounded-xl py-2 text-sm font-bold ${tab === "android" ? "bg-white text-ink" : "bg-white/10"}`}
        >
          Android
        </button>
        <button
          onClick={() => setTab("ios")}
          className={`flex-1 rounded-xl py-2 text-sm font-bold ${tab === "ios" ? "bg-white text-ink" : "bg-white/10"}`}
        >
          iPhone
        </button>
      </div>
      {tab === "android" ? <AndroidManualSteps /> : <IOSSteps />}
    </div>
  );
}
