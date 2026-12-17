import { useState } from "react";
import { Plus, Trash2, Package } from "lucide-react";
import { generateVariantSku } from "../../utils/variantUtils";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "38", "40", "42", "44", "46", "48", "50", "2", "4", "6", "8", "10", "12", "14", "16", "Único", "One Size"];
const COLORS = [
  { name: "Negro", hex: "#000000" },
  { name: "Blanco", hex: "#FFFFFF" },
  { name: "Gris", hex: "#6B7280" },
  { name: "Rojo", hex: "#EF4444" },
  { name: "Azul", hex: "#3B82F6" },
  { name: "Azul Marino", hex: "#001f3f" },
  { name: "Celeste", hex: "#87CEEB" },
  { name: "Verde", hex: "#10B981" },
  { name: "Verde Militar", hex: "#4b5320" },
  { name: "Amarillo", hex: "#F59E0B" },
  { name: "Rosa", hex: "#EC4899" },
  { name: "Fucsia", hex: "#FF00FF" },
  { name: "Naranja", hex: "#F97316" },
  { name: "Morado", hex: "#8B5CF6" },
  { name: "Violeta", hex: "#9400D3" },
  { name: "Bordó", hex: "#800020" },
  { name: "Beige", hex: "#D4A574" },
  { name: "Marrón", hex: "#92400E" },
  { name: "Turquesa", hex: "#40E0D0" },
  { name: "Coral", hex: "#FF7F50" },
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
    stock: "0"
  });

  function handleAddVariant() {
    // Normalizar valores
    const normalizedSize = newVariant.size.trim().toUpperCase();
    const normalizedColor = newVariant.color.trim();
    
    if (!normalizedSize || !normalizedColor) {
      return;
    }

    // Verificar si ya existe esa combinación
    const exists = variants.some(
      v => v.size.toUpperCase() === normalizedSize && 
           v.color.toLowerCase() === normalizedColor.toLowerCase()
    );

    if (exists) {
      alert("Ya existe una variante con ese talle y color");
      return;
    }

    // Buscar el hex del color si existe en las sugerencias
    const colorData = COLORS.find(
      c => c.name.toLowerCase() === normalizedColor.toLowerCase()
    );
    const colorHex = colorData?.hex || "#6B7280"; // Gris por defecto

    // Generar SKU automático
    const sku = generateVariantSku(baseSku, normalizedSize, normalizedColor);

    const variant = {
      id: Date.now().toString(),
      size: normalizedSize,
      color: normalizedColor,
      colorHex: colorHex,
      stock: Number(newVariant.stock) || 0,
      sku
    };

    onChange([...variants, variant]);

    // Reset form
    setNewVariant({
      size: "",
      color: "",
      stock: "0"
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

    const sizesToAdd = newVariant.size ? [newVariant.size.trim().toUpperCase()] : SIZES;
    const colorsToAdd = newVariant.color ? [newVariant.color.trim()] : COLORS.map(c => c.name);
    const newVariants = [];

    sizesToAdd.forEach(size => {
      colorsToAdd.forEach(color => {
        // Verificar si ya existe
        const exists = variants.some(
          v => v.size.toUpperCase() === size.toUpperCase() && 
               v.color.toLowerCase() === color.toLowerCase()
        );
        if (!exists) {
          const sku = generateVariantSku(baseSku, size, color);
          
          // Buscar hex del color
          const colorData = COLORS.find(
            c => c.name.toLowerCase() === color.toLowerCase()
          );
          const colorHex = colorData?.hex || "#6B7280";
          
          newVariants.push({
            id: `${Date.now()}-${size}-${color}`,
            size: size.toUpperCase(),
            color: color,
            colorHex: colorHex,
            stock: Number(newVariant.stock) || 0,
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
      stock: "0"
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
        
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* Talle */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Talle <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              list="sizes-datalist"
              value={newVariant.size}
              onChange={(e) => setNewVariant(prev => ({ ...prev, size: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Ej: M, 42, Único"
              autoComplete="off"
            />
            <datalist id="sizes-datalist">
              {SIZES.map(size => (
                <option key={size} value={size} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-gray-500">💡 Escribí o elegí de las sugerencias</p>
          </div>

          {/* Color */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-700">
              Color <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              list="colors-datalist"
              value={newVariant.color}
              onChange={(e) => setNewVariant(prev => ({ ...prev, color: e.target.value }))}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Ej: Negro, Azul Marino"
              autoComplete="off"
            />
            <datalist id="colors-datalist">
              {COLORS.map(color => (
                <option key={color.name} value={color.name} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-gray-500">💡 Escribí o elegí de las sugerencias</p>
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
                  <th className="px-4 py-3 text-center w-20">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {variants.map((variant) => {
                  // Buscar color en lista o usar el hex guardado
                  const colorData = COLORS.find(c => c.name.toLowerCase() === variant.color.toLowerCase());
                  const displayHex = variant.colorHex || colorData?.hex || "#6B7280";
                  
                  return (
                    <tr key={variant.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-800">{variant.size}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-4 w-4 rounded-full border border-gray-300"
                            style={{ backgroundColor: displayHex }}
                          />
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
