import { useEffect, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, History, RefreshCw, Search } from "lucide-react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import PageHeader from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import { getErrorMessage } from "../../services/api";
import { getProducts } from "../../services/productService";
import inventoryService from "../../services/inventoryService";
import { formatDate } from "../../utils/format";

const types = ["All", "Initial stock", "Adjustment", "Purchase receipt", "Sale reservation", "Order cancellation", "Customer return", "Exchange reservation"];
const formatTime = (value) => new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function StockMovements() {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("All");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestVersion = useRef(0);

  const loadProducts = async () => {
    try {
      const data = await getProducts({ limit: 100, sort: "name-asc" });
      setProducts(data.products || []);
    } catch {
      // The movement log remains usable when product options fail to load.
    }
  };

  const loadMovements = async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    try {
      const data = await inventoryService.getStockMovements({
        page,
        limit: 25,
        productId: productId || undefined,
        type: type === "All" ? undefined : type,
        search: debouncedSearch || undefined,
      });
      if (version !== requestVersion.current) return;
      setMovements(data.movements || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (version === requestVersion.current) setError(getErrorMessage(err));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => { loadMovements(); }, [page, productId, type, debouncedSearch]);

  return <div className="min-w-0">
    <PageHeader title="Stock movements" description="Review every recorded stock change, including purchases, sales, returns, and manual adjustments." actions={<Button variant="outline" onClick={loadMovements} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>} />

    <Card className="mb-5 p-4">
      <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-[minmax(220px,1fr)_220px_220px]">
        <label className="relative block"><span className="sr-only">Search movements</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search product, SKU, reason, or staff" /></label>
        <label className="block"><span className="sr-only">Filter by product</span><select className="input" value={productId} onChange={(event) => { setProductId(event.target.value); setPage(1); }}><option value="">All products</option>{products.map((product) => <option key={product._id} value={product._id}>{product.name} ({product.sku})</option>)}</select></label>
        <label className="block"><span className="sr-only">Filter by movement type</span><select className="input" value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}>{types.map((value) => <option key={value} value={value}>{value === "All" ? "All movement types" : value}</option>)}</select></label>
      </div>
    </Card>

    {error ? <ErrorState message={error} onRetry={loadMovements} /> : <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">Movement history</h2><p className="mt-1 text-xs text-slate-500">{pagination.total} record(s), newest first</p></div><span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">Page {pagination.page} of {pagination.totalPages}</span></div>
      {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading movements…</div> : movements.length === 0 ? <EmptyState icon={History} title="No stock movements found" description="Try changing the search or filters." className="m-4" /> : <><div className="hidden min-w-0 overflow-x-auto md:block"><table className="w-full min-w-[1100px] table-fixed text-left"><thead className="bg-slate-50"><tr><th className="table-th w-[17%]">Product</th><th className="table-th w-[21%]">Movement</th><th className="table-th w-[13%]">Stock balance</th><th className="table-th w-[25%]">Reason</th><th className="table-th w-[12%]">Changed by</th><th className="table-th w-[12%]">Date</th></tr></thead><tbody className="divide-y divide-slate-100">
        {movements.map((movement) => <tr key={movement._id}>
          <td className="table-td"><p className="font-semibold text-slate-900">{movement.productName}</p><p className="text-xs text-slate-500">{movement.sku}</p></td>
          <td className="table-td"><span className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${movement.quantityChange > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{movement.quantityChange > 0 ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> : <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" />}{movement.quantityChange > 0 ? "+" : ""}{movement.quantityChange} · {movement.type}</span></td>
          <td className="table-td whitespace-nowrap text-sm text-slate-700">{movement.quantityBefore} → {movement.quantityAfter}</td>
          <td className="px-4 py-3 text-sm text-slate-600 [overflow-wrap:anywhere] [white-space:normal]">{movement.reason}</td>
          <td className="px-4 py-3 text-sm text-slate-600 [overflow-wrap:anywhere] [white-space:normal]">{movement.performedByName || "System"}</td>
          <td className="table-td whitespace-nowrap"><p className="text-xs font-semibold text-slate-700">{formatDate(movement.createdAt)}</p><p className="mt-0.5 text-[11px] text-slate-400">{formatTime(movement.createdAt)}</p></td>
        </tr>)}
      </tbody></table></div><div className="divide-y divide-slate-100 md:hidden">{movements.map((movement) => <article key={movement._id} className="space-y-3 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="break-words text-sm font-bold text-slate-900">{movement.productName}</p><p className="text-xs text-slate-500">{movement.sku}</p></div><span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${movement.quantityChange > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{movement.quantityChange > 0 ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0" /> : <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" />}{movement.quantityChange > 0 ? "+" : ""}{movement.quantityChange} · {movement.type}</span></div><div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Stock balance</p><p className="mt-1 text-sm font-semibold text-slate-700">{movement.quantityBefore} → {movement.quantityAfter}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Changed by</p><p className="mt-1 break-words text-sm text-slate-700">{movement.performedByName || "System"}</p></div></div><div><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Reason</p><p className="mt-1 break-words text-sm text-slate-600">{movement.reason}</p></div><div><p className="text-xs font-semibold text-slate-600">{formatDate(movement.createdAt)}</p><p className="mt-0.5 text-xs text-slate-400">{formatTime(movement.createdAt)}</p></div></article>)}</div></>}
      {!loading && movements.length > 0 && <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />}
    </Card>}
  </div>;
}
