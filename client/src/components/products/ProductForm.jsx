import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { CATEGORIES } from "../../utils/constants";
import { formatCurrency } from "../../utils/format";
import { getStockStatus } from "../../utils/stock";
import Button from "../ui/Button";
import Card, { CardHeader } from "../ui/Card";
import Input from "../ui/Input";
import ProductImage from "../ui/ProductImage";
import Select from "../ui/Select";
import StockBadge from "../ui/StockBadge";
import Textarea from "../ui/Textarea";

const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(120, "Name is too long"),
  sku: z
    .string()
    .trim()
    .min(2, "SKU must be at least 2 characters")
    .max(40, "SKU is too long")
    .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, hyphens and underscores"),
  category: z.string().min(1, "Please select a category"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1000, "Description is too long"),
  price: z
    .number({ invalid_type_error: "Enter a valid price" })
    .positive("Price must be greater than zero"),
  quantity: z
    .number({ invalid_type_error: "Enter a valid quantity" })
    .int("Quantity must be a whole number")
    .min(0, "Quantity cannot be negative"),
  stockReason: z.string().trim().max(250, "Reason is too long").optional(),
  lowStockThreshold: z
    .number({ invalid_type_error: "Enter a valid threshold" })
    .int("Threshold must be a whole number")
    .min(0, "Threshold cannot be negative"),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || z.string().url().safeParse(value).success,
      "Enter a valid image URL, or leave it empty"
    ),
});

export default function ProductForm({ product, onSubmit, submitting, cancelTo }) {
  const isEditing = Boolean(product);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name || "",
      sku: product?.sku || "",
      category: product?.category || "",
      description: product?.description || "",
      price: product?.price ?? "",
      quantity: product?.quantity ?? 0,
      stockReason: "",
      lowStockThreshold: product?.lowStockThreshold ?? 5,
      imageUrl: product?.imageUrl || "",
    },
  });

  const preview = {
    name: watch("name"),
    category: watch("category"),
    price: watch("price"),
    quantity: watch("quantity"),
    lowStockThreshold: watch("lowStockThreshold"),
    imageUrl: watch("imageUrl"),
    sku: watch("sku"),
  };

  const stockStatus = getStockStatus(preview.quantity, preview.lowStockThreshold);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader
              title="Product details"
              description="Basic information shown to customers in the catalog."
            />
            <div className="space-y-5 p-5">
              <Input
                label="Product name"
                placeholder="Aurora Wireless Headphones"
                error={errors.name?.message}
                {...register("name")}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="SKU"
                  placeholder="ELEC-001"
                  hint="Must be unique. Letters, numbers, - and _ only."
                  className="uppercase"
                  error={errors.sku?.message}
                  {...register("sku")}
                />
                <Select
                  label="Category"
                  error={errors.category?.message}
                  {...register("category")}
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </div>

              <Textarea
                label="Description"
                rows={5}
                placeholder="Describe the product, its key features and what it is used for."
                error={errors.description?.message}
                {...register("description")}
              />

              <Input
                label="Image URL (optional)"
                type="url"
                placeholder="https://example.com/product.jpg"
                hint="Leave empty to use the default placeholder image."
                error={errors.imageUrl?.message}
                {...register("imageUrl")}
              />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Pricing & inventory"
              description="Prices are in Indian Rupees (INR)."
            />
            <div className="grid gap-5 p-5 sm:grid-cols-3">
              <Input
                label="Price (₹)"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="3499"
                error={errors.price?.message}
                {...register("price", { valueAsNumber: true })}
              />
              <Input
                label="Quantity in stock"
                type="number"
                step="1"
                min="0"
                error={errors.quantity?.message}
                {...register("quantity", { valueAsNumber: true })}
              />
              {isEditing && (
                <Input
                  label="Reason for stock change"
                  placeholder="Required when changing quantity"
                  hint="Leave blank if the quantity is unchanged."
                  {...register("stockReason")}
                />
              )}
              <Input
                label="Low-stock threshold"
                type="number"
                step="1"
                min="0"
                hint="Warn when stock reaches this number."
                error={errors.lowStockThreshold?.message}
                {...register("lowStockThreshold", { valueAsNumber: true })}
              />
            </div>
          </Card>

          <div className="flex flex-wrap justify-end gap-3">
            <Link to={cancelTo}>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" loading={submitting}>
              {!submitting && <Save className="h-4 w-4" />}
              {isEditing ? "Save changes" : "Create product"}
            </Button>
          </div>
        </div>

        <div>
          <Card className="sticky top-24 overflow-hidden">
            <CardHeader title="Live preview" description="How the card will look in the shop." />
            <div className="aspect-[4/3] bg-slate-100">
              <ProductImage
                src={preview.imageUrl}
                alt={preview.name || "Product preview"}
                className="h-full w-full"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                  {preview.category || "Category"}
                </p>
                <StockBadge status={stockStatus} />
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                {preview.name || "Product name"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {preview.sku ? `SKU: ${preview.sku.toUpperCase()}` : "SKU: —"}
              </p>
              <p className="mt-4 text-lg font-bold text-slate-900">
                {preview.price ? formatCurrency(preview.price) : "₹0"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {Number(preview.quantity) || 0} units available
              </p>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
