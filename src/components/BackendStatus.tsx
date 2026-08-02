import { useEffect, useState } from "react";
import { Server, CheckCircle2, CircleDashed } from "lucide-react";
import { API_URL, API_ENABLED } from "../lib/api";

export default function BackendStatus() {
  const [state, setState] = useState<"checking" | "online" | "offline">(
    API_ENABLED ? "checking" : "offline"
  );

  useEffect(() => {
    if (!API_ENABLED) return;
    let alive = true;
    fetch(`${API_URL}/health`)
      .then((r) => r.json())
      .then((d) => alive && setState(d?.ok ? "online" : "offline"))
      .catch(() => alive && setState("offline"));
    return () => {
      alive = false;
    };
  }, []);

  const online = state === "online";
  return (
    <div
      className={`mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ${
        online
          ? "bg-emerald-500/10 ring-emerald-400/25"
          : "bg-white/5 ring-white/10"
      }`}
    >
      <Server size={18} className={online ? "text-emerald-400" : "text-muted"} />
      <div className="flex-1">
        <div className="font-bold">
          {online ? "متصل بخادم النقاط والأرباح الحقيقي" : "الوضع التجريبي المحلي"}
        </div>
        <div className="text-[11px] text-muted">
          {online
            ? "كل عملية شحن/إهداء/سحب تُسجَّل في قاعدة البيانات."
            : "شغّل خادم backend واضبط VITE_API_URL لتفعيل النظام الكامل."}
        </div>
      </div>
      {online ? (
        <CheckCircle2 size={18} className="text-emerald-400" />
      ) : (
        <CircleDashed size={18} className="text-muted" />
      )}
    </div>
  );
}
