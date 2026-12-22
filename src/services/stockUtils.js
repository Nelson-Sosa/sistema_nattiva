import { doc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const PRODUCTS_COLLECTION = "products";

/**
 * Applies a physical stock decrement for a list of items inside an existing
 * Firestore transaction.
 *
 * IMPORTANT: All product documents must have already been read (via
 * `transaction.get()`) before calling this function. Pass those snapshots as
 * `productSnaps` and the corresponding refs as `productRefs` in the same order
 * as `items`.
 *
 * @param {import("firebase/firestore").Transaction} transaction
 * @param {import("firebase/firestore").DocumentReference[]} productRefs
 * @param {import("firebase/firestore").DocumentSnapshot[]} productSnaps
 * @param {{ productId: string, variantId?: string, quantity: number }[]} items
 * @param {string} userId
 */
export function applyStockDecrement(transaction, productRefs, productSnaps, items, userId) {
  // Group items by productId to avoid multiple updates to the same document
  const itemsByProduct = items.reduce((acc, item, index) => {
    if (!acc[item.productId]) {
      acc[item.productId] = {
        items: [],
        snapIndex: index
      };
    }
    acc[item.productId].items.push(item);
    return acc;
  }, {});

  // Process each unique product once
  Object.entries(itemsByProduct).forEach(([productId, { items: productItems, snapIndex }]) => {
    const snap = productSnaps[snapIndex];
    const productRef = productRefs[snapIndex];
    const data = snap.data();

    // Check if product has variants
    if (data.hasVariants && data.variants?.length > 0) {
      // Update each corresponding variant
      const updatedVariants = data.variants.map(variant => {
        const matchingItem = productItems.find(item => item.variantId === variant.id);
        if (matchingItem) {
          return {
            ...variant,
            stock: (variant.stock || 0) - matchingItem.quantity
          };
        }
        return variant;
      });

      // Recalculate total stock
      const totalStock = updatedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);

      // Single update for this product
      transaction.update(productRef, {
        variants: updatedVariants,
        stock: totalStock,
        updatedAt: serverTimestamp(),
        updatedBy: userId
      });
    } else {
      // Product without variants: sum all quantities for this product
      const totalQuantity = productItems.reduce((sum, item) => sum + item.quantity, 0);
      const currentStock = data.stock ?? 0;

      transaction.update(productRef, {
        stock: currentStock - totalQuantity,
        updatedAt: serverTimestamp(),
        updatedBy: userId
      });
    }
  });
}

/**
 * Releases the stock reservation for a list of items inside an existing
 * Firestore transaction (used when a pedido is cancelled).
 *
 * @param {import("firebase/firestore").Transaction} transaction
 * @param {{ productId: string, quantity: number }[]} items
 * @param {string} userId
 */
export async function releaseStockReservation(transaction, items, userId) {
  // Reads must be done by the caller before invoking writes — this helper
  // only handles the write side. The caller must read and pass snapshots.
  // See pedidoService.cancelPedido() for the full read-then-write pattern.
  throw new Error(
    "releaseStockReservation: use applyStockReservationRelease() with pre-read snaps instead."
  );
}

/**
 * Applies the reservation release for a list of items using pre-read snapshots.
 *
 * @param {import("firebase/firestore").Transaction} transaction
 * @param {import("firebase/firestore").DocumentReference[]} productRefs
 * @param {import("firebase/firestore").DocumentSnapshot[]} productSnaps
 * @param {{ productId: string, variantId?: string, quantity: number }[]} items
 * @param {string} userId
 */
