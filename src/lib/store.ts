import { create } from "zustand";
import { persist } from "zustand/middleware";
import { GIFTS } from "./data";

export type SentGift = {
  id: string;
  giftId: string;
  emoji: string;
  name: string;
  coins: number;
  streamerId: string;
  streamerName: string;
  at: number;
};

export type Payout = {
  id: string;
  coins: number; // النقاط المسحوبة
  usd: number; // القيمة بالدولار
  weshAccount: string; // رقم حساب wesh
  at: number;
  status: "قيد المعالجة" | "مكتمل";
};

type State = {
  wallet: number; // رصيد النقاط عند المستخدم (مشاهد)
  earnings: number; // النقاط المتاحة للسحب (كـ Creator)
  history: SentGift[]; // الهدايا اللي بعتها
  payouts: Payout[]; // عمليات السحب إلى wesh
  displayName: string;
  weshAccount: string; // رقم حساب wesh المحفوظ
  userId: string; // معرف ثابت لهذا المستخدم (للاستضافة)
  avatar: string; // صورة المستخدم
  country: string;
  topUp: (coins: number) => void;
  sendGift: (giftId: string, streamerId: string, streamerName: string) => boolean;
  addEarnings: (coins: number) => void;
  setName: (n: string) => void;
  setWeshAccount: (acc: string) => void;
  withdraw: (coins: number) => Payout | null;
  completePayout: (id: string) => void;
};

// نصيب المبدع من قيمة النقطة عند السحب (نفس CREATOR_SHARE في data.ts)
const COIN_PRICE_USD = 0.014;
const CREATOR_SHARE = 0.5;

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      wallet: 500,
      earnings: 0,
      history: [],
      payouts: [],
      displayName: "ضيف",
      weshAccount: "",
      userId: "u_" + Math.random().toString(36).slice(2, 11),
      avatar: `/avatars/a${Math.floor(Math.random() * 6) + 1}.jpg`,
      country: "🌍",
      topUp: (coins) => set((s) => ({ wallet: s.wallet + coins })),
      addEarnings: (coins) => set((s) => ({ earnings: s.earnings + coins })),
      setName: (n) => set({ displayName: n || "ضيف" }),
      setWeshAccount: (acc) => set({ weshAccount: acc.trim() }),
      sendGift: (giftId, streamerId, streamerName) => {
        const gift = GIFTS.find((g) => g.id === giftId);
        if (!gift) return false;
        const { wallet } = get();
        if (wallet < gift.coins) return false;
        set((s) => ({
          wallet: s.wallet - gift.coins,
          history: [
            {
              id: Math.random().toString(36).slice(2),
              giftId: gift.id,
              emoji: gift.emoji,
              name: gift.name,
              coins: gift.coins,
              streamerId,
              streamerName,
              at: Date.now(),
            },
            ...s.history,
          ].slice(0, 200),
        }));
        return true;
      },
      withdraw: (coins) => {
        const { earnings, weshAccount } = get();
        if (!weshAccount) return null;
        if (coins <= 0 || coins > earnings) return null;
        const payout: Payout = {
          id: Math.random().toString(36).slice(2),
          coins,
          usd: coins * COIN_PRICE_USD * CREATOR_SHARE,
          weshAccount,
          at: Date.now(),
          status: "قيد المعالجة",
        };
        set((s) => ({
          earnings: s.earnings - coins,
          payouts: [payout, ...s.payouts].slice(0, 100),
        }));
        return payout;
      },
      completePayout: (id) =>
        set((s) => ({
          payouts: s.payouts.map((p) =>
            p.id === id ? { ...p, status: "مكتمل" } : p
          ),
        })),
    }),
    { name: "noor-live-store" }
  )
);
