import { useEffect, useState } from "react";
import {
  Eye,
  Package,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Modal from "../../components/ui/Modal";
import PageHeader from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import ProductImage from "../../components/ui/ProductImage";
import SearchInput from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import StockBadge from "../../components/ui/StockBadge";
import useAuth from "../../hooks/useAuth";
import useDebounce from "../../hooks/useDebounce";
import { getErrorMessage } from "../../services/api";
import productService from "../../services/productService";
import { CATEGORIES, SORT_OPTIONS, STOCK_FILTERS } from "../../utils/constants";
import { formatCurrency, formatDate } from "../../utils/format";

export default function AdminProducts() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(search, 350);

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await productService.getProducts({
        search: debouncedSearch || undefined,
        category: category === "All" ? undefined : category,
        stock: stock === "all" ? undefined : stock,
        sort,
        page,
        limit: 8,
      });
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, category, stock, sort, page]);

  const hasFilters =
    search || category !== "All" || stock !== "all" || sort !== "newest";

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setStock("all");
    setSort("newest");
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await productService.deleteProduct(deleting._id);
      toast.success("Product deleted");
      setDeleting(null);
      if (products.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        loadProducts();
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Product management"
        description="Create, edit and review the products in your catalog."
        actions={
          <Link to="/admin/products/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add product
            </Button>
          </Link>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_170px_170px_180px]">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by name or SKU..."
          />
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className="input"
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            value={stock}
            onChange={(event) => {
              setStock(event.target.value);
              setPage(1);
            }}
            className="input"
            aria-label="Filter by stock"
          >
            {STOCK_FILTERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="input"
            aria-label="Sort products"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {loading ? "Loading products..." : `${pagination.total} product(s)`}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-indigo-600 hover:text-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : loading ? (
        <Card>
          <TableSkeleton rows={6} columns={6} />
        </Card>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description={
            hasFilters
              ? "Try changing the filters or search term."
              : "Add your first product to start building the catalog."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Link to="/admin/products/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add product
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <Card>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Product</th>
                  <th className="table-th">SKU</th>
                  <th className="table-th">Category</th>
                  <th className="table-th">Price</th>
                  <th className="table-th">Quantity</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product._id} className="transition hover:bg-slate-50">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full"
                          />
                        </div>
                        <span className="max-w-52 truncate font-medium text-slate-900">
                          {product.name}
                        </span>
                      </div>
                    </td>
                    <td className="table-td text-xs text-slate-500">{product.sku}</td>
                    <td className="table-td">{product.category}</td>
                    <td className="table-td font-medium text-slate-900">
                      {formatCurrency(product.price)}
                    </td>
                    <td className="table-td">{product.quantity}</td>
                    <td className="table-td">
                      <StockBadge status={product.stockStatus} />
                    </td>
                    <td className="table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(product)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          title="View product"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/admin/products/${product._id}/edit`}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                          title="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleting(product)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {products.map((product) => (
              <div key={product._id} className="p-4">
                <div className="flex gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                        {product.name}
                      </p>
                      <StockBadge status={product.stockStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {product.sku} · {product.category}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {formatCurrency(product.price)}
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        {product.quantity} in stock
                      </span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => setViewing(product)}>
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                  <Link to={`/admin/products/${product._id}/edit`}>
                    <Button size="sm" variant="outline">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </Link>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="danger-outline"
                      onClick={() => setDeleting(product)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={setPage}
          />
        </Card>
      )}

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Product details"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setViewing(null)}>
              Close
            </Button>
            {viewing && (
              <Link to={`/admin/products/${viewing._id}/edit`}>
                <Button>
                  <Pencil className="h-4 w-4" />
                  Edit product
                </Button>
              </Link>
            )}
          </>
        }
      >
        {viewing && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="overflow-hidden rounded-lg bg-slate-100">
              <ProductImage
                src={viewing.imageUrl}
                alt={viewing.name}
                className="aspect-[4/3] h-full w-full"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  {viewing.category}
                </span>
                <StockBadge status={viewing.stockStatus} />
              </div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                {viewing.name}
              </h3>
              <p className="text-xs text-slate-500">SKU: {viewing.sku}</p>
              <p className="mt-3 text-xl font-bold text-slate-900">
                {formatCurrency(viewing.price)}
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {viewing.description}
              </p>
            </div>
            <div className="sm:col-span-2">
              <dl className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-slate-500">Quantity</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {viewing.quantity}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Low-stock threshold</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {viewing.lowStockThreshold}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Created</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {formatDate(viewing.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Updated</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {formatDate(viewing.updatedAt)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteLoading}
        title="Delete this product?"
        description={
          deleting
            ? `"${deleting.name}" will be removed from the catalog. Past orders keep their saved product details. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete product"
      />
    </div>
  );
}
