import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  arrayUnion,
  increment,
} from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

const CASH_SESSIONS_COLLECTION = "cash_sessions";
const ORDERS_COLLECTION = "orders";
const GASTOS_COLLECTION = "gastos_operativos";

/**
 * Devuelve la fecha local en formato YYYY-MM-DD (evita desfases UTC cerca de medianoche).
 */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Verifica el estado de la caja actual:
 * - Si existe una caja abierta de un día anterior (dateKey < hoy), la marca como "pending_close".
 * - Devuelve { activeSession, pendingSession }.
 */
export async function getCashStatus() {
  const todayKey = getLocalDateKey();

  const openQuery = query(
    collection(db, CASH_SESSIONS_COLLECTION),
    where("status", "==", "open"),
  );
  const openSnap = await getDocs(openQuery);

  let activeSession = null;
  let stalePending = null;

  for (const docSnap of openSnap.docs) {
    const data = { id: docSnap.id, ...docSnap.data() };
    if (data.dateKey && data.dateKey < todayKey) {
      // Marcar automáticamente la caja olvidada de un día anterior como pendiente de cierre
      await updateDoc(doc(db, CASH_SESSIONS_COLLECTION, docSnap.id), {
        status: "pending_close",
        autoMarkedPendingAt: serverTimestamp(),
      });
      stalePending = { ...data, status: "pending_close" };
    } else {
      activeSession = data;
    }
  }

  // Si no encontramos una recién marcada, buscar si hay alguna pending_close previa sin resolver
  if (!stalePending) {
    const pendingQuery = query(
      collection(db, CASH_SESSIONS_COLLECTION),
      where("status", "==", "pending_close"),
      orderBy("openedAt", "desc"),
      limit(1),
    );
    try {
      const pendingSnap = await getDocs(pendingQuery);
      if (!pendingSnap.empty) {
        stalePending = { id: pendingSnap.docs[0].id, ...pendingSnap.docs[0].data() };
      }
    } catch {
      // Fallback sin orderBy si aún no existe índice compuesto
      const fallbackQuery = query(
        collection(db, CASH_SESSIONS_COLLECTION),
        where("status", "==", "pending_close"),
        limit(1),
      );
      const pendingSnap = await getDocs(fallbackQuery);
      if (!pendingSnap.empty) {
        stalePending = { id: pendingSnap.docs[0].id, ...pendingSnap.docs[0].data() };
      }
    }
  }

  return { activeSession, pendingSession: stalePending };
}

/**
 * Devuelve únicamente la sesión abierta del día actual (o null).
 */
export async function getActiveCashSession() {
  const { activeSession } = await getCashStatus();
  return activeSession;
}

/**
 * Abre una nueva caja para el día actual.
 */
export async function openCashSession({ openingAmount, user }) {
  const amount = Math.round(Number(openingAmount) || 0);
  if (amount < 0) throw new Error("NEGATIVE_OPENING_AMOUNT");

  const { activeSession } = await getCashStatus();
  if (activeSession) {
    throw new Error("CASH_SESSION_ALREADY_OPEN");
  }

  const todayKey = getLocalDateKey();
  const userName = user?.displayName || user?.name || user?.email || "Admin";

  const docRef = await addDoc(collection(db, CASH_SESSIONS_COLLECTION), {
    dateKey: todayKey,
    status: "open",
    openingAmount: amount,
    extraIncomes: [],
    extraIncomeTotal: 0,
    openedBy: user?.uid || null,
    openedByName: userName,
    openedAt: serverTimestamp(),
  });

  const created = await getDoc(docRef);
  return { id: created.id, ...created.data() };
}

/**
 * Registra un ingreso extra de efectivo en la caja abierta (ej. cambio/sencillo).
 */
export async function addExtraIncome(sessionId, { amount, reason, user }) {
  const parsedAmount = Math.round(Number(amount) || 0);
  if (parsedAmount <= 0) throw new Error("INVALID_AMOUNT");

  const cleanReason = (reason || "").trim() || "Ingreso de efectivo";
  const userName = user?.displayName || user?.name || user?.email || "Admin";

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    amount: parsedAmount,
    reason: cleanReason,
    createdBy: user?.uid || null,
    createdByName: userName,
    createdAt: new Date().toISOString(),
  };

  await updateDoc(doc(db, CASH_SESSIONS_COLLECTION, sessionId), {
    extraIncomes: arrayUnion(entry),
    extraIncomeTotal: increment(parsedAmount),
  });

  return entry;
}

