import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  runTransaction,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { uploadImage as cloudinaryUpload } from "./cloudinary";
import { deleteImage as cloudinaryDelete } from "./cloudinary";
import { validateProduct } from "../utils/productValidation";
import { getCategoryPrefix } from "../utils/skuUtils";
import { getCategories } from "./categoryService";

const COLLECTION = "products";

export async function getProducts() {
  const q = query(collection(db, COLLECTION), orderBy("name", "asc"));
  const snapshot = await getDocs(q);
  const categories = await getCategories();
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    categoryName: catMap[doc.data().categoryId] || "Sin categoría",
  }));
}

export function subscribeToProducts(onData, onError) {
  const q = query(collection(db, COLLECTION), orderBy("name", "asc"));
  return onSnapshot(
    q,
    async (snapshot) => {
      try {
        const categories = await getCategories();
        const catMap = Object.fromEntries(categories.map((c) => [c.id, c.name]));
        const products = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          categoryName: catMap[doc.data().categoryId] || "Sin categoría",
        }));
        onData(products);
      } catch (err) {
        if (onError) onError(err);
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function getProductById(id) {
  const snap = await getDoc(doc(db, COLLECTION, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createProduct(data, userId) {
  const categories = await getCategories();
  const { valid, errors, sanitized } = validateProduct(data, categories);
  if (!valid) throw new ValidationError(errors);

  const duplicate = await checkDuplicateInCategory(sanitized.name, sanitized.categoryId);
  if (duplicate) throw new Error("DUPLICATE_PRODUCT");

  if (sanitized.sku) {
    const skuExists = await checkSkuExists(sanitized.sku);
    if (skuExists) throw new Error("DUPLICATE_SKU");
  }

  const docRef = await addDoc(collection(db, COLLECTION), {
    ...sanitized,
    images: data.images || [],
    hasVariants: data.hasVariants || false,
    variants: data.variants || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userId,
    updatedBy: userId,
  });

  return { id: docRef.id, ...sanitized };
}

export async function updateProduct(id, data, userId) {
  const categories = await getCategories();
  const { valid, errors, sanitized } = validateProduct(data, categories);
  if (!valid) throw new ValidationError(errors);

  const duplicate = await checkDuplicateInCategory(sanitized.name, sanitized.categoryId, id);
  if (duplicate) throw new Error("DUPLICATE_PRODUCT");

  if (sanitized.sku) {
    const skuExists = await checkSkuExists(sanitized.sku, id);
    if (skuExists) throw new Error("DUPLICATE_SKU");
  }

  await updateDoc(doc(db, COLLECTION, id), {
    ...sanitized,
    images: data.images || [],
    hasVariants: data.hasVariants || false,
    variants: data.variants || [],
    updatedAt: serverTimestamp(),
    updatedBy: userId,
  });
}

export async function toggleProductStatus(id, newStatus, userId) {
  if (newStatus !== "active" && newStatus !== "inactive") {
    throw new Error("INVALID_STATUS");
  }
  await updateDoc(doc(db, COLLECTION, id), {
    status: newStatus,
    updatedAt: serverTimestamp(),
    updatedBy: userId,
  });
}

export async function duplicateProduct(id, userId) {
  const original = await getProductById(id);
  if (!original) throw new Error("NOT_FOUND");

  const {
    name,
    description,
    categoryId,
    sku,
    purchasePrice,
    salePrice,
    minimumStock,
    images,
  } = original;

  let newName = name + " (copia)";
  let counter = 1;
  while (await checkDuplicateInCategory(newName, categoryId)) {
    counter++;
    newName = `${name} (copia ${counter})`;
  }

  const docRef = await addDoc(collection(db, COLLECTION), {
    name: newName,
    description: description || "",
    categoryId,
    sku: sku ? sku + "-COPY" : "",
    purchasePrice,
    salePrice,
    stock: 0,
    minimumStock,
    status: "inactive",
    images: images || [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: userId,
    updatedBy: userId,
  });

  return { id: docRef.id };
}

export async function deleteProduct(id) {
  const product = await getProductById(id);
  if (product?.images?.length) {
    await Promise.allSettled(
      product.images.map(async (img) => {
        const publicId = typeof img === "object" && img?.publicId ? img.publicId : null;
        if (publicId) {
          try {
            await cloudinaryDelete(publicId);
          } catch {
            // backend de eliminación aún no implementado
          }
        }
      })
    );
  }
  await deleteDoc(doc(db, COLLECTION, id));
}

export async function checkStockAvailability(productId, quantity, variantId = null) {
  const product = await getProductById(productId);
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  
  // Si el producto tiene variantes, verificar stock de la variante específica
  if (product.hasVariants && product.variants && variantId) {
    const variant = product.variants.find(v => v.id === variantId);
    if (!variant) throw new Error("VARIANT_NOT_FOUND");
    if (variant.stock < quantity) throw new Error("INSUFFICIENT_STOCK");
    return true;
  }
  
  // Producto sin variantes: verificar stock general
  if (product.stock < quantity) throw new Error("INSUFFICIENT_STOCK");
  return true;
}

export async function decrementStock(productId, quantity, userId, variantId = null) {
  if (quantity <= 0) throw new Error("INVALID_QUANTITY");

  const productRef = doc(db, COLLECTION, productId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(productRef);
    if (!snap.exists()) throw new Error("PRODUCT_NOT_FOUND");

    const productData = snap.data();
    
    // Si tiene variantes, decrementar stock de la variante específica
    if (productData.hasVariants && productData.variants && variantId) {
      const variants = productData.variants || [];
      const variantIndex = variants.findIndex(v => v.id === variantId);
      
      if (variantIndex === -1) throw new Error("VARIANT_NOT_FOUND");
      
      const variant = variants[variantIndex];
      if (variant.stock < quantity) throw new Error("INSUFFICIENT_STOCK");
      
      // Actualizar stock de la variante
      const updatedVariants = [...variants];
      updatedVariants[variantIndex] = {
        ...variant,
        stock: variant.stock - quantity
      };
      
      // Calcular nuevo stock total
      const totalStock = updatedVariants.reduce((sum, v) => sum + v.stock, 0);
      
      transaction.update(productRef, {
        variants: updatedVariants,
        stock: totalStock,
        updatedAt: serverTimestamp(),
        updatedBy: userId,
      });
    } else {
      // Producto sin variantes: decrementar stock general
      const currentStock = productData.stock ?? 0;
      if (currentStock < quantity) throw new Error("INSUFFICIENT_STOCK");

      transaction.update(productRef, {
        stock: currentStock - quantity,
        updatedAt: serverTimestamp(),
        updatedBy: userId,
      });
    }
  });
}

export async function uploadImage(file) {
  return cloudinaryUpload(file);
}

export async function deleteImage(publicId) {
  return cloudinaryDelete(publicId);
}

export async function getNextSkuNumber(prefix) {
  const q = query(
    collection(db, COLLECTION),
    where("sku", ">=", `${prefix}-`),
    where("sku", "<", `${prefix}-\uffff`)
  );
  const snapshot = await getDocs(q);
  let max = 0;
  snapshot.docs.forEach((doc) => {
    const sku = doc.data().sku || "";
    const parts = sku.split("-");
    const num = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(num) && num > max) max = num;
  });
  return max + 1;
}

export async function generateSku(categoryName) {
  const prefix = getCategoryPrefix(categoryName);
  const nextNum = await getNextSkuNumber(prefix);
  return `${prefix}-${String(nextNum).padStart(4, "0")}`;
}

async function checkDuplicateInCategory(name, categoryId, excludeId) {
  const q = query(
    collection(db, COLLECTION),
    where("categoryId", "==", categoryId)
  );
  const snapshot = await getDocs(q);
  const normalized = name.toLowerCase().trim();
  return snapshot.docs.some((d) => {
    if (excludeId && d.id === excludeId) return false;
    return (d.data().name || "").toLowerCase().trim() === normalized;
  });
}

async function checkSkuExists(sku, excludeId) {
  const q = query(collection(db, COLLECTION), where("sku", "==", sku));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return false;
  if (excludeId) return snapshot.docs.some((d) => d.id !== excludeId);
  return true;
}

/**
 * Actualizar stock de un producto (con o sin variantes)
 * @param {string} productId - ID del producto
 * @param {number|null} newStock - Nuevo stock general (para productos sin variantes)
 * @param {Array|null} updatedVariants - Array de variantes actualizadas (para productos con variantes)
 * @param {string} userId - ID del usuario que realiza la actualización
 */
export async function updateStock(productId, newStock, updatedVariants, userId) {
  const productRef = doc(db, COLLECTION, productId);

  await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(productRef);
    if (!snap.exists()) throw new Error("PRODUCT_NOT_FOUND");

    const productData = snap.data();

    // Si el producto tiene variantes
    if (productData.hasVariants && updatedVariants) {
      // Calcular stock total sumando todas las variantes
      const totalStock = updatedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);

      transaction.update(productRef, {
        variants: updatedVariants,
        stock: totalStock,
        updatedAt: serverTimestamp(),
        updatedBy: userId,
      });
    } else {
      // Producto sin variantes: actualizar stock general
      if (newStock === null || newStock === undefined) {
        throw new Error("INVALID_STOCK");
      }
      if (newStock < 0) {
        throw new Error("NEGATIVE_STOCK");
      }

      transaction.update(productRef, {
        stock: newStock,
        updatedAt: serverTimestamp(),
        updatedBy: userId,
      });
    }
  });
}

export class ValidationError extends Error {
  constructor(errors) {
    super("VALIDATION_ERROR");
    this.name = "ValidationError";
    this.fieldErrors = errors;
  }
}
