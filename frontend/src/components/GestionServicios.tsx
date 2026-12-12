import { useState, type FormEvent } from 'react';
import {
  Plus,
  Pencil,
  Power,
  ExternalLink,
  X,
  Loader2,
  Save,
} from 'lucide-react';
import type {
  FrecuenciaServicio,
  ReglaBimestral,
  Servicio,
  ServicioFormPayload,
} from '../types';
import {
  CATEGORIAS_SUGERIDAS,
  NOMBRES_MESES,
  NOMBRES_MESES_CORTOS,
} from '../lib/formatters';
import { cn } from '../lib/utils';

interface GestionServiciosProps {
  servicios: Servicio[];
  cargando: boolean;
  onCrear: (payload: ServicioFormPayload) => Promise<void>;
  onActualizar: (id: number, payload: ServicioFormPayload) => Promise<void>;
  onCambiarEstado: (id: number, activo: boolean) => Promise<void>;
}

const INITIAL_FORM: ServicioFormPayload = {
  nombre: '',
  categoria: 'Servicios',
  frecuencia: 'MENSUAL',
  reglaBimestral: 'PARES',
  mesAnual: 1,
  mesesAplicables: '2,4,6,9,11,12',
  urlPortal: '',
  codigoPago: '',
  codigoPago2: '',
  sinComprobantes: false,
  tipoPagoHabitual: '',
  cantidadBoletas: 1,
  etiquetaBoleta1: '',
  etiquetaBoleta2: '',
};

function parseMesesSet(str: string | null | undefined): Set<number> {
  if (!str) return new Set();
  return new Set(
    str
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => n >= 1 && n <= 12)
  );
}

