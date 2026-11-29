import { ArrowLeft, Boxes, ClipboardCheck, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import ThemeToggleButton from "../ui/ThemeToggleButton";

const features = [
  {
    icon: Boxes,
    title: "Know your stock",
    description: "Live quantities, low-stock warnings and simple inventory updates.",
  },
  {
    icon: ClipboardCheck,
    title: "Handle orders",
    description: "From cart to delivery with a clear status for every order.",
  },
  {
    icon: ShieldCheck,
    title: "The right access",
    description: "Admins, staff and customers each see only what they should.",
  },
];

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#f5f7f4] dark:bg-slate-950 lg:grid lg:grid-cols-[1.02fr_0.98fr]">
      <div className="relative hidden overflow-hidden bg-[#102e24] p-12 text-white lg:flex lg:flex-col lg:justify-between dark:bg-slate-900 dark:text-slate-100 xl:p-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-lime-300/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(#b4dfbf 0.7px, transparent 0.7px)", backgroundSize: "18px 18px" }} />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-lime-200 text-[#163b2c] dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-400/20">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight text-white dark:text-slate-100">StockFlow</p>
            <p className="text-xs text-emerald-100/50 dark:text-slate-400">A better flow for your shop</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime-200">
            Small shop operations
          </p>
          <h1 className="mt-4 font-display text-[48px] leading-[1.02] tracking-[-0.035em] text-white dark:text-slate-100 xl:text-[58px]">
            Inventory and orders,
            <br />
            finally in <span className="italic text-lime-200">good flow.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-emerald-50/65 dark:text-slate-300">
            A focused workspace for tracking stock, processing customer orders and
            keeping the whole team on the same page.
          </p>

          <div className="mt-9 space-y-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-lime-200 ring-1 ring-white/10 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-400/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/90 dark:text-slate-100">{feature.title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-emerald-50/50 dark:text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative mt-10 max-w-md rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-center justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-100/45 dark:text-slate-400">A little more in sync</p><p className="mt-1.5 text-sm font-semibold text-white dark:text-slate-100">Your whole shop, on the same page.</p></div>
            <div className="flex -space-x-2"><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#18382d] bg-amber-200 text-[9px] font-bold text-amber-950 dark:border-slate-800">AM</span><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#18382d] bg-sky-200 text-[9px] font-bold text-sky-950 dark:border-slate-800">JR</span><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#18382d] bg-lime-200 text-[9px] font-bold text-emerald-950 dark:border-slate-800">+2</span></div>
          </div>
        </div>

        <p className="relative text-xs font-medium text-emerald-100/35 dark:text-slate-500">
          Made for the everyday work of running a shop.
        </p>
      </div>

      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-500 transition hover:text-indigo-700 dark:text-slate-400 dark:hover:text-emerald-300"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-indigo-700 text-white dark:bg-emerald-400/15 dark:text-emerald-200 dark:ring-1 dark:ring-emerald-400/20">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[15px] font-extrabold leading-4 tracking-tight text-slate-900 dark:text-slate-100">StockFlow</p>
              <p className="mt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">A better flow for your shop</p>
            </div>
          </div>
          <div className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/[0.04] dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="mb-4 flex justify-end">
              <ThemeToggleButton />
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
