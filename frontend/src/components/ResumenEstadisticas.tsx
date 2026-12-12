import { useState } from 'react';
import {
  CheckCircle2,
  Wallet,
  TrendingUp,
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { Estadisticas } from '../types';
import { formatearMoneda } from '../lib/formatters';
import { GraficoGastos } from './GraficoGastos';

interface ResumenEstadisticasProps {
  estadisticas: Estadisticas | null;
  cargando: boolean;
}

export function ResumenEstadisticas({ estadisticas, cargando }: ResumenEstadisticasProps) {
  const [mostrarGrafico, setMostrarGrafico] = useState(false);

  if (cargando && !estadisticas) {
    return (
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-white border-2 border-slate-200 animate-pulse p-5" />
        ))}
      </section>
    );
  }

  if (!estadisticas) return null;

  const {
    cantidadTotal,
    cantidadPagadas,
    totalMes,
    totalPagado,
    totalPendiente,
    servicioMasCaro,
    mayorAumento,
    evolucionUltimos6Meses,
  } = estadisticas;

  const porcentajeProgreso =
    cantidadTotal > 0 ? Math.round((cantidadPagadas / cantidadTotal) * 100) : 0;
  const todoAlDia = cantidadTotal > 0 && cantidadPagadas === cantidadTotal;

  return (
    <section className="mb-8 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Tarjeta 1: Progreso */}
        <div className="rounded-2xl bg-white border-2 border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2.5 text-slate-700 font-bold text-base mb-2">
            <CheckCircle2 className={todoAlDia ? 'h-6 w-6 text-emerald-600' : 'h-6 w-6 text-blue-600'} />
            <span>Progreso del mes</span>
          </div>

          <div className="my-1">
            {cantidadTotal === 0 ? (
              <p className="text-lg font-bold text-slate-700">
                Sin servicios activos este mes
              </p>
            ) : todoAlDia ? (
              <p className="text-xl font-extrabold text-emerald-800">
                ¡Todo al día este mes!
              </p>
            ) : (
              <p className="text-xl font-extrabold text-slate-900">
                {cantidadPagadas} de {cantidadTotal} servicios pagados
              </p>
            )}
          </div>

          <div className="mt-3">
            <div className="w-full h-4 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${porcentajeProgreso}%` }}
              />
            </div>
            <p className="text-sm font-semibold text-slate-600 mt-1.5">
              {cantidadTotal > 0 ? `${porcentajeProgreso}% completado` : 'Agregá servicios desde Administrar'}
            </p>
          </div>
        </div>

        {/* Tarjeta 2: Total del Mes */}
        <div className="rounded-2xl bg-white border-2 border-slate-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2.5 text-slate-700 font-bold text-base mb-2">
            <Wallet className="h-6 w-6 text-blue-700" />
            <span>Total del mes</span>
          </div>

          <p className="text-3xl font-extrabold text-slate-900 tracking-tight my-1">
            {formatearMoneda(totalMes)}
          </p>

          <div className="mt-3 pt-2.5 border-t border-slate-200 flex flex-wrap gap-x-4 gap-y-1 text-base font-semibold">
            <span className="text-emerald-800">
              Pagado: <strong>{formatearMoneda(totalPagado)}</strong>
            </span>
            <span className="text-amber-900">
              Falta pagar: <strong>{formatearMoneda(totalPendiente)}</strong>
            </span>
          </div>
        </div>

        {/* Tarjeta 3: Destacados del Mes */}
        <div className="rounded-2xl bg-white border-2 border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3">
          <div className="flex items-center gap-2.5 text-slate-700 font-bold text-base">
            <Award className="h-6 w-6 text-amber-600" />
            <span>Destacados del mes</span>
          </div>

          <div className="space-y-2.5 text-base">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Servicio más caro
              </p>
              {servicioMasCaro ? (
                <p className="font-bold text-slate-900">
                  {servicioMasCaro.nombre}:{' '}
                  <span className="text-blue-900">{formatearMoneda(servicioMasCaro.monto)}</span>{' '}
                  <span className="text-sm font-semibold text-slate-600">
                    ({servicioMasCaro.porcentajeDelTotal}%)
                  </span>
                </p>
              ) : (
                <p className="text-slate-500 text-sm">Todavía no hay montos cargados</p>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5 text-rose-600" />
                Mayor aumento
              </p>
              {mayorAumento ? (
                <p className="font-bold text-slate-900">
                  {mayorAumento.nombre}:{' '}
                  <span className="text-rose-700">+{mayorAumento.porcentajeAumento}%</span>{' '}
                  <span className="text-sm font-semibold text-slate-600">
                    (+{formatearMoneda(mayorAumento.diferenciaPesos)} vs. pago anterior)
                  </span>
                </p>
              ) : (
                <p className="text-slate-500 text-sm">Sin aumentos respecto al período anterior</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Botón colapsable para Gráfico de Gastos */}
      <div className="rounded-2xl bg-white border-2 border-slate-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setMostrarGrafico((prev) => !prev)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
          aria-expanded={mostrarGrafico}
        >
          <span className="inline-flex items-center gap-2.5 text-lg font-bold text-slate-900">
            <BarChart3 className="h-6 w-6 text-blue-700" />
            Ver Gráfico de Gastos (últimos 6 meses)
          </span>
          <span className="inline-flex items-center gap-1.5 text-base font-semibold text-blue-700">
            {mostrarGrafico ? (
              <>
                Ocultar
                <ChevronUp className="h-5 w-5" />
              </>
            ) : (
              <>
                Mostrar
                <ChevronDown className="h-5 w-5" />
              </>
            )}
          </span>
        </button>

        {mostrarGrafico && (
          <div className="border-t-2 border-slate-100 p-5">
            <GraficoGastos evolucion={evolucionUltimos6Meses} />
          </div>
        )}
      </div>
    </section>
  );
}