export function applyStockReservationRelease(transaction, productRefs, productSnaps, items, userId) {
  console.log("🔓 applyStockReservationRelease - Items recibidos:", items);
  
  // Group items by productId to avoid multiple updates to the same document
  const itemsByProduct = items.reduce((acc, item, index) => {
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

  // Process each unique product once
  Object.entries(itemsByProduct).forEach(([productId, { items: productItems, snapIndex }]) => {
    const snap = productSnaps[snapIndex];
    if (!snap.exists()) {
      console.log(`   ❌ Producto ${productId} no existe`);
      return;
    }
    
    const productRef = productRefs[snapIndex];
    const data = snap.data();

    // Calculate total quantity to release for this product
    const totalQuantity = productItems.reduce((sum, item) => sum + item.quantity, 0);
    const currentReserved = data.stockReservado ?? 0;

    console.log(`\n📋 Procesando producto ${productId}:`, {
      name: data.name,
      currentReserved,
      totalQuantityToRelease: totalQuantity,
      newReserved: Math.max(0, currentReserved - totalQuantity)
    });

    transaction.update(productRef, {
      stockReservado: Math.max(0, currentReserved - totalQuantity),
      updatedAt: serverTimestamp(),
      updatedBy: userId
    });
    
    console.log(`   ✅ stockReservado actualizado: ${currentReserved} → ${Math.max(0, currentReserved - totalQuantity)}`);
  });
  
  console.log("✅ Liberación de stockReservado completada\n");
}

/**
 * Applies both physical stock decrement AND reservation release atomically.
 * Used when a pedido transitions to "delivered".
 *
 * @param {import("firebase/firestore").Transaction} transaction
 * @param {import("firebase/firestore").DocumentReference[]} productRefs
 * @param {import("firebase/firestore").DocumentSnapshot[]} productSnaps
 * @param {{ productId: string, variantId?: string, quantity: number }[]} items
 * @param {string} userId
 */
export function applyDeliveryStockUpdate(transaction, productRefs, productSnaps, items, userId) {
  console.log("🔥 applyDeliveryStockUpdate - Items recibidos:", items);
  
  // Group items by productId to avoid multiple updates to the same document
  const itemsByProduct = items.reduce((acc, item, index) => {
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

  // Process each unique product once
  Object.entries(itemsByProduct).forEach(([productId, { items: productItems, snapIndex }]) => {
    const snap = productSnaps[snapIndex];
    const productRef = productRefs[snapIndex];
    const data = snap.data();

    console.log(`\n📋 Procesando producto ${productId}:`, {
      name: data.name,
      hasVariants: data.hasVariants,
      variantsCount: data.variants?.length || 0,
      currentStock: data.stock,
      currentReserved: data.stockReservado,
      itemsCount: productItems.length
    });

    // Calculate total quantity for this product
    const totalQuantity = productItems.reduce((sum, item) => sum + item.quantity, 0);
    console.log(`   Total quantity para este producto: ${totalQuantity}`);

    // Check if product has variants
    if (data.hasVariants && data.variants?.length > 0) {
      console.log(`   ✅ Producto CON variantes`);
      
      // Update each corresponding variant
      const updatedVariants = data.variants.map(variant => {
        const matchingItem = productItems.find(item => item.variantId === variant.id);
        console.log(`      Variante ${variant.id} (${variant.size}-${variant.color}):`, {
          stockActual: variant.stock,
          matchingItem: matchingItem ? `qty: ${matchingItem.quantity}` : 'NO MATCH',
          nuevoStock: matchingItem ? (variant.stock || 0) - matchingItem.quantity : variant.stock
        });
        
        if (matchingItem) {
          return {
            ...variant,
            stock: (variant.stock || 0) - matchingItem.quantity
          };
        }
        return variant;
      });

      // Recalculate total stock
      const totalStock = updatedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
      console.log(`   📊 Stock total recalculado: ${data.stock} → ${totalStock}`);

      // Single update for this product (stock decrement + reservation release)
      transaction.update(productRef, {
        variants: updatedVariants,
        stock: totalStock,
        stockReservado: Math.max(0, (data.stockReservado || 0) - totalQuantity),
        updatedAt: serverTimestamp(),
        updatedBy: userId
      });
      console.log(`   ✅ Actualización aplicada (CON variantes)`);
    } else {
      console.log(`   ✅ Producto SIN variantes`);
      const currentStock = data.stock ?? 0;
      const currentReserved = data.stockReservado ?? 0;

      console.log(`      Stock: ${currentStock} - ${totalQuantity} = ${currentStock - totalQuantity}`);
      console.log(`      Reservado: ${currentReserved} - ${totalQuantity} = ${Math.max(0, currentReserved - totalQuantity)}`);

      transaction.update(productRef, {
        stock: currentStock - totalQuantity,
        stockReservado: Math.max(0, currentReserved - totalQuantity),
        updatedAt: serverTimestamp(),
        updatedBy: userId
      });
      console.log(`   ✅ Actualización aplicada (SIN variantes)`);
    }
  });
  
  console.log("✅ applyDeliveryStockUpdate completado\n");
}

/**
 * Returns a product document reference.
 * Convenience helper so callers don't need to import `doc` and `db` directly.
 */
export function getProductRef(productId) {
  return doc(db, PRODUCTS_COLLECTION, productId);
}
