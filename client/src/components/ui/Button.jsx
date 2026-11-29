import { Loader2 } from "lucide-react";

const variants = {
  primary:
    "bg-indigo-700 text-white shadow-sm shadow-indigo-900/10 hover:bg-indigo-800 focus-visible:ring-indigo-200",
  secondary:
    "bg-[#102e24] text-white shadow-sm hover:bg-[#194532] focus-visible:ring-slate-300",
  outline:
    "border border-slate-200 bg-white text-slate-700 shadow-sm shadow-slate-900/[0.02] hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-slate-200",
  ghost:
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-200",
  danger:
    "bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:ring-red-200",
  "danger-outline":
    "border border-red-200 bg-white text-red-600 hover:bg-red-50 focus-visible:ring-red-100",
  success:
    "bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 focus-visible:ring-emerald-200",
  white:
    "bg-white text-indigo-800 shadow-sm hover:bg-indigo-50 focus-visible:ring-white/60",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-sm",
  icon: "h-9 w-9",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={loading || disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
