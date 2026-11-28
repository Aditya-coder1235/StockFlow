import Badge from "./Badge";

const statusStyles = {
  Pending: "amber",
  Paid: "emerald",
  Failed: "red",
  Refunded: "violet",
  "Not Required": "default",
};

const statusLabels = {
  "Not Required": "No payment",
};

export default function PaymentStatusBadge({ status = "Not Required" }) {
  return (
    <Badge variant={statusStyles[status] || "default"}>
      {statusLabels[status] || status}
    </Badge>
  );
}
