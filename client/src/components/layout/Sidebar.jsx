import { Boxes, LogOut, X } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import useAuth from "../../hooks/useAuth";
import { getInitials } from "../../utils/format";
import { getNavSections } from "../../utils/navigation";
import RoleBadge from "../ui/RoleBadge";

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const sections = getNavSections(user.role);

  const handleLogout = async () => {
    await logout();
    toast.success("You have been logged out");
    navigate("/login");
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#071b14]/60 backdrop-blur-[2px] dark:bg-black/70 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/[0.06] bg-[#102e24] text-white shadow-2xl shadow-emerald-950/10 transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/40 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.08] px-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-lime-200 text-[#163b2c] shadow-sm dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-400/20">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] font-extrabold leading-4 tracking-tight text-white dark:text-slate-100">StockFlow</p>
              <p className="mt-1 text-[10px] font-medium text-emerald-100/55 dark:text-slate-400">A better flow for your shop</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-100/60 hover:bg-white/10 hover:text-white dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
          {sections.map((section) => (
            <div key={section.label}>
              <p className="mb-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-100/40 dark:text-slate-500">
                {section.label}
              </p>
              <div className="space-y-1.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/admin"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition ${
                          isActive
                            ? "border-white/[0.08] bg-white/[0.10] text-lime-200 shadow-inner shadow-white/[0.02] dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200 dark:shadow-none"
                            : "border-transparent text-emerald-50/65 hover:bg-white/[0.055] hover:text-white dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        }`
                      }
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/[0.08] p-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-lime-200 ring-1 ring-white/10 dark:bg-slate-800 dark:text-emerald-200 dark:ring-slate-700">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white dark:text-slate-100">{user.name}</p>
              <div className="mt-0.5">
                <RoleBadge role={user.role} />
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              className="rounded-lg p-2 text-emerald-100/45 transition hover:bg-rose-400/10 hover:text-rose-200 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-3 truncate text-[10px] font-medium text-emerald-100/40 dark:text-slate-500">{user.email}</p>
        </div>
      </aside>
    </>
  );
}
