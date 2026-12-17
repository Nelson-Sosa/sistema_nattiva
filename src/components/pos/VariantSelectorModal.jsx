import { useState } from "react";
import { X, Package, ShoppingCart, Check } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency";
import { getVariantsWithStock, formatVariantName } from "../../utils/variantUtils";
import toast from "react-hot-toast";

export default function VariantSelectorModal({ product, onSelect, onClose }) {
  // Estado: Set de IDs de variantes seleccionadas
  const [selectedVariants, setSelectedVariants] = useState(new Set());
  
  const availableVariants = getVariantsWithStock(product.variants || []);
  
  if (!product || !product.hasVariants || availableVariants.length === 0) {
    return null;
  }

  function handleToggleVariant(variantId) {
    setSelectedVariants(prev => {
      const newSet = new Set(prev);
      if (newSet.has(variantId)) {
        newSet.delete(variantId);
      } else {
        newSet.add(variantId);
      }
      return newSet;
    });
  }

  function handleConfirm() {
    const selectedCount = selectedVariants.size;
    
    if (selectedCount === 0) {
      toast.error("Seleccioná al menos una variante");
      return;
    }

    // Agregar todas las variantes seleccionadas (cantidad = 1)
    selectedVariants.forEach((variantId) => {
      const variant = availableVariants.find(v => v.id === variantId);
      if (variant) {
        // Llamar onSelect con la variante y cantidad 1
        onSelect(variant, 1);
      }
    });

    toast.success(
      selectedCount === 1 
        ? "Variante agregada al carrito" 
        : `${selectedCount} variantes agregadas al carrito`
    );
    
    onClose();
  }

  const selectedCount = selectedVariants.size;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800">Seleccionar Talles y Colores</h3>
            <p className="mt-0.5 text-sm text-gray-500">{product.name}</p>
            {selectedCount > 0 && (
              <p className="mt-1 text-sm font-semibold text-primary">
                {selectedCount} {selectedCount === 1 ? 'variante seleccionada' : 'variantes seleccionadas'}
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
              Hacé clic en las variantes que querés agregar. La cantidad la ajustás en el carrito.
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
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {availableVariants.map((variant) => {
                  const isSelected = selectedVariants.has(variant.id);
                  
                  return (
                    <tr
                      key={variant.id}
                      onClick={() => handleToggleVariant(variant.id)}
                      className={`cursor-pointer transition-all ${
                        isSelected 
                          ? "bg-primary/10 border-l-4 border-l-primary shadow-sm" 
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                              <Check className="h-3 w-3 text-white" />
                            </div>
                          )}
                          <span className={`font-semibold ${isSelected ? 'text-primary' : 'text-gray-800'}`}>
                            {variant.size}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`${isSelected ? 'text-primary font-medium' : 'text-gray-700'}`}>
                          {variant.color}
                        </span>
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
                        <span className={`font-semibold ${isSelected ? 'text-primary' : 'text-gray-800'}`}>
                          {formatCurrency(product.salePrice)}
                        </span>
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
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg border-2 border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedCount === 0}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-bold text-white transition-all hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              {selectedCount === 0 
                ? "Seleccionar variantes" 
                : `Agregar ${selectedCount === 1 ? '1 variante' : `${selectedCount} variantes`}`
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
