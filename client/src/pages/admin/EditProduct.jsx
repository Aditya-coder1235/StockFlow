import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import ProductForm from "../../components/products/ProductForm";
import ErrorState from "../../components/ui/ErrorState";
import PageHeader from "../../components/ui/PageHeader";
import Spinner from "../../components/ui/Spinner";
import { getErrorMessage } from "../../services/api";
import productService from "../../services/productService";

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadProduct = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await productService.getProductById(id);
      setProduct(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this product.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleUpdate = async (values) => {
    setSubmitting(true);
    try {
      await productService.updateProduct(id, values);
      toast.success("Product updated successfully");
      navigate("/admin/products");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Link
        to="/admin/products"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to products
      </Link>
      <PageHeader
        title="Edit product"
        description="Update product information, pricing or stock details."
      />

      {loading ? (
        <div className="card p-10">
          <Spinner label="Loading product..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadProduct} />
      ) : (
        <ProductForm
          product={product}
          onSubmit={handleUpdate}
          submitting={submitting}
          cancelTo="/admin/products"
        />
      )}
    </div>
  );
}
