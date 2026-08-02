import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  Server,
  Database,
  Video,
  Copy,
  Check,
  ExternalLink,
  Rocket,
  PartyPopper,
} from "lucide-react";
import { checkSetup, type SetupStatus } from "../lib/setupCheck";

type StepKey = "server" | "db" | "livekit";

export default function Setup() {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    setStatus(await checkSetup());
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  const allDone =
    status?.serverConnected &&
    status?.serverHealthy &&
    status?.dbConnected &&
    status?.livekitEnabled;

  const doneCount = status
    ? [status.serverHealthy, status.dbConnected, status.livekitEnabled].filter(Boolean).length
    : 0;

  return (
    <div className="mx-auto max-w-xl px-4 pb-24">
      {/* Hero */}
      <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-violet/30 via-panel to-ink2 p-6 ring-1 ring-white/10">
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-rose2/30 blur-2xl" />
        <div className="flex items-center gap-2 text-xs font-bold text-cyan">
          <Rocket size={15} /> معالج التشغيل
        </div>
        <h1 className="mt-2 font-display text-2xl font-black leading-tight">
          خلّي تطبيقك حقيقياً 100%
        </h1>
        <p className="mt-1 text-sm text-muted">
          اتبع الخطوات بالترتيب. بعد كل خطوة اضغط «تحقّق» وسأخبرك تلقائياً أين وصلت.
        </p>

        {/* progress */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
            <span className="text-white/80">التقدّم</span>
            <span className="text-gold">{doneCount} / 3</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-rose2 to-violet"
              animate={{ width: `${(doneCount / 3) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        <button
          onClick={refresh}
          disabled={loading}
          className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold transition hover:bg-white/15 disabled:opacity-50"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          تحقّق من الحالة الآن
        </button>
      </div>

      {allDone && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-500/15 p-4 ring-1 ring-emerald-400/30"
        >
          <PartyPopper className="text-emerald-400" size={24} />
          <div>
            <div className="font-black text-emerald-300">مبروك! تطبيقك حقيقي 100% الآن 🎉</div>
            <div className="text-xs text-muted">
              البيانات محفوظة مركزياً، والفيديو ينتقل فعلاً بين الأجهزة.
            </div>
          </div>
        </motion.div>
      )}

      {/* الخطوة صفر: الحالة الحالية */}
      <div className="mt-5 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
        <div className="text-xs font-bold text-muted">وضعك الحالي</div>
        <div className="mt-1 text-sm font-bold">
          {!status?.serverConnected ? (
            <span className="text-amber-300">
              🟡 وضع تجريبي — التطبيق يعمل لكن البيانات محفوظة على جهازك فقط، والفيديو تجريبي.
            </span>
          ) : allDone ? (
            <span className="text-emerald-300">🟢 كل شيء مفعّل — تطبيق إنتاجي حقيقي.</span>
          ) : (
            <span className="text-cyan">🔵 في منتصف الطريق — أكمل الخطوات أدناه.</span>
          )}
        </div>
      </div>

      {/* الخطوات */}
      <div className="mt-5 space-y-4">
        <StepServer
          n={1}
          done={!!status?.serverHealthy}
          checking={loading}
          apiUrl={status?.apiUrl || ""}
          connected={!!status?.serverConnected}
        />
        <StepDB n={2} done={!!status?.dbConnected} checking={loading} />
        <StepLiveKit n={3} done={!!status?.livekitEnabled} checking={loading} />
      </div>

      <p className="mt-6 text-center text-xs text-muted">
        كل الخدمات المذكورة مجانية. المفاتيح السرّية توضع في لوحة الخادم فقط — لا تكتبها هنا أبداً. 🔒
      </p>
    </div>
  );
}

/* ---------- مكوّنات مساعدة ---------- */

function StepShell({
  n,
  title,
  icon,
  done,
  checking,
  children,
}: {
  n: number;
  title: string;
  icon: React.ReactNode;
  done: boolean;
  checking: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl p-5 ring-1 transition ${
        done ? "bg-emerald-500/10 ring-emerald-400/25" : "bg-panel ring-white/10"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-black ${
            done ? "bg-emerald-500 text-ink" : "bg-white/10 text-white"
          }`}
        >
          {checking ? (
            <Loader2 size={16} className="animate-spin" />
          ) : done ? (
            <Check size={18} strokeWidth={3} />
          ) : (
            n
          )}
        </div>
        <div className="flex items-center gap-2 font-display text-lg font-black">
          {icon}
          {title}
        </div>
        <div className="ms-auto">
          {done ? (
            <CheckCircle2 className="text-emerald-400" size={20} />
          ) : (
            <Circle className="text-muted" size={20} />
          )}
        </div>
      </div>
      <div className="mt-3 text-sm leading-relaxed text-white/80">{children}</div>
    </div>
  );
}

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold transition hover:bg-white/20"
    >
      {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      {label || text}
    </button>
  );
}

function LinkBtn({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose2 to-violet px-4 py-2 text-sm font-black text-white transition active:scale-95"
    >
      {children}
      <ExternalLink size={14} />
    </a>
  );
}

function Num({ children }: { children: React.ReactNode }) {
  return (
    <span className="me-2 inline-grid h-5 w-5 place-items-center rounded-full bg-white/15 text-[11px] font-black">
      {children}
    </span>
  );
}

/* ---------- الخطوة 1: الخادم ---------- */
function StepServer({
  n,
  done,
  checking,
  apiUrl,
  connected,
}: {
  n: number;
  done: boolean;
  checking: boolean;
  apiUrl: string;
  connected: boolean;
}) {
  return (
    <StepShell n={n} title="شغّل الخادم" icon={<Server size={18} className="text-cyan" />} done={done} checking={checking}>
      <p>هذا هو «عقل» التطبيق الذي يحفظ الأرصدة والتحويلات لكل المستخدمين.</p>
      <ol className="mt-3 space-y-2">
        <li>
          <Num>1</Num> ارفع مجلد المشروع على <b>GitHub</b> (حساب مجاني).
        </li>
        <li>
          <Num>2</Num> ادخل <LinkBtn href="https://render.com">Render.com</LinkBtn>
        </li>
        <li>
          <Num>3</Num> اضغط <b>New → Blueprint</b> واختر مستودعك. Render سيقرأ ملف{" "}
          <CopyBtn text="server/render.yaml" /> وينشئ كل شيء تلقائياً.
        </li>
      </ol>
      <div className="mt-3 rounded-xl bg-white/5 p-3 text-xs">
        {connected ? (
          done ? (
            <span className="text-emerald-300">✅ الخادم متصل ويعمل: {apiUrl}</span>
          ) : (
            <span className="text-amber-300">
              🟡 حددت رابط خادم ({apiUrl || "—"}) لكنه لا يرد بعد. انتظر دقيقة ثم اضغط «تحقّق».
            </span>
          )
        ) : (
          <span className="text-muted">
            بعد نشر الخادم على Render، انسخ رابطه ثم أضفه في الخطوة الأخيرة (متغيّر{" "}
            <CopyBtn text="VITE_API_URL" /> في Vercel).
          </span>
        )}
      </div>
    </StepShell>
  );
}

/* ---------- الخطوة 2: قاعدة البيانات ---------- */
function StepDB({ n, done, checking }: { n: number; done: boolean; checking: boolean }) {
  return (
    <StepShell
      n={n}
      title="قاعدة البيانات"
      icon={<Database size={18} className="text-gold" />}
      done={done}
      checking={checking}
    >
      <p>
        الخبر السار: <b>ملف render.yaml ينشئ قاعدة البيانات ويربطها تلقائياً</b> مع الخادم — بدون أي
        عمل يدوي منك. والجداول تُنشأ ذاتياً عند أول تشغيل.
      </p>
      <div className="mt-3 rounded-xl bg-white/5 p-3 text-xs">
        {done ? (
          <span className="text-emerald-300">✅ قاعدة البيانات متصلة وتعمل.</span>
        ) : (
          <span className="text-muted">
            ستُصبح ✅ تلقائياً بمجرد أن يعمل الخادم في الخطوة 1.
          </span>
        )}
      </div>
    </StepShell>
  );
}

/* ---------- الخطوة 3: LiveKit ---------- */
function StepLiveKit({ n, done, checking }: { n: number; done: boolean; checking: boolean }) {
  return (
    <StepShell
      n={n}
      title="الفيديو الحقيقي"
      icon={<Video size={18} className="text-rose" />}
      done={done}
      checking={checking}
    >
      <p>حتى يرى المشاهدون كاميرتك الحقيقية على أجهزتهم (وليس فيديو تجريبي).</p>
      <ol className="mt-3 space-y-2">
        <li>
          <Num>1</Num> ادخل <LinkBtn href="https://cloud.livekit.io">LiveKit Cloud</LinkBtn> وسجّل
          مجاناً.
        </li>
        <li>
          <Num>2</Num> من <b>Settings ← Keys ← Create Key</b> ستحصل على 3 قيم.
        </li>
        <li>
          <Num>3</Num> في لوحة Render (خدمة الخادم) → <b>Environment</b> → أضف الثلاثة:
          <div className="mt-2 flex flex-wrap gap-1.5">
            <CopyBtn text="LIVEKIT_URL" />
            <CopyBtn text="LIVEKIT_API_KEY" />
            <CopyBtn text="LIVEKIT_API_SECRET" />
          </div>
        </li>
        <li>
          <Num>4</Num> احفظ — Render سيعيد التشغيل، ثم ارجع هنا واضغط «تحقّق».
        </li>
      </ol>
      <div className="mt-3 rounded-xl bg-white/5 p-3 text-xs">
        {done ? (
          <span className="text-emerald-300">✅ الفيديو الحقيقي مفعّل! كاميرتك تُبَثّ فعلاً.</span>
        ) : (
          <span className="text-amber-300">
            🟡 غير مفعّل بعد — التطبيق يعرض فيديو تجريبي حتى تضيف المفاتيح.
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-lg bg-rose2/10 p-2 text-[11px] text-rose">
        🔒 لا تكتب قيمة <b>API_SECRET</b> في المحادثة أو أي مكان عام — فقط في لوحة Render.
      </div>
    </StepShell>
  );
}
