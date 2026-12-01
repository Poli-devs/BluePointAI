import { calcularStockPosterior } from '../../src/dominio/inventario/movimiento.entidad';
import {
  ErrorParametroInvalido,
  ErrorStockInsuficiente,
} from '../../src/dominio/inventario/inventario.errores';

describe('MovimientoEntidad (Dominio Puro)', () => {
  it('debe sumar unidades al registrar un INGRESO', () => {
    expect(
      calcularStockPosterior({
        stockActual: 50,
        tipo: 'INGRESO',
        cantidad: 15,
      }),
    ).toBe(65);
  });

  it('debe restar unidades al registrar una VENTA válida hasta llegar a 0', () => {
    expect(
      calcularStockPosterior({
        stockActual: 10,
        tipo: 'VENTA',
        cantidad: 10,
      }),
    ).toBe(0);
  });

  it('debe lanzar ErrorStockInsuficiente si la venta dejaría el stock negativo', () => {
    expect(() =>
      calcularStockPosterior({
        stockActual: 3,
        tipo: 'VENTA',
        cantidad: 4,
      }),
    ).toThrow(ErrorStockInsuficiente);
  });

  it('debe lanzar ErrorParametroInvalido ante cantidad <= 0 o no entera', () => {
    expect(() =>
      calcularStockPosterior({
        stockActual: 10,
        tipo: 'INGRESO',
        cantidad: 0,
      }),
    ).toThrow(ErrorParametroInvalido);
  });
});
