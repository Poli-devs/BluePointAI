import { Controller, Get, Module } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventarioModulo } from './infraestructura/http/inventario/inventario.modulo';
import { PrismaModulo } from './infraestructura/persistencia/prisma.modulo';

@ApiTags('Salud')
@Controller('salud')
class SaludControlador {
  @Get()
  @ApiOperation({ summary: 'Verificar estado de la API' })
  verificar(): { estado: string; marcaTiempo: string } {
    return {
      estado: 'ok',
      marcaTiempo: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [PrismaModulo, InventarioModulo],
  controllers: [SaludControlador],
})
export class AppModule {}
