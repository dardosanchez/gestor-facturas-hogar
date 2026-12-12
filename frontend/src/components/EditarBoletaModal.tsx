import { useEffect, useState, type FormEvent } from 'react';
import { X, Loader2, Save } from 'lucide-react';
import type { Boleta, BoletaUpdatePayload, EstadoBoleta } from '../types';
import { METODOS_PAGO } from '../lib/formatters';
import { cn } from '../lib/utils';

interface EditarBoletaModalProps {
  boleta: Boleta | null;
  onClose: () => void;
  onGuardar: (boletaId: number, payload: BoletaUpdatePayload) => Promise<void>;
}

export function EditarBoletaModal({ boleta, onClose, onGuardar }: EditarBoletaModalProps) {
  const [monto, setMonto] = useState('');
  const [fechaVencimiento, setFechaVencimiento] = useState('');
  const [estado, setEstado] = useState<EstadoBoleta>('PENDIENTE');
  const [metodoPago, setMetodoPago] = useState('');
  const [fechaPago, setFechaPago] = useState('');
  const [consumoDetalle, setConsumoDetalle] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!boleta) return;
    setMonto(boleta.monto !== null ? String(boleta.monto) : '');
    setFechaVencimiento(boleta.fechaVencimiento ?? '');
    setEstado(boleta.estado);
    setMetodoPago(boleta.metodoPago ?? boleta.servicio.tipoPagoHabitual ?? '');
    setFechaPago(boleta.fechaPago ?? '');
    setConsumoDetalle(boleta.consumoDetalle ?? '');
    setObservaciones(boleta.observaciones ?? '');
  }, [boleta]);

  if (!boleta) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const montoNum = monto.trim() === '' ? null : Number(monto.replace(',', '.'));
      await onGuardar(boleta.id, {
        monto: montoNum !== null && !Number.isNaN(montoNum) ? montoNum : null,
        fechaVencimiento: fechaVencimiento || null,
        estado,
        metodoPago: metodoPago.trim() || null,
        fechaPago: fechaPago || null,
        consumoDetalle: consumoDetalle.trim() || null,
        observaciones: observaciones.trim() || null,
      });
      onClose();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl bg-white border-2 border-slate-200 shadow-2xl p-6 my-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Editar boleta</h2>
            <p className="text-sm font-semibold text-slate-600">{boleta.servicio.nombre}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Monto ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
                placeholder="45200.00"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Vencimiento</label>
              <input
                type="date"
                value={fechaVencimiento}
                onChange={(e) => setFechaVencimiento(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Estado</label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as EstadoBoleta)}
                className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white"
              >
                <option value="PENDIENTE">Pendiente de pago</option>
                <option value="PAGADO">Pagado</option>
                <option value="BONIFICADO">Bonificado (sin pago)</option>
                <option value="NO_APLICA">No corresponde este mes</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1">Fecha de pago</label>
              <input
                type="date"
                value={fechaPago}
                onChange={(e) => setFechaPago(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1.5">Medio de pago</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {METODOS_PAGO.map((metodo) => (
                <button
                  key={metodo}
                  type="button"
                  onClick={() => setMetodoPago(metodo)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-sm font-semibold transition-colors',
                    metodoPago === metodo
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                  )}
                >
                  {metodo}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={metodoPago}
              onChange={(e) => setMetodoPago(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
              placeholder="Ej: Mercado Pago, Transferencia, Débito automático..."
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1">
              Detalle de consumo (opcional)
            </label>
            <input
              type="text"
              value={consumoDetalle}
              onChange={(e) => setConsumoDetalle(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
              placeholder="Ej: 340 kWh, 45 m3"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-800 mb-1">Observaciones</label>
            <textarea
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base"
              placeholder="Notas adicionales..."
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-slate-300 px-4 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-base font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {guardando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
