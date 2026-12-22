import { useState, useEffect } from "react";
import { X, Package, AlertCircle } from "lucide-react";

export default function EditStockModal({ product, onConfirm, onCancel, loading }) {
  const [stockData, setStockData] = useState({
    generalStock: product?.stock || 0,
    variants: product?.variants || [],
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (product) {
      setStockData({
        generalStock: product.stock || 0,
        variants: product.variants || [],
      });
    }
  }, [product]);

  const hasVariants = product?.hasVariants && stockData.variants.length > 0;

  function handleGeneralStockChange(value) {
    const numValue = parseInt(value, 10);
    if (isNaN(numValue) || numValue < 0) {
      setErrors({ ...errors, generalStock: "Ingresa un stock válido (≥0)" });
    } else {
      setErrors({ ...errors, generalStock: null });
    }
    setStockData({ ...stockData, generalStock: numValue || 0 });
  }

  function handleVariantStockChange(index, value) {
    const numValue = parseInt(value, 10);
    const updated = [...stockData.variants];
    updated[index] = { ...updated[index], stock: numValue || 0 };
    
    if (isNaN(numValue) || numValue < 0) {
      setErrors({ ...errors, [`variant_${index}`]: "Stock inválido" });
    } else {
      setErrors({ ...errors, [`variant_${index}`]: null });
    }
    
    setStockData({ ...stockData, variants: updated });
  }

  function handleSubmit(e) {
    e.preventDefault();
    
    // Validar que no haya errores
    const hasErrors = Object.values(errors).some(err => err !== null);
    if (hasErrors) return;

    if (hasVariants) {
      // Validar que todos los stocks de variantes sean válidos
      const allValid = stockData.variants.every(v => 
        typeof v.stock === 'number' && v.stock >= 0
      );
      if (!allValid) {
        setErrors({ form: "Verifica que todos los stocks sean válidos" });
        return;
      }
      onConfirm({ variants: stockData.variants });
    } else {
      if (stockData.generalStock < 0 || isNaN(stockData.generalStock)) {
        setErrors({ generalStock: "Ingresa un stock válido" });
        return;
      }
      onConfirm({ stock: stockData.generalStock });
    }
  }

  const totalStock = hasVariants
    ? stockData.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
    : stockData.generalStock;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <Package className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Editar Stock</h2>
              <p className="text-sm text-gray-500">{product?.name}</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5">
          <div className="max-h-[60vh] space-y-4 overflow-y-auto">
            {/* Error general */}
            {errors.form && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errors.form}</span>
              </div>
            )}

            {!hasVariants ? (
              /* Producto sin variantes */
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Stock disponible
                </label>
                <input
                  type="number"
                  min="0"
                  value={stockData.generalStock}
                  onChange={(e) => handleGeneralStockChange(e.target.value)}
                  className={`w-full rounded-lg border px-4 py-2.5 text-base shadow-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.generalStock ? "border-red-300 bg-red-50" : "border-gray-300"
                  }`}
                  disabled={loading}
                  placeholder="0"
                />
                {errors.generalStock && (
                  <p className="mt-1 text-xs text-red-600">{errors.generalStock}</p>
                )}
              </div>
            ) : (
              /* Producto con variantes */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    Stock por variante
                  </label>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    Total: {totalStock}
                  </span>
                </div>

                <div className="space-y-2">
                  {stockData.variants.map((variant, index) => (
                    <div
                      key={variant.id || index}
                      className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {variant.size && variant.color
                            ? `${variant.size} - ${variant.color}`
                            : variant.size || variant.color || `Variante ${index + 1}`}
                        </p>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          min="0"
                          value={variant.stock || 0}
                          onChange={(e) => handleVariantStockChange(index, e.target.value)}
                          className={`w-full rounded-md border px-3 py-1.5 text-center text-sm shadow-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                            errors[`variant_${index}`] ? "border-red-300 bg-red-50" : "border-gray-300 bg-white"
                          }`}
                          disabled={loading}
                          placeholder="0"
                        />
                        {errors[`variant_${index}`] && (
                          <p className="mt-0.5 text-xs text-red-600">{errors[`variant_${index}`]}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Info actual del stock */}
            <div className="rounded-lg bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div className="text-sm text-blue-900">
                  <p className="font-medium">Información importante</p>
                  <ul className="mt-1 space-y-0.5 text-blue-700">
                    <li>• Los cambios de stock se registrarán inmediatamente</li>
                    <li>• Asegúrate de verificar el inventario físico antes de guardar</li>
                    {hasVariants && (
                      <li>• El stock total se calcula automáticamente sumando todas las variantes</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || Object.values(errors).some(err => err !== null)}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
