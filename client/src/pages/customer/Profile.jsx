import {
  CalendarDays,
  Mail,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import RoleBadge from "../../components/ui/RoleBadge";
import useAuth from "../../hooks/useAuth";
import { formatDate, getInitials } from "../../utils/format";

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Your account information in StockFlow.
          </p>
        </div>
        <Link to="/settings">
          <Button variant="outline">
            <Settings className="h-4 w-4" />
            Edit settings
          </Button>
        </Link>
      </div>

      <Card>
        <div className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-700">
            {getInitials(user.name)}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{user.email}</p>
            <div className="mt-2">
              <RoleBadge role={user.role} />
            </div>
          </div>
          {user.role === "customer" && (
            <Link to="/catalog">
              <Button variant="outline">
                <ShoppingBag className="h-4 w-4" />
                Go to shop
              </Button>
            </Link>
          )}
        </div>

        <div className="border-t border-slate-100">
          <CardHeader title="Account details" />
          <dl className="divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <UserRound className="h-4 w-4" />
                Full name
              </dt>
              <dd className="text-sm font-medium text-slate-900">{user.name}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <Mail className="h-4 w-4" />
                Email address
              </dt>
              <dd className="truncate text-sm font-medium text-slate-900">{user.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <ShieldCheck className="h-4 w-4" />
                Role
              </dt>
              <dd>
                <RoleBadge role={user.role} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="flex items-center gap-2 text-sm text-slate-500">
                <CalendarDays className="h-4 w-4" />
                Member since
              </dt>
              <dd className="text-sm font-medium text-slate-900">
                {formatDate(user.createdAt)}
              </dd>
            </div>
          </dl>
        </div>
      </Card>

      <p className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-500">
        Update your name, email or password from{" "}
        <Link to="/settings" className="font-medium text-indigo-600 hover:text-indigo-700">
          Settings
        </Link>
        . An administrator can update your role from the user management page.
      </p>
    </div>
  );
}
