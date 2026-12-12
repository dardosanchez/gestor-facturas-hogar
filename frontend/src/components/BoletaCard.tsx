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
  Gift,
  CreditCard,
  Check,
  RotateCcw,
} from 'lucide-react';
import type { Boleta, EstadoBoleta, TipoArchivoEliminable } from '../types';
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
  onSubirFactura: (boletaId: number, file: File, slot: 1 | 2) => Promise<void>;
  onSubirComprobante: (boletaId: number, file: File, slot: 1 | 2) => Promise<void>;
  onEliminarArchivo: (boletaId: number, tipo: TipoArchivoEliminable) => Promise<void>;
  onAbrirEditar: (boleta: Boleta) => void;
  onCopiarCodigo: (codigo: string, etiqueta: string) => void;
  onCambioEstadoRapido: (boleta: Boleta, nuevoEstado: EstadoBoleta) => Promise<void>;
}

interface DropZoneProps {
  label: string;
  replaceLabel: string;
  hasFile: boolean;
  uploading: boolean;
  uploadingText: string;
  accent: 'blue' | 'emerald';
  onUpload: (file: File) => void;
  onDelete: () => void;
  deleteLabel: string;
}

function UploadDropZone({
  label,
  replaceLabel,
  hasFile,
  uploading,
  uploadingText,
  accent,
  onUpload,
  onDelete,
  deleteLabel,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="space-y-1">
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onUpload(f);
        }}
        className={cn(
          'cursor-pointer rounded-xl border-2 border-dashed p-2.5 text-center transition-colors',
          dragging && accent === 'blue' && 'border-blue-600 bg-blue-50',
          dragging && accent === 'emerald' && 'border-emerald-600 bg-emerald-50',
          !dragging && accent === 'blue' && 'border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/50',
          !dragging && accent === 'emerald' && 'border-slate-300 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50/50',
          uploading && 'pointer-events-none opacity-80'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
            if (inputRef.current) inputRef.current.value = '';
          }}
        />
        {uploading ? (
          <div
            className={cn(
              'flex flex-col items-center gap-1 text-xs font-bold',
              accent === 'blue' ? 'text-blue-800' : 'text-emerald-800'
            )}
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="inline-flex items-center gap-1">
              {accent === 'blue' && <Sparkles className="h-3.5 w-3.5" />}
              {uploadingText}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-0.5 text-slate-700 text-xs sm:text-sm font-semibold">
            <Upload className={cn('h-4 w-4', accent === 'blue' ? 'text-blue-700' : 'text-emerald-700')} />
            <span>{hasFile ? replaceLabel : label}</span>
            <span className="text-[11px] text-slate-500">PDF o Imagen</span>
          </div>
        )}
      </div>

      {hasFile && (
        <button
          type="button"
          onClick={onDelete}
          className="w-full inline-flex items-center justify-center gap-1 text-xs font-bold text-rose-700 hover:underline py-0.5"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {deleteLabel}
        </button>
      )}
    </div>
  );
}

