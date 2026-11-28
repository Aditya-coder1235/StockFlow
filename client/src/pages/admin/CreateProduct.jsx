import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ProductForm from "../../components/products/ProductForm";
import PageHeader from "../../components/ui/PageHeader";
import { getErrorMessage } from "../../services/api";
import productService from "../../services/productService";

export default function CreateProduct() {
  const navigate = useNavigate();

  const handleCreate = async (values) => {
    try {
      await productService.createProduct(values);
      toast.success("Product created successfully");
      navigate("/admin/products");
    } catch (error) {
      toast.error(getErrorMessage(error));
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
        title="Add product"
        description="Add a new item to the catalog with its price and starting stock."
      />
      <ProductForm onSubmit={handleCreate} cancelTo="/admin/products" />
    </div>
  );
}
