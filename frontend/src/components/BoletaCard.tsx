import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MinusCircle,
  FileText,
  Receipt,
  Printer,
  ExternalLink,
  Copy,
  Upload,
  Pencil,
  Trash2,
  Loader2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import type { Boleta } from '../types';
import {
  esVencida,
  formatearFechaCorta,
  formatearMoneda,
} from '../lib/formatters';
import { getArchivoUrl } from '../lib/api';
import { cn } from '../lib/utils';

interface BoletaCardProps {
  boleta: Boleta;
  isAdmin: boolean;
  onSubirFactura: (boletaId: number, file: File) => Promise<void>;
  onSubirComprobante: (boletaId: number, file: File) => Promise<void>;
  onEliminarArchivo: (boletaId: number, tipo: 'factura' | 'comprobante') => Promise<void>;
  onAbrirEditar: (boleta: Boleta) => void;
  onCopiarCodigo: (codigo: string, nombreServicio: string) => void;
}

export function BoletaCard({
  boleta,
  isAdmin,
  onSubirFactura,
  onSubirComprobante,
  onEliminarArchivo,
  onAbrirEditar,
  onCopiarCodigo,
}: BoletaCardProps) {
  const [subiendoFactura, setSubiendoFactura] = useState(false);
  const [subiendoComprobante, setSubiendoComprobante] = useState(false);
  const [dragFactura, setDragFactura] = useState(false);
  const [dragComprobante, setDragComprobante] = useState(false);

  const facturaInputRef = useRef<HTMLInputElement>(null);
  const comprobanteInputRef = useRef<HTMLInputElement>(null);

  const noAplica = boleta.estado === 'NO_APLICA';
  const pagado = boleta.estado === 'PAGADO';
  const pendiente = boleta.estado === 'PENDIENTE';
  const vencida = pendiente && esVencida(boleta.fechaVencimiento);

  const manejarFactura = async (file: File | undefined) => {
    if (!file) return;
    setSubiendoFactura(true);
    try {
      await onSubirFactura(boleta.id, file);
    } finally {
      setSubiendoFactura(false);
      if (facturaInputRef.current) facturaInputRef.current.value = '';
    }
  };

  const manejarComprobante = async (file: File | undefined) => {
    if (!file) return;
    setSubiendoComprobante(true);
    try {
      await onSubirComprobante(boleta.id, file);
    } finally {
      setSubiendoComprobante(false);
      if (comprobanteInputRef.current) comprobanteInputRef.current.value = '';
    }
  };

  return (
    <article
      className={cn(
        'rounded-2xl border-2 bg-white p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4 transition-all',
        noAplica && 'bg-slate-50/90 border-slate-200 opacity-75',
        pagado && 'border-emerald-200',
        pendiente && !vencida && 'border-amber-300',
        vencida && 'border-rose-300'
      )}
    >
      {/* Parte superior: Título, categoría, estado y monto */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {boleta.servicio.nombre}
            </h2>
            <span className="inline-block mt-1 rounded-full bg-slate-100 border border-slate-300 px-3 py-0.5 text-sm font-semibold text-slate-700">
              {boleta.servicio.categoria}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onAbrirEditar(boleta)}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100 shrink-0"
            >
              <Pencil className="h-4 w-4" />
              Editar datos
            </button>
          )}
        </div>

        {/* Badge de Estado Grande */}
        <div
          className={cn(
            'rounded-xl border-2 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5',
            pagado && 'bg-emerald-50 border-emerald-300 text-emerald-950',
            pendiente && !vencida && 'bg-amber-50 border-amber-300 text-amber-950',
            vencida && 'bg-rose-50 border-rose-300 text-rose-950',
            noAplica && 'bg-slate-100 border-slate-300 text-slate-700'
          )}
        >
          <div className="flex items-center gap-2 font-extrabold text-base sm:text-lg">
            {pagado && <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" />}
            {pendiente && !vencida && <Clock className="h-6 w-6 text-amber-700 shrink-0" />}
            {vencida && <AlertCircle className="h-6 w-6 text-rose-700 shrink-0" />}
            {noAplica && <MinusCircle className="h-6 w-6 text-slate-500 shrink-0" />}

            <span>
              {pagado && 'PAGADO'}
              {pendiente && (vencida ? 'VENCIDA — PENDIENTE DE PAGO' : 'PENDIENTE DE PAGO')}
              {noAplica && 'NO CORRESPONDE ESTE MES'}
            </span>
          </div>

          <div className="text-sm sm:text-base font-semibold">
            {pagado && (
              <span>
                {boleta.fechaPago
                  ? `Pagado el ${formatearFechaCorta(boleta.fechaPago)}`
                  : 'Pago registrado'}
                {boleta.metodoPago ? ` con ${boleta.metodoPago}` : ''}
              </span>
            )}
            {pendiente && (
              <span>
                {boleta.fechaVencimiento
                  ? `Vence el ${formatearFechaCorta(boleta.fechaVencimiento)}`
                  : 'Sin fecha de vencimiento'}
              </span>
            )}
          </div>
        </div>

        {/* Monto y Consumo */}
        {!noAplica && (
          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Monto</p>
              <p className="text-3xl font-extrabold text-slate-900">
                {formatearMoneda(boleta.monto)}
              </p>
            </div>

            {boleta.consumoDetalle && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-1.5 text-base font-bold text-blue-900">
                Consumo: {boleta.consumoDetalle}
              </div>
            )}
          </div>
        )}

        {boleta.observaciones && (
          <p className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-sm text-slate-700">
            <strong>Nota:</strong> {boleta.observaciones}
          </p>
        )}
      </div>

      {/* Botones de Acción Grandes (Consulta + Admin) */}
      <div className="space-y-3 pt-2 border-t-2 border-slate-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {boleta.archivoFactura ? (
            <a
              href={getArchivoUrl(boleta.id, 'factura')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-900 hover:bg-slate-100 transition-colors min-h-[52px]"
            >
              <FileText className="h-5 w-5 text-blue-700 shrink-0" />
              Ver Factura
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-slate-100 px-4 py-3 text-base font-semibold text-slate-400 cursor-not-allowed min-h-[52px]"
            >
              <FileText className="h-5 w-5 shrink-0" />
              Sin Factura
            </button>
          )}

          {boleta.archivoComprobante ? (
            <a
              href={getArchivoUrl(boleta.id, 'comprobante')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-900 hover:bg-slate-100 transition-colors min-h-[52px]"
            >
              <Receipt className="h-5 w-5 text-emerald-700 shrink-0" />
              Ver Comprobante
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-slate-100 px-4 py-3 text-base font-semibold text-slate-400 cursor-not-allowed min-h-[52px]"
            >
              <Receipt className="h-5 w-5 shrink-0" />
              Sin Comprobante
            </button>
          )}
        </div>

        {boleta.archivoUnificado && (
          <a
            href={getArchivoUrl(boleta.id, 'unificado')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-4 py-3.5 text-lg font-extrabold text-white hover:bg-blue-800 shadow-sm transition-colors min-h-[54px]"
          >
            <Printer className="h-6 w-6 shrink-0" />
            Imprimir Frente y Dorso
          </a>
        )}
      </div>

      {/* Controles Extra de Modo Administrador */}
      {isAdmin && (
        <div className="pt-3 border-t-2 border-dashed border-indigo-200 space-y-3">
          {/* Accesos rápidos Portal + Código */}
          {(boleta.servicio.urlPortal || boleta.servicio.codigoPago) && (
            <div className="flex flex-wrap gap-2">
              {boleta.servicio.urlPortal && (
                <a
                  href={boleta.servicio.urlPortal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-sm font-bold text-indigo-900 hover:bg-indigo-100"
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir Portal
                </a>
              )}
              {boleta.servicio.codigoPago && (
                <button
                  type="button"
                  onClick={() => onCopiarCodigo(boleta.servicio.codigoPago!, boleta.servicio.nombre)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-200"
                >
                  <Copy className="h-4 w-4" />
                  Copiar Código ({boleta.servicio.codigoPago})
                </button>
              )}
            </div>
          )}

          {/* Zonas Drag & Drop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Zona 1: Factura */}
            <div className="space-y-1.5">
              <div
                onClick={() => !subiendoFactura && facturaInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragFactura(true);
                }}
                onDragLeave={() => setDragFactura(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragFactura(false);
                  void manejarFactura(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  'cursor-pointer rounded-xl border-2 border-dashed p-3 text-center transition-colors',
                  dragFactura
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/50',
                  subiendoFactura && 'pointer-events-none opacity-80'
                )}
              >
                <input
                  ref={facturaInputRef}
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void manejarFactura(e.target.files?.[0])}
                />
                {subiendoFactura ? (
                  <div className="flex flex-col items-center gap-1 text-blue-800 text-sm font-bold">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-4 w-4" />
                      Leyendo datos con IA...
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-700 text-sm font-semibold">
                    <Upload className="h-5 w-5 text-blue-700" />
                    <span>
                      {boleta.archivoFactura ? 'Reemplazar Factura' : 'Arrastrar Factura'}
                    </span>
                    <span className="text-xs text-slate-500">PDF o Imagen</span>
                  </div>
                )}
              </div>

              {boleta.archivoFactura && (
                <button
                  type="button"
                  onClick={() => void onEliminarArchivo(boleta.id, 'factura')}
                  className="w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-rose-700 hover:underline py-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar factura
                </button>
              )}
            </div>

            {/* Zona 2: Comprobante */}
            <div className="space-y-1.5">
              <div
                onClick={() => !subiendoComprobante && comprobanteInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragComprobante(true);
                }}
                onDragLeave={() => setDragComprobante(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragComprobante(false);
                  void manejarComprobante(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  'cursor-pointer rounded-xl border-2 border-dashed p-3 text-center transition-colors',
                  dragComprobante
                    ? 'border-emerald-600 bg-emerald-50'
                    : 'border-slate-300 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50/50',
                  subiendoComprobante && 'pointer-events-none opacity-80'
                )}
              >
                <input
                  ref={comprobanteInputRef}
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void manejarComprobante(e.target.files?.[0])}
                />
                {subiendoComprobante ? (
                  <div className="flex flex-col items-center gap-1 text-emerald-800 text-sm font-bold">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Guardando comprobante...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-700 text-sm font-semibold">
                    <Upload className="h-5 w-5 text-emerald-700" />
                    <span>
                      {boleta.archivoComprobante ? 'Reemplazar Comprobante' : 'Arrastrar Comprobante'}
                    </span>
                    <span className="text-xs text-slate-500">PDF o Imagen</span>
                  </div>
                )}
              </div>

              {boleta.archivoComprobante && (
                <button
                  type="button"
                  onClick={() => void onEliminarArchivo(boleta.id, 'comprobante')}
                  className="w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-rose-700 hover:underline py-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar comprobante
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
