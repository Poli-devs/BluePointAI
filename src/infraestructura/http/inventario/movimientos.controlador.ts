import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RegistrarMovimientoCasoUso } from '../../../aplicacion/casos-uso/registrar-movimiento.caso-uso';
import { RespuestaMovimientoRegistrado } from '../../../aplicacion/puertos/inventario.repositorio';
import { EmpresaActual } from '../../comun/decoradores/empresa-actual.decorador';
import { EmpresaRequeridaGuardia } from '../../comun/guardias/empresa-requerida.guardia';
import { RegistrarMovimientoDto } from './dto/registrar-movimiento.dto';

@ApiTags('Movimientos')
@ApiHeader({
  name: 'X-Empresa-Id',
  description: 'UUID de la empresa propietaria del inventario.',
  required: true,
})
@UseGuards(EmpresaRequeridaGuardia)
@Controller('movimientos')
export class MovimientosControlador {
  constructor(private readonly registrarMovimientoCasoUso: RegistrarMovimientoCasoUso) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar un ingreso o venta de inventario',
    description:
      'Registra de forma atómica un movimiento de ingreso o venta. Protegido contra stock negativo bajo concurrencia y duplicación mediante clave de idempotencia.',
  })
  @ApiHeader({
    name: 'X-Idempotency-Key',
    description: 'Clave opcional para garantizar idempotencia ante reintentos de red.',
    required: false,
  })
  @ApiResponse({ status: 201, description: 'Movimiento registrado (o respuesta idempotente).' })
  @ApiResponse({ status: 400, description: 'Datos de entrada o cabecera X-Empresa-Id inválidos.' })
  @ApiResponse({ status: 404, description: 'Empresa, almacén o producto no encontrado.' })
  @ApiResponse({ status: 409, description: 'Stock insuficiente para completar la venta.' })
  @ApiResponse({
    status: 422,
    description: 'Clave de idempotencia reutilizada con un cuerpo diferente.',
  })
  async registrar(
    @EmpresaActual() empresaId: string,
    @Body() cuerpo: RegistrarMovimientoDto,
    @Headers('x-idempotency-key') claveX?: string,
    @Headers('idempotency-key') claveEstandar?: string,
  ): Promise<RespuestaMovimientoRegistrado> {
    const claveIdempotencia = claveX ?? claveEstandar;
    if (claveIdempotencia !== undefined && claveIdempotencia.trim().length > 128) {
      throw new BadRequestException({
        codigoError: 'IDEMPOTENCY_KEY_INVALIDA',
        mensaje: 'La clave de idempotencia no puede superar los 128 caracteres.',
      });
    }

    return this.registrarMovimientoCasoUso.ejecutar({
      empresaId,
      almacenId: cuerpo.almacenId,
      productoId: cuerpo.productoId,
      tipo: cuerpo.tipo,
      cantidad: cuerpo.cantidad,
      fechaMovimiento: cuerpo.fechaMovimiento,
      claveIdempotencia,
    });
  }
}
