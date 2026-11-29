import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  Loader2,
  Minus,
  Package,
  PackageX,
  Pencil,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import PageHeader from "../../components/ui/PageHeader";
import ProductImage from "../../components/ui/ProductImage";
import SearchInput from "../../components/ui/SearchInput";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import StockBadge from "../../components/ui/StockBadge";
import { getErrorMessage } from "../../services/api";
import inventoryService from "../../services/inventoryService";
import { getStockStatus } from "../../utils/stock";

const statusLabels = {
  all: "All stock",
  in: "In Stock",
  low: "Low Stock",
  out: "Out of Stock",
};

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [adjustingId, setAdjustingId] = useState(null);
  const [adjustmentDialog, setAdjustmentDialog] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ quantity: 0, lowStockThreshold: 5, reason: "" });
  const [saving, setSaving] = useState(false);

  const loadInventory = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await inventoryService.getInventory();
      setProducts(data.products);
      const movementData = await inventoryService.getStockMovements({ limit: 20 });
      setMovements(movementData.movements);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load inventory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const summary = useMemo(() => {
    return {
      totalProducts: products.length,
      totalStockUnits: products.reduce((sum, product) => sum + product.quantity, 0),
      lowStockCount: products.filter(
        (product) => product.quantity > 0 && product.quantity <= product.lowStockThreshold
      ).length,
      outOfStockCount: products.filter((product) => product.quantity === 0).length,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term);
      const status = getStockStatus(product.quantity, product.lowStockThreshold);
      const matchesStatus =
        statusFilter === "all" || status === statusLabels[statusFilter];
      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  const applyProductUpdate = (updatedProduct) => {
    setProducts((current) =>
      current.map((product) =>
        product._id === updatedProduct._id ? updatedProduct : product
      )
    );
  };

  const adjustStock = (product, adjustment) => {
    if (product.quantity + adjustment < 0) return;
    setAdjustmentDialog({ product, adjustment, reason: "" });
  };

  const submitAdjustment = async () => {
    const reason = adjustmentDialog.reason.trim();
    if (!reason) {
      toast.error("Add a reason for the stock change");
      return;
    }

    const { product, adjustment } = adjustmentDialog;
    setAdjustingId(product._id);
    try {
      const data = await inventoryService.updateInventory(product._id, {
        adjustment,
        reason,
      });
      applyProductUpdate(data.product);
      toast.success(`${product.name} now has ${data.product.quantity} units`);
      setAdjustmentDialog(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdjustingId(null);
    }
  };

  const openEdit = (product) => {
    setEditing(product);
    setEditForm({
      quantity: product.quantity,
      lowStockThreshold: product.lowStockThreshold,
      reason: "",
    });
  };

  const saveInventory = async () => {
    if (
      !Number.isInteger(Number(editForm.quantity)) ||
      Number(editForm.quantity) < 0 ||
      !Number.isInteger(Number(editForm.lowStockThreshold)) ||
      Number(editForm.lowStockThreshold) < 0
    ) {
      toast.error("Quantity and threshold must be whole numbers of 0 or more");
      return;
    }
    if (Number(editForm.quantity) !== editing.quantity && !editForm.reason.trim()) {
      toast.error("Add a reason for changing the stock quantity");
      return;
    }

    setSaving(true);
    try {
      const data = await inventoryService.updateInventory(editing._id, {
        quantity: Number(editForm.quantity),
        lowStockThreshold: Number(editForm.lowStockThreshold),
        reason: editForm.reason,
      });
      applyProductUpdate(data.product);
      toast.success("Inventory updated");
      setEditing(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadInventory} />;
  }

  return (
    <div>
      <PageHeader
        title="Inventory management"
        description="Adjust stock levels, set low-stock thresholds and spot problems early."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Products tracked"
          value={summary.totalProducts}
          icon={Package}
          tone="indigo"
        />
        <StatCard
          label="Total stock units"
          value={summary.totalStockUnits}
          icon={Boxes}
          tone="violet"
        />
        <StatCard
          label="Low stock"
          value={summary.lowStockCount}
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Out of stock"
          value={summary.outOfStockCount}
          icon={PackageX}
          tone="red"
        />
      </div>

      {summary.lowStockCount + summary.outOfStockCount > 0 && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <span className="font-semibold">
              {summary.lowStockCount + summary.outOfStockCount} product(s)
            </span>{" "}
            need attention: {summary.lowStockCount} low on stock and{" "}
            {summary.outOfStockCount} out of stock. Adjust quantities or update the
            threshold as needed.
          </p>
        </div>
      )}

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search inventory by name or SKU..."
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="input"
            aria-label="Filter by stock status"
          >
            <option value="all">All stock</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Showing {filteredProducts.length} of {products.length} products
        </p>
      </Card>

      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products match this filter"
          description="Try another search term or stock filter."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Product</th>
                  <th className="table-th">Stock on hand</th>
                  <th className="table-th">Threshold</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr
                    key={product._id}
                    className={`transition hover:bg-slate-50 ${
                      product.quantity === 0
                        ? "bg-red-50/30"
                        : product.quantity <= product.lowStockThreshold
                          ? "bg-amber-50/30"
                          : ""
                    }`}
                  >
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-56 truncate font-medium text-slate-900">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">{product.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustStock(product, -1)}
                          disabled={product.quantity === 0 || adjustingId === product._id}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Decrease ${product.name} stock`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-12 text-center text-sm font-semibold text-slate-900">
                          {adjustingId === product._id ? (
                            <Loader2 className="mx-auto h-4 w-4 animate-spin text-indigo-600" />
                          ) : (
                            product.quantity
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustStock(product, 1)}
                          disabled={adjustingId === product._id}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Increase ${product.name} stock`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="table-td text-slate-500">
                      Warn at {product.lowStockThreshold}
                    </td>
                    <td className="table-td">
                      <StockBadge status={product.stockStatus} />
                    </td>
                    <td className="table-td text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(product)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {filteredProducts.map((product) => (
              <div key={product._id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">{product.sku}</p>
                  </div>
                  <StockBadge status={product.stockStatus} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStock(product, -1)}
                      disabled={product.quantity === 0 || adjustingId === product._id}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 disabled:opacity-40"
                      aria-label="Decrease stock"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold text-slate-900">
                      {product.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustStock(product, 1)}
                      disabled={adjustingId === product._id}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 disabled:opacity-40"
                      aria-label="Increase stock"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <span className="ml-1 text-xs text-slate-500">
                      threshold {product.lowStockThreshold}
                    </span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openEdit(product)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 sm:grid-cols-3">
        <p>
          <span className="font-semibold text-emerald-700">In Stock:</span> quantity is
          above the low-stock threshold.
        </p>
        <p>
          <span className="font-semibold text-amber-700">Low Stock:</span> quantity is
          above 0 but at or below the threshold.
        </p>
        <p>
          <span className="font-semibold text-red-700">Out of Stock:</span> quantity is
          exactly 0.
        </p>
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-slate-900">Recent stock movements</h2>
          <p className="mt-1 text-xs text-slate-500">Quantity changes with the reason, time, and person responsible.</p>
        </div>
        {movements.length === 0 ? <p className="p-5 text-sm text-slate-500">No stock movements recorded yet.</p> : <div className="overflow-x-auto">
          <table className="w-full text-left"><thead className="bg-slate-50"><tr><th className="table-th">Product</th><th className="table-th">Change</th><th className="table-th">Reason</th><th className="table-th">Changed by</th><th className="table-th">When</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{movements.map((movement) => <tr key={movement._id}>
              <td className="table-td"><p className="font-medium text-slate-900">{movement.productName}</p><p className="text-xs text-slate-500">{movement.sku}</p></td>
              <td className="table-td"><span className={movement.quantityChange > 0 ? "font-semibold text-emerald-700" : "font-semibold text-rose-700"}>{movement.quantityChange > 0 ? "+" : ""}{movement.quantityChange}</span><span className="ml-2 text-xs text-slate-500">{movement.quantityBefore} → {movement.quantityAfter}</span></td>
              <td className="table-td text-slate-600">{movement.reason}</td><td className="table-td text-slate-600">{movement.performedByName}</td><td className="table-td text-xs text-slate-500">{new Date(movement.createdAt).toLocaleString()}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </Card>

      <Modal
        open={Boolean(adjustmentDialog)}
        onClose={() => setAdjustmentDialog(null)}
        size="sm"
        title={
          adjustmentDialog
            ? `${adjustmentDialog.adjustment > 0 ? "Add" : "Remove"} stock`
            : ""
        }
        description={adjustmentDialog ? adjustmentDialog.product.name : ""}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setAdjustmentDialog(null)}
              disabled={adjustingId === adjustmentDialog?.product._id}
            >
              Cancel
            </Button>
            <Button
              onClick={submitAdjustment}
              loading={adjustingId === adjustmentDialog?.product._id}
            >
              Save change
            </Button>
          </>
        }
      >
        <Input
          autoFocus
          label="Reason for stock change"
          value={adjustmentDialog?.reason || ""}
          onChange={(event) =>
            setAdjustmentDialog((dialog) => ({
              ...dialog,
              reason: event.target.value,
            }))
          }
          placeholder={
            adjustmentDialog?.adjustment > 0
              ? "e.g. New shipment received"
              : "e.g. Damaged unit removed"
          }
          hint="Required for the stock history."
        />
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit inventory"
        description={editing ? editing.name : ""}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={saveInventory} loading={saving}>
              Save changes
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Quantity in stock"
            type="number"
            min="0"
            step="1"
            value={editForm.quantity}
            onChange={(event) =>
              setEditForm((form) => ({ ...form, quantity: event.target.value }))
            }
            hint="This replaces the current quantity. A reason is required if it changes."
          />
          <Input
            label="Low-stock threshold"
            type="number"
            min="0"
            step="1"
            value={editForm.lowStockThreshold}
            onChange={(event) =>
              setEditForm((form) => ({
                ...form,
                lowStockThreshold: event.target.value,
              }))
            }
            hint="Show a warning at or below this number."
          />
        </div>
        <div className="mt-4">
          <Input label="Reason for stock change" value={editForm.reason} onChange={(event) => setEditForm((form) => ({ ...form, reason: event.target.value }))} placeholder="e.g. Physical stock count correction" />
        </div>
      </Modal>
    </div>
  );
}
