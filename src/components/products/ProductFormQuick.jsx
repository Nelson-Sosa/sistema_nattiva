import { useState, useEffect } from "react";
import { Zap, ChevronDown, ChevronUp } from "lucide-react";
import {
  sanitizeText,
  validateProductName,
  validateSalePrice,
} from "../../utils/productValidation";
import { validateVariants, calculateTotalStock } from "../../utils/variantUtils";
import { getCategories } from "../../services/categoryService";
import { generateSku } from "../../services/productService";
import { uploadImage } from "../../services/cloudinary";
import VariantManagerQuick from "./VariantManagerQuick";
import toast from "react-hot-toast";

function buildInitial(initialData) {
  if (!initialData) {
    return {
      name: "",
      categoryId: "",
      salePrice: "",
      variants: [],
      image: null,
      showAdvanced: false,
    };
  }
  return {
    name: initialData.name || "",
    categoryId: initialData.categoryId || "",
    salePrice: initialData.salePrice?.toString() || "",
    variants: initialData.variants || [],
    image: initialData.images?.[0] || null,
    showAdvanced: false,
  };
}

export default function ProductFormQuick({ initialData, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(() => buildInitial(initialData));
  const [errors, setErrors] = useState({});
  const [categoryList, setCategoryList] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    getCategories()
      .then((cats) => setCategoryList(cats.filter((c) => c.status === "active")))
      .catch(() => {});
  }, []);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Limpiar error al escribir
    if (errors[field]) {
      setErrors((prev) => {
        const { [field]: _, ...rest } = prev;
        return rest;
      });
    }
  }

  async function handleCategoryChange(categoryId) {
    handleChange("categoryId", categoryId);

    // Auto-generar SKU si no es edición
    if (!initialData && categoryId) {
      const category = categoryList.find((c) => c.id === categoryId);
      if (category) {
        try {
          const sku = await generateSku(category.name);
          setForm((prev) => ({ ...prev, sku }));
        } catch {
          // Si falla, continuar sin SKU
        }
      }
    }
  }

  function handleVariantsChange(variants) {
    setForm((prev) => ({ ...prev, variants }));
    if (errors.variants) {
      setErrors((prev) => {
        const { variants: _, ...rest } = prev;
        return rest;
      });
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tamaño (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("La imagen no puede superar 5MB");
      return;
    }

    // Validar tipo
    if (!file.type.startsWith("image/")) {
      toast.error("Solo se permiten imágenes");
      return;
    }

    setUploadingImage(true);
    try {
      const uploaded = await uploadImage(file);
      setForm((prev) => ({ ...prev, image: uploaded }));
      toast.success("Imagen cargada");
    } catch (error) {
      toast.error("Error al subir imagen");
      console.error(error);
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Validaciones esenciales
    const newErrors = {};

    // Nombre
    const nameError = validateProductName(sanitizeText(form.name));
    if (nameError) newErrors.name = nameError;

    // Categoría
    if (!form.categoryId) newErrors.categoryId = "La categoría es obligatoria";

    // Precio de venta
    const priceError = validateSalePrice(form.salePrice);
    if (priceError) newErrors.salePrice = priceError;

    // Variantes
    const variantError = validateVariants(form.variants);
    if (variantError) newErrors.variants = variantError;

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Completá los campos obligatorios");
      return;
    }

    // Preparar datos para guardar
    const salePrice = Number(form.salePrice);
    const purchasePrice = Math.round(salePrice * 0.6); // 60% del precio de venta como estimación

    const dataToSave = {
      name: sanitizeText(form.name),
      description: "", // Vacío en modo rápido
      categoryId: form.categoryId,
      sku: form.sku || "",
      purchasePrice,
      salePrice,
      hasVariants: true,
      variants: form.variants,
      stock: calculateTotalStock(form.variants),
      minimumStock: 0,
      status: "active",
      images: form.image ? [form.image] : [],
      attributes: [],
    };

    onSubmit(dataToSave);
  }

  const activeCategories = categoryList.filter((c) => c.status === "active");

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header del modo rápido */}
      <div className="rounded-lg border-2 border-primary bg-primary-light/20 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">Modo Rápido</h3>
            <p className="text-sm text-gray-600">
              Solo los campos esenciales. Completá en menos de 60 segundos.
            </p>
          </div>
        </div>
      </div>

      {/* CAMPOS ESENCIALES */}
      <div className="space-y-5">
        {/* Nombre */}
        <div>
          <label htmlFor="quick-name" className="block text-sm font-medium text-gray-700">
            Nombre del producto <span className="text-red-500">*</span>
          </label>
          <input
            id="quick-name"
            type="text"
            value={form.name}
            onChange={(e) => handleChange("name", e.target.value)}
            className={`mt-1 block w-full rounded-lg border px-4 py-3 text-sm text-gray-800 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 ${
              errors.name
                ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                : "border-gray-200 focus:border-primary focus:ring-primary/20"
            }`}
            placeholder="Ej: Remera Oversize"
            autoFocus
          />
          {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
        </div>

        {/* Categoría y Precio en grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="quick-cat" className="block text-sm font-medium text-gray-700">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              id="quick-cat"
              value={form.categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className={`mt-1 block w-full rounded-lg border px-4 py-3 text-sm text-gray-800 transition-colors focus:outline-none focus:ring-2 ${
                errors.categoryId
                  ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                  : "border-gray-200 focus:border-primary focus:ring-primary/20"
              }`}
            >
              <option value="">Seleccionar</option>
              {activeCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.categoryId && <p className="mt-1 text-xs text-red-500">{errors.categoryId}</p>}
          </div>

          <div>
            <label htmlFor="quick-price" className="block text-sm font-medium text-gray-700">
              Precio de venta <span className="text-red-500">*</span>
            </label>
            <input
              id="quick-price"
              type="number"
              min="0"
              step="1000"
              value={form.salePrice}
              onChange={(e) => handleChange("salePrice", e.target.value)}
              className={`mt-1 block w-full rounded-lg border px-4 py-3 text-sm text-gray-800 transition-colors focus:outline-none focus:ring-2 ${
                errors.salePrice
                  ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                  : "border-gray-200 focus:border-primary focus:ring-primary/20"
              }`}
              placeholder="Ej: 25000"
            />
            {errors.salePrice && <p className="mt-1 text-xs text-red-500">{errors.salePrice}</p>}
            <p className="mt-1 text-xs text-gray-500">
              💡 Precio sugerido de compra: {form.salePrice ? `~${Math.round(Number(form.salePrice) * 0.6)} Gs` : "---"}
            </p>
          </div>
        </div>

        {/* Imagen (opcional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Imagen (opcional)
          </label>
          <div className="mt-1 flex items-center gap-3">
            {form.image && (
              <img
                src={form.image.url || form.image}
                alt="Preview"
                className="h-16 w-16 rounded-lg border border-gray-200 object-cover"
              />
            )}
            <label className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:border-primary hover:bg-primary-light/10 hover:text-primary">
              {uploadingImage ? "Subiendo..." : form.image ? "Cambiar imagen" : "Subir imagen"}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
            {form.image && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, image: null }))}
                className="text-xs text-red-500 hover:text-red-600"
              >
                Quitar
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Podés agregar más imágenes después en edición completa
          </p>
        </div>
      </div>

      {/* VARIANTES */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700">
          Variantes (Talles y Colores) <span className="text-red-500">*</span>
        </h3>
        <p className="mt-1 text-xs text-gray-500">
          Agregá las combinaciones de talle y color con su stock
        </p>
        <div className="mt-3">
          <VariantManagerQuick
            variants={form.variants}
            onChange={handleVariantsChange}
            errors={errors.variants}
            baseSku={form.sku}
          />
        </div>
      </div>

      {/* ACCIONES */}
      <div className="flex items-center justify-between border-t border-border pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading || uploadingImage}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Guardando...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4" />
              {initialData ? "Guardar cambios" : "Crear producto rápido"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
