import { Module } from '@nestjs/common';
import { ConsultarStockCasoUso } from '../../../aplicacion/casos-uso/consultar-stock.caso-uso';
import { RegistrarMovimientoCasoUso } from '../../../aplicacion/casos-uso/registrar-movimiento.caso-uso';
import { SugerirReposicionCasoUso } from '../../../aplicacion/casos-uso/sugerir-reposicion.caso-uso';
import {
  IInventarioRepositorio,
  INVENTARIO_REPOSITORIO,
} from '../../../aplicacion/puertos/inventario.repositorio';
import {
  IReposicionRepositorio,
  REPOSICION_REPOSITORIO,
} from '../../../aplicacion/puertos/reposicion.repositorio';
import { obtenerVariablesEntorno } from '../../configuracion/variables-entorno';
import { InventarioPrismaRepositorio } from '../../persistencia/repositorios/inventario-prisma.repositorio';
import { ReposicionPrismaRepositorio } from '../../persistencia/repositorios/reposicion-prisma.repositorio';
import { MovimientosControlador } from './movimientos.controlador';
import { ReposicionControlador } from './reposicion.controlador';
import { StockControlador } from './stock.controlador';

@Module({
  controllers: [MovimientosControlador, StockControlador, ReposicionControlador],
  providers: [
    {
      provide: INVENTARIO_REPOSITORIO,
      useClass: InventarioPrismaRepositorio,
    },
    {
      provide: REPOSICION_REPOSITORIO,
      useClass: ReposicionPrismaRepositorio,
    },
    {
      provide: RegistrarMovimientoCasoUso,
      inject: [INVENTARIO_REPOSITORIO],
      useFactory: (repo: IInventarioRepositorio): RegistrarMovimientoCasoUso =>
        new RegistrarMovimientoCasoUso(repo),
    },
    {
      provide: ConsultarStockCasoUso,
      inject: [INVENTARIO_REPOSITORIO],
      useFactory: (repo: IInventarioRepositorio): ConsultarStockCasoUso =>
        new ConsultarStockCasoUso(repo),
    },
    {
      provide: SugerirReposicionCasoUso,
      inject: [REPOSICION_REPOSITORIO],
      useFactory: (repo: IReposicionRepositorio): SugerirReposicionCasoUso =>
        new SugerirReposicionCasoUso(repo, obtenerVariablesEntorno().diasCoberturaDefecto),
    },
  ],
})
export class InventarioModulo {}
