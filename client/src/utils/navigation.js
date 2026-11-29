import {
  BarChart3,
  ClipboardList,
  Heart,
  History,
  LayoutDashboard,
  Package,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  UserRound,
  Users,
  Warehouse,
} from "lucide-react";

const accountSection = (includeProfile = false) => ({
  label: "Account",
  items: [
    ...(includeProfile
      ? [{ label: "Profile", path: "/profile", icon: UserRound }]
      : []),
    { label: "Settings", path: "/settings", icon: Settings },
  ],
});

export const getNavSections = (role) => {
  if (role === "customer") {
    return [
      {
        label: "Shop",
        items: [
          { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
          { label: "Product catalog", path: "/catalog", icon: ShoppingBag },
          { label: "Wishlist", path: "/wishlist", icon: Heart },
          { label: "My orders", path: "/orders", icon: ClipboardList },
        ],
      },
      accountSection(true),
    ];
  }

  const sections = [
    {
      label: "Workspace",
      items: [
        { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
        { label: "Products", path: "/admin/products", icon: Package },
        { label: "Inventory", path: "/admin/inventory", icon: Warehouse },
        { label: "Stock movements", path: "/admin/movements", icon: History },
        { label: "Restock suggestions", path: "/admin/restock", icon: Sparkles },
        { label: "Suppliers & orders", path: "/admin/suppliers", icon: Truck },
        { label: "Returns & exchanges", path: "/admin/returns", icon: RotateCcw },
        { label: "Orders", path: "/admin/orders", icon: ClipboardList },
        { label: "Reports", path: "/admin/reports", icon: BarChart3 },
      ],
    },
  ];

  if (role === "admin") {
    sections.push({
      label: "Administration",
      items: [{ label: "Users", path: "/admin/users", icon: Users }],
    });
  }

  sections.push(accountSection());
  return sections;
};

export const getNavItems = (role) => {
  return getNavSections(role).flatMap((section) => section.items);
};
