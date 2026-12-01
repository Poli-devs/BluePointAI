/**
 * Jerarquía de errores puros de dominio, desacoplados del protocolo HTTP y del ORM.
 */
export abstract class ErrorDominio extends Error {
  public readonly codigo: string;

  protected constructor(codigo: string, mensaje: string) {
    super(mensaje);
    this.codigo = codigo;
    this.name = this.constructor.name;
  }
}

export class ErrorParametroInvalido extends ErrorDominio {
  constructor(mensaje: string) {
    super('PARAMETRO_INVALIDO', mensaje);
  }
}

export class ErrorStockInsuficiente extends ErrorDominio {
  public readonly stockDisponible: number;
  public readonly cantidadSolicitada: number;

  constructor(stockDisponible: number, cantidadSolicitada: number) {
    super(
      'STOCK_INSUFICIENTE',
      `Stock insuficiente para completar la venta. Disponible: ${stockDisponible}, solicitado: ${cantidadSolicitada}.`,
    );
    this.stockDisponible = stockDisponible;
    this.cantidadSolicitada = cantidadSolicitada;
  }
}

export class ErrorRecursoNoEncontrado extends ErrorDominio {
  constructor(recurso: string) {
    super('RECURSO_NO_ENCONTRADO', `${recurso} no encontrado para la empresa indicada.`);
  }
}

export class ErrorConflictoIdempotencia extends ErrorDominio {
  constructor(clave: string) {
    super(
      'CONFLICTO_IDEMPOTENCIA',
      `La clave de idempotencia '${clave}' ya fue utilizada con una carga útil diferente.`,
    );
  }
}
