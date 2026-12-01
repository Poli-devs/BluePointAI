import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ConsultarStockCasoUso } from '../../../aplicacion/casos-uso/consultar-stock.caso-uso';
import { ItemStock } from '../../../aplicacion/puertos/inventario.repositorio';
import { EmpresaActual } from '../../comun/decoradores/empresa-actual.decorador';
import { EmpresaRequeridaGuardia } from '../../comun/guardias/empresa-requerida.guardia';
import { ConsultarStockDto } from './dto/consultar-stock.dto';

@ApiTags('Stock')
@ApiHeader({
  name: 'X-Empresa-Id',
  description: 'UUID de la empresa propietaria del inventario.',
  required: true,
})
@UseGuards(EmpresaRequeridaGuardia)
@Controller('stock')
export class StockControlador {
  constructor(private readonly consultarStockCasoUso: ConsultarStockCasoUso) {}

  @Get()
  @ApiOperation({
    summary: 'Consultar stock actual y en tránsito',
    description:
      'Lista el stock actual, stock en tránsito y parámetros logísticos por producto y almacén para la empresa indicada.',
  })
  @ApiResponse({ status: 200, description: 'Listado de stock por producto y almacén.' })
  @ApiResponse({ status: 400, description: 'Parámetros de filtro o cabecera inválidos.' })
  @ApiResponse({ status: 404, description: 'Empresa no encontrada.' })
  async consultar(
    @EmpresaActual() empresaId: string,
    @Query() filtros: ConsultarStockDto,
  ): Promise<{ empresaId: string; totalRegistros: number; items: ItemStock[] }> {
    const items = await this.consultarStockCasoUso.ejecutar({
      empresaId,
      almacenId: filtros.almacenId,
      productoId: filtros.productoId,
    });

    return {
      empresaId,
      totalRegistros: items.length,
      items,
    };
  }
}
