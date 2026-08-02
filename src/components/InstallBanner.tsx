import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X } from "lucide-react";
import { usePWA } from "../lib/usePWA";

export default function InstallBanner() {
  const { canInstall, installed, isIOS, standalone, promptInstall } = usePWA();
  const [dismissed, setDismissed] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    setDismissed(sessionStorage.getItem("noor-install-dismissed") === "1");
  }, []);

  // لا نعرض البانر داخل صفحة التحميل نفسها أو إذا كان مثبتاً
  const hide =
    installed ||
    standalone ||
    dismissed ||
    loc.pathname === "/install" ||
    loc.pathname.startsWith("/live/") ||
    (!canInstall && !isIOS);

  function close() {
    setDismissed(true);
    sessionStorage.setItem("noor-install-dismissed", "1");
  }

  return (
    <AnimatePresence>
      {!hide && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="fixed inset-x-0 bottom-3 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-white/10 bg-panel/95 px-3 py-2.5 shadow-2xl backdrop-blur-xl"
          style={{ marginInline: "0.75rem" }}
        >
          <img src="/icons/icon-192.png" className="h-11 w-11 rounded-xl ring-1 ring-white/15" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-black leading-tight">حمّل تطبيق نور لايف 📲</div>
            <div className="truncate text-[11px] text-muted">
              {isIOS ? "أضِفه لشاشتك من Safari بلمستين" : "ثبّته على جهازك بأيقونة خاصة"}
            </div>
          </div>
          {isIOS ? (
            <Link
              to="/install"
              onClick={close}
              className="shrink-0 rounded-xl bg-gradient-to-r from-rose2 to-violet px-4 py-2 text-sm font-black"
            >
              الطريقة
            </Link>
          ) : (
            <button
              onClick={async () => {
                const r = await promptInstall();
                if (r !== "dismissed") close();
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose2 to-violet px-4 py-2 text-sm font-black"
            >
              <Download size={16} /> تثبيت
            </button>
          )}
          <button onClick={close} className="shrink-0 text-muted hover:text-white">
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
