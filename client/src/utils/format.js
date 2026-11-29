export const formatCurrency = (value) => {
  const amount = Number(value) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatNumber = (value) => {
  return new Intl.NumberFormat("en-IN").format(Number(value) || 0);
};

export const formatCompactCurrency = (value) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);
};

export const formatDate = (value) => {
  if (!value) return "—";
  // Date-only strings (for example "2026-10-31") should keep their calendar
  // day instead of shifting when the browser is outside the server timezone.
  const date =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00`)
      : new Date(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const shortOrderId = (id) => {
  if (!id) return "—";
  return `#${id.slice(-8).toUpperCase()}`;
};

export const getInitials = (name = "") => {
  return name
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
};

export const getRoleHome = (role) => {
  if (role === "admin" || role === "staff") return "/admin";
  return "/dashboard";
};

export const totalOrderItems = (items = []) => {
  return items.reduce((sum, item) => sum + item.quantity, 0);
};
