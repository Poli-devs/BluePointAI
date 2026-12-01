import { Injectable } from '@nestjs/common';
import { Prisma, TipoMovimientoDb } from '@prisma/client';
import {
  ConsultaStockFiltros,
  EntradaMovimientoAtomico,
  IInventarioRepositorio,
  ItemStock,
  RespuestaMovimientoRegistrado,
} from '../../../aplicacion/puertos/inventario.repositorio';
import {
  ErrorConflictoIdempotencia,
  ErrorRecursoNoEncontrado,
} from '../../../dominio/inventario/inventario.errores';
import { calcularStockPosterior } from '../../../dominio/inventario/movimiento.entidad';
import { PrismaServicio } from '../prisma.servicio';

interface FilaInventarioBloqueada {
  id: string;
  stockActual: number;
}

@Injectable()
export class InventarioPrismaRepositorio implements IInventarioRepositorio {
  constructor(private readonly prisma: PrismaServicio) {}

  async existeEmpresa(empresaId: string): Promise<boolean> {
    const empresa = await this.prisma.empresa.findUnique({
      where: { id: empresaId },
      select: { id: true },
    });
    return empresa !== null;
  }

  async consultarStock(filtros: ConsultaStockFiltros): Promise<ItemStock[]> {
    const registros = await this.prisma.inventario.findMany({
      where: {
        empresaId: filtros.empresaId,
        ...(filtros.almacenId ? { almacenId: filtros.almacenId } : {}),
        ...(filtros.productoId ? { productoId: filtros.productoId } : {}),
      },
      include: {
        almacen: { select: { codigo: true, nombre: true } },
        producto: { select: { sku: true, nombre: true } },
      },
      orderBy: [{ almacen: { codigo: 'asc' } }, { producto: { sku: 'asc' } }],
    });

    return registros.map((registro) => ({
      empresaId: registro.empresaId,
      almacenId: registro.almacenId,
      almacenCodigo: registro.almacen.codigo,
      almacenNombre: registro.almacen.nombre,
      productoId: registro.productoId,
      productoSku: registro.producto.sku,
      productoNombre: registro.producto.nombre,
      stockActual: registro.stockActual,
      stockEnTransito: registro.stockEnTransito,
      plazoEntregaDias: registro.plazoEntregaDias,
      stockSeguridad: registro.stockSeguridad,
      loteCompra: registro.loteCompra,
      actualizadoEn: registro.actualizadoEn,
    }));
  }

  async registrarMovimientoAtomico(
    entrada: EntradaMovimientoAtomico,
  ): Promise<RespuestaMovimientoRegistrado> {
    return this.prisma.$transaction(async (tx) => {
      if (entrada.claveIdempotencia && entrada.hashPeticion) {
        // Serializamos peticiones simultáneas con la misma clave de idempotencia dentro de la empresa
        const llaveLock = `${entrada.empresaId}:${entrada.claveIdempotencia}`;
        await tx.$executeRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(hashtextextended(${llaveLock}, 0))`,
        );

        const registroPrevio = await tx.registroIdempotencia.findUnique({
          where: {
            empresaId_clave: {
              empresaId: entrada.empresaId,
              clave: entrada.claveIdempotencia,
            },
          },
        });

        if (registroPrevio) {
          if (registroPrevio.hashPeticion !== entrada.hashPeticion) {
            throw new ErrorConflictoIdempotencia(entrada.claveIdempotencia);
          }

          const respuestaCacheada =
            registroPrevio.respuestaJson as unknown as RespuestaMovimientoRegistrado;
          return {
            ...respuestaCacheada,
            reutilizadoPorIdempotencia: true,
          };
        }
      }

      // Bloqueo pesimista sobre la tupla de inventario para impedir condiciones de carrera en ventas simultáneas
      const filas = await tx.$queryRaw<FilaInventarioBloqueada[]>(
        Prisma.sql`
          SELECT id, stock_actual AS "stockActual"
          FROM inventarios
          WHERE empresa_id = ${entrada.empresaId}::uuid
            AND almacen_id = ${entrada.almacenId}::uuid
            AND producto_id = ${entrada.productoId}::uuid
          FOR UPDATE
        `,
      );

      const inventario = filas[0];
      if (!inventario) {
        throw new ErrorRecursoNoEncontrado('Inventario para el almacén y producto');
      }

      const nuevoStock = calcularStockPosterior({
        stockActual: inventario.stockActual,
        tipo: entrada.tipo,
        cantidad: entrada.cantidad,
      });

      await tx.inventario.update({
        where: { id: inventario.id },
        data: { stockActual: nuevoStock },
      });

      const movimientoCreado = await tx.movimiento.create({
        data: {
          empresaId: entrada.empresaId,
          almacenId: entrada.almacenId,
          productoId: entrada.productoId,
          tipo: entrada.tipo as TipoMovimientoDb,
          cantidad: entrada.cantidad,
          stockAnterior: inventario.stockActual,
          stockPosterior: nuevoStock,
          fechaMovimiento: entrada.fechaMovimiento,
        },
      });

      const respuesta: RespuestaMovimientoRegistrado = {
        movimientoId: movimientoCreado.id,
        empresaId: movimientoCreado.empresaId,
        almacenId: movimientoCreado.almacenId,
        productoId: movimientoCreado.productoId,
        tipo: entrada.tipo,
        cantidad: movimientoCreado.cantidad,
        stockAnterior: movimientoCreado.stockAnterior,
        stockPosterior: movimientoCreado.stockPosterior,
        fechaMovimiento: movimientoCreado.fechaMovimiento.toISOString(),
        reutilizadoPorIdempotencia: false,
      };

      if (entrada.claveIdempotencia && entrada.hashPeticion) {
        await tx.registroIdempotencia.create({
          data: {
            empresaId: entrada.empresaId,
            clave: entrada.claveIdempotencia,
            hashPeticion: entrada.hashPeticion,
            codigoEstado: 201,
            respuestaJson: respuesta as unknown as Prisma.InputJsonValue,
          },
        });
      }

      return respuesta;
    });
  }
}
