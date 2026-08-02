import { Link, useLocation } from "react-router-dom";
import { Radio, Wallet, Video, User, Rocket } from "lucide-react";
import { useStore } from "../lib/store";
import Coin from "./Coin";

export default function TopBar() {
  const wallet = useStore((s) => s.wallet);
  const loc = useLocation();
  const nav = [
    { to: "/", label: "اللايفات", icon: Radio },
    { to: "/go-live", label: "ابدأ لايف", icon: Video },
    { to: "/wallet", label: "المحفظة", icon: Wallet },
    { to: "/setup", label: "التشغيل", icon: Rocket },
    { to: "/profile", label: "حسابي", icon: User },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-rose2 to-violet font-display text-xl font-black">
            ن
          </span>
          <span className="font-display text-lg font-black tracking-tight">
            نور <span className="text-rose">لايف</span>
          </span>
        </Link>
        <Link
          to="/wallet"
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold"
        >
          <Coin size={16} />
          {wallet.toLocaleString("en-US")}
        </Link>
      </div>
      <nav className="mx-auto flex max-w-xl items-center gap-1 px-3 pb-2">
        {nav.map((n) => {
          const active = loc.pathname === n.to;
          const Icon = n.icon;
          return (
            <Link
              key={n.to}
              to={n.to}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                active ? "bg-white/15 text-white" : "text-muted hover:text-white"
              }`}
            >
              <Icon size={16} />
              {n.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
