import {
  ChevronLeft,
  ChevronRight,
  Home,
  Lock,
  LogOut,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { formatearPeriodo } from '../lib/formatters';

interface HeaderProps {
  anio: number;
  mes: number;
  esMesActual: boolean;
  isAdmin: boolean;
  onMesAnterior: () => void;
  onMesSiguiente: () => void;
  onVolverMesActual: () => void;
  onAbrirLogin: () => void;
  onCerrarSesion: () => void;
}

export function Header({
  anio,
  mes,
  esMesActual,
  isAdmin,
  onMesAnterior,
  onMesSiguiente,
  onVolverMesActual,
  onAbrirLogin,
  onCerrarSesion,
}: HeaderProps) {
  return (
    <header className="bg-white border-b-2 border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Título */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Home className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                  Facturas y Servicios del Hogar
                </h1>
                <p className="text-sm text-slate-600">
                  {isAdmin ? 'Panel de carga y administración' : 'Carpeta mensual de facturas y comprobantes'}
                </p>
              </div>
            </div>

            {/* Botón Admin en móvil */}
            <div className="md:hidden">
              {isAdmin ? (
                <button
                  type="button"
                  onClick={onCerrarSesion}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200"
                >
                  <LogOut className="h-4 w-4" />
                  Salir
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onAbrirLogin}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <Lock className="h-4 w-4" />
                  Administrar
                </button>
              )}
            </div>
          </div>

          {/* Selector de período central grande */}
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onMesAnterior}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-800 hover:bg-slate-100 active:bg-slate-200 transition-colors min-h-[48px]"
            >
              <ChevronLeft className="h-5 w-5" />
              <span className="hidden sm:inline">Mes Anterior</span>
              <span className="sm:hidden">Ant.</span>
            </button>

            <div className="flex flex-col items-center min-w-[175px] sm:min-w-[210px] px-3 py-1.5 rounded-xl bg-blue-50 border-2 border-blue-200">
              <span className="text-lg sm:text-xl font-extrabold text-blue-950 tracking-tight">
                {formatearPeriodo(anio, mes)}
              </span>
              {!esMesActual && (
                <button
                  type="button"
                  onClick={onVolverMesActual}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline mt-0.5"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Volver al mes actual
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onMesSiguiente}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-base font-bold text-slate-800 hover:bg-slate-100 active:bg-slate-200 transition-colors min-h-[48px]"
            >
              <span className="hidden sm:inline">Mes Siguiente</span>
              <span className="sm:hidden">Sig.</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Control de Modo Admin (escritorio) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {isAdmin ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 border border-indigo-300 px-3 py-1.5 text-sm font-bold text-indigo-900">
                  <ShieldCheck className="h-4 w-4 text-indigo-700" />
                  Modo Admin Activo
                </span>
                <button
                  type="button"
                  onClick={onCerrarSesion}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onAbrirLogin}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <Lock className="h-4 w-4" />
                Administrar
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
