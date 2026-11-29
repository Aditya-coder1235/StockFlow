import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  KeyRound,
  Mail,
  Monitor,
  Moon,
  Save,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import Button from "../components/ui/Button";
import Card, { CardHeader } from "../components/ui/Card";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import RoleBadge from "../components/ui/RoleBadge";
import useAuth from "../hooks/useAuth";
import useTheme from "../hooks/useTheme";
import { getErrorMessage } from "../services/api";
import authService from "../services/authService";
import { formatDate, getInitials } from "../utils/format";

const profileSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(60, "Name is too long"),
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const themeOptions = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const { preference, setPreference } = useTheme();
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: {
      errors: passwordErrors,
      isSubmitting: isPasswordSubmitting,
    },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Keep the form in sync if the account changes elsewhere (for example after
  // an admin updates the signed-in user).
  useEffect(() => {
    reset({ name: user.name, email: user.email });
  }, [user.name, user.email, reset]);

  const onProfileSubmit = async (values) => {
    setProfileError("");
    try {
      const updatedUser = await updateProfile(values);
      reset({ name: updatedUser.name, email: updatedUser.email });
      toast.success("Profile updated");
    } catch (error) {
      setProfileError(getErrorMessage(error));
    }
  };

  const onPasswordSubmit = async (values) => {
    setPasswordError("");
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      resetPassword();
      setShowPasswords(false);
      toast.success("Password changed");
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your StockFlow account details and password."
      />

      <Card className="mb-5">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-slate-900">{user.name}</h2>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            <div className="mt-2">
              <RoleBadge role={user.role} />
            </div>
          </div>
          <div className="text-xs text-slate-500 sm:text-right">
            <p className="flex items-center gap-1.5 sm:justify-end">
              <CalendarDays className="h-3.5 w-3.5" />
              Member since
            </p>
            <p className="mt-1 font-medium text-slate-700">
              {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-5">
        <Card>
          <CardHeader
            title="Appearance"
            description="Choose how StockFlow looks on this device."
          />
          <div className="grid gap-2 p-5 sm:grid-cols-3">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setPreference(value)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  preference === value
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/40 dark:text-emerald-200"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Profile details"
            description="Update the name and email used across StockFlow."
          />
          <form
            onSubmit={handleSubmit(onProfileSubmit)}
            className="space-y-4 p-5"
            noValidate
          >
            {profileError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {profileError}
              </div>
            )}

            <Input
              label="Full name"
              autoComplete="name"
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                Your email is used to sign in.
              </p>
              <Button type="submit" loading={isSubmitting}>
                <Save className="h-4 w-4" />
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        {user.authProvider === "google" ? (
          <Card>
            <CardHeader
              title="Google account"
              description="This account signs in with Google, so there is no StockFlow password to change."
            />
            <div className="p-5 text-sm leading-6 text-slate-500">
              Continue with the Google button on the login page. You can still update
              your profile details here.
            </div>
          </Card>
        ) : (
        <Card>
          <CardHeader
            title="Change password"
            description="Choose a strong password you do not use elsewhere."
          />
          <form
            onSubmit={handlePasswordSubmit(onPasswordSubmit)}
            className="space-y-4 p-5"
            noValidate
          >
            {passwordError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {passwordError}
              </div>
            )}

            <Input
              label="Current password"
              type={showPasswords ? "text" : "password"}
              autoComplete="current-password"
              error={passwordErrors.currentPassword?.message}
              {...registerPassword("currentPassword")}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                hint="At least 8 characters."
                error={passwordErrors.newPassword?.message}
                {...registerPassword("newPassword")}
              />
              <Input
                label="Confirm new password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                error={passwordErrors.confirmPassword?.message}
                {...registerPassword("confirmPassword")}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <label className="flex items-center gap-2 text-xs text-slate-500">
                <input
                  type="checkbox"
                  checked={showPasswords}
                  onChange={(event) => setShowPasswords(event.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Show passwords
              </label>
              <Button type="submit" loading={isPasswordSubmitting}>
                <KeyRound className="h-4 w-4" />
                Update password
              </Button>
            </div>
          </form>
        </Card>
        )}

        <p className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          Passwords are hashed on the server. Changing your password does not sign
          you out of this browser.
        </p>
      </div>
    </div>
  );
}
