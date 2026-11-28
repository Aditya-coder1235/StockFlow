import Badge from "./Badge";

const statusStyles = {
  Pending: "amber",
  Confirmed: "blue",
  Processing: "indigo",
  Shipped: "violet",
  Delivered: "emerald",
  Cancelled: "red",
};

export default function OrderStatusBadge({ status }) {
  return <Badge variant={statusStyles[status] || "default"}>{status}</Badge>;
}
