import type {
  Boleta,
  BoletaUpdatePayload,
  Estadisticas,
  Servicio,
  ServicioFormPayload,
  TipoArchivo,
  TipoArchivoEliminable,
  UploadFacturaResponse,
} from '../types';

const TOKEN_STORAGE_KEY = 'gestor_facturas_jwt';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    let mensaje = `Error HTTP ${response.status}`;
    try {
      const data = await response.json();
      if (data?.error) {
        mensaje = data.error;
      }
    } catch {
      // Ignorar si la respuesta no es JSON
    }
    throw new ApiError(mensaje, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function getArchivoUrl(boletaId: number, tipo: TipoArchivo): string {
  return `/api/boletas/${boletaId}/archivo/${tipo}`;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; username: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  listarBoletas: (anio: number, mes: number) =>
    request<Boleta[]>(`/api/boletas?anio=${anio}&mes=${mes}`),

  obtenerEstadisticas: (anio: number, mes: number) =>
    request<Estadisticas>(`/api/estadisticas?anio=${anio}&mes=${mes}`),

  listarServicios: () => request<Servicio[]>('/api/servicios', {}, true),

  crearServicio: (payload: ServicioFormPayload) =>
    request<Servicio>(
      '/api/servicios',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),

  actualizarServicio: (id: number, payload: ServicioFormPayload) =>
    request<Servicio>(
      `/api/servicios/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),

  cambiarEstadoServicio: (id: number, activo: boolean) =>
    request<Servicio>(
      `/api/servicios/${id}/estado`,
      { method: 'PATCH', body: JSON.stringify({ activo }) },
      true
    ),

  subirFactura: (boletaId: number, file: File, slot: 1 | 2 = 1) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<UploadFacturaResponse>(
      `/api/boletas/${boletaId}/factura?slot=${slot}`,
      { method: 'POST', body: formData },
      true
    );
  },

  subirComprobante: (boletaId: number, file: File, slot: 1 | 2 = 1) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Boleta>(
      `/api/boletas/${boletaId}/comprobante?slot=${slot}`,
      { method: 'POST', body: formData },
      true
    );
  },

  actualizarBoleta: (boletaId: number, payload: BoletaUpdatePayload) =>
    request<Boleta>(
      `/api/boletas/${boletaId}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true
    ),

  eliminarArchivo: (boletaId: number, tipo: TipoArchivoEliminable) =>
    request<Boleta>(
      `/api/boletas/${boletaId}/archivo/${tipo}`,
      { method: 'DELETE' },
      true
    ),
};
