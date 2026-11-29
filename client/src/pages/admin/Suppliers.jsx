import { useEffect, useMemo, useState } from "react";
import { Building2, Check, ChevronDown, ClipboardList, PackageCheck, Pencil, Plus, RefreshCw, Search, Truck, X } from "lucide-react";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import Select from "../../components/ui/Select";
import { getErrorMessage } from "../../services/api";
import { getProducts } from "../../services/productService";
import * as supply from "../../services/supplyService";
import { formatCurrency, formatDate } from "../../utils/format";

const blankSupplier = { name: "", email: "", phone: "", address: "" };
const blankLine = () => ({ product: "", quantity: "1", unitCost: "0" });
const poStatuses = ["All", "Ordered", "Partially Received", "Received", "Cancelled"];
const statusTone = {
  Ordered: "bg-blue-50 text-blue-700 ring-blue-200",
  "Partially Received": "bg-amber-50 text-amber-700 ring-amber-200",
  Received: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
};

function Status({ value }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusTone[value] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>{value}</span>;
}

function Modal({ title, subtitle, onClose, children, footer }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10">
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4"><div><h2 className="text-lg font-bold text-slate-900">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div><button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button></header>
      <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">{children}</div>
      {footer && <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">{footer}</footer>}
    </section>
  </div>;
}

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [supplierForm, setSupplierForm] = useState(blankSupplier);
  const [supplierDraft, setSupplierDraft] = useState(blankSupplier);
  const [lines, setLines] = useState([blankLine()]);
  const [notes, setNotes] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [poFilter, setPoFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [supplierSearch, setSupplierSearch] = useState("");
  const [supplierExpanded, setSupplierExpanded] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [supplierData, orderData, productData] = await Promise.all([
        supply.getSuppliers(), supply.getPurchaseOrders(), getProducts({ limit: 100, sort: "name-asc" }),
      ]);
      setSuppliers(supplierData.suppliers || []);
      setOrders(orderData.purchaseOrders || []);
      setProducts(productData.products || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const saveSupplier = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await supply.createSupplier(supplierForm);
      setSupplierForm(blankSupplier);
      toast.success("Supplier added");
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const toggleSupplier = async (supplier) => {
    setBusyId(supplier._id);
    try {
      await supply.updateSupplier(supplier._id, { active: !supplier.active });
      toast.success(supplier.active ? "Supplier deactivated" : "Supplier activated");
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusyId(""); }
  };

  const saveSupplierEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await supply.updateSupplier(dialog.supplier._id, supplierDraft);
      toast.success("Supplier details updated");
      setDialog(null);
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const saveOrder = async (event) => {
    event.preventDefault();
    const validLines = lines.filter((line) => line.product);
    if (!validLines.length) { toast.error("Add at least one product"); return; }
    if (new Set(validLines.map((line) => line.product)).size !== validLines.length) { toast.error("Each product can only appear once on a purchase order"); return; }
    setBusy(true);
    try {
      await supply.createPurchaseOrder({
        supplier: event.currentTarget.elements.supplier.value,
        items: validLines.map((line) => ({ product: line.product, quantity: Number(line.quantity), unitCost: Number(line.unitCost) })),
        notes: notes.trim(),
        expectedAt: expectedAt || null,
      });
      toast.success("Purchase order created");
      setLines([blankLine()]); setNotes(""); setExpectedAt("");
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const openReceive = (order) => {
    setReceiveQuantities(Object.fromEntries(order.items.map((item) => [item._id, String(item.quantity - item.receivedQuantity)])));
    setDialog({ type: "receive", order });
  };

  const receiveOrder = async (event) => {
    event.preventDefault();
    const order = dialog.order;
    const receivedItems = order.items.map((item) => ({ itemId: item._id, quantity: Number(receiveQuantities[item._id] || 0) }));
    if (!receivedItems.some((item) => item.quantity > 0)) { toast.error("Enter at least one received quantity"); return; }
    setBusyId(order._id);
    try {
      await supply.receivePurchaseOrder(order._id, receivedItems);
      toast.success("Receipt saved and stock updated");
      setDialog(null);
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusyId(""); }
  };

  const cancelOrder = async (order) => {
    setBusyId(order._id);
    try {
      await supply.cancelPurchaseOrder(order._id);
      toast.success("Purchase order cancelled");
      setDialog(null);
      await load();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusyId(""); }
  };

  const filteredSuppliers = suppliers.filter((supplier) => `${supplier.name} ${supplier.email} ${supplier.phone}`.toLowerCase().includes(supplierSearch.toLowerCase()));
  const filteredOrders = useMemo(() => orders.filter((order) => {
    const matchesStatus = poFilter === "All" || order.status === poFilter;
    const value = search.trim().toLowerCase();
    const matchesSearch = !value || [order.number, order.supplier?.name, ...order.items.map((item) => item.productName), ...order.items.map((item) => item.sku)].some((text) => String(text || "").toLowerCase().includes(value));
    return matchesStatus && matchesSearch;
  }), [orders, poFilter, search]);

  const stats = {
    suppliers: suppliers.filter((supplier) => supplier.active).length,
    open: orders.filter((order) => ["Ordered", "Partially Received"].includes(order.status)).length,
    partial: orders.filter((order) => order.status === "Partially Received").length,
    orderedValue: orders.filter((order) => !["Received", "Cancelled"].includes(order.status)).reduce((total, order) => total + order.items.reduce((sum, item) => sum + (item.quantity - item.receivedQuantity) * item.unitCost, 0), 0),
  };

  if (loading && !orders.length && !suppliers.length) return <div className="card p-10 text-center text-sm text-slate-500">Loading supplier and purchase data…</div>;

  return <div>
    <PageHeader title="Suppliers & purchase orders" description="Manage supplier contacts, place restock orders, and receive deliveries into inventory." actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>} />
    {error && <div className="mb-4"><ErrorState message={error} onRetry={load} /></div>}

    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Active suppliers", value: stats.suppliers, icon: Building2, color: "bg-indigo-50 text-indigo-600" },
        { label: "Open purchase orders", value: stats.open, icon: ClipboardList, color: "bg-blue-50 text-blue-600" },
        { label: "Partially received", value: stats.partial, icon: PackageCheck, color: "bg-amber-50 text-amber-600" },
        { label: "Open order value", value: formatCurrency(stats.orderedValue), icon: Truck, color: "bg-emerald-50 text-emerald-600" },
      ].map(({ label, value, icon: Icon, color }) => <Card key={label} className="flex items-center gap-3 p-4"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></span><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-0.5 text-lg font-bold text-slate-900">{value}</p></div></Card>)}
    </div>

    <div className="grid items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
      <div className="space-y-5">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">Suppliers</h2><p className="mt-0.5 text-xs text-slate-500">{stats.suppliers} active</p></div><button type="button" onClick={() => setSupplierExpanded((open) => !open)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Toggle suppliers"><ChevronDown className={`h-4 w-4 transition ${supplierExpanded ? "rotate-180" : ""}`} /></button></div>
          {supplierExpanded && <div className="p-5">
            <form onSubmit={saveSupplier} className="space-y-3">
              <Input label="Supplier name" required maxLength={120} value={supplierForm.name} onChange={(event) => setSupplierForm({ ...supplierForm, name: event.target.value })} />
              <Input label="Email" type="email" maxLength={254} value={supplierForm.email} onChange={(event) => setSupplierForm({ ...supplierForm, email: event.target.value })} />
              <Input label="Phone" type="tel" maxLength={30} value={supplierForm.phone} onChange={(event) => setSupplierForm({ ...supplierForm, phone: event.target.value })} />
              <Input label="Address" maxLength={300} value={supplierForm.address} onChange={(event) => setSupplierForm({ ...supplierForm, address: event.target.value })} />
              <Button type="submit" loading={busy}><Plus className="h-4 w-4" />Add supplier</Button>
            </form>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" value={supplierSearch} onChange={(event) => setSupplierSearch(event.target.value)} placeholder="Find a supplier" aria-label="Search suppliers" /></div>
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                {filteredSuppliers.map((supplier) => <div key={supplier._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{supplier.name}</p><p className="truncate text-xs text-slate-500">{supplier.email || supplier.phone || "No contact details"}</p>{supplier.address && <p className="mt-0.5 truncate text-[11px] text-slate-400">{supplier.address}</p>}</div>
                  <div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => { setSupplierDraft({ name: supplier.name, email: supplier.email || "", phone: supplier.phone || "", address: supplier.address || "", notes: supplier.notes || "" }); setDialog({ type: "editSupplier", supplier }); }} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700" aria-label={`Edit ${supplier.name}`}><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => toggleSupplier(supplier)} disabled={busyId === supplier._id} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${supplier.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>{busyId === supplier._id ? "Saving…" : supplier.active ? "Active · disable" : "Inactive · enable"}</button></div>
                </div>)}
                {!filteredSuppliers.length && <p className="py-4 text-center text-xs text-slate-500">No suppliers match this search.</p>}
              </div>
            </div>
          </div>}
        </Card>

        <Card className="p-5">
          <div className="mb-4"><h2 className="font-bold text-slate-900">New purchase order</h2><p className="mt-1 text-xs text-slate-500">Add products, then record partial or full deliveries as they arrive.</p></div>
          <form onSubmit={saveOrder} className="space-y-3">
            <Select label="Supplier" name="supplier" defaultValue="" required><option value="">Choose supplier</option>{suppliers.filter((supplier) => supplier.active).map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}</Select>
            {lines.map((line, index) => <div key={index} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold text-slate-600">Product {index + 1}</p>{lines.length > 1 && <button type="button" onClick={() => setLines((current) => current.filter((_, i) => i !== index))} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove product ${index + 1}`}><X className="h-4 w-4" /></button>}</div>
              <Select label="Product" value={line.product} onChange={(event) => setLines((current) => current.map((entry, i) => i === index ? { ...entry, product: event.target.value } : entry))} required><option value="">Choose product</option>{products.map((product) => <option key={product._id} value={product._id}>{product.name} ({product.sku}) · stock {product.quantity}</option>)}</Select>
              <div className="mt-3 grid grid-cols-2 gap-3"><Input label="Quantity" type="number" min="1" step="1" required value={line.quantity} onChange={(event) => setLines((current) => current.map((entry, i) => i === index ? { ...entry, quantity: event.target.value } : entry))} /><Input label="Unit cost" type="number" min="0" step="0.01" required value={line.unitCost} onChange={(event) => setLines((current) => current.map((entry, i) => i === index ? { ...entry, unitCost: event.target.value } : entry))} /></div>
            </div>)}
            <Button type="button" variant="outline" className="w-full" onClick={() => setLines((current) => [...current, blankLine()])}><Plus className="h-4 w-4" />Add another product</Button>
            <Input label="Expected delivery (optional)" type="date" value={expectedAt} onChange={(event) => setExpectedAt(event.target.value)} />
            <label className="block"><span className="label">Notes (optional)</span><textarea className="input min-h-20 resize-y" maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Delivery instructions or supplier reference" /></label>
            <Button type="submit" loading={busy} disabled={!suppliers.some((supplier) => supplier.active) || !products.length}><Plus className="h-4 w-4" />Create purchase order</Button>
            {!suppliers.some((supplier) => supplier.active) && <p className="text-xs text-amber-700">Add or activate a supplier before creating an order.</p>}
            {!!suppliers.length && !products.length && <p className="text-xs text-amber-700">Add products to inventory before creating a purchase order.</p>}
          </form>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Purchase orders</h2><p className="mt-1 text-xs text-slate-500">Received quantities update stock and create stock movement history.</p></div>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order, supplier, SKU" aria-label="Search purchase orders" /></div>
          <div className="flex gap-1 overflow-x-auto">{poStatuses.map((status) => <button key={status} type="button" onClick={() => setPoFilter(status)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${poFilter === status ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{status}</button>)}</div>
        </div>
        {filteredOrders.length === 0 ? <EmptyState icon={Truck} title={orders.length ? "No matching purchase orders" : "No purchase orders yet"} description={orders.length ? "Try another search or status." : "Create a purchase order to plan a restock."} className="m-4" /> : <div className="divide-y divide-slate-100">
          {filteredOrders.map((order) => {
            const total = order.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
            const received = order.items.reduce((sum, item) => sum + item.receivedQuantity, 0);
            const ordered = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const progress = ordered ? Math.round(received / ordered * 100) : 0;
            return <article key={order._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{order.number}</h3><Status value={order.status} /></div><p className="mt-1 text-xs text-slate-500">{order.supplier?.name || "Supplier"} · Created by {order.createdBy?.name || "Staff"} · {formatDate(order.createdAt)}</p>{order.expectedAt && <p className="mt-1 text-xs text-slate-500">Expected {formatDate(order.expectedAt)}</p>}</div>
                <div className="flex gap-2">{!["Received", "Cancelled"].includes(order.status) && <Button size="sm" onClick={() => openReceive(order)}><PackageCheck className="h-4 w-4" />Receive stock</Button>}{order.status === "Ordered" && received === 0 && <Button size="sm" variant="outline" onClick={() => setDialog({ type: "cancel", order })}>Cancel</Button>}</div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs"><span className="font-medium text-slate-600">Delivery progress</span><span className="font-semibold text-slate-700">{received} / {ordered} units · {progress}%</span></div><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} /></div>
              <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100">{order.items.map((item) => <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"><div><p className="text-sm font-medium text-slate-800">{item.productName}</p><p className="text-xs text-slate-500">SKU {item.sku} · {item.receivedQuantity} of {item.quantity} received</p></div><p className="text-xs font-medium text-slate-600">{formatCurrency(item.unitCost)} / unit</p></div>)}</div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-700">Order value <span className="text-slate-900">{formatCurrency(total)}</span></p>{order.notes && <p className="text-xs text-slate-500">{order.notes}</p>}</div>
            </article>;
          })}
        </div>}
      </Card>
    </div>

    {dialog?.type === "receive" && <form onSubmit={receiveOrder}><Modal title="Receive delivery" subtitle={`${dialog.order.number} · ${dialog.order.supplier?.name || "Supplier"}`} onClose={() => setDialog(null)} footer={<><Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" loading={busyId === dialog.order._id}>Save receipt</Button></>}>
      <p className="text-sm text-slate-600">Enter the quantities received in this delivery. Partial deliveries are supported; quantities left at zero remain outstanding.</p>
      {dialog.order.items.map((item) => { const remaining = item.quantity - item.receivedQuantity; return <div key={item._id} className="rounded-xl border border-slate-200 p-4"><div className="flex justify-between gap-3"><div><p className="text-sm font-semibold text-slate-900">{item.productName}</p><p className="text-xs text-slate-500">SKU {item.sku} · {item.receivedQuantity} received, {remaining} remaining</p></div><div className="w-32"><Input label="Received now" type="number" min="0" max={remaining} step="1" required value={receiveQuantities[item._id] ?? "0"} onChange={(event) => setReceiveQuantities((current) => ({ ...current, [item._id]: event.target.value }))} /></div></div></div>; })}
    </Modal></form>}

    {dialog?.type === "cancel" && <Modal title="Cancel purchase order?" subtitle={`${dialog.order.number} · ${dialog.order.supplier?.name || "Supplier"}`} onClose={() => setDialog(null)} footer={<><Button variant="outline" onClick={() => setDialog(null)}>Keep order</Button><Button variant="danger" loading={busyId === dialog.order._id} onClick={() => cancelOrder(dialog.order)}>Cancel purchase order</Button></>}><p className="text-sm leading-6 text-slate-600">This order has no received quantities. Cancelling it will prevent further stock receipts.</p></Modal>}

    {dialog?.type === "editSupplier" && <form onSubmit={saveSupplierEdit}><Modal title="Edit supplier" subtitle={dialog.supplier.name} onClose={() => setDialog(null)} footer={<><Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" loading={busy}><Check className="h-4 w-4" />Save changes</Button></>}>
      <Input label="Supplier name" required maxLength={120} value={supplierDraft.name} onChange={(event) => setSupplierDraft({ ...supplierDraft, name: event.target.value })} />
      <Input label="Email" type="email" maxLength={254} value={supplierDraft.email} onChange={(event) => setSupplierDraft({ ...supplierDraft, email: event.target.value })} />
      <Input label="Phone" type="tel" maxLength={30} value={supplierDraft.phone} onChange={(event) => setSupplierDraft({ ...supplierDraft, phone: event.target.value })} />
      <Input label="Address" maxLength={300} value={supplierDraft.address} onChange={(event) => setSupplierDraft({ ...supplierDraft, address: event.target.value })} />
      <label className="block"><span className="label">Notes</span><textarea className="input min-h-20 resize-y" maxLength={500} value={supplierDraft.notes} onChange={(event) => setSupplierDraft({ ...supplierDraft, notes: event.target.value })} /></label>
    </Modal></form>}
  </div>;
}
