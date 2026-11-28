import { Boxes, ClipboardCheck, ShieldCheck } from "lucide-react";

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
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-slate-950 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-white">StockFlow</p>
            <p className="text-xs text-slate-400">Inventory &amp; Order Management</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
            Small shop operations
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white">
            Inventory and orders,
            <br />
            finally in one place.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-400">
            A focused workspace for tracking stock, processing customer orders and
            keeping the whole team on the same page.
          </p>

          <div className="mt-10 space-y-5">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-indigo-300 ring-1 ring-white/10">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{feature.title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-400">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Built with React, Express and MongoDB.
        </p>
      </div>

      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-4 text-slate-900">StockFlow</p>
              <p className="text-[11px] text-slate-500">Inventory &amp; Orders</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
