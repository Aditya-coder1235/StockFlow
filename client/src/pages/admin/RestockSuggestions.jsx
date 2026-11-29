import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Package,
  RefreshCw,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import PageHeader from "../../components/ui/PageHeader";
import ProductImage from "../../components/ui/ProductImage";
import SearchInput from "../../components/ui/SearchInput";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import StockBadge from "../../components/ui/StockBadge";
import { getErrorMessage } from "../../services/api";
import inventoryService from "../../services/inventoryService";
import restockService from "../../services/restockService";
import { formatCurrency, formatNumber } from "../../utils/format";

const DAY_OPTIONS = [7, 14, 30, 90];
const URGENCY_LABELS = { critical: "Critical", high: "High", watch: "Watch" };
const URGENCY_VARIANTS = { critical: "red", high: "amber", watch: "blue" };
const FILTER_LABELS = {
  all: "All priorities",
  critical: "Critical",
  high: "High",
  watch: "Watch",
};

const coverLabel = (value) => (value === null ? "No sales" : `${value} days`);

export default function RestockSuggestions() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [restockItem, setRestockItem] = useState(null);
  const [restocking, setRestocking] = useState(false);
  const requestIdRef = useRef(0);

  const loadSuggestions = async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");
    try {
      const result = await restockService.getSuggestions({ days });
      if (requestId !== requestIdRef.current) return;
      setData(result);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadSuggestions();
  }, [days]);

  const suggestions = data?.suggestions ?? [];

  const filteredSuggestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return suggestions.filter((item) => {
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.sku.toLowerCase().includes(term);
      const matchesUrgency =
        urgencyFilter === "all" || item.urgency === urgencyFilter;
      return matchesSearch && matchesUrgency;
    });
  }, [suggestions, search, urgencyFilter]);

  const confirmRestock = async () => {
    if (!restockItem) return;
    setRestocking(true);
    try {
      const result = await inventoryService.updateInventory(restockItem.productId, {
        adjustment: restockItem.suggestedQuantity,
        reason: "Applied restock suggestion",
      });
      toast.success(
        `Added ${restockItem.suggestedQuantity} units of ${restockItem.name}. Stock is now ${result.product.quantity}.`
      );
      setRestockItem(null);
      await loadSuggestions();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRestocking(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-28 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={loadSuggestions} />;
  }

  const summary = data?.summary ?? {
    productsToRestock: 0,
    outOfStock: 0,
    suggestedUnits: 0,
    estimatedCost: 0,
  };

  return (
    <div>
      <PageHeader
        title="Restock suggestions"
        description="Automated reorder amounts from low-stock thresholds and paid sales history."
        actions={
          <Button variant="outline" onClick={loadSuggestions} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              How these suggestions are calculated
            </p>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              A product is suggested when stock is at or below its threshold, or when sales
              are likely to exhaust it within the {data?.assumptions?.leadTimeDays ?? 7}-day
              lead time. The suggested order covers {data?.assumptions?.targetCoverDays ?? 30}{" "}
              days of sales (or twice the threshold, whichever is higher). Only paid,
              non-cancelled orders count as sales.
            </p>
          </div>
          <label className="block shrink-0 lg:w-44">
            <span className="label">Sales history</span>
            <select
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              className="input"
              aria-label="Sales history window"
            >
              {DAY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  Last {option} days
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Needs restock"
          value={summary.productsToRestock}
          hint={`of ${data?.productsChecked ?? 0} products checked`}
          icon={ShoppingCart}
          tone="indigo"
        />
        <StatCard
          label="Out of stock"
          value={summary.outOfStock}
          icon={Package}
          tone="red"
        />
        <StatCard
          label="Suggested units"
          value={formatNumber(summary.suggestedUnits)}
          icon={Boxes}
          tone="violet"
        />
        <StatCard
          label="Estimated cost"
          value={formatCurrency(summary.estimatedCost)}
          icon={Sparkles}
          tone="amber"
        />
      </div>

      {summary.critical > 0 && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">{summary.critical} critical item(s)</span> are
            out of stock or projected to run out within 3 days. Restock these first.
          </p>
        </div>
      )}

      {error && data && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Could not refresh suggestions: {error}
        </div>
      )}

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search suggestions by name or SKU..."
          />
          <select
            value={urgencyFilter}
            onChange={(event) => setUrgencyFilter(event.target.value)}
            className="input"
            aria-label="Filter by priority"
          >
            {Object.entries(FILTER_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Showing {filteredSuggestions.length} of {suggestions.length} suggestions ·{" "}
          {data?.range?.label ?? `Last ${days} days`}
        </p>
      </Card>

      {filteredSuggestions.length === 0 ? (
        <EmptyState
          icon={suggestions.length === 0 ? CheckCircle2 : Package}
          title={suggestions.length === 0 ? "No restock needed" : "No suggestions match this filter"}
          description={
            suggestions.length === 0
              ? "Every product is above its reorder point for this sales window."
              : "Try another search term or priority filter."
          }
          action={
            suggestions.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setUrgencyFilter("all");
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Product</th>
                  <th className="table-th">Stock / threshold</th>
                  <th className="table-th">Sales history</th>
                  <th className="table-th">Cover</th>
                  <th className="table-th">Suggested order</th>
                  <th className="table-th">Priority</th>
                  <th className="table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSuggestions.map((item) => (
                  <tr
                    key={item.productId}
                    className={`transition hover:bg-slate-50 ${
                      item.urgency === "critical"
                        ? "bg-red-50/30"
                        : item.urgency === "high"
                          ? "bg-amber-50/30"
                          : ""
                    }`}
                  >
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-56 truncate font-medium text-slate-900">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.sku} · {item.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{item.quantity}</span>
                        <span className="text-xs text-slate-500">
                          / warn at {item.lowStockThreshold}
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <StockBadge status={item.stockStatus} />
                      </div>
                    </td>
                    <td className="table-td">
                      <p className="font-medium text-slate-900">
                        {formatNumber(item.unitsSold)} units
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.dailySales}/day · {item.orders} order(s)
                      </p>
                    </td>
                    <td className="table-td">
                      <p className="text-sm text-slate-900">{coverLabel(item.daysOfCover)}</p>
                      <p className="text-xs text-slate-500">reorder at {item.reorderPoint}</p>
                    </td>
                    <td className="table-td">
                      <p className="text-sm font-bold text-indigo-700">
                        +{formatNumber(item.suggestedQuantity)} units
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatCurrency(item.estimatedCost)}
                      </p>
                      <p className="mt-1 max-w-56 text-xs text-slate-500">{item.reason}</p>
                    </td>
                    <td className="table-td">
                      <Badge variant={URGENCY_VARIANTS[item.urgency]}>
                        {URGENCY_LABELS[item.urgency]}
                      </Badge>
                    </td>
                    <td className="table-td text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRestockItem(item)}
                      >
                        Order stock
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {filteredSuggestions.map((item) => (
              <div key={item.productId} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">{item.sku}</p>
                  </div>
                  <Badge variant={URGENCY_VARIANTS[item.urgency]}>
                    {URGENCY_LABELS[item.urgency]}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <p>
                    <span className="font-semibold text-slate-900">{item.quantity}</span> in
                    stock · warn at {item.lowStockThreshold}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-900">{item.unitsSold}</span>{" "}
                    sold · {item.dailySales}/day
                  </p>
                  <p>Cover: {coverLabel(item.daysOfCover)}</p>
                  <p>Reorder at {item.reorderPoint}</p>
                </div>
                <p className="mt-2 text-xs text-slate-500">{item.reason}</p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-indigo-700">
                    +{formatNumber(item.suggestedQuantity)} units ·{" "}
                    {formatCurrency(item.estimatedCost)}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setRestockItem(item)}>
                    Order stock
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(restockItem)}
        onClose={() => setRestockItem(null)}
        onConfirm={confirmRestock}
        title="Confirm restock"
        confirmLabel={
          restockItem ? `Add ${restockItem.suggestedQuantity} units` : "Confirm"
        }
        loading={restocking}
        tone="primary"
        description={
          restockItem
            ? `This will add ${restockItem.suggestedQuantity} units of ${restockItem.name} to inventory. New stock level: ${restockItem.quantity + restockItem.suggestedQuantity}.`
            : ""
        }
      />
    </div>
  );
}
