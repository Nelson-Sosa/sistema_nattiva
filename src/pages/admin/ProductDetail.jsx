import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  EyeOff,
  Eye,
  Trash2,
  Tag,
  Layers,
  FileText,
  Clock,
  BarChart3,
  Shirt,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import * as productService from "../../services/productService";
import { getCategories } from "../../services/categoryService";
import { getDetailImage, getThumbImage } from "../../lib/cloudinary";
import { formatCurrency } from "../../utils/formatCurrency";
import ProductStatusBadge from "../../components/products/ProductStatusBadge";
import StockBadge from "../../components/products/StockBadge";
import CategoryPlaceholder from "../../components/ui/CategoryPlaceholder";
import PageContainer from "../../components/layout/PageContainer";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [categoryMap, setCategoryMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  useEffect(() => {
    getCategories()
      .then((cats) => setCategoryMap(Object.fromEntries(cats.map((c) => [c.id, c.name]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    productService
      .getProductById(id)
      .then((data) => {
        if (!data) {
          toast.error("Producto no encontrado");
          navigate("/admin/productos");
          return;
        }
        setProduct(data);
      })
      .catch(() => {
        toast.error("Error al cargar el producto");
        navigate("/admin/productos");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <PageContainer title="Detalle del producto">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      </PageContainer>
    );
  }

  if (!product) return null;

  const images = Array.isArray(product.images) ? product.images : [];
  const mainImageUrl = images.length > 0 ? getDetailImage(images[selectedImage]) : null;
  const isActive = product.status === "active";
  const hasVariants = product.hasVariants && product.variants && product.variants.length > 0;
  
  // Calcular stock total de variantes
  const totalStock = hasVariants 
    ? product.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
    : product.stock;
    
  const isLowStock = totalStock <= product.minimumStock && totalStock > 0;
  const isOutOfStock = totalStock <= 0;

  const COLORS_HEX = {
    "Negro": "#000000",
    "Blanco": "#FFFFFF",
    "Gris": "#6B7280",
    "Rojo": "#EF4444",
    "Azul": "#3B82F6",
    "Verde": "#10B981",
    "Amarillo": "#F59E0B",
    "Rosa": "#EC4899",
    "Naranja": "#F97316",
    "Morado": "#8B5CF6",
    "Beige": "#D4A574",
    "Marrón": "#92400E",
    "Azul Marino": "#1E3A8A",
    "Celeste": "#7DD3FC",
    "Verde Militar": "#4D7C0F",
    "Bordó": "#7F1D1D",
    "Fucsia": "#C026D3",
    "Violeta": "#7C3AED",
    "Turquesa": "#06B6D4",
    "Coral": "#FB7185",
  };

  function formatDate(ts) {
    if (!ts) return "—";
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleDateString("es-PY", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function handleToggleStatus() {
    const newStatus = product.status === "active" ? "inactive" : "active";
    try {
      await productService.toggleProductStatus(product.id, newStatus, user.uid);
      toast.success(newStatus === "active" ? "Producto activado" : "Producto desactivado");
      setProduct((prev) => ({ ...prev, status: newStatus }));
    } catch {
      toast.error("Error al cambiar el estado");
    }
  }

  async function handleDelete() {
    try {
      await productService.deleteProduct(product.id);
      toast.success("Producto eliminado correctamente");
      navigate("/admin/productos");
    } catch {
      toast.error("Error al eliminar el producto");
    }
  }

  return (
    <PageContainer
      title={product.name}
      description="Vista detallada del producto"
    >
      <div className="space-y-6">
        {/* Barra de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-border">
          <button
            onClick={() => navigate("/admin/productos")}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a productos
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate("/admin/productos")}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary-light"
            >
              <Pencil className="h-4 w-4" />
              Editar
            </button>
            <button
              onClick={handleToggleStatus}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-amber-600 transition-colors hover:bg-amber-50"
            >
              {isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {isActive ? "Desactivar" : "Activar"}
            </button>
            <button
              onClick={() => setDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Eliminar
            </button>
          </div>
        </div>

        {/* Galería + Info general */}
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Galería */}
          <div className="lg:col-span-2">
            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border">
              <div className="flex aspect-square items-center justify-center bg-gray-50 p-4">
                {mainImageUrl ? (
                  <img
                    src={mainImageUrl}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <CategoryPlaceholder
                    categoryId={product.categoryId}
                    categoryName={product.categoryName || categoryMap[product.categoryId]}
                    size="xl"
                    showBadge={true}
                  />
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 border-t border-border p-3">
                  {images.map((img, i) => {
                    const thumbUrl = getThumbImage(img, 56);
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedImage(i)}
                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                          i === selectedImage
                            ? "border-primary ring-1 ring-primary/30"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={`${product.name} ${i + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gray-100">
                            <ImageOff className="h-4 w-4 text-gray-300" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Info general + comercial + inventario */}
          <div className="space-y-6 lg:col-span-3">
            {/* General */}
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
                <Tag className="h-4 w-4" />
                Información General
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-400">Nombre</p>
                  <p className="mt-0.5 font-medium text-gray-800">{product.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Categoría</p>
                  <p className="mt-0.5 font-medium text-gray-800">
                    {categoryMap[product.categoryId] || "Sin categoría"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">SKU</p>
                  <p className="mt-0.5 font-mono text-sm text-gray-800">
                    {product.sku || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Estado</p>
                  <div className="mt-0.5">
                    <ProductStatusBadge status={product.status} />
                  </div>
                </div>
              </div>
            </div>

            {/* Comercial */}
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
                <Layers className="h-4 w-4" />
                Información Comercial
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-400">Precio de venta</p>
                  <p className="mt-0.5 text-lg font-bold text-gray-800">
                    {formatCurrency(product.salePrice)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Precio de compra</p>
                  <p className="mt-0.5 text-sm text-gray-600">
                    {formatCurrency(product.purchasePrice)}
                  </p>
                </div>
              </div>
            </div>

            {/* Inventario */}
            <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
              <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
                <BarChart3 className="h-4 w-4" />
                Inventario
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-400">
                    {hasVariants ? "Stock total (todas las variantes)" : "Stock actual"}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span
                      className={`text-lg font-bold ${
                        isOutOfStock
                          ? "text-red-500"
                          : isLowStock
                          ? "text-amber-500"
                          : "text-gray-800"
                      }`}
                    >
                      {totalStock}
                    </span>
                    <StockBadge stock={totalStock} minimumStock={product.minimumStock} />
                  </div>
                  {hasVariants && (
                    <p className="mt-1 text-xs text-gray-500">
                      {product.variants.length} {product.variants.length === 1 ? 'variante' : 'variantes'}
                    </p>
                  )}
                </div>
                {!hasVariants && (
                  <div>
                    <p className="text-xs text-gray-400">Stock mínimo</p>
                    <p className="mt-0.5 font-medium text-gray-800">
                      {product.minimumStock}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Variantes */}
        {hasVariants && (
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
              <Shirt className="h-4 w-4" />
              Variantes ({product.variants.length})
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                      Talle
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                      Color
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                      SKU
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-600">
                      Stock
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {product.variants.map((variant, index) => {
                    const colorHex = variant.colorHex || COLORS_HEX[variant.color] || "#6B7280";
                    const variantLowStock = variant.stock <= 5 && variant.stock > 0;
                    const variantOutOfStock = variant.stock <= 0;
                    
                    return (
                      <tr key={variant.id || index} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-gray-800">{variant.size}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-5 w-5 rounded-full border-2 border-gray-300"
                              style={{ backgroundColor: colorHex }}
                            />
                            <span className="text-gray-700">{variant.color}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs text-gray-600">
                            {variant.sku || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            variantOutOfStock
                              ? "bg-red-100 text-red-700"
                              : variantLowStock
                              ? "bg-amber-100 text-amber-700"
                              : variant.stock > 10
                              ? "bg-green-100 text-green-700"
                              : "bg-blue-100 text-blue-700"
                          }`}>
                            {variant.stock} unid.
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Atributos (eliminados - ya no se usan) */}

        {/* Descripción */}
        {product.description && (
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
              <FileText className="h-4 w-4" />
              Descripción
            </h3>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
              {product.description}
            </p>
          </div>
        )}

        {/* Info del sistema */}
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-border">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-gray-500">
            <Clock className="h-4 w-4" />
            Información del Sistema
          </h3>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-400">Creado</p>
              <p className="mt-0.5 text-gray-700">{formatDate(product.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Actualizado</p>
              <p className="mt-0.5 text-gray-700">{formatDate(product.updatedAt)}</p>
            </div>
          </div>
        </div>

        {/* Diálogo de confirmación para eliminar */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-800">
                ¿Eliminar producto?
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Esta acción no se puede deshacer. Se eliminarán también sus imágenes.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setDeleteConfirm(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDelete}
                  className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-600"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
