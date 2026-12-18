import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  where,
  limit,
  Timestamp,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import { clearDashboardCache } from "./dashboardService";
import { getActiveCashSession } from "./cajaService";
import { createMemoryCache } from "../utils/memoryCache";

const COLLECTION = "gastos_operativos";
const gastosCache = createMemoryCache(2 * 60 * 1000);

export function validateGasto(data) {
  const errors = {};

  const nombre = (data.nombreGasto || "").trim();
  if (!nombre) errors.nombreGasto = "El nombre del gasto es obligatorio";

  const monto = Number(data.monto);
  if (!data.monto || isNaN(monto) || monto <= 0) errors.monto = "El monto debe ser un número positivo";

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      nombreGasto: nombre,
      monto: Math.round(monto),
      fecha: data.fecha || new Date(),
      paymentSource: data.paymentSource === "caja" ? "caja" : "externo",
    },
  };
}

export async function createGasto(data) {
  const { valid, errors, sanitized } = validateGasto(data);
  if (!valid) throw new Error("VALIDATION_ERROR");

  let cashSessionId = data.cashSessionId || null;
  if (sanitized.paymentSource === "caja" && !cashSessionId) {
    const activeSession = await getActiveCashSession();
    if (!activeSession) {
      throw new Error("NO_OPEN_CASH_SESSION");
    }
    cashSessionId = activeSession.id;
  }

  const docRef = await addDoc(collection(db, COLLECTION), {
    nombreGasto: sanitized.nombreGasto,
    monto: sanitized.monto,
    paymentSource: sanitized.paymentSource,
    cashSessionId: sanitized.paymentSource === "caja" ? cashSessionId : null,
    fecha: Timestamp.fromDate(new Date(sanitized.fecha)),
    createdAt: Timestamp.fromDate(new Date()),
  });

  clearDashboardCache();
  gastosCache.invalidate();

  return { id: docRef.id };
}

export async function updateGasto(id, data) {
  const { valid, sanitized } = validateGasto(data);
  if (!valid) throw new Error("VALIDATION_ERROR");

  let cashSessionId = null;
  if (sanitized.paymentSource === "caja") {
    cashSessionId = data.existingCashSessionId || null;
    if (!cashSessionId) {
      const activeSession = await getActiveCashSession();
      if (!activeSession) {
        throw new Error("NO_OPEN_CASH_SESSION");
      }
      cashSessionId = activeSession.id;
    }
  }

  await updateDoc(doc(db, COLLECTION, id), {
    nombreGasto: sanitized.nombreGasto,
    monto: sanitized.monto,
    paymentSource: sanitized.paymentSource,
    cashSessionId,
    updatedAt: Timestamp.fromDate(new Date()),
  });

  clearDashboardCache();
  gastosCache.invalidate();
}

export async function deleteGasto(id) {
  await deleteDoc(doc(db, COLLECTION, id));
  clearDashboardCache();
  gastosCache.invalidate();
}

export async function getGastos({ limitCount = 100, forceRefresh = false } = {}) {
  const fetchFromFirestore = async () => {
    const constraints = [orderBy("createdAt", "desc")];
    if (limitCount && limitCount > 0) {
      constraints.push(limit(limitCount));
    }
    const q = query(collection(db, COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  };

  // Solo cachear la consulta acotada por defecto (100 registros)
  if (limitCount === 100) {
    return gastosCache.get(fetchFromFirestore, { forceRefresh });
  }
  return fetchFromFirestore();
}

export async function getGastosDelDia() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const q = query(
    collection(db, COLLECTION),
    where("fecha", ">=", Timestamp.fromDate(startOfDay)),
    orderBy("fecha", "desc"),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}
