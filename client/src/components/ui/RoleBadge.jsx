import Badge from "./Badge";

const roleStyles = {
  admin: "indigo",
  staff: "sky",
  customer: "default",
};

export default function RoleBadge({ role }) {
  const label = role ? role.charAt(0).toUpperCase() + role.slice(1) : "Customer";
  return <Badge variant={roleStyles[role] || "default"}>{label}</Badge>;
}
