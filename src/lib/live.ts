// =====================================================================
//  طبقة البث اللحظي للواجهة (Real-time client)
//  - إذا كان الخادم متصلاً (VITE_API_URL): يستخدم WebSockets الحقيقية.
//  - وإلا: يستخدم BroadcastChannel + localStorage لمزامنة فورية
//    بين كل التبويبات/النوافذ على نفس الجهاز (تجربة حيّة كاملة بدون خادم).
// =====================================================================
import { create } from "zustand";
import { API_URL, API_ENABLED } from "./api";

export type LiveStream = {
  room_id: string;
  host_id: string;
  title: string;
  category: string;
  viewers: number;
  total_coins: number;
  started_at: string;
  host: {
    id: string;
    display_name: string;
    handle: string;
    avatar_url: string | null;
    country: string;
  };
  video?: string; // للعرض في الواجهة
};

export type LiveEvent =
  | { type: "live:started"; stream: LiveStream }
  | { type: "live:ended"; roomId: string }
  | { type: "viewers"; roomId: string; count: number }
  | { type: "gift"; roomId: string; gift: { emoji: string; name: string; coins: number } }
  | { type: "live:earnings"; roomId: string; totalCoins: number };

type LiveStore = {
  streams: LiveStream[];
  connected: boolean;
  notif: { stream: LiveStream } | null;
  upsert: (s: LiveStream) => void;
  remove: (roomId: string) => void;
  setViewers: (roomId: string, count: number) => void;
  addCoins: (roomId: string, totalCoins: number) => void;
  setConnected: (v: boolean) => void;
  setNotif: (n: { stream: LiveStream } | null) => void;
  replaceAll: (list: LiveStream[]) => void;
};

export const useLive = create<LiveStore>((set) => ({
  streams: [],
  connected: false,
  notif: null,
  upsert: (s) =>
    set((st) => {
      const exists = st.streams.some((x) => x.room_id === s.room_id);
      return {
        streams: exists
          ? st.streams.map((x) => (x.room_id === s.room_id ? { ...x, ...s } : x))
          : [s, ...st.streams],
      };
    }),
  remove: (roomId) => set((st) => ({ streams: st.streams.filter((x) => x.room_id !== roomId) })),
  setViewers: (roomId, count) =>
    set((st) => ({
      streams: st.streams.map((x) => (x.room_id === roomId ? { ...x, viewers: count } : x)),
    })),
  addCoins: (roomId, totalCoins) =>
    set((st) => ({
      streams: st.streams.map((x) =>
        x.room_id === roomId ? { ...x, total_coins: totalCoins } : x
      ),
    })),
  setConnected: (v) => set({ connected: v }),
  setNotif: (n) => set({ notif: n }),
  replaceAll: (list) => set({ streams: list }),
}));

// ---------------------------------------------------------------------
//  الناقل (Transport): WebSocket أو BroadcastChannel
// ---------------------------------------------------------------------

const LS_KEY = "noor-live-active-streams";
let channel: BroadcastChannel | null = null;
let ws: WebSocket | null = null;

function loadLocal(): LiveStream[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const arr: LiveStream[] = JSON.parse(raw);
    // تنظيف البثوات القديمة (> 6 ساعات) لتجنب التراكم
    const cutoff = Date.now() - 6 * 3600 * 1000;
    return arr.filter((s) => new Date(s.started_at).getTime() > cutoff);
  } catch {
    return [];
  }
}

function saveLocal(streams: LiveStream[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(streams));
  } catch {
    /* تجاهل */
  }
}

function handleEvent(ev: LiveEvent) {
  const store = useLive.getState();
  switch (ev.type) {
    case "live:started":
      store.upsert(ev.stream);
      store.setNotif({ stream: ev.stream });
      break;
    case "live:ended":
      store.remove(ev.roomId);
      break;
    case "viewers":
      store.setViewers(ev.roomId, ev.count);
      break;
    case "live:earnings":
      store.addCoins(ev.roomId, ev.totalCoins);
      break;
  }
}

let initialized = false;

export function initLive() {
  if (initialized) return;
  initialized = true;

  if (API_ENABLED) {
    connectWS();
  } else {
    connectLocal();
  }
}

// ---- الوضع الحقيقي: WebSocket ----
function connectWS() {
  const url = API_URL.replace(/^http/, "ws") + "/ws";
  try {
    ws = new WebSocket(url);
    ws.onopen = () => useLive.getState().setConnected(true);
    ws.onclose = () => {
      useLive.getState().setConnected(false);
      setTimeout(connectWS, 3000); // إعادة الاتصال
    };
    ws.onmessage = (e) => {
      try {
        handleEvent(JSON.parse(e.data));
      } catch {
        /* تجاهل */
      }
    };
  } catch {
    connectLocal(); // fallback
  }
  // تحميل القائمة الأولية من الـ API
  fetch(`${API_URL}/api/live`)
    .then((r) => r.json())
    .then((list: LiveStream[]) => useLive.getState().replaceAll(list))
    .catch(() => {});
}

// ---- وضع التجربة: BroadcastChannel + localStorage ----
function connectLocal() {
  useLive.getState().replaceAll(loadLocal());
  useLive.getState().setConnected(true);

  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel("noor-live");
    channel.onmessage = (e) => handleEvent(e.data as LiveEvent);
  }
  // مزامنة إضافية عبر حدث storage (نوافذ لا تدعم القناة)
  window.addEventListener("storage", (e) => {
    if (e.key === LS_KEY) useLive.getState().replaceAll(loadLocal());
  });
}

// إرسال حدث للناقل الحالي
function publish(ev: LiveEvent) {
  if (channel) channel.postMessage(ev);
  // في وضع WS الحقيقي، الأحداث تُبثّ من الخادم عبر الـ API، فلا نرسل هنا.
}

// ---------------------------------------------------------------------
//  واجهة الاستخدام من المكوّنات
// ---------------------------------------------------------------------

export const liveActions = {
  // بدء بث
  async start(stream: LiveStream) {
    if (API_ENABLED) {
      // الخادم يبثّ live:started عبر WS
      await fetch(`${API_URL}/api/users/${stream.host_id}/live/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: stream.title, category: stream.category }),
      }).catch(() => {});
      return;
    }
    // وضع محلي
    const store = useLive.getState();
    store.upsert(stream);
    saveLocal(useLive.getState().streams);
    publish({ type: "live:started", stream });
  },

  // إنهاء بث
  async end(hostId: string, roomId: string) {
    useLive.getState().remove(roomId);
    if (API_ENABLED) {
      await fetch(`${API_URL}/api/users/${hostId}/live/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room_id: roomId }),
      }).catch(() => {});
      return;
    }
    saveLocal(useLive.getState().streams);
    publish({ type: "live:ended", roomId });
  },

  // تحديث عدد المشاهدين (وضع محلي)
  viewers(roomId: string, count: number) {
    useLive.getState().setViewers(roomId, count);
    if (!API_ENABLED) {
      saveLocal(useLive.getState().streams);
      publish({ type: "viewers", roomId, count });
    }
  },

  // هدية داخل بث (وضع محلي يحدّث الإجمالي ويبثّه)
  gift(roomId: string, gift: { emoji: string; name: string; coins: number }) {
    const cur = useLive.getState().streams.find((s) => s.room_id === roomId);
    const total = (cur?.total_coins || 0) + gift.coins;
    useLive.getState().addCoins(roomId, total);
    if (!API_ENABLED) {
      saveLocal(useLive.getState().streams);
      publish({ type: "gift", roomId, gift });
      publish({ type: "live:earnings", roomId, totalCoins: total });
    }
  },
};
