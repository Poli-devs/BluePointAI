import { PrismaClient, TipoMovimientoDb } from '@prisma/client';

const prisma = new PrismaClient();

export const IDS_SEMILLA = {
  empresaAndina: '11111111-1111-4111-8111-111111111111',
  almacenAndinaPrincipal: 'aaaa1111-1111-4111-8111-111111111111',
  almacenAndinaNorte: 'aaaa1111-1111-4111-8111-222222222222',
  productoFiltro: 'bbbb1111-1111-4111-8111-111111111111',
  productoAceite: 'bbbb1111-1111-4111-8111-222222222222',
  productoBateria: 'bbbb1111-1111-4111-8111-333333333333',

  empresaPacifico: '22222222-2222-4222-8222-222222222222',
  almacenPacificoCentral: 'aaaa2222-2222-4222-8222-111111111111',
  productoCompresor: 'bbbb2222-2222-4222-8222-111111111111',
} as const;

function diasAtrasUtc(dias: number): Date {
  const ahora = new Date();
  return new Date(
    Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate() - dias, 12, 0, 0),
  );
}

async function sembrar(): Promise<void> {
  // Empresa 1: Distribuidora Andina S.A.
  await prisma.empresa.upsert({
    where: { id: IDS_SEMILLA.empresaAndina },
    update: { nombre: 'Distribuidora Andina S.A.' },
    create: {
      id: IDS_SEMILLA.empresaAndina,
      codigo: 'DIST-ANDINA',
      nombre: 'Distribuidora Andina S.A.',
    },
  });

  await prisma.almacen.upsert({
    where: { id: IDS_SEMILLA.almacenAndinaPrincipal },
    update: { nombre: 'Almacén Principal Bogotá' },
    create: {
      id: IDS_SEMILLA.almacenAndinaPrincipal,
      empresaId: IDS_SEMILLA.empresaAndina,
      codigo: 'ALM-BOG-01',
      nombre: 'Almacén Principal Bogotá',
    },
  });

  await prisma.almacen.upsert({
    where: { id: IDS_SEMILLA.almacenAndinaNorte },
    update: { nombre: 'Almacén Regional Norte' },
    create: {
      id: IDS_SEMILLA.almacenAndinaNorte,
      empresaId: IDS_SEMILLA.empresaAndina,
      codigo: 'ALM-NOR-02',
      nombre: 'Almacén Regional Norte',
    },
  });

  await prisma.producto.upsert({
    where: { id: IDS_SEMILLA.productoFiltro },
    update: { nombre: 'Filtro Hidráulico FH-300' },
    create: {
      id: IDS_SEMILLA.productoFiltro,
      empresaId: IDS_SEMILLA.empresaAndina,
      sku: 'SKU-FH-300',
      nombre: 'Filtro Hidráulico FH-300',
    },
  });

  await prisma.producto.upsert({
    where: { id: IDS_SEMILLA.productoAceite },
    update: { nombre: 'Aceite Sintético 5W30' },
    create: {
      id: IDS_SEMILLA.productoAceite,
      empresaId: IDS_SEMILLA.empresaAndina,
      sku: 'SKU-AC-5W30',
      nombre: 'Aceite Sintético 5W30',
    },
  });

  await prisma.producto.upsert({
    where: { id: IDS_SEMILLA.productoBateria },
    update: { nombre: 'Batería Industrial 12V' },
    create: {
      id: IDS_SEMILLA.productoBateria,
      empresaId: IDS_SEMILLA.empresaAndina,
      sku: 'SKU-BAT-12V',
      nombre: 'Batería Industrial 12V',
    },
  });

  // Inventario con los valores exactos del ejemplo de la especificación (sugerida = 168)
  await prisma.inventario.upsert({
    where: {
      empresaId_almacenId_productoId: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
        productoId: IDS_SEMILLA.productoFiltro,
      },
    },
    update: {},
    create: {
      id: 'cccc1111-1111-4111-8111-111111111111',
      empresaId: IDS_SEMILLA.empresaAndina,
      almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
      productoId: IDS_SEMILLA.productoFiltro,
      stockActual: 50,
      stockEnTransito: 20,
      plazoEntregaDias: 7,
      stockSeguridad: 20,
      loteCompra: 24,
    },
  });

  // Inventario con stock suficiente (no debe sugerir reposición)
  await prisma.inventario.upsert({
    where: {
      empresaId_almacenId_productoId: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
        productoId: IDS_SEMILLA.productoAceite,
      },
    },
    update: {},
    create: {
      id: 'cccc1111-1111-4111-8111-222222222222',
      empresaId: IDS_SEMILLA.empresaAndina,
      almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
      productoId: IDS_SEMILLA.productoAceite,
      stockActual: 240,
      stockEnTransito: 40,
      plazoEntregaDias: 5,
      stockSeguridad: 30,
      loteCompra: 12,
    },
  });

  // Inventario orientado a pruebas de concurrencia / ventas rápidas
  await prisma.inventario.upsert({
    where: {
      empresaId_almacenId_productoId: {
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: IDS_SEMILLA.almacenAndinaNorte,
        productoId: IDS_SEMILLA.productoBateria,
      },
    },
    update: {},
    create: {
      id: 'cccc1111-1111-4111-8111-333333333333',
      empresaId: IDS_SEMILLA.empresaAndina,
      almacenId: IDS_SEMILLA.almacenAndinaNorte,
      productoId: IDS_SEMILLA.productoBateria,
      stockActual: 15,
      stockEnTransito: 0,
      plazoEntregaDias: 4,
      stockSeguridad: 5,
      loteCompra: 5,
    },
  });

  // 10 ventas de 30 unidades = 300 unidades en los últimos 30 días para Filtro FH-300
  for (let indice = 1; indice <= 10; indice += 1) {
    const idMovimiento = `dddd1111-1111-4111-8111-${String(indice).padStart(12, '0')}`;
    await prisma.movimiento.upsert({
      where: { id: idMovimiento },
      update: {},
      create: {
        id: idMovimiento,
        empresaId: IDS_SEMILLA.empresaAndina,
        almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
        productoId: IDS_SEMILLA.productoFiltro,
        tipo: TipoMovimientoDb.VENTA,
        cantidad: 30,
        stockAnterior: 350 - (indice - 1) * 30,
        stockPosterior: 350 - indice * 30,
        fechaMovimiento: diasAtrasUtc(indice * 2),
      },
    });
  }

  // Ventas bajas para Aceite Sintético (60 en 30 días -> demanda diaria 2 -> punto reorden 40 < posición 280)
  await prisma.movimiento.upsert({
    where: { id: 'dddd1111-1111-4111-8111-900000000001' },
    update: {},
    create: {
      id: 'dddd1111-1111-4111-8111-900000000001',
      empresaId: IDS_SEMILLA.empresaAndina,
      almacenId: IDS_SEMILLA.almacenAndinaPrincipal,
      productoId: IDS_SEMILLA.productoAceite,
      tipo: TipoMovimientoDb.VENTA,
      cantidad: 60,
      stockAnterior: 300,
      stockPosterior: 240,
      fechaMovimiento: diasAtrasUtc(5),
    },
  });

  // Empresa 2: Comercializadora Pacífico Ltda.
  await prisma.empresa.upsert({
    where: { id: IDS_SEMILLA.empresaPacifico },
    update: { nombre: 'Comercializadora Pacífico Ltda.' },
    create: {
      id: IDS_SEMILLA.empresaPacifico,
      codigo: 'COM-PACIFICO',
      nombre: 'Comercializadora Pacífico Ltda.',
    },
  });

  await prisma.almacen.upsert({
    where: { id: IDS_SEMILLA.almacenPacificoCentral },
    update: { nombre: 'Almacén Central Cali' },
    create: {
      id: IDS_SEMILLA.almacenPacificoCentral,
      empresaId: IDS_SEMILLA.empresaPacifico,
      codigo: 'ALM-CAL-01',
      nombre: 'Almacén Central Cali',
    },
  });

  await prisma.producto.upsert({
    where: { id: IDS_SEMILLA.productoCompresor },
    update: { nombre: 'Compresor Neumático CN-90' },
    create: {
      id: IDS_SEMILLA.productoCompresor,
      empresaId: IDS_SEMILLA.empresaPacifico,
      sku: 'SKU-CN-90',
      nombre: 'Compresor Neumático CN-90',
    },
  });

  await prisma.inventario.upsert({
    where: {
      empresaId_almacenId_productoId: {
        empresaId: IDS_SEMILLA.empresaPacifico,
        almacenId: IDS_SEMILLA.almacenPacificoCentral,
        productoId: IDS_SEMILLA.productoCompresor,
      },
    },
    update: {},
    create: {
      id: 'cccc2222-2222-4222-8222-111111111111',
      empresaId: IDS_SEMILLA.empresaPacifico,
      almacenId: IDS_SEMILLA.almacenPacificoCentral,
      productoId: IDS_SEMILLA.productoCompresor,
      stockActual: 12,
      stockEnTransito: 5,
      plazoEntregaDias: 10,
      stockSeguridad: 8,
      loteCompra: 6,
    },
  });

  await prisma.movimiento.upsert({
    where: { id: 'dddd2222-2222-4222-8222-000000000001' },
    update: {},
    create: {
      id: 'dddd2222-2222-4222-8222-000000000001',
      empresaId: IDS_SEMILLA.empresaPacifico,
      almacenId: IDS_SEMILLA.almacenPacificoCentral,
      productoId: IDS_SEMILLA.productoCompresor,
      tipo: TipoMovimientoDb.VENTA,
      cantidad: 90,
      stockAnterior: 102,
      stockPosterior: 12,
      fechaMovimiento: diasAtrasUtc(3),
    },
  });
}

async function ejecutar(): Promise<void> {
  try {
    await sembrar();
    console.info('Semilla ejecutada correctamente para 2 empresas.');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  ejecutar().catch((error: unknown) => {
    console.error('Error al ejecutar la semilla:', error);
    process.exit(1);
  });
}
