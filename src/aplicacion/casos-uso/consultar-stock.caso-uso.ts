import { ErrorRecursoNoEncontrado } from '../../dominio/inventario/inventario.errores';
import {
  ConsultaStockFiltros,
  IInventarioRepositorio,
  ItemStock,
} from '../puertos/inventario.repositorio';

export class ConsultarStockCasoUso {
  constructor(private readonly inventarioRepositorio: IInventarioRepositorio) {}

  async ejecutar(filtros: ConsultaStockFiltros): Promise<ItemStock[]> {
    const existeEmpresa = await this.inventarioRepositorio.existeEmpresa(filtros.empresaId);
    if (!existeEmpresa) {
      throw new ErrorRecursoNoEncontrado('Empresa');
    }

    return this.inventarioRepositorio.consultarStock(filtros);
  }
}
