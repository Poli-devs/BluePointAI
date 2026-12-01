import {
  calcularSugerenciaReposicion,
  calcularVentana30Dias,
} from '../../src/dominio/reposicion/calculadora-reposicion';
import { ErrorParametroInvalido } from '../../src/dominio/inventario/inventario.errores';

describe('CalculadoraReposicion (Dominio Puro)', () => {
  it('debe reproducir exactamente el ejemplo del enunciado (CA-01)', () => {
    const resultado = calcularSugerenciaReposicion({
      unidadesVendidas30Dias: 300,
      plazoEntregaDias: 7,
      stockSeguridad: 20,
      stockActual: 50,
      stockEnTransito: 20,
      loteCompra: 24,
      diasCobertura: 14,
    });

    expect(resultado.demandaDiaria).toBe(10);
    expect(resultado.puntoReorden).toBe(90);
    expect(resultado.posicion).toBe(70);
    expect(resultado.requiereReposicion).toBe(true);
    expect(resultado.cantidadBruta).toBe(160);
    expect(resultado.cantidadSugerida).toBe(168);
  });

  it('no debe sugerir reposición cuando la posición supera el punto de reorden', () => {
    const resultado = calcularSugerenciaReposicion({
      unidadesVendidas30Dias: 300,
      plazoEntregaDias: 7,
      stockSeguridad: 20,
      stockActual: 80,
      stockEnTransito: 20,
      loteCompra: 24,
    });

    expect(resultado.posicion).toBe(100);
    expect(resultado.puntoReorden).toBe(90);
    expect(resultado.requiereReposicion).toBe(false);
    expect(resultado.cantidadSugerida).toBe(0);
  });

  it('debe evaluar reposición cuando la posición es exactamente igual al punto de reorden', () => {
    const resultado = calcularSugerenciaReposicion({
      unidadesVendidas30Dias: 300,
      plazoEntregaDias: 7,
      stockSeguridad: 20,
      stockActual: 70,
      stockEnTransito: 20,
      loteCompra: 10,
    });

    expect(resultado.posicion).toBe(90);
    expect(resultado.puntoReorden).toBe(90);
    expect(resultado.requiereReposicion).toBe(true);
    expect(resultado.cantidadBruta).toBe(140);
    expect(resultado.cantidadSugerida).toBe(140);
  });

  it('no debe sugerir si posición <= puntoReorden pero la cantidad bruta es 0', () => {
    const resultado = calcularSugerenciaReposicion({
      unidadesVendidas30Dias: 0,
      plazoEntregaDias: 5,
      stockSeguridad: 0,
      stockActual: 0,
      stockEnTransito: 0,
      loteCompra: 12,
    });

    expect(resultado.posicion).toBe(0);
    expect(resultado.puntoReorden).toBe(0);
    expect(resultado.requiereReposicion).toBe(false);
    expect(resultado.cantidadSugerida).toBe(0);
  });

  it('debe evitar saltos de lote por imprecisión flotante IEEE-754 en divisiones por 30', () => {
    // 20 / 30 * (7 + 14) = 14 exacto; con seguridad 10 y posición 0 -> cantidadBruta = 24 exacto
    const resultado = calcularSugerenciaReposicion({
      unidadesVendidas30Dias: 20,
      plazoEntregaDias: 7,
      stockSeguridad: 10,
      stockActual: 0,
      stockEnTransito: 0,
      loteCompra: 24,
      diasCobertura: 14,
    });

    expect(resultado.cantidadBruta).toBe(24);
    expect(resultado.cantidadSugerida).toBe(24);
  });

  it('debe rechazar parámetros logísticos inválidos', () => {
    expect(() =>
      calcularSugerenciaReposicion({
        unidadesVendidas30Dias: 10,
        plazoEntregaDias: 5,
        stockSeguridad: 0,
        stockActual: 0,
        stockEnTransito: 0,
        loteCompra: 0,
      }),
    ).toThrow(ErrorParametroInvalido);
  });

  it('debe calcular la ventana exacta de 30 días calendario en UTC incluyendo la fecha de corte', () => {
    const ventana = calcularVentana30Dias('2026-11-30');
    expect(ventana.inicio.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(ventana.fin.toISOString()).toBe('2026-11-30T23:59:59.999Z');
  });

  it('debe rechazar fechas de corte inexistentes como 2026-02-30', () => {
    expect(() => calcularVentana30Dias('2026-02-30')).toThrow(ErrorParametroInvalido);
  });
});
