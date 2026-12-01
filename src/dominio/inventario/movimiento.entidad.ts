import { ErrorParametroInvalido, ErrorStockInsuficiente } from './inventario.errores';

export type TipoMovimiento = 'INGRESO' | 'VENTA';

export interface SolicitudMovimientoDominio {
  stockActual: number;
  tipo: TipoMovimiento;
  cantidad: number;
}

/**
 * Evalúa invariantes de inventario al aplicar un ingreso o venta.
 * Garantiza que ningún movimiento deje el stock por debajo de cero.
 */
export function calcularStockPosterior(solicitud: SolicitudMovimientoDominio): number {
  const { stockActual, tipo, cantidad } = solicitud;

  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new ErrorParametroInvalido('La cantidad del movimiento debe ser un entero positivo.');
  }

  if (!Number.isInteger(stockActual) || stockActual < 0) {
    throw new ErrorParametroInvalido('El stock actual no puede ser negativo.');
  }

  if (tipo === 'INGRESO') {
    return stockActual + cantidad;
  }

  const nuevoStock = stockActual - cantidad;
  if (nuevoStock < 0) {
    throw new ErrorStockInsuficiente(stockActual, cantidad);
  }

  return nuevoStock;
}
