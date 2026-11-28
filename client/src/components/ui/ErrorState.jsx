import { AlertCircle } from "lucide-react";
import Button from "./Button";

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-6 py-12 text-center">
      <AlertCircle className="h-8 w-8 text-red-500" />
      <h3 className="mt-3 text-sm font-semibold text-slate-900">
        Could not load this page
      </h3>
      <p className="mt-1 max-w-sm text-sm text-slate-600">
        {message || "Please check that the server is running and try again."}
      </p>
      {onRetry && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