export function GestionServicios({
  servicios,
  cargando,
  onCrear,
  onActualizar,
  onCambiarEstado,
}: GestionServiciosProps) {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<ServicioFormPayload>(INITIAL_FORM);
  const [guardando, setGuardando] = useState(false);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(INITIAL_FORM);
    setModalAbierto(true);
  };

  const abrirEditar = (s: Servicio) => {
    setEditandoId(s.id);
    setForm({
      nombre: s.nombre,
      categoria: s.categoria,
      frecuencia: s.frecuencia,
      reglaBimestral: s.reglaBimestral ?? 'PARES',
      mesAnual: s.mesAnual ?? 1,
      mesesAplicables: s.mesesAplicables ?? '2,4,6,9,11,12',
      urlPortal: s.urlPortal ?? '',
      codigoPago: s.codigoPago ?? '',
      codigoPago2: s.codigoPago2 ?? '',
      sinComprobantes: s.sinComprobantes,
      tipoPagoHabitual: s.tipoPagoHabitual ?? '',
      cantidadBoletas: s.cantidadBoletas ?? 1,
      etiquetaBoleta1: s.etiquetaBoleta1 ?? '',
      etiquetaBoleta2: s.etiquetaBoleta2 ?? '',
    });
    setModalAbierto(true);
  };

  const toggleMes = (mesNum: number) => {
    const set = parseMesesSet(form.mesesAplicables);
    if (set.has(mesNum)) {
      set.delete(mesNum);
    } else {
      set.add(mesNum);
    }
    const ordenado = Array.from(set).sort((a, b) => a - b).join(',');
    setForm({ ...form, mesesAplicables: ordenado });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const payload: ServicioFormPayload = {
        nombre: form.nombre.trim(),
        categoria: form.categoria.trim(),
        frecuencia: form.frecuencia,
        reglaBimestral: form.frecuencia === 'BIMESTRAL' ? form.reglaBimestral : null,
        mesAnual: form.frecuencia === 'ANUAL' ? form.mesAnual : null,
        mesesAplicables: form.frecuencia === 'PERSONALIZADA' ? form.mesesAplicables : null,
        urlPortal: form.urlPortal?.trim() || null,
        codigoPago: form.codigoPago?.trim() || null,
        codigoPago2: !form.sinComprobantes && form.cantidadBoletas === 2 ? form.codigoPago2?.trim() || null : null,
        sinComprobantes: form.sinComprobantes,
        tipoPagoHabitual: form.tipoPagoHabitual?.trim() || null,
        cantidadBoletas: form.sinComprobantes ? 1 : form.cantidadBoletas,
        etiquetaBoleta1: !form.sinComprobantes && form.cantidadBoletas === 2 ? form.etiquetaBoleta1?.trim() || null : null,
        etiquetaBoleta2: !form.sinComprobantes && form.cantidadBoletas === 2 ? form.etiquetaBoleta2?.trim() || null : null,
      };
      if (editandoId !== null) {
        await onActualizar(editandoId, payload);
      } else {
        await onCrear(payload);
      }
      setModalAbierto(false);
    } finally {
      setGuardando(false);
    }
  };

  const describirFrecuencia = (s: Servicio) => {
    if (s.frecuencia === 'MENSUAL') return 'Mensual';
    if (s.frecuencia === 'BIMESTRAL') {
      return `Bimestral (${s.reglaBimestral === 'PARES' ? 'meses pares' : 'meses impares'})`;
    }
    if (s.frecuencia === 'ANUAL') {
      const mesNombre = s.mesAnual ? NOMBRES_MESES[s.mesAnual - 1] : '';
      return `Anual (${mesNombre})`;
    }
    if (s.frecuencia === 'PERSONALIZADA') {
      const meses = Array.from(parseMesesSet(s.mesesAplicables))
        .sort((a, b) => a - b)
        .map((m) => NOMBRES_MESES_CORTOS[m - 1])
        .join(', ');
      return `Personalizada (${meses})`;
    }
    return 'Única vez';
  };

  const mesesActivos = parseMesesSet(form.mesesAplicables);

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Catálogo de Servicios</h2>
          <p className="text-base text-slate-600">
            Administrá los servicios, frecuencias, terrenos, portales y códigos de pago del hogar.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-base font-extrabold text-white hover:bg-blue-800 shadow-sm"
        >
          <Plus className="h-5 w-5" />
          Nuevo Servicio
        </button>
      </div>

      <div className="rounded-2xl bg-white border-2 border-slate-200 shadow-sm overflow-x-auto">
        {cargando && servicios.length === 0 ? (
          <div className="p-8 text-center text-slate-500">Cargando servicios...</div>
        ) : servicios.length === 0 ? (
          <div className="p-8 text-center text-slate-600">
            Todavía no hay servicios cargados. Hacé clic en <strong>Nuevo Servicio</strong> para agregar el primero.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-200 bg-slate-50 text-sm uppercase text-slate-600">
                <th className="py-3.5 px-4 font-bold">Servicio</th>
                <th className="py-3.5 px-4 font-bold">Categoría</th>
                <th className="py-3.5 px-4 font-bold">Frecuencia</th>
                <th className="py-3.5 px-4 font-bold">Modalidad / Códigos</th>
                <th className="py-3.5 px-4 font-bold">Estado</th>
                <th className="py-3.5 px-4 font-bold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base">
              {servicios.map((s) => (
                <tr key={s.id} className={cn(!s.activo && 'bg-slate-50 text-slate-500')}>
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    <div>{s.nombre}</div>
                    {s.cantidadBoletas === 2 && (
                      <span className="inline-block mt-0.5 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-900">
                        2 terrenos ({s.etiquetaBoleta1 || '1'} / {s.etiquetaBoleta2 || '2'})
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">{s.categoria}</td>
                  <td className="py-3.5 px-4 text-sm font-medium">{describirFrecuencia(s)}</td>
                  <td className="py-3.5 px-4 text-sm">
                    <div className="flex flex-col gap-1">
                      {s.sinComprobantes && (
                        <span className="text-indigo-800 font-semibold">
                          Sin boleta ({s.tipoPagoHabitual || 'Marca manual'})
                        </span>
                      )}
                      {s.codigoPago && (
                        <span className="font-mono text-slate-800">
                          {s.cantidadBoletas === 2 ? 'Cód 1: ' : 'Cód: '}
                          {s.codigoPago}
                        </span>
                      )}
                      {s.codigoPago2 && (
                        <span className="font-mono text-slate-800">Cód 2: {s.codigoPago2}</span>
                      )}
                      {s.urlPortal && (
                        <a
                          href={s.urlPortal}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Portal
                        </a>
                      )}
                      {!s.sinComprobantes && !s.codigoPago && !s.urlPortal && (
                        <span className="text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={cn(
                        'inline-flex rounded-full px-3 py-1 text-xs font-bold',
                        s.activo
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-200 text-slate-700'
                      )}
                    >
                      {s.activo ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => abrirEditar(s)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
                      >
                        <Pencil className="h-4 w-4" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => void onCambiarEstado(s.id, !s.activo)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-bold',
                          s.activo
                            ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        )}
                      >
                        <Power className="h-4 w-4" />
                        {s.activo ? 'Dar de baja' : 'Reactivar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Crear / Editar Servicio */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white border-2 border-slate-200 shadow-2xl p-6 my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-extrabold text-slate-900">
                {editandoId !== null ? 'Editar Servicio' : 'Nuevo Servicio'}
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Nombre *</label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
                  placeholder="Ej: EPE, Patente Cronos"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">Categoría *</label>
                  <select
                    value={form.categoria}
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
                  >
                    {CATEGORIAS_SUGERIDAS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">Frecuencia *</label>
                  <select
                    value={form.frecuencia}
                    onChange={(e) =>
                      setForm({ ...form, frecuencia: e.target.value as FrecuenciaServicio })
                    }
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
                  >
                    <option value="MENSUAL">Mensual</option>
                    <option value="BIMESTRAL">Bimestral (pares / impares)</option>
                    <option value="PERSONALIZADA">Meses personalizados</option>
                    <option value="ANUAL">Anual</option>
                    <option value="UNICA">Única vez</option>
                  </select>
                </div>
              </div>

              {form.frecuencia === 'BIMESTRAL' && (
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    Meses en que vence *
                  </label>
                  <select
                    value={form.reglaBimestral ?? 'PARES'}
                    onChange={(e) =>
                      setForm({ ...form, reglaBimestral: e.target.value as ReglaBimestral })
                    }
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
                  >
                    <option value="PARES">Meses pares (Feb, Abr, Jun, Ago, Oct, Dic)</option>
                    <option value="IMPARES">Meses impares (Ene, Mar, May, Jul, Sep, Nov)</option>
                  </select>
                </div>
              )}

              {form.frecuencia === 'PERSONALIZADA' && (
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1.5">
                    Seleccioná los meses en que se paga *
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                    {NOMBRES_MESES_CORTOS.map((nombreCorto, idx) => {
                      const mesNum = idx + 1;
                      const activo = mesesActivos.has(mesNum);
                      return (
                        <button
                          key={nombreCorto}
                          type="button"
                          onClick={() => toggleMes(mesNum)}
                          className={cn(
                            'rounded-lg border-2 py-1.5 text-sm font-bold transition-colors',
                            activo
                              ? 'bg-blue-700 border-blue-700 text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          )}
                        >
                          {nombreCorto}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {form.frecuencia === 'ANUAL' && (
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    Mes de vencimiento anual *
                  </label>
                  <select
                    value={form.mesAnual ?? 1}
                    onChange={(e) => setForm({ ...form, mesAnual: Number(e.target.value) })}
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
                  >
                    {NOMBRES_MESES.map((nombre, index) => (
                      <option key={nombre} value={index + 1}>
                        {nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Modalidad sin factura ni comprobante */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={form.sinComprobantes}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sinComprobantes: e.target.checked,
                        cantidadBoletas: e.target.checked ? 1 : form.cantidadBoletas,
                      })
                    }
                    className="h-5 w-5 rounded border-slate-300 text-blue-700"
                  />
                  Sin factura ni comprobante (débito automático / transferencia directa)
                </label>

                {form.sinComprobantes && (
                  <input
                    type="text"
                    value={form.tipoPagoHabitual ?? ''}
                    onChange={(e) => setForm({ ...form, tipoPagoHabitual: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-sm bg-white"
                    placeholder="Ej: Débito automático en tarjeta, Transferencia..."
                  />
                )}
              </div>

              {/* Cantidad de boletas / terrenos */}
              {!form.sinComprobantes && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-3">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      Cantidad de boletas por mes
                    </label>
                    <select
                      value={form.cantidadBoletas}
                      onChange={(e) =>
                        setForm({ ...form, cantidadBoletas: Number(e.target.value) })
                      }
                      className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
                    >
                      <option value={1}>1 boleta (normal)</option>
                      <option value={2}>2 boletas / terrenos (se paga completo con ambos comprobantes)</option>
                    </select>
                  </div>

                  {form.cantidadBoletas === 2 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nombre Terreno 1
                        </label>
                        <input
                          type="text"
                          value={form.etiquetaBoleta1 ?? ''}
                          onChange={(e) => setForm({ ...form, etiquetaBoleta1: e.target.value })}
                          className="w-full rounded-xl border-2 border-slate-300 px-3 py-1.5 text-sm bg-white"
                          placeholder="Ej: Azcuénaga 1841"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nombre Terreno 2
                        </label>
                        <input
                          type="text"
                          value={form.etiquetaBoleta2 ?? ''}
                          onChange={(e) => setForm({ ...form, etiquetaBoleta2: e.target.value })}
                          className="w-full rounded-xl border-2 border-slate-300 px-3 py-1.5 text-sm bg-white"
                          placeholder="Ej: Azcuénaga 1853"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">
                  Link al portal web (opcional)
                </label>
                <input
                  type="url"
                  value={form.urlPortal ?? ''}
                  onChange={(e) => setForm({ ...form, urlPortal: e.target.value })}
                  className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
                  placeholder="https://..."
                />
              </div>

              <div className={cn('grid gap-3', form.cantidadBoletas === 2 && !form.sinComprobantes ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1')}>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1">
                    {form.cantidadBoletas === 2 && !form.sinComprobantes
                      ? 'Código de pago 1 (opcional)'
                      : 'Código de pago / Nro. cliente (opcional)'}
                  </label>
                  <input
                    type="text"
                    value={form.codigoPago ?? ''}
                    onChange={(e) => setForm({ ...form, codigoPago: e.target.value })}
                    className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
                    placeholder="Ej: 1234567890"
                  />
                </div>

                {form.cantidadBoletas === 2 && !form.sinComprobantes && (
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1">
                      Código de pago 2 (opcional)
                    </label>
                    <input
                      type="text"
                      value={form.codigoPago2 ?? ''}
                      onChange={(e) => setForm({ ...form, codigoPago2: e.target.value })}
                      className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
                      placeholder="Ej: 9876543210"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="rounded-xl border-2 border-slate-300 px-4 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-base font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {guardando ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Save className="h-5 w-5" />
                  )}
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
