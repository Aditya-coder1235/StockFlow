export const getStockStatus = (quantity, lowStockThreshold = 5) => {
  const qty = Number(quantity) || 0;
  if (qty === 0) return "Out of Stock";
  if (qty <= Number(lowStockThreshold)) return "Low Stock";
  return "In Stock";
};
