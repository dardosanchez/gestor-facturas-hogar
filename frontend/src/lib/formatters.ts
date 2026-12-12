export const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const NOMBRES_MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const CATEGORIAS_SUGERIDAS = [
  'Servicios',
  'Vehículo',
  'Impuestos',
  'Seguros',
  'Otros',
];

export const METODOS_PAGO = [
  'Mercado Pago',
  'Personal Pay',
  'Transferencia',
  'Débito automático',
  'Débito',
  'Efectivo',
];

export function formatearMoneda(monto: number | null | undefined): string {
  if (monto === null || monto === undefined || Number.isNaN(monto)) {
    return 'Sin monto';
  }
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(monto);
}

export function formatearFechaCorta(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const partes = isoDate.split('-');
  if (partes.length !== 3) return isoDate;
  return `${partes[2]}/${partes[1]}`;
}

export function formatearFechaCompleta(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const partes = isoDate.split('-');
  if (partes.length !== 3) return isoDate;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export function formatearPeriodo(anio: number, mes: number): string {
  const nombreMes = NOMBRES_MESES[mes - 1] ?? `Mes ${mes}`;
  return `${nombreMes} ${anio}`;
}

export function esVencida(isoDate: string | null | undefined): boolean {
  if (!isoDate) return false;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return false;
  const venc = new Date(y, m - 1, d);
  return venc < hoy;
}
