import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import TopBar from "./components/TopBar";
import Home from "./pages/Home";
import LiveRoom from "./pages/LiveRoom";
import GoLive from "./pages/GoLive";
import Wallet from "./pages/Wallet";
import Profile from "./pages/Profile";
import Install from "./pages/Install";
import Setup from "./pages/Setup";
import InstallBanner from "./components/InstallBanner";
import LiveNotification from "./components/LiveNotification";
import { initLive } from "./lib/live";

function Shell() {
  const loc = useLocation();
  const isLive = loc.pathname.startsWith("/live/");

  // تفعيل البث اللحظي مرة واحدة
  useEffect(() => {
    initLive();
  }, []);

  return (
    <div dir="rtl" className="min-h-full">
      <LiveNotification />
      {!isLive && <TopBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/live/:id" element={<LiveRoom />} />
        <Route path="/go-live" element={<GoLive />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/install" element={<Install />} />
        <Route path="/setup" element={<Setup />} />
      </Routes>
      {!isLive && <InstallBanner />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
