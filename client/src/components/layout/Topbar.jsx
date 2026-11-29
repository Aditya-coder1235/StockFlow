import { useState } from "react";
import {
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import { getInitials } from "../../utils/format";
import { ROLE_LABELS } from "../../utils/constants";
import { getNavItems } from "../../utils/navigation";
import RoleBadge from "../ui/RoleBadge";
import ThemeToggleButton from "../ui/ThemeToggleButton";
import NotificationBell from "../notifications/NotificationBell";

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { itemCount, isCartReady } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = getNavItems(user.role);
  const extraTitles = { "/cart": "Shopping cart", "/checkout": "Checkout" };
  const currentItem =
    navItems.find((item) => item.path === location.pathname) ||
    navItems.find(
      (item) => item.path !== "/admin" && location.pathname.startsWith(item.path)
    );
  const pageTitle = currentItem?.label || extraTitles[location.pathname] || "StockFlow";

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.success("You have been logged out");
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-3 border-b border-slate-200/70 bg-[#f8faf7]/90 px-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90 sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-slate-900">{pageTitle}</p>
          <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
            {user.role === "customer"
              ? "Your account and orders"
              : "Store operations workspace"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <ThemeToggleButton />
        {(user.role === "admin" || user.role === "staff") && <NotificationBell />}
        {user.role === "customer" && (
          <Link
            to="/cart"
            className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-white hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Shopping cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {isCartReady && itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold text-white">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-white dark:hover:bg-slate-800"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-800 ring-2 ring-white dark:bg-indigo-900 dark:text-indigo-200 dark:ring-slate-700">
              {getInitials(user.name)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-[140px] truncate text-sm font-medium leading-4 text-slate-900">
                {user.name}
              </span>
              <span className="block text-[11px] text-slate-500">
                {ROLE_LABELS[user.role]}
              </span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
                  <div className="mt-2">
                    <RoleBadge role={user.role} />
                  </div>
                </div>
                <div className="p-1.5">
                  {user.role === "customer" && (
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <UserRound className="h-4 w-4 text-slate-400" />
                      My profile
                    </Link>
                  )}
                  <Link
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-4 w-4 text-slate-400" />
                    Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