export function BoletaCard({
  boleta,
  isAdmin,
  onSubirFactura,
  onSubirComprobante,
  onEliminarArchivo,
  onAbrirEditar,
  onCopiarCodigo,
  onCambioEstadoRapido,
}: BoletaCardProps) {
  const [subiendoKey, setSubiendoKey] = useState<string | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);

  const noAplica = boleta.estado === 'NO_APLICA';
  const pagado = boleta.estado === 'PAGADO';
  const bonificado = boleta.estado === 'BONIFICADO';
  const pendiente = boleta.estado === 'PENDIENTE';
  const vencida = pendiente && esVencida(boleta.fechaVencimiento);

  const esDoble = boleta.servicio.cantidadBoletas === 2;
  const sinComprobantes = boleta.servicio.sinComprobantes;

  const label1 = boleta.servicio.etiquetaBoleta1 || 'Terreno 1';
  const label2 = boleta.servicio.etiquetaBoleta2 || 'Terreno 2';

  const comprobantesCargados =
    (boleta.archivoComprobante ? 1 : 0) + (boleta.archivoComprobante2 ? 1 : 0);
  const ambosUnificados =
    esDoble &&
    Boolean(
      boleta.archivoFactura &&
        boleta.archivoComprobante &&
        boleta.archivoFactura2 &&
        boleta.archivoComprobante2
    );

  const ejecutarSubida = async (key: string, fn: () => Promise<void>) => {
    setSubiendoKey(key);
    try {
      await fn();
    } finally {
      setSubiendoKey(null);
    }
  };

  const ejecutarEstadoRapido = async (nuevoEstado: EstadoBoleta) => {
    setCambiandoEstado(true);
    try {
      await onCambioEstadoRapido(boleta, nuevoEstado);
    } finally {
      setCambiandoEstado(false);
    }
  };

  return (
    <article
      className={cn(
        'rounded-2xl border-2 bg-white p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4 transition-all',
        noAplica && 'bg-slate-50/90 border-slate-200 opacity-75',
        pagado && 'border-emerald-200',
        bonificado && 'border-sky-300 bg-sky-50/20',
        pendiente && !vencida && 'border-amber-300',
        vencida && 'border-rose-300'
      )}
    >
      {/* Parte superior: Título, categoría, estado y monto */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                {boleta.servicio.nombre}
              </h2>
              {esDoble && (
                <span className="rounded-full bg-blue-100 border border-blue-300 px-2.5 py-0.5 text-xs font-bold text-blue-900">
                  2 terrenos
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="inline-block rounded-full bg-slate-100 border border-slate-300 px-3 py-0.5 text-sm font-semibold text-slate-700">
                {boleta.servicio.categoria}
              </span>
              {sinComprobantes && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  <CreditCard className="h-3.5 w-3.5" />
                  {boleta.servicio.tipoPagoHabitual || 'Sin boleta'}
                </span>
              )}
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onAbrirEditar(boleta)}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100 shrink-0"
            >
              <Pencil className="h-4 w-4" />
              Editar
            </button>
          )}
        </div>

        {/* Badge de Estado Grande */}
        <div
          className={cn(
            'rounded-xl border-2 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5',
            pagado && 'bg-emerald-50 border-emerald-300 text-emerald-950',
            bonificado && 'bg-sky-50 border-sky-300 text-sky-950',
            pendiente && !vencida && 'bg-amber-50 border-amber-300 text-amber-950',
            vencida && 'bg-rose-50 border-rose-300 text-rose-950',
            noAplica && 'bg-slate-100 border-slate-300 text-slate-700'
          )}
        >
          <div className="flex items-center gap-2 font-extrabold text-base sm:text-lg">
            {pagado && <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" />}
            {bonificado && <Gift className="h-6 w-6 text-sky-700 shrink-0" />}
            {pendiente && !vencida && <Clock className="h-6 w-6 text-amber-700 shrink-0" />}
            {vencida && <AlertCircle className="h-6 w-6 text-rose-700 shrink-0" />}
            {noAplica && <MinusCircle className="h-6 w-6 text-slate-500 shrink-0" />}

            <span>
              {pagado && 'PAGADO'}
              {bonificado && 'BONIFICADO'}
              {pendiente && (vencida ? 'VENCIDA — PENDIENTE' : 'PENDIENTE DE PAGO')}
              {noAplica && 'NO CORRESPONDE ESTE MES'}
            </span>
          </div>

          <div className="text-sm sm:text-base font-semibold">
            {pagado && (
              <span>
                {boleta.fechaPago
                  ? `Pagado el ${formatearFechaCorta(boleta.fechaPago)}`
                  : 'Pago registrado'}
                {boleta.metodoPago ? ` (${boleta.metodoPago})` : ''}
              </span>
            )}
            {bonificado && <span>No corresponde pagar este mes</span>}
            {pendiente && (
              <span>
                {esDoble && comprobantesCargados === 1
                  ? '1 de 2 pagos cargados'
                  : boleta.fechaVencimiento
                    ? `Vence el ${formatearFechaCorta(boleta.fechaVencimiento)}`
                    : 'Sin fecha de vencimiento'}
              </span>
            )}
          </div>
        </div>

        {/* Monto y Consumo */}
        {!noAplica && !bonificado && (!sinComprobantes || boleta.monto !== null) && (
          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {esDoble ? 'Monto total (ambos terrenos)' : 'Monto'}
              </p>
              <p className="text-3xl font-extrabold text-slate-900">
                {formatearMoneda(boleta.monto)}
              </p>
              {esDoble && (boleta.montoItem1 !== null || boleta.montoItem2 !== null) && (
                <p className="text-xs font-semibold text-slate-600 mt-0.5">
                  {label1}: {formatearMoneda(boleta.montoItem1)} · {label2}:{' '}
                  {formatearMoneda(boleta.montoItem2)}
                </p>
              )}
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

      {/* Área de Archivos / Acción en Modo Consulta */}
      <div className="space-y-3 pt-2 border-t-2 border-slate-100">
        {sinComprobantes ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-base text-slate-700 flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-indigo-600 shrink-0" />
            <span>
              {boleta.servicio.tipoPagoHabitual
                ? `${boleta.servicio.tipoPagoHabitual} — no requiere factura ni comprobante.`
                : 'Este servicio no requiere factura ni comprobante.'}
            </span>
          </div>
        ) : esDoble ? (
          /* Vista de 2 terrenos en una misma tarjeta */
          <div className="space-y-3">
            {[
              {
                label: label1,
                factura: boleta.archivoFactura,
                comprobante: boleta.archivoComprobante,
                tipoF: 'factura' as const,
                tipoC: 'comprobante' as const,
              },
              {
                label: label2,
                factura: boleta.archivoFactura2,
                comprobante: boleta.archivoComprobante2,
                tipoF: 'factura2' as const,
                tipoC: 'comprobante2' as const,
              },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <p className="text-sm font-extrabold text-slate-800">{item.label}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {item.factura ? (
                    <a
                      href={getArchivoUrl(boleta.id, item.tipoF)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 text-sm sm:text-base font-bold text-slate-900 hover:bg-slate-100 min-h-[46px]"
                    >
                      <FileText className="h-5 w-5 text-blue-700 shrink-0" />
                      Ver Factura
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm sm:text-base font-semibold text-slate-400 cursor-not-allowed min-h-[46px]"
                    >
                      <FileText className="h-5 w-5 shrink-0" />
                      Sin Factura
                    </button>
                  )}

                  {item.comprobante ? (
                    <a
                      href={getArchivoUrl(boleta.id, item.tipoC)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 text-sm sm:text-base font-bold text-slate-900 hover:bg-slate-100 min-h-[46px]"
                    >
                      <Receipt className="h-5 w-5 text-emerald-700 shrink-0" />
                      Ver Comprobante
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm sm:text-base font-semibold text-slate-400 cursor-not-allowed min-h-[46px]"
                    >
                      <Receipt className="h-5 w-5 shrink-0" />
                      Sin Comprobante
                    </button>
                  )}
                </div>
              </div>
            ))}

            {boleta.archivoUnificado && (
              <a
                href={getArchivoUrl(boleta.id, 'unificado')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-4 py-3.5 text-base sm:text-lg font-extrabold text-white hover:bg-blue-800 shadow-sm min-h-[54px]"
              >
                <Printer className="h-6 w-6 shrink-0" />
                {ambosUnificados
                  ? 'Imprimir Frente y Dorso (2 terrenos)'
                  : `Imprimir Frente y Dorso (${label1})`}
              </a>
            )}
            {!ambosUnificados && boleta.archivoUnificado2 && (
              <a
                href={getArchivoUrl(boleta.id, 'unificado2')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-700 px-4 py-3.5 text-base sm:text-lg font-extrabold text-white hover:bg-blue-800 shadow-sm min-h-[54px]"
              >
                <Printer className="h-6 w-6 shrink-0" />
                Imprimir Frente y Dorso ({label2})
              </a>
            )}
          </div>
        ) : (
          /* Vista estándar de 1 boleta */
          <>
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
          </>
        )}
      </div>

      {/* Controles Extra de Modo Administrador */}
      {isAdmin && (
        <div className="pt-3 border-t-2 border-dashed border-indigo-200 space-y-3">
          {/* Acciones rápidas en 1 clic: Marcar Pagado / Bonificado */}
          <div className="flex flex-wrap gap-2">
            {!pagado ? (
              <button
                type="button"
                disabled={cambiandoEstado}
                onClick={() => void ejecutarEstadoRapido('PAGADO')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {cambiandoEstado ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Marcar Pagado
              </button>
            ) : (
              <button
                type="button"
                disabled={cambiandoEstado}
                onClick={() => void ejecutarEstadoRapido('PENDIENTE')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                <RotateCcw className="h-4 w-4" />
                Volver a Pendiente
              </button>
            )}

            {!bonificado && !noAplica && (
              <button
                type="button"
                disabled={cambiandoEstado}
                onClick={() => void ejecutarEstadoRapido('BONIFICADO')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm font-bold text-sky-900 hover:bg-sky-100 disabled:opacity-60"
              >
                <Gift className="h-4 w-4" />
                Bonificado
              </button>
            )}

            {boleta.servicio.urlPortal && (
              <a
                href={boleta.servicio.urlPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-sm font-bold text-indigo-900 hover:bg-indigo-100"
              >
                <ExternalLink className="h-4 w-4" />
                Abrir Portal
              </a>
            )}
          </div>

          {/* Botones de copia de códigos de pago */}
          {(boleta.servicio.codigoPago || boleta.servicio.codigoPago2) && (
            <div className="flex flex-wrap gap-2">
              {boleta.servicio.codigoPago && (
                <button
                  type="button"
                  onClick={() =>
                    onCopiarCodigo(
                      boleta.servicio.codigoPago!,
                      esDoble ? `${boleta.servicio.nombre} (${label1})` : boleta.servicio.nombre
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {esDoble ? `Cód. ${label1}: ` : 'Copiar Cód.: '}
                  {boleta.servicio.codigoPago}
                </button>
              )}
              {esDoble && boleta.servicio.codigoPago2 && (
                <button
                  type="button"
                  onClick={() =>
                    onCopiarCodigo(
                      boleta.servicio.codigoPago2!,
                      `${boleta.servicio.nombre} (${label2})`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-300 px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Cód. {label2}: {boleta.servicio.codigoPago2}
                </button>
              )}
            </div>
          )}

          {/* Zonas Drag & Drop (solo si el servicio usa archivos) */}
          {!sinComprobantes && !esDoble && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <UploadDropZone
                label="Arrastrar Factura"
                replaceLabel="Reemplazar Factura"
                hasFile={Boolean(boleta.archivoFactura)}
                uploading={subiendoKey === 'f1'}
                uploadingText="Leyendo datos con IA..."
                accent="blue"
                onUpload={(f) => void ejecutarSubida('f1', () => onSubirFactura(boleta.id, f, 1))}
                onDelete={() => void onEliminarArchivo(boleta.id, 'factura')}
                deleteLabel="Quitar factura"
              />
              <UploadDropZone
                label="Arrastrar Comprobante"
                replaceLabel="Reemplazar Comprobante"
                hasFile={Boolean(boleta.archivoComprobante)}
                uploading={subiendoKey === 'c1'}
                uploadingText="Guardando..."
                accent="emerald"
                onUpload={(f) =>
                  void ejecutarSubida('c1', () => onSubirComprobante(boleta.id, f, 1))
                }
                onDelete={() => void onEliminarArchivo(boleta.id, 'comprobante')}
                deleteLabel="Quitar comprobante"
              />
            </div>
          )}

          {!sinComprobantes && esDoble && (
            <div className="space-y-3">
              {/* Slot 1 */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-3 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-900">
                  Subir archivos — {label1}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <UploadDropZone
                    label="Factura 1"
                    replaceLabel="Reemplazar Factura 1"
                    hasFile={Boolean(boleta.archivoFactura)}
                    uploading={subiendoKey === 'f1'}
                    uploadingText="Leyendo con IA..."
                    accent="blue"
                    onUpload={(f) =>
                      void ejecutarSubida('f1', () => onSubirFactura(boleta.id, f, 1))
                    }
                    onDelete={() => void onEliminarArchivo(boleta.id, 'factura')}
                    deleteLabel="Quitar factura 1"
                  />
                  <UploadDropZone
                    label="Comprobante 1"
                    replaceLabel="Reemplazar Comp. 1"
                    hasFile={Boolean(boleta.archivoComprobante)}
                    uploading={subiendoKey === 'c1'}
                    uploadingText="Guardando..."
                    accent="emerald"
                    onUpload={(f) =>
                      void ejecutarSubida('c1', () => onSubirComprobante(boleta.id, f, 1))
                    }
                    onDelete={() => void onEliminarArchivo(boleta.id, 'comprobante')}
                    deleteLabel="Quitar comprobante 1"
                  />
                </div>
              </div>

              {/* Slot 2 */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-3 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-indigo-900">
                  Subir archivos — {label2}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <UploadDropZone
                    label="Factura 2"
                    replaceLabel="Reemplazar Factura 2"
                    hasFile={Boolean(boleta.archivoFactura2)}
                    uploading={subiendoKey === 'f2'}
                    uploadingText="Leyendo con IA..."
                    accent="blue"
                    onUpload={(f) =>
                      void ejecutarSubida('f2', () => onSubirFactura(boleta.id, f, 2))
                    }
                    onDelete={() => void onEliminarArchivo(boleta.id, 'factura2')}
                    deleteLabel="Quitar factura 2"
                  />
                  <UploadDropZone
                    label="Comprobante 2"
                    replaceLabel="Reemplazar Comp. 2"
                    hasFile={Boolean(boleta.archivoComprobante2)}
                    uploading={subiendoKey === 'c2'}
                    uploadingText="Guardando..."
                    accent="emerald"
                    onUpload={(f) =>
                      void ejecutarSubida('c2', () => onSubirComprobante(boleta.id, f, 2))
                    }
                    onDelete={() => void onEliminarArchivo(boleta.id, 'comprobante2')}
                    deleteLabel="Quitar comprobante 2"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
