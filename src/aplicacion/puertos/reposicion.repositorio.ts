export const REPOSICION_REPOSITORIO = Symbol('REPOSICION_REPOSITORIO');

export interface DatosProductoReposicion {
  productoId: string;
  productoSku: string;
  productoNombre: string;
  stockActual: number;
  stockEnTransito: number;
  plazoEntregaDias: number;
  stockSeguridad: number;
  loteCompra: number;
  unidadesVendidas30Dias: number;
}

export interface ConsultaDatosReposicion {
  empresaId: string;
  almacenId: string;
  inicioVentana: Date;
  finVentana: Date;
}

export interface IReposicionRepositorio {
  existeAlmacenEnEmpresa(empresaId: string, almacenId: string): Promise<boolean>;
  obtenerDatosReposicionPorAlmacen(
    consulta: ConsultaDatosReposicion,
  ): Promise<DatosProductoReposicion[]>;
}
