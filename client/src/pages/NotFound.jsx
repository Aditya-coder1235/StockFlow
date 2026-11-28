import { ArrowLeft, Boxes, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import useAuth from "../hooks/useAuth";
import { getRoleHome } from "../utils/format";

export default function NotFound() {
  const { user } = useAuth();
  const home = user ? getRoleHome(user.role) : "/login";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
        <Boxes className="h-6 w-6" />
      </div>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-indigo-600">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        This page does not exist
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        The page you are looking for may have been moved or the link may be incorrect.
      </p>
      <Link to={home} className="mt-6">
        <Button>
          <ArrowLeft className="h-4 w-4" />
          Back to {user ? "dashboard" : "login"}
        </Button>
      </Link>
      <Link
        to="/catalog"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <Compass className="h-3.5 w-3.5" />
        Or browse the catalog
      </Link>
    </div>
  );
}
