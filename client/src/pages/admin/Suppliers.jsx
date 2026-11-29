import { useEffect, useState } from "react";
import { Plus, Truck } from "lucide-react";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PageHeader from "../../components/ui/PageHeader";
import Select from "../../components/ui/Select";
import { getErrorMessage } from "../../services/api";
import { getProducts } from "../../services/productService";
import * as supply from "../../services/supplyService";

const field = "input";
const initialSupplier = { name: "", email: "", phone: "", address: "" };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [supplierForm, setSupplierForm] = useState(initialSupplier);
  const [po, setPo] = useState({ supplier: "", product: "", quantity: 1, unitCost: 0, notes: "" });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [s, o, p] = await Promise.all([supply.getSuppliers(), supply.getPurchaseOrders(), getProducts({ limit: 100 })]);
      setSuppliers(s.suppliers);
      setOrders(o.purchaseOrders);
      setProducts(p.products);
      setPo((current) => ({ ...current, supplier: current.supplier || s.suppliers.find((x) => x.active)?._id || "", product: current.product || p.products[0]?._id || "" }));
    } catch (error) { toast.error(getErrorMessage(error)); }
  };
  useEffect(() => { load(); }, []);

  const saveSupplier = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await supply.createSupplier(supplierForm); setSupplierForm(initialSupplier); toast.success("Supplier added"); await load(); }
    catch (error) { toast.error(getErrorMessage(error)); } finally { setBusy(false); }
  };

  const saveOrder = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      await supply.createPurchaseOrder({ supplier: po.supplier, items: [{ product: po.product, quantity: Number(po.quantity), unitCost: Number(po.unitCost) }], notes: po.notes });
      toast.success("Purchase order created"); setPo((v) => ({ ...v, quantity: 1, unitCost: 0, notes: "" })); await load();
    } catch (error) { toast.error(getErrorMessage(error)); } finally { setBusy(false); }
  };

  const receiveOrder = async (order) => {
    const items = [];
    for (const item of order.items) {
      const remaining = item.quantity - item.receivedQuantity;
      if (!remaining) continue;
      const answer = window.prompt(`Received quantity for ${item.productName} (remaining ${remaining})`, String(remaining));
      if (answer === null) return;
      const quantity = Number(answer);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > remaining) { toast.error(`Enter a whole number from 0 to ${remaining}`); return; }
      items.push({ itemId: item._id, quantity });
    }
    if (!items.some((item) => item.quantity > 0)) return;
    try { await supply.receivePurchaseOrder(order._id, items); toast.success("Received stock and updated inventory"); await load(); }
    catch (error) { toast.error(getErrorMessage(error)); }
  };

  const cancelOrder = async (order) => {
    if (!window.confirm(`Cancel ${order.number}?`)) return;
    try { await supply.cancelPurchaseOrder(order._id); toast.success("Purchase order cancelled"); await load(); }
    catch (error) { toast.error(getErrorMessage(error)); }
  };

  return <div>
    <PageHeader title="Suppliers & purchase orders" description="Maintain supplier contacts, order restocks, and receive quantities into inventory." />
    <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
      <div className="space-y-5">
        <Card className="p-5"><h2 className="mb-4 font-bold text-slate-900">Add supplier</h2>
          <form onSubmit={saveSupplier} className="space-y-3">
            <Input label="Supplier name" required value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} />
            <Input label="Email" type="email" value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} />
            <Input label="Phone" value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} />
            <Input label="Address" value={supplierForm.address} onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })} />
            <Button type="submit" loading={busy}><Plus className="h-4 w-4" />Add supplier</Button>
          </form>
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
            {suppliers.map((s) => <div key={s._id} className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-sm font-semibold">{s.name}</p><p className="text-xs text-slate-500">{s.email || s.phone || "No contact details"}</p></div>)}
            {!suppliers.length && <p className="text-sm text-slate-500">No suppliers yet.</p>}
          </div>
        </Card>
        <Card className="p-5"><h2 className="mb-4 font-bold text-slate-900">New purchase order</h2>
          <form onSubmit={saveOrder} className="space-y-3">
            <Select label="Supplier" value={po.supplier} onChange={(e) => setPo({ ...po, supplier: e.target.value })} required><option value="">Choose supplier</option>{suppliers.filter((s) => s.active).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</Select>
            <Select label="Product" value={po.product} onChange={(e) => setPo({ ...po, product: e.target.value })} required><option value="">Choose product</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}</Select>
            <Input label="Quantity" type="number" min="1" step="1" required value={po.quantity} onChange={(e) => setPo({ ...po, quantity: e.target.value })} />
            <Input label="Unit cost" type="number" min="0" step="0.01" value={po.unitCost} onChange={(e) => setPo({ ...po, unitCost: e.target.value })} />
            <label className="block"><span className="label">Notes</span><textarea className={field} rows="2" value={po.notes} onChange={(e) => setPo({ ...po, notes: e.target.value })} /></label>
            <Button type="submit" loading={busy} disabled={!suppliers.some((s) => s.active) || !products.length}><Plus className="h-4 w-4" />Create order</Button>
          </form>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Purchase orders</h2><p className="mt-1 text-xs text-slate-500">Receiving a delivery increases stock and adds a movement record.</p></div>
        {!orders.length ? <div className="p-8 text-center text-sm text-slate-500"><Truck className="mx-auto mb-2 h-6 w-6" />No purchase orders yet.</div> : <div className="divide-y divide-slate-100">{orders.map((order) => <div key={order._id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold text-slate-900">{order.number} <span className="ml-2 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{order.status}</span></p><p className="mt-1 text-sm text-slate-500">{order.supplier?.name || "Supplier"} · Created by {order.createdBy?.name || "Staff"} · {new Date(order.createdAt).toLocaleDateString()}</p></div>{!["Received", "Cancelled"].includes(order.status) && <div className="flex gap-2"><Button size="sm" onClick={() => receiveOrder(order)}>Receive stock</Button>{order.status === "Ordered" && <Button size="sm" variant="outline" onClick={() => cancelOrder(order)}>Cancel</Button>}</div>}</div>
          <div className="mt-3 space-y-1">{order.items.map((item) => <p key={item._id} className="text-sm text-slate-700">{item.productName} ({item.sku}) · {item.receivedQuantity}/{item.quantity} received</p>)}</div>
          {order.notes && <p className="mt-2 text-xs text-slate-500">{order.notes}</p>}
        </div>)}</div>}
      </Card>
    </div>
  </div>;
}
