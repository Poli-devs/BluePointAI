import { TipoMovimiento } from '../../dominio/inventario/movimiento.entidad';

export const INVENTARIO_REPOSITORIO = Symbol('INVENTARIO_REPOSITORIO');

export interface ItemStock {
  empresaId: string;
  almacenId: string;
  almacenCodigo: string;
  almacenNombre: string;
  productoId: string;
  productoSku: string;
  productoNombre: string;
  stockActual: number;
  stockEnTransito: number;
  plazoEntregaDias: number;
  stockSeguridad: number;
  loteCompra: number;
  actualizadoEn: Date;
}

export interface ConsultaStockFiltros {
  empresaId: string;
  almacenId?: string;
  productoId?: string;
}

export interface EntradaMovimientoAtomico {
  empresaId: string;
  almacenId: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fechaMovimiento: Date;
  claveIdempotencia?: string;
  hashPeticion?: string;
}

export interface RespuestaMovimientoRegistrado {
  movimientoId: string;
  empresaId: string;
  almacenId: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  stockAnterior: number;
  stockPosterior: number;
  fechaMovimiento: string;
  reutilizadoPorIdempotencia: boolean;
}

export interface IInventarioRepositorio {
  existeEmpresa(empresaId: string): Promise<boolean>;
  consultarStock(filtros: ConsultaStockFiltros): Promise<ItemStock[]>;
  registrarMovimientoAtomico(
    entrada: EntradaMovimientoAtomico,
  ): Promise<RespuestaMovimientoRegistrado>;
}
