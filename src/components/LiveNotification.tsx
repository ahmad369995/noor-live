import { useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Radio, X } from "lucide-react";
import { useLive } from "../lib/live";

// إشعار منبثق يظهر لكل المشاهدين لحظة بدء أي مستخدم بثاً جديداً
export default function LiveNotification() {
  const notif = useLive((s) => s.notif);
  const setNotif = useLive((s) => s.setNotif);

  useEffect(() => {
    if (!notif) return;
    const t = setTimeout(() => setNotif(null), 6000);
    return () => clearTimeout(t);
  }, [notif, setNotif]);

  return (
    <AnimatePresence>
      {notif && (
        <motion.div
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -80, opacity: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 300 }}
          className="fixed inset-x-0 top-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-rose/30 bg-panel/95 px-3 py-2.5 shadow-2xl backdrop-blur-xl"
          style={{ marginInline: "0.75rem" }}
        >
          <div className="relative shrink-0">
            <img
              src={notif.stream.host.avatar_url || "/avatars/a1.jpg"}
              className="h-11 w-11 rounded-full object-cover ring-2 ring-rose"
            />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-rose2 px-1.5 py-px text-[8px] font-black live-pulse">
              مباشر
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[11px] font-bold text-rose">
              <Radio size={12} /> بث جديد الآن
            </div>
            <div className="truncate text-sm font-black leading-tight">
              {notif.stream.host.display_name} {notif.stream.host.country} بدأ بثاً مباشراً
            </div>
            <div className="truncate text-[11px] text-muted">{notif.stream.title}</div>
          </div>
          <Link
            to={`/live/${notif.stream.room_id}`}
            onClick={() => setNotif(null)}
            className="shrink-0 rounded-xl bg-gradient-to-r from-rose2 to-violet px-4 py-2 text-sm font-black"
          >
            مشاهدة
          </Link>
          <button onClick={() => setNotif(null)} className="shrink-0 text-muted hover:text-white">
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
