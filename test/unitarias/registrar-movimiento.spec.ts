import { RegistrarMovimientoCasoUso } from '../../src/aplicacion/casos-uso/registrar-movimiento.caso-uso';
import {
  EntradaMovimientoAtomico,
  IInventarioRepositorio,
  RespuestaMovimientoRegistrado,
} from '../../src/aplicacion/puertos/inventario.repositorio';
import { ErrorParametroInvalido } from '../../src/dominio/inventario/inventario.errores';

describe('RegistrarMovimientoCasoUso (Unitario)', () => {
  it('debe generar el mismo hash para la misma carga útil y distinto hash si cambia la cantidad', async () => {
    const entradasCapturadas: EntradaMovimientoAtomico[] = [];
    const repoSimulado: IInventarioRepositorio = {
      existeEmpresa: jest.fn().mockResolvedValue(true),
      consultarStock: jest.fn().mockResolvedValue([]),
      registrarMovimientoAtomico: jest
        .fn()
        .mockImplementation((entrada: EntradaMovimientoAtomico) => {
          entradasCapturadas.push(entrada);
          const respuesta: RespuestaMovimientoRegistrado = {
            movimientoId: '00000000-0000-4000-8000-000000000001',
            empresaId: entrada.empresaId,
            almacenId: entrada.almacenId,
            productoId: entrada.productoId,
            tipo: entrada.tipo,
            cantidad: entrada.cantidad,
            stockAnterior: 10,
            stockPosterior: 8,
            fechaMovimiento: entrada.fechaMovimiento.toISOString(),
            reutilizadoPorIdempotencia: false,
          };
          return Promise.resolve(respuesta);
        }),
    };

    const casoUso = new RegistrarMovimientoCasoUso(repoSimulado);
    const base = {
      empresaId: '11111111-1111-4111-8111-111111111111',
      almacenId: 'aaaa1111-1111-4111-8111-111111111111',
      productoId: 'bbbb1111-1111-4111-8111-111111111111',
      tipo: 'VENTA' as const,
      cantidad: 2,
      claveIdempotencia: 'clave-prueba-1',
    };

    await casoUso.ejecutar(base);
    await casoUso.ejecutar(base);
    await casoUso.ejecutar({ ...base, cantidad: 3 });

    expect(entradasCapturadas[0].hashPeticion).toBe(entradasCapturadas[1].hashPeticion);
    expect(entradasCapturadas[0].hashPeticion).not.toBe(entradasCapturadas[2].hashPeticion);
  });

  it('debe rechazar una fechaMovimiento inválida', async () => {
    const repoSimulado: IInventarioRepositorio = {
      existeEmpresa: jest.fn(),
      consultarStock: jest.fn(),
      registrarMovimientoAtomico: jest.fn(),
    };
    const casoUso = new RegistrarMovimientoCasoUso(repoSimulado);

    await expect(
      casoUso.ejecutar({
        empresaId: '11111111-1111-4111-8111-111111111111',
        almacenId: 'aaaa1111-1111-4111-8111-111111111111',
        productoId: 'bbbb1111-1111-4111-8111-111111111111',
        tipo: 'INGRESO',
        cantidad: 5,
        fechaMovimiento: 'no-es-fecha',
      }),
    ).rejects.toThrow(ErrorParametroInvalido);
  });
});
