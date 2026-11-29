import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  CircleDollarSign,
  ClipboardList,
  PackageCheck,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";
import ThemeToggleButton from "../components/ui/ThemeToggleButton";
import useAuth from "../hooks/useAuth";
import { getRoleHome } from "../utils/format";

const features = [
  {
    icon: ScanBarcode,
    number: "01",
    title: "Stock you can trust",
    description:
      "Know what is on the shelf, what is running low, and what needs a restock before it slows you down.",
  },
  {
    icon: ClipboardList,
    number: "02",
    title: "Orders that keep moving",
    description:
      "Bring every order into one tidy queue, from the first confirmation to the moment it reaches your customer.",
  },
  {
    icon: CircleDollarSign,
    number: "03",
    title: "A clearer view of business",
    description:
      "See what is selling, follow payments and understand your shop without piecing reports together by hand.",
  },
];

function Brand({ light = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="StockFlow home">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-[14px] ${
          light ? "bg-white text-indigo-800" : "bg-indigo-700 text-white"
        }`}
      >
        <Boxes className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="text-[19px] font-extrabold tracking-[-0.06em]">
        Stock<span className={light ? "text-emerald-200" : "text-indigo-700"}>Flow</span>
      </span>
    </Link>
  );
}

function WorkspacePreview() {
  return (
    <div className="relative mx-auto w-full max-w-[590px]">
      <div className="absolute -right-5 top-10 h-64 w-64 rounded-full bg-lime-200/70 blur-3xl" />
      <div className="absolute -bottom-8 left-8 h-48 w-48 rounded-full bg-emerald-200/70 blur-3xl" />
      <div className="absolute -right-2 top-3 z-20 hidden -rotate-3 items-center gap-2 rounded-2xl border border-white/80 bg-white px-3.5 py-3 shadow-xl shadow-emerald-950/10 sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <PackageCheck className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-[10px] font-semibold text-slate-400">ORDER UPDATE</span>
          <span className="mt-0.5 block text-xs font-bold text-slate-800">Ready to ship</span>
        </span>
        <span className="ml-1 h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
      </div>

      <div className="relative z-10 rounded-[26px] border border-white bg-white p-2.5 shadow-[0_34px_90px_-34px_rgba(15,65,46,0.38)] sm:rotate-[1.2deg] sm:p-3">
        <div className="overflow-hidden rounded-[19px] border border-slate-100 bg-[#f8faf8]">
          <div className="flex h-12 items-center justify-between border-b border-slate-100 bg-white px-4 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-700 text-white">
                <Boxes className="h-3.5 w-3.5" />
              </span>
              <span className="text-[11px] font-extrabold tracking-tight text-slate-800">StockFlow</span>
            </div>
            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-[9px] font-semibold text-slate-500">Workspace preview</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-[9px] font-bold text-amber-900">AM</span>
          </div>
          <div className="p-4 sm:p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-indigo-700">Tuesday, 18 June</p>
                <h2 className="mt-1 text-[19px] font-bold tracking-tight text-slate-900 sm:text-[22px]">Good morning, Alex</h2>
                <p className="mt-1 text-[10px] text-slate-500 sm:text-[11px]">Here&apos;s the latest from your shop.</p>
              </div>
              <span className="mb-0.5 hidden rounded-lg bg-indigo-700 px-2.5 py-2 text-[9px] font-semibold text-white sm:inline-flex">+ Add product</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-2.5">
              {[
                { label: "Products", value: "128", change: "+8 this month", tint: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300", icon: Boxes },
                { label: "Orders today", value: "24", change: "6 need a look", tint: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300", icon: ClipboardList },
                { label: "Revenue", value: "₹48.2k", change: "+12.8% this week", tint: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300", icon: CircleDollarSign },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="rounded-xl border border-slate-100 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900 sm:p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-semibold text-slate-500 dark:text-slate-400 sm:text-[9px]">{stat.label}</span>
                      <span className={`flex h-5 w-5 items-center justify-center rounded-md ${stat.tint}`}><Icon className="h-3 w-3" /></span>
                    </div>
                    <p className="mt-2 text-[16px] font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-[19px]">{stat.value}</p>
                    <p className="mt-0.5 hidden text-[8px] text-slate-400 sm:block">{stat.change}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 grid gap-2.5 sm:mt-3 sm:grid-cols-[1.35fr_1fr]">
              <div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-slate-800 sm:text-[11px]">Weekly sales</p>
                    <p className="mt-0.5 text-[8px] text-slate-400 sm:text-[9px]">A steady week so far</p>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-1 text-[8px] font-bold text-emerald-700">+12.8%</span>
                </div>
                <div className="mt-2.5 flex h-[74px] items-end gap-1.5 sm:h-[86px] sm:gap-2">
                  {[36, 52, 43, 66, 48, 79, 62, 90, 70, 100, 76, 87].map((height, index) => (
                    <span key={index} className={`flex-1 rounded-t-[4px] ${index === 9 ? "bg-indigo-700" : "bg-emerald-100"}`} style={{ height: `${height}%` }} />
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between text-[7px] font-medium text-slate-400 sm:text-[8px]"><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span><span>SUN</span></div>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-3 sm:p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold text-slate-800 sm:text-[11px]">Needs attention</p>
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-50 px-1 text-[8px] font-bold text-amber-700">3</span>
                </div>
                <div className="mt-2.5 space-y-2.5">
                  {[
                    { label: "Ceramic pour-over", stock: "2 left", color: "bg-amber-400" },
                    { label: "Linen market tote", stock: "0 left", color: "bg-rose-400" },
                    { label: "Amber glass vase", stock: "4 left", color: "bg-amber-400" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.color}`} />
                      <span className="min-w-0 flex-1 truncate text-[8px] font-medium text-slate-600 sm:text-[9px]">{item.label}</span>
                      <span className="text-[7px] font-semibold text-slate-400 sm:text-[8px]">{item.stock}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-slate-100 pt-2 text-[8px] font-semibold text-indigo-700">View inventory <span aria-hidden="true">→</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-2 z-20 flex -rotate-2 items-center gap-2 rounded-2xl border border-white bg-white px-3.5 py-3 shadow-xl shadow-emerald-950/10 sm:-left-8">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><Truck className="h-4 w-4" /></span>
        <span>
          <span className="block text-[10px] font-semibold text-slate-400">YOUR ORDERS</span>
          <span className="mt-0.5 block text-xs font-bold text-slate-800">All in one place</span>
        </span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const workspacePath = user ? getRoleHome(user.role) : "/login";

  return (
    <div className="min-h-screen overflow-hidden bg-[#f8faf7] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-[#f8faf7]/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-[76px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Brand />
          <nav className="hidden items-center gap-9 md:flex" aria-label="Main navigation">
            <a href="#features" className="text-sm font-semibold text-slate-600 transition hover:text-slate-950">What you can do</a>
            <a href="#workflow" className="text-sm font-semibold text-slate-600 transition hover:text-slate-950">A smoother day</a>
            <a href="#about" className="text-sm font-semibold text-slate-600 transition hover:text-slate-950">Made for small shops</a>
          </nav>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggleButton />
            <Link to={user ? workspacePath : "/login"} className="hidden px-2 py-2 text-sm font-bold text-slate-700 transition hover:text-indigo-700 sm:inline-flex">
              {user ? "Your workspace" : "Log in"}
            </Link>
            <Link to={user ? workspacePath : "/register"} className="inline-flex h-10 items-center gap-2 rounded-full bg-indigo-700 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-900/10 transition hover:-translate-y-0.5 hover:bg-indigo-800 sm:h-11 sm:px-5 sm:text-sm">
              {user ? "Open workspace" : "Get started"}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-[1320px] px-5 pb-24 pt-14 sm:px-8 sm:pb-28 sm:pt-20 lg:px-12 lg:pb-32 lg:pt-24">
          <div className="pointer-events-none absolute -left-48 top-14 h-[420px] w-[420px] rounded-full bg-emerald-100/70 blur-[100px]" />
          <div className="pointer-events-none absolute right-[-100px] top-40 h-[500px] w-[500px] rounded-full bg-lime-100/75 blur-[100px]" />
          <div className="relative grid items-center gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
            <div className="relative z-10 max-w-[570px]">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/75 px-3.5 py-2 text-[11px] font-bold text-emerald-900 shadow-sm shadow-emerald-900/[0.03] dark:border-emerald-400/20 dark:bg-slate-900 dark:text-emerald-200 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                A little more room to grow
              </div>
              <h1 className="mt-7 font-display text-[54px] leading-[0.99] tracking-[-0.045em] text-[#132d25] sm:text-[68px] lg:text-[76px]">
                Your shop,
                <br />
                <span className="italic text-indigo-700">in a better</span>
                <br />
                flow.
              </h1>
              <p className="mt-6 max-w-[470px] text-[16px] leading-7 text-slate-600 sm:text-[17px] sm:leading-8">
                Keep products, stock and customer orders moving together. Spend less time catching up and more time building a shop people love.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to={user ? workspacePath : "/register"} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-indigo-700 px-6 text-sm font-bold text-white shadow-xl shadow-indigo-900/15 transition hover:-translate-y-0.5 hover:bg-indigo-800">
                  {user ? "Go to your workspace" : "Create your workspace"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#features" className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold text-slate-700 transition hover:bg-white/80">
                  See what’s inside <ArrowRight className="h-4 w-4" />
                </a>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-700" /> Inventory in sync</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-700" /> Orders in motion</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-700" /> Your team in the loop</span>
              </div>
            </div>
            <div className="relative px-1 pb-5 pt-4 sm:px-4 lg:pl-4 lg:pr-1">
              <WorkspacePreview />
            </div>
          </div>
          <div className="relative mt-24 grid gap-7 border-t border-slate-200/80 pt-7 sm:grid-cols-3 sm:gap-4 lg:mt-28">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-sm"><Boxes className="h-4 w-4" /></span>
              <span><strong className="block text-sm text-slate-900">One clear view</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Products and stock, always close at hand.</span></span>
            </div>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-sm"><Truck className="h-4 w-4" /></span>
              <span><strong className="block text-sm text-slate-900">Fewer loose ends</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Every order has a clear next step.</span></span>
            </div>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-sm"><ShieldCheck className="h-4 w-4" /></span>
              <span><strong className="block text-sm text-slate-900">The right access</strong><span className="mt-1 block text-xs leading-5 text-slate-500">A workspace for owners, staff and customers.</span></span>
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 bg-white py-20 sm:py-24 lg:py-28">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <p className="eyebrow">A calmer kind of busy</p>
                <h2 className="mt-4 max-w-xl font-display text-[42px] leading-[1.05] tracking-[-0.035em] text-[#132d25] sm:text-[54px]">All the moving parts, finally moving together.</h2>
              </div>
              <p className="max-w-lg pb-1 text-sm leading-7 text-slate-500 lg:justify-self-end lg:text-base">
                The everyday tools to keep your shelves ready and your customers happy, brought together in one thoughtful workspace.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3 lg:mt-16 lg:gap-5">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.number} className="group rounded-[22px] border border-slate-200/80 bg-[#fbfcfa] p-6 transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:bg-white hover:shadow-xl hover:shadow-emerald-950/[0.06] sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-700 group-hover:text-white"><Icon className="h-5 w-5" /></span>
                      <span className="font-display text-2xl italic text-slate-300">{feature.number}</span>
                    </div>
                    <h3 className="mt-8 text-lg font-bold tracking-tight text-slate-900">{feature.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-500">{feature.description}</p>
                    <a href="#workflow" className="mt-6 inline-flex items-center gap-2 text-xs font-bold text-indigo-700">Explore the flow <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="workflow" className="scroll-mt-24 bg-white px-5 pb-20 sm:px-8 sm:pb-24 lg:px-12 lg:pb-28">
          <div className="relative mx-auto grid max-w-[1320px] overflow-hidden rounded-[30px] bg-[#102e24] lg:grid-cols-[0.92fr_1.08fr]">
            <div className="pointer-events-none absolute -left-20 -top-32 h-80 w-80 rounded-full bg-emerald-600/20 blur-3xl" />
            <div className="relative z-10 flex flex-col justify-center px-7 py-10 sm:px-11 sm:py-14 lg:px-14 lg:py-16">
              <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-emerald-300">From shelf to doorstep</p>
              <h2 className="mt-4 max-w-lg font-display text-[42px] leading-[1.04] tracking-[-0.035em] text-white sm:text-[52px]">A smoother day starts with a clearer picture.</h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-emerald-50/70 sm:text-base">
                Spot a stock dip. See a new order. Know what comes next. StockFlow gives your team the same up-to-date view so the little things keep moving.
              </p>
              <div className="mt-8 space-y-3.5">
                {[
                  "Low stock is easy to spot before it becomes a problem",
                  "Orders move through clear, shared statuses",
                  "Customer payments and purchase history stay connected",
                ].map((item) => <p key={item} className="flex items-start gap-2.5 text-sm font-medium text-white/90"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-300/15 text-emerald-200"><Check className="h-3 w-3" /></span>{item}</p>)}
              </div>
              <Link to={user ? workspacePath : "/register"} className="mt-9 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-lime-200 px-5 text-sm font-extrabold text-[#163b2c] transition hover:-translate-y-0.5 hover:bg-lime-100">{user ? "Open your workspace" : "Find your flow"}<ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="relative min-h-[320px] overflow-hidden bg-[#183b2f] p-6 sm:min-h-[400px] sm:p-10 lg:min-h-full">
              <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(#99c5a7 0.75px, transparent 0.75px)", backgroundSize: "15px 15px" }} />
              <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-emerald-300/10 blur-3xl" />
              <div className="absolute bottom-8 left-10 right-10 top-8 flex items-center justify-center">
                <div className="relative w-full max-w-[460px]">
                  <div className="absolute -left-4 top-3 h-full w-full rotate-[-7deg] rounded-[25px] border border-white/10 bg-white/[0.025]" />
                  <div className="absolute -right-2 top-0 h-full w-full rotate-[4deg] rounded-[25px] border border-white/10 bg-white/[0.04]" />
                  <div className="relative rounded-[24px] border border-white/15 bg-[#f9fbf8] p-5 shadow-2xl shadow-black/20 sm:p-6">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <div><p className="text-xs font-bold text-slate-900">Order #SF-2048</p><p className="mt-1 text-[10px] text-slate-400">Placed today at 10:42 AM</p></div>
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">Processing</span>
                    </div>
                    <div className="space-y-3.5 py-5">
                      {[
                        { step: "Order received", detail: "Payment confirmed", done: true },
                        { step: "Preparing your items", detail: "Your team is packing this order", done: true },
                        { step: "On its way", detail: "Ready when you are", done: false },
                      ].map((step, index) => (
                        <div key={step.step} className="relative flex items-start gap-3.5">
                          {index < 2 && <span className="absolute left-[10px] top-6 h-7 w-px bg-slate-200" />}
                          <span className={`relative z-10 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full ${step.done ? "bg-emerald-700 text-white" : "border-2 border-slate-200 bg-white"}`}>{step.done && <Check className="h-3 w-3" />}</span>
                          <span><span className={`block text-xs font-bold ${step.done ? "text-slate-900" : "text-slate-500"}`}>{step.step}</span><span className="mt-1 block text-[10px] text-slate-400">{step.detail}</span></span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-3"><span className="inline-flex items-center gap-2 text-[10px] font-bold text-emerald-900"><Truck className="h-3.5 w-3.5" />The next step is always clear</span><ArrowUpRight className="h-3.5 w-3.5 text-emerald-700" /></div>
                  </div>
                  <div className="absolute -bottom-5 -right-5 flex items-center gap-2 rounded-2xl border border-white/60 bg-white px-3.5 py-3 shadow-xl sm:-right-8">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><ShieldCheck className="h-4 w-4" /></span>
                    <span><span className="block text-[9px] font-semibold text-slate-400">ONE SHARED VIEW</span><span className="mt-0.5 block text-[11px] font-bold text-slate-800">No more guesswork</span></span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="scroll-mt-24 bg-[#f8faf7] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start justify-between gap-8 rounded-[28px] border border-emerald-100 bg-[#edf5ed] px-7 py-9 sm:px-10 sm:py-11 lg:flex-row lg:items-center lg:px-14 lg:py-12">
            <div className="max-w-2xl">
              <p className="eyebrow">Built for the people behind the counter</p>
              <h2 className="mt-3 font-display text-[38px] leading-tight tracking-[-0.035em] text-[#132d25] sm:text-[46px]">Make space for the good stuff.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">Give your team a shared home for the details, so you can give more attention to the ideas, products and people that make your shop yours.</p>
            </div>
            <Link to={user ? workspacePath : "/register"} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#102e24] px-6 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-[#194532]">{user ? "Open workspace" : "Get started today"}<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-[#f8faf7]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Brand />
          <p className="text-xs text-slate-500">A thoughtful workspace for the everyday work of running a shop.</p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500"><Link className="transition hover:text-indigo-700" to="/login">Log in</Link><Link className="transition hover:text-indigo-700" to="/register">Create account</Link></div>
        </div>
      </footer>
    </div>
  );
}
