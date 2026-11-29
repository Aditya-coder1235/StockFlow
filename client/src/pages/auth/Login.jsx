import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, ShieldCheck, UserCog, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import AuthLayout from "../../components/layout/AuthLayout";
import Button from "../../components/ui/Button";
import GoogleSignInButton from "../../components/ui/GoogleSignInButton";
import Input from "../../components/ui/Input";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../services/api";
import { getRoleHome } from "../../utils/format";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const demoAccounts = [
  {
    label: "Admin",
    email: "admin@stockflow.com",
    password: "Admin@123",
    icon: ShieldCheck,
  },
  {
    label: "Staff",
    email: "staff@stockflow.com",
    password: "Staff@123",
    icon: UserCog,
  },
  {
    label: "Customer",
    email: "priya@example.com",
    password: "Customer@123",
    icon: UserRound,
  },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (user) {
    return <Navigate to={getRoleHome(user.role)} replace />;
  }

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const loggedInUser = await login(values);
      toast.success(`Welcome back, ${loggedInUser.name.split(" ")[0]}`);
      navigate(getRoleHome(loggedInUser.role), { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  const fillDemo = (account) => {
    setValue("email", account.email);
    setValue("password", account.password);
    setServerError("");
  };

  return (
    <AuthLayout>
      <div>
        <div className="mb-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Log in to manage your shop or view your orders.
          </p>
        </div>

        {serverError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <div>
            <label className="label" htmlFor="login-password">
              Password
            </label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="pr-10"
                error={errors.password?.message}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-2.5 rounded-md p-1 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            {!isSubmitting && <LockKeyhole className="h-4 w-4" />}
            Log in
          </Button>
        </form>

        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400">or continue with</span>
            </div>
          </div>
          <div className="mt-4">
            <GoogleSignInButton />
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-500">
          New to StockFlow?{" "}
          <Link
            to="/register"
            className="font-medium text-indigo-600 hover:text-indigo-700"
          >
            Create an account
          </Link>
        </p>

        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Demo accounts — click to fill
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {demoAccounts.map((account) => {
              const Icon = account.icon;
              return (
                <button
                  key={account.label}
                  type="button"
                  onClick={() => fillDemo(account)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/50"
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Icon className="h-3.5 w-3.5 text-indigo-600" />
                    {account.label}
                  </span>
                  <span className="mt-1 block truncate text-[11px] text-slate-500">
                    {account.email}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            Passwords: Admin@123 · Staff@123 · Customer@123
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
