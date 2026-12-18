import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { createMemoryCache } from "../utils/memoryCache";

const ORDERS_COLLECTION = "orders";
const statsCache = new Map();

export function invalidateSalesStatsCache() {
  statsCache.clear();
}

/**
 * Obtiene estadísticas de ventas por producto
 * @param {number} days - Número de días hacia atrás (por defecto 30)
 * @returns {Promise<Object>} Mapa { [productId]: totalUnitsVendidas }
 */
export async function getSalesStats(days = 30) {
  if (!statsCache.has(days)) {
    statsCache.set(days, createMemoryCache(3 * 60 * 1000));
  }
  return statsCache.get(days).get(async () => {
    try {
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(now.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const q = query(
      collection(db, ORDERS_COLLECTION),
      where("status", "==", "completed"),
      where("createdAt", ">=", Timestamp.fromDate(startDate)),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(q);
    
    // Mapa para acumular cantidades vendidas por producto
    const salesByProduct = {};

    snapshot.docs.forEach((doc) => {
      const order = doc.data();
      const items = order.items || [];

      items.forEach((item) => {
        const productId = item.productId;
        const quantity = item.quantity || 0;

        if (productId) {
          salesByProduct[productId] = (salesByProduct[productId] || 0) + quantity;
        }
      });
    });

    return salesByProduct;
    } catch (error) {
      console.error("Error al obtener estadísticas de ventas:", error);
      return {};
    }
  });
}

/**
 * Obtiene los N productos más vendidos con sus datos completos
 * @param {Array} products - Lista de productos disponibles
 * @param {Object} salesStats - Estadísticas de ventas { [productId]: cantidad }
 * @param {number} limit - Número máximo de productos a retornar
 * @returns {Array} Productos ordenados por ventas (mayor a menor)
 */
export function getTopSellingProducts(products, salesStats, limit = 10) {
  return products
    .filter((p) => salesStats[p.id] > 0) // Solo productos con ventas
    .sort((a, b) => {
      const soldA = salesStats[a.id] || 0;
      const soldB = salesStats[b.id] || 0;
      return soldB - soldA; // Descendente
    })
    .slice(0, limit);
}
