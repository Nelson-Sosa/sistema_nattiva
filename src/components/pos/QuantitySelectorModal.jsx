import { useState, useEffect, useRef } from "react";
import { X, Plus, Minus, Package } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency";

export default function QuantitySelectorModal({ 
  product, 
  variant = null,
  onConfirm, 
  onCancel 
}) {
  const [quantity, setQuantity] = useState(1);
  const inputRef = useRef(null);

  // Determinar stock máximo
  const maxStock = variant ? variant.stock : product.stock;
  const displayName = variant 
    ? `${product.name} - ${variant.size} ${variant.color}`
    : product.name;

  useEffect(() => {
    // Enfocar input al abrir
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    // Atajos de teclado
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onCancel();
      } else if (e.key === "Enter") {
        handleConfirm();
      } else if (e.key >= "1" && e.key <= "9") {
        // Teclas numéricas rápidas
        const num = parseInt(e.key);
        if (num <= maxStock) {
          setQuantity(num);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [quantity, maxStock, onCancel]);

  function handleIncrement() {
    if (quantity < maxStock) {
      setQuantity(quantity + 1);
    }
  }

  function handleDecrement() {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  }

  function handleInputChange(e) {
    const value = e.target.value;
    
    // Permitir campo vacío mientras escribe
    if (value === "") {
      setQuantity("");
      return;
    }

    const num = parseInt(value);
    if (!isNaN(num) && num >= 1 && num <= maxStock) {
      setQuantity(num);
    }
  }

  function handleInputBlur() {
    // Si está vacío o inválido, resetear a 1
    if (quantity === "" || quantity < 1) {
      setQuantity(1);
    }
  }

  function handleQuickSelect(value) {
    if (value <= maxStock) {
      setQuantity(value);
    }
  }

  function handleConfirm() {
    const finalQuantity = typeof quantity === "number" && quantity >= 1 
      ? quantity 
      : 1;
      
    if (finalQuantity > maxStock) {
      return;
    }
    
    onConfirm(finalQuantity);
  }

  const quickOptions = [1, 2, 3, 5, 10].filter(n => n <= maxStock);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex-1 pr-4">
            <h3 className="text-lg font-bold text-gray-800">¿Cuántas unidades?</h3>
            <p className="mt-1 text-sm text-gray-600 line-clamp-2">{displayName}</p>
            <p className="mt-0.5 text-xs text-gray-400">
              Stock disponible: <span className="font-semibold text-gray-600">{maxStock}</span>
            </p>
          </div>
          <button
            onClick={onCancel}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Selector numérico grande */}
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleDecrement}
              disabled={quantity <= 1}
              className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-gray-200 text-gray-700 transition-all hover:border-primary hover:bg-primary-light/20 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Minus className="h-6 w-6" />
            </button>

            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={quantity}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                className="h-20 w-28 rounded-xl border-2 border-primary bg-primary-light/10 text-center text-4xl font-bold text-gray-800 transition-all focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20"
              />
            </div>

            <button
              onClick={handleIncrement}
              disabled={quantity >= maxStock}
              className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-gray-200 text-gray-700 transition-all hover:border-primary hover:bg-primary-light/20 hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>

          {/* Opciones rápidas */}
          {quickOptions.length > 0 && (
            <div>
              <p className="mb-2 text-center text-xs font-medium text-gray-500">
                Acceso rápido:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {quickOptions.map((option) => (
                  <button
                    key={option}
                    onClick={() => handleQuickSelect(option)}
                    className={`flex h-10 min-w-[48px] items-center justify-center rounded-lg border-2 px-4 text-sm font-semibold transition-all active:scale-95 ${
                      quantity === option
                        ? "border-primary bg-primary text-white"
                        : "border-gray-200 text-gray-700 hover:border-primary/40 hover:bg-primary-light/10 hover:text-primary"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Resumen */}
          <div className="rounded-xl bg-gray-50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Subtotal</p>
                <p className="text-xs text-gray-400">
                  {quantity || 0} × {formatCurrency(product.salePrice)}
                </p>
              </div>
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(product.salePrice * (quantity || 0))}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-gray-200 px-6 py-4">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border-2 border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!quantity || quantity < 1 || quantity > maxStock}
            className="flex-1 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white transition-all hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Agregar al carrito
          </button>
        </div>

        {/* Ayuda de teclado */}
        <div className="border-t border-gray-100 bg-gray-50 px-6 py-3">
          <p className="text-center text-xs text-gray-500">
            💡 <span className="font-medium">Enter</span> para confirmar · <span className="font-medium">Esc</span> para cancelar · <span className="font-medium">1-9</span> para cantidad rápida
          </p>
        </div>
      </div>
    </div>
  );
}
