import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ExcepcionesHttpFiltro } from './infraestructura/comun/filtros/excepciones-http.filtro';
import { obtenerVariablesEntorno } from './infraestructura/configuracion/variables-entorno';

async function iniciar(): Promise<void> {
  const variables = obtenerVariablesEntorno();
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ExcepcionesHttpFiltro());

  const configuracionSwagger = new DocumentBuilder()
    .setTitle('API de Reposición de Inventario')
    .setDescription(
      'API multi-empresa para registro atómico de movimientos de inventario, consulta de stock y sugerencias de reposición.',
    )
    .setVersion('1.0.0')
    .build();

  const documento = SwaggerModule.createDocument(app, configuracionSwagger);
  SwaggerModule.setup('docs', app, documento);

  await app.listen(variables.puerto);
}

void iniciar();
