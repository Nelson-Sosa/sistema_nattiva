import {
  collection,
  doc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  where,
  limit,
  startAfter,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import {
  applyStockDecrement,
  applyStockReservationRelease,
  applyDeliveryStockUpdate,
  getProductRef,
} from "./stockUtils";
import { clearDashboardCache } from "./dashboardService";
import { invalidateSalesStatsCache } from "./salesStatsService";

const ORDERS_COLLECTION = "orders";
const PRODUCTS_COLLECTION = "products";
const CLIENTS_COLLECTION = "clients";

export async function createOrder({ items, subtotal, discountType, discountValue, discount, total, paymentMethod, clientId, clientName, userId, cashSessionId }) {
  if (!items || items.length === 0) throw new Error("EMPTY_ORDER");
  if (!paymentMethod) throw new Error("MISSING_PAYMENT_METHOD");
  if (total < 0) throw new Error("NEGATIVE_TOTAL");

  const ordersColRef = collection(db, ORDERS_COLLECTION);
  const orderDocRef = doc(ordersColRef);

  await runTransaction(db, async (transaction) => {
    // ── Reads first (Firestore rule) ─────────────────────────────────────
    // Agrupar items por productId para evitar lecturas/escrituras duplicadas
    const itemsByProduct = items.reduce((acc, item) => {
      if (!acc[item.productId]) acc[item.productId] = [];
      acc[item.productId].push(item);
      return acc;
    }, {});

    const uniqueProductIds = Object.keys(itemsByProduct);
    const productRefs = uniqueProductIds.map((id) => getProductRef(id));

    const productSnaps = await Promise.all(
      productRefs.map((ref) => transaction.get(ref)),
    );

    let clientSnap = null;
    if (clientId) {
      clientSnap = await transaction.get(doc(db, CLIENTS_COLLECTION, clientId));
    }

    // ── Validate stock ───────────────────────────────────────────────────
    for (let i = 0; i < uniqueProductIds.length; i++) {
      const productId = uniqueProductIds[i];
      const snap = productSnaps[i];
      const itemsForProduct = itemsByProduct[productId];
      
      if (!snap.exists()) {
        throw new Error(`PRODUCT_NOT_FOUND:${productId}`);
      }
      
      const productData = snap.data();
      
      // Validar stock para cada item de este producto
      for (const item of itemsForProduct) {
        if (productData.hasVariants && productData.variants && item.variantId) {
          const variant = productData.variants.find(v => v.id === item.variantId);
          if (!variant) {
            throw new Error(`VARIANT_NOT_FOUND:${item.productId}`);
          }
          if (variant.stock < item.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${item.productId}:${productData.name} (${variant.size} - ${variant.color})`);
          }
        } else {
          // Producto sin variantes: verificar stock general
          const currentStock = productData.stock ?? 0;
          if (currentStock < item.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${item.productId}:${productData.name}`);
          }
        }
      }
    }

    // ── Writes ───────────────────────────────────────────────────────────
    // Decrementar stock (agrupado por producto para evitar sobrescrituras)
    for (let i = 0; i < uniqueProductIds.length; i++) {
      const productId = uniqueProductIds[i];
      const snap = productSnaps[i];
      const productData = snap.data();
      const ref = productRefs[i];
      const itemsForProduct = itemsByProduct[productId];
      
      if (productData.hasVariants && productData.variants) {
        // Producto con variantes: actualizar TODAS las variantes de este producto a la vez
        const updatedVariants = [...productData.variants];
        
        // Decrementar stock de cada variante vendida
        itemsForProduct.forEach(item => {
          if (item.variantId) {
            const variantIndex = updatedVariants.findIndex(v => v.id === item.variantId);
            if (variantIndex !== -1) {
              updatedVariants[variantIndex] = {
                ...updatedVariants[variantIndex],
                stock: updatedVariants[variantIndex].stock - item.quantity
              };
            }
          }
        });
        
        // Recalcular stock total
        const totalStock = updatedVariants.reduce((sum, v) => sum + v.stock, 0);
        
        transaction.update(ref, {
          variants: updatedVariants,
          stock: totalStock,
          updatedAt: serverTimestamp(),
          updatedBy: userId,
        });
      } else {
        // Producto sin variantes: sumar todas las cantidades y decrementar una vez
        const totalQuantity = itemsForProduct.reduce((sum, item) => sum + item.quantity, 0);
        const currentStock = productData.stock ?? 0;
        
        transaction.update(ref, {
          stock: currentStock - totalQuantity,
          updatedAt: serverTimestamp(),
          updatedBy: userId,
        });
      }
    }

    const orderData = {
      items: items.map(({ productId, name, sku, quantity, unitPrice, subtotal, variantId, variantName }) => ({
        productId,
        name,
        sku: sku || "",
        quantity,
        unitPrice,
        subtotal,
        variantId: variantId || null,
        variantName: variantName || null,
      })),
      subtotal,
      discountType: discountType || null,
      discountValue: discountValue || 0,
      discount: discount || 0,
      total,
      paymentMethod,
      clientName: clientName?.trim() || null,
      status: "completed",
      // POS sales never originate from a pedido
      pedidoId: null,
      cashSessionId: cashSessionId || null,
      createdBy: userId,
      createdAt: serverTimestamp(),
    };

    if (clientId) {
      orderData.clientId = clientId;
    }

    transaction.set(orderDocRef, orderData);

    if (clientSnap?.exists()) {
      const clientData = clientSnap.data();
      const updates = {
        orderCount: (clientData.orderCount || 0) + 1,
        totalSpent: (clientData.totalSpent || 0) + total,
        lastPurchaseDate: serverTimestamp(),
      };
      if (!clientData.firstPurchaseDate) {
        updates.firstPurchaseDate = serverTimestamp();
      }
      transaction.update(doc(db, CLIENTS_COLLECTION, clientId), updates);
    }
  });

  clearDashboardCache();
  invalidateSalesStatsCache();

  return { id: orderDocRef.id };
}

