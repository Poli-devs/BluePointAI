import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class ConsultarStockDto {
  @ApiPropertyOptional({
    description: 'Filtrar resultados por un almacén específico (UUID).',
    example: 'aaaa1111-1111-4111-8111-111111111111',
  })
  @IsOptional()
  @IsUUID('all', { message: 'almacenId debe ser un UUID válido.' })
  almacenId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar resultados por un producto específico (UUID).',
    example: 'bbbb1111-1111-4111-8111-111111111111',
  })
  @IsOptional()
  @IsUUID('all', { message: 'productoId debe ser un UUID válido.' })
  productoId?: string;
}
