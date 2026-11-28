import {
  ClipboardList,
  LayoutDashboard,
  Package,
  ShoppingBag,
  UserRound,
  Users,
  Warehouse,
} from "lucide-react";

export const getNavSections = (role) => {
  if (role === "customer") {
    return [
      {
        label: "Shop",
        items: [
          { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
          { label: "Product catalog", path: "/catalog", icon: ShoppingBag },
          { label: "My orders", path: "/orders", icon: ClipboardList },
          { label: "Profile", path: "/profile", icon: UserRound },
        ],
      },
    ];
  }

  const sections = [
    {
      label: "Workspace",
      items: [
        { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
        { label: "Products", path: "/admin/products", icon: Package },
        { label: "Inventory", path: "/admin/inventory", icon: Warehouse },
        { label: "Orders", path: "/admin/orders", icon: ClipboardList },
      ],
    },
  ];

  if (role === "admin") {
    sections.push({
      label: "Administration",
      items: [{ label: "Users", path: "/admin/users", icon: Users }],
    });
  }

  return sections;
};

export const getNavItems = (role) => {
  return getNavSections(role).flatMap((section) => section.items);
};
