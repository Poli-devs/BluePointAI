import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';

export class SugerirReposicionDto {
  @ApiProperty({
    description: 'Identificador UUID del almacén a evaluar.',
    example: 'aaaa1111-1111-4111-8111-111111111111',
  })
  @IsUUID('all', { message: 'almacenId debe ser un UUID válido.' })
  almacenId!: string;

  @ApiProperty({
    description: 'Fecha de corte (incluida) en formato YYYY-MM-DD para la ventana de 30 días.',
    example: '2026-12-01',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'fechaCorte debe tener formato YYYY-MM-DD.',
  })
  fechaCorte!: string;

  @ApiPropertyOptional({
    description: 'Días de cobertura deseados. Por defecto 14.',
    example: 14,
    minimum: 1,
    maximum: 365,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'diasCobertura debe ser un entero.' })
  @Min(1, { message: 'diasCobertura debe ser mayor o igual a 1.' })
  @Max(365, { message: 'diasCobertura no puede superar 365 días.' })
  diasCobertura?: number;
}
