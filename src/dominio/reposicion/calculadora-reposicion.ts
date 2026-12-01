import { ErrorParametroInvalido } from '../inventario/inventario.errores';
import {
  EntradaCalculoReposicion,
  ResultadoCalculoReposicion,
  VentanaFechasUtc,
} from './reposicion.tipos';

export const DIAS_VENTANA_DEMANDA = 30;
export const DIAS_COBERTURA_POR_DEFECTO = 14;
const PRECISION_REDONDEO_LOTE = 10;

function redondearVisible(valor: number): number {
  return Number(valor.toFixed(4));
}

function validarEntradasCalculo(entrada: EntradaCalculoReposicion, diasCobertura: number): void {
  if (entrada.unidadesVendidas30Dias < 0 || !Number.isFinite(entrada.unidadesVendidas30Dias)) {
    throw new ErrorParametroInvalido('Las unidades vendidas en 30 días no pueden ser negativas.');
  }
  if (entrada.stockActual < 0 || entrada.stockEnTransito < 0) {
    throw new ErrorParametroInvalido(
      'El stock actual y en tránsito deben ser mayores o iguales a 0.',
    );
  }
  if (entrada.plazoEntregaDias < 0 || entrada.stockSeguridad < 0) {
    throw new ErrorParametroInvalido('El plazo de entrega y stock de seguridad deben ser >= 0.');
  }
  if (!Number.isInteger(entrada.loteCompra) || entrada.loteCompra <= 0) {
    throw new ErrorParametroInvalido('El lote de compra debe ser un entero mayor o igual a 1.');
  }
  if (!Number.isInteger(diasCobertura) || diasCobertura <= 0) {
    throw new ErrorParametroInvalido(
      'Los días de cobertura deben ser un entero mayor o igual a 1.',
    );
  }
}

/**
 * Construye la ventana cerrada de 30 días calendario en UTC que termina en `fechaCorte` (incluida).
 * Ejemplo: fechaCorte = '2026-11-30' -> desde '2026-11-01T00:00:00.000Z' hasta '2026-11-30T23:59:59.999Z'.
 */
export function calcularVentana30Dias(fechaCorteIso: string): VentanaFechasUtc {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaCorteIso);
  if (!coincidencia) {
    throw new ErrorParametroInvalido('La fecha de corte debe tener formato YYYY-MM-DD.');
  }

  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);

  const fin = new Date(Date.UTC(anio, mes - 1, dia, 23, 59, 59, 999));
  // Verifica que el calendario UTC no haya desbordado (ej. 2026-02-30 -> marzo)
  if (fin.getUTCFullYear() !== anio || fin.getUTCMonth() !== mes - 1 || fin.getUTCDate() !== dia) {
    throw new ErrorParametroInvalido(`La fecha de corte '${fechaCorteIso}' no es válida.`);
  }

  const inicio = new Date(Date.UTC(anio, mes - 1, dia - (DIAS_VENTANA_DEMANDA - 1), 0, 0, 0, 0));
  return { inicio, fin };
}

/**
 * Motor puro de cálculo de reposición de inventario.
 * No posee dependencias de framework ni de persistencia.
 */
export function calcularSugerenciaReposicion(
  entrada: EntradaCalculoReposicion,
): ResultadoCalculoReposicion {
  const diasCobertura = entrada.diasCobertura ?? DIAS_COBERTURA_POR_DEFECTO;
  validarEntradasCalculo(entrada, diasCobertura);

  const demandaDiaria = entrada.unidadesVendidas30Dias / DIAS_VENTANA_DEMANDA;
  const posicion = entrada.stockActual + entrada.stockEnTransito;
  const puntoReorden = demandaDiaria * entrada.plazoEntregaDias + entrada.stockSeguridad;
  const cumplePuntoReorden = posicion <= puntoReorden;

  if (!cumplePuntoReorden) {
    return {
      demandaDiaria: redondearVisible(demandaDiaria),
      posicion,
      puntoReorden: redondearVisible(puntoReorden),
      requiereReposicion: false,
      cantidadBruta: 0,
      cantidadSugerida: 0,
      diasCobertura,
      motivo: `Posición (${posicion}) superior al punto de reorden (${redondearVisible(puntoReorden)}).`,
    };
  }

  const cantidadBruta =
    demandaDiaria * (entrada.plazoEntregaDias + diasCobertura) + entrada.stockSeguridad - posicion;

  if (cantidadBruta <= 0) {
    return {
      demandaDiaria: redondearVisible(demandaDiaria),
      posicion,
      puntoReorden: redondearVisible(puntoReorden),
      requiereReposicion: false,
      cantidadBruta: redondearVisible(cantidadBruta),
      cantidadSugerida: 0,
      diasCobertura,
      motivo: `Posición (${posicion}) <= punto de reorden (${redondearVisible(puntoReorden)}), pero la cantidad bruta (${redondearVisible(cantidadBruta)}) no supera 0.`,
    };
  }

  // Normalizamos la razón antes de Math.ceil para evitar saltos por imprecisión IEEE-754 (ej. 24.000000000000004 / 24).
  const lotesNecesarios = Math.ceil(
    Number((cantidadBruta / entrada.loteCompra).toFixed(PRECISION_REDONDEO_LOTE)),
  );
  const cantidadSugerida = lotesNecesarios * entrada.loteCompra;

  return {
    demandaDiaria: redondearVisible(demandaDiaria),
    posicion,
    puntoReorden: redondearVisible(puntoReorden),
    requiereReposicion: true,
    cantidadBruta: redondearVisible(cantidadBruta),
    cantidadSugerida,
    diasCobertura,
    motivo: `Posición (${posicion}) <= punto de reorden (${redondearVisible(puntoReorden)}). Demanda diaria: ${redondearVisible(demandaDiaria)}, cobertura: ${diasCobertura} días, lote: ${entrada.loteCompra}.`,
  };
}
