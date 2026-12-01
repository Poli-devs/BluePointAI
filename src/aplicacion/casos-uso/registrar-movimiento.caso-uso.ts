import { createHash } from 'crypto';
import { TipoMovimiento } from '../../dominio/inventario/movimiento.entidad';
import { ErrorParametroInvalido } from '../../dominio/inventario/inventario.errores';
import {
  IInventarioRepositorio,
  RespuestaMovimientoRegistrado,
} from '../puertos/inventario.repositorio';

export interface ComandoRegistrarMovimiento {
  empresaId: string;
  almacenId: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fechaMovimiento?: string;
  claveIdempotencia?: string;
}

export class RegistrarMovimientoCasoUso {
  constructor(private readonly inventarioRepositorio: IInventarioRepositorio) {}

  async ejecutar(comando: ComandoRegistrarMovimiento): Promise<RespuestaMovimientoRegistrado> {
    const fechaMovimiento = comando.fechaMovimiento
      ? new Date(comando.fechaMovimiento)
      : new Date();

    if (Number.isNaN(fechaMovimiento.getTime())) {
      throw new ErrorParametroInvalido('La fechaMovimiento proporcionada no es válida.');
    }

    const claveLimpia = comando.claveIdempotencia?.trim();
    const hashPeticion = claveLimpia ? this.calcularHashPeticion(comando) : undefined;

    return this.inventarioRepositorio.registrarMovimientoAtomico({
      empresaId: comando.empresaId,
      almacenId: comando.almacenId,
      productoId: comando.productoId,
      tipo: comando.tipo,
      cantidad: comando.cantidad,
      fechaMovimiento,
      claveIdempotencia: claveLimpia || undefined,
      hashPeticion,
    });
  }

  private calcularHashPeticion(comando: ComandoRegistrarMovimiento): string {
    const cargaCanonica = JSON.stringify({
      almacenId: comando.almacenId,
      productoId: comando.productoId,
      tipo: comando.tipo,
      cantidad: comando.cantidad,
      fechaMovimiento: comando.fechaMovimiento ?? null,
    });

    return createHash('sha256').update(cargaCanonica).digest('hex');
  }
}
