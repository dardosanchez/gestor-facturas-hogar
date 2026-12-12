import { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Settings, RefreshCw } from 'lucide-react';
import type {
  Boleta,
  BoletaUpdatePayload,
  Estadisticas,
  Servicio,
  ServicioFormPayload,
  ToastMessage,
} from './types';
import { api, ApiError, getStoredToken, setStoredToken } from './lib/api';
import { Header } from './components/Header';
import { ResumenEstadisticas } from './components/ResumenEstadisticas';
import { BoletaCard } from './components/BoletaCard';
import { LoginModal } from './components/LoginModal';
import { EditarBoletaModal } from './components/EditarBoletaModal';
import { GestionServicios } from './components/GestionServicios';
import { ToastContainer } from './components/ToastContainer';
import { cn } from './lib/utils';

type VistaActiva = 'boletas' | 'servicios';

export default function App() {
  const ahora = new Date();
  const mesActual = ahora.getMonth() + 1;
  const anioActual = ahora.getFullYear();

  const [anio, setAnio] = useState(anioActual);
  const [mes, setMes] = useState(mesActual);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => Boolean(getStoredToken()));
  const [vista, setVista] = useState<VistaActiva>('boletas');

  const [boletas, setBoletas] = useState<Boleta[]>([]);
  const [estadisticas, setEstadisticas] = useState<Estadisticas | null>(null);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoServicios, setCargandoServicios] = useState(false);

  const [loginAbierto, setLoginAbierto] = useState(false);
  const [boletaEditando, setBoletaEditando] = useState<Boleta | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const mostrarToast = useCallback((tipo: ToastMessage['tipo'], texto: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, tipo, texto }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const cerrarToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const manejarErrorApi = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) {
        setStoredToken(null);
        setIsAdmin(false);
        setVista('boletas');
        mostrarToast('error', 'La sesión de administrador venció. Iniciá sesión nuevamente.');
        return;
      }
      mostrarToast('error', err instanceof Error ? err.message : fallback);
    },
    [mostrarToast]
  );

  const cargarPeriodo = useCallback(async () => {
    setCargando(true);
    try {
      const [listaBoletas, stats] = await Promise.all([
        api.listarBoletas(anio, mes),
        api.obtenerEstadisticas(anio, mes),
      ]);
      setBoletas(listaBoletas);
      setEstadisticas(stats);
    } catch (err) {
      manejarErrorApi(err, 'No se pudieron cargar las boletas del período.');
    } finally {
      setCargando(false);
    }
  }, [anio, mes, manejarErrorApi]);

  const cargarServicios = useCallback(async () => {
    if (!isAdmin) return;
    setCargandoServicios(true);
    try {
      const lista = await api.listarServicios();
      setServicios(lista);
    } catch (err) {
      manejarErrorApi(err, 'No se pudieron cargar los servicios.');
    } finally {
      setCargandoServicios(false);
    }
  }, [isAdmin, manejarErrorApi]);

  useEffect(() => {
    void cargarPeriodo();
  }, [cargarPeriodo]);

  useEffect(() => {
    if (isAdmin && vista === 'servicios') {
      void cargarServicios();
    }
  }, [isAdmin, vista, cargarServicios]);

  const irMesAnterior = () => {
    if (mes === 1) {
      setAnio((a) => a - 1);
      setMes(12);
    } else {
      setMes((m) => m - 1);
    }
  };

  const irMesSiguiente = () => {
    if (mes === 12) {
      setAnio((a) => a + 1);
      setMes(1);
    } else {
      setMes((m) => m + 1);
    }
  };

  const volverMesActual = () => {
    setAnio(anioActual);
    setMes(mesActual);
  };

  const handleLogin = async (username: string, password: string) => {
    const res = await api.login(username, password);
    setStoredToken(res.token);
    setIsAdmin(true);
    mostrarToast('success', 'Modo Administrador activado.');
  };

  const handleCerrarSesion = () => {
    setStoredToken(null);
    setIsAdmin(false);
    setVista('boletas');
    mostrarToast('info', 'Sesión cerrada. Volviste al Modo Consulta.');
  };

  const handleSubirFactura = async (boletaId: number, file: File) => {
    try {
      const resp = await api.subirFactura(boletaId, file);
      await cargarPeriodo();
      if (resp.iaAplicada) {
        mostrarToast('success', 'Factura guardada y datos completados automáticamente con IA.');
      } else {
        mostrarToast('success', resp.mensajeIa || 'Factura guardada correctamente.');
      }
    } catch (err) {
      manejarErrorApi(err, 'Error al subir la factura.');
    }
  };

  const handleSubirComprobante = async (boletaId: number, file: File) => {
    try {
      const actualizada = await api.subirComprobante(boletaId, file);
      await cargarPeriodo();
      mostrarToast(
        'success',
        actualizada.archivoUnificado
          ? 'Comprobante guardado, servicio marcado como PAGADO y PDF Frente y Dorso generado.'
          : 'Comprobante guardado y servicio marcado como PAGADO.'
      );
    } catch (err) {
      manejarErrorApi(err, 'Error al subir el comprobante.');
    }
  };

  const handleEliminarArchivo = async (boletaId: number, tipo: 'factura' | 'comprobante') => {
    try {
      await api.eliminarArchivo(boletaId, tipo);
      await cargarPeriodo();
      mostrarToast('info', `Archivo de ${tipo} eliminado.`);
    } catch (err) {
      manejarErrorApi(err, 'No se pudo eliminar el archivo.');
    }
  };

  const handleGuardarBoleta = async (boletaId: number, payload: BoletaUpdatePayload) => {
    try {
      await api.actualizarBoleta(boletaId, payload);
      await cargarPeriodo();
      mostrarToast('success', 'Datos de la boleta actualizados.');
    } catch (err) {
      manejarErrorApi(err, 'No se pudieron guardar los cambios.');
      throw err;
    }
  };

  const handleCopiarCodigo = async (codigo: string, nombreServicio: string) => {
    try {
      await navigator.clipboard.writeText(codigo);
      mostrarToast('success', `Código de ${nombreServicio} copiado: ${codigo}`);
    } catch {
      mostrarToast('info', `Código de pago: ${codigo}`);
    }
  };

  const handleCrearServicio = async (payload: ServicioFormPayload) => {
    try {
      await api.crearServicio(payload);
      await Promise.all([cargarServicios(), cargarPeriodo()]);
      mostrarToast('success', `Servicio "${payload.nombre}" creado correctamente.`);
    } catch (err) {
      manejarErrorApi(err, 'No se pudo crear el servicio.');
      throw err;
    }
  };

  const handleActualizarServicio = async (id: number, payload: ServicioFormPayload) => {
    try {
      await api.actualizarServicio(id, payload);
      await Promise.all([cargarServicios(), cargarPeriodo()]);
      mostrarToast('success', `Servicio "${payload.nombre}" actualizado.`);
    } catch (err) {
      manejarErrorApi(err, 'No se pudo actualizar el servicio.');
      throw err;
    }
  };

  const handleCambiarEstadoServicio = async (id: number, activo: boolean) => {
    try {
      await api.cambiarEstadoServicio(id, activo);
      await Promise.all([cargarServicios(), cargarPeriodo()]);
      mostrarToast('info', activo ? 'Servicio reactivado.' : 'Servicio dado de baja.');
    } catch (err) {
      manejarErrorApi(err, 'No se pudo cambiar el estado del servicio.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        anio={anio}
        mes={mes}
        esMesActual={anio === anioActual && mes === mesActual}
        isAdmin={isAdmin}
        onMesAnterior={irMesAnterior}
        onMesSiguiente={irMesSiguiente}
        onVolverMesActual={volverMesActual}
        onAbrirLogin={() => setLoginAbierto(true)}
        onCerrarSesion={handleCerrarSesion}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Pestañas de Modo Administrador */}
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 mb-6 border-b-2 border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setVista('boletas')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-base font-bold transition-colors',
                vista === 'boletas'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-100'
              )}
            >
              <FolderOpen className="h-5 w-5" />
              Boletas del Mes
            </button>
            <button
              type="button"
              onClick={() => setVista('servicios')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-base font-bold transition-colors',
                vista === 'servicios'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-100'
              )}
            >
              <Settings className="h-5 w-5" />
              Gestionar Servicios
            </button>
          </div>
        )}

        {vista === 'servicios' && isAdmin ? (
          <GestionServicios
            servicios={servicios}
            cargando={cargandoServicios}
            onCrear={handleCrearServicio}
            onActualizar={handleActualizarServicio}
            onCambiarEstado={handleCambiarEstadoServicio}
          />
        ) : (
          <>
            <ResumenEstadisticas estadisticas={estadisticas} cargando={cargando} />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Servicios del período
              </h2>
              <button
                type="button"
                onClick={() => void cargarPeriodo()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className={cn('h-4 w-4', cargando && 'animate-spin')} />
                Actualizar
              </button>
            </div>

            {cargando && boletas.length === 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-64 rounded-2xl bg-white border-2 border-slate-200 animate-pulse"
                  />
                ))}
              </div>
            ) : boletas.length === 0 ? (
              <div className="rounded-2xl bg-white border-2 border-slate-200 p-10 text-center space-y-3">
                <p className="text-xl font-bold text-slate-800">
                  No hay boletas registradas para este mes.
                </p>
                <p className="text-base text-slate-600">
                  {isAdmin
                    ? 'Podés agregar servicios desde la pestaña "Gestionar Servicios".'
                    : 'Probá navegar a otro mes con los botones superiores.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {boletas.map((boleta) => (
                  <BoletaCard
                    key={boleta.id}
                    boleta={boleta}
                    isAdmin={isAdmin}
                    onSubirFactura={handleSubirFactura}
                    onSubirComprobante={handleSubirComprobante}
                    onEliminarArchivo={handleEliminarArchivo}
                    onAbrirEditar={setBoletaEditando}
                    onCopiarCodigo={handleCopiarCodigo}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <LoginModal
        open={loginAbierto}
        onClose={() => setLoginAbierto(false)}
        onLogin={handleLogin}
      />

      <EditarBoletaModal
        boleta={boletaEditando}
        onClose={() => setBoletaEditando(null)}
        onGuardar={handleGuardarBoleta}
      />

      <ToastContainer toasts={toasts} onDismiss={cerrarToast} />
    </div>
  );
}
