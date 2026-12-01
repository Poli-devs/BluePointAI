import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ExcepcionesHttpFiltro } from '../src/infraestructura/comun/filtros/excepciones-http.filtro';
import { PrismaServicio } from '../src/infraestructura/persistencia/prisma.servicio';
import { IDS_SEMILLA } from '../prisma/semilla';

async function ejecutarDemoConcurrencia(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new ExcepcionesHttpFiltro());
  await app.listen(0);

  const urlBase = await app.getUrl();
  const prisma = app.get(PrismaServicio);
  const almacenDemoId = 'eeee9999-9999-4999-8999-111111111111';
  const productoDemoId = 'ffff9999-9999-4999-8999-111111111111';

  try {
    await prisma.almacen.upsert({
      where: { id: almacenDemoId },
      update: {},
      create: {
        id: almacenDemoId,
        empresaId: IDS_SEMILLA.empresaAndina,
        codigo: 'ALM-DEMO-CONC',
        nombre: 'Almacén Demo Concurrencia',
      },
    });
    await prisma.producto.upsert({
      where: { id: productoDemoId },
      update: {},
      create: {
        id: productoDemoId,
        empresaId: IDS_SEMILLA.empresaAndina,
        sku: 'SKU-DEMO-CONC',
        nombre: 'Producto Demo Concurrencia',
      },
    });
    await prisma.inventario.upsert({
      where: {
        empresaId_almacenId_productoId: {
          empresaId: IDS_SEMILLA.empresaAndina,
          almacenId: almacenDemoId,
          productoId: productoDemoId,
        },
      },
      update: { stockActual: 5, stockEnTransito: 0 },
      create: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: almacenDemoId,
        productoId: productoDemoId,
        stockActual: 5,
        stockEnTransito: 0,
        plazoEntregaDias: 3,
        stockSeguridad: 1,
        loteCompra: 5,
      },
    });

    console.info(
      '--- Demo de Concurrencia: Stock inicial = 5, lanzando 10 ventas simultáneas de 1 unidad ---',
    );

    const llamadas = Array.from({ length: 10 }, async (_, indice) => {
      const resp = await fetch(`${urlBase}/movimientos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Empresa-Id': IDS_SEMILLA.empresaAndina,
        },
        body: JSON.stringify({
          almacenId: almacenDemoId,
          productoId: productoDemoId,
          tipo: 'VENTA',
          cantidad: 1,
        }),
      });
      return { peticion: indice + 1, status: resp.status };
    });

    const resultados = await Promise.all(llamadas);
    const aceptadas = resultados.filter((r) => r.status === 201).length;
    const rechazadas = resultados.filter((r) => r.status === 409).length;

    const inventarioFinal = await prisma.inventario.findUniqueOrThrow({
      where: {
        empresaId_almacenId_productoId: {
          empresaId: IDS_SEMILLA.empresaAndina,
          almacenId: almacenDemoId,
          productoId: productoDemoId,
        },
      },
    });

    console.table(resultados);
    console.info(
      `Aceptadas (201): ${aceptadas} | Rechazadas (409): ${rechazadas} | Stock final: ${inventarioFinal.stockActual}`,
    );

    if (aceptadas !== 5 || rechazadas !== 5 || inventarioFinal.stockActual !== 0) {
      throw new Error('La invariante de concurrencia no se cumplió.');
    }
  } finally {
    await prisma.almacen.deleteMany({ where: { id: almacenDemoId } });
    await prisma.producto.deleteMany({ where: { id: productoDemoId } });
    await app.close();
  }
}

ejecutarDemoConcurrencia().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
