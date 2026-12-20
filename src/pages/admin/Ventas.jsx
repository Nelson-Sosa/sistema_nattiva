import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Minus, Trash2, ShoppingCart, CreditCard, Banknote, Check, X, Package, Tag, AlertTriangle, TrendingUp, Wallet, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../hooks/useProducts";
import * as orderService from "../../services/orderService";
import * as clientService from "../../services/clientService";
import { getCategories } from "../../services/categoryService";
import { getSalesStats } from "../../services/salesStatsService";
import { getCashStatus } from "../../services/cajaService";
import { formatCurrency } from "../../utils/formatCurrency";
import { calculateDiscount } from "../../utils/calculateDiscount";
import { getThumbImage } from "../../lib/cloudinary";
import { hasAvailableStock, formatVariantName } from "../../utils/variantUtils";
import { getCategoryColor, getProductInitials } from "../../utils/categoryColors";
import VariantSelectorModal from "../../components/pos/VariantSelectorModal";

function ProductCard({ product, cart, onAddToCart }) {
  // Verificar stock: si tiene variantes, verificar que al menos una tenga stock
  const isOut = product.hasVariants 
    ? !hasAvailableStock(product.variants) 
    : product.stock <= 0;
    
  const threshold = product.minimumStock || 5;
  const isLow = product.stock > 0 && product.stock <= threshold;
  
  // Para productos con variantes, buscar en cart por productId + variantId
  const inCart = product.hasVariants
    ? cart.some(i => i.productId === product.id)
    : cart.find(i => i.productId === product.id);
    
  const imageUrl = product.images?.[0] ? getThumbImage(product.images[0], 80) : null;
  const categoryColors = getCategoryColor(product.categoryName);
  const initials = getProductInitials(product.name);

  return (
    <button
      onClick={() => !isOut && onAddToCart(product)}
      disabled={isOut}
      className={`relative flex flex-col rounded-xl border-2 p-3 text-left transition-all active:scale-[0.98] ${
        isOut
          ? "cursor-not-allowed border-gray-100 bg-gray-50 opacity-50"
          : inCart
          ? "border-primary bg-primary-light/20 shadow-sm ring-1 ring-primary/20"
          : "border-gray-200 bg-white hover:border-primary/40 hover:shadow-sm"
      }`}
    >
      {/* Check indicator cuando está en el carrito */}
      {inCart && (
        <span className="absolute -right-2 -top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-primary shadow-md">
          <Check className="h-4 w-4 text-white" />
        </span>
      )}
      
      {/* Contador de cantidad en móvil (solo para productos sin variantes) */}
      {inCart && !product.hasVariants && (
        <span className="absolute -right-2 bottom-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white shadow-md sm:hidden">
          {inCart.quantity}
        </span>
      )}

      {/* Contenido principal */}
      <div className="flex flex-col gap-2.5">
        
        {/* Imagen o Avatar con iniciales */}
        {imageUrl ? (
          <div className="h-20 w-20 shrink-0 self-center overflow-hidden rounded-lg">
            <img 
              src={imageUrl} 
              alt={product.name} 
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className={`h-20 w-20 shrink-0 self-center flex items-center justify-center rounded-lg border-2 ${categoryColors.bg} ${categoryColors.text} ${categoryColors.border}`}>
            <span className="text-lg font-bold">
              {initials}
            </span>
          </div>
        )}

        {/* Nombre del producto - Protagonista */}
        <div className="flex-1 space-y-1.5">
          <h3 className="text-sm font-semibold text-slate-800 leading-snug line-clamp-2 min-h-[2.5rem]">
            {product.name}
          </h3>

          {/* Precio - whitespace-nowrap obligatorio */}
          <p className="text-base font-bold text-primary whitespace-nowrap">
            {formatCurrency(product.salePrice)}
          </p>

          {/* Badges de estado/variantes */}
          <div className="flex flex-wrap items-center gap-1.5">
            {product.hasVariants ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 whitespace-nowrap">
                <Tag className="h-3 w-3" />
                {product.variants?.length || 0} variantes
              </span>
            ) : (
              isOut ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600 whitespace-nowrap">
                  <X className="h-3 w-3" />
                  Sin stock
                </span>
              ) : isLow ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-600 whitespace-nowrap">
                  <AlertTriangle className="h-3 w-3" />
                  Stock: {product.stock}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500 whitespace-nowrap">
                  Stock: {product.stock}
                </span>
              )
            )}
            
            {/* Badge de cantidad en carrito (solo desktop, solo sin variantes) */}
            {inCart && !isOut && !product.hasVariants && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary whitespace-nowrap">
                {inCart.quantity} en carrito
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function CartPanel({
  variant = "desktop",
  onClose,
  cart,
  cartItemCount,
  clients,
  selectedClientId,
  onClientIdChange,
  discountType,
  onDiscountTypeChange,
  discountValue,
  onDiscountValueChange,
  paymentMethod,
  onPaymentMethodChange,
  subtotal,
  discount,
  total,
  submitting,
  onConfirmSale,
  onClearCart,
  onUpdateQuantity,
  onRemoveFromCart,
}) {
  return (
    <div className="flex flex-col h-full w-full">
      {/* Header fijo */}
      <div className={`shrink-0 flex items-center justify-between border-b border-border ${
        variant === "sheet" ? "px-4 py-3.5" : "px-5 py-4"
      }`}>
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-gray-500" />
          <h2 className="text-sm font-semibold text-gray-800">Carrito</h2>
          {cartItemCount > 0 && (
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
              {cartItemCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {cart.length > 0 && (
            <button onClick={onClearCart} className="text-xs font-medium text-red-500 hover:text-red-600">
              Vaciar
            </button>
          )}
          {onClose && (
            <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Lista de items con scroll interno */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-white">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ShoppingCart className="h-10 w-10 text-gray-200" />
            <p className="mt-3 text-sm text-gray-400">Carrito vacío</p>
            <p className="text-xs text-gray-300">Buscá productos y agregalos acá</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {cart.map((item) => (
              <li key={`${item.productId}-${item.variantId || 'no-variant'}`} className="px-3 py-3 sm:px-5 sm:py-4">
                
                {/* Fila superior: Nombre completo + Botón eliminar */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="font-semibold text-slate-800 text-sm leading-snug flex-1">
                    {item.name}
                  </h4>
                  <button
                    onClick={() => onRemoveFromCart(item.productId, item.variantId)}
                    className="shrink-0 flex h-7 w-7 items-center justify-center rounded-lg text-gray-300 transition-colors hover:bg-red-50 hover:text-red-500 sm:h-8 sm:w-8"
                  >
                    <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                </div>

                {/* Fila inferior: Variante + Precio c/u | Controles + Subtotal */}
                <div className="flex items-center justify-between gap-2">
                  
                  {/* Izquierda: Variante y precio unitario */}
                  <div className="flex-1 min-w-0">
                    {item.variantName && (
                      <p className="text-xs text-primary font-medium truncate">
                        {item.variantName}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-0.5">
                      {formatCurrency(item.unitPrice)} c/u
                    </p>
                  </div>

                  {/* Derecha: Controles de cantidad y subtotal */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex items-center gap-0.5 sm:gap-1">
                      <button
                        onClick={() => onUpdateQuantity(item.productId, -1, item.variantId)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 sm:h-8 sm:w-8"
                        >
                          <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        </button>
                        <span className="flex h-7 min-w-[28px] items-center justify-center text-xs font-semibold text-gray-800 sm:h-8 sm:min-w-[36px] sm:text-sm">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.productId, 1, item.variantId)}
                          disabled={item.quantity >= item.maxStock}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                        >
                          <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                      
                      <div className="text-right min-w-[70px] sm:min-w-[80px]">
                        <p className="text-sm font-semibold text-gray-800 whitespace-nowrap">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>

                  </div>
                </li>
              ))}
            </ul>
          )}
      </div>

      {/* Zona de cobro fija abajo - COMPACTADA */}
      {cart.length > 0 && (
        <div className="shrink-0 border-t border-border bg-white px-3 py-2.5 space-y-2">
            
            {/* Cliente y Descuento lado a lado */}
            <div className="flex items-start gap-2">
              
              {/* Selector de Cliente */}
              <div className="min-w-0 flex-1">
                <label className="block text-xs font-medium text-gray-500 mb-0.5">Cliente</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => onClientIdChange(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-800 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Cliente general</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Selector de Descuento */}
              <div className={discountType === "none" ? "w-28 shrink-0" : "w-40 shrink-0"}>
                <label className="block text-xs font-medium text-gray-500 mb-0.5">Descuento</label>
                <div className="flex gap-1.5">
                  <select
                    value={discountType}
                    onChange={(e) => onDiscountTypeChange(e.target.value)}
                    className={`${discountType === "none" ? "w-full" : "w-[66px] shrink-0"} rounded-lg border border-gray-200 px-2 py-1.5 text-sm text-gray-700 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20`}
                  >
                    <option value="none">Sin desc.</option>
                    <option value="percentage">%</option>
                    <option value="fixed">Fijo</option>
                  </select>
                  {discountType !== "none" && (
                    <div className="relative min-w-0 flex-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={discountValue}
                        onChange={(e) => onDiscountValueChange(e.target.value)}
                        placeholder={discountType === "percentage" ? "10" : "5000"}
                        className="w-full rounded-lg border border-gray-200 px-2 py-1.5 pr-6 text-sm text-gray-800 placeholder-gray-400 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-gray-400">
                        {discountType === "percentage" ? "%" : "Gs"}
                      </span>
                    </div>
                  )}
                </div>
                {discount > 0 && (
                  <p className="mt-0.5 text-right text-[11px] text-emerald-600 font-medium">
                    -{formatCurrency(discount)}
                  </p>
                )}
              </div>
            </div>

            {/* Método de pago */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-0.5">
                Método de pago
                <span className="ml-1.5 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-400">
                  F3
                </span>
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => onPaymentMethodChange("cash")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-sm font-medium transition-all ${
                    paymentMethod === "cash"
                      ? "border-primary bg-primary-light text-primary"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  <Banknote className="h-4 w-4" />
                  Efectivo
                </button>
                <button
                  onClick={() => onPaymentMethodChange("transfer")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-sm font-medium transition-all ${
                    paymentMethod === "transfer"
                      ? "border-primary bg-primary-light text-primary"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  <CreditCard className="h-4 w-4" />
                  Transf.
                </button>
              </div>
            </div>

            {/* Resumen de totales compacto */}
            <div className="rounded-lg bg-gray-50 p-2 space-y-1">
              {discount > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Subtotal</span>
                    <span className="text-gray-800 font-medium">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Descuento</span>
                    <span className="text-red-500 font-medium">-{formatCurrency(discount)}</span>
                  </div>
                </>
              )}
              <div className={`flex items-center justify-between ${discount > 0 ? 'border-t border-gray-200 pt-1' : ''}`}>
                <span className="text-sm font-bold text-gray-800">Total</span>
                <span className="text-base font-bold text-primary whitespace-nowrap">{formatCurrency(total)}</span>
              </div>
            </div>

            {/* Botón confirmar compacto */}
            <button
              onClick={onConfirmSale}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Registrando...
                </>
              ) : (
                <>
                  <Check className="h-5 w-5" />
                  Confirmar venta — {formatCurrency(total)}
                  <span className="ml-auto rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-medium">
                    Enter
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  }

export default function Ventas() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const searchRef = useRef(null);
  const sheetRef = useRef(null);
  const desktopCartRef = useRef(null);
  const categoryScrollRef = useRef(null);
  const categoryBtnRefs = useRef({});

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [discountType, setDiscountType] = useState("none");
  const [discountValue, setDiscountValue] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [selectedClientId, setSelectedClientId] = useState("");
  const [clients, setClients] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(36);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [variantModalProduct, setVariantModalProduct] = useState(null);
  const [salesStats, setSalesStats] = useState({});
  const [loadingStats, setLoadingStats] = useState(false);
  const [cashSession, setCashSession] = useState(null);
  const [pendingSession, setPendingSession] = useState(null);
  const [loadingCash, setLoadingCash] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkCash() {
      try {
        const { activeSession, pendingSession: pending } = await getCashStatus();
        if (active) {
          setCashSession(activeSession);
          setPendingSession(pending);
        }
      } catch {
        // silent
      } finally {
        if (active) setLoadingCash(false);
      }
    }
    checkCash();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    getCategories()
      .then((cats) => setCategories(cats.filter((c) => c.status === "active")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    clientService.getClients()
      .then(setClients)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeCategory !== "best-sellers") return;
    let active = true;
    async function loadSalesStats() {
      setLoadingStats(true);
      try {
        const stats = await getSalesStats(30); // Últimos 30 días (cacheado en memoria)
        if (active) setSalesStats(stats);
      } catch (error) {
        console.error("Error cargando estadísticas:", error);
      } finally {
        if (active) setLoadingStats(false);
      }
    }
    loadSalesStats();
    return () => {
      active = false;
    };
  }, [activeCategory]);

  useEffect(() => {
    if (cartOpen && sheetRef.current) {
      sheetRef.current.scrollTop = 0;
    }
  }, [cartOpen]);

  const activeCategories = useMemo(() => {
    const activeCatIds = new Set(
      products
        .filter((p) => p.status === "active" && p.categoryId)
        .map((p) => p.categoryId),
    );
    return categories.filter((cat) => activeCatIds.has(cat.id));
  }, [categories, products]);

  const categoryTabs = useMemo(
    () => ["all", "best-sellers", ...activeCategories.map((c) => c.id)],
    [activeCategories],
  );

  const updateCategoryScrollButtons = useCallback(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateCategoryScrollButtons();
    window.addEventListener("resize", updateCategoryScrollButtons);
    return () => window.removeEventListener("resize", updateCategoryScrollButtons);
  }, [activeCategories.length, updateCategoryScrollButtons]);

  useEffect(() => {
    const btn = categoryBtnRefs.current[activeCategory];
    if (btn) {
      btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeCategory]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => p.status === "active");

    // Filtro por categoría (excepto "best-sellers")
    if (activeCategory !== "all" && activeCategory !== "best-sellers") {
      result = result.filter((p) => p.categoryId === activeCategory);
    }

    // Filtro por búsqueda
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q) ||
          q.split(" ").every((w) => p.name.toLowerCase().includes(w))
      );
    }

    // Ordenar por más vendidos si está activo ese filtro
    if (activeCategory === "best-sellers") {
      result = result.sort((a, b) => {
        const soldA = salesStats[a.id] || 0;
        const soldB = salesStats[b.id] || 0;
        return soldB - soldA; // Mayor a menor
      });
    }

    return result;
  }, [products, search, activeCategory, salesStats]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );

  function addToCart(product) {
    // Si el producto tiene variantes, abrir modal de selección
    if (product.hasVariants && product.variants && product.variants.length > 0) {
      setVariantModalProduct(product);
      return;
    }

    // Producto sin variantes: agregar directamente
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id && !item.variantId);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && !item.variantId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku || "",
          unitPrice: product.salePrice,
          quantity: 1,
          maxStock: product.stock,
          variantId: null,
          variantName: null,
        },
      ];
    });
  }

  function addVariantToCart(variant, quantity = 1) {
    const product = variantModalProduct;
    if (!product || !variant) return;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.productId === product.id && item.variantId === variant.id
      );
      
      if (existing) {
        // Ya existe esa variante en el carrito, sumar cantidad
        return prev.map((item) => {
          if (item.productId === product.id && item.variantId === variant.id) {
            const newQuantity = item.quantity + quantity;
            if (newQuantity > item.maxStock) {
              toast.error(`Stock disponible para ${variant.size}-${variant.color}: ${item.maxStock}`);
              return item;
            }
            return { ...item, quantity: newQuantity };
          }
          return item;
        });
      }
      
      // Agregar nueva variante al carrito
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: variant.sku || product.sku || "",
          unitPrice: product.salePrice,
          quantity: quantity,
          maxStock: variant.stock,
          variantId: variant.id,
          variantName: `${variant.size} - ${variant.color}`,
        },
      ];
    });
  }

  function updateQuantity(productId, delta, variantId = null) {
    setCart((prev) =>
      prev
        .map((item) => {
          // Comparar productId y variantId
          if (item.productId !== productId) return item;
          if (item.variantId !== variantId) return item;
          
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (next > item.maxStock) {
            toast.error(`Stock disponible: ${item.maxStock}`);
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter(Boolean)
    );
  }

  function removeFromCart(productId, variantId = null) {
    setCart((prev) => 
      prev.filter((item) => {
        if (item.productId !== productId) return true;
        if (item.variantId !== variantId) return false;
        return false;
      })
    );
  }

  function clearCart() {
    setCart([]);
    setDiscountType("none");
    setDiscountValue("");
    setSelectedClientId("");
    setCartOpen(false);
  }

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const discount = useMemo(
    () => calculateDiscount(subtotal, discountType, discountValue),
    [subtotal, discountType, discountValue]
  );

  const total = subtotal - discount;
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const selectedClient = clients.find((c) => c.id === selectedClientId);
  const clientName = selectedClient?.name || "";

  const handleConfirmSale = useCallback(async () => {
    if (!cashSession) {
      toast.error("Abrí la caja para empezar a vender");
      return;
    }
    if (cart.length === 0) {
      toast.error("Agregá productos al carrito");
      return;
    }
    setSubmitting(true);
    try {
      await orderService.createOrder({
        items: cart.map(({ productId, name, sku, unitPrice, quantity, variantId, variantName }) => ({
          productId, 
          name, 
          sku, 
          unitPrice, 
          quantity,
          subtotal: unitPrice * quantity,
          variantId: variantId || null,
          variantName: variantName || null,
        })),
        subtotal,
        discountType: discountType === "none" ? null : discountType,
        discountValue: discountType === "none" ? 0 : parseFloat(discountValue) || 0,
        discount, total, paymentMethod,
        clientId: selectedClientId || null,
        clientName: clientName || null,
        userId: user.uid,
        cashSessionId: cashSession.id,
      });
      toast.success(`Venta registrada — Total: ${formatCurrency(total)}`);
      clearCart();
      setSearch("");
      searchRef.current?.focus();
    } catch (err) {
      const msg = err.message || "";
      if (msg.startsWith("INSUFFICIENT_STOCK:")) {
        const parts = msg.split(":");
        toast.error(`Stock insuficiente para "${parts[2] || parts[1]}"`);
      } else if (msg === "EMPTY_ORDER") {
        toast.error("El carrito está vacío");
      } else {
        console.error("Error al registrar venta:", err);
        toast.error("Error al registrar la venta");
      }
    } finally {
      setSubmitting(false);
    }
  }, [cashSession, cart, subtotal, discountType, discountValue, discount, total, paymentMethod, selectedClientId, clientName, user.uid]);

  // ─── Keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    function handleKeyDown(e) {
      // Escape: Cerrar carrito móvil
      if (e.key === "Escape") {
        setCartOpen(false);
        return;
      }

      // F2: Enfocar buscador de productos
      if (e.key === "F2") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        toast.success("Buscador enfocado", { duration: 1500, icon: "🔍" });
        return;
      }

      // F3: Alternar método de pago
      if (e.key === "F3") {
        e.preventDefault();
        const currentMethod = paymentMethod;
        const newMethod = currentMethod === "cash" ? "transfer" : "cash";
        setPaymentMethod(newMethod);
        toast.success(
          newMethod === "cash" ? "💵 Efectivo" : "💳 Transferencia",
          { duration: 1500 }
        );
        return;
      }

      // Flechas izquierda / derecha: mover selección de categoría sin mouse
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const target = e.target;
        const isEditingText =
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          (target.tagName === "INPUT" && (target.value || "").length > 0);

        if (!isEditingText && !variantModalProduct && !cartOpen && categoryTabs.length > 0) {
          e.preventDefault();
          const currentIdx = categoryTabs.indexOf(activeCategory);
          const safeIdx = currentIdx === -1 ? 0 : currentIdx;
          const nextIdx =
            e.key === "ArrowRight"
              ? (safeIdx + 1) % categoryTabs.length
              : (safeIdx - 1 + categoryTabs.length) % categoryTabs.length;
          setActiveCategory(categoryTabs[nextIdx]);
          setVisibleCount(36);
          return;
        }
      }

      // Enter: Confirmar venta (solo si hay productos en el carrito)
      if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        // Verificar que no estemos en un input de texto o textarea
        const target = e.target;
        if (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT"
        ) {
          return;
        }

        if (cart.length > 0 && !submitting) {
          e.preventDefault();
          handleConfirmSale();
        }
        return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cart.length, submitting, handleConfirmSale, paymentMethod, categoryTabs, activeCategory, variantModalProduct, cartOpen]);

  // ─── Loading ───────────────────────────────────────────────
  if (loading || loadingCash) {
    return (
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1 space-y-4">
            <div className="h-12 animate-pulse rounded-xl bg-gray-100" />
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-8 w-20 animate-pulse rounded-full bg-gray-100" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          </div>
          <div className="hidden md:block md:w-80 xl:w-96 h-96 animate-pulse rounded-xl bg-gray-100" />
        </div>
      </div>
    );
  }

  // ─── Caja cerrada ──────────────────────────────────────────
  if (!cashSession) {
    return (
      <div className="mx-auto max-w-lg py-12 px-4">
        <div className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-border sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
            <Wallet className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-gray-900">
            Abrí la caja para empezar a vender
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Para registrar ventas del día necesitás iniciar la caja con el monto de apertura.
          </p>
          {pendingSession && (
            <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-left text-xs text-amber-800 ring-1 ring-amber-200">
              <p className="font-semibold">Caja anterior pendiente de cierre</p>
              <p className="mt-0.5 text-amber-700">
                La caja del {pendingSession.dateKey} quedó abierta sin arqueo. Podés revisarla o cerrarla desde Caja.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate("/admin/caja")}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
          >
            <Wallet className="h-4 w-4" />
            Ir a abrir caja
          </button>
        </div>
      </div>
    );
  }

  // ─── Render ────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">

        {/* ── Panel izquierdo: productos ── */}
        <div className="flex-1 min-w-0 space-y-4 pb-28 lg:pb-0">

          {/* Buscador sticky en desktop */}
          <div className="lg:sticky lg:top-0 lg:z-10 lg:bg-background-secondary lg:pb-2 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 sm:left-3.5 sm:h-5 sm:w-5" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(36);
                }}
                placeholder="Buscar producto por nombre o SKU..."
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-16 text-sm text-gray-800 placeholder-gray-400 shadow-sm transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:py-4 sm:pl-12 sm:text-base"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-400 sm:text-xs">
                F2
              </span>
            </div>

            {/* Chips de categoría con botones ‹ › en PC */}
            {activeCategories.length > 0 && (
              <div className="relative flex items-center gap-1.5">
                {canScrollLeft && (
                  <button
                    type="button"
                    onClick={() =>
                      categoryScrollRef.current?.scrollBy({ left: -220, behavior: "smooth" })
                    }
                    aria-label="Desplazar categorías a la izquierda"
                    className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}

                <div
                  ref={categoryScrollRef}
                  onScroll={updateCategoryScrollButtons}
                  className="flex flex-1 gap-1.5 overflow-x-auto pb-1 scrollbar-none scroll-smooth"
                >
                  <button
                    ref={(el) => {
                      categoryBtnRefs.current["all"] = el;
                    }}
                    onClick={() => {
                      setActiveCategory("all");
                      setVisibleCount(36);
                    }}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap sm:px-3.5 sm:py-1.5 ${
                      activeCategory === "all"
                        ? "bg-primary-light text-primary border border-primary/30"
                        : "bg-white border border-gray-200 text-gray-600 hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    Todos
                  </button>
                  
                  {/* Chip Más vendidos */}
                  <button
                    ref={(el) => {
                      categoryBtnRefs.current["best-sellers"] = el;
                    }}
                    onClick={() => {
                      setActiveCategory("best-sellers");
                      setVisibleCount(36);
                    }}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap sm:px-3.5 sm:py-1.5 ${
                      activeCategory === "best-sellers"
                        ? "bg-amber-50 text-amber-700 border border-amber-300"
                        : "bg-white border border-gray-200 text-gray-600 hover:border-amber-300 hover:text-amber-600"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      ★ Más vendidos
                      {loadingStats && (
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                      )}
                    </span>
                  </button>

                  {activeCategories.map((cat) => (
                    <button
                      key={cat.id}
                      ref={(el) => {
                        categoryBtnRefs.current[cat.id] = el;
                      }}
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setVisibleCount(36);
                      }}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap sm:px-3.5 sm:py-1.5 ${
                        activeCategory === cat.id
                          ? "bg-primary text-white"
                          : "bg-white border border-gray-200 text-gray-600 hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                {canScrollRight && (
                  <button
                    type="button"
                    onClick={() =>
                      categoryScrollRef.current?.scrollBy({ left: 220, behavior: "smooth" })
                    }
                    aria-label="Desplazar categorías a la derecha"
                    className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Grid de productos */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} cart={cart} onAddToCart={addToCart} />
            ))}
          </div>

          {filteredProducts.length > visibleCount && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 36)}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
              >
                Mostrar más ({filteredProducts.length - visibleCount} restantes)
              </button>
            </div>
          )}

          {filteredProducts.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl bg-white py-16 text-center shadow-sm ring-1 ring-border">
              {activeCategory === "best-sellers" ? (
                <>
                  <TrendingUp className="h-12 w-12 text-amber-300" />
                  <p className="mt-3 text-sm font-medium text-gray-700">Aún no hay suficientes ventas</p>
                  <p className="mt-1 text-xs text-gray-400">Los productos más vendidos aparecerán aquí</p>
                </>
              ) : (
                <>
                  <Package className="h-12 w-12 text-gray-300" />
                  <p className="mt-3 text-sm text-gray-500">
                    {search.trim() || activeCategory !== "all"
                      ? "No se encontraron productos activos"
                      : "No hay productos activos disponibles"}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Panel carrito — laptop/desktop ── */}
        <div className="hidden lg:block lg:w-80 xl:w-96 shrink-0">
        <div className="sticky top-0 flex flex-col rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_rgba(0,0,0,0.1)] ring-1 ring-gray-200/80 h-[calc(100vh-8rem)] overflow-hidden">
          <CartPanel
            variant="desktop"
            cart={cart}
            cartItemCount={cartItemCount}
            clients={clients}
            selectedClientId={selectedClientId}
            onClientIdChange={setSelectedClientId}
            discountType={discountType}
            onDiscountTypeChange={setDiscountType}
            discountValue={discountValue}
            onDiscountValueChange={setDiscountValue}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            subtotal={subtotal}
            discount={discount}
            total={total}
            submitting={submitting}
            onConfirmSale={handleConfirmSale}
            onClearCart={clearCart}
            onUpdateQuantity={updateQuantity}
            onRemoveFromCart={removeFromCart}
          />
        </div>
        </div>
      </div>

      {/* ── Mobile: Bottom bar flotante ── */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200 bg-white px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.1)] lg:hidden sm:px-4 sm:py-3">
          <button
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.98] sm:px-5 sm:py-3.5"
          >
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] font-bold text-primary">
                  {cartItemCount}
                </span>
              </div>
              <span>Ver carrito</span>
            </div>
            <span>{formatCurrency(total)}</span>
          </button>
        </div>
      )}

      {/* ── Mobile/Tablet: Bottom sheet ── */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div
            ref={sheetRef}
            className="absolute bottom-0 left-0 right-0 flex max-h-[88vh] flex-col rounded-t-2xl bg-white shadow-2xl animate-slide-up overflow-hidden"
          >
            <div className="flex shrink-0 justify-center pt-2 pb-0">
              <div className="h-1 w-10 rounded-full bg-gray-300" />
            </div>
            {/* flex-1 min-h-0: garantiza que h-full dentro de CartPanel resuelva a altura acotada */}
            <div className="flex flex-col flex-1 min-h-0">
              <CartPanel
                variant="sheet"
                onClose={() => setCartOpen(false)}
                cart={cart}
                cartItemCount={cartItemCount}
                clients={clients}
                selectedClientId={selectedClientId}
                onClientIdChange={setSelectedClientId}
                discountType={discountType}
                onDiscountTypeChange={setDiscountType}
                discountValue={discountValue}
                onDiscountValueChange={setDiscountValue}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                subtotal={subtotal}
                discount={discount}
                total={total}
                submitting={submitting}
                onConfirmSale={handleConfirmSale}
                onClearCart={clearCart}
                onUpdateQuantity={updateQuantity}
                onRemoveFromCart={removeFromCart}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Modal de selección de variantes ── */}
      {variantModalProduct && (
        <VariantSelectorModal
          product={variantModalProduct}
          onSelect={addVariantToCart}
          onClose={() => setVariantModalProduct(null)}
        />
      )}

      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.25s ease-out;
        }
        .scrollbar-none::-webkit-scrollbar { display: none; }
        .scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
