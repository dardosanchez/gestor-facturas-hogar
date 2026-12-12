import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { EvolucionMes } from '../types';
import { formatearMoneda } from '../lib/formatters';

interface GraficoGastosProps {
  evolucion: EvolucionMes[];
}

export function GraficoGastos({ evolucion }: GraficoGastosProps) {
  const [servicioSeleccionado, setServicioSeleccionado] = useState<string>('TODOS');

  const opcionesServicios = useMemo(() => {
    const mapa = new Map<number, string>();
    for (const mes of evolucion) {
      for (const item of mes.porServicio) {
        mapa.set(item.servicioId, item.nombre);
      }
    }
    return Array.from(mapa.entries())
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [evolucion]);

  const datosGrafico = useMemo(() => {
    return evolucion.map((m) => {
      if (servicioSeleccionado === 'TODOS') {
        return {
          etiqueta: m.etiquetaMes,
          monto: Number(m.totalMes ?? 0),
        };
      }
      const id = Number(servicioSeleccionado);
      const encontrado = m.porServicio.find((s) => s.servicioId === id);
      return {
        etiqueta: m.etiquetaMes,
        monto: encontrado ? Number(encontrado.monto) : 0,
      };
    });
  }, [evolucion, servicioSeleccionado]);

  const tieneDatos = datosGrafico.some((d) => d.monto > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-base text-slate-700 font-medium">
          Evolución mensual de gastos registrados:
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="filtro-servicio-grafico" className="text-base font-bold text-slate-800">
            Mostrar:
          </label>
          <select
            id="filtro-servicio-grafico"
            value={servicioSeleccionado}
            onChange={(e) => setServicioSeleccionado(e.target.value)}
            className="rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 min-h-[44px]"
          >
            <option value="TODOS">Todos los servicios</option>
            {opcionesServicios.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!tieneDatos ? (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-8 text-center text-slate-600 text-base">
          Todavía no hay montos cargados en estos últimos 6 meses para mostrar en el gráfico.
        </div>
      ) : (
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datosGrafico} margin={{ top: 10, right: 16, left: 12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="etiqueta"
                tick={{ fill: '#334155', fontSize: 14, fontWeight: 600 }}
              />
              <YAxis
                tick={{ fill: '#334155', fontSize: 13 }}
                tickFormatter={(val: number) =>
                  val >= 1000 ? `$${Math.round(val / 1000)}k` : `$${val}`
                }
              />
              <Tooltip
                formatter={(value: number) => [formatearMoneda(value), 'Monto']}
                contentStyle={{
                  borderRadius: '12px',
                  border: '2px solid #cbd5e1',
                  fontSize: '15px',
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="monto" fill="#1d4ed8" radius={[8, 8, 0, 0]} maxBarSize={64} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
