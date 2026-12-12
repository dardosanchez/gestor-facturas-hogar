export type FrecuenciaServicio = 'MENSUAL' | 'BIMESTRAL' | 'ANUAL' | 'UNICA' | 'PERSONALIZADA';
export type ReglaBimestral = 'PARES' | 'IMPARES';
export type EstadoBoleta = 'PENDIENTE' | 'PAGADO' | 'BONIFICADO' | 'NO_APLICA';
export type TipoArchivo =
  | 'factura'
  | 'comprobante'
  | 'unificado'
  | 'factura2'
  | 'comprobante2'
  | 'unificado2';
export type TipoArchivoEliminable = 'factura' | 'comprobante' | 'factura2' | 'comprobante2';

export interface Servicio {
  id: number;
  nombre: string;
  categoria: string;
  frecuencia: FrecuenciaServicio;
  reglaBimestral: ReglaBimestral | null;
  mesAnual: number | null;
  mesesAplicables: string | null;
  urlPortal: string | null;
  codigoPago: string | null;
  codigoPago2: string | null;
  sinComprobantes: boolean;
  tipoPagoHabitual: string | null;
  cantidadBoletas: number;
  etiquetaBoleta1: string | null;
  etiquetaBoleta2: string | null;
  activo: boolean;
  fechaAlta: string;
  fechaBaja: string | null;
}

export interface ServicioEmbebido {
  id: number;
  nombre: string;
  categoria: string;
  frecuencia: FrecuenciaServicio;
  urlPortal: string | null;
  codigoPago: string | null;
  codigoPago2: string | null;
  sinComprobantes: boolean;
  tipoPagoHabitual: string | null;
  cantidadBoletas: number;
  etiquetaBoleta1: string | null;
  etiquetaBoleta2: string | null;
  activo: boolean;
}

export interface Boleta {
  id: number;
  anio: number;
  mes: number;
  monto: number | null;
  montoItem1: number | null;
  montoItem2: number | null;
  fechaVencimiento: string | null;
  consumoDetalle: string | null;
  estado: EstadoBoleta;
  metodoPago: string | null;
  fechaPago: string | null;
  archivoFactura: string | null;
  archivoComprobante: string | null;
  archivoUnificado: string | null;
  archivoFactura2: string | null;
  archivoComprobante2: string | null;
  archivoUnificado2: string | null;
  observaciones: string | null;
  servicio: ServicioEmbebido;
}

export interface DatosFacturaDto {
  monto: number | null;
  fechaVencimiento: string | null;
  consumoDetalle: string | null;
}

export interface UploadFacturaResponse {
  boleta: Boleta;
  iaAplicada: boolean;
  datosExtraidos: DatosFacturaDto | null;
  mensajeIa: string | null;
}

export interface ServicioMasCaro {
  nombre: string;
  monto: number;
  porcentajeDelTotal: number;
}

export interface MayorAumento {
  nombre: string;
  montoActual: number;
  montoAnterior: number;
  diferenciaPesos: number;
  porcentajeAumento: number;
}

export interface MontoPorServicio {
  servicioId: number;
  nombre: string;
  monto: number;
}

export interface EvolucionMes {
  anio: number;
  mes: number;
  etiquetaMes: string;
  totalMes: number;
  porServicio: MontoPorServicio[];
}

export interface Estadisticas {
  totalMes: number;
  totalPagado: number;
  totalPendiente: number;
  cantidadTotal: number;
  cantidadPagadas: number;
  servicioMasCaro: ServicioMasCaro | null;
  mayorAumento: MayorAumento | null;
  evolucionUltimos6Meses: EvolucionMes[];
}

export interface ServicioFormPayload {
  nombre: string;
  categoria: string;
  frecuencia: FrecuenciaServicio;
  reglaBimestral: ReglaBimestral | null;
  mesAnual: number | null;
  mesesAplicables: string | null;
  urlPortal: string | null;
  codigoPago: string | null;
  codigoPago2: string | null;
  sinComprobantes: boolean;
  tipoPagoHabitual: string | null;
  cantidadBoletas: number;
  etiquetaBoleta1: string | null;
  etiquetaBoleta2: string | null;
}

export interface BoletaUpdatePayload {
  monto: number | null;
  fechaVencimiento: string | null;
  estado: EstadoBoleta;
  metodoPago: string | null;
  fechaPago: string | null;
  consumoDetalle: string | null;
  observaciones: string | null;
}

export interface ToastMessage {
  id: number;
  tipo: 'success' | 'error' | 'info';
  texto: string;
}