export async function getOrders() {
  const q = query(collection(db, ORDERS_COLLECTION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

export async function getOrderById(id) {
  const snap = await getDoc(doc(db, ORDERS_COLLECTION, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getOrdersWithFilters({
  dateFrom,
  dateTo,
  paymentMethod,
  clientName,
  pageSize = 20,
  lastDoc = null,
} = {}) {
  const constraints = [];

  if (dateFrom) {
    const ts = dateFrom instanceof Timestamp ? dateFrom : Timestamp.fromDate(dateFrom);
    constraints.push(where("createdAt", ">=", ts));
  }
  if (dateTo) {
    const ts = dateTo instanceof Timestamp ? dateTo : Timestamp.fromDate(dateTo);
    constraints.push(where("createdAt", "<=", ts));
  }
  if (paymentMethod && paymentMethod !== "all") {
    constraints.push(where("paymentMethod", "==", paymentMethod));
  }
  if (clientName && clientName.trim()) {
    const name = clientName.trim();
    constraints.push(where("clientName", ">=", name));
    constraints.push(where("clientName", "<", name + "\uf8ff"));
    constraints.push(orderBy("clientName", "asc"));
  }

  constraints.push(orderBy("createdAt", "desc"));
  constraints.push(limit(pageSize + 1));
  if (lastDoc) constraints.push(startAfter(lastDoc));

  const q = query(collection(db, ORDERS_COLLECTION), ...constraints);
  const snapshot = await getDocs(q);

  const docs = snapshot.docs.slice(0, pageSize);
  const hasMore = snapshot.docs.length > pageSize;

  return {
    orders: docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
    hasMore,
  };
}

export async function getOrderSummary() {
  const now = new Date();

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const weekDay = now.getDay();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - (weekDay === 0 ? 6 : weekDay - 1));
  weekStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const monthQ = query(
    collection(db, ORDERS_COLLECTION),
    where("createdAt", ">=", Timestamp.fromDate(monthStart)),
    orderBy("createdAt", "desc"),
  );
  const snapshot = await getDocs(monthQ);

  const allOrders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const completed = allOrders.filter((o) => (o.status || "completed") !== "cancelled");

  const todayOrders = completed.filter((o) => {
    const d = o.createdAt?.toDate?.() || new Date(0);
    return d >= todayStart;
  });

  const weekOrders = completed.filter((o) => {
    const d = o.createdAt?.toDate?.() || new Date(0);
    return d >= weekStart;
  });

  return {
    today: {
      total: todayOrders.reduce((sum, o) => sum + (o.total || 0), 0),
      count: todayOrders.length,
    },
    week: {
      total: weekOrders.reduce((sum, o) => sum + (o.total || 0), 0),
    },
    month: {
      total: completed.reduce((sum, o) => sum + (o.total || 0), 0),
    },
  };
}

const PEDIDOS_COLLECTION = "pedidos";

export async function cancelOrder(orderId, userId) {
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);

  await runTransaction(db, async (transaction) => {
    // ── Reads first ──────────────────────────────────────────────────────
    const orderSnap = await transaction.get(orderRef);
    if (!orderSnap.exists()) throw new Error("ORDER_NOT_FOUND");

    const order = orderSnap.data();
    const currentStatus = order.status || "completed";
    if (currentStatus === "cancelled") throw new Error("ORDER_ALREADY_CANCELLED");

    // Read product snapshots for stock restoration
    const productRefs = (order.items || [])
      .filter((item) => item.productId)
      .map((item) => getProductRef(item.productId));
    const productSnaps = await Promise.all(
      productRefs.map((ref) => transaction.get(ref)),
    );

    // Read client snapshot if present
    let clientSnap = null;
    if (order.clientId) {
      clientSnap = await transaction.get(doc(db, CLIENTS_COLLECTION, order.clientId));
    }

    // If this order originated from a pedido, read that document too
    let pedidoSnap = null;
    if (order.pedidoId) {
      pedidoSnap = await transaction.get(doc(db, PEDIDOS_COLLECTION, order.pedidoId));
    }

    // ── Writes ───────────────────────────────────────────────────────────
    // Restore physical stock for each item (con soporte para variantes)
    const validItems = (order.items || []).filter((item) => item.productId);
    
    console.log("🔄 cancelOrder - Items a restaurar:", validItems);
    
    // Agrupar items por productId para evitar múltiples updates al mismo documento
    const itemsByProduct = validItems.reduce((acc, item, index) => {
      if (!acc[item.productId]) {
        acc[item.productId] = {
          items: [],
          snapIndex: index
        };
      }
      acc[item.productId].items.push(item);
      return acc;
    }, {});

    console.log("📦 Productos agrupados:", Object.keys(itemsByProduct));

    // Procesar cada producto único una sola vez
    Object.entries(itemsByProduct).forEach(([productId, { items: productItems, snapIndex }]) => {
      const snap = productSnaps[snapIndex];
      if (!snap.exists()) {
        console.log(`   ❌ Producto ${productId} no existe`);
        return;
      }
      
      const productData = snap.data();
      const ref = productRefs[snapIndex];

      console.log(`\n📋 Procesando producto ${productId}:`, {
        name: productData.name,
        hasVariants: productData.hasVariants,
        currentStock: productData.stock,
        itemsCount: productItems.length
      });

      // Si el producto tiene variantes, restaurar stock de TODAS las variantes afectadas
      if (productData.hasVariants && productData.variants) {
        console.log(`   ✅ Producto CON variantes (${productData.variants.length})`);
        
        const updatedVariants = productData.variants.map(variant => {
          // Buscar todos los items que afectan a esta variante
          const matchingItems = productItems.filter(item => item.variantId === variant.id);
          
          console.log(`      Variante ${variant.id} (${variant.size}-${variant.color}):`, {
            stockActual: variant.stock,
            matchingItems: matchingItems.length,
            cantidadARestaurar: matchingItems.reduce((sum, item) => sum + (item.quantity || 0), 0)
          });
          
          if (matchingItems.length > 0) {
            // Sumar las cantidades de todos los items que afectan esta variante
            const totalQuantityToRestore = matchingItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
            
            return {
              ...variant,
              stock: (variant.stock || 0) + totalQuantityToRestore
            };
          }
          return variant;
        });
        
        // Recalcular stock total sumando todas las variantes
        const totalStock = updatedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
        
        console.log(`   📊 Stock total recalculado: ${productData.stock} → ${totalStock}`);
        
        transaction.update(ref, {
          variants: updatedVariants,
          stock: totalStock,
          updatedAt: serverTimestamp(),
          updatedBy: userId,
        });
        console.log(`   ✅ Actualización aplicada (CON variantes)`);
      } else {
        console.log(`   ✅ Producto SIN variantes`);
        // Producto sin variantes: sumar todas las cantidades
        const totalQuantity = productItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
        
        console.log(`      Stock: ${productData.stock} + ${totalQuantity} = ${(productData.stock ?? 0) + totalQuantity}`);
        
        transaction.update(ref, {
          stock: (productData.stock ?? 0) + totalQuantity,
          updatedAt: serverTimestamp(),
          updatedBy: userId,
        });
        console.log(`   ✅ Actualización aplicada (SIN variantes)`);
      }
    });
    
    console.log("✅ Restauración de stock completada\n");

    // Mark order as cancelled
    transaction.update(orderRef, {
      status: "cancelled",
      cancelledAt: serverTimestamp(),
      cancelledBy: userId,
    });

    // Update client stats
    if (clientSnap?.exists()) {
      const clientData = clientSnap.data();
      transaction.update(doc(db, CLIENTS_COLLECTION, order.clientId), {
        orderCount: Math.max(0, (clientData.orderCount || 0) - 1),
        totalSpent: Math.max(0, (clientData.totalSpent || 0) - (order.total || 0)),
      });
    }

    // If this sale came from a pedido, mark the pedido as cancelled too.
    // stockReservado was already decremented when the pedido was delivered, so
    // we only need to restore physical stock (done above) and update the status.
    if (pedidoSnap?.exists()) {
      const pedidoData = pedidoSnap.data();
      // Only revert if the pedido was in delivered state (sanity check)
      if (pedidoData.status === "delivered") {
        transaction.update(doc(db, PEDIDOS_COLLECTION, order.pedidoId), {
          status: "cancelled",
          cancelledAt: serverTimestamp(),
          cancelledBy: userId,
          cancelReason: "sale_annulled",
        });
      }
    }
  });

  clearDashboardCache();
  invalidateSalesStatsCache();

  return { id: orderId };
}

/**
 * Eliminar una orden permanentemente (solo para órdenes anuladas)
 * @param {string} orderId - ID de la orden
 * @throws {Error} - Si la orden no está anulada o no existe
 */
export async function deleteOrder(orderId) {
  console.log("🗑️ Intentando eliminar orden:", orderId);
  
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);
  
  // Verificar que la orden existe y está anulada
  console.log("📋 Verificando orden en Firestore...");
  const orderSnap = await getDoc(orderRef);
  
  if (!orderSnap.exists()) {
    console.error("❌ Orden no encontrada:", orderId);
    throw new Error("ORDER_NOT_FOUND");
  }
  
  const order = orderSnap.data();
  console.log("✅ Orden encontrada:", { id: orderId, status: order.status });
  
  if (order.status !== "cancelled") {
    console.error("❌ Orden no está anulada. Status actual:", order.status);
    throw new Error("ORDER_NOT_CANCELLED");
  }
  
  // Eliminar la orden
  console.log("🔥 Eliminando orden de Firestore...");
  await deleteDoc(orderRef);
  console.log("✅ Orden eliminada exitosamente");
  
  clearDashboardCache();
  invalidateSalesStatsCache();
  
  return { id: orderId };
}
