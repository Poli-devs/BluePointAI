import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsISO8601, IsOptional, IsUUID, Min } from 'class-validator';
import { TipoMovimiento } from '../../../../dominio/inventario/movimiento.entidad';

export class RegistrarMovimientoDto {
  @ApiProperty({
    description: 'Identificador UUID del almacén perteneciente a la empresa.',
    example: 'aaaa1111-1111-4111-8111-111111111111',
  })
  @IsUUID('all', { message: 'almacenId debe ser un UUID válido.' })
  almacenId!: string;

  @ApiProperty({
    description: 'Identificador UUID del producto perteneciente a la empresa.',
    example: 'bbbb1111-1111-4111-8111-111111111111',
  })
  @IsUUID('all', { message: 'productoId debe ser un UUID válido.' })
  productoId!: string;

  @ApiProperty({
    description: 'Tipo de movimiento de inventario.',
    enum: ['INGRESO', 'VENTA'],
    example: 'VENTA',
  })
  @IsIn(['INGRESO', 'VENTA'], { message: 'tipo debe ser INGRESO o VENTA.' })
  tipo!: TipoMovimiento;

  @ApiProperty({
    description: 'Cantidad entera positiva de unidades.',
    example: 5,
    minimum: 1,
  })
  @IsInt({ message: 'cantidad debe ser un número entero.' })
  @Min(1, { message: 'cantidad debe ser mayor o igual a 1.' })
  cantidad!: number;

  @ApiPropertyOptional({
    description:
      'Fecha opcional del movimiento en formato ISO-8601. Por defecto usa la hora UTC actual.',
    example: '2026-11-28T15:00:00.000Z',
  })
  @IsOptional()
  @IsISO8601({}, { message: 'fechaMovimiento debe tener formato ISO-8601 válido.' })
  fechaMovimiento?: string;
}
