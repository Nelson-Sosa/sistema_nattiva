import { useState } from "react";
import { X, Package, Check, Plus, Minus, ShoppingCart } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency";
import { getVariantsWithStock, formatVariantName } from "../../utils/variantUtils";
import toast from "react-hot-toast";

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

export default function VariantSelectorModal({ product, onSelect, onClose }) {
  // Estado: { variantId: quantity }
  const [selectedVariants, setSelectedVariants] = useState({});
  
  const availableVariants = getVariantsWithStock(product.variants || []);
  
  if (!product || !product.hasVariants || availableVariants.length === 0) {
    return null;
  }

  function handleIncrement(variantId, maxStock) {
    setSelectedVariants(prev => {
      const current = prev[variantId] || 0;
      if (current >= maxStock) {
        toast.error(`Stock máximo: ${maxStock}`);
        return prev;
      }
      return { ...prev, [variantId]: current + 1 };
    });
  }

  function handleDecrement(variantId) {
    setSelectedVariants(prev => {
      const current = prev[variantId] || 0;
      if (current <= 0) return prev;
      
      const newValue = current - 1;
      if (newValue === 0) {
        const { [variantId]: removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [variantId]: newValue };
    });
  }

  function handleConfirm() {
    const selectedCount = Object.keys(selectedVariants).length;
    
    if (selectedCount === 0) {
      toast.error("Seleccioná al menos una variante");
      return;
    }

    // Agregar todas las variantes seleccionadas
    Object.entries(selectedVariants).forEach(([variantId, quantity]) => {
      const variant = availableVariants.find(v => v.id === variantId);
      if (variant && quantity > 0) {
        // Llamar onSelect con la variante y cantidad
        onSelect(variant, quantity);
      }
    });

    toast.success(
      selectedCount === 1 
        ? "Variante agregada al carrito" 
        : `${selectedCount} variantes agregadas al carrito`
    );
    
    onClose();
  }

  const totalItems = Object.values(selectedVariants).reduce((sum, qty) => sum + qty, 0);
  const totalAmount = Object.entries(selectedVariants).reduce((sum, [variantId, qty]) => {
    return sum + (product.salePrice * qty);
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800">Seleccionar Talles y Colores</h3>
            <p className="mt-0.5 text-sm text-gray-500">{product.name}</p>
            {totalItems > 0 && (
              <p className="mt-1 text-sm font-semibold text-primary">
                {totalItems} {totalItems === 1 ? 'unidad' : 'unidades'} seleccionadas
              </p>
            )}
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
            <ShoppingCart className="h-5 w-5 text-blue-600" />
            <p className="text-sm text-blue-700">
              Usá los botones [+] y [−] para agregar múltiples variantes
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
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Stock
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Precio
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Cantidad
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {availableVariants.map((variant) => {
                  const quantity = selectedVariants[variant.id] || 0;
                  const isSelected = quantity > 0;
                  const colorHex = variant.colorHex || COLORS_HEX[variant.color] || "#6B7280";
                  
                  return (
                    <tr
                      key={variant.id}
                      className={`transition-colors ${
                        isSelected 
                          ? "bg-primary-light/20" 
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
                      <td className="px-4 py-3 text-center">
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
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleDecrement(variant.id)}
                            disabled={quantity === 0}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-gray-200 text-gray-700 transition-all hover:border-primary hover:bg-primary-light/20 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          
                          <span className={`flex h-8 min-w-[40px] items-center justify-center rounded-lg px-2 text-sm font-bold ${
                            isSelected 
                              ? "bg-primary text-white" 
                              : "bg-gray-100 text-gray-400"
                          }`}>
                            {quantity}
                          </span>
                          
                          <button
                            onClick={() => handleIncrement(variant.id, variant.stock)}
                            disabled={quantity >= variant.stock}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-gray-200 text-gray-700 transition-all hover:border-primary hover:bg-primary-light/20 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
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
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
          {totalItems > 0 && (
            <div className="mb-4 rounded-lg bg-white border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Total a agregar</p>
                  <p className="text-xs text-gray-500">
                    {totalItems} {totalItems === 1 ? 'unidad' : 'unidades'}
                  </p>
                </div>
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
            </div>
          )}
          
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border-2 border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={totalItems === 0}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white transition-all hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              {totalItems === 0 
                ? "Seleccionar variantes" 
                : `Agregar ${totalItems === 1 ? '1 variante' : `${totalItems} variantes`}`
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
