import { useState } from "react";
import { X, Package, Check } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency";
import { getVariantsWithStock, formatVariantName } from "../../utils/variantUtils";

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
};

export default function VariantSelectorModal({ product, onSelect, onClose }) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  
  const availableVariants = getVariantsWithStock(product.variants || []);
  
  if (!product || !product.hasVariants || availableVariants.length === 0) {
    return null;
  }

  function handleConfirm() {
    if (selectedVariant) {
      onSelect(selectedVariant);
      onClose();
    }
  }

  // Agrupar por talle para mejor visualización
  const sizes = [...new Set(availableVariants.map(v => v.size))];
  const colors = [...new Set(availableVariants.map(v => v.color))];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800">Seleccionar Talle y Color</h3>
            <p className="mt-0.5 text-sm text-gray-500">{product.name}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body - Tabla de variantes */}
        <div className="max-h-[60vh] overflow-y-auto p-6">
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-3">
            <Package className="h-5 w-5 text-blue-600" />
            <p className="text-sm text-blue-700">
              Selecciona una combinación de talle y color disponible
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-gray-200">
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
                    Stock
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Precio
                  </th>
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {availableVariants.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  const colorHex = COLORS_HEX[variant.color] || "#6B7280";
                  
                  return (
                    <tr
                      key={variant.id}
                      onClick={() => setSelectedVariant(variant)}
                      className={`cursor-pointer transition-colors ${
                        isSelected 
                          ? "bg-primary-light/30 hover:bg-primary-light/40" 
                          : "hover:bg-gray-50"
                      }`}
                    >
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
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          variant.stock > 10 
                            ? "bg-green-100 text-green-700"
                            : variant.stock > 5
                            ? "bg-amber-100 text-amber-700"
                            : "bg-red-100 text-red-700"
                        }`}>
                          {variant.stock} unid.
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-800">
                          {formatCurrency(product.salePrice)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {isSelected && (
                          <div className="flex items-center justify-center">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary">
                              <Check className="h-4 w-4 text-white" />
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {availableVariants.length === 0 && (
            <div className="rounded-lg border-2 border-dashed border-gray-200 py-12 text-center">
              <Package className="mx-auto h-10 w-10 text-gray-300" />
              <p className="mt-2 text-sm text-gray-500">No hay variantes con stock disponible</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedVariant}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {selectedVariant ? (
              <>
                <Check className="h-4 w-4" />
                Agregar {selectedVariant.size} - {selectedVariant.color}
              </>
            ) : (
              "Seleccionar variante"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
