import { Check } from "lucide-react";

const steps = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

export default function OrderTimeline({ status }) {
  if (status === "Cancelled") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        This order was cancelled. Stock was returned to inventory.
      </div>
    );
  }

  const currentIndex = steps.indexOf(status);

  return (
    <ol className="flex items-start">
      {steps.map((step, index) => {
        const isComplete = index <= currentIndex;
        const isCurrent = index === currentIndex;

        return (
          <li key={step} className="relative flex flex-1 flex-col items-center">
            {index < steps.length - 1 && (
              <span
                className={`absolute left-1/2 top-4 h-0.5 w-full ${
                  index < currentIndex ? "bg-indigo-600" : "bg-slate-200"
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[11px] font-semibold ${
                isComplete
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 bg-white text-slate-400"
              }`}
            >
              {index < currentIndex ? <Check className="h-4 w-4" /> : index + 1}
            </span>
            <span
              className={`mt-2 text-center text-[10px] font-medium sm:text-xs ${
                isCurrent
                  ? "text-indigo-700"
                  : isComplete
                    ? "text-slate-700"
                    : "text-slate-400"
              }`}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
