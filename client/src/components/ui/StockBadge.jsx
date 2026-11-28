import Badge from "./Badge";

const stockStyles = {
  "In Stock": { variant: "emerald", dot: "bg-emerald-500" },
  "Low Stock": { variant: "amber", dot: "bg-amber-500" },
  "Out of Stock": { variant: "red", dot: "bg-red-500" },
};

export default function StockBadge({ status }) {
  const style = stockStyles[status] || stockStyles["In Stock"];

  return (
    <Badge variant={style.variant}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </Badge>
  );
}
