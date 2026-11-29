import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#f5f7f4] dark:bg-slate-950">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-72">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 sm:p-6 lg:p-9">
          <div className="page-enter">
            <Outlet />
          </div>
        </main>
        <footer className="px-6 py-5 text-center text-[11px] font-medium tracking-wide text-slate-400">
          STOCKFLOW <span className="mx-1.5 text-slate-300">·</span> GOOD THINGS, IN GOOD FLOW
        </footer>
      </div>
    </div>
  );
}
