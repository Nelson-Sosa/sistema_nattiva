import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Wallet,
  Banknote,
  CreditCard,
  TrendingUp,
  Plus,
  Lock,
  Unlock,
  AlertTriangle,
  History,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import * as cajaService from "../../services/cajaService";
import { formatCurrency } from "../../utils/formatCurrency";
import PageContainer from "../../components/layout/PageContainer";

function formatTime(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString("es-PY", { hour: "2-digit", minute: "2-digit" });
}

function formatDateKey(dateKey) {
  if (!dateKey) return "—";
  const [y, m, d] = dateKey.split("-");
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

function DifferenceBadge({ difference, status }) {
  if (status === "pending_close") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
        Pendiente de cierre
      </span>
    );
  }
  if (status === "open") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        Abierta
      </span>
    );
  }

  const diff = Number(difference) || 0;
  if (diff === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        Cuadrado (0 Gs.)
      </span>
    );
  }
  if (diff < 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        Faltante {formatCurrency(Math.abs(diff))}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
      Sobrante +{formatCurrency(diff)}
    </span>
  );
}

export default function Caja() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [pendingSession, setPendingSession] = useState(null);
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);

  // Apertura
  const [openingAmount, setOpeningAmount] = useState("");
  const [openingSubmitting, setOpeningSubmitting] = useState(false);

  // Ingreso extra
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeReason, setIncomeReason] = useState("");
  const [incomeSubmitting, setIncomeSubmitting] = useState(false);

  // Historial: vista resumida (4), filtro por mes, ver todos y paginación (10)
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [historyLoadedAll, setHistoryLoadedAll] = useState(false);
  const [loadingMoreHistory, setLoadingMoreHistory] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal de detalle de cierre/turno
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailSummary, setDetailSummary] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Cierre (sirve tanto para la caja activa como para cerrar una pending_close)
  const [closeTarget, setCloseTarget] = useState(null);
  const [closeTargetSummary, setCloseTargetSummary] = useState(null);
  const [countedCash, setCountedCash] = useState("");
  const [observation, setObservation] = useState("");
  const [closeSubmitting, setCloseSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ activeSession: active, pendingSession: pending }, historyList] = await Promise.all([
        cajaService.getCashStatus(),
        cajaService.getCashHistory(historyLoadedAll ? null : 25),
      ]);

      setActiveSession(active);
      setPendingSession(pending);
      setHistory(historyList);

      if (active) {
        const sum = await cajaService.getCashSessionSummary(active);
        setSummary(sum);
      } else {
        setSummary(null);
      }
    } catch (err) {
      console.error(err);
      toast.error("Error al cargar los datos de caja");
    } finally {
      setLoading(false);
    }
  }, [historyLoadedAll]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleOpenCash(e) {
    e.preventDefault();
    setOpeningSubmitting(true);
    try {
      const created = await cajaService.openCashSession({
        openingAmount: openingAmount === "" ? 0 : Number(openingAmount),
        user,
      });
      const opening = Number(created.openingAmount) || 0;
      setActiveSession(created);
      setSummary({
        openingAmount: opening,
        extraIncomeTotal: 0,
        cashSalesTotal: 0,
        transferSalesTotal: 0,
        totalSales: 0,
        cashExpensesTotal: 0,
        expectedCash: opening,
        ordersCount: 0,
        cashOrdersCount: 0,
        transferOrdersCount: 0,
        cashExpensesCount: 0,
        cashExpensesList: [],
      });
      setHistory((prev) => [created, ...prev]);
      toast.success("Caja abierta correctamente");
      setOpeningAmount("");
    } catch (err) {
      if (err?.message === "CASH_SESSION_ALREADY_OPEN") {
        toast.error("Ya hay una caja abierta hoy");
      } else {
        toast.error("No se pudo abrir la caja");
      }
    } finally {
      setOpeningSubmitting(false);
    }
  }

  async function handleAddIncome(e) {
    e.preventDefault();
    if (!activeSession) return;
    const amount = Number(incomeAmount);
    if (!amount || amount <= 0) {
      toast.error("Ingresá un monto válido");
      return;
    }

    setIncomeSubmitting(true);
    try {
      const entry = await cajaService.addExtraIncome(activeSession.id, {
        amount,
        reason: incomeReason,
        user,
      });
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              extraIncomeTotal: (Number(prev.extraIncomeTotal) || 0) + entry.amount,
              extraIncomes: [...(prev.extraIncomes || []), entry],
            }
          : prev,
      );
      setSummary((prev) =>
        prev
          ? {
              ...prev,
              extraIncomeTotal: prev.extraIncomeTotal + entry.amount,
              expectedCash: prev.expectedCash + entry.amount,
            }
          : prev,
      );
      toast.success("Ingreso de efectivo registrado");
      setIncomeAmount("");
      setIncomeReason("");
      setIncomeModalOpen(false);
    } catch {
      toast.error("Error al registrar el ingreso");
    } finally {
      setIncomeSubmitting(false);
    }
  }

  async function openCloseModal(session, preloadedSummary = null) {
    setCloseTarget(session);
    setCountedCash("");
    setObservation("");
    if (preloadedSummary) {
      setCloseTargetSummary(preloadedSummary);
    } else {
      const sum = await cajaService.getCashSessionSummary(session);
      setCloseTargetSummary(sum);
    }
  }

  async function handleConfirmClose(e) {
    e.preventDefault();
    if (!closeTarget) return;
    if (countedCash === "") {
      toast.error("Ingresá el efectivo contado");
      return;
    }

    setCloseSubmitting(true);
    try {
      const result = await cajaService.closeCashSession(closeTarget.id, {
        countedCash: Number(countedCash),
        observation,
        user,
      });
      const closedByName = user?.displayName || user?.name || user?.email || "Admin";
      const closedId = closeTarget.id;
      const cleanObs = observation.trim() || null;

      if (activeSession?.id === closedId) {
        setActiveSession(null);
        setSummary(null);
      }
      if (pendingSession?.id === closedId) {
        setPendingSession(null);
      }
      setHistory((prev) =>
        prev.map((item) =>
          item.id === closedId
            ? {
                ...item,
                status: "closed",
                closedByName,
                closedAt: new Date(),
                countedCash: result.countedCash,
                expectedCash: result.expectedCash,
                difference: result.difference,
                cashSalesTotal: result.cashSalesTotal,
                cashOrdersCount: result.cashOrdersCount,
                transferTotal: result.transferSalesTotal,
                transferOrdersCount: result.transferOrdersCount,
                cashExpensesTotal: result.cashExpensesTotal,
                cashExpensesCount: result.cashExpensesCount,
                extraIncomeTotal: result.extraIncomeTotal,
                totalSales: result.totalSales,
                observation: cleanObs,
              }
            : item,
        ),
      );

      toast.success("Caja cerrada correctamente");
      setCloseTarget(null);
      setCloseTargetSummary(null);
    } catch {
      toast.error("Error al cerrar la caja");
    } finally {
      setCloseSubmitting(false);
    }
  }

  const ensureFullHistory = useCallback(async () => {
    if (historyLoadedAll) return;
    setLoadingMoreHistory(true);
    try {
      const fullList = await cajaService.getCashHistory(null);
      setHistory(fullList);
      setHistoryLoadedAll(true);
    } catch {
      toast.error("No se pudo cargar el historial completo");
    } finally {
      setLoadingMoreHistory(false);
    }
  }, [historyLoadedAll]);

  function handleToggleShowAll() {
    const next = !showAllHistory;
    setShowAllHistory(next);
    setCurrentPage(1);
    if (next) {
      ensureFullHistory();
    }
  }

  function handleMonthChange(value) {
    setSelectedMonth(value);
    setCurrentPage(1);
    if (value) {
      ensureFullHistory();
    }
  }

  const isExpandedView = showAllHistory || Boolean(selectedMonth);
  const HISTORY_PAGE_SIZE = 10;
  const HISTORY_SUMMARY_SIZE = 4;

  const filteredHistory = useMemo(() => {
    if (!selectedMonth) return history;
    return history.filter((item) => (item.dateKey || "").startsWith(selectedMonth));
  }, [history, selectedMonth]);

  const totalHistoryCount = filteredHistory.length;
  const totalPages = isExpandedView
    ? Math.max(1, Math.ceil(totalHistoryCount / HISTORY_PAGE_SIZE))
    : 1;
  const safePage = Math.min(currentPage, totalPages);

  const visibleHistory = useMemo(() => {
    if (!isExpandedView) {
      return filteredHistory.slice(0, HISTORY_SUMMARY_SIZE);
    }
    const start = (safePage - 1) * HISTORY_PAGE_SIZE;
    return filteredHistory.slice(start, start + HISTORY_PAGE_SIZE);
  }, [filteredHistory, isExpandedView, safePage]);

  const rangeStart = totalHistoryCount === 0 ? 0 : (safePage - 1) * HISTORY_PAGE_SIZE + 1;
  const rangeEnd = isExpandedView
    ? Math.min(safePage * HISTORY_PAGE_SIZE, totalHistoryCount)
    : visibleHistory.length;

  async function openDetailModal(session) {
    setDetailTarget(session);
    const hasSavedCounts =
      session.status === "closed" &&
      session.cashOrdersCount != null &&
      session.transferOrdersCount != null;

    if (hasSavedCounts) {
      setDetailSummary({
        openingAmount: Number(session.openingAmount) || 0,
        extraIncomeTotal: Number(session.extraIncomeTotal) || 0,
        cashSalesTotal: Number(session.cashSalesTotal) || 0,
        cashOrdersCount: session.cashOrdersCount || 0,
        transferSalesTotal: Number(session.transferTotal) || 0,
        transferOrdersCount: session.transferOrdersCount || 0,
        cashExpensesTotal: Number(session.cashExpensesTotal) || 0,
        cashExpensesCount: session.cashExpensesCount || 0,
        expectedCash: Number(session.expectedCash) || 0,
      });
      setLoadingDetail(false);
      return;
    }

    if (activeSession?.id === session.id && summary) {
      setDetailSummary(summary);
      setLoadingDetail(false);
      return;
    }

    setDetailSummary(null);
    setLoadingDetail(true);
    try {
      const sum = await cajaService.getCashSessionSummary(session);
      setDetailSummary(sum);
    } catch {
      toast.error("No se pudo cargar el detalle del turno");
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    if (!detailTarget) return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setDetailTarget(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailTarget]);

  const liveDiff =
    closeTargetSummary && countedCash !== ""
      ? Math.round(Number(countedCash)) - closeTargetSummary.expectedCash
      : null;

  return (
    <PageContainer
      title="Caja"
      description="Control diario de efectivo, transferencias y cierres"
      actions={
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Actualizar
        </button>
      }
    >
      {/* Aviso de caja pendiente de cierre de un día anterior */}
      {!loading && pendingSession && (
        <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Caja del {formatDateKey(pendingSession.dateKey)} pendiente de cierre
              </p>
              <p className="text-xs text-amber-700">
                Quedó abierta sin arqueo (abierta por {pendingSession.openedByName || "Admin"}). Podés cerrarla ahora o dejarla registrada en el historial.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openCloseModal(pendingSession)}
            className="shrink-0 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
          >
            Cerrar caja pendiente
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 animate-pulse rounded-xl bg-gray-100" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-gray-100" />
            ))}
          </div>
        </div>
      ) : !activeSession ? (
        /* ── Estado: Caja cerrada hoy ── */
        <div className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-border sm:p-8">
          <div className="mx-auto max-w-md text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-light text-primary">
              <Unlock className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-gray-900">Abrir caja del día</h2>
            <p className="mt-1 text-sm text-gray-500">
              Ingresá el efectivo inicial (sencillo/fondo) para habilitar las ventas de hoy.
            </p>

            <form onSubmit={handleOpenCash} className="mt-5 space-y-4 text-left">
              <div>
                <label htmlFor="openingAmount" className="block text-sm font-medium text-gray-700">
                  Fondo inicial en caja (Gs.)
                </label>
                <div className="relative mt-1">
                  <input
                    id="openingAmount"
                    type="text"
                    inputMode="numeric"
                    value={openingAmount}
                    onChange={(e) => setOpeningAmount(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="Ej: 100000 (o 0 si empieza vacía)"
                    className="block w-full rounded-xl border border-gray-200 px-4 py-2.5 pr-12 text-sm text-gray-800 placeholder-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    Gs.
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={openingSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:opacity-50"
              >
                <Wallet className="h-4 w-4" />
                {openingSubmitting ? "Abriendo..." : "Abrir caja"}
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ── Estado: Caja abierta hoy ── */
        <div className="mb-6 space-y-4">
          {/* Barra superior de sesión activa */}
          <div className="flex flex-col justify-between gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-border sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Unlock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-900">
                    Caja abierta — {formatDateKey(activeSession.dateKey)}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Activa
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Abierta a las {formatTime(activeSession.openedAt)} por {activeSession.openedByName || "Admin"} · Fondo inicial: {formatCurrency(activeSession.openingAmount)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIncomeModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 sm:text-sm"
              >
                <Plus className="h-4 w-4 text-emerald-600" />
                Ingreso extra
              </button>
              <button
                type="button"
                onClick={() => openCloseModal(activeSession, summary)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark sm:text-sm"
              >
                <Lock className="h-4 w-4" />
                Cerrar caja
              </button>
            </div>
          </div>

          {/* 3 Bloques grandes en vivo */}
          {summary && (
            <div className="grid gap-4 sm:grid-cols-3">
              {/* 1. Efectivo esperado */}
              <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border">
                <div className="h-1 w-full bg-emerald-500" />
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-gray-500 sm:text-sm">
                        Efectivo esperado en caja
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                        {formatCurrency(summary.expectedCash)}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Banknote className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 border-t border-gray-100 pt-2.5 text-xs text-gray-500">
                    <div className="flex justify-between">
                      <span>Fondo inicial</span>
                      <span className="font-medium text-gray-700">{formatCurrency(summary.openingAmount)}</span>
                    </div>
                    {summary.extraIncomeTotal > 0 && (
                      <div className="flex justify-between">
                        <span>Ingresos extra</span>
                        <span className="font-medium text-emerald-600">+{formatCurrency(summary.extraIncomeTotal)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Ventas en efectivo ({summary.cashOrdersCount})</span>
                      <span className="font-medium text-emerald-600">+{formatCurrency(summary.cashSalesTotal)}</span>
                    </div>
                    {summary.cashExpensesTotal > 0 && (
                      <div className="flex justify-between">
                        <span>Gastos de caja ({summary.cashExpensesCount})</span>
                        <span className="font-medium text-red-600">−{formatCurrency(summary.cashExpensesTotal)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. Transferencias del día */}
              <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border">
                <div className="h-1 w-full bg-blue-500" />
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-gray-500 sm:text-sm">
                        Transferencias del día
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                        {formatCurrency(summary.transferSalesTotal)}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <CreditCard className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 border-t border-gray-100 pt-2.5 text-xs text-gray-500">
                    {summary.transferOrdersCount} venta{summary.transferOrdersCount !== 1 ? "s" : ""} por transferencia (informativo para control bancario).
                  </p>
                </div>
              </div>

              {/* 3. Total vendido del día */}
              <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border">
                <div className="h-1 w-full bg-primary" />
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-gray-500 sm:text-sm">
                        Total vendido del día
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                        {formatCurrency(summary.totalSales)}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 border-t border-gray-100 pt-2.5 text-xs text-gray-500">
                    Suma de {summary.ordersCount} venta{summary.ordersCount !== 1 ? "s" : ""} (Efectivo + Transferencias).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Historial de Cierres ── */}
      <div className="rounded-xl bg-white shadow-sm ring-1 ring-border">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="flex items-center gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800">
              <History className="h-4 w-4 text-primary" />
              Historial de cierres
            </h3>
            <span className="text-xs text-gray-400">
              {isExpandedView
                ? `(${totalHistoryCount})`
                : totalHistoryCount > HISTORY_SUMMARY_SIZE
                  ? `(Últimos ${HISTORY_SUMMARY_SIZE} de ${totalHistoryCount}${historyLoadedAll ? "" : "+"})`
                  : `(${totalHistoryCount})`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => handleMonthChange(e.target.value)}
                aria-label="Filtrar por mes"
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {selectedMonth && (
                <button
                  type="button"
                  onClick={() => handleMonthChange("")}
                  title="Limpiar filtro de mes"
                  className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700"
                >
                  Limpiar
                </button>
              )}
            </div>

            {!selectedMonth && (
              <button
                type="button"
                onClick={handleToggleShowAll}
                disabled={loadingMoreHistory}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  showAllHistory
                    ? "border-primary bg-primary-light text-primary"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {loadingMoreHistory
                  ? "Cargando..."
                  : showAllHistory
                    ? "Vista resumida"
                    : "Ver todos"}
              </button>
            )}
          </div>
        </div>

        {visibleHistory.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-gray-500">
            {selectedMonth
              ? "No hay registros de caja para el mes seleccionado."
              : "Todavía no hay cajas registradas."}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-gray-50/70 text-xs font-medium text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Abrió / Cerró</th>
                    <th className="px-4 py-3 text-right">Esperado</th>
                    <th className="px-4 py-3 text-right">Contado</th>
                    <th className="px-4 py-3">Diferencia</th>
                    <th className="px-4 py-3">Observación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleHistory.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => openDetailModal(item)}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-800">
                        {formatDateKey(item.dateKey)}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <div>Abrió: {item.openedByName || "—"}</div>
                        {item.closedByName && (
                          <div className="text-gray-400">Cerró: {item.closedByName}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-gray-700">
                        {item.expectedCash != null ? formatCurrency(item.expectedCash) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-900">
                        {item.countedCash != null ? formatCurrency(item.countedCash) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <DifferenceBadge difference={item.difference} status={item.status} />
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-xs text-gray-500" title={item.observation || ""}>
                        {item.observation || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {isExpandedView && totalHistoryCount > 0 && (
              <div className="flex flex-col gap-2 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-gray-500">
                  Mostrando <span className="font-semibold text-gray-700">{rangeStart}–{rangeEnd}</span> de{" "}
                  <span className="font-semibold text-gray-700">{totalHistoryCount}</span> cierres
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Siguiente
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Modal Ingreso Extra ── */}
      {incomeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">Ingreso extra de efectivo</h3>
              <button
                type="button"
                onClick={() => setIncomeModalOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddIncome} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Monto (Gs.)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="Ej: 50000"
                  className="mt-1 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Motivo (opcional)</label>
                <input
                  type="text"
                  value={incomeReason}
                  onChange={(e) => setIncomeReason(e.target.value)}
                  placeholder="Ej: Sencillo / cambio acercado por dueña"
                  className="mt-1 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIncomeModalOpen(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={incomeSubmitting}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {incomeSubmitting ? "Guardando..." : "Registrar ingreso"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Cerrar Caja ── */}
      {closeTarget && closeTargetSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Cerrar caja — {formatDateKey(closeTarget.dateKey)}
                </h3>
                <p className="text-xs text-gray-500">Contá el efectivo físico y confirmá el arqueo</p>
              </div>
              <button
                type="button"
                onClick={() => setCloseTarget(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmClose} className="mt-4 space-y-4">
              <div className="rounded-xl bg-gray-50 p-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Efectivo esperado</span>
                  <span className="text-base font-bold text-gray-900">
                    {formatCurrency(closeTargetSummary.expectedCash)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                  <span>Transferencias del día</span>
                  <span>{formatCurrency(closeTargetSummary.transferSalesTotal)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Efectivo contado en caja (Gs.) <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="Ej: 350000"
                  className="mt-1 block w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  autoFocus
                />
                {liveDiff !== null && (
                  <div className="mt-2">
                    <DifferenceBadge difference={liveDiff} status="closed" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Observación (opcional)
                </label>
                <textarea
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Ej: Faltan 5.000 Gs. porque no había vuelto..."
                  className="mt-1 block w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCloseTarget(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={closeSubmitting}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {closeSubmitting ? "Cerrando..." : "Confirmar cierre"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ── Modal Detalle de Cierre / Turno ── */}
      {detailTarget && (
        <div
          onClick={() => setDetailTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">
                    Detalle de caja — {formatDateKey(detailTarget.dateKey)}
                  </h3>
                  <DifferenceBadge difference={detailTarget.difference} status={detailTarget.status} />
                </div>
                <p className="mt-0.5 text-xs text-gray-500">
                  {detailTarget.status === "closed"
                    ? "Turno cerrado"
                    : detailTarget.status === "pending_close"
                      ? "Pendiente de cierre"
                      : "Turno actualmente abierto"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-sm">
              {/* Horarios y responsables */}
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-gray-600 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-gray-500">
                    <User className="h-3.5 w-3.5" />
                    Apertura
                  </span>
                  <span className="font-medium text-gray-800">
                    {detailTarget.openedByName || "—"} · {formatTime(detailTarget.openedAt)}
                  </span>
                </div>
                {detailTarget.status === "closed" && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-gray-500">
                      <Clock className="h-3.5 w-3.5" />
                      Cierre
                    </span>
                    <span className="font-medium text-gray-800">
                      {detailTarget.closedByName || "—"} · {formatTime(detailTarget.closedAt)}
                    </span>
                  </div>
                )}
              </div>

              {loadingDetail ? (
                <div className="space-y-2 py-3">
                  <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
                  <div className="h-12 animate-pulse rounded-xl bg-gray-100" />
                </div>
              ) : (
                <>
                  {/* Desglose de Efectivo */}
                  <div className="rounded-xl border border-gray-100 p-3.5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Desglose de efectivo
                    </p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-gray-600">
                        <span>Fondo inicial</span>
                        <span className="font-medium text-gray-800">
                          {formatCurrency(detailSummary?.openingAmount ?? detailTarget.openingAmount ?? 0)}
                        </span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>
                          Ventas en efectivo
                          {detailSummary?.cashOrdersCount != null ? ` (${detailSummary.cashOrdersCount})` : ""}
                        </span>
                        <span className="font-medium text-emerald-600">
                          +{formatCurrency(detailSummary?.cashSalesTotal ?? detailTarget.cashSalesTotal ?? 0)}
                        </span>
                      </div>
                      {(detailSummary?.extraIncomeTotal ?? detailTarget.extraIncomeTotal ?? 0) > 0 && (
                        <div className="flex justify-between text-gray-600">
                          <span>Ingresos extra</span>
                          <span className="font-medium text-emerald-600">
                            +{formatCurrency(detailSummary?.extraIncomeTotal ?? detailTarget.extraIncomeTotal ?? 0)}
                          </span>
                        </div>
                      )}
                      {(detailSummary?.cashExpensesTotal ?? detailTarget.cashExpensesTotal ?? 0) > 0 && (
                        <div className="flex justify-between text-gray-600">
                          <span>
                            Gastos de caja
                            {detailSummary?.cashExpensesCount != null ? ` (${detailSummary.cashExpensesCount})` : ""}
                          </span>
                          <span className="font-medium text-red-600">
                            −{formatCurrency(detailSummary?.cashExpensesTotal ?? detailTarget.cashExpensesTotal ?? 0)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-gray-100 pt-2 space-y-1.5 text-xs">
                      <div className="flex justify-between font-semibold text-gray-800">
                        <span>Efectivo esperado</span>
                        <span>
                          {formatCurrency(detailSummary?.expectedCash ?? detailTarget.expectedCash ?? 0)}
                        </span>
                      </div>
                      {detailTarget.status === "closed" && (
                        <>
                          <div className="flex justify-between font-semibold text-gray-900">
                            <span>Efectivo contado</span>
                            <span>{formatCurrency(detailTarget.countedCash ?? 0)}</span>
                          </div>
                          <div className="flex items-center justify-between pt-0.5">
                            <span className="text-gray-500">Diferencia</span>
                            <DifferenceBadge difference={detailTarget.difference} status={detailTarget.status} />
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Transferencias (separado del efectivo) */}
                  <div className="flex items-center justify-between rounded-xl bg-blue-50/70 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-blue-900">Transferencias del turno</p>
                      <p className="text-blue-700">
                        {detailSummary?.transferOrdersCount ?? 0} venta{(detailSummary?.transferOrdersCount ?? 0) !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-blue-900">
                      {formatCurrency(detailSummary?.transferSalesTotal ?? detailTarget.transferTotal ?? 0)}
                    </span>
                  </div>
                </>
              )}

              {/* Observación */}
              {detailTarget.observation && (
                <div className="rounded-xl bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                  <p className="mb-1 flex items-center gap-1.5 font-semibold text-amber-800">
                    <FileText className="h-3.5 w-3.5" />
                    Observación
                  </p>
                  <p className="whitespace-pre-wrap text-amber-900/90">{detailTarget.observation}</p>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
