import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import { fmt, type Streamer } from "../lib/data";
import Coin from "./Coin";

export default function StreamCard({ s }: { s: Streamer }) {
  return (
    <Link
      to={`/live/${s.id}`}
      className="group relative block overflow-hidden rounded-2xl bg-panel aspect-[3/4.4]"
    >
      <video
        src={s.video}
        muted
        loop
        playsInline
        autoPlay
        className="absolute inset-0 h-full w-full object-cover opacity-90 transition group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

      <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-rose2 px-2 py-0.5 text-[10px] font-black live-pulse">
        ● مباشر
      </div>
      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold backdrop-blur">
        <Eye size={11} /> {fmt(s.viewers)}
      </div>

      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="flex items-center gap-2">
          <img src={s.avatar} className="h-8 w-8 rounded-full object-cover ring-2 ring-rose/70" />
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold leading-tight">
              {s.name} <span className="text-xs">{s.country}</span>
            </div>
            <div className="truncate text-[11px] text-white/70">{s.category}</div>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-[11px] font-bold text-gold w-fit">
          <Coin size={12} /> {fmt(s.totalCoins)} نقطة
        </div>
      </div>
    </Link>
  );
}
