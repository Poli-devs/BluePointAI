import { Injectable } from '@nestjs/common';
import { TipoMovimientoDb } from '@prisma/client';
import {
  ConsultaDatosReposicion,
  DatosProductoReposicion,
  IReposicionRepositorio,
} from '../../../aplicacion/puertos/reposicion.repositorio';
import { PrismaServicio } from '../prisma.servicio';

@Injectable()
export class ReposicionPrismaRepositorio implements IReposicionRepositorio {
  constructor(private readonly prisma: PrismaServicio) {}

  async existeAlmacenEnEmpresa(empresaId: string, almacenId: string): Promise<boolean> {
    const almacen = await this.prisma.almacen.findFirst({
      where: {
        id: almacenId,
        empresaId,
      },
      select: { id: true },
    });
    return almacen !== null;
  }

  async obtenerDatosReposicionPorAlmacen(
    consulta: ConsultaDatosReposicion,
  ): Promise<DatosProductoReposicion[]> {
    const [inventarios, ventasAgrupadas] = await Promise.all([
      this.prisma.inventario.findMany({
        where: {
          empresaId: consulta.empresaId,
          almacenId: consulta.almacenId,
        },
        include: {
          producto: { select: { sku: true, nombre: true } },
        },
        orderBy: { producto: { sku: 'asc' } },
      }),
      this.prisma.movimiento.groupBy({
        by: ['productoId'],
        where: {
          empresaId: consulta.empresaId,
          almacenId: consulta.almacenId,
          tipo: TipoMovimientoDb.VENTA,
          fechaMovimiento: {
            gte: consulta.inicioVentana,
            lte: consulta.finVentana,
          },
        },
        _sum: { cantidad: true },
      }),
    ]);

    const mapaVentas = new Map<string, number>();
    for (const venta of ventasAgrupadas) {
      mapaVentas.set(venta.productoId, venta._sum.cantidad ?? 0);
    }

    return inventarios.map((inv) => ({
      productoId: inv.productoId,
      productoSku: inv.producto.sku,
      productoNombre: inv.producto.nombre,
      stockActual: inv.stockActual,
      stockEnTransito: inv.stockEnTransito,
      plazoEntregaDias: inv.plazoEntregaDias,
      stockSeguridad: inv.stockSeguridad,
      loteCompra: inv.loteCompra,
      unidadesVendidas30Dias: mapaVentas.get(inv.productoId) ?? 0,
    }));
  }
}
