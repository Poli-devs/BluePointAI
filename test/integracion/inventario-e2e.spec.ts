import type { Server } from 'http';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { ExcepcionesHttpFiltro } from '../../src/infraestructura/comun/filtros/excepciones-http.filtro';
import { PrismaServicio } from '../../src/infraestructura/persistencia/prisma.servicio';
import { IDS_SEMILLA } from '../../prisma/semilla';

interface RespuestaMovimiento {
  movimientoId: string;
  stockAnterior: number;
  stockPosterior: number;
  reutilizadoPorIdempotencia: boolean;
}

interface RespuestaStock {
  empresaId: string;
  totalRegistros: number;
  items: Array<{
    empresaId: string;
    almacenId: string;
    productoId: string;
    stockActual: number;
    stockEnTransito: number;
  }>;
}

interface RespuestaSugerencias {
  totalProductosEvaluados: number;
  totalSugerencias: number;
  sugerencias: Array<{
    productoId: string;
    cantidadSugerida: number;
    cantidadBruta: number;
    motivo: string;
    detalleCalculo: {
      demandaDiaria: number;
      posicion: number;
      puntoReorden: number;
    };
  }>;
}

describe('Inventario y Reposición (E2E con PostgreSQL real)', () => {
  let app: INestApplication;
  let prisma: PrismaServicio;
  const servidorHttp = (): Server => app.getHttpServer() as Server;

  const almacenPruebaId = 'eeee1111-1111-4111-8111-111111111111';
  const productoPruebaId = 'ffff1111-1111-4111-8111-111111111111';

  beforeAll(async () => {
    const moduloRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduloRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new ExcepcionesHttpFiltro());
    await app.init();

    prisma = app.get(PrismaServicio);

    // Creamos un almacén y producto dedicados para pruebas destructivas (concurrencia e idempotencia)
    await prisma.almacen.upsert({
      where: { id: almacenPruebaId },
      update: {},
      create: {
        id: almacenPruebaId,
        empresaId: IDS_SEMILLA.empresaAndina,
        codigo: 'ALM-E2E-TEST',
        nombre: 'Almacén Pruebas E2E',
      },
    });

    await prisma.producto.upsert({
      where: { id: productoPruebaId },
      update: {},
      create: {
        id: productoPruebaId,
        empresaId: IDS_SEMILLA.empresaAndina,
        sku: 'SKU-E2E-TEST',
        nombre: 'Producto Pruebas E2E',
      },
    });
  });

  beforeEach(async () => {
    await prisma.registroIdempotencia.deleteMany({
      where: {
        empresaId: IDS_SEMILLA.empresaAndina,
        clave: { startsWith: 'e2e-' },
      },
    });
    await prisma.movimiento.deleteMany({
      where: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: almacenPruebaId,
        productoId: productoPruebaId,
      },
    });
    await prisma.inventario.upsert({
      where: {
        empresaId_almacenId_productoId: {
          empresaId: IDS_SEMILLA.empresaAndina,
          almacenId: almacenPruebaId,
          productoId: productoPruebaId,
        },
      },
      update: { stockActual: 5, stockEnTransito: 0 },
      create: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: almacenPruebaId,
        productoId: productoPruebaId,
        stockActual: 5,
        stockEnTransito: 0,
        plazoEntregaDias: 5,
        stockSeguridad: 2,
        loteCompra: 10,
      },
    });
  });

  afterAll(async () => {
    await prisma.registroIdempotencia.deleteMany({
      where: {
        empresaId: IDS_SEMILLA.empresaAndina,
        clave: { startsWith: 'e2e-' },
      },
    });
    await prisma.almacen.deleteMany({ where: { id: almacenPruebaId } });
    await prisma.producto.deleteMany({ where: { id: productoPruebaId } });
    await app.close();
  });

  it('CA-01: GET /sugerencias-reposicion reproduce exactamente el ejemplo del enunciado (168 unidades)', async () => {
    const fechaCorte = new Date().toISOString().slice(0, 10);

    const respuesta = await request(servidorHttp())
      .get('/sugerencias-reposicion')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .query({
        almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
        fechaCorte,
      })
      .expect(200);

    const cuerpo = respuesta.body as RespuestaSugerencias;
    expect(cuerpo.totalProductosEvaluados).toBe(2);
    expect(cuerpo.totalSugerencias).toBe(1);
    expect(cuerpo.sugerencias[0].productoId).toBe(IDS_SEMILLA.productoFiltro);
    expect(cuerpo.sugerencias[0].detalleCalculo.demandaDiaria).toBe(10);
    expect(cuerpo.sugerencias[0].detalleCalculo.puntoReorden).toBe(90);
    expect(cuerpo.sugerencias[0].detalleCalculo.posicion).toBe(70);
    expect(cuerpo.sugerencias[0].cantidadBruta).toBe(160);
    expect(cuerpo.sugerencias[0].cantidadSugerida).toBe(168);
  });

  it('CA-03: garantiza aislamiento estricto entre empresas mediante X-Empresa-Id', async () => {
    // Falta cabecera
    await request(servidorHttp()).get('/stock').expect(400);

    // Cabecera no es UUID
    await request(servidorHttp()).get('/stock').set('X-Empresa-Id', 'no-uuid').expect(400);

    // Empresa Pacífico solo ve su propio inventario
    const stockPacifico = await request(servidorHttp())
      .get('/stock')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaPacifico)
      .expect(200);

    const cuerpoStock = stockPacifico.body as RespuestaStock;
    expect(cuerpoStock.items.length).toBeGreaterThan(0);
    expect(cuerpoStock.items.every((item) => item.empresaId === IDS_SEMILLA.empresaPacifico)).toBe(
      true,
    );

    // Empresa Pacífico no puede consultar sugerencias de un almacén de Andina
    await request(servidorHttp())
      .get('/sugerencias-reposicion')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaPacifico)
      .query({
        almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
        fechaCorte: new Date().toISOString().slice(0, 10),
      })
      .expect(404);

    // Empresa Pacífico no puede registrar movimientos en inventario de Andina
    await request(servidorHttp())
      .post('/movimientos')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaPacifico)
      .send({
        almacenId: almacenPruebaId,
        productoId: productoPruebaId,
        tipo: 'VENTA',
        cantidad: 1,
      })
      .expect(404);
  });

  it('CA-05: POST /movimientos evita duplicados con X-Idempotency-Key y detecta payloads en conflicto', async () => {
    const clave = 'e2e-ingreso-001';
    const payload = {
      almacenId: almacenPruebaId,
      productoId: productoPruebaId,
      tipo: 'INGRESO',
      cantidad: 5,
    };

    const primera = await request(servidorHttp())
      .post('/movimientos')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .set('X-Idempotency-Key', clave)
      .send(payload)
      .expect(201);

    const segunda = await request(servidorHttp())
      .post('/movimientos')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .set('X-Idempotency-Key', clave)
      .send(payload)
      .expect(201);

    const res1 = primera.body as RespuestaMovimiento;
    const res2 = segunda.body as RespuestaMovimiento;

    expect(res1.reutilizadoPorIdempotencia).toBe(false);
    expect(res2.reutilizadoPorIdempotencia).toBe(true);
    expect(res2.movimientoId).toBe(res1.movimientoId);
    expect(res1.stockPosterior).toBe(10);

    // Misma clave con distinta cantidad debe fallar con 422
    await request(servidorHttp())
      .post('/movimientos')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .set('X-Idempotency-Key', clave)
      .send({ ...payload, cantidad: 99 })
      .expect(422);
  });

  it('CA-05b: 5 peticiones paralelas con la misma X-Idempotency-Key ejecutan un único movimiento', async () => {
    const claveParalela = 'e2e-paralela-002';
    const llamadas = Array.from({ length: 5 }, () =>
      request(servidorHttp())
        .post('/movimientos')
        .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
        .set('X-Idempotency-Key', claveParalela)
        .send({
          almacenId: almacenPruebaId,
          productoId: productoPruebaId,
          tipo: 'INGRESO',
          cantidad: 4,
        }),
    );

    const respuestas = await Promise.all(llamadas);
    expect(respuestas.every((r) => r.status === 201)).toBe(true);

    const idsMovimiento = new Set(
      respuestas.map((r) => (r.body as RespuestaMovimiento).movimientoId),
    );
    expect(idsMovimiento.size).toBe(1);

    const stockFinal = await request(servidorHttp())
      .get('/stock')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .query({ almacenId: almacenPruebaId, productoId: productoPruebaId })
      .expect(200);

    const cuerpo = stockFinal.body as RespuestaStock;
    expect(cuerpo.items[0].stockActual).toBe(9);
  });

  it('CA-04: 10 ventas simultáneas de 1 unidad con stock 5 aceptan exactamente 5, rechazan 5 y nunca dejan stock negativo', async () => {
    const peticiones = Array.from({ length: 10 }, () =>
      request(servidorHttp())
        .post('/movimientos')
        .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
        .send({
          almacenId: almacenPruebaId,
          productoId: productoPruebaId,
          tipo: 'VENTA',
          cantidad: 1,
        }),
    );

    const resultados = await Promise.all(peticiones);
    const exitosas = resultados.filter((r) => r.status === 201);
    const rechazadas = resultados.filter((r) => r.status === 409);

    expect(exitosas).toHaveLength(5);
    expect(rechazadas).toHaveLength(5);

    const stockFinal = await request(servidorHttp())
      .get('/stock')
      .set('X-Empresa-Id', IDS_SEMILLA.empresaAndina)
      .query({ almacenId: almacenPruebaId, productoId: productoPruebaId })
      .expect(200);

    const cuerpo = stockFinal.body as RespuestaStock;
    expect(cuerpo.items[0].stockActual).toBe(0);
  });
});
