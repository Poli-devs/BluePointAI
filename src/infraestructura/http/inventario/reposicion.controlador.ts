import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  RespuestaSugerenciasReposicion,
  SugerirReposicionCasoUso,
} from '../../../aplicacion/casos-uso/sugerir-reposicion.caso-uso';
import { EmpresaActual } from '../../comun/decoradores/empresa-actual.decorador';
import { EmpresaRequeridaGuardia } from '../../comun/guardias/empresa-requerida.guardia';
import { SugerirReposicionDto } from './dto/sugerir-reposicion.dto';

@ApiTags('Reposición')
@ApiHeader({
  name: 'X-Empresa-Id',
  description: 'UUID de la empresa propietaria del almacén.',
  required: true,
})
@UseGuards(EmpresaRequeridaGuardia)
@Controller('sugerencias-reposicion')
export class ReposicionControlador {
  constructor(private readonly sugerirReposicionCasoUso: SugerirReposicionCasoUso) {}

  @Get()
  @ApiOperation({
    summary: 'Calcular sugerencias de reposición por almacén y fecha de corte',
    description:
      'Evalúa la demanda de los últimos 30 días hasta la fecha de corte (incluida) y devuelve qué productos reponer, cuánto pedir (múltiplo de lote) y la explicación del cálculo.',
  })
  @ApiResponse({ status: 200, description: 'Sugerencias de reposición calculadas.' })
  @ApiResponse({ status: 400, description: 'Parámetros de consulta o fecha de corte inválidos.' })
  @ApiResponse({ status: 404, description: 'Almacén no encontrado para la empresa indicada.' })
  async sugerir(
    @EmpresaActual() empresaId: string,
    @Query() consulta: SugerirReposicionDto,
  ): Promise<RespuestaSugerenciasReposicion> {
    return this.sugerirReposicionCasoUso.ejecutar({
      empresaId,
      almacenId: consulta.almacenId,
      fechaCorte: consulta.fechaCorte,
      diasCobertura: consulta.diasCobertura,
    });
  }
}
