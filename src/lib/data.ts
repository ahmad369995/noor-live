export type Gift = {
  id: string;
  name: string;
  emoji: string;
  coins: number; // نقاط / كوينز يدفعها المشاهد
  color: string;
  tier: "عادي" | "مميز" | "أسطوري";
};

// كل هدية = عدد من النقاط، وكل نقطة = سعرها بالدولار
export const COIN_PRICE_USD = 0.014; // سعر النقطة الواحدة للمشتري
export const CREATOR_SHARE = 0.5; // نصيب صاحب الـ live من قيمة الهدية

export const GIFTS: Gift[] = [
  { id: "heart", name: "قلب", emoji: "❤️", coins: 5, color: "#ff2e63", tier: "عادي" },
  { id: "rose", name: "وردة", emoji: "🌹", coins: 10, color: "#ff4d7d", tier: "عادي" },
  { id: "star", name: "نجمة", emoji: "⭐", coins: 25, color: "#ffcf4d", tier: "عادي" },
  { id: "kiss", name: "قبلة", emoji: "💋", coins: 50, color: "#ff6b9d", tier: "مميز" },
  { id: "ring", name: "خاتم", emoji: "💍", coins: 199, color: "#37e6d9", tier: "مميز" },
  { id: "crown", name: "تاج", emoji: "👑", coins: 499, color: "#ffcf4d", tier: "مميز" },
  { id: "diamond", name: "ألماسة", emoji: "💎", coins: 999, color: "#8bd3ff", tier: "أسطوري" },
  { id: "car", name: "سيارة", emoji: "🏎️", coins: 2999, color: "#ff9e2c", tier: "أسطوري" },
  { id: "castle", name: "قصر", emoji: "🏰", coins: 9999, color: "#a855f7", tier: "أسطوري" },
];

export type Streamer = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  video: string;
  category: string;
  viewers: number;
  totalCoins: number; // اجمالي النقاط اللي جمعها في اللايف
  country: string;
  tags: string[];
};

export const STREAMERS: Streamer[] = [
  {
    id: "s1", name: "لمى", handle: "lama_live", avatar: "/avatars/a1.jpg",
    video: "/live/stream1.mp4", category: "دردشة", viewers: 12840,
    totalCoins: 184200, country: "🇸🇦", tags: ["توب لايف", "دردشة"],
  },
  {
    id: "s2", name: "كريم", handle: "kareem.music", avatar: "/avatars/a2.jpg",
    video: "/live/stream2.mp4", category: "موسيقى", viewers: 8420,
    totalCoins: 96400, country: "🇪🇬", tags: ["عزف مباشر"],
  },
  {
    id: "s3", name: "نور", handle: "noor.vibes", avatar: "/avatars/a3.jpg",
    video: "/live/stream3.mp4", category: "رقص", viewers: 21360,
    totalCoins: 342800, country: "🇦🇪", tags: ["ترند", "رقص"],
  },
  {
    id: "s4", name: "أبو مازن", handle: "chef_mazen", avatar: "/avatars/a4.jpg",
    video: "/live/stream4.mp4", category: "طبخ", viewers: 5230,
    totalCoins: 41200, country: "🇯🇴", tags: ["طبخ مباشر"],
  },
  {
    id: "s5", name: "جوري", handle: "jori.glam", avatar: "/avatars/a5.jpg",
    video: "/live/stream5.mp4", category: "جمال", viewers: 15680,
    totalCoins: 210500, country: "🇰🇼", tags: ["ميكب", "توب لايف"],
  },
  {
    id: "s6", name: "زياد", handle: "ziad_gg", avatar: "/avatars/a6.jpg",
    video: "/live/stream6.mp4", category: "ألعاب", viewers: 9870,
    totalCoins: 128900, country: "🇶🇦", tags: ["جيمنج"],
  },
];

export const CATEGORIES = ["الكل", "دردشة", "موسيقى", "رقص", "طبخ", "جمال", "ألعاب"];

const NAMES = ["سلطان","ريم","فهد","دانة","تركي","شهد","ماجد","لين","عبدالله","غلا","خالد","جنى","بدر","رهف","ياسر","مي","سعود","وعد","نايف","اريام"];
export function randomName() { return NAMES[Math.floor(Math.random() * NAMES.length)]; }

export function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

export function coinsToUSD(coins: number) {
  return coins * COIN_PRICE_USD;
}
export function creatorEarningsUSD(coins: number) {
  return coins * COIN_PRICE_USD * CREATOR_SHARE;
}
