import { useState, useEffect, useMemo } from "react";
import { Plus, DollarSign, Receipt, TrendingUp, Clock, Calendar, Pencil, Trash2, X, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

import * as gastoService from "../../services/gastoOperativoService";
import { formatCurrency } from "../../utils/formatCurrency";
import PageContainer from "../../components/layout/PageContainer";

function formatDate(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateShort(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE = 10;
const DEFAULT_GASTOS_LIMIT = 100;

export default function GastosOperativos() {
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [limitCount, setLimitCount] = useState(DEFAULT_GASTOS_LIMIT);

  const [nombreGasto, setNombreGasto] = useState("");
  const [monto, setMonto] = useState("");
  const [paymentSource, setPaymentSource] = useState("caja");
  const [errors, setErrors] = useState({});

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);

  // Edición
  const [editTarget, setEditTarget] = useState(null);
  const [editNombre, setEditNombre] = useState("");
  const [editMonto, setEditMonto] = useState("");
  const [editPaymentSource, setEditPaymentSource] = useState("caja");
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Eliminación
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function loadGastos(customLimit = limitCount, forceRefresh = false) {
    setLoading(true);
    try {
      const data = await gastoService.getGastos({ limitCount: customLimit, forceRefresh });
      setGastos(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGastos(DEFAULT_GASTOS_LIMIT);
  }, []);

  const todayTotal = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return gastos
      .filter((g) => {
        const d = g.fecha?.toDate?.() || new Date(0);
        return d.getTime() >= startOfDay;
      })
      .reduce((sum, g) => sum + (g.monto || 0), 0);
  }, [gastos]);

  const weekTotal = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);
    const startOfWeek = monday.getTime();
    return gastos
      .filter((g) => {
        const d = g.fecha?.toDate?.() || new Date(0);
        return d.getTime() >= startOfWeek;
      })
      .reduce((sum, g) => sum + (g.monto || 0), 0);
  }, [gastos]);

  const monthTotal = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return gastos
      .filter((g) => {
        const d = g.fecha?.toDate?.() || new Date(0);
        return d.getTime() >= startOfMonth;
      })
      .reduce((sum, g) => sum + (g.monto || 0), 0);
  }, [gastos]);

  const totalPages = Math.max(1, Math.ceil(gastos.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedGastos = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return gastos.slice(start, start + PAGE_SIZE);
  }, [gastos, safePage]);

  function openEditModal(gasto) {
    setEditTarget(gasto);
    setEditNombre(gasto.nombreGasto || "");
    setEditMonto(String(gasto.monto || ""));
    setEditPaymentSource(gasto.paymentSource === "caja" ? "caja" : "externo");
    setEditErrors({});
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editTarget) return;
    const { valid, errors: errs } = gastoService.validateGasto({
      nombreGasto: editNombre,
      monto: editMonto,
    });
    setEditErrors(errs);
    if (!valid) return;

    setSavingEdit(true);
    try {
      await gastoService.updateGasto(editTarget.id, {
        nombreGasto: editNombre,
        monto: editMonto,
        paymentSource: editPaymentSource,
        existingCashSessionId: editTarget.cashSessionId || null,
      });
      toast.success("Gasto actualizado");
      setEditTarget(null);
      loadGastos(limitCount, true);
    } catch (err) {
      if (err?.message === "NO_OPEN_CASH_SESSION") {
        toast.error("No hay caja abierta hoy. Abrí la caja o elegí Transf. / Dueña.");
      } else {
        toast.error("Error al actualizar el gasto");
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await gastoService.deleteGasto(deleteTarget.id);
      toast.success("Gasto eliminado");
      setDeleteTarget(null);
      loadGastos(limitCount, true);
    } catch {
      toast.error("Error al eliminar el gasto");
    } finally {
      setDeleting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const { valid, errors: errs } = gastoService.validateGasto({ nombreGasto, monto });
    setErrors(errs);
    if (!valid) return;

    setSubmitting(true);
    try {
      await gastoService.createGasto({ nombreGasto, monto, paymentSource });
      toast.success(
        paymentSource === "caja"
          ? "Gasto registrado y descontado de la caja"
          : "Gasto registrado",
      );
      setNombreGasto("");
      setMonto("");
      setErrors({});
      setCurrentPage(1);
      loadGastos(limitCount, true);
    } catch (err) {
      if (err?.message === "NO_OPEN_CASH_SESSION") {
        toast.error("No hay caja abierta hoy. Abrí la caja o elegí Transferencia / Dueña.");
      } else {
        toast.error("Error al registrar el gasto");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer title="Gastos Operativos" description="Registrá los gastos diarios del negocio">

      {/* Summary cards — full width, outside the form/list grid */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border transition-all hover:shadow-md">
          <div className="h-1 w-full bg-danger" />
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-500 sm:text-sm">Gastos de hoy</p>
                <p className="mt-1 whitespace-nowrap text-base font-bold text-gray-800 sm:text-lg">
                  {formatCurrency(todayTotal)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger/10 sm:h-10 sm:w-10">
                <Clock className="h-4 w-4 text-danger sm:h-5 sm:w-5" />
              </div>
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border transition-all hover:shadow-md">
          <div className="h-1 w-full bg-danger" />
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-500 sm:text-sm">Gastos de la semana</p>
                <p className="mt-1 whitespace-nowrap text-base font-bold text-gray-800 sm:text-lg">
                  {formatCurrency(weekTotal)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger/10 sm:h-10 sm:w-10">
                <TrendingUp className="h-4 w-4 text-danger sm:h-5 sm:w-5" />
              </div>
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-border transition-all hover:shadow-md">
          <div className="h-1 w-full bg-danger" />
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-500 sm:text-sm">Gastos del mes</p>
                <p className="mt-1 whitespace-nowrap text-base font-bold text-gray-800 sm:text-lg">
                  {formatCurrency(monthTotal)}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger/10 sm:h-10 sm:w-10">
                <Calendar className="h-4 w-4 text-danger sm:h-5 sm:w-5" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Form + List grid */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-border sm:p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Receipt className="h-4 w-4 text-primary" />
              Nuevo gasto
            </h3>

            <div className="space-y-4">
              <div>
                <label htmlFor="nombreGasto" className="block text-sm font-medium text-gray-700">
                  Nombre del gasto <span className="text-danger">*</span>
                </label>
                <input
                  id="nombreGasto"
                  type="text"
                  value={nombreGasto}
                  onChange={(e) => setNombreGasto(e.target.value)}
                  placeholder="Ej: Combustible, Delivery, Internet..."
                  className={`mt-1 block w-full rounded-lg border px-4 py-2 text-sm text-gray-800 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 sm:py-2.5 ${
                    errors.nombreGasto
                      ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                      : "border-gray-200 focus:border-primary focus:ring-primary/20"
                  }`}
                  autoFocus
                />
                {errors.nombreGasto && (
                  <p className="mt-1 text-xs text-red-500">{errors.nombreGasto}</p>
                )}
              </div>

              <div>
                <label htmlFor="monto" className="block text-sm font-medium text-gray-700">
                  Monto (Gs.) <span className="text-danger">*</span>
                </label>
                <div className="relative mt-1">
                  <input
                    id="monto"
                    type="text"
                    inputMode="numeric"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="Ej: 50000"
                    className={`block w-full rounded-lg border px-4 py-2 pr-12 text-sm text-gray-800 placeholder-gray-400 transition-colors focus:outline-none focus:ring-2 sm:py-2.5 ${
                      errors.monto
                        ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                        : "border-gray-200 focus:border-primary focus:ring-primary/20"
                    }`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    Gs.
                  </span>
                </div>
                {errors.monto && (
                  <p className="mt-1 text-xs text-red-500">{errors.monto}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  ¿Cómo se pagó?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentSource("caja")}
                    className={`rounded-lg border-2 px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
                      paymentSource === "caja"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    Efectivo de caja
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentSource("externo")}
                    className={`rounded-lg border-2 px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
                      paymentSource === "externo"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    Transf. / Dueña
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-gray-400">
                  {paymentSource === "caja"
                    ? "Se descuenta del efectivo esperado en la caja de hoy."
                    : "No afecta el efectivo físico de la caja."}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-2.5"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Agregar gasto
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Gastos list — scroll si excede altura */}
        <div className="lg:col-span-3">
          <div className="flex h-full flex-col rounded-xl bg-white shadow-sm ring-1 ring-border">
            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3 sm:px-5 sm:py-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                <DollarSign className="h-4 w-4 text-primary" />
                Gastos registrados
              </h3>
              <span className="text-xs text-gray-400">
                {gastos.length} registro{gastos.length !== 1 ? "s" : ""}
                {limitCount !== null && gastos.length >= limitCount && (
                  <button
                    type="button"
                    onClick={() => {
                      setLimitCount(null);
                      loadGastos(null, true);
                    }}
                    className="ml-2 font-medium text-primary hover:underline"
                  >
                    Ver todos
                  </button>
                )}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0">
              {loading ? (
                <div className="space-y-3 p-4 sm:p-5">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100 sm:h-14" />
                  ))}
                </div>
              ) : gastos.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:py-12">
                  <Receipt className="h-10 w-10 text-gray-300" />
                  <p className="mt-3 text-sm text-gray-500">No hay gastos registrados</p>
                  <p className="text-xs text-gray-400">Usá el formulario para registrar tu primer gasto</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {paginatedGastos.map((gasto) => (
                    <li key={gasto.id} className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-gray-50/50 sm:px-5 sm:py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-gray-800">{gasto.nombreGasto}</p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              gasto.paymentSource === "caja"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {gasto.paymentSource === "caja" ? "De caja" : "Transf. / Dueña"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-gray-400">
                          {gasto.fecha ? formatDateShort(gasto.fecha) : formatDateShort(gasto.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                          {formatCurrency(gasto.monto)}
                        </p>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(gasto)}
                            title="Editar gasto"
                            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-primary"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(gasto)}
                            title="Eliminar gasto"
                            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Paginación */}
            {!loading && gastos.length > PAGE_SIZE && (
              <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-2.5 sm:px-5">
                <p className="text-xs text-gray-500">
                  Página <span className="font-semibold text-gray-700">{safePage}</span> de{" "}
                  <span className="font-semibold text-gray-700">{totalPages}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Siguiente
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Editar Gasto */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">Editar gasto</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Nombre del gasto <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className={`mt-1 block w-full rounded-xl border px-3.5 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 ${
                    editErrors.nombreGasto
                      ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                      : "border-gray-200 focus:border-primary focus:ring-primary/20"
                  }`}
                  autoFocus
                />
                {editErrors.nombreGasto && (
                  <p className="mt-1 text-xs text-red-500">{editErrors.nombreGasto}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Monto (Gs.) <span className="text-danger">*</span>
                </label>
                <div className="relative mt-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={editMonto}
                    onChange={(e) => setEditMonto(e.target.value.replace(/[^0-9]/g, ""))}
                    className={`block w-full rounded-xl border px-3.5 py-2 pr-12 text-sm text-gray-800 focus:outline-none focus:ring-2 ${
                      editErrors.monto
                        ? "border-red-300 focus:border-red-400 focus:ring-red/20"
                        : "border-gray-200 focus:border-primary focus:ring-primary/20"
                    }`}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                    Gs.
                  </span>
                </div>
                {editErrors.monto && (
                  <p className="mt-1 text-xs text-red-500">{editErrors.monto}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  ¿Cómo se pagó?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditPaymentSource("caja")}
                    className={`rounded-lg border-2 px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
                      editPaymentSource === "caja"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    Efectivo de caja
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPaymentSource("externo")}
                    className={`rounded-lg border-2 px-3 py-2 text-xs font-medium transition-all sm:text-sm ${
                      editPaymentSource === "externo"
                        ? "border-primary bg-primary-light text-primary"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    Transf. / Dueña
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {savingEdit ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmar Eliminación */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-gray-900">Eliminar gasto</h3>
            <p className="mt-2 text-sm text-gray-600">
              ¿Seguro que querés eliminar{" "}
              <span className="font-semibold text-gray-800">{deleteTarget.nombreGasto}</span> por{" "}
              <span className="font-semibold text-gray-800">{formatCurrency(deleteTarget.monto)}</span>?
            </p>
            {deleteTarget.paymentSource === "caja" && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Este gasto se había descontado de la caja; al eliminarlo, el efectivo esperado se actualizará automáticamente.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Eliminando..." : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
