export const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export const CATEGORIES = [
  "Electronics",
  "Accessories",
  "Office",
  "Home",
  "Stationery",
  "Other",
];

export const ROLES = ["customer", "staff", "admin"];

export const ROLE_LABELS = {
  customer: "Customer",
  staff: "Staff",
  admin: "Admin",
};

export const ROLE_HOME = {
  customer: "/dashboard",
  staff: "/admin",
  admin: "/admin",
};

export const STOCK_FILTERS = [
  { value: "all", label: "All stock" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "name-asc", label: "Name: A to Z" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "quantity-desc", label: "Stock: high to low" },
];
