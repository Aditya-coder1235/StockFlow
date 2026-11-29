import { useEffect, useState } from "react";
import { PackageSearch, SlidersHorizontal } from "lucide-react";
import ProductCard from "../../components/products/ProductCard";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Pagination from "../../components/ui/Pagination";
import SearchInput from "../../components/ui/SearchInput";
import { CardSkeleton } from "../../components/ui/Skeleton";
import useDebounce from "../../hooks/useDebounce";
import productService from "../../services/productService";
import { CATEGORIES, SORT_OPTIONS } from "../../utils/constants";

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 350);

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await productService.getProducts({
        search: debouncedSearch || undefined,
        category: category === "All" ? undefined : category,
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
  }, [debouncedSearch, category, sort, page]);

  const hasFilters = search || category !== "All" || sort !== "newest";

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setSort("newest");
    setPage(1);
  };

  return (
    <div>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">THE SHOP</p>
          <h1 className="mt-2 text-[30px] font-extrabold tracking-[-0.04em] text-slate-900 sm:text-[34px]">
            Find your next favorite.
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            Browse what&apos;s available and add a little something to your cart.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm shadow-slate-900/[0.02]">
          <PackageSearch className="h-3.5 w-3.5 text-indigo-700" />
          {loading ? "Finding products" : `${pagination.total} products to explore`}
        </div>
      </div>

      <div className="card mb-6 p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_200px_200px]">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by product name or SKU..."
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
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {loading ? "Loading products..." : `${pagination.total} product(s) found`}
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
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No products match your search"
          description="Try a different keyword, category or sort option."
          action={
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-slate-200 bg-white">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={setPage}
            />
          </div>
        </>
      )}
    </div>
  );
}