/**
 * Calcula en vivo el resumen de movimientos vinculados a una sesión de caja.
 */
export async function getCashSessionSummary(session) {
  if (!session?.id) return null;

  const [ordersSnap, gastosSnap] = await Promise.all([
    getDocs(query(collection(db, ORDERS_COLLECTION), where("cashSessionId", "==", session.id))),
    getDocs(query(collection(db, GASTOS_COLLECTION), where("cashSessionId", "==", session.id))),
  ]);

  let cashSalesTotal = 0;
  let transferSalesTotal = 0;
  let cashOrdersCount = 0;
  let transferOrdersCount = 0;

  ordersSnap.docs.forEach((d) => {
    const order = d.data();
    if ((order.status || "completed") === "cancelled") return;
    const total = Number(order.total) || 0;
    if (order.paymentMethod === "cash") {
      cashSalesTotal += total;
      cashOrdersCount += 1;
    } else if (order.paymentMethod === "transfer") {
      transferSalesTotal += total;
      transferOrdersCount += 1;
    }
  });

  let cashExpensesTotal = 0;
  let cashExpensesCount = 0;
  const cashExpensesList = [];

  gastosSnap.docs.forEach((d) => {
    const gasto = d.data();
    if (gasto.paymentSource === "caja") {
      const monto = Number(gasto.monto) || 0;
      cashExpensesTotal += monto;
      cashExpensesCount += 1;
      cashExpensesList.push({ id: d.id, ...gasto });
    }
  });

  const openingAmount = Number(session.openingAmount) || 0;
  const extraIncomeTotal = Number(session.extraIncomeTotal) || 0;
  const expectedCash = openingAmount + extraIncomeTotal + cashSalesTotal - cashExpensesTotal;
  const totalSales = cashSalesTotal + transferSalesTotal;

  return {
    openingAmount,
    extraIncomeTotal,
    cashSalesTotal,
    transferSalesTotal,
    totalSales,
    cashExpensesTotal,
    expectedCash,
    ordersCount: cashOrdersCount + transferOrdersCount,
    cashOrdersCount,
    transferOrdersCount,
    cashExpensesCount,
    cashExpensesList,
  };
}

/**
 * Cierra una caja (abierta o pendiente de cierre) guardando el arqueo final.
 */
export async function closeCashSession(sessionId, { countedCash, observation, user }) {
  const counted = Math.round(Number(countedCash));
  if (isNaN(counted) || counted < 0) throw new Error("INVALID_COUNTED_CASH");

  const sessionRef = doc(db, CASH_SESSIONS_COLLECTION, sessionId);
  const sessionSnap = await getDoc(sessionRef);
  if (!sessionSnap.exists()) throw new Error("SESSION_NOT_FOUND");

  const session = { id: sessionSnap.id, ...sessionSnap.data() };
  if (session.status === "closed") throw new Error("SESSION_ALREADY_CLOSED");

  const summary = await getCashSessionSummary(session);
  const difference = counted - summary.expectedCash;
  const userName = user?.displayName || user?.name || user?.email || "Admin";

  await updateDoc(sessionRef, {
    status: "closed",
    closedBy: user?.uid || null,
    closedByName: userName,
    closedAt: serverTimestamp(),
    countedCash: counted,
    expectedCash: summary.expectedCash,
    difference,
    cashSalesTotal: summary.cashSalesTotal,
    cashOrdersCount: summary.cashOrdersCount,
    transferTotal: summary.transferSalesTotal,
    transferOrdersCount: summary.transferOrdersCount,
    totalSales: summary.totalSales,
    cashExpensesTotal: summary.cashExpensesTotal,
    cashExpensesCount: summary.cashExpensesCount,
    extraIncomeTotal: summary.extraIncomeTotal,
    observation: (observation || "").trim() || null,
  });

  return {
    ...summary,
    countedCash: counted,
    difference,
  };
}

/**
 * Obtiene el historial de sesiones de caja (abiertas, pendientes o cerradas).
 * Si limitCount es null o <= 0, devuelve todo el historial ordenado por apertura descendente.
 */
export async function getCashHistory(limitCount = 30) {
  const constraints = [orderBy("openedAt", "desc")];
  if (limitCount && limitCount > 0) {
    constraints.push(limit(limitCount));
  }
  const q = query(collection(db, CASH_SESSIONS_COLLECTION), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
