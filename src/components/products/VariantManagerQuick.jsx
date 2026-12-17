import { useState } from "react";
import { Plus, Trash2, Package, Zap } from "lucide-react";
import { generateVariantSku } from "../../utils/variantUtils";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const COLORS = [
  { name: "Negro", hex: "#000000" },
  { name: "Blanco", hex: "#FFFFFF" },
  { name: "Gris", hex: "#6B7280" },
  { name: "Rojo", hex: "#EF4444" },
  { name: "Azul", hex: "#3B82F6" },
  { name: "Verde", hex: "#10B981" },
  { name: "Amarillo", hex: "#F59E0B" },
  { name: "Rosa", hex: "#EC4899" },
  { name: "Naranja", hex: "#F97316" },
  { name: "Morado", hex: "#8B5CF6" },
  { name: "Beige", hex: "#D4A574" },
  { name: "Marrón", hex: "#92400E" },
];

export default function VariantManagerQuick({ variants = [], onChange, errors, baseSku = "" }) {
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [defaultStock, setDefaultStock] = useState("5");

  function toggleSize(size) {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  }

  function toggleColor(color) {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  }

  function handleQuickGenerate() {
    if (selectedSizes.length === 0 || selectedColors.length === 0) {
      alert("Seleccioná al menos un talle y un color");
      return;
    }

    const newVariants = [];
    const stock = Number(defaultStock) || 0;

    selectedSizes.forEach((size) => {
      selectedColors.forEach((color) => {
        // Verificar si ya existe
        const exists = variants.some((v) => v.size === size && v.color === color);
        if (!exists) {
          const sku = generateVariantSku(baseSku, size, color);
          newVariants.push({
            id: `${Date.now()}-${size}-${color}`,
            size,
            color,
            stock,
            barcode: "",
            sku,
          });
        }
      });
    });

    if (newVariants.length === 0) {
      alert("Todas las combinaciones ya existen");
      return;
    }

    onChange([...variants, ...newVariants]);

    // Reset
    setSelectedSizes([]);
    setSelectedColors([]);
    setDefaultStock("5");
  }

  function handleRemoveVariant(id) {
    onChange(variants.filter((v) => v.id !== id));
  }

  function handleUpdateStock(id, value) {
    onChange(
      variants.map((v) => (v.id === id ? { ...v, stock: Number(value) || 0 } : v))
    );
  }

  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);

  return (
    <div className="space-y-4">
      {/* Generador rápido */}
      <div className="rounded-lg border-2 border-dashed border-primary/30 bg-primary-light/10 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          <p className="text-sm font-semibold text-gray-700">Generador Rápido</p>
        </div>

        {/* Selección de talles */}
        <div className="mb-3">
          <label className="mb-2 block text-xs font-medium text-gray-600">
            Talles <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className={`rounded-lg border-2 px-3 py-1.5 text-sm font-medium transition-colors ${
                  selectedSizes.includes(size)
                    ? "border-primary bg-primary text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-primary/40"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        {/* Selección de colores */}
        <div className="mb-3">
          <label className="mb-2 block text-xs font-medium text-gray-600">
            Colores <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                key={color.name}
                type="button"
                onClick={() => toggleColor(color.name)}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedColors.includes(color.name)
                    ? "border-primary bg-primary text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-primary/40"
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-gray-400"
                  style={{ backgroundColor: color.hex }}
                />
                {color.name}
              </button>
            ))}
          </div>
        </div>

        {/* Stock por defecto */}
        <div className="mb-3">
          <label className="mb-2 block text-xs font-medium text-gray-600">
            Stock inicial para cada variante
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={defaultStock}
            onChange={(e) => setDefaultStock(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:w-32"
            placeholder="5"
          />
        </div>

        {/* Botón generar */}
        <button
          type="button"
          onClick={handleQuickGenerate}
          disabled={selectedSizes.length === 0 || selectedColors.length === 0}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Zap className="h-4 w-4" />
          Generar {selectedSizes.length * selectedColors.length} variante
          {selectedSizes.length * selectedColors.length !== 1 ? "s" : ""}
        </button>

        <p className="mt-2 text-xs text-gray-500">
          💡 Seleccioná los talles y colores que tengas disponibles, luego hacé clic en Generar
        </p>
      </div>

      {/* Lista de variantes generadas */}
      {variants.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white">
          <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-semibold text-gray-700">
                  Variantes: {variants.length}
                </span>
              </div>
              <div className="text-sm">
                <span className="text-gray-500">Stock total:</span>
                <span className="ml-1.5 font-bold text-primary">{totalStock}</span>
              </div>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            <div className="divide-y divide-gray-100">
              {variants.map((variant) => {
                const colorData = COLORS.find((c) => c.name === variant.color);
                return (
                  <div
                    key={variant.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-700">
                        {variant.size}
                      </span>
                      <div className="flex items-center gap-2">
                        {colorData && (
                          <span
                            className="h-4 w-4 rounded-full border border-gray-300"
                            style={{ backgroundColor: colorData.hex }}
                          />
                        )}
                        <span className="text-sm text-gray-700">{variant.color}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        onChange={(e) => handleUpdateStock(variant.id, e.target.value)}
                        className="w-16 rounded border border-gray-300 px-2 py-1 text-center text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(variant.id)}
                        className="rounded p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {errors && <p className="text-xs text-red-500">{errors}</p>}

      {variants.length === 0 && (
        <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 py-8 text-center">
          <Package className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-2 text-sm text-gray-500">No hay variantes todavía</p>
          <p className="mt-1 text-xs text-gray-400">
            Usá el generador rápido para crear variantes
          </p>
        </div>
      )}
    </div>
  );
}
