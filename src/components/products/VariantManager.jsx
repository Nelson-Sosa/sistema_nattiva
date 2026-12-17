import { useState } from "react";
import { Plus, Trash2, Package } from "lucide-react";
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

export default function VariantManager({ 
  variants = [], 
  onChange, 
  errors,
  baseSku = "",
  productName = ""
}) {
  const [newVariant, setNewVariant] = useState({
    size: "",
    color: "",
    stock: "0",
    barcode: ""
  });

  function handleAddVariant() {
    if (!newVariant.size || !newVariant.color) {
      return;
    }

    // Verificar si ya existe esa combinación
    const exists = variants.some(
      v => v.size === newVariant.size && v.color === newVariant.color
    );

    if (exists) {
      alert("Ya existe una variante con ese talle y color");
      return;
    }

    // Generar SKU automático
    const sku = generateVariantSku(baseSku, newVariant.size, newVariant.color);

    const variant = {
      id: Date.now().toString(),
      size: newVariant.size,
      color: newVariant.color,
      stock: Number(newVariant.stock) || 0,
      barcode: newVariant.barcode.trim(),
      sku
    };

    onChange([...variants, variant]);

    // Reset form
    setNewVariant({
      size: "",
      color: "",
      stock: "0",
      barcode: ""
    });
  }

  function handleRemoveVariant(id) {
    onChange(variants.filter(v => v.id !== id));
  }

  function handleUpdateVariant(id, field, value) {
    onChange(variants.map(v => 
      v.id === id 
        ? { ...v, [field]: field === 'stock' ? Number(value) || 0 : value }
        : v
    ));
  }

  function handleQuickAdd() {
    // Agregar todas las combinaciones de talles y colores seleccionados
    if (!newVariant.size && !newVariant.color) {
      alert("Selecciona al menos un talle o un color");
      return;
    }

    const sizesToAdd = newVariant.size ? [newVariant.size] : SIZES;
    const colorsToAdd = newVariant.color ? [newVariant.color] : COLORS.map(c => c.name);
    const newVariants = [];

    sizesToAdd.forEach(size => {
      colorsToAdd.forEach(color => {
        // Verificar si ya existe
        const exists = variants.some(v => v.size === size && v.color === color);
        if (!exists) {
          const sku = generateVariantSku(baseSku, size, color);
          newVariants.push({
            id: `${Date.now()}-${size}-${color}`,
            size,
            color,
            stock: Number(newVariant.stock) || 0,
            barcode: "",
            sku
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
    setNewVariant({
      size: "",
      color: "",
      stock: "0",
      barcode: ""
    });
  }

  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);

  return (
    <div className="space-y-4">
      {/* Header con stock total */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">
            Variantes: {variants.length}
          </span>
        </div>
        {variants.length > 0 && (
          <div className="text-sm">
            <span className="text-gray-500">Stock total:</span>
            <span className="ml-1.5 font-semibold text-gray-800">{totalStock}</span>
          </div>
        )}
      </div>

      {/* Formulario para agregar variante */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-gray-500">
          Agregar Variante
        </p>
        
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Talle */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Talle <span className="text-red-500">*</span>
            </label>
            <select
              value={newVariant.size}
              onChange={(e) => setNewVariant(prev => ({ ...prev, size: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Seleccionar</option>
              {SIZES.map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>

          {/* Color */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Color <span className="text-red-500">*</span>
            </label>
            <select
              value={newVariant.color}
              onChange={(e) => setNewVariant(prev => ({ ...prev, color: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Seleccionar</option>
              {COLORS.map(color => (
                <option key={color.name} value={color.name}>
                  {color.name}
                </option>
              ))}
            </select>
          </div>

          {/* Stock */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Stock inicial
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={newVariant.stock}
              onChange={(e) => setNewVariant(prev => ({ ...prev, stock: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="0"
            />
          </div>

          {/* Código de barras (opcional) */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Código barras
            </label>
            <input
              type="text"
              value={newVariant.barcode}
              onChange={(e) => setNewVariant(prev => ({ ...prev, barcode: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Opcional"
            />
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleAddVariant}
            disabled={!newVariant.size || !newVariant.color}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar variante
          </button>
          
          <button
            type="button"
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar múltiples
          </button>
        </div>

        <p className="mt-2 text-xs text-gray-500">
          💡 Tip: Dejá los campos vacíos y usá "Agregar múltiples" para crear todas las combinaciones
        </p>
      </div>

      {/* Tabla de variantes */}
      {variants.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-left">Talle</th>
                  <th className="px-4 py-3 text-left">Color</th>
                  <th className="px-4 py-3 text-left">SKU</th>
                  <th className="px-4 py-3 text-left">Stock</th>
                  <th className="px-4 py-3 text-left">Código barras</th>
                  <th className="px-4 py-3 text-center w-20">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {variants.map((variant) => {
                  const colorData = COLORS.find(c => c.name === variant.color);
                  return (
                    <tr key={variant.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-800">{variant.size}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {colorData && (
                            <span
                              className="h-4 w-4 rounded-full border border-gray-300"
                              style={{ backgroundColor: colorData.hex }}
                            />
                          )}
                          <span className="text-gray-700">{variant.color}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-gray-600">{variant.sku}</span>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={variant.stock}
                          onChange={(e) => handleUpdateVariant(variant.id, 'stock', e.target.value)}
                          className="w-20 rounded border border-gray-300 px-2 py-1 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={variant.barcode || ""}
                          onChange={(e) => handleUpdateVariant(variant.id, 'barcode', e.target.value)}
                          className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
                          placeholder="Opcional"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveVariant(variant.id)}
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-red-500 transition-colors hover:bg-red-50"
                          title="Eliminar variante"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {errors && <p className="text-xs text-red-500">{errors}</p>}

      {variants.length === 0 && (
        <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 py-8 text-center">
          <Package className="mx-auto h-8 w-8 text-gray-300" />
          <p className="mt-2 text-sm text-gray-500">No hay variantes agregadas</p>
          <p className="mt-1 text-xs text-gray-400">
            Agregá combinaciones de talle y color para este producto
          </p>
        </div>
      )}
    </div>
  );
}
